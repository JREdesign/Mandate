import { addDays } from '../calendar';
import type { RelationshipOwner } from '../relationships';
import type { GameState, MeetingVisibility, ScheduledEvent } from '../types';

export type ProposalElement =
  | { kind: 'appointment'; postId: string; incumbentId: string | null }
  | { kind: 'commitment'; topicId: string; counterpart: RelationshipOwner; threshold?: number }
  | { kind: 'parliament'; matterId: string; revision: string; actor: RelationshipOwner; mode: 'support' | 'compromise' }
  | { kind: 'public-support'; topicId: string; actor: RelationshipOwner }
  | { kind: 'affiliation'; partyId: string }
  | { kind: 'mobilization'; organizationId: string; since?: string }
  | { kind: 'extension'; commitmentId: string; deadline: string }
  | { kind: 'ideology' };

export type ProposalKind = ProposalElement['kind'];
export type ProposalSide = 'offered' | 'requested';
export type ProposalTerms = Readonly<Record<ProposalSide, readonly ProposalElement[]>>;
export const EMPTY_TERMS: ProposalTerms = { offered: [], requested: [] };

export interface ProposalAgreement {
  id: string;
  date: string;
  terms: ProposalTerms;
  responsible: RelationshipOwner;
  beneficiary: RelationshipOwner;
  commitmentId?: string;
}

export interface ProposalResponse {
  status: 'contraoferta' | 'aceptada' | 'rechazada' | 'abandonada' | 'agotada' | 'cerrada';
  reply: string;
}

export interface Negotiation {
  meetingId: string;
  playerId: string;
  personId: string;
  date: string;
  visibility: MeetingVisibility;
  terms: ProposalTerms;
  openingDisposition: number;
  disposition: number;
  round: number;
  roundLimit: number;
  attempts: { key: string; date: string }[];
  agreements: ProposalAgreement[];
  sourceCommitmentId?: string;
  counter?: { terms: ProposalTerms; previous: ProposalTerms };
  response?: ProposalResponse;
  closedOn?: string;
}

export const NEGOTIATION_RECOVERY_DAYS = 30;

export function storeNegotiation(state: GameState, record: Negotiation): GameState {
  const ledger = state.civic.interlocution ?? { contacts: {}, commitments: [] };
  const previous = ledger.negotiations ?? [];
  const negotiations = [...previous.filter(row => row.meetingId !== record.meetingId), record];
  return { ...state, civic: { ...state.civic, interlocution: { ...ledger, negotiations } } };
}

function closeRecord(row: Negotiation, date: string): Negotiation {
  return { ...row, closedOn: date, counter: undefined, sourceCommitmentId: undefined, terms: EMPTY_TERMS,
    response: { status: 'cerrada', reply: 'La reunión ha concluido.' } };
}

export function closeNegotiation(state: GameState, meetingId: string): GameState {
  const row = state.civic.interlocution?.negotiations?.find(record => record.meetingId === meetingId && !record.closedOn);
  return row ? storeNegotiation(state, closeRecord(row, state.currentDate)) : state;
}

/** Use the normal agenda and commitment retention. Keep only recent attempts and live agreement references. */
export function retainNegotiations(state: GameState, agenda: readonly ScheduledEvent[] = state.agenda): Negotiation[] | undefined {
  const book = state.civic.interlocution;
  if (!book?.negotiations?.length) return undefined;
  if (!state.currentDate.endsWith('-01') && book.negotiations.every(row => row.closedOn)) return book.negotiations;
  const active = new Set(agenda.filter(row => row.status === 'active' && row.date === state.currentDate).map(row => row.id));
  const commitments = new Set(book.commitments.map(row => row.id));
  const cutoff = addDays(state.currentDate, -NEGOTIATION_RECOVERY_DAYS);
  const agreementCutoff = addDays(state.currentDate, -90);
  const rows = book.negotiations.flatMap(row => {
    if (!row.closedOn && active.has(row.meetingId) && row.playerId === state.constitution.playerPersonId && !state.campaignEnd) return [row];
    const closed = row.closedOn ? row : closeRecord(row, state.currentDate);
    if (!state.currentDate.endsWith('-01') && closed === row) return [row];
    const attempts = closed.attempts.filter(attempt => attempt.date >= cutoff);
    const agreements = closed.agreements.filter(agreement => agreement.commitmentId
      ? commitments.has(agreement.commitmentId) : agreement.date >= agreementCutoff);
    return attempts.length || agreements.length ? [{ ...closed, attempts, agreements }] : [];
  });
  if (rows.length === book.negotiations.length && rows.every((row, i) => row === book.negotiations![i])) return book.negotiations;
  return rows.length ? rows : undefined;
}
