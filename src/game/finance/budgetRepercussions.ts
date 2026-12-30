import { addMonths } from '../calendar';
import { formatSpanishInteger, formatSpanishMonthLong } from '../concepts';
import { addNews, nationalNews } from '../news';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, SimulatedNewsEvent } from '../types';

type BudgetReference = { kind: 'ministry-budget' | 'treasury-spending'; id: string };
type Reaction = Parameters<typeof scheduleRepercussion>[1];

export function budgetChange(state: GameState, reference: BudgetReference, previous: number) {
  const closesOn = addMonths(state.currentDate.slice(0, 7) + '-01', 1);
  const scope = `${reference.kind}/${reference.id}`;
  const pending = state.civic.pendingRepercussions.find(row => row.budgetChange?.scope === scope && row.budgetChange.closesOn === closesOn);
  return { reference, scope, closesOn, baseline: pending?.budgetChange?.baseline ?? previous, pending, announced: !!pending?.relatedNewsId };
}

export type BudgetPublication = {
  change: ReturnType<typeof budgetChange>;
  name: string;
  level: number;
  relevant: boolean;
};

/** A quiet adjustment may precede a later announcement or be reversed before the next close. */
export function rememberBudgetChange(state: GameState, { scope, closesOn, baseline, pending }: ReturnType<typeof budgetChange>) {
  return pending ? state : scheduleRepercussion(state, { id: `asignacion/${scope}/${closesOn}`, kind: 'presupuesto',
    title: 'Ajuste de la asignación', budgetChange: { scope, baseline, closesOn } });
}

export function publishBudgetChange(state: GameState, publication: BudgetPublication, announcement: SimulatedNewsEvent, reaction: Reaction) {
  const { change: { reference, scope, closesOn, baseline, pending, announced }, name, level, relevant } = publication;
  const id = announced && pending ? pending.id : announcement.id;
  const period = formatSpanishMonthLong(addMonths(closesOn, -1));
  const correctionId = `${id}-rectificacion`;
  let story = { ...announcement, budgetAnnouncement: true as const };
  if (announced) {
    const restored = level === baseline;
    const title = restored ? `El Gobierno restablece la asignación de ${name}` : `El Gobierno vuelve a ajustar la asignación de ${name}`;
    const formatted = formatSpanishInteger(level);
    const amount = reference.kind === 'treasury-spending' ? `el ${formatted} % de la dotación de referencia` : `el nivel ${formatted}`;
    const summary = restored ? `La asignación recupera ${amount} que tenía antes del anuncio. El cambio se comunicó antes del cierre de ${period}.`
      : `Tras revisar el anuncio, el Gobierno fija la asignación en ${amount}. El balance de ${period} mostrará los pagos realizados con la asignación que esté vigente al cierre.`;
    const references = [reference];
    story = { ...nationalNews(state, { id: correctionId, headline: title, summary, category: 'economia', relatedNewsId: id,
      references, editorial: { headline: title, lead: summary, context: references, protagonistId: null } }), budgetAnnouncement: true };
  }
  // Keep the original account of the announcement and one update with the current decision.
  const earlierCorrection = announced && state.newsFeed.some(row => row.id === correctionId);
  const withNews = addNews(earlierCorrection ? { ...state, newsFeed: state.newsFeed.filter(row => row.id !== correctionId) } : state, [story]);
  const candidate = { ...withNews, civic: { ...withNews.civic, pendingRepercussions: withNews.civic.pendingRepercussions.filter(row => row.id !== pending?.id) } };
  if (earlierCorrection) candidate.unreadNewsCount = state.unreadNewsCount;
  const effects = relevant && level !== baseline ? reaction : undefined;
  return scheduleRepercussion(candidate, { ...effects, id, kind: 'presupuesto', title: story.headline, relatedNewsId: story.id,
    references: story.references, budgetChange: { scope, baseline, closesOn },
    organizationReactions: effects?.organizationReactions && { ...effects.organizationReactions, id } });
}
