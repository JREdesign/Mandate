import { addMonths } from './calendar';

export const MONTHLY_HISTORY_LIMIT = 24;
export const ANNUAL_HISTORY_LIMIT = 30;

export const yearOfDate = (date: string) => Number(date.slice(0, 4));
export const yearAtClose = (record: { date: string }) => yearOfDate(record.date) - 1;
export const yearInDate = (record: { date: string }) => yearOfDate(record.date);
export const yearFromStart = (record: { from: string }) => yearOfDate(record.from);

// Statistical series are chronological. Keep the existing array while every record is in range.
function retainTail<T>(rows: T[], isInWindow: (row: T) => boolean): T[] {
  const first = rows.findIndex(isInWindow);
  return first === 0 || !rows.length ? rows : first === -1 ? [] : rows.slice(first);
}

export function recordMonth<T>(rows: T[], record: T): T[] {
  return [...rows.slice(1 - MONTHLY_HISTORY_LIMIT), record];
}

export function retainMonthly<T extends { date: string }>(rows: T[], date: string): T[] {
  const earliest = addMonths(date.slice(0, 7) + '-01', 1 - MONTHLY_HISTORY_LIMIT);
  return retainTail(rows, row => row.date >= earliest);
}

export function retainAnnual<T>(rows: T[], date: string, periodYear: (row: T) => number): T[] {
  const oldest = yearOfDate(date) - ANNUAL_HISTORY_LIMIT;
  return retainTail(rows, row => periodYear(row) >= oldest);
}
