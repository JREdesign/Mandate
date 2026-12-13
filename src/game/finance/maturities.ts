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
export const interestDue = (debts: Debt[]) => sum(debts.map(d=>d.rate*d.principal/1200));
