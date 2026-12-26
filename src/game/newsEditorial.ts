import { formatClockTime, isValidIsoDate, MONTHS_SHORT_ES, parseIsoDate } from './calendar';
import { formatSpanishDateLong, formatSpanishNumber } from './concepts';
import { archivedJudicialCase } from './justice/cases/memory';
import { newsReferenceDestination } from './navigation';
import { eventReferences, legislativeReferenceRecord, linkEntityText, newsHeadline, newsLead, newsReferenceLabel } from './news';
import { semanticModifierTone, type SemanticTone } from './publicOpinion';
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

export type EditorialEffectTone = SemanticTone;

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

const referenceKey = ({ kind, id }: NewsReference) => `${kind}:${id}`;

function publicJudicialSubject(state: GameState, id: string, publication: string) {
  const active = state.judicialCases?.find(row => row.id === id);
  if (active) return active.publicOn && active.publicOn <= publication ? active.lead.personId : undefined;
  const archived = archivedJudicialCase(state, id);
  // Archived records are public; the dispatch retains the date on which the subject was revealed.
  return archived?.personId;
}

function exactBillReference(event: SimulatedNewsEvent): NewsReference | undefined {
  const id = /^(?:news-propuesta-|news-pleno-)(ley-\d+)$/.exec(event.id)?.[1];
  return id ? { kind: 'legislative-file', id } : undefined;
}

/** Present only identifiers selected by the publisher, plus exact links recoverable from old dispatch IDs. */
export function articleReferences(state: GameState, event: SimulatedNewsEvent): NewsReference[] {
  const bill = exactBillReference(event);
  const context = event.editorial?.context ?? (bill ? [bill] : []);
  const references = [...new Map([...context, ...eventReferences(event)].map(ref => [referenceKey(ref), ref])).values()];
  const departmentOf = (ref: NewsReference) => {
    if (ref.kind === 'ministry-tab' || ref.kind === 'ministry-budget') return ref.id.split('/')[0];
    if (ref.kind === 'treasury-section') return 'hacienda';
    if (ref.kind === 'treasury-creditor') return 'hacienda';
    if (ref.kind === 'treasury-spending') return ref.id;
    if (ref.kind === 'interior-incident') return 'interior';
    if (ref.kind === 'judicial-case') return 'justicia';
    if (ref.kind === 'project') return state.construction?.projects.find(project => project.id === ref.id)?.ministry;
    if (ref.kind === 'legislative-file') {
      const file = legislativeReferenceRecord(state, ref.id);
      const law = file && { kind: 'law', id: file.lawId } as const;
      const target = law && newsReferenceDestination(state, law);
      return target && 'window' in target && target.window.id;
    }
  };
  const departments = new Set(references.map(departmentOf).filter(Boolean));
  const directoryOnly = event.scope === 'mundial' && event.summary !== event.summary.replace(FOREIGN_EXECUTIVE_NOTE, '');
  const judicial = references.filter(ref => ref.kind === 'judicial-case');
  const mentions = [newsHeadline(event), newsLead(event), ...event.editorial?.paragraphs ?? []].join(' ')
    .replace(FOREIGN_EXECUTIVE_NOTE, '');
  return references.filter(ref => {
    if (ref.kind === 'ministry' && departments.has(ref.id)) return false;
    if (ref.kind === 'law' && (bill || context.some(item => item.kind === 'legislative-file'))) return false;
    if (ref.kind === 'judicial-case') return Boolean(publicJudicialSubject(state, ref.id, event.date));
    if (ref.kind === 'person' && judicial.length && !judicial.some(row => publicJudicialSubject(state, row.id, event.date) === ref.id)) {
      const label = newsReferenceLabel(state, ref);
      if (!label || !mentionsPersonName(mentions, label)) return false;
    }
    if (ref.kind === 'person' && directoryOnly) {
      const label = newsReferenceLabel(state, ref);
      return Boolean(label && mentionsPersonName(mentions, label));
    }
    return true;
  });
}

export function articleHasUnavailableContext(state: GameState, event: SimulatedNewsEvent) {
  const original = [...event.editorial?.context ?? [], ...event.references ?? []];
  const bill = exactBillReference(event);
  if (bill) original.push(bill);
  return original.some(ref => {
    if (ref.kind === 'judicial-case') {
      // Do not announce a reserved case through an inaccessible-link notice.
      return !state.judicialCases?.some(row => row.id === ref.id) && !archivedJudicialCase(state, ref.id);
    }
    return !newsReferenceDestination(state, ref);
  });
}

const FOLLOWABLE_SUBJECTS = new Set<NewsReference['kind']>([
  'legislative-file', 'constitutional-reform', 'project', 'judicial-case', 'interior-incident', 'commitment', 'facility', 'deposit',
  'treasury-creditor', 'trade-agreement', 'agenda-event', 'territorial-service', 'company',
]);

function storyKeys(state: GameState, event: SimulatedNewsEvent) {
  const exactBill = exactBillReference(event);
  const references = [...event.editorial?.context ?? [], ...event.references ?? [], ...(exactBill ? [exactBill] : [])];
  return references.filter(ref => FOLLOWABLE_SUBJECTS.has(ref.kind)
    && (ref.kind !== 'judicial-case' || publicJudicialSubject(state, ref.id, event.date))).map(referenceKey);
}

/** Follow explicit coverage or prior articles on the same recorded object, within the retained feed. */
export function articleContinuity(state: GameState, event: SimulatedNewsEvent) {
  const keys = new Set(storyKeys(state, event));
  const stamp = `${event.date}T${event.time}`;
  const now = `${state.currentDate}T${formatClockTime(state.minutesOfDay)}`;
  const feed = state.newsFeed;
  const index = feed.findIndex(item => item.id === event.id);
  const antecedents: SimulatedNewsEvent[] = [];
  const followUps: SimulatedNewsEvent[] = [];
  for (const [position, candidate] of feed.entries()) {
    if (candidate.id === event.id) continue;
    const otherStamp = `${candidate.date}T${candidate.time}`;
    if (otherStamp > now) continue;
    const previous = otherStamp < stamp || otherStamp === stamp && position > index;
    if (candidate.id === event.relatedNewsId && otherStamp <= stamp) antecedents.unshift(candidate);
    else if (candidate.relatedNewsId === event.id) followUps.push(candidate);
    else if (previous && keys.size && storyKeys(state, candidate).some(key => keys.has(key))) antecedents.push(candidate);
  }
  return { antecedents: antecedents.slice(0, 3), followUps };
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
  if (event.certainty === 'rumor' || event.editorial?.protagonistId === null) return undefined;
  const declared = [...event.references ?? [], ...event.editorial?.context ?? []];
  const personRefs = declared.filter(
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
  const cases = declared.filter(ref => ref.kind === 'judicial-case');
  if (cases.length && !cases.some(ref => publicJudicialSubject(state, ref.id, event.date))) return undefined;
  if (event.editorial?.protagonistId !== undefined) {
    return contacts.find(contact => contact.id === event.editorial!.protagonistId);
  }

  // 1. Explicit judicial proceeding subject takes precedence when referenced.
  for (const ref of event.references ?? []) {
    if (ref.kind !== 'judicial-case') continue;
    const subjectId = publicJudicialSubject(state, ref.id, event.date);
    if (subjectId) {
      const subject = contacts.find(contact => contact.id === subjectId);
      if (subject) return subject;
    }
  }

  // 2. Referenced person explicitly named in the headline.
  const headlineMatches = contacts.filter(contact => mentionsPersonName(newsHeadline(event), contact.name));
  if (headlineMatches.length > 0) return headlineMatches.length === 1 ? headlineMatches[0] : undefined;

  // 3. Referenced person explicitly named in the substantive summary
  //    (excluding the generic foreign-executive directory note).
  const substantiveSummary =
    event.scope === 'mundial'
      ? newsLead(event).replace(FOREIGN_EXECUTIVE_NOTE, '').trim()
      : newsLead(event);
  const matches = contacts.filter(contact => mentionsPersonName(substantiveSummary, contact.name));
  return matches.length === 1 ? matches[0] : undefined;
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
  return semanticModifierTone(value, kind === 'attention' ? 'lower-is-better' : 'higher-is-better');
}

/**
 * Returns clickable related references for the full article view that are not already
 * presented as the country header, embedded entity links, or recorded issue rows.
 */
export function relatedArticleReferences(
  state: GameState,
  event: SimulatedNewsEvent,
): NewsReference[] {
  const references = articleReferences(state, event);
  const changedIssues = new Set(
    [...(event.issueChanges ?? []), ...(event.reaction?.issueChanges ?? [])].map(
      change => change.attention || change.satisfaction ? change.issue : undefined,
    ),
  );
  const embedded = new Set(
    [newsHeadline(event), newsLead(event), ...event.editorial?.paragraphs ?? []].flatMap(value =>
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

export function articleImpacts(event: SimulatedNewsEvent) {
  if (event.certainty === 'rumor') return [];
  return event.impacts.filter(impact => !impact.startsWith('Impulso sobre la actividad ')).map(impact => {
    const turnout = /^Participación (\d+(?:\.\d+)?) %$/u.exec(impact);
    if (turnout) return `Participación electoral del ${formatSpanishNumber(Number(turnout[1]))} %`;
    const label = impact.replace('Crec. PIB ', 'Tasa de crecimiento del PIB ');
    return /(?:^| · )(?:Estabilidad|Prestigio|Tecnología) [+-−]/u.test(label) ? label + ' puntos' : label;
  });
}

/**
 * Formats an ISO calendar date (`YYYY-MM-DD`) in long Spanish editorial style
 * (e.g., `15 de enero de 2027`).
 */
export function formatEditionDate(isoDate: string): string {
  return isValidIsoDate(isoDate) ? formatSpanishDateLong(isoDate) : isoDate;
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
  const headlinePx = Math.max(16, newsHeadline(item).trim().length) * 7.2;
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

