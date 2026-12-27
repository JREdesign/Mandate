import { addMonths } from './calendar';
import { ECONOMIC_SECTORS, GRADES, QUALIFICATIONS, type EconomicSector, type EconomyFigures, type EconomySnapshot, type TerritorialEconomy } from './economy/types';
import { hiringNeedsBySector } from './economy/queries';
import { latestEconomy } from './economy/accounts';
import { count as sumCounts } from './economy/labor';
import { MINISTRIES, type MinistryId } from './ministries';
import type { Amounts } from './finance/types';
import type { ThematicLayerId } from './thematicLayers';
import type { GameState } from './types';

export type NationStateSubjectId =
  | 'general'
  | 'economia'
  | 'finanzas'
  | 'empleo'
  | 'poblacion'
  | 'sociedad'
  | 'seguridad';

export type EconomySubViewId =
  | 'resumen'
  | 'comercio'
  | 'turismo'
  | 'inversion'
  | 'empresas'
  | 'desarrollo';

export type NationSubjectIcon =
  | 'overview'
  | 'economy'
  | 'finance'
  | 'employment'
  | 'population'
  | 'society'
  | 'security';

export interface NationStateSubjectDefinition {
  id: NationStateSubjectId;
  label: string;
  tabLabel: string;
  summary: string;
  icon: NationSubjectIcon;
  available(state: GameState): boolean;
  relatedMinistries: readonly MinistryId[];
  relatedThematicLayers: readonly ThematicLayerId[];
}

export interface PlannedNationSubjectDefinition {
  id: string;
  label: string;
  status: 'pendiente';
  note: string;
}

export interface PlannedSocialIndicatorDefinition {
  id: string;
  label: string;
  decision: string;
  status: 'pendiente';
  note: string;
}

export const NATION_STATE_SUBJECTS: readonly NationStateSubjectDefinition[] = [
  {
    id: 'general',
    label: 'Visión general',
    tabLabel: 'Visión general',
    summary: 'Las cifras principales del país y los cambios que puede seguir en cada materia.',
    icon: 'overview',
    available: () => true,
    relatedMinistries: [],
    relatedThematicLayers: [],
  },
  {
    id: 'economia',
    label: 'Economía',
    tabLabel: 'Economía',
    summary: 'Producción, estructura sectorial, comercio, turismo, inversión, empresas y desarrollo.',
    icon: 'economy',
    available: () => true,
    relatedMinistries: ['economia', 'industria', 'ciencia'],
    relatedThematicLayers: [],
  },
  {
    id: 'finanzas',
    label: 'Finanzas públicas',
    tabLabel: 'Finanzas',
    summary: 'Ingresos, gastos, saldo presupuestario, tesorería y deuda pública.',
    icon: 'finance',
    available: state => Boolean(state.finance),
    relatedMinistries: ['hacienda'],
    relatedThematicLayers: [],
  },
  {
    id: 'empleo',
    label: 'Empleo',
    tabLabel: 'Empleo',
    summary: 'Mercado laboral, ocupación, desempleo, cualificaciones y necesidades productivas.',
    icon: 'employment',
    available: state => Boolean(state.territorialEconomy),
    relatedMinistries: ['trabajo', 'economia'],
    relatedThematicLayers: [],
  },
  {
    id: 'poblacion',
    label: 'Población',
    tabLabel: 'Población',
    summary: 'Demografía, estructura por edad, dinámica poblacional e inmigración.',
    icon: 'population',
    available: state => Boolean(state.territorialEconomy || state.interior),
    relatedMinistries: ['interior', 'asuntos-sociales'],
    relatedThematicLayers: [],
  },
  {
    id: 'sociedad',
    label: 'Sociedad',
    tabLabel: 'Sociedad',
    summary: 'Popularidad, estabilidad, opinión pública y corrupción percibida.',
    icon: 'society',
    available: () => true,
    relatedMinistries: [],
    relatedThematicLayers: ['estabilidad'],
  },
  {
    id: 'seguridad',
    label: 'Seguridad y justicia',
    tabLabel: 'Seguridad y justicia',
    summary: 'Resultados policiales, funcionamiento judicial y capacidad penitenciaria.',
    icon: 'security',
    available: state => Boolean(state.interior || state.justice),
    relatedMinistries: ['interior', 'justicia'],
    relatedThematicLayers: ['criminalidad', 'cobertura-policial', 'eficacia-judicial', 'ocupacion-penitenciaria'],
  },
] as const;

export const NATION_DATA_GUIDE = {
  nominalGdp: 'Valor de lo producido en el país a los precios del periodo, expresado a ritmo anual.',
  realGdp: 'Valor de lo producido, medido a los precios del inicio para comparar cuánto se produce sin confundirlo con una subida de precios.',
  unemployment: 'Proporción de la población activa que no tiene empleo. Se obtiene restando las personas ocupadas del total de activos y dividiendo el resultado entre ese mismo total.',
  activePopulation: 'Personas que trabajan y personas sin empleo que están disponibles en el mercado laboral.',
} as const;

export function comparableEconomyMonths(history: TerritorialEconomy['history']) {
  const latest = history.monthly.at(-1);
  const previous = history.monthly.at(-2);
  if (latest && previous && latest.date === addMonths(previous.date, 1)) return { latest, previous };
}

/**
 * Future domain registry kept separate from active tabs so new portfolios can register
 * without rendering empty tabs or fabricated data before their simulation engines exist.
 */
export const PLANNED_NATION_SUBJECTS: readonly PlannedNationSubjectDefinition[] = [
  { id: 'salud', label: 'Salud', status: 'pendiente', note: 'Se incorporará al desarrollar el sistema sanitario.' },
  { id: 'educacion', label: 'Educación', status: 'pendiente', note: 'Se incorporará al desarrollar el sistema educativo.' },
  { id: 'vivienda', label: 'Vivienda', status: 'pendiente', note: 'Se incorporará al desarrollar el mercado y parque residencial.' },
  { id: 'movilidad', label: 'Movilidad', status: 'pendiente', note: 'Se incorporará con métricas integradas de transporte y conectividad.' },
  { id: 'energia', label: 'Energía', status: 'pendiente', note: 'Se incorporará cuando exista balance energético completo.' },
  { id: 'medio-ambiente', label: 'Medio ambiente', status: 'pendiente', note: 'Se incorporará al desarrollar indicadores ambientales y climáticos.' },
  { id: 'defensa', label: 'Defensa', status: 'pendiente', note: 'Se incorporará al desarrollar capacidades y despliegue militar.' },
] as const;

export const PLANNED_SOCIAL_INDICATORS: readonly PlannedSocialIndicatorDefinition[] = [
  { id: 'felicidad', label: 'Felicidad', decision: 'D-157', status: 'pendiente', note: 'Indicador social sintético previsto sin motor activo todavía.' },
  { id: 'libertad', label: 'Libertad', decision: 'D-157', status: 'pendiente', note: 'Indicador de derechos y garantías previsto sin motor activo todavía.' },
  { id: 'arraigo-nacional', label: 'Arraigo nacional', decision: 'D-200', status: 'pendiente', note: 'Cohesión e identidad territorial pendiente de motor propio.' },
  { id: 'popularidad-territorial', label: 'Popularidad territorial', decision: 'D-200', status: 'pendiente', note: 'Desglose territorial del apoyo al Ejecutivo pendiente de cálculo real.' },
  { id: 'estabilidad-territorial', label: 'Estabilidad territorial', decision: 'D-200', status: 'pendiente', note: 'Estabilidad territorial calculada a partir de sistemas de la simulación.' },
] as const;

export function availableNationSubjects(state: GameState): NationStateSubjectDefinition[] {
  return NATION_STATE_SUBJECTS.filter(subject => subject.available(state));
}

export interface ParsedNationFocus {
  subject: NationStateSubjectId;
  subView?: string;
  itemId?: string;
}

const SUBJECT_IDS = new Set<string>(NATION_STATE_SUBJECTS.map(subject => subject.id));

export function parseNationStateFocus(focusId?: string): ParsedNationFocus {
  if (!focusId) return { subject: 'general' };
  const [rawSubject, subView, ...rest] = focusId.split(':');
  const itemId = rest.length ? rest.join(':') : undefined;
  if (SUBJECT_IDS.has(rawSubject)) {
    return { subject: rawSubject as NationStateSubjectId, subView, itemId };
  }
  const legacy = legacyIndicatorTarget(rawSubject, subView ?? itemId);
  if (legacy.menu === 'indicadores') {
    return parseNationStateFocus(legacy.focusId);
  }
  return { subject: 'general' };
}

export function legacyIndicatorTarget(
  legacyId: string,
  focusId?: string,
):
  | { menu: 'indicadores'; id: 'estado-nacion'; focusId?: string }
  | { menu: 'territorio'; id: 'obras-publicas'; focusId?: string }
  | { menu: 'sociedad'; id: 'opinion-publica'; focusId?: string } {
  switch (legacyId) {
    case 'obras-publicas':
      return { menu: 'territorio', id: 'obras-publicas', focusId };
    case 'economia':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'economia' };
    case 'comercio':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'economia:comercio' };
    case 'turismo':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'economia:turismo' };
    case 'inversion':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'economia:inversion' };
    case 'desarrollo':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'economia:desarrollo' };
    case 'finanzas':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'finanzas' };
    case 'empleo':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'empleo' };
    case 'demografia':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'poblacion' };
    case 'inmigracion':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'poblacion:inmigracion' };
    case 'opinion-publica':
      return { menu: 'sociedad', id: 'opinion-publica', focusId };
    case 'corrupcion':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'sociedad:corrupcion' };
    case 'seguridad-ciudadana':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'seguridad' };
    case 'justicia':
      return { menu: 'indicadores', id: 'estado-nacion', focusId: 'seguridad:justicia' };
    default:
      return { menu: 'indicadores', id: 'estado-nacion', focusId: SUBJECT_IDS.has(legacyId) ? legacyId : 'general' };
  }
}

// ---------------------------------------------------------------------------
// Spanish readable formatting helpers (hero abbreviations + exact values)
// ---------------------------------------------------------------------------

const intFmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0, useGrouping: 'always' as unknown as boolean });
const oneDecFmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, useGrouping: 'always' as unknown as boolean });
const twoDecFmt = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: 'always' as unknown as boolean });

export function signPrefix(value: number, signed: boolean): string {
  if (value < 0) return '−';
  if (signed && value > 0) return '+';
  return '';
}

/**
 * Formats an amount stored in billions of USD (mil millones USD) into a readable Spanish
 * hero string:
 * - >= 1.000 billions (10^12 USD) -> "1,75 billones" (Spanish long scale)
 * - < 1.000 billions -> millions with thousands separator, e.g. "759.500 M" or "−45.500 M"
 */
export function formatUsdAbbrev(
  billions: number,
  options?: { signed?: boolean; currency?: boolean },
): string {
  const signed = options?.signed ?? false;
  const currency = options?.currency ?? false;
  const abs = Math.abs(billions);
  const sign = abs < 1e-6 ? '' : signPrefix(billions, signed);
  const suffix = currency ? ' USD' : '';
  if (abs >= 1000) {
    const trillions = abs / 1000;
    return `${sign}${twoDecFmt.format(trillions)} billones${suffix}`;
  }
  const millions = abs * 1000;
  if (millions >= 10) {
    return `${sign}${intFmt.format(Math.round(millions))} M${suffix}`;
  }
  return `${sign}${oneDecFmt.format(millions)} M${suffix}`;
}

export function formatUsdExact(billions: number, signed = false): string {
  const millions = billions * 1000;
  const abs = Math.abs(millions);
  const sign = abs < 1e-4 ? '' : signPrefix(millions, signed);
  const formatted = abs >= 100 ? intFmt.format(Math.round(abs)) : oneDecFmt.format(abs);
  return `${sign}${formatted} millones USD`;
}

export function formatPeopleAbbrev(
  count: number,
  options?: { signed?: boolean; compactMillions?: boolean },
): string {
  const signed = options?.signed ?? false;
  const compactMillions = options?.compactMillions ?? false;
  const abs = Math.abs(count);
  const sign = abs < 0.5 ? '' : signPrefix(count, signed);
  if (abs >= 1_000_000) {
    const millions = abs / 1_000_000;
    const formatted = millions >= 100 ? intFmt.format(Math.round(millions)) : oneDecFmt.format(millions);
    return `${sign}${formatted} ${compactMillions ? 'M' : 'millones'}`;
  }
  return `${sign}${intFmt.format(Math.round(abs))}`;
}

export function formatPeopleExact(count: number, unit = 'personas', signed = false): string {
  const rounded = Math.round(count);
  const sign = rounded === 0 ? '' : signPrefix(rounded, signed);
  return `${sign}${intFmt.format(Math.abs(rounded))} ${unit}`;
}

export function formatPct(value: number, digits = 1, signed = false): string {
  const abs = Math.abs(value);
  const sign = abs < 1e-6 ? '' : signPrefix(value, signed);
  const fmt = digits === 0 ? intFmt : digits === 2 ? twoDecFmt : oneDecFmt;
  return `${sign}${fmt.format(abs)} %`;
}

export function formatScore(value: number, digits = 0): string {
  const fmt = digits === 0 ? intFmt : oneDecFmt;
  return `${fmt.format(digits === 0 ? Math.round(value) : value)} / 100`;
}

export function formatInteger(value: number, signed = false): string {
  const rounded = Math.round(value);
  const sign = rounded === 0 ? '' : signPrefix(rounded, signed);
  return `${sign}${intFmt.format(Math.abs(rounded))}`;
}

// ---------------------------------------------------------------------------
// Palette & pure data projections shared across Visión general & subjects
// ---------------------------------------------------------------------------

export const SECTOR_PALETTE: Record<EconomicSector, { label: string; shortLabel: string; color: string; treemapColor: string }> = {
  servicios: { label: 'Comercio y servicios', shortLabel: 'Servicios', color: '#7497a8', treemapColor: '#42697d' },
  industria: { label: 'Industria', shortLabel: 'Industria', color: '#b6a486', treemapColor: '#887457' },
  construccion: { label: 'Construcción', shortLabel: 'Construcción', color: '#729b85', treemapColor: '#567f6c' },
  tecnologia: { label: 'Alta tecnología', shortLabel: 'Alta tecnología', color: '#a28bb0', treemapColor: '#7c698c' },
  energia: { label: 'Energía', shortLabel: 'Energía', color: '#c78e59', treemapColor: '#9f6e42' },
  agricultura: { label: 'Agricultura y pesca', shortLabel: 'Agricultura', color: '#5b8272', treemapColor: '#4b6c5f' },
};

const MINISTRY_COLORS = [
  '#b6a486', '#7497a8', '#729b85', '#a28bb0', '#c78e59',
  '#8c99a6', '#d49a88', '#688c99', '#998b6d', '#6e8c78',
  '#8a7c9b', '#a87d56', '#5e7685', '#7e9176', '#9b7b72',
  '#6c7f91', '#897a63',
];

export interface SectorShareSlice {
  sector: EconomicSector;
  label: string;
  shortLabel: string;
  realValueAdded: number;
  employed: number;
  vabShare: number;
  employmentShare: number;
  color: string;
  treemapColor: string;
}

export function buildSectorSlices(figures: EconomyFigures): SectorShareSlice[] {
  const totalVab = ECONOMIC_SECTORS.reduce((sum, s) => sum + figures.sectors[s].realValueAdded, 0);
  const totalEmp = ECONOMIC_SECTORS.reduce((sum, s) => sum + figures.sectors[s].employed, 0);
  return ECONOMIC_SECTORS.map(sector => {
    const data = figures.sectors[sector];
    const meta = SECTOR_PALETTE[sector];
    return {
      sector,
      label: meta.label,
      shortLabel: meta.shortLabel,
      realValueAdded: data.realValueAdded,
      employed: data.employed,
      vabShare: totalVab > 0 ? (data.realValueAdded / totalVab) * 100 : 0,
      employmentShare: totalEmp > 0 ? (data.employed / totalEmp) * 100 : 0,
      color: meta.color,
      treemapColor: meta.treemapColor,
    };
  }).sort((a, b) => b.realValueAdded - a.realValueAdded);
}

/**
 * Computes real fiscal coverage per 100 USD of spending:
 * "Por cada 100 USD de gasto público, el Estado ingresa aproximadamente X USD."
 */
export function fiscalCoveragePer100(income: number, expense: number): number | undefined {
  if (!Number.isFinite(income) || !Number.isFinite(expense) || expense <= 0) return undefined;
  return Math.round((income / expense) * 100);
}

export interface MinistrySpendingSlice {
  id: MinistryId;
  name: string;
  amount: number;
  share: number;
  color: string;
}

export function buildMinistrySpendingSlices(amounts: Amounts): MinistrySpendingSlice[] {
  const entries = MINISTRIES
    .map(m => ({ id: m.id, name: m.name, amount: amounts[m.id] ?? 0 }))
    .filter(item => item.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const totalAmount = entries.reduce((sum, item) => sum + item.amount, 0);
  return entries.map((item, index) => ({
    ...item,
    share: totalAmount > 0 ? (item.amount / totalAmount) * 100 : 0,
    color: MINISTRY_COLORS[index % MINISTRY_COLORS.length],
  }));
}

export interface LaborCompositionData {
  workingAge: number;
  active: number;
  employed: number;
  unemployed: number;
  inactive: number;
  vacancies: number;
  unemploymentRate: number;
  employmentOverActive: number;
  activityRate: number;
  employedOverWorkingAge: number;
  unemployedOverWorkingAge: number;
  inactiveOverWorkingAge: number;
}

export function buildLaborComposition(figures: EconomyFigures): LaborCompositionData {
  const active = sumCounts(figures.active);
  const employed = sumCounts(figures.employed);
  const vacancies = sumCounts(figures.vacancies);
  const unemployed = Math.max(0, active - employed);
  const workingAge = Math.max(figures.workingAge, active);
  const inactive = Math.max(0, workingAge - active);
  return {
    workingAge,
    active,
    employed,
    unemployed,
    inactive,
    vacancies,
    unemploymentRate: active > 0 ? (unemployed / active) * 100 : 0,
    employmentOverActive: active > 0 ? (employed / active) * 100 : 0,
    activityRate: workingAge > 0 ? (active / workingAge) * 100 : 0,
    employedOverWorkingAge: workingAge > 0 ? (employed / workingAge) * 100 : 0,
    unemployedOverWorkingAge: workingAge > 0 ? (unemployed / workingAge) * 100 : 0,
    inactiveOverWorkingAge: workingAge > 0 ? (inactive / workingAge) * 100 : 0,
  };
}

export interface QualificationRow {
  grade: (typeof GRADES)[number];
  label: string;
  active: number;
  employed: number;
  unemployed: number;
  vacancies: number;
  shortage: number;
}

export function buildQualificationComparison(
  economy: TerritorialEconomy,
  snapshot: EconomySnapshot = latestEconomy(economy),
): { rows: QualificationRow[]; scaleMax: number; totalShortage: number } {
  const needs = hiringNeedsBySector(economy.regions, snapshot);
  const rows: QualificationRow[] = GRADES.map(grade => {
    const active = snapshot.national.active[grade];
    const employed = snapshot.national.employed[grade];
    return {
      grade,
      label: QUALIFICATIONS[grade],
      active,
      employed,
      unemployed: Math.max(0, active - employed),
      vacancies: snapshot.national.vacancies[grade],
      shortage: needs.shortage[grade],
    };
  });
  const scaleMax = Math.max(
    1,
    ...rows.flatMap(r => [r.unemployed, r.vacancies, r.shortage]),
  );
  const totalShortage = sumCounts(needs.shortage);
  return { rows, scaleMax, totalShortage };
}

export interface AgeGroupSlice {
  id: 'children' | 'adults' | 'seniors';
  label: string;
  count: number;
  share: number;
  color: string;
}

export function buildAgeGroups(economy: TerritorialEconomy): { total: number; groups: AgeGroupSlice[] } {
  let children = 0;
  let adults = 0;
  let seniors = 0;
  for (const region of Object.values(economy.regions)) {
    children += region.population.children;
    adults += region.population.adults;
    seniors += region.population.seniors;
  }
  const total = children + adults + seniors;
  const pct = (value: number) => (total > 0 ? (value / total) * 100 : 0);
  return {
    total,
    groups: [
      { id: 'children', label: 'Menores de 16 años', count: children, share: pct(children), color: '#b6a486' },
      { id: 'adults', label: 'De 16 a 64 años', count: adults, share: pct(adults), color: '#7497a8' },
      { id: 'seniors', label: '65 años o más', count: seniors, share: pct(seniors), color: '#a28bb0' },
    ],
  };
}

export interface DemographicFlowSummary {
  births: number;
  deaths: number;
  immigration: number;
  emigration: number;
  naturalBalance: number;
  migrationBalance: number;
  netChange: number;
  hasClosing: boolean;
  date: string;
  months: number;
}

export function buildDemographicFlows(economy: TerritorialEconomy): DemographicFlowSummary {
  const closedMonths = economy.history.monthly;
  const latest = closedMonths.at(-1);
  if (!latest) {
    return {
      births: 0,
      deaths: 0,
      immigration: 0,
      emigration: 0,
      naturalBalance: 0,
      migrationBalance: 0,
      netChange: 0,
      hasClosing: false,
      date: economy.history.initial.date,
      months: 0,
    };
  }
  // If we have multiple monthly closings in the last 12 months, aggregate up to 12 months for richer view,
  // or use the latest closed month clearly labelled. Using the latest 12 closed months (or available months)
  // keeps numbers meaningful while matching the exact period shown in the subtitle.
  const windowSnapshots = closedMonths.slice(-12);
  let births = 0;
  let deaths = 0;
  let immigration = 0;
  let emigration = 0;
  for (const snap of windowSnapshots) {
    births += snap.national.flows.births;
    deaths += snap.national.flows.deaths;
    immigration += snap.national.flows.immigration;
    emigration += snap.national.flows.emigration;
  }
  const naturalBalance = births - deaths;
  const migrationBalance = immigration - emigration;
  return {
    births,
    deaths,
    immigration,
    emigration,
    naturalBalance,
    migrationBalance,
    netChange: naturalBalance + migrationBalance,
    hasClosing: true,
    date: latest.date,
    months: windowSnapshots.length,
  };
}
