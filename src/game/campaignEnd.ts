import type { GameState } from './types';

type JudicialEnd = 'prision-judicial' | 'ejecucion-judicial';
export type PersonalDeath = 'agotamiento-fisico' | 'crisis-de-estres';
export type CampaignEnd = { date: string; personId: string } & (
  { cause: JudicialEnd; caseId: string } | { cause: PersonalDeath; caseId?: never }
);

export function endCampaign(state: GameState, cause: JudicialEnd, personId: string, caseId: string): GameState;
export function endCampaign(state: GameState, cause: PersonalDeath, personId: string): GameState;
export function endCampaign(state: GameState, cause: CampaignEnd['cause'], personId: string, caseId?: string): GameState {
  if (state.campaignEnd || personId !== state.constitution.playerPersonId) return state;
  const identity = { date: state.currentDate, personId };
  const campaignEnd: CampaignEnd = cause === 'prision-judicial' || cause === 'ejecucion-judicial'
    ? { ...identity, cause, caseId: caseId! } : { ...identity, cause };
  const agenda = state.agenda.map(event => event.personalActivity && (event.status === 'active' || event.status === 'pending')
    ? { ...event, closedOn: state.currentDate, status: 'cancelled' as const } : event);
  const civic = cause === 'ejecucion-judicial' ? { ...state.civic, contacts: state.civic.contacts.map(person =>
    person.id === personId && person.wellbeing ? { ...person, wellbeing: { ...person.wellbeing, health: 0 } } : person) } : state.civic;
  return { ...state, civic, agenda, campaignEnd };
}
