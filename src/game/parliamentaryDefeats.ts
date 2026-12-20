import { isForeignContact, partyMembership } from './affiliations';
import { addDays, formatClockTime } from './calendar';
import { personalPriority } from './characters';
import { organizationById } from './organizations';
import { clamp, round1 } from './policies';
import { relationshipKey, relationshipModifiers, relationshipOwner, setRelationshipModifier, type RelationshipOwner } from './relationships';
import type { CivicIssue, GameState, NewsReference, OpinionModifier, PoliticalContact, VoteResult } from './types';

const DEFEAT_RULES = {
  ley: { min: 5, max: 10, days: 60, relationshipScale: 13, label: 'Ley rechazada' },
  reforma: { min: 25, max: 30, days: 120, relationshipScale: 27, label: 'Reforma constitucional rechazada' },
} as const;

const MODIFIER_PREFIX = 'derrota-parlamentaria-';

type DefeatKind = keyof typeof DEFEAT_RULES;
interface Defeat {
  id: string;
  kind: DefeatKind;
  reference: NewsReference;
  title: string;
  newsId: string;
  result: VoteResult;
  required: number;
  importance: number;
  topics: CivicIssue[];
  pledges: string[];
  sponsoringMinister?: string;
  preference: (person: PoliticalContact) => number;
}

export function parliamentaryDefeatRisk(kind: DefeatKind) {
  const { min, max } = DEFEAT_RULES[kind];
  return `El rechazo supondría una pérdida de entre ${min} y ${max} puntos de popularidad presidencial.`;
}

export function activeDefeatModifiers(person: PoliticalContact, date: string, state?: GameState) {
  const modifiers = state ? relationshipModifiers(state, relationshipOwner(state.civic, person)) : person.modifiers;
  return modifiers.filter(modifier => modifier.id.startsWith(MODIFIER_PREFIX)
    && (!modifier.expiresOn || modifier.expiresOn > date));
}

export function organizationHasDefeatResponse(state: GameState, organizationId: string, matterId: string) {
  return relationshipModifiers(state, { kind: 'organization', id: organizationId })
    .some(modifier => modifier.id === MODIFIER_PREFIX + matterId);
}

export function applyParliamentaryDefeat(state: GameState, defeat: Defeat) {
  const rule = DEFEAT_RULES[defeat.kind];
  const id = MODIFIER_PREFIX + defeat.id;
  const { civic, politics } = state;
  if (civic.president.modifiers.some(item => item.id === id)) return { state, delta: 0 };

  const margin = clamp((defeat.required - defeat.result.yes) / Math.max(1, defeat.required), 0, 1);
  const loss = rule.min + Math.round((rule.max - rule.min) * (.7 * clamp(defeat.importance, 0, 1) + .3 * margin));
  const popularity = round1(clamp(state.leader.popularity - loss));
  const delta = round1(popularity - state.leader.popularity);
  const expiresOn = addDays(state.currentDate, rule.days);
  const modifier: OpinionModifier = { id, label: rule.label, value: -loss, detail: defeat.title, expiresOn, reference: defeat.reference };

  const ministers = new Set(Object.values(civic.cabinet));
  const pledged = new Set(defeat.pledges);
  const responses = new Map<string, { owner: RelationshipOwner; modifier: OpinionModifier }>();
  for (const person of civic.contacts) {
    if (person.deceased || person.retiredOn || person.id === state.constitution.playerPersonId || isForeignContact(state, person)) continue;
    const partyId = partyMembership(person);
    const groupVote = partyId ? defeat.result.byParty[partyId] : undefined;
    const partyAlignment = groupVote ? (groupVote.yes - groupVote.no) / Math.max(1, groupVote.yes + groupVote.no + groupVote.abstain) : 0;
    const minister = ministers.has(person.id);
    const partner = !!partyId && politics.coalitionPartyIds.includes(partyId);
    const committed = pledged.has(person.id);
    const alignment = committed ? 1 : clamp(defeat.preference(person) / 30 + .35 * partyAlignment, -1, 1);
    const group = person.kind === 'social' ? organizationById(civic, person.affiliationId) : undefined;
    const stake = group ? Math.max(...defeat.topics.map(issue => Math.abs(group.interests[issue] ?? 0)), 0) : 0;
    const parliamentaryRole = person.kind === 'parlamentario' && groupVote
      ? person.postId === `parlamentario-${partyId}` ? .9 : .55 : 0;
    const concerned = alignment >= .35 && defeat.topics.includes(personalPriority(civic, person));
    const involvement = Math.max(person.id === defeat.sponsoringMinister ? 1 : minister ? .7 : 0,
      committed ? .9 : 0, parliamentaryRole, partner ? .55 : 0, stake * .8, concerned ? .38 : 0);
    const responsibility = minister || partner ? .23 : 0;
    const value = round1(-rule.relationshipScale * involvement * (responsibility + .77 * alignment));
    if (Math.abs(value) < .5) continue;
    const owner = relationshipOwner(civic, person);
    const key = relationshipKey(owner);
    if (Math.abs(value) > Math.abs(responses.get(key)?.modifier.value ?? 0)) responses.set(key, { owner, modifier: {
      ...modifier, value, label: value < 0 ? 'Pérdida de confianza por derrota parlamentaria' : 'El resultado coincide con su posición',
    } });
  }
  let affected = state;
  for (const response of responses.values()) affected = setRelationshipModifier(affected, response.owner, id, response.modifier);

  return {
    delta,
    state: {
      ...affected, leader: { ...state.leader, popularity },
      civic: {
        ...affected.civic, president: { ...civic.president, modifiers: [...civic.president.modifiers, modifier] },
        recentRepercussions: [{ id, title: `${rule.label} · ${defeat.title}`, date: state.currentDate,
          time: formatClockTime(state.minutesOfDay), delta, newsId: defeat.newsId }, ...civic.recentRepercussions],
      },
    },
  };
}
