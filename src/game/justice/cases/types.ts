import type { NewsReference } from '../../types';

export const judicialCategories = {
  'integridad-publica': 'Irregularidades en el ejercicio de un cargo',
  'delito-economico': 'Delito económico',
  patrimonio: 'Delito contra el patrimonio',
  'contra-personas': 'Delito contra las personas',
  terrorismo: 'Terrorismo',
} as const;
export type JudicialCategory = keyof typeof judicialCategories;
export type JudicialPhase = 'instruccion' | 'investigacion' | 'sentencia';
export const phaseLabels: Record<JudicialPhase, string> = {
  instruccion: 'Instrucción', investigacion: 'Investigación', sentencia: 'Sentencia judicial',
};

/** An allegation can have an identifiable source without the underlying conduct having occurred. */
export interface JudicialLead {
  id: string;
  personId: string;
  regionId: string;
  category: JudicialCategory;
  reason: string;
  source: 'auditoria' | 'inspeccion' | 'denuncia' | 'atestado' | 'dossier';
  severity: number;
  trace: number;
  occurred: boolean;
  references?: NewsReference[];
}

export type JudicialVerdict =
  | { kind: 'libertad'; date: string; reason: 'insuficiencia' | 'exoneracion' | 'fallecimiento' }
  | { kind: 'multa'; date: string; amountUSD: number; outstandingUSD: number }
  | { kind: 'prision'; date: string; months?: number; eligibleForReview: boolean }
  | { kind: 'pena de muerte'; date: string };

export interface DetentionOrder {
  date: string;
  authority: 'judicial' | 'ejecutiva';
  due: string;
  effectiveOn?: string;
  endedOn?: string;
}

export interface JudicialCustody {
  kind: 'provisional' | 'prision' | 'capital';
  start: string;
  end?: string;
  expectedEnd?: string;
}

export type JudicialAction = 'detener' | 'liberar' | 'indultar' | 'conmutar' | 'pedir-clemencia';
export interface ClemencyDecision { action: 'liberar' | 'indultar' | 'conmutar'; date: string; authority: 'gobierno' | 'estado' | 'revision' }

export interface JudicialCase {
  id: string;
  lead: JudicialLead;
  personName: string;
  roleAtOpening: string;
  /** Only a direct link to the public office or the player's own conduct warrants an executive repercussion. */
  accountableGovernment: boolean;
  openedOn: string;
  phase: JudicialPhase;
  phaseSince: string;
  work: number;
  evidence: number;
  informedOn?: string;
  publicOn?: string;
  pressSourceId?: string;
  accusationOn?: string;
  verdict?: JudicialVerdict;
  entryDue?: string;
  executionDue?: string;
  executedOn?: string;
  detention?: DetentionOrder;
  custody: JudicialCustody[];
  petition?: { date: string; reviewOn: string; decidedOn?: string };
  clemency?: ClemencyDecision;
  returnOutcome?: 'retirada' | 'reserva' | 'representacion';
}
