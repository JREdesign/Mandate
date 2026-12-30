import { daysBetween } from '../calendar';
import { budgetChange, rememberBudgetChange } from '../finance/budgetRepercussions';
import { financeNews } from '../finance/news';
import { formatUsdExact } from '../nationState';
import { ministryPlans } from '../finance/spending';
import type { GameState } from '../types';
import { justiceBudgetAvailable, justiceLevel } from './budget';
import { JUSTICE_BY_AREA, type JusticeArea } from './profile';

export function quoteJusticeBudget(state: GameState, id: JusticeArea, level: number, previous?: number) {
  if (!state.justice) return;
  const before = ministryPlans(state, undefined, undefined, undefined, previous === undefined ? undefined : { [id]: previous }).justicia.justice?.lines.find(line => line.id === id);
  const after = ministryPlans(state, undefined, undefined, undefined, { [id]: level }).justicia.justice?.lines.find(line => line.id === id);
  if (!before || !after) return;
  return { before, after, change: (after.planned - before.planned) * 12 };
}

export function setJusticeBudget(state: GameState, id: JusticeArea, level: number): GameState {
  if (!justiceBudgetAvailable(state, id, level)) return state;
  const reference = { kind: 'ministry-budget', id: 'justicia/' + id } as const;
  const change = budgetChange(state, reference, justiceLevel(state, id));
  const previous = change.baseline;
  const title = 'Financiación de Justicia · ' + JUSTICE_BY_AREA[id][1];
  const next = { ...state, justice: { ...state.justice!, levels: { ...state.justice!.levels, [id]: level } } };
  const relevant = Math.abs(level - previous) >= 6;
  if (!change.announced && (!relevant || state.newsFeed.some(event => event.headline === title && daysBetween(event.date, state.currentDate) < 30)))
    return rememberBudgetChange(next, change);
  const quote = quoteJusticeBudget(state, id, level, change.pending ? previous : undefined);
  const name = JUSTICE_BY_AREA[id][1].toLocaleLowerCase('es');
  return financeNews(next, title, 'La asignación cambia ' + Math.abs(level - previous) * 2 + ' puntos porcentuales respecto de la referencia. Los resultados siguen los pagos efectivos.',
    (level - previous) / 25, 'justicia', state.civic.cabinet.justicia ?? undefined, 0, {
      budget: { change, name, level, relevant },
      editorial: {
        headline: `Justicia revisa la financiación de ${name}`,
        lead: quote && quote.change !== 0 ? `La asignación anual prevista ${quote.change > 0 ? 'aumenta' : 'se reduce'} en ${formatUsdExact(Math.abs(quote.change))}. Los servicios se ajustarán conforme se realicen los pagos.`
          : 'El ajuste de la partida se reflejará en el servicio conforme se realicen los pagos.',
        context: [reference], protagonistId: null,
      },
    });
}
