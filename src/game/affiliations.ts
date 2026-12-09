import { daysBetween } from './calendar';
import { GROUP_BY_ID } from './organizations';
import type { GameState, NewsReference, PoliticalContact } from './types';

export function organizationMemberships(person: PoliticalContact): string[] {
  return [...new Set([...(person.organizationIds ?? []), ...(person.kind === 'social' ? [person.affiliationId] : [])])]
    .filter(id => Object.hasOwn(GROUP_BY_ID, id));
}

export function partyMembership(person: PoliticalContact): string | undefined {
  return person.partyId ?? (person.kind === 'parlamentario' ? person.affiliationId : undefined);
}

export function contactReferences(person: PoliticalContact): NewsReference[] {
  const refs: NewsReference[] = [{ kind: 'person', id: person.id }];
  const partyId = partyMembership(person);
  if (partyId) refs.push({ kind: 'party', id: partyId });
  if (person.nationId) refs.push({ kind: 'nation', id: person.nationId });
  return [...refs, ...organizationMemberships(person).map(id => ({ kind: 'organization' as const, id }))];
}

export function isForeignContact(state: Pick<GameState, 'playerNationId'>, person: PoliticalContact): boolean {
  return !!person.foreignOffice || !!person.nationId && person.nationId !== state.playerNationId;
}

export function hasIndependentOffice(person: PoliticalContact): boolean {
  return !!person.postId && (
    !!person.publicProfile?.categories.some(category => category === 'jefes-estado' || category === 'militares')
    || ['personalidad-contraloria', 'personalidad-representacion-europea'].includes(person.postId)
  );
}

export function recruitmentUnavailable(state: GameState, person: PoliticalContact): string | undefined {
  if (isForeignContact(state, person) || hasIndependentOffice(person)) return 'Su cargo es incompatible con la afiliación.';
  if (partyMembership(person) === state.politics.playerPartyId) return 'Ya pertenece a tu partido.';
  if (person.kind === 'parlamentario') return 'Su mandato parlamentario está vinculado a otro grupo.';
  if (person.lastPartyInvite && daysBetween(person.lastPartyInvite, state.currentDate) < 60) return 'Ya recibió una invitación en los últimos dos meses.';
}
