import { daysBetween } from './calendar';
import { organizationById } from './organizations';
import { partyRecognized } from './constitution/rules';
import { companyIdFromPost } from './enterprises/queries';
import { isJusticePost } from './justice/profile';
import type { CivicState, GameState, NewsReference, PoliticalContact } from './types';

export function organizationMemberships(person: PoliticalContact, civic?: Pick<CivicState, 'sectorUnions'>): string[] {
  return [...new Set([...(person.organizationIds ?? []), ...(person.kind === 'social' ? [person.affiliationId] : [])])]
    .filter(id => !!organizationById(civic ?? {}, id) || (!civic && id.startsWith('sindicato-sector-')));
}

export function partyMembership(person: PoliticalContact): string | undefined {
  return person.partyId ?? (person.kind === 'parlamentario' ? person.affiliationId : undefined);
}

export function contactReferences(person: PoliticalContact): NewsReference[] {
  const refs: NewsReference[] = [{ kind: 'person', id: person.id }];
  const partyId = partyMembership(person);
  if (partyId) refs.push({ kind: 'party', id: partyId });
  if (person.nationId) refs.push({ kind: 'nation', id: person.nationId });
  const companyId = companyIdFromPost(person.postId);
  if (companyId) refs.push({ kind: 'company', id: companyId });
  return [...refs, ...organizationMemberships(person).map(id => ({ kind: 'organization' as const, id }))];
}

export function isForeignContact(state: Pick<GameState, 'playerNationId'>, person: PoliticalContact): boolean {
  return !!person.foreignOffice || !!person.nationId && person.nationId !== state.playerNationId;
}

export function hasIndependentOffice(person: PoliticalContact): boolean {
  return !!person.postId && (
    !!person.publicProfile?.categories.some(category => category === 'jefes-estado' || category === 'militares')
    || ['personalidad-contraloria', 'personalidad-representacion-europea'].includes(person.postId)
    || isJusticePost(person.postId) && person.postId !== 'representacion-justicia'
  );
}

export function recruitmentUnavailable(state: GameState, person: PoliticalContact): string | undefined {
  if (!partyRecognized(state.constitution, state.politics.playerPartyId)) return 'El partido carece de reconocimiento para realizar afiliaciones.';
  if (person.custodyCaseId || isForeignContact(state, person) || hasIndependentOffice(person)) return 'Su situación es incompatible con la afiliación.';
  if (partyMembership(person) === state.politics.playerPartyId) return 'Ya pertenece a tu partido.';
  if (person.kind === 'parlamentario') return 'Su mandato parlamentario está vinculado a otro grupo.';
  if (person.lastPartyInvite && daysBetween(person.lastPartyInvite, state.currentDate) < 60) return 'Ya recibió una invitación en los últimos dos meses.';
}
