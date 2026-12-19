import { recordMonth, retainAnnual, yearInDate } from '../statisticalHistory';
import { addMonths } from '../calendar';
import { latestEconomy } from '../economy/accounts';
import type { GameState } from '../types';
import type { Amounts, Debt, Entry, Finance, FinanceOpeningReference, Period, Posting } from './types';
import { isTaxReceipt, JUDICIAL_FINES, PRESIDENTIAL_SALARY } from './catalog';
import { personalHistoryCutoff } from '../personalFinances';

export const nominalGDP = (s: GameState) => s.territorialEconomy
  ? latestEconomy(s.territorialEconomy).national.nominalGdp : s.nations[s.playerNationId].gdp;
export const total = (a: Amounts) => Object.values(a).reduce((sum, n) => sum + n, 0);
export const principal = (debts: Debt[]) => debts.reduce((sum, d) => sum + d.principal, 0);
export const increment = (a: Amounts, id: string, value: number) => { a[id] = (a[id] ?? 0) + value; };

function opening(date: string, cash: number, debt: number, nominal: number): Period {
  return { date, opening: cash, cash, debt, nominal, months: 0, receipts: 0, payments: 0, income: 0, expense: 0, balance: 0,
    taxes: 0, interest: 0, interestPaid: 0, issued: 0, repaid: 0, arrears: 0, overdue: 0, sources: {}, ministries: {},
    lines: {}, paidLines: {}, ministryIncome: {}, regions: {}, works: {}, commitments: {}, planned: {} };
}

export function startFinance(state: GameState, openingProfile?: FinanceOpeningReference['profile']): GameState {
  if (state.finance || !state.nations[state.playerNationId]) return state;
  const n = state.nations[state.playerNationId];
  const nominal = nominalGDP(state);
  const debt = nominal * n.debtRatio / 100;
  const date = state.currentDate.slice(0, 7) + '-01';
  const openingReference = openingProfile && { profile: openingProfile, nominal, debt, cash: n.treasury };
  // Snapshot of outstanding debt. No issue, receipt or fictitious past payments.
  const debts = Array.from({ length: 2 }, (_, i): Debt => ({
    id: 'inicial-' + (i + 1), creditor: i % 2 ? 'exterior' : 'nacional', initial: debt / 2, principal: debt / 2,
    installments: { count: 30, cadence: 4 },
    rate: i % 2 ? 2.6 : 2.2, start: addMonths(date, -120), due: addMonths(date, 2 * i + 118),
    origin: 'heredada', paidInterest: 0, unpaid: 0, history: [], status: 'vigente',
  }));
  return { ...state, finance: { sequence: 0, current: opening(date, n.treasury, debt, nominal), monthly: [], annual: [],
    ...(openingReference && { openingReference }),
    entries: [], archive: [], funding: {}, capacity: {}, debts, pending: [], confidence: 78, automatic: true,
    limit: 3, distress: 0, taxPrices: 0 } };
}

const flows = ['months','receipts','payments','income','expense','balance','taxes','interest','interestPaid','issued','repaid'] as const;
const breakdowns = ['sources','ministries','lines','regions','works','planned'] as const;

/** Add flows, keep the first opening and the last stocks. */
export function consolidate(periods: Period[]) {
  const last = periods.at(-1);
  if (!last) return;
  const a = { ...last, opening: periods[0].opening };
  for (const key of flows) a[key] = periods.reduce((sum, p) => sum + p[key], 0);
  if (periods.every(p => p.householdConsumption !== undefined)) {
    a.householdConsumption = periods.reduce((sum, p) => sum + p.householdConsumption!, 0);
  } else delete a.householdConsumption;
  if (a.months !== 1) delete a.realTakeHomePay;
  for (const key of breakdowns) {
    a[key] = {};
    for (const p of periods) for (const [id, v] of Object.entries(p[key])) increment(a[key], id, v);
  }
  for (const key of ['ministryIncome', 'paidLines'] as const) {
    if (!periods.some(p => p[key])) continue;
    const amounts: Amounts = {};
    for (const p of periods) for (const [id, value] of Object.entries(p[key] ?? {})) increment(amounts, id, value);
    a[key] = amounts;
  }
  return a;
}

const signs = { ingreso: 1, gasto: -1, emisión: 1, principal: -1, adquisición: -1, recuperación: 1, compromiso: 0,
  liberación: 0, reserva: -1, reintegro: 1, ejecución: 0, devengo: 0, atrasos: -1, exención: 0 };

/** The sole writer of the playable Treasury. All amounts in billions of current USD. */
export function post(input: GameState, postings: Posting[]): GameState {
  const s = startFinance(input);
  const f = s.finance!;
  const n = s.nations[s.playerNationId];
  const a = { ...f.current };
  for (const key of breakdowns) a[key] = { ...a[key] };
  a.ministryIncome = { ...a.ministryIncome };
  a.paidLines = { ...a.paidLines };
  const entries: Entry[] = [];
  let sequence = f.sequence;
  for (const line of postings) {
    const { kind, item, amount, region, entity, ministry = 'hacienda' } = line;
    if (!Number.isFinite(amount) || amount < -1e-8) throw Error('Importe inválido · ' + item);
    if (amount <= 0) continue;
    const cash = amount * signs[kind];
    const pending = kind === 'devengo' || kind === 'compromiso' || kind === 'reserva';
    const released = kind === 'liberación' || kind === 'reintegro';
    const incoming = cash > 0 || kind === 'exención';
    entries.push({ source: incoming ? entity ?? item : ministry, destination: incoming ? ministry : entity ?? item,
      ref: item, ...line, id: 'tesoro-' + ++sequence, ministry, cash, unit: 'mil millones USD', date: s.currentDate,
      status: pending ? 'pendiente' : released ? 'liberado' : cash ? 'liquidado' : 'aplicado' });
    a.receipts += Math.max(0, cash);
    a.payments += Math.max(0, -cash);
    if (kind === 'ingreso') {
      increment(a.sources, item, amount);
      increment(a.ministryIncome, ministry, amount);
      a.income += amount;
      if (isTaxReceipt(item)) a.taxes += amount;
    }
    if (kind === 'gasto') increment(a.paidLines, ministry + '/' + item, amount);
    if (kind === 'gasto' || kind === 'devengo' || kind === 'ejecución') {
      increment(a.ministries, ministry, amount);
      increment(a.lines, ministry + '/' + item, amount);
      a.expense += amount;
      if (item === 'Intereses') a.interest += amount;
      if (region) {
        increment(a.regions, region, amount);
        if (item === 'Obras') increment(a.works, region, amount);
      }
    }
    if (item === 'Intereses' && cash < 0) a.interestPaid += amount;
    if (kind === 'emisión') a.issued += amount;
    if (kind === 'principal') a.repaid += amount;
  }
  a.balance = a.income - a.expense;
  a.cash = n.treasury + entries.reduce((sum, e) => sum + e.cash, 0);
  if (a.cash < -1e-7) throw Error('Pago sin cobertura');
  a.cash = Math.max(0, a.cash);
  a.debt = principal(f.debts);
  a.nominal = nominalGDP(s);
  return { ...s, finance: { ...f, sequence, current: a, entries: [...f.entries, ...entries] },
    nations: { ...s.nations, [n.id]: { ...n, treasury: a.cash, debtRatio: a.debt * 100 / Math.max(.001, a.nominal) } } };
}

/** General payment details expire. Contract terms, totals and milestone references remain. */
export function retainDebtPayments(debts: Debt[], date: string): Debt[] {
  return debts.map(debt => {
    const history = retainAnnual(debt.history, date, yearInDate);
    return history === debt.history ? debt : { ...debt, history };
  });
}

export function closePeriod(f: Finance, date: string): Finance {
  const p = { ...f.current, months: 1 };
  const currentYear = date.endsWith('-01-01')
    ? consolidate([...f.monthly.filter(m => yearInDate(m) === yearInDate(p)), p]) : undefined;
  const annual = currentYear ? retainAnnual([...f.annual, currentYear], date, yearInDate) : f.annual;
  const monthly = recordMonth(f.monthly, p);
  const debts = currentYear ? retainDebtPayments(f.debts, date) : f.debts;
  const cut = addMonths(date, -2);
  const personalCut = personalHistoryCutoff(date);
  const archive = [...f.archive, ...f.entries.filter(entry => entry.date < cut && entry.milestone)]
    .filter(entry => entry.date > personalCut || (entry.item !== PRESIDENTIAL_SALARY && entry.item !== JUDICIAL_FINES));
  return { ...f, current: { ...opening(date, p.cash, p.debt, p.nominal), commitments: p.commitments, arrears: p.arrears, overdue: p.overdue },
    monthly, annual, debts, entries: f.entries.filter(entry => entry.date >= cut), archive };
}
