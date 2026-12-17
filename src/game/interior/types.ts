import type { CrimeCategory, InteriorLevels, SubstanceId } from './profile';

export interface CrimeCounts {
  estimated: number;
  recorded: number;
  solved: number;
}

export interface SecurityMetrics {
  population: number;
  crimes: Record<CrimeCategory, CrimeCounts>;
  coverage: number;
  investigation: number;
  trust: number;
  safety: number;
  emergency: number;
  pressure: number;
  officers: number;
  cameras: number;
  coverageDrivers?: { patrol: number; camera: number };
}

export interface MigrationCut {
  entries: number;
  exits: number;
  irregularEntries: number;
  foreignResidents: number;
  irregularResidents: number;
  asylumApplications: number;
  asylumPending: number;
  asylumGranted: number;
  regularized: number;
  naturalized: number;
}

export interface SubstanceOutcome {
  consumption: number;
  problem: number;
  illegal: number;
  legalSales: number; // monthly, billions USD, already inside household activity
  enforcement: number;
}

export interface InteriorCut {
  date: string;
  months: number;
  security: SecurityMetrics;
  migration: MigrationCut;
  problemUse: number;
  levels?: InteriorLevels;
  paidAreas?: InteriorLevels;
}

export interface InteriorIncident {
  id: string;
  date: string;
  regionId: string;
  kind: 'incendio' | 'siniestro' | 'temporal';
  severity: number;
  response: number;
  deaths: number;
  disruption: number; // demand impulse, pp
  endsOn: string;
}

export interface EmergencyMandate {
  started: string;
  endsOn: string;
  incidentId: string;
  renewed: boolean;
  endedOn?: string;
}

export interface InteriorState {
  nationId: string;
  levels: InteriorLevels;
  delivered: InteriorLevels;
  localDelivery?: import('../territory/budget').LocalDelivery;
  officers: number;
  training: { graduatesOn: string; people: number }[];
  staffing: { entry: number; exit: number; capacity: number };
  cameras: number;
  cameraCredit: number;
  cameraInvoices: { amount: number; units: number }[];
  cameraReady: number;
  facilityReadiness?: number;
  regulations: Record<string, number>;
  /** Latest effective regional closing. Opening figures are derived from the scenario. */
  regions: Record<string, SecurityMetrics>;
  substances: Partial<Record<SubstanceId, SubstanceOutcome>>;
  opening: InteriorCut;
  monthly: InteriorCut[];
  annual: InteriorCut[];
  emergency?: EmergencyMandate;
  incident?: InteriorIncident;
  lastBudgetNotice?: string;
  lastSecurityNotice?: string;
}
