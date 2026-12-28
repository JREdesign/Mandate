import type { ProfessionalAssignment, ProfessionalWorkforce } from '../professionalService';
import type { ProfessionalSearch } from '../professionalSelection';

export type ForeignDirective = 'equilibrada' | 'vecindad' | 'comercio' | 'suministros' | 'distension' | 'presencia';
export type ForeignArea = 'servicio' | 'formacion' | 'representacion' | 'misiones';
export type ForeignMissionKind = 'acercamiento' | 'distension' | 'exportacion' | 'suministro' | 'inversion' | 'preparacion' | 'seguimiento' | 'presion';
export type ForeignFacility = 'embajada' | 'consulado';

export interface ForeignPost {
  embassy: number;
  consulates: number;
  consularCapacity: number;
  condition: number;
  recall?: 'consultas' | 'retirada';
}

export interface RelationChange {
  date: string;
  since?: string;
  reason: string;
  points: number;
}

export interface RelationMonth {
  month: string;
  points: Record<string, number[]>;
}

export type ForeignMissionTarget = { country: string } | { continent: string } | { neighbors: true };
export interface ForeignMission extends ProfessionalAssignment<ForeignMissionKind, ForeignMissionTarget> {
  impact: number;
  effortMonths: number;
  assistedMonths?: number;
  lastWork?: { date: string; matched: number; reached: number; total: number };
}

export interface ForeignService {
  nationId: string;
  directive: ForeignDirective;
  levels: Record<ForeignArea, number>;
  workforce: ProfessionalWorkforce;
  envoys: string[];
  candidates: string[];
  candidateSequence: number;
  lastIntake: string;
  search?: ProfessionalSearch;
  lastSearchOn?: string;
  posts: Record<string, ForeignPost>;
  missions: ForeignMission[];
  nextMission: number;
  lastClose?: string;
  lastOrdinary?: { date: string; directive: ForeignDirective; improved: number; declined: number };
  paidLevels?: Record<ForeignArea, number>;
  paid: { payroll: number; service: number; maintenance: number; missions: number; training: number };
  outreach: Record<string, Partial<Record<ForeignMissionKind, { strength: number; until: string }>>>;
}
