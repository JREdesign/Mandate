import { addMonths } from '../calendar';
import { currentGovernment } from '../constitution/rules';
import type { CivicIssue, GameState } from '../types';
import { economicObservations } from './economy';
import { MANAGEMENT_AREAS, type ManagementArea } from './catalog';
import { fullMonthsSince, reviewSituation, startSituation, type SituationMemory } from './persistence';

export type ManagementMilestone = 'watch' | 'persistent' | 'severe' | 'recovery' | 'favorable';

export interface IssueAdjustment {
  attention: number;
  satisfaction: number;
}

export interface ManagementSituation extends SituationMemory {
  notice?: { stage: ManagementMilestone; date: string };
}

export interface ManagementState {
  nationId: string;
  incumbentId?: string;
  since: string;
  reviewedOn?: string;
  lastNoticeOn?: string;
  areas: Partial<Record<ManagementArea, ManagementSituation>>;
  issueAdjustments: Partial<Record<CivicIssue, IssueAdjustment>>;
}

/** Continuity follows the holder of the executive office, including across terms with the same holder. */
export function synchronizeManagement(state: GameState): GameState {
  if (state.phase !== 'playing' || !state.territorialEconomy) return state;
  const tracked = state.civic.management;
  const previous = tracked?.nationId === state.playerNationId ? tracked : undefined;
  const incumbentId = currentGovernment(state)?.personId;
  if (previous && previous.incumbentId === incumbentId) return state;
  const observations = economicObservations(state);
  const areas = { ...previous?.areas };
  for (const id of MANAGEMENT_AREAS) {
    const prior = areas[id];
    if (prior || observations[id]) areas[id] = startSituation(prior, observations[id]);
  }
  const management: ManagementState = {
    nationId: state.playerNationId, incumbentId, since: state.currentDate,
    reviewedOn: previous?.reviewedOn, lastNoticeOn: previous?.lastNoticeOn, areas,
    issueAdjustments: previous?.issueAdjustments ?? {},
  };
  return { ...state, civic: { ...state.civic, management } };
}

/** A completed territorial month is the clock for national and executive assessments. */
export function reviewManagement(input: GameState): GameState {
  const state = synchronizeManagement(input);
  const { currentDate, territorialEconomy } = state;
  const management = state.civic.management;
  if (!management || !currentDate.endsWith('-01') || (management.reviewedOn ?? '') >= currentDate
    || territorialEconomy?.history.monthly.at(-1)?.date !== currentDate) return state;
  const months = management.incumbentId ? fullMonthsSince(management.since, currentDate) : 0;
  const observations = economicObservations(state, currentDate);
  const areas = { ...management.areas };
  for (const id of MANAGEMENT_AREAS) {
    const current = observations[id];
    const prior = areas[id];
    if (!current && !prior) continue;
    const reviewed = reviewSituation(prior ?? startSituation(undefined, current), current, months);
    areas[id] = { ...reviewed, notice: prior?.notice };
  }
  return { ...state, civic: { ...state.civic, management: { ...management, reviewedOn: currentDate, areas } } };
}

export function nextManagementMilestone(situation: ManagementSituation): ManagementMilestone | undefined {
  if (!situation.observation) return;
  const previous = situation.notice?.stage;
  const negative = previous === 'watch' || previous === 'persistent' || previous === 'severe';
  if (situation.level <= -.60 && previous !== 'severe') return 'severe';
  if (situation.level <= -.35 && previous !== 'persistent' && previous !== 'severe') return 'persistent';
  if (situation.level >= -.16 && negative && situation.observation.adverse < .35) return 'recovery';
  if (situation.level >= .38 && !negative && previous !== 'favorable') return 'favorable';
  if (situation.level <= -.22 && !negative) return 'watch';
}

export function canAnnounceManagement(management: ManagementState, date: string) {
  return management.reviewedOn === date && (!management.lastNoticeOn || addMonths(management.lastNoticeOn, 3) <= date);
}
