import { LAW_BY_ID } from '../civicData';
import { governmentOpinionStep, projectOrdinaryApproval, type GroupReaction } from '../legislation';
import { groupExplanation, relationshipExplanation } from '../opinions';
import { billValue, currentValue, round1, round2 } from '../policies';
import type { BillText, GameState } from '../types';
import { projectMarketHouseholds, vatProjectionBasis } from './reports';
import { annualVatRevenueChange, fiscalSignals } from './taxes';

const vat = LAW_BY_ID.iva;

export function vatForecastReference(state: GameState) {
  const market = projectMarketHouseholds(state);
  return {
    state, market,
    fiscalBasis: vatProjectionBasis(state, market),
    signals: fiscalSignals(state),
    opinion: governmentOpinionStep(state),
  };
}

export function evaluateVatConsequences(
  reference: ReturnType<typeof vatForecastReference>,
  text: BillText,
  outlook: { publicSupport: number; groups: GroupReaction[] },
  originalValue: number | undefined,
) {
  const { state, market, fiscalBasis, signals, opinion } = reference;
  const projected = projectOrdinaryApproval(state, text, originalValue, outlook.publicSupport);
  const projectedSignals = fiscalSignals(projected);
  const projectedMarket = projectMarketHouseholds(projected);
  const projectedOpinion = governmentOpinionStep(projected);
  const { rulingPartyId, parties, nextScheduledElectionDate, calledElectionDate } = state.politics;
  const currentPoll = opinion.parties.find(party => party.id === rulingPartyId)?.pollingShare;
  const projectedPoll = projectedOpinion.parties.find(party => party.id === rulingPartyId)?.pollingShare;

  const groups = outlook.groups.filter(group => Object.hasOwn(vat.groupEffects ?? {}, group.contact.affiliationId));
  const representedPosts = new Set(parties.filter(party => party.seats > 0).map(party => `parlamentario-${party.id}`));
  const spokespeople = new Set(groups.map(group => group.contact.id));
  const politicalContacts = state.civic.contacts.filter(person => !person.deceased && !person.retiredOn
    && (representedPosts.has(person.postId ?? '') || spokespeople.has(person.id) || state.civic.cabinet.hacienda === person.id));
  const relationshipChanges = politicalContacts.map(person =>
    round1(relationshipExplanation(projected, person).value - relationshipExplanation(state, person).value));
  const groupChanges = groups.map(({ contact }) =>
    round1(groupExplanation(projected, contact.affiliationId).value - groupExplanation(state, contact.affiliationId).value));

  return {
    annualRevenue: fiscalBasis ? annualVatRevenueChange(fiscalBasis.consumption, currentValue(state.civic, vat.id), billValue(text)) : undefined,
    purchasing: projectedSignals.purchasing - signals.purchasing,
    pricePressure: projectedSignals.prices - signals.prices,
    consumption: market && projectedMarket ? projectedMarket.households - market.households : undefined,
    popularity: round1(projectedOpinion.target - opinion.target),
    polling: (calledElectionDate || nextScheduledElectionDate) && currentPoll !== undefined && projectedPoll !== undefined
      ? round2(projectedPoll - currentPoll) : undefined,
    relationshipChanges,
    groupChanges,
  };
}

export type VatConsequences = ReturnType<typeof evaluateVatConsequences>;
