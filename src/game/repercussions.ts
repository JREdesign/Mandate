import { MINUTES_PER_DAY, addDays, formatClockTime } from './calendar';
import { randomDraw } from './characters';
import { recordCorruption } from './integrity';
import { addNews, nationalNews } from './news';
import { applyIssueChanges, fadingModifierValue, popularityExplanation } from './opinions';
import { clamp, round1 } from './policies';
import { organizationById } from './organizations';
import { canActPublicly } from './constitution/rules';
import type { GameState, NewsReference, OpinionModifier, PendingRepercussion, RepercussionKind, SimulatedNewsEvent } from './types';

const DELAY_HOURS: Record<RepercussionKind, readonly [min: number, max: number]> = {
  declaracion: [1, 3], entrevista: [2, 6], reunion: [2, 12], escandalo: [1, 12], ley: [6, 48], presupuesto: [24, 72], economia: [6, 30], obra: [24, 72], reforma: [18, 54],
};

export function scheduleRepercussion(
  state: GameState,
  { kind, ...input }: Omit<PendingRepercussion, 'date' | 'minute'> & { kind: RepercussionKind },
): GameState {
  const { pendingRepercussions, recentRepercussions } = state.civic;
  if (pendingRepercussions.some(item => item.id === input.id) || recentRepercussions.some(item => item.id === input.id)) return state;
  const [min, max] = DELAY_HOURS[kind];
  const offset = min * 60 + randomDraw(state.civic.seed, `repercusion/${input.id}`, (max - min) * 60 + 1);
  const minutes = state.minutesOfDay + offset;
  const pending: PendingRepercussion = {
    ...input, date: addDays(state.currentDate, Math.floor(minutes / MINUTES_PER_DAY)), minute: minutes % MINUTES_PER_DAY,
  };
  return { ...state, civic: { ...state.civic, pendingRepercussions: [...pendingRepercussions, pending] } };
}

type ScheduledRepercussion = Parameters<typeof scheduleRepercussion>[1];

/** Use this when the underlying fact is already public and the reaction still has its own date. */
export function announcePublicRepercussion(state: GameState, { coverage, ...input }: ScheduledRepercussion & {
  coverage: NonNullable<PendingRepercussion['coverage']>;
}) {
  const { headline, summary, category, certainty } = coverage;
  const id = `news-repercusion-${input.id}`;
  const next = addNews(state, [nationalNews(state, { id, headline, summary, category, certainty, references: input.references })]);
  return next === state ? state : scheduleRepercussion(next, { ...input, relatedNewsId: id });
}

interface ImmediateRepercussion {
  story: SimulatedNewsEvent;
  points: number;
  days: number;
  reference: NewsReference;
  replace?: readonly OpinionModifier[];
  clearPenalty?: boolean;
}

/** Record an observed change and keep only its current contribution in the ordinary modifier list. */
export function applyImmediateRepercussion(state: GameState, { story, points, days, reference, replace = [], clearPenalty }: ImmediateRepercussion) {
  const { id, headline: title, date, time } = story;
  const { civic, leader } = state;
  if (state.newsFeed.some(item => item.id === id) || civic.recentRepercussions.some(item => item.id === id)
    || civic.president.modifiers.some(item => item.id === id)) return state;
  const popularity = round1(clamp(leader.popularity + points));
  const delta = round1(popularity - leader.popularity);
  const limited = delta !== points;
  const remaining = replace.reduce((sum, item) => sum + round1(fadingModifierValue(item, date)), 0);
  const value = round1(clearPenalty ? Math.max(0, remaining + delta) : remaining + delta);
  const modifiers = civic.president.modifiers.filter(item => !replace.includes(item));
  if (value) modifiers.push({ id, label: title, value, reference, fadesFrom: date, expiresOn: addDays(date, days) });
  const recent = { id, title, date, time, delta, newsId: id, limited: limited || undefined };
  const next = { ...state, leader: { ...leader, popularity }, civic: { ...civic,
    president: { ...civic.president, modifiers }, recentRepercussions: [recent, ...civic.recentRepercussions] } };
  return addNews(next, [{ ...story, popularityChange: delta, popularityLimited: limited || undefined }]);
}

/** Resolves the queue up to the exact time reached by either clock path. */
export function resolveRepercussions(state: GameState): { state: GameState; news: SimulatedNewsEvent[] } {
  const due = state.civic.pendingRepercussions.filter(item =>
    item.date < state.currentDate || item.date === state.currentDate && item.minute <= state.minutesOfDay)
    .sort((a, b) => a.date.localeCompare(b.date) || a.minute - b.minute || a.id.localeCompare(b.id));
  let next = state;
  const news: SimulatedNewsEvent[] = [];

  for (const item of due) {
    if (!next.civic.pendingRepercussions.some(pending => pending.id === item.id)) continue;
    const before = popularityExplanation({ ...next, currentDate: item.date }, false).value;
    const effects = applyIssueChanges(next.civic, item.changes ?? []);
    let civic = {
      ...effects.civic, pendingRepercussions: effects.civic.pendingRepercussions.filter(pending => pending.id !== item.id),
    };
    if (item.publicity) {
      const { id, value, days } = item.publicity;
      civic.president = { ...civic.president, modifiers: [
        ...civic.president.modifiers.filter(modifier => modifier.id !== id),
        { id, value, label: item.title, expiresOn: addDays(item.date, days) },
      ] };
    }
    if (item.relationships?.length) {
      const responses = new Map(item.relationships.map(response => [response.personId, response]));
      civic.contacts = civic.contacts.map(person => {
        const response = responses.get(person.id);
        if (!response || person.deceased || person.retiredOn) return person;
        const id = `reaccion-${item.id}`;
        return { ...person, modifiers: [...person.modifiers.filter(modifier => modifier.id !== id),
          { id, label: item.title, value: response.value, expiresOn: addDays(item.date, response.days),
            detail: response.detail, reference: response.reference }] };
      });
    }
    const reactions = item.organizationReactions;
    if (reactions) {
      civic.organizations = { ...civic.organizations };
      for (const { organizationId, value, reason } of reactions.entries) {
        const organization = civic.organizations[organizationId];
        const group = organizationById(civic, organizationId);
        if (!organization || !group || !canActPublicly(next.constitution.provisions, group.category)) continue;
        civic.organizations[organizationId] = { ...organization, modifiers: [
          ...(organization.modifiers ?? []).filter(modifier => modifier.id !== reactions.id),
          { id: reactions.id, label: item.title, value, detail: reason, expiresOn: addDays(item.date, reactions.days) },
        ] };
      }
    }
    if (item.ideologyInfluence) {
      const { axis, value, days } = item.ideologyInfluence;
      civic.ideologyModifiers = [...civic.ideologyModifiers, { id: item.id, label: item.title, axis, value, expiresOn: addDays(item.date, days) }];
    }
    if (item.scandal) civic = recordCorruption(civic, item.date, item.id, item.scandal.label, item.scandal.severity);

    // Apply the target's actual change once. The daily movement still converges to the same target.
    const after = popularityExplanation({ ...next, civic, currentDate: item.date }, false).value;
    const popularity = round1(clamp(next.leader.popularity + after - before));
    const delta = round1(popularity - next.leader.popularity);
    const significant = Math.abs(delta) >= .3 || effects.changes.some(change =>
      Math.abs(change.attention) >= 4 || Math.abs(change.satisfaction) >= 2.5);
    const coverage = item.coverage;
    const publish = coverage && (coverage.always || significant);
    const newsId = publish ? `news-repercusion-${item.id}` : next.newsFeed.some(event => event.id === item.relatedNewsId) ? item.relatedNewsId : undefined;
    const publicReactions = reactions?.entries.filter(({ organizationId }) => {
      const group = organizationById(civic, organizationId);
      return group && canActPublicly(next.constitution.provisions, group.category);
    });
    const publicReferences = item.references?.filter(reference => reference.kind !== 'organization'
      || !reactions?.entries.some(entry => entry.organizationId === reference.id)
      || publicReactions?.some(entry => entry.organizationId === reference.id));
    const then = { ...next, currentDate: item.date, minutesOfDay: item.minute };

    civic.recentRepercussions = [{
      id: item.id, title: item.title, date: item.date, time: formatClockTime(item.minute), delta, newsId,
    }, ...civic.recentRepercussions];
    next = { ...next, civic, leader: { ...next.leader, popularity } };

    if (publish && coverage) {
      news.push(nationalNews(then, {
        id: newsId!, headline: coverage.headline, summary: coverage.summary, category: coverage.category,
        references: publicReferences, relatedNewsId: item.relatedNewsId, issueChanges: effects.changes,
        popularityChange: delta, certainty: coverage.certainty, organizationReactions: publicReactions,
      }));
    } else if (item.relatedNewsId) {
      next = {
        ...next,
        newsFeed: next.newsFeed.map(event => event.id === item.relatedNewsId ? {
          ...event,
          references: [...(event.references ?? []), ...(publicReferences ?? [])],
          reaction: { date: item.date, time: formatClockTime(item.minute), issueChanges: effects.changes, popularityChange: delta,
            organizationReactions: publicReactions },
        } : event),
      };
    }
  }
  return { state: addNews(next, news), news };
}
