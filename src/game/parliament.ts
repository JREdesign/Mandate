import { addDays } from './calendar';
import { lawTitle, clamp } from './policies';
import { reformTitle, type PendingReform } from './constitution/model';
import type { Division, GameState, PendingBill, PoliticalParty, ScheduledEvent, VoteResult } from './types';

export type ParliamentaryMatter = PendingBill | PendingReform;

export function parliamentaryMatters(state: GameState): ParliamentaryMatter[] {
  return [...state.civic.bills, ...state.constitution.pending];
}

export function isReformMatter<T extends ParliamentaryMatter>(matter: T): matter is Extract<T, PendingReform> {
  return 'changes' in matter;
}

export function matterTitle(matter: ParliamentaryMatter) {
  return isReformMatter(matter) ? reformTitle(matter) : lawTitle(matter);
}

export function parliamentUnavailable(state: GameState, voteDate = addDays(state.currentDate, 7)) {
  if (state.politics.totalSeats <= 0) return 'El órgano parlamentario carece de miembros.';
  if (state.politics.calledElectionDate
      || (state.politics.nextScheduledElectionDate && voteDate >= state.politics.nextScheduledElectionDate)) {
    return 'La votación deberá tramitarse en la próxima legislatura.';
  }
}

export function addParliamentEvent(state: GameState, event: ScheduledEvent): GameState {
  return { ...state, agenda: [...state.agenda, event].sort((a, b) => a.date.localeCompare(b.date)) };
}

export function recordParliamentEvent(state: GameState, id: string, title?: string, notes?: string): GameState {
  const isMatch = (event: ScheduledEvent) => event.linkedEntityId === id
    && (event.kind === 'votacion_ley' || event.kind === 'votacion_constitucional');
  const update = (events: ScheduledEvent[]) => title
    ? events.map(event => isMatch(event) ? { ...event, title, notes } : event)
    : events.filter(event => !isMatch(event));
  return {
    ...state, agenda: update(state.agenda), dueEventsToday: update(state.dueEventsToday),
    civic: { ...state.civic, plenary: { ...state.civic.plenary, queue: state.civic.plenary.queue.filter(item => item !== id) } },
  };
}

export function splitPartyVote(seats: number, support: number): Division {
  const pct = clamp(support);
  const abstain = Math.round(seats * (1 - Math.abs(pct - 50) / 50) * .15);
  const yes = Math.round((seats - abstain) * pct / 100);
  return { yes, no: seats - yes - abstain, abstain };
}

export function countPartyVotes(byParty: Record<string, Division>): VoteResult {
  return Object.values(byParty).reduce<VoteResult>(
    (vote, party) => ({ byParty, yes: vote.yes + party.yes, no: vote.no + party.no, abstain: vote.abstain + party.abstain }),
    { byParty, yes: 0, no: 0, abstain: 0 },
  );
}

export function leadingPartyVotes(parties: readonly PoliticalParty[], result: VoteResult) {
  return parties.filter(party => result.byParty[party.id])
    .sort((a, b) => b.seats - a.seats).slice(0, 3).map(party => {
      const { yes, no, abstain } = result.byParty[party.id];
      return { party, text: `${party.acronym} (${yes} sí, ${no} no y ${abstain} abst.)` };
    });
}
