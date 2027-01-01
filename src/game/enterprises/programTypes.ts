import type { EconomicSector } from '../economy/types';
import type { BusinessCommitment } from './types';

export const ECONOMIC_INSTRUMENTS = {
  'financiacion-selectiva': 'Financiación', 'exencion-selectiva': 'Exoneración fiscal', 'recargo-selectivo': 'Recargo fiscal',
} as const;
export const AID_LEVELS = ['Muy baja', 'Baja', 'Moderada', 'Alta', 'Muy alta', 'Máxima'] as const;
export type EconomicInstrument = keyof typeof ECONOMIC_INSTRUMENTS;

export interface EconomicScope {
  sector: EconomicSector;
  activityId?: string;
  regionId?: string;
}

export interface EconomicProgramRequest {
  instrument: EconomicInstrument;
  scope: EconomicScope;
  /** Level 1 to 6 for grants, percentage points for tax policy. */
  intensity: number;
  months: number;
}

export interface ProgramObservation { valueAdded: number; employed: number; date: string }

export interface EconomicProgram extends BusinessCommitment, EconomicProgramRequest {
  ministry: 'economia';
  starts: string;
  revisedOn: string;
  revision: number;
  monthlyLimit: number;
  baseline: ProgramObservation;
  suspended?: string;
  firstExecuted?: string;
  lastPayment?: number;
  outcome?: ProgramObservation;
}
