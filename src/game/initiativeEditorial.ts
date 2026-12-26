import { daysBetween, formatCalendarDateShort, MONTHS_ES, MONTHS_SHORT_ES, parseIsoDate } from './calendar';
import { evaluateConstruction } from './construction';
import { activeInitiative } from './initiatives';
import type {
  Initiative,
  InitiativeActor,
  InitiativeAssessment,
  InitiativeFact,
  InitiativeKind,
  InitiativeObjective,
  InitiativeStatus,
  InitiativeTone,
} from './initiativeTypes';
import { getMinistryTitle, MINISTRIES } from './ministries';
import { newsReferenceLabel } from './news';
import type { TransportGeography } from './transportGeography';
import type { GameState, PoliticalContact } from './types';

export type InitiativeInstitutionIcon =
  | 'transport'
  | 'industry'
  | 'finance'
  | 'interior'
  | 'justice'
  | 'economy'
  | 'foreign'
  | 'science'
  | 'labor'
  | 'enterprise'
  | 'union'
  | 'constitution'
  | 'institution';

export type InitiativeResolutionVariant = 'rejected' | 'resolved' | 'withdrawn' | 'expired';

export type TimelineStepTone =
  | 'received'
  | 'review'
  | 'execution'
  | 'resolved'
  | 'rejected'
  | 'withdrawn'
  | 'expired';

export interface FormattedMagnitude {
  main: string;
  unitLabel: string;
  exact?: string;
}

export interface GaugeMetric {
  label: string;
  /** Raw numeric value from simulation (0–100). */
  value: number;
  /** Clamped 0–100 arc fill percentage. */
  arcPercent: number;
  displayValue: string;
  unit: '%' | '/100';
  caption?: string;
  tone: 'alert' | 'warm' | 'mineral' | 'calm';
  exactText: string;
}

export interface ProtagonistMetric {
  label: string;
  value: number;
  unit: string;
  formatted: FormattedMagnitude;
  emphasis: 'warning' | 'neutral';
  iconKind: 'cargo' | 'passengers' | 'money' | 'users' | 'energy' | 'metric';
}

export interface ComparisonPair {
  title: string;
  unit: string;
  first: { label: string; value: number; main: string; exact?: string; share: number };
  second: { label: string; value: number; main: string; exact?: string; share: number };
}

export interface LevelMetric {
  label: string;
  value: number;
  max: number;
  displayValue: string;
}

export interface PreliminaryEstimate {
  eyebrow: string;
  costMUsd?: { main: string; unitLine: string; caption: string; exact: string };
  months?: { main: string; unitLine: string; caption: string; exact: string };
  workNote?: string;
}

export interface ClassifiedInitiativeData {
  diagnosisTitle: string;
  gauge?: GaugeMetric;
  secondaryGauge?: GaugeMetric;
  protagonist?: ProtagonistMetric;
  comparison?: ComparisonPair;
  level?: LevelMetric;
  extraFacts: Array<{ label: string; display: string; exact?: string }>;
}

export interface InitiativeResolutionInfo {
  variant: InitiativeResolutionVariant;
  eyebrow: string;
  heading: string;
  date: string;
  formattedDate: string;
  reason?: string;
}

export interface InitiativeTimelineStep {
  key: string;
  date: string;
  dateTag: string;
  label: string;
  status: InitiativeStatus;
  tone: TimelineStepTone;
}

export interface InitiativeTimelineSummary {
  rangeLabel?: string;
  steps: InitiativeTimelineStep[];
}

export interface RevisionTrendSeries {
  label: string;
  unit: string;
  points: Array<{ date: string; shortDate: string; value: number; formatted: string }>;
  min: number;
  max: number;
  deltaLabel?: string;
}

function createEsNumberFormat(maximumFractionDigits: number): Intl.NumberFormat {
  return new Intl.NumberFormat('es-ES', {
    maximumFractionDigits,
    useGrouping: 'always' as unknown as boolean,
  });
}

const numberExact = createEsNumberFormat(1);
const numberTwoDecimals = createEsNumberFormat(2);
const numberInt = createEsNumberFormat(0);

const STATUS_LABELS: Record<InitiativeStatus, string> = {
  pendiente: 'Pendiente',
  'en consideración': 'En consideración',
  'en ejecución': 'En ejecución',
  resuelta: 'Resuelta',
  rechazada: 'Rechazada',
  retirada: 'Retirada',
  caducada: 'Caducada',
};

const TONE_LABELS: Record<InitiativeTone, string> = {
  técnico: 'Técnico',
  colaborador: 'Colaborador',
  cordial: 'Cordial',
  preocupado: 'Preocupado',
  crítico: 'Crítico',
  exigente: 'Exigente',
  confrontativo: 'Confrontativo',
};

const KIND_SUBTITLES: Record<InitiativeKind, string> = {
  información: 'Informe de situación',
  advertencia: 'Advertencia de seguimiento',
  oportunidad: 'Oportunidad de actuación',
  recomendación: 'Propuesta de actuación',
  petición: 'Solicitud formal',
  reivindicación: 'Reivindicación sectorial',
  negociación: 'Propuesta de negociación',
  acuerdo: 'Propuesta de acuerdo',
  exigencia: 'Requerimiento urgente',
  ultimátum: 'Advertencia crítica',
  reconocimiento: 'Nota institucional',
};

const ACTION_EYEBROW_LABELS: Record<string, string> = {
  ampliar: 'AMPLIACIÓN · EVALUACIÓN PRELIMINAR',
  construir: 'NUEVA ACTUACIÓN · EVALUACIÓN PRELIMINAR',
  modernizar: 'MODERNIZACIÓN · EVALUACIÓN PRELIMINAR',
  rehabilitar: 'REHABILITACIÓN · EVALUACIÓN PRELIMINAR',
  desmantelar: 'DESMANTELAMIENTO · EVALUACIÓN PRELIMINAR',
};

export function initiativeStatusLabel(status: InitiativeStatus): string {
  return STATUS_LABELS[status] ?? status;
}

export function initiativeToneLabel(tone: InitiativeTone): string {
  return TONE_LABELS[tone] ?? tone;
}

export function initiativeKindSubtitle(kind: InitiativeKind): string {
  return KIND_SUBTITLES[kind] ?? 'Propuesta de actuación';
}

export function isHighPriorityInitiative(priority: number): boolean {
  return priority >= 74;
}

/** e.g. "11 de marzo de 2027" */
export function formatSpanishLongDate(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  return `${day} de ${MONTHS_ES[month - 1]} de ${year}`;
}

/** e.g. "1 MAR · 2027" */
export function formatTimelineDateTag(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  return `${day} ${MONTHS_SHORT_ES[month - 1].toUpperCase()} · ${year}`;
}

/** Resolves an InitiativeActor strictly by stable personId — never by fuzzy name matching. */
export function resolveInitiativePerson(state: GameState, actor: InitiativeActor): PoliticalContact | undefined {
  if (!actor.personId) return undefined;
  return state.civic.contacts.find(contact => contact.id === actor.personId);
}

/** Resolves institutional header label and icon from real actor/objective metadata. */
export function resolveInstitutionMeta(
  state: GameState,
  actor: InitiativeActor,
  objective: InitiativeObjective,
  kind: InitiativeKind,
): { eyebrow: string; subtitle: string; icon: InitiativeInstitutionIcon; accent: 'mineral' | 'olive' | 'plum' | 'terracotta' | 'slate' } {
  const subtitle = initiativeKindSubtitle(kind);
  if (actor.ministryId) {
    const ministry = MINISTRIES.find(item => item.id === actor.ministryId);
    const eyebrow = (ministry ? getMinistryTitle(ministry.id) : actor.post).toLocaleUpperCase('es-ES');
    const iconByMinistry: Record<string, InitiativeInstitutionIcon> = {
      transporte: 'transport',
      industria: 'industry',
      hacienda: 'finance',
      interior: 'interior',
      justicia: 'justice',
      economia: 'economy',
      exteriores: 'foreign',
      ciencia: 'science',
      trabajo: 'labor',
    };
    const accentByMinistry: Record<string, 'mineral' | 'olive' | 'plum' | 'terracotta' | 'slate'> = {
      transporte: 'mineral',
      industria: 'slate',
      hacienda: 'terracotta',
      interior: 'slate',
      justicia: 'plum',
      economia: 'olive',
      exteriores: 'mineral',
      ciencia: 'mineral',
      trabajo: 'terracotta',
    };
    return {
      eyebrow,
      subtitle,
      icon: iconByMinistry[actor.ministryId] ?? 'institution',
      accent: accentByMinistry[actor.ministryId] ?? 'mineral',
    };
  }
  if (actor.represented) {
    const label = newsReferenceLabel(state, actor.represented);
    if (actor.represented.kind === 'company') {
      return { eyebrow: (label || actor.post).toLocaleUpperCase('es-ES'), subtitle, icon: 'enterprise', accent: 'plum' };
    }
    if (actor.represented.kind === 'organization') {
      return { eyebrow: (label || actor.post).toLocaleUpperCase('es-ES'), subtitle, icon: 'union', accent: 'terracotta' };
    }
    if (label) {
      return { eyebrow: label.toLocaleUpperCase('es-ES'), subtitle, icon: 'institution', accent: 'mineral' };
    }
  }
  if (objective.kind === 'constitutional-office') {
    return { eyebrow: 'GABINETE DE LA PRESIDENCIA', subtitle, icon: 'constitution', accent: 'slate' };
  }
  return { eyebrow: (actor.post || 'INSTITUCIÓN').toLocaleUpperCase('es-ES'), subtitle, icon: 'institution', accent: 'slate' };
}

/** Formats a real simulation magnitude into a compact headline figure plus exact value when abbreviated. */
export function formatMagnitude(value: number, unit: string): FormattedMagnitude {
  const abs = Math.abs(value);
  const trimmedUnit = unit.trim();
  const exactCore = abs > 0 && abs < .1 ? value.toLocaleString('es-ES', { maximumSignificantDigits: 3 }) : numberExact.format(value);
  const exactFull = trimmedUnit ? `${exactCore} ${trimmedUnit}` : exactCore;

  if (trimmedUnit === '%') {
    return { main: `${exactCore} %`, unitLabel: '' };
  }
  if (trimmedUnit === '/100') {
    return { main: numberExact.format(value), unitLabel: 'sobre 100' };
  }
  if (trimmedUnit === '/5') {
    return { main: `${numberInt.format(value)}/5`, unitLabel: 'nivel operativo' };
  }
  if (trimmedUnit === 'M USD') {
    if (abs >= 1_000) {
      return {
        main: `${numberInt.format(Math.round(value))} M`,
        unitLabel: 'USD',
        exact: abs !== Math.round(abs) ? exactFull : undefined,
      };
    }
    return { main: `${exactCore} M`, unitLabel: 'USD' };
  }
  if (trimmedUnit === 'mil M USD') {
    return formatMagnitude(value * 1_000, 'M USD');
  }
  if (trimmedUnit === 'M USD base/mes') {
    return { main: `${exactCore} M`, unitLabel: 'USD a precios de referencia/mes' };
  }

  const unitSpoken: Record<string, string> = {
    t: 'toneladas',
    viajes: 'viajes',
    MWh: 'MWh',
    km: 'kilómetros',
    personas: 'personas',
    puestos: 'puestos',
    plazas: 'plazas',
    agentes: 'agentes',
    solicitudes: 'solicitudes',
    'solicitudes/mes': 'solicitudes/mes',
    'concesiones/mes': 'concesiones/mes',
    'por 100.000 hab.': 'por 100.000 hab./año',
    'asuntos/mes': 'asuntos/mes',
  };
  const labelUnit = unitSpoken[trimmedUnit] ?? trimmedUnit;

  if (abs >= 1_000_000) {
    const compact = `${numberTwoDecimals.format(value / 1_000_000)} M`;
    return { main: compact, unitLabel: labelUnit, exact: exactFull };
  }
  if (abs >= 100_000) {
    const compact = `${numberExact.format(value / 1_000)} mil`;
    return { main: compact, unitLabel: labelUnit, exact: exactFull };
  }
  return { main: exactCore, unitLabel: labelUnit };
}

/** True only for bounded 0–100 ratio/fill/coverage/condition/index facts — never unbounded metrics or tax rates. */
export function isBoundedPercentageFact(fact: InitiativeFact): boolean {
  const unit = fact.unit.trim();
  if (unit !== '%' && unit !== '/100') return false;
  if (!Number.isFinite(fact.value) || fact.value < 0 || fact.value > 100) return false;
  const lower = fact.label.toLocaleLowerCase('es-ES');
  if (lower.includes('ocupación penitenciaria') || lower.includes('ocupación de plazas') || lower.includes('variación')) return false;
  const allowed = [
    'utilización',
    'conservación',
    'obra ejecutada',
    'cobertura',
    'capacidad de respuesta',
    'respuesta emergencias',
    'respuesta ante emergencias',
    'confianza policial',
    'seguridad percibida',
    'esclarecimiento',
    'delitos resueltos',
    'ocupación',
    'saturación',
    'dependencia',
    'déficit eléctrico',
    'primer proveedor',
    'viabilidad',
  ];
  return allowed.some(token => lower.includes(token));
}

function buildGaugeMetric(fact: InitiativeFact, objective: InitiativeObjective): GaugeMetric {
  const lower = fact.label.toLocaleLowerCase('es-ES');
  const clamped = Math.max(0, Math.min(100, fact.value));
  const unit: '%' | '/100' = fact.unit.trim() === '/100' ? '/100' : '%';
  const displayValue = unit === '%' ? `${numberExact.format(fact.value)}%` : `${numberExact.format(fact.value)}/100`;
  const exactText = `${fact.label}: ${numberExact.format(fact.value)} ${unit}`;

  // Determine a factual, non-invented caption & tone strictly from metric meaning
  let caption: string | undefined;
  let tone: GaugeMetric['tone'] = 'mineral';

  if (lower.includes('utilización')) {
    if (fact.value >= 99.5) {
      caption = 'Capacidad agotada';
      tone = 'alert';
    } else if (fact.value >= 90) {
      caption = 'Cerca del límite operativo';
      tone = 'alert';
    } else if (fact.value < 25) {
      caption = 'Uso reducido';
      tone = 'warm';
    }
  } else if (lower.includes('conservación')) {
    if (fact.value < 65) {
      caption = 'Deterioro relevante';
      tone = 'alert';
    } else if (fact.value < 85) {
      caption = 'Desgaste moderado';
      tone = 'warm';
    } else {
      tone = 'calm';
    }
  } else if (
    lower.includes('cobertura')
    || lower.includes('capacidad de respuesta')
    || lower.includes('respuesta emergencias')
    || lower.includes('respuesta ante emergencias')
    || lower.includes('confianza policial')
    || lower.includes('seguridad percibida')
  ) {
    if (fact.value < 60) {
      caption = 'Nivel bajo';
      tone = 'alert';
    } else if (fact.value < 78) {
      caption = 'Margen ajustado';
      tone = 'warm';
    } else {
      tone = 'calm';
    }
  } else if (lower.includes('esclarecimiento') || lower.includes('delitos resueltos')) {
    tone = fact.value < 35 ? 'alert' : fact.value < 50 ? 'warm' : 'calm';
  } else if (lower.includes('déficit') || lower.includes('saturación') || lower.includes('dependencia') || lower.includes('ocupación')) {
    if (fact.value >= 65 || (lower.includes('déficit') && fact.value >= 5)) {
      tone = 'alert';
    } else if (fact.value >= 40) {
      tone = 'warm';
    }
  } else if (lower.includes('obra ejecutada')) {
    tone = 'mineral';
  } else if (lower.includes('viabilidad')) {
    tone = fact.value >= 65 ? 'calm' : 'warm';
  }

  if (!caption && objective.kind === 'power' && lower.includes('déficit') && fact.value > 0) {
    caption = 'Demanda eléctrica sin cubrir';
  }

  return {
    label: fact.label,
    value: fact.value,
    arcPercent: clamped,
    displayValue,
    unit,
    caption,
    tone,
    exactText,
  };
}

function protagonistIconKind(fact: InitiativeFact): ProtagonistMetric['iconKind'] {
  const unit = fact.unit.trim();
  const lower = fact.label.toLocaleLowerCase('es-ES');
  if (unit === 't') return 'cargo';
  if (unit === 'viajes') return 'passengers';
  if (unit.includes('USD')) return 'money';
  if (unit === 'personas' || unit === 'puestos' || unit === 'plazas' || unit === 'agentes' || unit === 'solicitudes') return 'users';
  if (unit === 'MWh' || lower.includes('eléctric')) return 'energy';
  return 'metric';
}

function diagnosisTitleFor(objective: InitiativeObjective, facts: InitiativeFact[]): string {
  const labels = facts.map(f => f.label.toLocaleLowerCase('es-ES'));
  if (objective.kind === 'interior') {
    if (objective.topicId === 'tramitacion') return 'TRAMITACIÓN DE ASILO';
    if (objective.topicId === 'emergencias') return 'RESPUESTA ANTE EMERGENCIAS';
    if (objective.topicId === 'investigacion') return 'DELINCUENCIA E INVESTIGACIÓN';
    if (objective.topicId === 'supervision') return 'CONFIANZA Y SUPERVISIÓN POLICIAL';
    return 'SITUACIÓN DE INTERIOR';
  }
  if (objective.kind === 'transport' && (objective.measure === 'saturation' || objective.measure === 'underuse')) {
    return 'DIAGNÓSTICO DE CAPACIDAD';
  }
  if (objective.kind === 'transport' || objective.kind === 'facility') {
    return 'ESTADO DE LA INFRAESTRUCTURA';
  }
  if (objective.kind === 'connection') return 'DIAGNÓSTICO DEL CORREDOR';
  if (objective.kind === 'project') return 'ESTADO DE LA OBRA';
  if (objective.kind === 'power') return 'BALANCE ELÉCTRICO';
  if (objective.kind === 'material' || objective.kind === 'reserve') return 'BALANCE DE ABASTECIMIENTO';
  if (objective.kind === 'territorial-service') return 'INDICADOR DEL SERVICIO';
  if (objective.kind === 'finance') return 'DIAGNÓSTICO FISCAL';
  if (objective.kind === 'market') {
    if (objective.signal === 'tourism') return 'PRESIÓN TURÍSTICA';
    if (objective.signal === 'labor') return 'MERCADO LABORAL';
    if (objective.signal === 'export') return 'POTENCIAL EXPORTADOR';
    return 'DIAGNÓSTICO DE MERCADO';
  }
  if (objective.kind === 'company' || objective.kind === 'sector-business') return 'SITUACIÓN EMPRESARIAL';
  if (labels.some(l => l.includes('utilización'))) return 'DIAGNÓSTICO DE CAPACIDAD';
  return 'DATOS DE LA EVALUACIÓN';
}

function findComparablePair(facts: InitiativeFact[]): [InitiativeFact, InitiativeFact, string] | undefined {
  const pairs: Array<[string, string, string]> = [
    ['Demanda eléctrica mensual', 'Potencial eléctrico mensual', 'Demanda frente a potencial'],
    ['Demanda mensual', 'Importaciones', 'Demanda frente a importaciones'],
    ['Vacantes', 'En paro', 'Vacantes frente a paro'],
    ['Ventas', 'Mercado potencial', 'Ventas frente a mercado potencial'],
    ['Proyecto', 'Ejecutado', 'Presupuesto frente a ejecutado'],
  ];
  for (const [firstLabel, secondLabel, title] of pairs) {
    const a = facts.find(f => f.label === firstLabel);
    const b = facts.find(f => f.label === secondLabel);
    if (a && b && a.unit === b.unit && a.value >= 0 && b.value >= 0 && (a.value > 0 || b.value > 0)) {
      return [a, b, title];
    }
  }
  return undefined;
}

/** Classifies real InitiativeFacts into visual representations without inventing metrics or scales. */
export function classifyInitiativeFacts(
  facts: InitiativeFact[],
  objective: InitiativeObjective,
): ClassifiedInitiativeData | undefined {
  if (!facts.length) return undefined;

  const used = new Set<string>();
  const diagnosisTitle = diagnosisTitleFor(objective, facts);

  const bounded = facts.filter(isBoundedPercentageFact);
  let gauge: GaugeMetric | undefined;
  let secondaryGauge: GaugeMetric | undefined;

  if (bounded.length > 0) {
    // Prefer utilization / deficit / coverage / condition as primary gauge
    const primaryFact = bounded.find(f => {
      const l = f.label.toLocaleLowerCase('es-ES');
      return l.includes('utilización') || l.includes('déficit') || l.includes('cobertura')
        || l.includes('conservación') || l.includes('capacidad de respuesta') || l.includes('obra ejecutada');
    }) ?? bounded[0];
    gauge = buildGaugeMetric(primaryFact, objective);
    used.add(primaryFact.label);

    const otherBounded = bounded.find(f => f.label !== primaryFact.label);
    if (otherBounded) {
      secondaryGauge = buildGaugeMetric(otherBounded, objective);
      used.add(otherBounded.label);
    }
  }

  let comparison: ComparisonPair | undefined;
  const pair = findComparablePair(facts.filter(f => !used.has(f.label)));
  if (pair) {
    const [a, b, title] = pair;
    const maxVal = Math.max(a.value, b.value, 1e-6);
    const fmtA = formatMagnitude(a.value, a.unit);
    const fmtB = formatMagnitude(b.value, b.unit);
    comparison = {
      title,
      unit: a.unit,
      first: {
        label: a.label,
        value: a.value,
        main: `${fmtA.main}${fmtA.unitLabel ? ' ' + fmtA.unitLabel : ''}`,
        exact: fmtA.exact,
        share: (a.value / maxVal) * 100,
      },
      second: {
        label: b.label,
        value: b.value,
        main: `${fmtB.main}${fmtB.unitLabel ? ' ' + fmtB.unitLabel : ''}`,
        exact: fmtB.exact,
        share: (b.value / maxVal) * 100,
      },
    };
    used.add(a.label);
    used.add(b.label);
  }

  let level: LevelMetric | undefined;
  const levelFact = facts.find(f => !used.has(f.label) && f.unit.trim() === '/5' && f.value >= 0 && f.value <= 5);
  if (levelFact) {
    level = {
      label: levelFact.label,
      value: Math.round(levelFact.value),
      max: 5,
      displayValue: `${numberInt.format(levelFact.value)}/5`,
    };
    used.add(levelFact.label);
  }

  let protagonist: ProtagonistMetric | undefined;
  const remaining = facts.filter(f => !used.has(f.label));
  if (remaining.length > 0 && !comparison) {
    const pick = remaining.find(f => {
      const l = f.label.toLocaleLowerCase('es-ES');
      return l.includes('sin cubrir') || l.includes('solicitudes de asilo pendientes') || l.includes('tasa estimada')
        || l.includes('demanda') || l.includes('atrasos') || l.includes('vence')
        || l.includes('saldo') || l.includes('inversión') || l.includes('plantilla') || l.includes('agentes') || l.includes('reserva');
    }) ?? remaining[0];
    const formatted = formatMagnitude(pick.value, pick.unit);
    // Append temporal qualifier for annual unmet demand when unit is tonnes/trips
    const lower = pick.label.toLocaleLowerCase('es-ES');
    if (lower.includes('anual') && (pick.unit.trim() === 't' || pick.unit.trim() === 'viajes')) {
      formatted.unitLabel = `${formatted.unitLabel} anuales`;
    }
    const isWarning = lower.includes('sin cubrir') || lower.includes('atrasos') || lower.includes('déficit')
      || lower.includes('pendientes') || lower.includes('tasa estimada')
      || (lower.includes('saldo') && pick.value < 0) || (lower.includes('beneficio') && pick.value < 0);
    protagonist = {
      label: lower.includes('demanda anual sin cubrir') ? 'Demanda sin cubrir' : pick.label,
      value: pick.value,
      unit: pick.unit,
      formatted,
      emphasis: isWarning ? 'warning' : 'neutral',
      iconKind: protagonistIconKind(pick),
    };
    used.add(pick.label);
  }

  const extraFacts = facts
    .filter(f => !used.has(f.label))
    .map(f => {
      const formatted = formatMagnitude(f.value, f.unit);
      const display = formatted.unitLabel ? `${formatted.main} ${formatted.unitLabel}` : formatted.main;
      return { label: f.label, display, exact: formatted.exact };
    });

  return {
    diagnosisTitle,
    gauge,
    secondaryGauge,
    protagonist,
    comparison,
    level,
    extraFacts,
  };
}

/**
 * Derives live preliminary construction estimates directly from the engine's
 * evaluateConstruction when the initiative carries an actionable construction proposal.
 * Never invents values or scrapes free text.
 */
export function resolvePreliminaryEstimate(
  state: GameState,
  assessment: Pick<Initiative, 'action'>,
  geography?: TransportGeography,
): PreliminaryEstimate | undefined {
  if (assessment.action.kind !== 'evaluate') return undefined;
  const evaluated = evaluateConstruction(state, assessment.action.proposal, geography);
  if (!evaluated.project) return undefined;

  const { project, work } = evaluated;
  const costM = project.cost * 1_000;
  const costRounded = Math.round(costM);
  const costMain = costM >= 10 ? `${numberInt.format(costRounded)} M` : `${numberExact.format(costM)} M`;
  const eyebrow = ACTION_EYEBROW_LABELS[project.action] ?? 'ACTUACIÓN · EVALUACIÓN PRELIMINAR';

  return {
    eyebrow,
    costMUsd: {
      main: costMain,
      unitLine: 'USD de inversión',
      caption: 'Coste estimado',
      exact: `${numberExact.format(costM)} M USD`,
    },
    months: {
      main: numberInt.format(project.months),
      unitLine: project.months === 1 ? 'mes de ejecución' : 'meses de ejecución',
      caption: 'Plazo base estimado',
      exact: `${numberInt.format(project.months)} ${project.months === 1 ? 'mes' : 'meses'} base`,
    },
    workNote: !work?.rate ? 'Sin ritmo de ejecución estimable en las condiciones actuales.' : undefined,
  };
}

/** Derives accurate resolution banner info for terminal initiatives, using closedOn / terminal history date. */
export function resolveInitiativeResolution(entry: Initiative): InitiativeResolutionInfo | undefined {
  if (activeInitiative(entry)) return undefined;
  const terminalHistory = [...entry.history]
    .reverse()
    .find(item => item.status === entry.status);
  const date = entry.closedOn ?? terminalHistory?.date ?? entry.lastReviewed;
  const formattedDate = formatSpanishLongDate(date);

  switch (entry.status) {
    case 'rechazada':
      return {
        variant: 'rejected',
        eyebrow: 'RESOLUCIÓN PRESIDENCIAL',
        heading: 'Rechazada',
        date,
        formattedDate,
        reason: entry.reason ?? 'La Presidencia rechazó esta recomendación.',
      };
    case 'resuelta':
      return {
        variant: 'resolved',
        eyebrow: 'CIERRE DE SEGUIMIENTO',
        heading: 'Resuelta',
        date,
        formattedDate,
        reason: entry.reason,
      };
    case 'retirada':
      return {
        variant: 'withdrawn',
        eyebrow: 'INICIATIVA RETIRADA',
        heading: 'Retirada',
        date,
        formattedDate,
        reason: entry.reason,
      };
    case 'caducada':
      return {
        variant: 'expired',
        eyebrow: 'SEGUIMIENTO CONCLUIDO',
        heading: 'Caducada',
        date,
        formattedDate,
        reason: entry.reason,
      };
    default:
      return undefined;
  }
}

function timelineLabelFor(status: InitiativeStatus, index: number): { label: string; tone: TimelineStepTone } {
  if (index === 0 && status === 'pendiente') {
    return { label: 'Propuesta recibida', tone: 'received' };
  }
  switch (status) {
    case 'pendiente':
      return { label: 'Pendiente de valoración', tone: 'received' };
    case 'en consideración':
      return { label: 'En consideración', tone: 'review' };
    case 'en ejecución':
      return { label: 'En ejecución', tone: 'execution' };
    case 'resuelta':
      return { label: 'Resuelta', tone: 'resolved' };
    case 'rechazada':
      return { label: 'Rechazada por Presidencia', tone: 'rejected' };
    case 'retirada':
      return { label: 'Retirada del seguimiento', tone: 'withdrawn' };
    case 'caducada':
      return { label: 'Caducada por plazo', tone: 'expired' };
  }
}

/** Builds a chronological visual timeline strictly from entry.history without inventing events. */
export function buildInitiativeTimeline(entry: Initiative): InitiativeTimelineSummary {
  const steps: InitiativeTimelineStep[] = entry.history.map((item, index) => {
    const { label, tone } = timelineLabelFor(item.status, index);
    return {
      key: `${item.date}-${item.status}-${index}`,
      date: item.date,
      dateTag: formatTimelineDateTag(item.date),
      label,
      status: item.status,
      tone,
    };
  });

  let rangeLabel: string | undefined;
  if (steps.length >= 2) {
    const first = steps[0].date;
    const last = steps[steps.length - 1].date;
    if (first === last) {
      rangeLabel = formatSpanishLongDate(first);
    } else {
      const a = parseIsoDate(first);
      const b = parseIsoDate(last);
      const spanDays = daysBetween(first, last);
      const baseRange =
        a.year === b.year && a.month === b.month
          ? `Del ${a.day} al ${b.day} de ${MONTHS_ES[a.month - 1]} de ${a.year}`
          : `Del ${formatCalendarDateShort(first)} al ${formatCalendarDateShort(last)}`;
      rangeLabel = spanDays > 0 ? `${baseRange} · ${spanDays} ${spanDays === 1 ? 'día' : 'días'}` : baseRange;
    }
  } else if (steps.length === 1) {
    rangeLabel = formatSpanishLongDate(steps[0].date);
  }

  return { rangeLabel, steps };
}

/**
 * Extracts real comparable numeric revision series from original + entry.changes.
 * Returns a series ONLY when the exact same fact label + unit appears in >= 2 real dated snapshots.
 * Never invents intermediate points or synthetic series.
 */
export function extractRevisionComparisons(entry: Initiative): RevisionTrendSeries[] {
  if (!entry.changes?.length) return [];
  const snapshots: Array<{ date: string; facts: InitiativeFact[] }> = [
    { date: entry.date, facts: entry.facts },
    ...entry.changes.map((c: InitiativeAssessment) => ({ date: c.date, facts: c.facts })),
  ];

  // Deduplicate snapshots by date keeping latest snapshot per date
  const byDate = new Map<string, InitiativeFact[]>();
  for (const snap of snapshots) {
    byDate.set(snap.date, snap.facts);
  }
  const ordered = [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  if (ordered.length < 2) return [];

  const seriesMap = new Map<string, { label: string; unit: string; points: RevisionTrendSeries['points'] }>();
  for (const [date, facts] of ordered) {
    for (const fact of facts) {
      if (!Number.isFinite(fact.value)) continue;
      const key = `${fact.label}::${fact.unit}`;
      const existing = seriesMap.get(key) ?? { label: fact.label, unit: fact.unit, points: [] };
      const fmt = formatMagnitude(fact.value, fact.unit);
      existing.points.push({
        date,
        shortDate: formatCalendarDateShort(date),
        value: fact.value,
        formatted: fmt.unitLabel ? `${fmt.main} ${fmt.unitLabel}` : fmt.main,
      });
      seriesMap.set(key, existing);
    }
  }

  const result: RevisionTrendSeries[] = [];
  for (const item of seriesMap.values()) {
    if (item.points.length < 2) continue;
    const values = item.points.map(p => p.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const delta = item.points[item.points.length - 1].value - item.points[0].value;
    const deltaPrefix = delta > 0 ? '+' : '';
    const deltaFormatted = Math.abs(delta) >= 0.05
      ? `${deltaPrefix}${numberExact.format(delta)}${item.unit ? ' ' + item.unit : ''}`
      : 'Sin variación';
    result.push({
      label: item.label,
      unit: item.unit,
      points: item.points,
      min,
      max,
      deltaLabel: deltaFormatted,
    });
  }
  return result;
}
