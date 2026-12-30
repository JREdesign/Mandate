import type { GameState } from '../types';
import { total } from './ledger';
import { reports } from './reports';
import type { Amounts, Period } from './types';

const ministry = 'exteriores';
const worksLine = 'Obras en el extranjero';

function foreignLines(lines: Amounts) {
  return Object.fromEntries(Object.entries(lines).filter(([id]) => id.startsWith(`${ministry}/`))
    .map(([id, amount]) => [id.slice(ministry.length + 1), amount]));
}

function foreignPeriod(period: Period): Period {
  const income = period.ministryIncome?.[ministry] ?? 0;
  const expense = period.ministries[ministry] ?? 0;
  return { ...period, income, expense, balance: income - expense, sources: {}, taxes: 0, interest: 0, lines: foreignLines(period.lines) };
}

/** Read the same year-to-date ledger and administrative plan as the Treasury report. */
export function foreignAccounts(state: GameState) {
  const finance = state.finance;
  if (!finance || !state.territorialEconomy || !state.exterior) return;
  const { ytd, plans } = reports(state);
  const current = foreignPeriod(ytd);
  const plan = plans[ministry].exterior!;
  const year = state.currentDate.slice(0, 4);
  const yearToDate = [...finance.monthly.filter(period => period.date.startsWith(year)), finance.current];
  const hasPaymentBreakdown = yearToDate.every(period => period.paidLines !== undefined || !period.ministries[ministry]);
  // The ledger reports payments of earlier arrears separately from these paid expense entries.
  const paid = hasPaymentBreakdown && ytd.paidLines ? foreignLines(ytd.paidLines) : undefined;
  const pending = (finance.pending ?? []).filter(posting => posting.ministry === ministry).reduce((sum, posting) => sum + posting.amount, 0);
  const annualAllocations: Amounts = { Personal: plan.payroll * 12,
    ...Object.fromEntries<number>(plan.lines.map(line => [line.item, line.planned * 12])) };
  return {
    current, hasAccounts: current.months > 0 || current.expense > 0 || current.income > 0,
    paid: paid && total(paid), works: paid?.[worksLine] ?? (paid ? 0 : undefined),
    committed: ytd.commitments[ministry] ?? 0, pending,
    annualOrdinary: plan.monthly * 12,
    annualAllocations,
    history: { monthly: finance.monthly.map(foreignPeriod), annual: finance.annual.map(foreignPeriod) },
  };
}
