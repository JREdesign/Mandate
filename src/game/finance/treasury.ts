import { LAWS, LAW_BY_ID } from '../civicData';
import { ministryActivity } from '../ministryData';
import { newsHeadline, newsLead } from '../news';
import { lawTitle } from '../policies';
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
const treasuryLawIds = new Set(treasuryLaws.map(law => law.id));

/** A short public chronicle. The underlying act, news item and ledger keep their own lifetimes. */
export function treasuryMilestones(state: GameState) {
  const laws = state.civic.history.filter(entry => treasuryLawIds.has(entry.lawId) || LAW_BY_ID[entry.lawId]?.ministry === 'hacienda');
  const templates = ministryActivity(state.newsFeed, { ministryId: 'hacienda' }).map(({ event }) => event);
  const fiscalNews = state.newsFeed.filter(event => event.nationId === state.playerNationId && event.id.startsWith('hacienda-')
    && event.references?.some(ref => ref.kind === 'ministry' && ref.id === 'hacienda')
    && event.headline !== 'Financiación automática' && !event.headline.startsWith('Financiación de '));
  const events = new Map([...templates, ...fiscalNews].map(event => [event.id, event]));
  const entries = [
    ...laws.map(entry => ({ id: entry.id, date: entry.date, title: lawTitle(entry), status: entry.status,
      lawId: treasuryLawIds.has(entry.lawId) ? entry.lawId : undefined, summary: 'Resolución del expediente legislativo.' })),
    ...Array.from(events.values(), event => ({ id: event.id, date: event.date, title: newsHeadline(event), status: 'Crónica',
      lawId: undefined, summary: newsLead(event) })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return entries.slice(0, 20);
}

const incomeGroups = [
  ['IRPF', ['irpf']],
  ['IVA', ['iva']],
  ['Cotizaciones', ['cotizacion-patronal', 'cotizacion-trabajador', 'cotizacion-autonomos']],
  ['Sociedades', ['sociedades']],
] as const;
const expenseGroups = [
  ['Protección social y empleo', ['asuntos-sociales', 'trabajo']],
  ['Sanidad y educación', ['sanidad', 'educacion']],
  ['Transporte y vivienda', ['transporte', 'vivienda']],
  ['Defensa y seguridad', ['defensa', 'interior']],
] as const;

function groupAmounts(amounts: Amounts, groups: ReadonlyArray<readonly [string, readonly string[]]>, rest: string) {
  const entries = Object.entries(amounts);
  const row = (name: string, parts: [string, number][]) => ({ name, amount: parts.reduce((sum, [, value]) => sum + value, 0), parts });
  return [...groups.map(([name, keys]) => row(name, entries.filter(([id]) => keys.includes(id)))),
    row(rest, entries.filter(([id]) => !groups.some(([, keys]) => keys.includes(id))))];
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
    cash, debt, debtRatio: nominal > 0 ? debt * 100 / nominal : undefined, report, current: f.current,
    taxPeriod: report.latest ?? budget, comparison, taxChange, fiscalBalance: fiscalBalanceReport(f), history, budget,
    income: groupAmounts(budget?.sources ?? {}, incomeGroups, 'Otros ingresos'),
    expenses: groupAmounts(budget?.ministries ?? {}, expenseGroups, 'Resto de carteras'),
    ...treasuryBriefing(state, report, comparison),
  };
}
