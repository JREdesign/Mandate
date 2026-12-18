import type { GameState } from './types';

export interface CampaignEnd {
  date: string;
  cause: 'prision-judicial' | 'ejecucion-judicial';
  personId: string;
  caseId: string;
}

export function endCampaign(state: GameState, cause: CampaignEnd['cause'], personId: string, caseId: string): GameState {
  if (state.campaignEnd || personId !== state.constitution.playerPersonId) return state;
  return { ...state, campaignEnd: { date: state.currentDate, cause, personId, caseId } };
}
