import { addDays } from '../calendar';
import type { RelationshipOwner } from '../relationships';
import type { GameState, MeetingVisibility, NewsReference, ScheduledEvent } from '../types';

export type ProposalElement =
  | { kind: 'appointment'; postId: string; incumbentId: string | null }
  | { kind: 'commitment'; topicId: string; counterpart: RelationshipOwner; threshold?: number }
  | { kind: 'parliament'; matterId: string; revision: string; actor: RelationshipOwner; mode: 'support' | 'compromise' }
  | { kind: 'public-support'; topicId: string; actor: RelationshipOwner; withdraw?: true }
  | { kind: 'initiative'; lawId: string; value?: number }
  | { kind: 'money'; amountUSD: number; days?: 30 | 60 | 90 }
  | { kind: 'asset'; propertyId: string }
  | { kind: 'secret'; factId: string; use: 'share' | 'pressure' }
  | { kind: 'affiliation'; partyId: string }
  | { kind: 'mobilization'; organizationId: string; since?: string }
  | { kind: 'extension'; commitmentId: string; deadline: string }
  | import('../diplomacy/agreements').InternationalTerms
  | { kind: 'ideology' };

export type ProposalKind = ProposalElement['kind'];
export type ProposalSide = 'offered' | 'requested';
export type ProposalTerms = Readonly<Record<ProposalSide, readonly ProposalElement[]>>;
export const EMPTY_TERMS: ProposalTerms = { offered: [], requested: [] };

export function estateExchangeLabel(terms: ProposalTerms) {
  const all = [...terms.offered, ...terms.requested].filter(item => item.kind !== 'ideology');
  if (!all.some(item => item.kind === 'money' || item.kind === 'asset')) return;
  if (all.some(item => item.kind !== 'money' && item.kind !== 'asset')) return 'El acuerdo incluye una contraprestación personal';
  const offered = terms.offered.some(item => item.kind === 'asset');
  const requested = terms.requested.some(item => item.kind === 'asset');
  if (offered && requested) return 'Intercambio de bienes';
  if (offered && terms.requested.some(item => item.kind === 'money') || requested && terms.offered.some(item => item.kind === 'money')) return 'Compraventa entre particulares';
  if (offered || requested) return 'Entrega de un bien como regalo';
  return all.some(item => item.kind === 'money' && item.days) ? 'Pago a plazo' : 'Transferencia de dinero personal';
}

export interface ProposalAgreement {
  id: string;
  date: string;
  terms: ProposalTerms;
  responsible?: RelationshipOwner;
  beneficiary?: RelationshipOwner;
  commitmentId?: string;
  commitmentIds?: string[];
  references?: NewsReference[];
  offenceIds?: string[];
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
  timeCharged?: boolean;
  reservationKey?: string;
  playerOffenceId?: string;
  sourceCommitmentId?: string;
  institutionalOffer?: true;
  counter?: { terms: ProposalTerms; previous: ProposalTerms; offenceId?: string };
  response?: ProposalResponse;
  closedOn?: string;
}

export const NEGOTIATION_RECOVERY_DAYS = 30;

export function storeNegotiation(state: GameState, record: Negotiation): GameState {
  const ledger = state.civic.interlocution ?? { contacts: {}, commitments: [] };
  const previous = ledger.negotiations ?? [];
  // Use the same shape before and after serializing a draft or response.
  const saved = Object.fromEntries(Object.entries(record).filter(([, value]) => value !== undefined)) as unknown as Negotiation;
  const negotiations = [...previous.filter(row => row.meetingId !== record.meetingId), saved];
  return { ...state, civic: { ...state.civic, interlocution: { ...ledger, negotiations } } };
}

function closeRecord(row: Negotiation, date: string): Negotiation {
  return { ...row, closedOn: date, counter: undefined, sourceCommitmentId: undefined, institutionalOffer: undefined, terms: EMPTY_TERMS,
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
    const agreements = closed.agreements.filter(agreement => agreement.date >= agreementCutoff
      || (agreement.commitmentIds ?? (agreement.commitmentId ? [agreement.commitmentId] : [])).some(id => commitments.has(id))
      || agreement.offenceIds?.some(id => !!state.confidentialFacts?.[id] && !state.confidentialFacts[id].publicOn));
    return attempts.length || agreements.length ? [{ ...closed, attempts, agreements }] : [];
  });
  if (rows.length === book.negotiations.length && rows.every((row, i) => row === book.negotiations![i])) return book.negotiations;
  return rows.length ? rows : undefined;
}
