import { LAWS, LAW_BY_ID } from '../civicData';
import type { GameState } from '../types';
import { TAX_BASES } from './catalog';
import { compareFiscalPeriods, financeHistory } from './history';
import { consolidate } from './ledger';
import { fiscalBalanceReport, reports } from './reports';
import { fiscalChange, treasuryBriefing } from './treasuryAdvice';
import type { Amounts } from './types';

export const treasuryLaws = [
  ...Object.keys(TAX_BASES).map(id => LAW_BY_ID[id]),
  ...LAWS.filter(law => law.ministry === 'hacienda' && !law.legacy && !Object.hasOwn(TAX_BASES, law.id)),
];

const incomeGroups = [
  ['IRPF', ['irpf']],
  ['IVA', ['iva']],
  ['Cotizaciones', ['cotizacion-patronal', 'cotizacion-trabajador']],
  ['Sociedades', ['sociedades']],
] as const;
const expenseGroups = [
  ['Protección social y empleo', ['asuntos-sociales', 'trabajo']],
  ['Sanidad y educación', ['sanidad', 'educacion']],
  ['Transporte y vivienda', ['transporte', 'vivienda']],
  ['Defensa y seguridad', ['defensa', 'interior']],
] as const;

function groupAmounts(amounts: Amounts, groups: ReadonlyArray<readonly [string, readonly string[]]>, rest: string) {
  const grouped = groups.map(([name, keys]) => ({ name, amount: keys.reduce((sum, id) => sum + (amounts[id] ?? 0), 0) }));
  const other = Object.entries(amounts).reduce((sum, [id, value]) =>
    groups.some(([, keys]) => keys.includes(id)) ? sum : sum + value, 0);
  return [...grouped, { name: rest, amount: other }];
}

/** Read the accounts and existing fiscal signals for the minister's briefing. */
export function treasuryOverview(state: GameState) {
  const f = state.finance!;
  const report = reports(state);
  const history = financeHistory(f, state.currentDate);
  const comparison = compareFiscalPeriods(report.latest, history);
  const taxChange = comparison && fiscalChange(comparison.current.taxes, comparison.previous.taxes);
  const { cash, debt, nominal } = f.current;
  const year = state.currentDate.slice(0, 4);
  const budget = consolidate(f.monthly.filter(month => month.date.startsWith(year))) ?? history.annual.at(-1);
  return {
    cash, debt, debtRatio: nominal > 0 ? debt * 100 / nominal : undefined,
    taxPeriod: report.latest ?? budget, comparison, taxChange, fiscalBalance: fiscalBalanceReport(f), history, budget,
    income: groupAmounts(budget?.sources ?? {}, incomeGroups, 'Otros ingresos'),
    expenses: groupAmounts(budget?.ministries ?? {}, expenseGroups, 'Resto de carteras'),
    ...treasuryBriefing(state, report, comparison),
  };
}
