import { addMonths } from '../calendar';
import { sum } from '../policies';
import type { Debt } from './types';

const month = (date:string) => +date.slice(0,4)*12 + +date.slice(5,7);
export function nextMaturity(d:Debt) {
  if (!d.installments || !d.principal) return d.due;
  const { count,cadence } = d.installments;
  const remaining = Math.ceil(d.principal*count/d.initial-1e-9);
  return addMonths(d.due,-cadence*Math.max(0,remaining-1));
}

export function matured(d: Debt,date: string) {
  if (date>=d.due) return d.principal;
  if (!d.installments) return 0;
  // Prepayments cover the earliest maturities. Missed instalments remain due.
  const {count,cadence} = d.installments;
  const future = Math.ceil((month(d.due)-month(date))/cadence);
  return Math.max(0,d.principal - d.initial * future / count);
}

export const byDue = (a: Debt,b: Debt) => nextMaturity(a).localeCompare(nextMaturity(b)) || a.id.localeCompare(b.id);
export const dueTotal = (debts: Debt[], date: string) => sum(debts.map(d=>matured(d,date)));
export const monthlyDebtInterest = (principal: number, rate: number) => principal * rate / 1200;
export const interestDue = (debts: Debt[]) => sum(debts.map(debt => monthlyDebtInterest(debt.principal, debt.rate)));

export const openObligation = (debt: Debt) => debt.principal > 0 || debt.unpaid > 0;

/** Ordinary amounts falling due at each monthly close, at current contractual terms. */
export function debtCalendar(debts: Debt[], date: string, offset = 0, count = 12) {
  const start = date.slice(0, 7) + '-01';
  const active = debts.filter(debt => debt.principal > 0);
  return Array.from({ length: count }, (_, index) => {
    const elapsed = offset + index;
    const close = addMonths(start, elapsed + 1);
    const before = elapsed ? addMonths(start, elapsed) : date;
    let principal = 0;
    let interest = 0;
    for (const debt of active) {
      const alreadyDue = matured(debt, before);
      principal += Math.max(0, matured(debt, close) - alreadyDue);
      const balance = elapsed ? Math.max(0, debt.principal - alreadyDue) : debt.principal;
      interest += monthlyDebtInterest(balance, debt.rate);
    }
    return { date: close, principal, interest, total: principal + interest };
  }).filter(payment => payment.total > 1e-8);
}
