import { companyIdFromPost } from './enterprises/queries';
import { SPAIN } from './finance/spain';
import { activeOpinionModifiers, explainTotal } from './opinionModifiers';
import { organizationById } from './organizations';
import { clamp, round1, sum } from './policies';
import type { CivicState, GameState, OpinionModifier, PoliticalContact, PoliticalParty } from './types';

export type RelationshipOwner = { kind: 'person' | 'organization' | 'party' | 'company' | 'creditor'; id: string };
const creditorPosts = new Map(Object.entries(SPAIN.creditorIds).map(([id, profile]) => [`personalidad-${profile.post}`, id]));

export function relationshipOwner(civic: CivicState, person: PoliticalContact): RelationshipOwner {
  if (person.postId && !person.retiredOn && !person.deceased) {
    if (person.kind === 'social' && organizationById(civic, person.affiliationId)) return { kind: 'organization', id: person.affiliationId };
    if (person.kind === 'parlamentario') return { kind: 'party', id: person.affiliationId };
    const company = companyIdFromPost(person.postId);
    if (company) return { kind: 'company', id: company };
    const creditor = creditorPosts.get(person.postId);
    if (creditor) return { kind: 'creditor', id: creditor };
  }
  return { kind: 'person', id: person.id };
}

export const relationshipKey = (owner: RelationshipOwner) => `${owner.kind}/${owner.id}`;
export const sameRelationship = (a: RelationshipOwner, b: RelationshipOwner) => a.kind === b.kind && a.id === b.id;

type LedEntity = 'organization' | 'party';
type LeadershipContext = Pick<GameState, 'civic'> & Partial<Pick<GameState, 'constitution' | 'currentDate'>>;
const LEADERSHIP_CAP: Record<LedEntity, number> = { organization: 30, party: 10 };
const PERSONAL_TRUST_LIMIT = 80;

export function relationshipLeader(civic: CivicState, kind: LedEntity, id: string): PoliticalContact | undefined {
  const postId = kind === 'party' ? `parlamentario-${id}`
    : civic.sectorUnions?.[id] ? `representante-${id}` : `social-${id}`;
  const contactKind = kind === 'party' ? 'parlamentario' : 'social';
  if (civic.vacantPosts?.[postId]) return undefined;
  return civic.contacts.find(person => person.postId === postId && person.kind === contactKind && person.affiliationId === id
    && !person.deceased && !person.retiredOn && !person.custodyCaseId);
}

export function leadershipRelationshipModifier(context: LeadershipContext, kind: LedEntity, id: string): OpinionModifier | undefined {
  const playerId = context.constitution?.playerPersonId;
  if (!playerId) return undefined;
  const leader = relationshipLeader(context.civic, kind, id);
  if (!leader || leader.id === playerId) return undefined;
  // Only exchanges and obligations between these two people. A gesture on accepting an institutional offer already has its own effect.
  const personal = leader.modifiers.filter(row => row.relationshipPlayerId === playerId
    && (row.id === `confianza-compartida/${playerId}` || row.id.startsWith('conversacion/') || row.id.startsWith('acuerdo-')));
  const bond = sum(activeOpinionModifiers(personal, context.currentDate).map(row => row.value));
  const value = round1(LEADERSHIP_CAP[kind] * clamp(bond / PERSONAL_TRUST_LIMIT, -1, 1) * clamp(leader.influence / 100, 0, 1));
  if (!value) return undefined;
  const person = kind === 'party' ? `${leader.name}, al frente de su grupo parlamentario` : `${leader.name}, su representante`;
  const effect = value > 0 ? 'favorece el entendimiento' : 'dificulta el entendimiento';
  return { id: 'relacion-personal-lider', label: 'Relación personal con su líder', value,
    detail: `El trato con ${person}, ${effect} con ${kind === 'party' ? 'el partido' : 'la organización'}. Pesan la confianza que habéis construido, las impresiones recientes y su influencia en el cargo.` };
}

function partyRelationshipRows(party: PoliticalParty, date?: string): OpinionModifier[] {
  return [{ id: 'base', label: 'Afinidad política de partida', value: party.relationWithPlayer },
    ...activeOpinionModifiers(party.relationshipModifiers ?? [], date)];
}

/** Political alignment for parliamentary votes and the existing rules on pacts. */
export function partyPoliticalAlignment(party: PoliticalParty, date?: string) {
  return explainTotal(partyRelationshipRows(party, date));
}

export function partyRelationship(context: LeadershipContext, party: PoliticalParty) {
  const personal = leadershipRelationshipModifier(context, 'party', party.id);
  return explainTotal([...partyRelationshipRows(party, context.currentDate), ...(personal ? [personal] : [])]);
}

export function relationshipModifiers(state: Pick<GameState, 'civic'> & Partial<Pick<GameState, 'politics'>>, owner: RelationshipOwner): readonly OpinionModifier[] {
  switch (owner.kind) {
    case 'person': return state.civic.contacts.find(row => row.id === owner.id)?.modifiers ?? [];
    case 'organization': return state.civic.organizations[owner.id]?.modifiers ?? [];
    case 'party': return state.politics?.parties.find(row => row.id === owner.id)?.relationshipModifiers ?? [];
    default: return state.civic.institutionalRelationships?.[relationshipKey(owner)] ?? [];
  }
}

export function setRelationshipModifier(state: GameState, owner: RelationshipOwner, id: string, modifier?: OpinionModifier): GameState {
  const previous = relationshipModifiers(state, owner);
  if (!modifier && !previous.some(row => row.id === id)) return state;
  const modifiers = previous.filter(row => row.id !== id);
  if (modifier) modifiers.push({ ...modifier, relationship: true });
  const civic = state.civic;
  switch (owner.kind) {
    case 'person': return { ...state, civic: { ...civic, contacts: civic.contacts.map(row => row.id === owner.id ? { ...row, modifiers } : row) } };
    case 'organization': {
      const current = civic.organizations[owner.id];
      return current ? { ...state, civic: { ...civic, organizations: { ...civic.organizations, [owner.id]: { ...current, modifiers } } } } : state;
    }
    case 'party': return { ...state, politics: { ...state.politics,
      parties: state.politics.parties.map(row => row.id === owner.id ? { ...row, relationshipModifiers: modifiers } : row),
    } };
    default: return { ...state, civic: { ...civic, institutionalRelationships: {
      ...civic.institutionalRelationships, [relationshipKey(owner)]: modifiers,
    } } };
  }
}

/** Consolidate part of an observed change as a personal tie. The caller keeps only the remainder as an immediate impression. */
export function consolidatePersonalTrust(state: GameState, personId: string, amount: number) {
  const playerId = state.constitution.playerPersonId;
  const owner = { kind: 'person' as const, id: personId };
  const id = 'confianza-compartida/' + playerId;
  const previous = consolidatedPersonalTrust(state, personId);
  const room = 1 - previous * Math.sign(amount) / PERSONAL_TRUST_LIMIT;
  const change = round1(amount * Math.min(1, Math.max(0, room)));
  if (!change) return { state, change: 0 };
  const value = round1(previous + change);
  return { change, state: setRelationshipModifier(state, owner, id, value ? {
    id, value, label: 'Confianza construida con el tiempo', relationshipPlayerId: playerId,
    detail: 'Recoge parte del efecto de los encuentros y las experiencias compartidas. Cambia con el trato y las promesas que se cumplen o se rompen.',
  } : undefined) };
}

export function consolidatedPersonalTrust(state: GameState, personId: string) {
  const id = 'confianza-compartida/' + state.constitution.playerPersonId;
  return relationshipModifiers(state, { kind: 'person', id: personId }).find(row => row.id === id)?.value ?? 0;
}

export function relationshipRepresentatives(civic: CivicState) {
  const rows = new Map<string, { owner: RelationshipOwner; contact: PoliticalContact }>();
  for (const contact of civic.contacts) {
    if (contact.deceased || contact.retiredOn) continue;
    const owner = relationshipOwner(civic, contact);
    const key = relationshipKey(owner);
    const previous = rows.get(key)?.contact;
    const strength = (person: PoliticalContact) => person.influence + (person.postId === `parlamentario-${owner.id}` ? 100 : 0);
    if (!previous || strength(contact) > strength(previous)) rows.set(key, { owner, contact });
  }
  return [...rows.values()];
}

export function mapRelationshipModifiers(state: GameState, transform: (rows: readonly OpinionModifier[]) => OpinionModifier[]): GameState {
  const { civic, politics } = state;
  return { ...state,
    civic: { ...civic, contacts: civic.contacts.map(person => ({ ...person, modifiers: transform(person.modifiers) })),
      organizations: Object.fromEntries(Object.entries(civic.organizations).map(([id, row]) => [id, row.modifiers
        ? { ...row, modifiers: transform(row.modifiers) } : row])),
      ...(civic.institutionalRelationships && { institutionalRelationships: Object.fromEntries(Object.entries(civic.institutionalRelationships)
        .map(([id, rows]) => [id, transform(rows)])) }),
    },
    politics: { ...politics, parties: politics.parties.map(party => party.relationshipModifiers
      ? { ...party, relationshipModifiers: transform(party.relationshipModifiers) } : party) },
  };
}
