import { MAX_LEVEL, MIN_LEVEL } from '../budgetLevels';
import { daysBetween } from '../calendar';
import { budgetChange, rememberBudgetChange } from '../finance/budgetRepercussions';
import { financeNews } from '../finance/news';
import { ministryPlans } from '../finance/spending';
import { formatUsdExact } from '../nationState';
import type { GameState } from '../types';
import { programActionAvailable } from '../enterprises/programs';
import { economyLevel } from './economicServices';
import { ECONOMY_AREAS, type EconomyArea } from './portfolioCatalog';

export function quoteEconomyBudget(state: GameState, id: EconomyArea, level: number, previous?: number) {
  if (!state.territorialEconomy || !state.enterprises) return;
  const plan = (draft?: number) => ministryPlans(state, undefined, undefined, undefined, undefined, undefined,
    draft === undefined ? undefined : { [id]: draft }).economia.economy?.find(line => line.id === id);
  const before = plan(previous), after = plan(level);
  if (before && after) return { before, after, change: (after.planned - before.planned) * 12 };
}

export function setEconomyBudget(state: GameState, id: EconomyArea, level: number) {
  const books = state.enterprises;
  if (!books || !programActionAvailable(state) || !Object.hasOwn(ECONOMY_AREAS, id) || !Number.isInteger(level)
    || level < MIN_LEVEL || level > MAX_LEVEL || level === economyLevel(state, id)) return state;
  const reference = { kind: 'ministry-budget', id: `economia/${id}` } as const;
  const decision = budgetChange(state, reference, economyLevel(state, id));
  const economicServices = books.economicServices ?? { levels: {} };
  const next = { ...state, enterprises: { ...books, economicServices: { ...economicServices, levels: { ...economicServices.levels, [id]: level } } } };
  const name = ECONOMY_AREAS[id].name;
  const title = `Financiación de Economía · ${name}`;
  const relevant = Math.abs(level - decision.baseline) >= 6;
  if (!decision.announced && (!relevant || state.newsFeed.some(item => item.headline === title && daysBetween(item.date, state.currentDate) < 30))) {
    return rememberBudgetChange(next, decision);
  }
  const amount = quoteEconomyBudget(state, id, level, decision.baseline)?.change ?? 0;
  const lead = amount ? `La asignación anual prevista ${amount > 0 ? 'sube' : 'baja'} en ${formatUsdExact(Math.abs(amount))}. El servicio se ajustará conforme se realicen los pagos.`
    : 'Economía revisa la asignación del servicio. Los pagos del mes determinarán su capacidad efectiva.';
  return financeNews(next, title, lead, (level - decision.baseline) / 25, 'economia', state.civic.cabinet.economia ?? undefined, 0, {
    budget: { change: decision, name, level, relevant },
    editorial: { headline: `Economía revisa la financiación de ${name.toLocaleLowerCase('es')}`, lead, context: [reference], protagonistId: null },
  });
}
