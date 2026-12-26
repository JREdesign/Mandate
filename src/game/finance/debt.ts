import { addMonths } from '../calendar';
import { formatSpanishNumber } from '../concepts';
import { formatUsdExact } from '../nationState';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { clamp, sum } from '../policies';
import { personalBalanceUSD } from '../personalFinances';
import type { GameState } from '../types';
import { creditors, creditTerms, isAid, representative, type Creditor } from './credit';
import { nominalGDP, post } from './ledger';
import { matured, byDue, dueTotal, monthlyDebtInterest } from './maturities';
import { financeNews } from './news';
import { PRESIDENTIAL_SALARY, ledgerToUSD, usdToLedger } from './catalog';
import type { Debt, Finance, Posting } from './types';

export { creditors, isAid, representative, type Creditor } from './credit';
export type Operation = 'emisión' | 'amortización' | 'liquidación' | 'refinanciación' | 'asistencia';
export interface Request { kind: Operation; amount: number; creditor: Creditor; debtId?: string; grant?: boolean }
export { byDue, dueTotal, nextMaturity, interestDue } from './maturities';

export function quoteDebt(s: GameState, q: Request, representativeId?: string) {
  const { kind, creditor, amount } = q;
  const f = s.finance!;
  const full = kind === 'liquidación';
  const refi = kind === 'refinanciación';
  const pay = kind === 'amortización' || full;
  const aid = kind === 'asistencia';
  const debt = f.debts.find(item => item.id === q.debtId && (item.principal > 0 || full && item.unpaid > 0));
  const grant = !!q.grant && aid && creditor === 'fondo';
  const offer = creditTerms(s, creditor, pay || grant ? undefined : representativeId);
  const interest = full ? debt?.unpaid ?? 0 : 0;
  const grantCap = offer.gdp * .0015;
  const debtPrincipal = debt?.principal ?? 0;
  const cash = f.current.cash;
  // Replacement cancels its own principal. A negative pre-existing margin cannot be restored by a refinance.
  const refinanceLimit = offer.headroom < 0 ? 0 : Math.max(0, Math.min(offer.liquidity, debtPrincipal));
  const limit = grant ? Math.min(f.current.arrears, grantCap) : pay ? Math.min(debtPrincipal, Math.max(0, cash - interest))
    : refi ? refinanceLimit : offer.limit;
  const rate = pay || grant ? 0 : offer.rate;
  const term = pay || grant ? 0 : offer.term;
  const delta = pay ? -(amount + interest) : refi ? 0 : amount;
  const debtDelta = pay ? -amount : refi || grant ? 0 : amount;
  const maturity = term ? addMonths(s.currentDate.slice(0, 7) + '-01', term) : undefined;
  const result = {
    rate, term, maturity, limit, interest, delta, debtDelta, cost: amount * rate * term / 1200,
    cashAfter: cash + delta, debtAfter: f.current.debt + debtDelta, before: debt, terms: offer, grantCap, restriction: '', error: '',
  };
  if (!canTakeDirectExecutiveDecision(s)) result.error = 'Esta operación está reservada a las autoridades que pueden tomar decisiones ejecutivas, conforme a la Constitución.';
  else if (representativeId && representative(s, creditor)?.id !== representativeId) result.error = 'La persona ya no representa a esta entidad.';
  else if (q.grant && (!grant || f.distress < 3 || !f.current.arrears))
    result.error = 'El Fondo ofrece ayuda sin devolución cuando quedan gastos e intereses atrasados y ya se han producido al menos tres cierres mensuales consecutivos con impagos.';
  else if ((pay || refi) && !debt) result.error = 'Elige un préstamo pendiente.';
  else if ((pay && debt?.creditor !== creditor) || (!pay && aid !== isAid(creditor)))
    result.error = 'Esta entidad no puede ofrecer la operación que ha elegido.';
  else if (aid && !f.distress && f.confidence >= 45 && cash > offer.gdp * .01)
    result.error = 'Puede solicitar asistencia si el país tiene dificultades de pago, las arcas no disponen de más del 1 % del PIB o la confianza de los prestamistas está por debajo de 45 sobre 100.';
  else if (aid && f.lastAssistance && addMonths(f.lastAssistance, 12) > s.currentDate)
    result.error = 'Ya se ha concedido asistencia en los últimos doce meses.';
  else if (aid && f.confidence < 8 && creditor === 'bilateral') result.error = 'El Tesoro francés ha retirado su oferta.';
  result.restriction = result.error;
  if (result.restriction) return result;

  if (full && amount !== debtPrincipal) result.error = 'El importe que queda por devolver ha cambiado. Revise las cifras antes de liquidar el préstamo.';
  else if (full && amount + interest > cash) result.error = 'No hay fondos suficientes para pagar el principal y los intereses pendientes.';
  else if (!full && limit === 0) result.error = pay ? 'No hay fondos disponibles para realizar este pago.' : 'La entidad no dispone de margen para ofrecer financiación.';
  else if (!Number.isFinite(amount) || (!full && amount <= 0)) result.error = 'Introduce un importe mayor que cero.';
  else if (!full && amount > limit) result.error = 'El importe supera el límite disponible.';
  return result;
}

function issue(f: Finance, date: string, creditor: Creditor, amount: number, rate: number, term: number,
  origin: Debt['origin'], lines: Posting[]) {
  const id = 'deuda-' + ++f.sequence;
  f.debts.push({ id, creditor, initial:amount, principal:amount, rate, start:date,
    due:addMonths(date.slice(0,7)+'-01',term), paidInterest:0, unpaid:0, history:[], status:'vigente', origin });
  lines.push({ kind:'emisión',item:origin,amount,ref:id,entity:creditor,milestone:origin !== 'automática' });
}

function paid(d: Debt,date: string,amount: number,interest: number,lines: Posting[], extraordinary = false) {
  if (amount>0) lines.push({kind:'principal',item:'Amortización',ref:d.id,entity:d.creditor,amount,milestone:extraordinary});
  if (amount+interest>0) d.history=[...d.history,{date,principal:amount,interest}].slice(-12);
  d.principal-=amount;
  d.paidInterest+=interest;
  d.status = d.principal+d.unpaid<=0 ? 'liquidada' : matured(d,date)>1e-8 || d.unpaid>1e-8 ? 'vencida' : 'vigente';
}

export function executeDebt(s: GameState, q: Request, representativeId?: string) {
  const offer = quoteDebt(s, q, representativeId);
  if (offer.error) return s;
  const {kind,amount,creditor} = q;
  const f = {...s.finance!,debts:s.finance!.debts.map(d=>({...d}))};
  const lines: Posting[] = [];
  if (q.grant) lines.push({ kind:'ingreso',item:'Ayuda no reembolsable',amount,ref:'ayuda-'+s.currentDate,entity:creditor,milestone:true });
  else if (kind !== 'amortización' && kind !== 'liquidación') issue(f,s.currentDate,creditor,amount,offer.rate,offer.term,kind,lines);
  if (kind==='asistencia') f.lastAssistance=s.currentDate;
  const d = f.debts.find(d=>d.id===q.debtId);
  if (d && (kind === 'amortización' || kind === 'refinanciación' || kind === 'liquidación')) {
    if (offer.interest > 0) {
      lines.push({ kind: 'atrasos', item: 'Intereses', ref: d.id, entity: d.creditor, amount: offer.interest, milestone: true });
      d.unpaid = 0;
    }
    paid(d, s.currentDate, amount, offer.interest, lines, true);
  }
  f.current = { ...f.current, overdue: dueTotal(f.debts, s.currentDate), arrears: Math.max(0, f.current.arrears - offer.interest) };
  const summary = `${(amount + offer.interest).toFixed(2)} mil M$ · ${creditors[creditor].name}` +
    (q.grant ? '. Ayuda extraordinaria sin devolución.' : kind === 'liquidación' ? '. El préstamo queda liquidado.'
      : kind === 'amortización' ? '. Se reduce el principal.' : ` · ${offer.rate} % anual durante ${offer.term} meses. Es crédito reembolsable.`);
  const lender = creditors[creditor].name;
  const headline = q.grant ? 'El Tesoro recibe ayuda sin obligación de devolverla'
    : kind === 'liquidación' ? 'El Tesoro liquida un préstamo'
      : kind === 'amortización' ? 'El Tesoro reduce el principal de un préstamo'
        : kind === 'refinanciación' ? 'El Tesoro refinancia parte de la deuda'
          : kind === 'asistencia' ? 'El Tesoro obtiene un crédito de asistencia' : 'El Tesoro emite nueva deuda';
  const sumPaid = formatUsdExact(amount + offer.interest);
  const lead = q.grant ? `${lender} aporta ${formatUsdExact(amount)} para atender pagos atrasados.`
    : kind === 'liquidación' || kind === 'amortización'
      ? `La operación con ${lender} supone un pago de ${sumPaid}.`
      : `${lender} financia ${formatUsdExact(amount)} a ${offer.term} meses, con un interés anual del ${formatSpanishNumber(offer.rate, 2)} %.`;
  return financeNews(post({...s,finance:f},lines),'Tesoro · '+kind,summary,
    clamp(offer.delta/offer.terms.gdp*50,-2,2),'hacienda',representative(s,creditor)?.id,0,{
      editorial: {
        headline, lead,
        ...(offer.interest > 0 && { paragraphs: [`El pago incluye ${formatUsdExact(offer.interest)} de intereses pendientes.`] }),
        context: [{ kind: 'treasury-creditor', id: creditor }], protagonistId: null,
      },
    });
}

export function configureCredit(s: GameState, automatic: boolean, limit: number) {
  if (!s.finance || !canTakeDirectExecutiveDecision(s) || !Number.isFinite(limit) || limit<0 || limit>5 ||
    (automatic===s.finance.automatic && limit===s.finance.limit)) return s;
  return financeNews({...s,finance:{...s.finance,automatic,limit}},'Financiación automática',
    automatic ? 'El límite mensual queda en el '+limit+' % del PIB nominal. Cada disposición depende de la oferta.' : 'El Tesoro suspende las emisiones automáticas.',0,'hacienda',undefined,0,{
      editorial: {
        headline: automatic ? 'El Tesoro fija el límite de la financiación automática' : 'El Tesoro suspende las emisiones automáticas',
        lead: automatic ? `La financiación puede alcanzar hasta el ${formatSpanishNumber(limit)} % del PIB nominal al mes. El importe efectivo depende de la oferta de crédito.`
          : 'La Tesorería deja de acudir automáticamente al crédito para cubrir pagos.',
        context: [{ kind: 'treasury-section', id: 'credit-settings' }], protagonistId: null,
      },
    });
}

/** Cash priority is enforced for the entire batch before recording it. */
export function settleBills(s: GameState, bills: Posting[], onTerritorialPayment?: (bill: Posting, amount: number) => void) {
  const date = s.currentDate;
  const f: Finance = {...s.finance!,debts:s.finance!.debts.map(d=>({...d})).sort(byDue),pending:[]};
  const lines: Posting[] = [];
  let cash = s.nations[s.playerNationId].treasury;
  const payments = new Map<string,number>();
  const salaryPaidUSD = new Map<string, number>();
  const accruals = f.debts.map(debt => monthlyDebtInterest(debt.principal, debt.rate));
  const optional = bills.filter(bill => bill.territorialPurchase === 'adicional');
  const ordinary = bills.filter(bill => bill.territorialPurchase !== 'adicional');
  const needed = sum([...s.finance!.pending,...ordinary].map(b=>b.amount)) + dueTotal(f.debts,date)
    + sum(accruals) + sum(f.debts.map(d=>d.unpaid));
  const offer = creditTerms(s, 'nacional');
  const draw = Math.min(needed-cash+Math.min(needed*.25,nominalGDP(s)*.008),offer.limit,nominalGDP(s)*f.limit/100);
  if (f.automatic && draw>1e-8) {
    issue(f,date,'nacional',draw,offer.rate,offer.term,'automática',lines);
    cash+=draw;
  }
  const pay = (amount: number) => {
    const paid = Math.min(cash,amount);
    cash-=paid;
    return paid;
  };
  const settle = (line: Posting, old = false, coverage = 1) => {
    const salary = line.item === PRESIDENTIAL_SALARY;
    const recipient = salary ? line.entity : undefined;
    const alreadyPaid = recipient ? salaryPaidUSD.get(recipient) ?? 0 : 0;
    const openingBalance = recipient ? personalBalanceUSD(s, recipient) : undefined;
    const room = openingBalance === undefined ? line.amount : usdToLedger(Math.max(0, Number.MAX_SAFE_INTEGER - openingBalance - alreadyPaid));
    const requested = Math.min(line.amount * coverage, room);
    let payable = requested;
    if (salary && cash < requested) {
      const wholeUSD = ledgerToUSD(cash);
      payable = usdToLedger(usdToLedger(wholeUSD) <= cash ? wholeUSD : wholeUSD - 1);
    }
    const amount = pay(payable);
    if (recipient && amount > 0) salaryPaidUSD.set(recipient, alreadyPaid + ledgerToUSD(amount));
    const rest = salary ? usdToLedger(ledgerToUSD(line.amount) - ledgerToUSD(amount)) : line.amount - amount;
    if (amount) lines.push({...line,amount,kind:old?'atrasos':'gasto', ...(salary && { milestone: true })});
    if (!old && line.territorialPurchase) onTerritorialPayment?.(line, amount);
    if (rest > (salary ? 0 : 1e-9)) {
      if (!old) lines.push({...line,amount:rest,kind:'devengo'});
      f.pending.push({...line,amount:rest});
    }
  };
  const essential = (p: Posting) => ['Pensiones','Personal','Prestaciones','Desempleo','Nómina policial', PRESIDENTIAL_SALARY].includes(p.item)
    || p.ministry === 'transporte' && ['Dotación legal de radares', 'Compensación de tarifas'].includes(p.item);
  for (const line of ordinary.filter(essential)) settle(line);
  for (const line of s.finance!.pending) settle(line,true);
  for (const [i,d] of f.debts.entries()) {
    const meta = {item:'Intereses',entity:d.creditor,ref:d.id};
    const old = pay(d.unpaid);
    const amount = accruals[i] ?? 0;
    const interest = pay(amount);
    if (old) lines.push({...meta,kind:'atrasos',amount:old});
    if (interest) lines.push({...meta,kind:'gasto',amount:interest});
    if (amount>interest) lines.push({...meta,kind:'devengo',amount:amount-interest});
    d.unpaid = d.unpaid-old+amount-interest;
    payments.set(d.id,interest+old);
  }
  for (const d of f.debts) paid(d,date,pay(matured(d,date)),payments.get(d.id)!,lines);
  const byService = new Map<string, Posting[]>();
  const serviceKey = (bill: Posting) => bill.ministry + '/' + bill.item;
  for (const bill of ordinary) if (bill.territorialPurchase === 'ordinaria') {
    const key = serviceKey(bill);
    const group = byService.get(key);
    if (group) group.push(bill);
    else byService.set(key, [bill]);
  }
  for (const bill of ordinary.filter(p => !essential(p))) {
    if (bill.territorialPurchase !== 'ordinaria') settle(bill);
    else {
      const key = serviceKey(bill);
      const group = byService.get(key);
      if (!group) continue;
      byService.delete(key);
      const coverage = Math.min(1, cash / Math.max(1e-10, sum(group.map(row => row.amount))));
      for (const row of group) settle(row, false, coverage);
    }
  }
  // Additional service purchases use remaining cash. A purchase not made creates no liability or credit draw.
  const optionalCoverage = Math.min(1, cash / Math.max(1e-10, sum(optional.map(bill => bill.amount))));
  for (const bill of optional) {
    const amount = pay(bill.amount * optionalCoverage);
    if (amount) lines.push({ ...bill, amount });
    onTerritorialPayment?.(bill, amount);
  }
  const grouped = new Map<string,Posting>();
  for (const line of f.pending) {
    const key = line.item === PRESIDENTIAL_SALARY ? line.ref! : [line.ministry,line.item,line.region].join('/');
    const prior = grouped.get(key);
    if (prior) prior.amount+=line.amount;
    else grouped.set(key,line);
  }
  f.pending=[...grouped.values()];
  const arrears = sum(f.pending.map(p=>p.amount)) + sum(f.debts.map(d=>d.unpaid));
  const overdue = dueTotal(f.debts,date);
  f.distress=arrears+overdue>.000001 ? f.distress+1 : 0;
  f.current={...f.current,arrears,overdue};
  return post({...s,finance:f},lines);
}
