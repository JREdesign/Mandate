import { isAvailablePerson } from './appointments';
import { axisLabel } from './civicData';
import { IDEOLOGY_BANDS, ideologyMean } from './ideology';
import { CIVIC_ISSUES, ISSUES, type CivicIssue } from './issues';
import { groupExplanation, issueOrganizationUnrest } from './opinions';
import type { Explanation } from './opinionModifiers';
import type { OrganizationCategory, SocialGroup } from './organizations';
import { clamp, round1, sum } from './policies';
import { normalizeSearchText } from './regions';
import type { GameState, OpinionModifier, PoliticalContact } from './types';

// ---------------------------------------------------------------------------
// Permanent semantic color model (meaning overrides mathematical sign)
// ---------------------------------------------------------------------------

/**
 * Semantic interpretation of a numeric variation or modifier:
 * - 'higher-is-better': positive is favorable (green), negative is unfavorable (red)
 * - 'lower-is-better': positive is unfavorable (red), negative is favorable (green)
 * - 'neutral': always neutral (structural baselines, descriptive values, or non-evaluative metrics)
 */
export type SemanticDirection = 'higher-is-better' | 'lower-is-better' | 'neutral';

export type SemanticTone = 'favorable' | 'unfavorable' | 'neutral';

/**
 * Structural modifier IDs that represent a starting scale reference (e.g. 50/100)
 * rather than a positive or negative driver. Identified by stable engine ID, never by UI copy.
 */
const REFERENCE_MODIFIER_IDS = new Set<string>(['partida', 'base']);

export function isReferenceModifier(modifier: Pick<OpinionModifier, 'id' | 'baseline'>): boolean {
  return modifier.baseline === true || REFERENCE_MODIFIER_IDS.has(modifier.id);
}

export function semanticModifierTone(
  value: number,
  direction: SemanticDirection = 'higher-is-better',
  isReference = false,
): SemanticTone {
  if (!Number.isFinite(value) || value === 0 || isReference || direction === 'neutral') {
    return 'neutral';
  }
  if (direction === 'lower-is-better') {
    return value > 0 ? 'unfavorable' : 'favorable';
  }
  return value > 0 ? 'favorable' : 'unfavorable';
}

export function semanticToneClassName(tone: SemanticTone): string {
  if (tone === 'favorable') return 'semantic-favorable';
  if (tone === 'unfavorable') return 'semantic-unfavorable';
  return 'semantic-neutral';
}

const oneDecimalEs = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const intOrOneDecimalEs = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

/**
 * Formats a modifier value preserving its true mathematical sign (+ / −)
 * and Spanish decimal comma, omitting the sign for structural references and zero.
 */
export function formatModifierValue(value: number, isReference = false): string {
  const rounded = round1(value);
  if (!Number.isFinite(rounded) || Object.is(rounded, -0) || rounded === 0) {
    return '0';
  }
  if (isReference) {
    return intOrOneDecimalEs.format(rounded);
  }
  const absFormatted = oneDecimalEs.format(Math.abs(rounded));
  return rounded > 0 ? `+${absFormatted}` : `−${absFormatted}`;
}

export function formatIndexScore(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0';
  const clamped = clamp(round1(value), 0, 100);
  return decimals === 0
    ? Math.round(clamped).toLocaleString('es-ES')
    : oneDecimalEs.format(clamped);
}

// ---------------------------------------------------------------------------
// Civic issue sorting, filtering, trends, and representative icon categories
// ---------------------------------------------------------------------------

export type IssueSortMode = 'concern' | 'satisfaction';
export type ConcernTrendState = 'rising' | 'falling' | 'stable';

export interface IssueSummaryRow {
  id: CivicIssue;
  name: string;
  concern: number;
  satisfaction: number;
  trend: number;
  trendState: ConcernTrendState;
  trendTone: SemanticTone;
  trendSymbol: '↑' | '↓' | '—';
  trendLabel: string;
  iconKey: IssueIconKey;
}

export function concernTrendInfo(trend: number): {
  state: ConcernTrendState;
  tone: SemanticTone;
  symbol: '↑' | '↓' | '—';
  label: string;
} {
  if (trend > 0.3) {
    return {
      state: 'rising',
      tone: 'unfavorable',
      symbol: '↑',
      label: `Preocupación al alza (${formatModifierValue(trend)})`,
    };
  }
  if (trend < -0.3) {
    return {
      state: 'falling',
      tone: 'favorable',
      symbol: '↓',
      label: `Preocupación a la baja (${formatModifierValue(trend)})`,
    };
  }
  return {
    state: 'stable',
    tone: 'neutral',
    symbol: '—',
    label: 'Preocupación estable',
  };
}

export type IssueIconKey =
  | 'housing'
  | 'work'
  | 'health'
  | 'economy'
  | 'tax'
  | 'pension'
  | 'security'
  | 'education'
  | 'energy'
  | 'environment'
  | 'transport'
  | 'justice'
  | 'rights'
  | 'media'
  | 'culture'
  | 'science'
  | 'defense'
  | 'diplomacy'
  | 'religion'
  | 'sport'
  | 'agriculture'
  | 'digital'
  | 'family'
  | 'industry'
  | 'social';

const ISSUE_ICON_MAP: Record<CivicIssue, IssueIconKey> = {
  vivienda: 'housing',
  arquitectura: 'housing',
  empleo: 'work',
  'sector-publico': 'work',
  'renta-universal': 'economy',
  sanidad: 'health',
  cancer: 'health',
  sida: 'health',
  tabaco: 'health',
  alcohol: 'health',
  cannabis: 'health',
  eutanasia: 'health',
  aborto: 'health',
  'poder-adquisitivo': 'economy',
  empresas: 'economy',
  turismo: 'economy',
  fiscalidad: 'tax',
  pensiones: 'pension',
  'personas-ancianas': 'pension',
  seguridad: 'security',
  antiterrorismo: 'security',
  'armas-de-fuego': 'security',
  'restriccion-armas': 'security',
  educacion: 'education',
  jovenes: 'education',
  energia: 'energy',
  'independencia-energetica': 'energy',
  medioambiente: 'environment',
  animales: 'environment',
  meteorologia: 'environment',
  transporte: 'transport',
  'transporte-aereo': 'transport',
  'transporte-ferroviario': 'transport',
  'transporte-terrestre': 'transport',
  aeronautica: 'transport',
  automovilismo: 'transport',
  justicia: 'justice',
  'pena-de-muerte': 'justice',
  libertades: 'rights',
  'derechos-mujer': 'rights',
  'derechos-lgtb': 'rights',
  'adopcion-homoparental': 'rights',
  integracion: 'rights',
  'inmigracion-controlada': 'rights',
  privacidad: 'rights',
  humanitario: 'rights',
  medios: 'media',
  cultura: 'culture',
  cine: 'culture',
  danza: 'culture',
  literatura: 'culture',
  'musica-clasica': 'culture',
  'musica-variada': 'culture',
  pintura: 'culture',
  rock: 'culture',
  teatro: 'culture',
  videojuegos: 'culture',
  investigacion: 'science',
  'fisica-quimica': 'science',
  genetica: 'science',
  'investigacion-espacial': 'science',
  defensa: 'defense',
  'servicio-nacional': 'defense',
  'retirada-tropas': 'defense',
  exteriores: 'diplomacy',
  'union-europea': 'diplomacy',
  religion: 'religion',
  laicismo: 'religion',
  'lucha-sectas': 'religion',
  'valores-conservadores': 'religion',
  deporte: 'sport',
  futbol: 'sport',
  tenis: 'sport',
  agricultura: 'agriculture',
  pesca: 'agriculture',
  digital: 'digital',
  'ia-etica': 'digital',
  'robotizacion-etica': 'digital',
  familia: 'family',
  infancia: 'family',
  industria: 'industry',
  social: 'social',
  discapacidad: 'social',
};

export function issueIconKey(issue: CivicIssue): IssueIconKey {
  return ISSUE_ICON_MAP[issue] ?? 'social';
}

export function buildIssueSummaryRow(state: Pick<GameState, 'civic'>, issue: CivicIssue): IssueSummaryRow {
  const concern = clamp(round1(state.civic.attention[issue] ?? 0), 0, 100);
  const satisfaction = clamp(round1(state.civic.satisfaction[issue] ?? 50), 0, 100);
  const trend = round1(state.civic.attentionTrend[issue] ?? 0);
  const trendInfo = concernTrendInfo(trend);
  return {
    id: issue,
    name: ISSUES[issue],
    concern,
    satisfaction,
    trend,
    trendState: trendInfo.state,
    trendTone: trendInfo.tone,
    trendSymbol: trendInfo.symbol,
    trendLabel: trendInfo.label,
    iconKey: issueIconKey(issue),
  };
}

export function sortAndFilterIssues(
  state: Pick<GameState, 'civic'>,
  query = '',
  sortBy: IssueSortMode = 'concern',
): IssueSummaryRow[] {
  const term = normalizeSearchText(query);
  const rows = CIVIC_ISSUES
    .filter(issue => !term || normalizeSearchText(ISSUES[issue]).includes(term))
    .map(issue => buildIssueSummaryRow(state, issue));

  return rows.sort((a, b) => {
    if (sortBy === 'satisfaction') {
      return (a.satisfaction - b.satisfaction) || (b.concern - a.concern) || a.name.localeCompare(b.name, 'es');
    }
    return (b.concern - a.concern) || (a.satisfaction - b.satisfaction) || a.name.localeCompare(b.name, 'es');
  });
}

/**
 * Shared top-concerns selector used by Estado de la nación (Visión general & Sociedad)
 * and the default initial selection of the standalone Opinión pública window.
 */
export function topConcernIssues(state: Pick<GameState, 'civic'>, limit: number): IssueSummaryRow[] {
  return sortAndFilterIssues(state, '', 'concern').slice(0, Math.max(0, limit));
}

// ---------------------------------------------------------------------------
// Related organizations for a civic issue (real data, zero fabricated fields)
// ---------------------------------------------------------------------------

/**
 * Presentation-only threshold for listing related organizations in the UI.
 * The simulation engine (`issueOrganizationUnrest`) always evaluates all organizations with voice.
 */
export const RELATED_ORGANIZATION_MIN_INTEREST = 0.2;

export interface RelatedOrganizationSummary {
  group: SocialGroup;
  interestWeight: number;
  interestLabel: string;
  reach: number;
  mobilization: 'calma' | 'protesta' | 'huelga';
  mobilizationLabel: string;
  opinion: Explanation;
  /** Exact unrounded contribution from the engine's `issueOrganizationUnrest`. */
  rawUnrestContribution: number;
  /** Rounded 1-decimal attributable contribution to the issue's aggregate 'malestar' modifier. */
  unrestContribution: number;
  representative?: PoliticalContact;
  directorySectionId: 'sindicatos' | 'asociaciones' | 'religiones' | 'sectas' | 'personalidades';
}

export interface RelatedOrganizationsBreakdown {
  items: RelatedOrganizationSummary[];
  /** Exact value of the engine's aggregate 'malestar' modifier (`round1(rawTotalUnrestContribution)`). */
  totalUnrestContribution: number;
  /** Exact unrounded aggregate unrest from `issueOrganizationUnrest`. */
  rawTotalUnrestContribution: number;
  /** Sum of rounded 1-decimal individual unrest contributions shown in `items`. */
  displayedUnrestSum: number;
  /** Exact unrounded unrest sum of organizations shown in `items`. */
  displayedRawUnrestContribution: number;
  /** Rounded subtotal of unrest from organizations excluded by the presentation filter (`<= 0.2`). */
  otherUnrestContribution: number;
  /** Exact unrounded unrest sum of organizations excluded by the presentation filter (`<= 0.2`). */
  otherRawUnrestContribution: number;
  /** Count of non-displayed organizations (`<= 0.2` interest) contributing positive unrest. */
  otherOrganizationsCount: number;
  /** Rounding bridge guaranteeing `round1(displayedUnrestSum + otherUnrestContribution + roundingAdjustment) === totalUnrestContribution`. */
  roundingAdjustment: number;
}

export const MOBILIZATION_LABELS: Record<'calma' | 'protesta' | 'huelga', string> = {
  calma: 'En calma',
  protesta: 'En protesta',
  huelga: 'En huelga',
};

const CATEGORY_SECTION_MAP: Record<OrganizationCategory, RelatedOrganizationSummary['directorySectionId']> = {
  sindicato: 'sindicatos',
  asociacion: 'asociaciones',
  religion: 'religiones',
  secta: 'sectas',
  patronal: 'personalidades',
  medio: 'personalidades',
};

/**
 * Descriptive label aligned with existing interest bands in the codebase:
 * - >= 0.8: core/primary agenda issues in `organizations.ts`
 * - >= 0.5: priority issue pool in `characters.ts` (`personalPriority`)
 * - > 0.2: secondary displayed organizations (`RELATED_ORGANIZATION_MIN_INTEREST`)
 * - <= 0.2: low interest (excluded from the UI list, still counted by the engine)
 */
export function interestDegreeLabel(weight: number): string {
  if (weight >= 0.8) return 'Prioritario';
  if (weight >= 0.5) return 'Alto';
  if (weight > RELATED_ORGANIZATION_MIN_INTEREST) return 'Moderado';
  return 'Bajo';
}

/**
 * Builds the related organizations panel from the engine's shared `issueOrganizationUnrest`.
 * Separates the `> 0.2` presentation filter from the real aggregate calculation and reconciles
 * non-displayed organizations and 1-decimal rounding with the aggregate 'malestar' modifier.
 */
export function relatedOrganizationsForIssue(
  state: GameState,
  issue: CivicIssue,
): RelatedOrganizationsBreakdown {
  const breakdown = issueOrganizationUnrest(state, issue);
  const visibleEntries = breakdown.contributions.filter(
    entry => entry.interestWeight > RELATED_ORGANIZATION_MIN_INTEREST,
  );
  const hiddenWithUnrest = breakdown.contributions.filter(
    entry => entry.interestWeight <= RELATED_ORGANIZATION_MIN_INTEREST && entry.rawContribution > 0,
  );

  const items: RelatedOrganizationSummary[] = visibleEntries.map(entry => {
    const representative = state.civic.contacts.find(
      contact => contact.kind === 'social' && contact.affiliationId === entry.group.id && isAvailablePerson(contact),
    );

    return {
      group: entry.group,
      interestWeight: entry.interestWeight,
      interestLabel: interestDegreeLabel(entry.interestWeight),
      reach: entry.group.reach,
      mobilization: entry.mobilization,
      mobilizationLabel: MOBILIZATION_LABELS[entry.mobilization],
      opinion: groupExplanation(state, entry.group.id),
      rawUnrestContribution: entry.rawContribution,
      unrestContribution: entry.contribution,
      representative,
      directorySectionId: CATEGORY_SECTION_MAP[entry.group.category],
    };
  });

  items.sort((a, b) =>
    (b.unrestContribution - a.unrestContribution)
    || (b.rawUnrestContribution - a.rawUnrestContribution)
    || (b.reach - a.reach)
    || (b.interestWeight - a.interestWeight)
    || a.group.name.localeCompare(b.group.name, 'es'),
  );

  const displayedRawUnrestContribution = sum(items.map(item => item.rawUnrestContribution));
  const displayedUnrestSum = round1(sum(items.map(item => item.unrestContribution)));
  const otherRawUnrestContribution = sum(hiddenWithUnrest.map(entry => entry.rawContribution));
  const otherUnrestContribution = round1(otherRawUnrestContribution);
  const totalUnrestContribution = breakdown.total;
  const roundingAdjustment = round1(totalUnrestContribution - displayedUnrestSum - otherUnrestContribution);

  return {
    items,
    totalUnrestContribution,
    rawTotalUnrestContribution: breakdown.rawTotal,
    displayedUnrestSum,
    displayedRawUnrestContribution,
    otherUnrestContribution,
    otherRawUnrestContribution,
    otherOrganizationsCount: hiddenWithUnrest.length,
    roundingAdjustment,
  };
}

// ---------------------------------------------------------------------------
// Electorate ideology distribution (two real axes, categorical political palette)
// ---------------------------------------------------------------------------

export interface IdeologyBandSegment {
  id: string;
  label: string;
  bandValue: number;
  share: number;
  color: string;
}

export interface IdeologyAxisSummary {
  id: 'economic' | 'social';
  title: string;
  leftPole: string;
  rightPole: string;
  mean: number;
  positionLabel: string;
  segments: IdeologyBandSegment[];
}

// Categorical political palette — deliberately distinct from red/green semantic concern/satisfaction colors
const ECONOMIC_BAND_META = [
  { id: 'izq', label: 'Izquierda', color: '#8f6b96' },
  { id: 'cizq', label: 'Centroizquierda', color: '#7a7fa8' },
  { id: 'centro', label: 'Centro', color: '#6b7e8d' },
  { id: 'cder', label: 'Centroderecha', color: '#5e88a3' },
  { id: 'der', label: 'Derecha', color: '#4d7798' },
] as const;

const SOCIAL_BAND_META = [
  { id: 'prog', label: 'Progresista', color: '#5b8a9b' },
  { id: 'cprog', label: 'Moderadamente progresista', color: '#6f8ea1' },
  { id: 's-centro', label: 'Centro', color: '#77858f' },
  { id: 'ccons', label: 'Moderadamente conservador', color: '#9c8b73' },
  { id: 'cons', label: 'Conservador', color: '#aa8b60' },
] as const;

/**
 * Reuses the existing `axisLabel` classification (`-50 / -15 / +15 / +50`) from `civicData.ts`
 * so the electorate's economic summary matches parties, laws, and personalities.
 */
export function describeEconomicMean(mean: number): string {
  return axisLabel(mean);
}

/**
 * Mirrors `axisLabel`'s exact symmetric boundaries (`-50 / -15 / +15 / +50`) on the social axis
 * using the same five descriptive categories shown in the band legend.
 */
export function describeSocialMean(mean: number): string {
  if (mean <= -50) return 'Progresista';
  if (mean < -15) return 'Moderadamente progresista';
  if (mean >= 50) return 'Conservador';
  return mean > 15 ? 'Moderadamente conservador' : 'Centro';
}

export function buildIdeologyAxes(state: Pick<GameState, 'civic'>): [IdeologyAxisSummary, IdeologyAxisSummary] {
  const ecoDist = state.civic.ideology.economic;
  const socDist = state.civic.ideology.social;
  const ecoMean = round1(ideologyMean(ecoDist));
  const socMean = round1(ideologyMean(socDist));

  return [
    {
      id: 'economic',
      title: 'Eje económico',
      leftPole: 'Izquierda',
      rightPole: 'Derecha',
      mean: ecoMean,
      positionLabel: describeEconomicMean(ecoMean),
      segments: IDEOLOGY_BANDS.map((bandValue, index) => ({
        id: ECONOMIC_BAND_META[index].id,
        label: ECONOMIC_BAND_META[index].label,
        bandValue,
        share: round1(ecoDist[index] ?? 0),
        color: ECONOMIC_BAND_META[index].color,
      })),
    },
    {
      id: 'social',
      title: 'Eje social y cultural',
      leftPole: 'Progresista',
      rightPole: 'Conservador',
      mean: socMean,
      positionLabel: describeSocialMean(socMean),
      segments: IDEOLOGY_BANDS.map((bandValue, index) => ({
        id: SOCIAL_BAND_META[index].id,
        label: SOCIAL_BAND_META[index].label,
        bandValue,
        share: round1(socDist[index] ?? 0),
        color: SOCIAL_BAND_META[index].color,
      })),
    },
  ];
}
