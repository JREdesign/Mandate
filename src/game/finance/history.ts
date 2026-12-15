import { addMonths, formatMonthYear } from '../calendar';
import { MONTHLY_HISTORY_LIMIT, retainAnnual, yearInDate } from '../statisticalHistory';
import { total } from './ledger';
import { SPAIN_FISCAL_REFERENCE, SPAIN_HISTORICAL_MONTH_WEIGHTS, SPAIN_HISTORICAL_SPENDING_WEIGHTS,
  SPAIN_HISTORICAL_TAX_WEIGHTS } from './spainHistory';
import type { Amounts, Finance, FinanceOpeningReference, FinanceReportPeriod, InheritedFinancePeriod } from './types';

const annualBaseline = SPAIN_FISCAL_REFERENCE.at(-1)!;
const incomeSeason = SPAIN_HISTORICAL_MONTH_WEIGHTS.income.reduce((sum, value) => sum + value, 0);
const expenseSeason = SPAIN_HISTORICAL_MONTH_WEIGHTS.expense.reduce((sum, value) => sum + value, 0);

function scaledAmounts(values: Amounts, factor: number): Amounts {
  return Object.fromEntries(Object.entries(values).map(([id, value]) => [id, value * factor]));
}

function inheritedYear(reference: FinanceOpeningReference, row: (typeof SPAIN_FISCAL_REFERENCE)[number]): InheritedFinancePeriod {
  const opening = row.year === annualBaseline.year;
  const scale = reference.nominal / annualBaseline.gdp;
  const nominal = opening ? reference.nominal : row.gdp * scale;
  const income = nominal * row.income;
  const balance = nominal * row.balance;
  const expense = income - balance;
  const taxes = nominal * row.taxes;
  const interest = row.interest * scale;
  const sources = scaledAmounts(SPAIN_HISTORICAL_TAX_WEIGHTS, taxes / total(SPAIN_HISTORICAL_TAX_WEIGHTS));
  const ministries = scaledAmounts(SPAIN_HISTORICAL_SPENDING_WEIGHTS, (expense - interest) / total(SPAIN_HISTORICAL_SPENDING_WEIGHTS));
  sources['Tasas, rentas y otros ingresos'] = income - taxes;
  ministries.hacienda += interest;
  return { inherited: true, date: `${row.year}-12-01`, months: 12, nominal, debt: opening ? reference.debt : nominal * row.debt,
    ...(opening && { cash: reference.cash }), income, expense, balance, taxes, interest, sources, ministries };
}

export function inheritedFinanceYear(f: Finance) {
  if (f.openingReference?.profile === 'espana-2027') return inheritedYear(f.openingReference, annualBaseline);
}

function inheritedMonths(year: InheritedFinancePeriod, previous: InheritedFinancePeriod): InheritedFinancePeriod[] {
  return SPAIN_HISTORICAL_MONTH_WEIGHTS.income.map((weight, i) => {
    const incomeShare = weight / incomeSeason;
    const expenseShare = SPAIN_HISTORICAL_MONTH_WEIGHTS.expense[i] / expenseSeason;
    const income = year.income * incomeShare;
    const expense = year.expense * expenseShare;
    const progress = (i + 1) / 12;
    return {
      inherited: true, date: addMonths(year.date, i - 11), months: 1,
      nominal: i === 11 ? year.nominal : previous.nominal + (year.nominal - previous.nominal) * progress,
      debt: i === 11 ? year.debt : previous.debt + (year.debt - previous.debt) * progress,
      ...(i === 11 && { cash: year.cash }), income, expense, balance: income - expense,
      taxes: year.taxes * incomeShare, interest: year.interest * expenseShare,
      sources: scaledAmounts(year.sources, incomeShare), ministries: scaledAmounts(year.ministries, expenseShare),
    };
  });
}

/** Referencias estadísticas para la consulta. El libro conserva exclusivamente los cierres de campaña. */
export function financeHistory(f: Finance, date: string): { monthly: FinanceReportPeriod[]; annual: FinanceReportPeriod[] } {
  const reference = f.openingReference;
  if (reference?.profile !== 'espana-2027') return { monthly: f.monthly, annual: f.annual };
  const inherited = SPAIN_FISCAL_REFERENCE.map(row => inheritedYear(reference, row));
  const monthly: FinanceReportPeriod[] = f.monthly.length >= MONTHLY_HISTORY_LIMIT ? f.monthly
    : [...inheritedMonths(inherited.at(-1)!, inherited.at(-2)!), ...f.monthly].slice(-MONTHLY_HISTORY_LIMIT);
  return { monthly, annual: retainAnnual([...inherited, ...f.annual], date, yearInDate) };
}

export const isInheritedFinance = (period: FinanceReportPeriod): period is InheritedFinancePeriod => 'inherited' in period;
export const fiscalMonthLabel = (date: string) => formatMonthYear(yearInDate({ date }), Number(date.slice(5, 7)));

export interface FiscalComparison {
  current: FinanceReportPeriod;
  previous: FinanceReportPeriod;
  cadence: 'month' | 'year';
}

export function compareFiscalPeriods(latest: FinanceReportPeriod | undefined, history: ReturnType<typeof financeHistory>): FiscalComparison | undefined {
  if (latest) {
    const previous = history.monthly.find(period => period.date === addMonths(latest.date, -12));
    return previous && { current: latest, previous, cadence: 'month' };
  }
  const [previous, current] = history.annual.slice(-2);
  if (previous?.months === 12 && current?.months === 12 && addMonths(previous.date, 12) === current.date) {
    return { current, previous, cadence: 'year' };
  }
}
