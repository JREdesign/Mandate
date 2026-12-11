import { partyMembership } from '../affiliations';
import { relationshipExplanation } from '../opinions';
import { clamp, round1 } from '../policies';
import type { GameState, NewsReference, PendingRepercussion } from '../types';
import type { ConstitutionSetup } from './model';
import { institutionalRules, partyRecognized } from './rules';

export function partyProhibitionImpact(state: GameState, setup: ConstitutionSetup, reference: NewsReference) {
  const { politics, constitution } = state;
  const parties = politics.parties.filter(party => partyRecognized(constitution, party.id) && !partyRecognized(setup, party.id));
  if (!parties.length) return undefined;
  const byId = new Map(parties.map(party => [party.id, party]));
  const support = round1(parties.reduce((sum, party) => sum + party.pollingShare, 0));
  const seats = parties.reduce((sum, party) => sum + party.seats, 0);
  const institutionalWeight = seats / Math.max(1, politics.totalSeats);
  const alternatives = setup.provisions['pluralidad-politica'] !== 'prohibida';
  const elections = institutionalRules(setup.provisions).popularElections;
  const reach = clamp(support / 100 * .7 + institutionalWeight * .3, 0, 1);
  const context = (elections ? .15 : 0) + (alternatives ? 0 : .25);
  const relationships: NonNullable<PendingRepercussion['relationships']> = [];
  for (const person of state.civic.contacts) {
    const party = byId.get(partyMembership(person) ?? '');
    if (!party || person.id === constitution.playerPersonId || person.deceased || person.retiredOn) continue;
    const spokesperson = person.postId === `parlamentario-${party.id}`;
    const represented = person.kind === 'parlamentario' ? .85 : .55;
    const relevance = party.pollingShare / 100 + party.seats / Math.max(1, politics.totalSeats);
    const trust = relationshipExplanation(state, person).value / 100;
    const value = -round1((4 + 8 * relevance + 4 * trust + 4 * context) * (spokesperson ? 1 : represented));
    relationships.push({ personId: person.id, value, days: 45,
      detail: `Reacciona a la prohibición de ${party.acronym}, al que pertenece.`, reference });
  }
  return { parties, support, seats, reach, context, relationships };
}

export type PartyProhibitionImpact = NonNullable<ReturnType<typeof partyProhibitionImpact>>;
