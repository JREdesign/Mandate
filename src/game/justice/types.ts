import type { TrainingCohort } from '../capacityGoals';
import type { JusticeArea, JusticeLevels } from './profile';

export interface JusticeFigures {
  civil: number;
  penal: number;
  pending: number;
  pendingPenal: number;
  resolved: number;
  capacity: number;
  days: number;
  efficacy: number;
  trust: number;
  judges: number;
  prisoners: number;
  life: number;
  lifeWithoutReview?: number;
  admissions: number;
  releases: number;
  places: number;
  effectivePlaces: number;
  rehabilitation: number;
  stay: number;
}

export interface JusticeCut extends JusticeFigures { date: string; months: number }

export interface JusticeState {
  nationId: string;
  levels: JusticeLevels;
  delivered: Partial<Record<JusticeArea, number>>;
  localDelivery?: import('../territory/budget').LocalDelivery;
  paidAreas?: Partial<Record<JusticeArea, number>>;
  paidLevels?: JusticeLevels;
  training: TrainingCohort[];
  staffing: { entry: number; exit: number; capacity: number };
  regimes: Record<string, number>;
  opening: JusticeCut;
  regions: Record<string, JusticeFigures>;
  monthly: JusticeCut[];
  annual: JusticeCut[];
  lastNotice?: string;
}
