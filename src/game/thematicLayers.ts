import { formatDataPeriod, INTERIOR_CONCEPTS, JUSTICE_EFFICACY_EXPLANATION } from './concepts';
import { ALLIANCE_COLOR, HOME_COUNTRY_COLOR, RELATION_BANDS, relationPresentation } from './diplomacy/relations';
import { interiorCut } from './interior/model';
import { interiorRegions, recordedRate } from './interior/security';
import { justiceCut, prisonOccupancy } from './justice/model';
import type { MinistryId } from './ministries';
import { regionControllersFor, type LoadedWorldAtlas } from './regions';
import type { MapLayerCategoryId } from './resources/mapLayers';
import type { TerritorialService } from './territory/orders';
import type { GameState } from './types';

type ThemeBand = { until: number; color: string; legend?: string };
export type ThematicScope = 'regional' | 'world';

export interface ThematicDefinition {
  id: string;
  title: string;
  categoryId: MapLayerCategoryId;
  ministryId?: MinistryId;
  source: string;
  scope: ThematicScope;
  territorialService?: TerritorialService;
  live?: boolean;
  unit: string;
  explanation: string;
  openingExplanation?: string;
  bands: readonly ThemeBand[];
  specialBands?: readonly { color: string; label: string }[];
  available?(state: GameState): boolean;
  date(state: GameState): string | undefined;
  nationalValue(state: GameState): number | undefined;
  opening(state: GameState): boolean;
  /** Real regional value when the simulation computes territorial breakdown; never fabricated from national values. */
  value(state: GameState, regionId: string): number | undefined;
  /** National value per country when the indicator covers countries across the world map. */
  nationValue?(state: GameState, nationId: string): number | undefined;
  nationColor?(state: GameState, nationId: string): string | undefined;
}

export interface PlannedThematicDefinition {
  id: string;
  title: string;
  categoryId: MapLayerCategoryId;
  ministryId?: MinistryId;
  source: 'pendiente';
  status: 'pendiente';
  note: string;
}

export const PLANNED_THEMATIC_LAYERS = [
  { id: 'felicidad', title: 'Felicidad', categoryId: 'sociedad', source: 'pendiente', status: 'pendiente',
    note: 'Indicador social sintético previsto en D-157; pendiente de su motor de simulación.' },
  { id: 'libertad', title: 'Libertad', categoryId: 'sociedad', source: 'pendiente', status: 'pendiente',
    note: 'Indicador de derechos y garantías previsto en D-157; pendiente de su motor de simulación.' },
  { id: 'arraigo-nacional', title: 'Arraigo nacional', categoryId: 'sociedad', source: 'pendiente', status: 'pendiente',
    note: 'Indicador territorial de cohesión e identidad nacional; pendiente de fuente de datos real.' },
  { id: 'popularidad', title: 'Popularidad', categoryId: 'sociedad', source: 'pendiente', status: 'pendiente',
    note: 'Representación territorial de apoyo al Ejecutivo; pendiente de desglose territorial real.' },
] as const satisfies readonly PlannedThematicDefinition[];

export const thematicLayerGroups = [{ id: 'sociedad', title: 'Sociedad', layers: [
  {
    id: 'estabilidad',
    title: 'Estabilidad',
    categoryId: 'sociedad',
    source: 'nations.stability',
    scope: 'world',
    live: true,
    unit: 'puntos sobre 100',
    explanation: 'Cada color corresponde a la estabilidad del país, medida de 0 a 100. Las regiones se muestran con el valor nacional.',
    bands: [
      { until: 50, color: '#a45156' }, { until: 65, color: '#c7804f' },
      { until: 80, color: '#a69d58' }, { until: Infinity, color: '#3e817c' },
    ],
    available: (s: GameState) => Object.keys(s.nations).length > 0,
    date: (s: GameState) => s.currentDate,
    opening: () => false,
    nationalValue: (s: GameState) => s.nations[s.playerNationId]?.stability,
    // Prepared for real regional stability in future phases; never attributes national stability to regions.
    value: () => undefined,
    nationValue: (s: GameState, nationId: string) => s.nations[nationId]?.stability,
  },
] }, { id: 'interior', title: 'Interior', ministryId: 'interior', layers: [
  {
    id: 'criminalidad', title: INTERIOR_CONCEPTS.recordedCrimeRate.label, categoryId: 'interior', ministryId: 'interior',
    source: 'interior.security', scope: 'regional', territorialService: 'interior/publica',
    unit: 'delitos por 100.000 hab. al año',
    explanation: `${INTERIOR_CONCEPTS.recordedCrimeRate.definition} ${INTERIOR_CONCEPTS.recordedCrimeRate.distinction}`,
    bands: [
      { until: 3500, color: '#3e817c' }, { until: 5000, color: '#a69d58' },
      { until: 6500, color: '#c7804f' }, { until: Infinity, color: '#a45156' },
    ],
    available: (s: GameState) => Boolean(s.interior),
    date: (s: GameState) => interiorCut(s)?.date,
    opening: (s: GameState) => s.interior?.monthly.length === 0,
    nationalValue: (s: GameState) => {
      const cut = interiorCut(s);
      return cut ? recordedRate(cut.security, cut.months) : undefined;
    },
    value: (s: GameState, id: string) => {
      const local = interiorRegions(s)[id];
      return local ? recordedRate(local) : undefined;
    },
  },
  {
    id: 'cobertura-policial', title: INTERIOR_CONCEPTS.policeCoverage.label, categoryId: 'interior', ministryId: 'interior',
    source: 'interior.security', scope: 'regional', territorialService: 'interior/publica',
    unit: 'puntos sobre 100',
    explanation: `${INTERIOR_CONCEPTS.policeCoverage.definition} ${INTERIOR_CONCEPTS.policeCoverage.factors.join(' ')}`,
    bands: [
      { until: 45, color: '#a45156' }, { until: 65, color: '#c7804f' },
      { until: 80, color: '#a69d58' }, { until: Infinity, color: '#3e817c' },
    ],
    available: (s: GameState) => Boolean(s.interior),
    date: (s: GameState) => interiorCut(s)?.date,
    opening: (s: GameState) => s.interior?.monthly.length === 0,
    nationalValue: (s: GameState) => interiorCut(s)?.security.coverage,
    value: (s: GameState, id: string) => interiorRegions(s)[id]?.coverage,
  },
] }, { id: 'justicia', title: 'Justicia', ministryId: 'justicia', layers: [
  { id: 'eficacia-judicial', title: 'Eficacia judicial', categoryId: 'justicia', ministryId: 'justicia',
    source: 'justice', scope: 'regional', territorialService: 'justicia/tribunales',
    unit: 'puntos sobre 100',
    explanation: JUSTICE_EFFICACY_EXPLANATION.monthly,
    openingExplanation: JUSTICE_EFFICACY_EXPLANATION.opening,
    bands: [{ until: 50, color: '#a45156' }, { until: 65, color: '#c7804f' }, { until: 80, color: '#a69d58' }, { until: Infinity, color: '#3e817c' }],
    available: (s: GameState) => Boolean(s.justice),
    date: (s: GameState) => justiceCut(s)?.date, opening: (s: GameState) => s.justice?.monthly.length === 0,
    nationalValue: (s: GameState) => justiceCut(s)?.efficacy, value: (s: GameState, id: string) => s.justice?.regions[id]?.efficacy },
  { id: 'ocupacion-penitenciaria', title: 'Ocupación penitenciaria', categoryId: 'justicia', ministryId: 'justicia',
    source: 'justice', scope: 'regional', territorialService: 'justicia/prisiones',
    unit: '% de las plazas físicas',
    explanation: 'Porcentaje que representan las personas recluidas sobre todas las plazas físicas de la región, incluidas las que no pueden utilizarse. Por encima del 100 % hay más personas que plazas físicas.',
    bands: [{ until: 80, color: '#3e817c' }, { until: 100, color: '#a69d58' }, { until: 120, color: '#c7804f' }, { until: Infinity, color: '#a45156' }],
    available: (s: GameState) => Boolean(s.justice),
    date: (s: GameState) => justiceCut(s)?.date, opening: (s: GameState) => s.justice?.monthly.length === 0,
    nationalValue: (s: GameState) => { const cut = justiceCut(s); return cut && prisonOccupancy(cut); },
    value: (s: GameState, id: string) => { const local = s.justice?.regions[id]; return local && prisonOccupancy(local); } },
] }, { id: 'exteriores', title: 'Exteriores', ministryId: 'exteriores', layers: [
  { id: 'relaciones-diplomaticas', title: 'Relaciones diplomáticas', categoryId: 'exteriores', ministryId: 'exteriores',
    source: 'exchange.abroad', scope: 'world', live: true, unit: 'puntos sobre 100',
    explanation: 'La relación mide el trato entre gobiernos. El azul identifica a los países con una alianza vigente aunque su relación sea tensa.',
    bands: RELATION_BANDS.map(band => ({ ...band, legend: `${band.range} · ${band.label}` })),
    specialBands: [{ color: ALLIANCE_COLOR, label: 'Alianza vigente' }, { color: HOME_COUNTRY_COLOR, label: 'Tu país' }],
    available: (s: GameState) => Boolean(s.exchange), date: (s: GameState) => s.currentDate, opening: () => false,
    nationalValue: () => undefined, value: () => undefined,
    nationValue: (s: GameState, id: string) => relationPresentation(s, id)?.value,
    nationColor: (s: GameState, id: string) => id === s.playerNationId ? HOME_COUNTRY_COLOR : relationPresentation(s, id)?.color,
  },
] }] as const satisfies readonly { id: MapLayerCategoryId; title: string; ministryId?: MinistryId; layers: readonly ThematicDefinition[] }[];

export type ThematicLayerId = typeof thematicLayerGroups[number]['layers'][number]['id'];
export const NO_THEME_DATA = '#59616e';

export interface ThematicMapView {
  definition: ThematicDefinition;
  date?: string;
  opening?: boolean;
  live?: boolean;
  nationalValue?: number;
  regions: Record<string, { value?: number; color: string }>;
  nations?: Record<string, { value?: number; color: string }>;
}

export function thematicPeriodLabel(theme: ThematicMapView) {
  return theme.date ? formatDataPeriod(theme.date, theme.opening) : 'Sin fecha disponible';
}

export function thematicExplanation(theme: ThematicMapView) {
  return theme.opening && theme.definition.openingExplanation || theme.definition.explanation;
}

export function thematicDefinitionById(id?: string): ThematicDefinition | undefined {
  if (!id) return undefined;
  return thematicLayerGroups.flatMap<ThematicDefinition>(group => group.layers).find(layer => layer.id === id);
}

export function thematicView(state: GameState, atlas: LoadedWorldAtlas, id: ThematicLayerId): ThematicMapView | undefined {
  const definition = thematicDefinitionById(id);
  if (!definition || (definition.available && !definition.available(state))) return;
  const bandColor = (value?: number) =>
    value === undefined ? NO_THEME_DATA : definition.bands.find(band => value < band.until)?.color ?? NO_THEME_DATA;

  const regions: ThematicMapView['regions'] = {};
  for (const region of atlas.regions) {
    const controllers = regionControllersFor(region, atlas, state);
    if (controllers.size !== 1 || !controllers.has(state.playerNationId)) continue;
    // Theme data are attached to a statistical region, never copied to its provinces.
    const amount = definition.value(state, region.id);
    const value = amount !== undefined && Number.isFinite(amount) ? amount : undefined;
    if (definition.scope === 'world') {
      // Only attach regional readings when real territorial data exist; never copy national values onto regions.
      if (value !== undefined) regions[region.id] = { value, color: bandColor(value) };
      continue;
    }
    regions[region.id] = { value, color: bandColor(value) };
  }

  let nations: ThematicMapView['nations'];
  if (definition.nationValue) {
    nations = {};
    for (const nationId of Object.keys(state.nations)) {
      const amount = definition.nationValue(state, nationId);
      const value = amount !== undefined && Number.isFinite(amount) ? amount : undefined;
      nations[nationId] = { value, color: definition.nationColor?.(state, nationId) ?? bandColor(value) };
    }
  }

  return {
    definition,
    date: definition.date(state),
    opening: definition.opening(state),
    live: definition.live,
    nationalValue: definition.nationalValue(state),
    regions,
    nations,
  };
}
