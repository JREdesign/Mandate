import type { GameState } from './types';

export interface TrainingCohort { people: number; remaining: number }
export interface ProfessionalWorkforce { trained: number; training: TrainingCohort[]; departures: number }
export interface ProfessionalAssignment<Kind extends string, Target> {
  id: string;
  kind: Kind;
  target: Target;
  personId: string;
  assignedOn: string;
  months: number;
  progress: number;
  closed?: { date: string; reason: 'completada' | 'interrumpida' | 'cancelada' };
}

export function advanceProfessionalWorkforce(workforce: ProfessionalWorkforce, parameters: {
  authorized: number; minimum: number; newPlaces: number; trainingTime: number; fundedShare: number; attrition: number;
}): ProfessionalWorkforce {
  const { authorized, minimum, newPlaces, trainingTime, fundedShare, attrition } = parameters;
  const departures = workforce.departures + workforce.trained * attrition;
  const retained = Math.max(minimum, workforce.trained - Math.floor(departures));
  const training: TrainingCohort[] = [];
  let trained = retained;
  for (const cohort of workforce.training) {
    const remaining = cohort.remaining - fundedShare;
    if (remaining > 0) training.push({ ...cohort, remaining });
    else trained += cohort.people;
  }
  const enrolled = training.reduce((sum, cohort) => sum + cohort.people, 0);
  const people = Math.max(0, Math.min(authorized - trained - enrolled, Math.floor(newPlaces * fundedShare)));
  if (people) training.push({ people, remaining: trainingTime });
  return { trained, training, departures: departures - Math.floor(departures) };
}

export function closeProfessionalAssignment<A extends ProfessionalAssignment<string, unknown>>(mission: A, date: string,
  reason: NonNullable<A['closed']>['reason']): A {
  return mission.closed ? mission : { ...mission, closed: { date, reason } };
}

export function professionalAssessmentDate(state: GameState, personId: string) {
  return state.civic.professionalAssessments?.[state.constitution.playerPersonId]?.[personId];
}

export function recordProfessionalAssessment(state: GameState, personId: string): GameState {
  if (professionalAssessmentDate(state, personId)) return state;
  const viewer = state.constitution.playerPersonId;
  const assessments = state.civic.professionalAssessments;
  return { ...state, civic: { ...state.civic, professionalAssessments: {
    ...assessments, [viewer]: { ...assessments?.[viewer], [personId]: state.currentDate },
  } } };
}
