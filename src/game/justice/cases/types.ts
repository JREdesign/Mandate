import type { NewsReference, ReportedPeriod } from '../../types';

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

/** References the original action in the system that recorded it. */
export type PlayerJudicialConduct = {
  kind: 'audiencia';
  meetingId: string;
  contactId: string;
  matterId: string;
  date: string;
  action: 'chantajear' | 'sobornar';
} | { kind: 'actuacion'; eventId: string; date: string } | { kind: 'negociacion'; factId: string; date: string };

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
  conduct?: PlayerJudicialConduct;
  references?: NewsReference[];
  /** Scope recorded by the originating system, independent of the person's later appointments. */
  officeRelated?: boolean;
  /** Dates the public documents allege or establish. An internal act date is not a public source. */
  reportedPeriod?: ReportedPeriod;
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

export const judicialPublicOutcomes = {
  investigacion: 'Investigación pública',
  insuficiencia: 'Causa cerrada por falta de prueba',
  exoneracion: 'Exoneración',
  multa: 'Condena a multa',
  prision: 'Condena a prisión',
  'pena de muerte': 'Condena capital',
} as const;

export function judicialVerdictLabel(verdict: JudicialVerdict): string {
  if (verdict.kind !== 'libertad') return judicialPublicOutcomes[verdict.kind];
  if (verdict.reason === 'fallecimiento') return 'Archivo por fallecimiento';
  return verdict.reason === 'exoneracion' ? 'Absolución' : judicialPublicOutcomes.insuficiencia;
}

/** Public facts used by appointments and preserved in place of expired case detail. */
export interface JudicialPublicRecord {
  id: string;
  personId: string;
  category: JudicialCategory;
  severity: number;
  outcome: keyof typeof judicialPublicOutcomes;
  date: string;
  clemency?: { action: 'indultar' | 'conmutar'; date: string };
}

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
