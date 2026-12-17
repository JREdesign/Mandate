import { interiorCut } from './interior/model';
import { interiorRegions, recordedRate } from './interior/security';
import { justiceCut, prisonOccupancy } from './justice/model';
import { regionControllersFor, type LoadedWorldAtlas } from './regions';
import type { GameState } from './types';

type ThemeBand = { until: number; color: string };
export interface ThematicDefinition {
  id: string;
  title: string;
  unit: string;
  explanation: string;
  bands: readonly ThemeBand[];
  date(state: GameState): string | undefined;
  nationalValue(state: GameState): number | undefined;
  opening(state: GameState): boolean;
  value(state: GameState, regionId: string): number | undefined;
}

export const thematicLayerGroups = [{ id: 'seguridad', title: 'Seguridad ciudadana', layers: [
  {
    id: 'criminalidad', title: 'Criminalidad registrada', unit: 'delitos por 100.000 hab. al año',
    explanation: 'Delitos registrados en el corte, anualizados. La denuncia y la detección influyen en la cifra.',
    bands: [
      { until: 3500, color: '#3e817c' }, { until: 5000, color: '#a69d58' },
      { until: 6500, color: '#c7804f' }, { until: Infinity, color: '#a45156' },
    ],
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
    id: 'cobertura-policial', title: 'Cobertura policial efectiva', unit: 'puntos sobre 100',
    explanation: 'Capacidad efectiva de patrullaje y vigilancia en relación con la población, la dotación, el equipamiento y las instalaciones.',
    bands: [
      { until: 45, color: '#a45156' }, { until: 65, color: '#c7804f' },
      { until: 80, color: '#a69d58' }, { until: Infinity, color: '#3e817c' },
    ],
    date: (s: GameState) => interiorCut(s)?.date,
    opening: (s: GameState) => s.interior?.monthly.length === 0,
    nationalValue: (s: GameState) => interiorCut(s)?.security.coverage,
    value: (s: GameState, id: string) => interiorRegions(s)[id]?.coverage,
  },
] }, { id: 'justicia', title: 'Justicia', layers: [
  { id: 'eficacia-judicial', title: 'Eficacia judicial', unit: 'puntos sobre 100',
    explanation: 'Índice de resolución, acceso y garantías. El tiempo de espera reduce el resultado cuando se acumula carga.',
    bands: [{ until: 50, color: '#a45156' }, { until: 65, color: '#c7804f' }, { until: 80, color: '#a69d58' }, { until: Infinity, color: '#3e817c' }],
    date: (s: GameState) => justiceCut(s)?.date, opening: (s: GameState) => s.justice?.monthly.length === 0,
    nationalValue: (s: GameState) => justiceCut(s)?.efficacy, value: (s: GameState, id: string) => s.justice?.regions[id]?.efficacy },
  { id: 'ocupacion-penitenciaria', title: 'Ocupación penitenciaria', unit: '% de las plazas físicas',
    explanation: 'Población reclusa dividida por las plazas físicas del mismo territorio. Desde el 100 % el mapa señala saturación de plazas.',
    bands: [{ until: 80, color: '#3e817c' }, { until: 100, color: '#a69d58' }, { until: 120, color: '#c7804f' }, { until: Infinity, color: '#a45156' }],
    date: (s: GameState) => justiceCut(s)?.date, opening: (s: GameState) => s.justice?.monthly.length === 0,
    nationalValue: (s: GameState) => { const cut = justiceCut(s); return cut && prisonOccupancy(cut); },
    value: (s: GameState, id: string) => { const local = s.justice?.regions[id]; return local && prisonOccupancy(local); } },
] }] as const satisfies readonly { id: string; title: string; layers: readonly ThematicDefinition[] }[];
export type ThematicLayerId = typeof thematicLayerGroups[number]['layers'][number]['id'];
export const NO_THEME_DATA = '#59616e';

export interface ThematicMapView {
  definition: ThematicDefinition;
  date?: string;
  opening?: boolean;
  nationalValue?: number;
  regions: Record<string, { value?: number; color: string }>;
}

export function thematicView(state: GameState, atlas: LoadedWorldAtlas, id: ThematicLayerId): ThematicMapView | undefined {
  const definition = thematicLayerGroups.flatMap<ThematicDefinition>(group => group.layers).find(layer => layer.id === id);
  if (!definition) return;
  const regions: ThematicMapView['regions'] = {};
  for (const region of atlas.regions) {
    const controllers = regionControllersFor(region, atlas, state);
    if (controllers.size !== 1 || !controllers.has(state.playerNationId)) continue;
    // Theme data are attached to a statistical region, never copied to its provinces.
    const amount = definition.value(state, region.id);
    const value = amount !== undefined && Number.isFinite(amount) ? amount : undefined;
    const color = value === undefined ? NO_THEME_DATA : definition.bands.find(band => value < band.until)?.color ?? NO_THEME_DATA;
    regions[region.id] = { value, color };
  }
  return { definition, date: definition.date(state), opening: definition.opening(state),
    nationalValue: definition.nationalValue(state), regions };
}
