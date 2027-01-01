import { addMonths } from '../calendar';
import { planExchange, settleExchange } from '../exchange/trade';
import { getMinistryById, type MinistryId } from '../ministries';
import type { GameState } from '../types';
import { JUDICIAL_FINES } from './catalog';
import { inheritedFinanceYear } from './history';
import { consolidate, increment, total } from './ledger';
import { commitments, ministryPlans, territorialExtraForecast } from './spending';
import { householdAccounts } from './taxes';
import type { Amounts, Finance, Period } from './types';

const ministryRevenueSources: Partial<Record<MinistryId, readonly string[]>> = {
  interior: ['Tasas administrativas de Interior', 'Licencias de mercado regulado'],
  justicia: [JUDICIAL_FINES, 'tasas-judiciales'],
  transporte: ['peajes', 'matriculacion', 'circulacion'],
};

function fiscalYearPeriods(finance: Finance, date: string) {
  const year = date.slice(0, 4);
  return [...finance.monthly.filter(period => period.date.startsWith(year)), finance.current];
}

export function ministryLineName(ministry: MinistryId, item: string) {
  const prefix = `${getMinistryById(ministry).name} · `;
  return item.startsWith(prefix) ? item.slice(prefix.length) : item;
}

function ministryLines(lines: Amounts, ministry: MinistryId) {
  const amounts: Amounts = {};
  const prefix = `${ministry}/`;
  for (const [id, value] of Object.entries(lines)) {
    if (id.startsWith(prefix)) increment(amounts, ministryLineName(ministry, id.slice(prefix.length)), value);
  }
  return amounts;
}

/** Read the portfolio's movements with their original attribution and the breakdown available for that period. */
export function ministryFiscalPeriods(state: GameState, ministry: Exclude<MinistryId, 'hacienda'>) {
  const finance = state.finance!;
  const year = fiscalYearPeriods(finance, state.currentDate);
  function read(period: Period): Period {
    const sources = Object.fromEntries((ministryRevenueSources[ministry] ?? [])
      .filter(id => id in period.sources).map(id => [id, period.sources[id]]));
    const sourceTotal = total(sources);
    const income = period.ministryIncome ? period.ministryIncome[ministry] ?? 0 : sourceTotal;
    const expense = period.ministries[ministry] ?? 0;
    return { ...period, income, expense, balance: income - expense,
      sources: sourceTotal <= income + 1e-10 ? sources : {}, lines: ministryLines(period.lines, ministry),
      paidLines: period.paidLines && ministryLines(period.paidLines, ministry),
      taxes: ministry === 'transporte' ? Math.max(0, income - (sources.peajes ?? 0)) : 0, interest: 0 };
  }
  const current = read(consolidate(year)!);
  if (year.some(period => period.ministries[ministry] > 0 && !period.paidLines)) delete current.paidLines;
  return { current, history: { monthly: finance.monthly.map(read), annual: finance.annual.map(read) } };
}

export function fiscalBalanceReport(f: Finance) {
  const recent = f.monthly.slice(-12);
  if (recent.length) {
    const balance = recent.reduce((sum, period) => sum + period.balance, 0);
    return { balance, ratio: balance * 100 / f.current.nominal, months: recent.length, date: recent.at(-1)!.date, inherited: false };
  }
  const inherited = inheritedFinanceYear(f);
  if (inherited) return { balance: inherited.balance, ratio: inherited.balance * 100 / inherited.nominal,
    months: inherited.months, date: inherited.date, inherited: true };
}

/** Settle a month at current capacity on a snapshot, for consumption and tax comparisons. */
export function projectMarketState(s: GameState) {
  if (!s.territorialEconomy || !s.exchange?.basket) return;
  const snapshot = { ...s, currentDate: addMonths(s.currentDate.slice(0, 7) + '-01', 1) };
  return settleExchange(snapshot, planExchange(snapshot));
}

export function projectMarketHouseholds(s: GameState) {
  const market = projectMarketState(s);
  if (!market) return;
  const { households, travel } = householdAccounts(market);
  return { households, travel };
}

export function vatProjectionBasis(s: GameState, openingMarket?: ReturnType<typeof projectMarketHouseholds>) {
  if (!s.territorialEconomy || !s.exchange) return;
  const opening = !s.exchange.tourism && !s.exchange.products.some(product => product.goods);
  const accounts = opening ? openingMarket ?? projectMarketHouseholds(s) : householdAccounts(s);
  if (!accounts) return;
  return { consumption: accounts.households + accounts.travel, opening };
}

export function reports(s: GameState) {
  const f=s.finance!;
  const year=s.currentDate.slice(0,4);
  const recent=consolidate(f.monthly.slice(-12));
  const ytd={...consolidate(fiscalYearPeriods(f, s.currentDate))!, commitments: commitments(s)};
  const plans=ministryPlans(s);
  const ordinary=Object.values(plans).reduce((a,p)=>a+p.monthly,0);
  const remainingMonths = 12 - ytd.months;
  const averageIncome = recent ? recent.income / recent.months : undefined;
  const estimatedIncome = averageIncome === undefined ? undefined : averageIncome * remainingMonths;
  const territorialExtra = total(territorialExtraForecast(s, remainingMonths, plans));
  const estimatedExpense = ordinary * remainingMonths + territorialExtra;
  const expectedIncome = estimatedIncome === undefined ? undefined : ytd.income + estimatedIncome;
  const expectedExpense = ytd.expense + estimatedExpense;
  const forecast = {
    year, remainingMonths, incomeSampleMonths: recent?.months ?? 0,
    income: { recorded: ytd.income, monthly: averageIncome, estimated: estimatedIncome, total: expectedIncome },
    expense: { recorded: ytd.expense, monthly: remainingMonths > 0 ? estimatedExpense / remainingMonths : ordinary,
      estimated: estimatedExpense, total: expectedExpense, territorialExtra },
    balance: expectedIncome === undefined ? undefined : expectedIncome - expectedExpense,
  };
  return { latest:f.monthly.at(-1), ytd, previous:f.annual.at(-1), recent, forecast,
    ordinaryMonthly:ordinary, remaining:total(ytd.commitments), plans };
}
