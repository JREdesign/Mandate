import { isValidIsoDate, MONTHS_SHORT_ES, parseIsoDate } from './calendar';
import { archivedJudicialCase } from './justice/cases/memory';
import { knownJudicialCase } from './justice/cases/queries';
import { newsReferenceDestination } from './navigation';
import { eventReferences, linkEntityText } from './news';
import type {
  GameState,
  NewsReference,
  PoliticalContact,
  SimulatedNewsEvent,
  WorldEventScope,
} from './types';

export type NewsScopeFilter = 'todas' | WorldEventScope;

export interface EditorialEdition {
  lead?: SimulatedNewsEvent;
  secondary: SimulatedNewsEvent[];
  dispatches: SimulatedNewsEvent[];
  total: number;
}

export type EditorialEffectTone = 'favorable' | 'unfavorable' | 'neutral';

export function filterNewsByScope(
  events: readonly SimulatedNewsEvent[],
  scope: NewsScopeFilter,
): SimulatedNewsEvent[] {
  if (scope === 'todas') return [...events];
  return events.filter(item => item.scope === scope);
}

export function countNewsByScope(
  events: readonly SimulatedNewsEvent[],
): Record<NewsScopeFilter, number> {
  let nacional = 0;
  let mundial = 0;
  for (const item of events) {
    if (item.scope === 'nacional') nacional += 1;
    else mundial += 1;
  }
  return { todas: events.length, nacional, mundial };
}

/**
 * Deterministic editorial distribution derived exclusively from `state.newsFeed`.
 * Guarantees every visible event appears exactly once, preserves real publication
 * chronology and priority (`priority === 'alta'`), and never invents entries.
 */
export function composeNewsEdition(
  events: readonly SimulatedNewsEvent[],
  scope: NewsScopeFilter,
): EditorialEdition {
  const visible = filterNewsByScope(events, scope);
  if (!visible.length) {
    return { lead: undefined, secondary: [], dispatches: [], total: 0 };
  }
  const lead = visible.find(item => item.priority === 'alta') ?? visible[0];
  const remaining = visible.filter(item => item.id !== lead.id);
  const secondary = remaining.slice(0, 2);
  const dispatches = remaining.slice(2);
  return {
    lead,
    secondary,
    dispatches,
    total: visible.length,
  };
}

const FOREIGN_EXECUTIVE_NOTE =
  /\s*La ficha de [^.]* identifica a [^.]* como interlocutor ejecutivo\.?/gu;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mentionsPersonName(text: string, name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed || !text) return false;
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(trimmed)}(?![\\p{L}\\p{N}])`, 'iu');
  return pattern.test(text);
}

/**
 * Identifies an unambiguous personal protagonist strictly from explicit
 * `{ kind: 'person' }` references attached to the dispatch.
 *
 * - Preserves historical identity even when a contact later retires, changes post, or dies.
 * - Never defaults to the country's president or an organization's current representative.
 * - Ignores boilerplate foreign-executive directory notes when the person is not otherwise
 *   a protagonist of the dispatch.
 */
export function resolveNewsProtagonist(
  state: GameState,
  event: SimulatedNewsEvent,
): PoliticalContact | undefined {
  const personRefs = (event.references ?? []).filter(
    (ref): ref is { kind: 'person'; id: string } => ref.kind === 'person',
  );
  if (!personRefs.length) return undefined;

  const contacts: PoliticalContact[] = [];
  const seen = new Set<string>();
  for (const ref of personRefs) {
    if (seen.has(ref.id)) continue;
    seen.add(ref.id);
    const contact = state.civic.contacts.find(item => item.id === ref.id);
    if (contact) contacts.push(contact);
  }
  if (!contacts.length) return undefined;

  // 1. Explicit judicial proceeding subject takes precedence when referenced.
  for (const ref of event.references ?? []) {
    if (ref.kind !== 'judicial-case') continue;
    const active = knownJudicialCase(state, ref.id);
    const archived = !active ? archivedJudicialCase(state, ref.id) : undefined;
    const subjectId = active?.lead.personId ?? archived?.personId;
    if (subjectId) {
      const subject = contacts.find(contact => contact.id === subjectId);
      if (subject) return subject;
    }
  }

  // 2. Referenced person explicitly named in the headline.
  const headlineMatch = contacts.find(contact => mentionsPersonName(event.headline, contact.name));
  if (headlineMatch) return headlineMatch;

  // 3. Referenced person explicitly named in the substantive summary
  //    (excluding the generic foreign-executive directory note).
  const substantiveSummary =
    event.scope === 'mundial'
      ? event.summary.replace(FOREIGN_EXECUTIVE_NOTE, '').trim()
      : event.summary;
  const summaryMatch = contacts.find(contact => mentionsPersonName(substantiveSummary, contact.name));
  if (summaryMatch) return summaryMatch;

  return undefined;
}

/**
 * D-205 semantic direction for recorded effects:
 * - Concern (`attention`): increase is unfavorable, decrease is favorable.
 * - Satisfaction (`satisfaction`): increase is favorable, decrease is unfavorable.
 * - Popularity (`popularity`): preserves real sign.
 * - Organization reaction (`organization`): positive is favorable, negative is unfavorable.
 */
export function semanticEffectTone(
  kind: 'attention' | 'satisfaction' | 'popularity' | 'organization',
  value: number,
): EditorialEffectTone {
  if (!Number.isFinite(value) || value === 0) return 'neutral';
  if (kind === 'attention') return value > 0 ? 'unfavorable' : 'favorable';
  return value > 0 ? 'favorable' : 'unfavorable';
}

/**
 * Returns clickable related references for the full article view that are not already
 * presented as the country header, embedded entity links, or recorded issue rows.
 */
export function relatedArticleReferences(
  state: GameState,
  event: SimulatedNewsEvent,
): NewsReference[] {
  const references = eventReferences(event);
  const changedIssues = new Set(
    [...(event.issueChanges ?? []), ...(event.reaction?.issueChanges ?? [])].map(
      change => change.issue,
    ),
  );
  const embedded = new Set(
    [event.headline, event.summary].flatMap(value =>
      linkEntityText(state, value, references).flatMap(part =>
        part.reference ? [`${part.reference.kind}:${part.reference.id}`] : [],
      ),
    ),
  );
  return references.filter(
    ref =>
      !(ref.kind === 'nation' && ref.id === event.nationId) &&
      !embedded.has(`${ref.kind}:${ref.id}`) &&
      !(ref.kind === 'issue' && changedIssues.has(ref.id)) &&
      Boolean(newsReferenceDestination(state, ref)),
  );
}

/**
 * Formats an ISO calendar date (`YYYY-MM-DD`) in long Spanish editorial style
 * (e.g., `15 de enero de 2027`).
 */
export function formatEditionDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/**
 * Formats an ISO campaign date (`YYYY-MM-DD`) in compact ticker format `DD/mmm`
 * (e.g., `2027-03-02` -> `02/mar`).
 */
export function formatNewsTickerDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const { month, day } = parseIsoDate(isoDate);
  return `${String(day).padStart(2, '0')}/${MONTHS_SHORT_ES[month - 1]}`;
}

/** Preserves the 5-item capacity of the original breaking-news ticker. */
export const NEWS_TICKER_LIMIT = 5;

/**
 * Selects the most recent real dispatches from `state.newsFeed` for the top ticker.
 * Preserves the feed's real chronological order and never invents placeholder items.
 */
export function selectNewsTickerItems(
  events: readonly SimulatedNewsEvent[],
  limit = NEWS_TICKER_LIMIT,
): SimulatedNewsEvent[] {
  if (limit <= 0 || events.length === 0) return [];
  return events.slice(0, limit);
}

/**
 * Estimates the visual pixel width of a single ticker item (flag, compact date, optional
 * unconfirmed marker, headline text, and separator) to keep scroll velocity consistent.
 */
function estimateTickerItemWidthPx(item: SimulatedNewsEvent): number {
  const baseChromePx = 136; // padding + flag + compact date (DD/mmm) + gaps + separator
  const rumorBadgePx = item.certainty === 'rumor' ? 92 : 0;
  const headlinePx = Math.max(16, item.headline.trim().length) * 7.2;
  return baseChromePx + rumorBadgePx + headlinePx;
}

/**
 * Repeats the selected real items visually within one half-track when there are very few
 * dispatches so that a 1920px desktop viewport never shows an empty gap before looping.
 * Every repeated slot references the exact same real `SimulatedNewsEvent` and `id`.
 */
export function buildNewsTickerSegment(
  items: readonly SimulatedNewsEvent[],
  minSegmentWidthPx = 2100,
): SimulatedNewsEvent[] {
  if (items.length === 0) return [];
  const baseWidth = items.reduce((sum, item) => sum + estimateTickerItemWidthPx(item), 0);
  const repeats = Math.max(1, Math.min(8, Math.ceil(minSegmentWidthPx / Math.max(1, baseWidth))));
  const segment: SimulatedNewsEvent[] = [];
  for (let i = 0; i < repeats; i += 1) {
    segment.push(...items);
  }
  return segment;
}

/**
 * Computes a comfortable, constant-speed CSS animation duration (in seconds) for one
 * half-track (`translateX(0)` -> `translateX(-50%)`) so longer sequences never race.
 */
export function computeNewsTickerDurationSeconds(
  segment: readonly SimulatedNewsEvent[],
  targetPxPerSecond = 62,
): number {
  if (segment.length === 0) return 24;
  const totalWidth = segment.reduce((sum, item) => sum + estimateTickerItemWidthPx(item), 0);
  return Math.max(20, Math.round((totalWidth / Math.max(1, targetPxPerSecond)) * 10) / 10);
}

