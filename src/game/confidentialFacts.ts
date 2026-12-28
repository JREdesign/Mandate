import type { GameState } from './types';

export type FactKnowledge = { date: string; sourceId?: string };

interface ReservedFact {
  id: string;
  subjectId: string;
  date: string;
  title: string;
  account: string;
  /** Significance to the person concerned. Never displayed as a number. */
  sensitivity: number;
  knownBy: Record<string, FactKnowledge>;
  publicOn?: string;
  lastPressure?: { by: string; date: string; meetingId: string };
}

export type NegotiationOffence = ReservedFact & {
  kind: 'soborno' | 'coaccion';
  meetingId: string;
  witnessId: string;
  stage: 'oferta' | 'aceptacion';
  severity: 'moderada' | 'grave';
  perception?: number;
  denunciation?: { by: string; date: string };
  agreementId?: string;
};

export type ConfidentialFact = (ReservedFact & { kind: 'reservado' }) | NegotiationOffence;

export const isNegotiationOffence = (fact: ConfidentialFact): fact is NegotiationOffence => fact.kind !== 'reservado';

export function writeConfidentialFact(state: GameState, fact: ConfidentialFact): GameState {
  return { ...state, confidentialFacts: { ...state.confidentialFacts, [fact.id]: fact } };
}

export function knowsConfidentialFact(fact: ConfidentialFact, personId: string) {
  return !!fact.publicOn || Object.hasOwn(fact.knownBy, personId);
}

export function knownConfidentialFacts(state: GameState, subjectId: string, viewerId = state.constitution.playerPersonId) {
  return Object.values(state.confidentialFacts ?? {}).filter(fact => fact.subjectId === subjectId && knowsConfidentialFact(fact, viewerId))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'es'));
}

export function learnConfidentialFact(state: GameState, id: string, personId: string, sourceId?: string) {
  const fact = state.confidentialFacts?.[id];
  if (!fact || knowsConfidentialFact(fact, personId) || sourceId && !knowsConfidentialFact(fact, sourceId)) return state;
  if (!state.civic.contacts.some(person => person.id === personId && !person.deceased)) return state;
  return writeConfidentialFact(state, { ...fact, knownBy: { ...fact.knownBy, [personId]: { date: state.currentDate, sourceId } } });
}

export function discloseConfidentialFact(state: GameState, id: string) {
  const fact = state.confidentialFacts?.[id];
  return !fact || fact.publicOn ? state : writeConfidentialFact(state, { ...fact, publicOn: state.currentDate });
}
