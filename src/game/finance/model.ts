import { latestEconomy, unemploymentRate } from '../economy/accounts';
import { count } from '../economy/labor';
import { applyIssueChanges } from '../opinions';
import { startPersonalFinances } from '../personalFinances';
import { clamp, sum } from '../policies';
import type { GameState } from '../types';
import { assessCredit } from './credit';
import { settleBills } from './debt';
import { closePeriod, post, startFinance } from './ledger';
import { fiscalEvents } from './news';
import { collectJudicialFines, creditPresidentialSalary } from './personalPayments';
import { commitments, spendingSchedule } from './spending';
import { fiscalSignals, householdAccounts, ordinaryReceipts } from './taxes';
import { closeTransportServices } from '../transport/services';
import { CAMERA_ACQUISITION } from '../interior/budget';
import { closeInterior, startInterior } from '../interior/model';
import { closeJustice, startJustice } from '../justice/model';
import type { TransportGeography } from '../transportGeography';
import { captureTerritorialPayment, paidTerritorialServices, type TerritorialPayments } from '../territory/budget';
import { pruneTerritorialReinforcements } from '../territory/orders';
import { reportTerritorialBalance } from '../territory/outcomes';
import { startForeignService } from '../diplomacy/service';
import { closeForeignService } from '../diplomacy/operations';
import { closeEconomicServices } from '../economy/economicServices';

export function closeFinance(input: GameState, geography?: TransportGeography) {
  const initialized = startForeignService(startJustice(startInterior(startFinance(input))));
  const date = initialized.currentDate;
  if (!initialized.territorialEconomy || !date.endsWith('-01') || date<=initialized.finance!.current.date) return initialized;
  const s = startPersonalFinances(initialized);
  const economy = s.territorialEconomy!;
  const { lines, planned, plans, territorialLines, distribution } = spendingSchedule(s, geography);
  const accounts = householdAccounts(s);
  const regionalPayments: TerritorialPayments = new Map();
  const foreignPayments: Record<string, number> = {};
  const settled = settleBills(post(s,ordinaryReceipts(s,accounts)), lines, (bill, amount) => {
    captureTerritorialPayment(regionalPayments, bill, amount);
    if (bill.ministry === 'exteriores') foreignPayments[bill.item] = (foreignPayments[bill.item] ?? 0) + amount;
  });
  const paid = collectJudicialFines(creditPresidentialSalary(settled, settled.finance!.entries.slice(s.finance!.entries.length)));
  const { extraByLine, deviations } = paidTerritorialServices(territorialLines, distribution, regionalPayments);
  const householdConsumption = s.exchange?.products.some(product => product.goods)
    ? accounts.households / economy.priceIndex : undefined;
  const { sources } = paid.finance!.current;
  const workers = count(latestEconomy(economy).national.employed);
  const netPayroll = accounts.gross - (sources.irpf ?? 0) - (sources['cotizacion-trabajador'] ?? 0) - (sources['cotizacion-autonomos'] ?? 0);
  const realTakeHomePay = workers > 0 && netPayroll > 0 ? netPayroll * 1e9 / economy.priceIndex / workers : undefined;
  const current = {...paid.finance!.current,planned,commitments:commitments(s),householdConsumption,realTakeHomePay};
  const f = closePeriod({...paid.finance!,current},date);
  f.taxPrices = fiscalSignals(s).prices;
  f.capacity = { ...f.capacity };
  for (const [id,p] of Object.entries(plans)) {
    const unpaid = f.pending.filter(l=>l.ministry===id).reduce((a,l)=>a+l.amount,0);
    const target = clamp(p.executed/Math.max(.001,p.reference) - unpaid/Math.max(.001,p.monthly),.2,1.4);
    const before = f.capacity[id] ?? 1;
    f.capacity[id] = before+(target-before)*.12;
  }
  const paidOrdinary = { ...current.paidLines };
  for (const [item, extra] of Object.entries(extraByLine)) paidOrdinary[item] = Math.max(0, (paidOrdinary[item] ?? 0) - extra);
  let next = plans.transporte?.transport ? closeTransportServices({ ...paid, finance: f }, plans.transporte.transport, paidOrdinary, deviations)
    : { ...paid, finance: f };
  if (plans.interior?.interior) {
    const oldCameraArrears = sum(s.finance!.pending.filter(row => row.ministry === 'interior' && row.item === CAMERA_ACQUISITION).map(row => row.amount));
    next = closeInterior(next, plans.interior.interior, paidOrdinary, oldCameraArrears, geography, deviations);
  }
  if (plans.justicia?.justice) next = closeJustice(next, plans.justicia.justice, paidOrdinary, geography, true, deviations);
  if (plans.exteriores?.exterior) next = closeForeignService(next, plans.exteriores.exterior, foreignPayments);
  if (plans.economia?.economy) next = closeEconomicServices(next, plans.economia.economy, paidOrdinary, deviations);
  const assessment = assessCredit(next);
  if (assessment) {
    f.confidence = assessment.value;
    f.creditAssessment = assessment;
  }
  if (f.distress) {
    const n = next.nations[next.playerNationId];
    const unemployment = unemploymentRate(latestEconomy(economy).national);
    const severity = clamp((current.overdue+current.arrears)/Math.max(.01,current.expense),0,1.5);
    const attribution = next.politics.playerRole==='gobierno' ? 1 : .25;
    const stress = Math.min(7,severity*(1+Math.min(f.distress,12)*.18+unemployment/24+Math.max(0,n.inflation-2)*.1));
    const {civic} = applyIssueChanges(next.civic,['fiscalidad','sector-publico','poder-adquisitivo','empleo'].map(issue=>({
      issue:issue as 'fiscalidad'|'sector-publico'|'poder-adquisitivo'|'empleo',attention:stress*.8,satisfaction:-stress*attribution,
    })));
    next = {...next,civic,nations:{...next.nations,[n.id]:{...n,stability:clamp(n.stability-stress*.65,5,100)}}};
  }
  return fiscalEvents(pruneTerritorialReinforcements(reportTerritorialBalance(s, next, geography), date), s.finance!.distress > 0);
}
