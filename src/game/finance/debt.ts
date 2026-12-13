import { addMonths } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { clamp, round2, sum } from '../policies';
import type { GameState } from '../types';
import { consolidate, nominalGDP, post, principal } from './ledger';
import { matured, byDue, dueTotal } from './maturities';
import { financeNews } from './news';
import { SPAIN } from './spain';
import type { Debt, Finance, Posting } from './types';

export const creditors = SPAIN.creditorIds;
export type Creditor = keyof typeof creditors;
export type Operation = 'emisión' | 'amortización' | 'refinanciación' | 'asistencia';
export interface Request { kind: Operation; amount: number; creditor: Creditor; debtId?: string; grant?: boolean }
export const representative = (s: GameState,id: Creditor) =>
  s.civic.contacts.find(p=>p.postId==='personalidad-'+creditors[id].post && !p.deceased && !p.retiredOn);
export { byDue, dueTotal, nextMaturity, interestDue } from './maturities';
export const isAid = (id: Creditor) => id==='fondo' || id==='bilateral';

export function creditScore(s: GameState) {
  const f = s.finance!;
  const n = s.nations[s.playerNationId];
  const year = consolidate(f.monthly.slice(-12));
  if (!year) return f.confidence;
  const service = year.interest / Math.max(.001,year.income);
  const shortfall = -year.balance / Math.max(.001,year.income);
  const burden = year.debt / Math.max(.001,year.nominal);
  const defaults = f.monthly.slice(-24).filter(p=>p.arrears+p.overdue>.001).length;
  const target = 81 + (n.stability-70)*.21 + clamp(n.gdpGrowth,-8,6)*1.6 - 13*(burden-1)
    - 90*service - 80*shortfall - 2*defaults - (f.distress ? 24 : 0);
  return round2(clamp(f.confidence*.82 + clamp(target)*.18));
}

function terms(s: GameState, creditor: Creditor, replace = 0) {
  const f = s.finance!;
  const gdp = nominalGDP(s);
  const confidence = f.confidence;
  const aid = isAid(creditor);
  const rate = round2(Math.max(.9, 1.6 + (100-confidence)*.060 + creditors[creditor].spread));
  const term = aid ? 144 : confidence>=65 ? 96 : confidence>=42 ? 60 : 36;
  const revenues = consolidate(f.monthly.slice(-12));
  const receipts = revenues ? revenues.income * 12 / Math.max(1,revenues.months) : .43*gdp;
  const headroom = receipts * (1.45 + confidence*.043) - principal(f.debts) + replace;
  const liquidity = gdp * Math.max(0,confidence-20)/1350 - f.current.issued;
  const limit = aid ? gdp * (creditor==='fondo' ? .035 : .015) : Math.max(0,Math.min(liquidity,headroom));
  return { rate, term, limit };
}

export function quoteDebt(s: GameState, q: Request) {
  const { kind, creditor, amount } = q;
  const f = s.finance!;
  const debt = f.debts.find(d=>d.id===q.debtId && d.principal>0);
  const refi = kind==='refinanciación';
  const pay = kind==='amortización';
  const aid = kind==='asistencia';
  const offer = terms(s, creditor, refi ? Math.min(debt?.principal??0,amount) : 0);
  const grant = !!q.grant && aid && creditor==='fondo';
  const limit = grant ? Math.min(f.current.arrears,nominalGDP(s)*.0015) : pay ? Math.min(debt?.principal??0,s.nations[s.playerNationId].treasury)
    : refi ? Math.min(offer.limit,debt?.principal??0) : offer.limit;
  const rate = pay || grant ? 0 : offer.rate;
  const term = pay || grant ? 0 : offer.term;
  const delta = pay ? -amount : refi ? 0 : amount;
  const result = { rate,term,limit,delta,debtDelta:grant ? 0 : delta,cost:amount*rate*term/1200, error:'' };
  if (!canTakeDirectExecutiveDecision(s)) result.error='Se requieren competencias ejecutivas.';
  else if (q.grant && (!grant || f.distress<3 || !f.current.arrears))
    result.error='El fondo solo ofrece ayudas para atrasos tras tres meses seguidos de impagos.';
  else if ((pay || refi) && !debt) result.error='Selecciona deuda pendiente.';
  else if (!pay && aid!==isAid(creditor)) result.error='Acreedor incompatible con esta operación.';
  else if (aid && !f.distress && f.confidence>=45 && f.current.cash>nominalGDP(s)*.01)
    result.error='La asistencia requiere tensión de liquidez, impagos o confianza inferior a 45.';
  else if (aid && f.lastAssistance && addMonths(f.lastAssistance,12)>s.currentDate) result.error='Asistencia ya negociada en los últimos doce meses.';
  else if (aid && f.confidence<8 && creditor==='bilateral') result.error='El Estado extranjero ha retirado su oferta.';
  else if (!Number.isFinite(amount) || amount<=0 || amount>limit) result.error='El importe debe ser positivo y caber en el límite disponible.';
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

export function executeDebt(s: GameState,q: Request) {
  const offer = quoteDebt(s,q);
  if (offer.error) return s;
  const {kind,amount,creditor} = q;
  const f = {...s.finance!,debts:s.finance!.debts.map(d=>({...d}))};
  const lines: Posting[] = [];
  if (q.grant) lines.push({ kind:'ingreso',item:'Ayuda no reembolsable',amount,ref:'ayuda-'+s.currentDate,entity:creditor,milestone:true });
  else if (kind!=='amortización') issue(f,s.currentDate,creditor,amount,offer.rate,offer.term,kind,lines);
  if (kind==='asistencia') f.lastAssistance=s.currentDate;
  const d = f.debts.find(d=>d.id===q.debtId);
  if (d && (kind==='amortización' || kind==='refinanciación')) paid(d,s.currentDate,amount,0,lines,true);
  f.current = {...f.current,overdue:dueTotal(f.debts,s.currentDate)};
  const lender = kind==='amortización' ? d!.creditor as Creditor : creditor;
  const summary = amount.toFixed(2)+' mil M$ · '+creditors[lender].name+
    (q.grant ? '. Ayuda extraordinaria sin devolución.' : kind==='amortización' ? '. Se reduce el principal.' : ' · '+offer.rate+' % anual durante '+offer.term+' meses. Es crédito reembolsable.');
  return financeNews(post({...s,finance:f},lines),'Tesoro · '+kind,summary,
    clamp(offer.delta/nominalGDP(s)*50,-2,2),'hacienda',representative(s,lender)?.id);
}

export function configureCredit(s: GameState, automatic: boolean, limit: number) {
  if (!s.finance || !canTakeDirectExecutiveDecision(s) || !Number.isFinite(limit) || limit<0 || limit>5 ||
    (automatic===s.finance.automatic && limit===s.finance.limit)) return s;
  return financeNews({...s,finance:{...s.finance,automatic,limit}},'Financiación automática',
    automatic ? 'El límite mensual queda en el '+limit+' % del PIB nominal. Cada disposición depende de la oferta.' : 'El Tesoro suspende las emisiones automáticas.',0);
}

/** Cash priority is enforced for the entire batch before recording it. */
export function settleBills(s: GameState, bills: Posting[]) {
  const date = s.currentDate;
  const f: Finance = {...s.finance!,debts:s.finance!.debts.map(d=>({...d})).sort(byDue),pending:[]};
  const lines: Posting[] = [];
  let cash = s.nations[s.playerNationId].treasury;
  const payments = new Map<string,number>();
  const accruals = f.debts.map(d=>d.principal*d.rate/1200);
  const needed = sum([...s.finance!.pending,...bills].map(b=>b.amount)) + dueTotal(f.debts,date)
    + sum(accruals) + sum(f.debts.map(d=>d.unpaid));
  const offer = terms(s,'nacional');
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
  const settle = (line: Posting, old = false) => {
    const amount = pay(line.amount);
    const rest = line.amount - amount;
    if (amount) lines.push({...line,amount,kind:old?'atrasos':'gasto'});
    if (rest>1e-9) {
      if (!old) lines.push({...line,amount:rest,kind:'devengo'});
      f.pending.push({...line,amount:rest});
    }
  };
  const essential = (p: Posting) => ['Pensiones','Personal','Prestaciones','Desempleo'].includes(p.item);
  for (const line of bills.filter(essential)) settle(line);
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
  for (const bill of bills.filter(p=>!essential(p))) settle(bill);
  const grouped = new Map<string,Posting>();
  for (const line of f.pending) {
    const key = [line.ministry,line.item,line.region].join('/');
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
