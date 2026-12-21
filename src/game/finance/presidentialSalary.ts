import { addMonths, daysBetween } from '../calendar';
import { currentGovernment, governmentTermEnd } from '../constitution/rules';
import { billValue, currentValue } from '../policies';
import type { CivicState, GameState } from '../types';
import { PRESIDENTIAL_SALARY, usdToLedger } from './catalog';
import { openingPresidentialPay, PRESIDENTIAL_REMUNERATION } from './remunerationLaw';
import type { Posting } from './types';

export function presidentialSalaryAnnualUSD(state: Pick<GameState, 'civic'>) {
  return currentValue(state.civic, PRESIDENTIAL_REMUNERATION);
}

function approvedPayChanges(civic: CivicState) {
  return civic.history.filter(row => row.lawId === PRESIDENTIAL_REMUNERATION && row.status === 'aprobada')
    .reverse().sort((a, b) => a.date.localeCompare(b.date));
}

function payBeforeFirstChange(civic: CivicState, changes: ReturnType<typeof approvedPayChanges>) {
  return changes[0]?.previousValue ?? (changes.length ? openingPresidentialPay(civic.nationId ?? '724') : currentValue(civic, PRESIDENTIAL_REMUNERATION));
}

/** Reuse the voted acts for the floor, including the rate already in force at the left boundary. */
export function lowestRecentPresidentialPay(civic: CivicState, date: string) {
  const start = addMonths(date, -24);
  const changes = approvedPayChanges(civic);
  let minimum = payBeforeFirstChange(civic, changes);
  for (const change of changes) {
    if (change.date > date) break;
    const annualUSD = billValue(change);
    minimum = change.date <= start ? annualUSD : Math.min(minimum, annualUSD);
  }
  return minimum;
}

function cumulativePay(annualUSD: number, monthsBefore: number, daysInMonth: number, daysFromStart: number) {
  const numerator = BigInt(annualUSD) * BigInt(monthsBefore * daysInMonth + daysFromStart);
  const divisor = BigInt(12 * daysInMonth);
  return Number((numerator + divisor / 2n) / divisor);
}

/** Month priority/arrears stay in Finance. An act and a mandate apply from their effective day inclusive. */
export function presidentialSalaryBills(state: GameState, closesOn: string): Posting[] {
  if (!closesOn.endsWith('-01')) return [];
  const from = addMonths(closesOn, -1);
  const current = currentGovernment(state);
  const expiry = governmentTermEnd(state);
  const monthsBefore = Number(from.slice(5, 7)) - 1;
  const daysInMonth = daysBetween(from, closesOn);
  const changes = approvedPayChanges(state.civic);
  const initial = payBeforeFirstChange(state.civic, changes);
  const amounts = new Map<string, number>();
  const terms = state.constitution.governmentTerms
    .filter(term => term.since < closesOn && (!term.endedOn || term.endedOn > from))
    .sort((a, b) => a.since.localeCompare(b.since));
  let paidThrough = from;
  for (const term of terms) {
    let start = term.since > paidThrough ? term.since : paidThrough;
    const termEnd = term.endedOn ?? (term === current ? expiry : null) ?? closesOn;
    const end = termEnd < closesOn ? termEnd : closesOn;
    if (start >= end) continue;
    let amount = 0;
    const accrue = (annualUSD: number, begin: string, finish: string) =>
      cumulativePay(annualUSD, monthsBefore, daysInMonth, daysBetween(from, finish)) -
      cumulativePay(annualUSD, monthsBefore, daysInMonth, daysBetween(from, begin));
    let annualUSD = initial;
    for (const change of changes) {
      if (change.date >= end) break;
      if (change.date > start) {
        amount += accrue(annualUSD, start, change.date);
        start = change.date;
      }
      annualUSD = billValue(change);
    }
    amount += accrue(annualUSD, start, end);
    if (amount > 0) amounts.set(term.personId, (amounts.get(term.personId) ?? 0) + amount);
    paidThrough = end;
  }
  return [...amounts].map(([personId, amount]) => ({ kind: 'gasto', ministry: 'hacienda', item: PRESIDENTIAL_SALARY,
    amount: usdToLedger(amount), entity: personId, ref: `sueldo-presidencial/${from.slice(0, 7)}/${personId}` }));
}
