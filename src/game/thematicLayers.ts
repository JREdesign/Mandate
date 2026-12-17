import { interiorCut } from './interior/model';
import { interiorRegions, recordedRate } from './interior/security';
import { regionControllersFor, type LoadedWorldAtlas } from './regions';
import type { GameState } from './types';

type ThemeBand = { until: number; color: string; label: string };
export interface ThematicDefinition {
  id: string;
  title: string;
  unit: string;
  explanation: string;
  bands: readonly ThemeBand[];
  date(state: GameState): string | undefined;
  value(state: GameState, regionId: string): number | undefined;
}

export const thematicLayers = [
  {
    id: 'criminalidad', title: 'Criminalidad registrada', unit: 'delitos por 100.000 hab. al año',
    explanation: 'Delitos registrados en el corte, anualizados. La denuncia y la detección influyen en la cifra.',
    bands: [
      { until: 3500, label: '< 3.500', color: '#3e817c' }, { until: 5000, label: '3.500–4.999', color: '#a69d58' },
      { until: 6500, label: '5.000–6.499', color: '#c7804f' }, { until: Infinity, label: '≥ 6.500', color: '#a45156' },
    ],
    date: (s: GameState) => interiorCut(s)?.date,
    value: (s: GameState, id: string) => {
      const local = interiorRegions(s)[id];
      return local ? recordedRate(local) : undefined;
    },
  },
  {
    id: 'cobertura-policial', title: 'Cobertura policial efectiva', unit: '/100',
    explanation: 'Capacidad efectiva de patrullaje y vigilancia en relación con la población, la dotación, el equipamiento y las instalaciones.',
    bands: [
      { until: 45, label: '< 45', color: '#a45156' }, { until: 65, label: '45–64', color: '#c7804f' },
      { until: 80, label: '65–79', color: '#a69d58' }, { until: Infinity, label: '≥ 80', color: '#3e817c' },
    ],
    date: (s: GameState) => interiorCut(s)?.date,
    value: (s: GameState, id: string) => interiorRegions(s)[id]?.coverage,
  },
] as const satisfies readonly ThematicDefinition[];
export type ThematicLayerId = typeof thematicLayers[number]['id'];
export const NO_THEME_DATA = '#59616e';

export interface ThematicMapView {
  definition: ThematicDefinition;
  date?: string;
  opening?: boolean;
  regions: Record<string, { value?: number; color: string }>;
}

export function thematicView(state: GameState, atlas: LoadedWorldAtlas, id: ThematicLayerId): ThematicMapView | undefined {
  const definition = thematicLayers.find(layer => layer.id === id);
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
  return { definition, date: definition.date(state), opening: state.interior?.monthly.length === 0, regions };
}
