import { geoArea, geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection, MultiPolygon, Polygon } from 'topojson-specification';
import { CAPITAL_LOCATIONS } from './capitalLocations';
import { MAP_CITIES } from './geography';
import { SPAIN_PROVINCIAL_CAPITALS, municipalMarkerSize } from './spainCities';
import { SMALL_ISLAND_AREAS_KM2, SPAIN_REGION_PROFILES } from './regionProfiles';
import type { GameState, MapCity, MapRegionMeta, Nation } from './types';

export interface RawRegionProps {
  id: string;
  name: string;
  n: string;
  lon: number;
  lat: number;
  s: number;
  a: number;
}

export type WorldRegionsTopology = Topology<{
  regions: GeometryCollection<RawRegionProps>;
}>;

interface ProvinceShapeProps {
  id: string;
  p: string;
}

export type ProvinceCatalog = Array<[
  id: string, name: string, parentRegionId: string,
  lon: number, lat: number, span: number, areaKm2: number,
]>;

export type ProvinceTopology = Topology<{
  provinces: GeometryCollection<ProvinceShapeProps>;
}>;

export interface ProvinceLayer {
  topology: ProvinceTopology;
  shapesByRegionId: Record<string, Array<Polygon<ProvinceShapeProps> | MultiPolygon<ProvinceShapeProps>>>;
}

export interface LoadedWorldAtlas {
  topology: WorldRegionsTopology;
  spanishProvinceTopology?: ProvinceTopology;
  regions: MapRegionMeta[];
  regionsById: Record<string, MapRegionMeta>;
  regionsByOriginalNation: Record<string, MapRegionMeta[]>;
  provincesByRegionId: Record<string, MapRegionMeta[]>;
  territorialUnits: MapRegionMeta[];
  smallNationIds: ReadonlySet<string>;
  cities: MapCity[];
}

let cachedAtlasPromise: Promise<LoadedWorldAtlas> | null = null;
const provinceLayerCache = new Map<string, Promise<ProvinceLayer>>();
const EARTH_RADIUS_KM = 6371.0088;
const SMALL_COUNTRY_AREA_KM2 = 3000;
const areaFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });

export const REGION_DETAIL_ZOOM = 4.5;
export const PROVINCE_DETAIL_ZOOM = 12;
export const MAX_MAP_ZOOM = 640;

export function formatRegionArea(areaKm2: number): string {
  if (!Number.isFinite(areaKm2) || areaKm2 <= 0) return 'Sin superficie disponible';
  return `${areaFormat.format(areaKm2 * 1_000_000)} m²`;
}

export function normalizeSearchText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

async function loadAtlasData<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`No se pudo cargar ${path} (${response.status})`);
  return response.json();
}

function indexProvinceLayer(topology: ProvinceTopology): ProvinceLayer {
  const shapesByRegionId: ProvinceLayer['shapesByRegionId'] = {};
  for (const shape of topology.objects.provinces.geometries) {
    if ((shape.type === 'Polygon' || shape.type === 'MultiPolygon') && shape.properties) {
      (shapesByRegionId[shape.properties.p] ??= []).push(shape);
    }
  }
  return { topology, shapesByRegionId };
}

export function loadProvinceLayer(nationId: string): Promise<ProvinceLayer> {
  const cached = provinceLayerCache.get(nationId);
  if (cached) return cached;
  const pending = loadAtlasData<ProvinceTopology>(`/provinces/${nationId}.topo.json`)
    .then(indexProvinceLayer)
    .catch(error => {
      provinceLayerCache.delete(nationId);
      throw error;
    });
  provinceLayerCache.set(nationId, pending);
  return pending;
}

export function loadWorldRegionsAtlas(): Promise<LoadedWorldAtlas> {
  if (cachedAtlasPromise) return cachedAtlasPromise;

  cachedAtlasPromise = Promise.all([
    loadAtlasData<WorldRegionsTopology>('/world-regions-10m.topo.json'),
    loadAtlasData<ProvinceCatalog>('/world-provinces-10m.json'),
    loadProvinceLayer('724'),
  ])
    .then(([regions, provinces, cityProvinces]) => buildWorldRegionsAtlas(regions, provinces, cityProvinces.topology))
    .catch((err) => {
      cachedAtlasPromise = null;
      throw err;
    });

  return cachedAtlasPromise;
}

export function buildWorldRegionsAtlas(
  topology: WorldRegionsTopology,
  provinces: ProvinceCatalog = [],
  cityProvinceTopology?: ProvinceTopology,
): LoadedWorldAtlas {
  const regions: MapRegionMeta[] = [];
  const regionsById: Record<string, MapRegionMeta> = {};
  const regionsByOriginalNation: Record<string, MapRegionMeta[]> = {};
  const provincesByRegionId: Record<string, MapRegionMeta[]> = {};

  const regionFeatures = feature(topology, topology.objects.regions).features;
  for (const shape of regionFeatures) {
    const properties = shape.properties as Partial<RawRegionProps> | undefined;
    if (!properties?.id || !properties.n) continue;
    const mappedAreaKm2 = geoArea(shape) * EARTH_RADIUS_KM ** 2;
    const region: MapRegionMeta = {
      id: properties.id,
      name: properties.name || properties.id,
      nationId: properties.n,
      lon: Number(properties.lon) || 0,
      lat: Number(properties.lat) || 0,
      span: Number(properties.s) || 1,
      areaKm2: SPAIN_REGION_PROFILES[properties.id]?.areaKm2
        ?? (Number(properties.a) || mappedAreaKm2 || SMALL_ISLAND_AREAS_KM2[properties.id] || 0),
      mapPoint: mappedAreaKm2 === 0 || undefined,
    };
    regions.push(region);
    regionsById[region.id] = region;
    (regionsByOriginalNation[region.nationId] ??= []).push(region);
  }

  for (const list of Object.values(regionsByOriginalNation)) {
    list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  const smallNationIds = new Set(Object.entries(regionsByOriginalNation)
    .filter(([, list]) => list.reduce((sum, region) => sum + region.areaKm2, 0) <= SMALL_COUNTRY_AREA_KM2)
    .map(([nationId]) => nationId));

  for (const [id, name, parentRegionId, lon, lat, span, areaKm2] of provinces) {
    const parent = regionsById[parentRegionId];
    if (!parent || smallNationIds.has(parent.nationId)) continue;
    const province: MapRegionMeta = { id, name, parentRegionId, nationId: parent.nationId, lon, lat, span, areaKm2 };
    regionsById[province.id] = province;
    (provincesByRegionId[parentRegionId] ??= []).push(province);
  }
  for (const list of Object.values(provincesByRegionId)) {
    list.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }

  const cityProvinces = cityProvinceTopology && indexProvinceLayer(cityProvinceTopology);
  const cities: MapCity[] = MAP_CITIES.filter(city => regionsById[city.regionId]).map(city => {
    if (!cityProvinces) return city;
    const province = cityProvinces.shapesByRegionId[city.regionId]?.find(shape =>
      geoContains(feature(cityProvinces.topology, shape), [city.lon, city.lat]));
    const provinceId = province?.properties?.id;
    return provinceId && regionsById[provinceId]?.parentRegionId === city.regionId ? { ...city, provinceId } : city;
  });
  const spanishRegions = regionFeatures.filter(shape => shape.properties?.n === '724');
  for (const [code, id, name, referencePopulation, lon, lat] of SPAIN_PROVINCIAL_CAPITALS) {
    const province = regionsById[`ES-P-${code}`];
    const regionId = province?.parentRegionId ?? spanishRegions.find(shape => geoContains(shape, [lon, lat]))?.properties?.id;
    if (regionId) cities.push({
      id, name, lon, lat, regionId, provinceId: province?.id, provincialCapital: true, referencePopulation,
      capitalOfNationId: id === 'madrid' ? '724' : undefined, size: municipalMarkerSize(referencePopulation),
    });
  }
  for (const [nationId, name, regionId, lon, lat] of CAPITAL_LOCATIONS) {
    if (regionsById[regionId]?.nationId === nationId) {
      cities.push({ id: `capital-${nationId}`, name, regionId, lon, lat, capitalOfNationId: nationId });
    }
  }
  const territorialUnits = regions.flatMap(region => provincesByRegionId[region.id] ?? [region]);
  return {
    topology, spanishProvinceTopology: cityProvinceTopology, regions, regionsById, regionsByOriginalNation, provincesByRegionId, territorialUnits, smallNationIds, cities,
  };
}

/**
 * Returns the effective controller of a unit, independently of its original nation.
 * A unit override takes priority over an inherited parent override and the national controller.
 */
export function getRegionControllerId(
  region: Pick<MapRegionMeta, 'id' | 'nationId' | 'parentRegionId'>,
  regionControllers: Record<string, string> | undefined,
  nations: Record<string, Nation>
): string {
  const override = regionControllers?.[region.id];
  if (override && nations[override]) {
    return override;
  }
  const inherited = region.parentRegionId && regionControllers?.[region.parentRegionId];
  if (inherited && nations[inherited]) return inherited;
  const origNation = nations[region.nationId];
  return origNation?.controllerId ?? region.nationId;
}

export function regionControllersFor(region: MapRegionMeta, atlas: LoadedWorldAtlas,
  state: Pick<GameState, 'regionControllers' | 'nations'>) {
  const provinces = atlas.provincesByRegionId[region.id];
  const control = new Map<string, number>();
  for (const unit of provinces?.length ? provinces : [region]) {
    const id = getRegionControllerId(unit, state.regionControllers, state.nations);
    control.set(id, (control.get(id) ?? 0) + 1);
  }
  return control;
}

export function countryRegions(nationId: string, atlas: LoadedWorldAtlas,
  state: Pick<GameState, 'regionControllers' | 'nations'>) {
  const hasChanges = Object.keys(state.regionControllers).length > 0 ||
    Object.values(state.nations).some(nation => nation.controllerId !== nation.id);
  const candidates = hasChanges ? atlas.regions : atlas.regionsByOriginalNation[nationId] ?? [];
  return candidates.map(region => ({ region, controllers: regionControllersFor(region, atlas, state) }))
    .filter(({ region, controllers }) => region.nationId === nationId || controllers.has(nationId))
    .sort((a, b) => a.region.name.localeCompare(b.region.name, 'es'));
}

export function resolveMapTerritory(
  region: Pick<MapRegionMeta, 'id' | 'nationId' | 'parentRegionId'>,
  zoom: number,
  regionControllers: Record<string, string> | undefined,
  nations: Record<string, Nation>,
): { kind: 'region' | 'nation'; id: string } {
  if (zoom < REGION_DETAIL_ZOOM) {
    const controllerId = getRegionControllerId(region, regionControllers, nations);
    if (nations[controllerId]) return { kind: 'nation', id: controllerId };
  }
  return { kind: 'region', id: region.id };
}

export function setTerritorialController(
  state: GameState,
  atlas: LoadedWorldAtlas,
  unitId: string,
  controllerId: string,
): GameState {
  if (!Object.hasOwn(atlas.regionsById, unitId)) return state;
  const unit = atlas.regionsById[unitId];
  if (atlas.provincesByRegionId[unitId]?.length || !Object.hasOwn(state.nations, controllerId)) return state;
  if (getRegionControllerId(unit, state.regionControllers, state.nations) === controllerId) return state;
  return { ...state, regionControllers: { ...state.regionControllers, [unitId]: controllerId } };
}

export function getCityControllerId(
  city: MapCity,
  atlas: LoadedWorldAtlas,
  regionControllers: Record<string, string> | undefined,
  nations: Record<string, Nation>,
): string {
  const unit = atlas.regionsById[city.provinceId ?? city.regionId];
  return getRegionControllerId(unit, regionControllers, nations);
}

export function isCityVisibleOnMap(
  city: MapCity,
  atlas: LoadedWorldAtlas,
  state: Pick<GameState, 'nations' | 'playerNationId' | 'regionControllers'>,
): boolean {
  return !!city.capitalOfNationId || getCityControllerId(city, atlas, state.regionControllers, state.nations) === state.playerNationId;
}

export function countControlledRegions(
  allRegions: MapRegionMeta[],
  regionControllers: Record<string, string> | undefined,
  nations: Record<string, Nation>,
  controllerId: string
): number {
  let count = 0;
  for (const r of allRegions) {
    if (getRegionControllerId(r, regionControllers, nations) === controllerId) {
      count++;
    }
  }
  return count;
}

export function getRegionsControlledBy(
  allRegions: MapRegionMeta[],
  regionControllers: Record<string, string> | undefined,
  nations: Record<string, Nation>,
  controllerId: string
): MapRegionMeta[] {
  return allRegions
    .filter((r) => getRegionControllerId(r, regionControllers, nations) === controllerId)
    .sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

/**
 * Computes an ideal camera zoom level (1.2x..150x) to frame a region nicely,
 * allowing micro-territories like Ceuta, Melilla, and Gibraltar to be clearly inspected.
 */
export function computeIdealZoomForRegion(span: number): number {
  const safeSpan = Math.max(0.02, span || 1);
  if (safeSpan <= 0.05) return 145; // Gibraltar, Vatican, Monaco
  if (safeSpan <= 0.14) return 105; // Ceuta, Melilla, Andorra, San Marino
  if (safeSpan <= 0.35) return 55;
  if (safeSpan <= 0.9) return 26;
  if (safeSpan <= 2.2) return 14;
  if (safeSpan <= 4.5) return 8.5;  // Baleares, Cataluña, Canarias
  if (safeSpan <= 9) return 5.5;    // Andalucía, Castilla y León
  if (safeSpan <= 18) return 3.6;
  return 2.4;
}

/**
 * Resolves a concrete MapRegionMeta by exact regionId OR fuzzy normalized Spanish name / locationLabel.
 */
export function findRegionMatch(
  regionIdOrLabel: string | undefined,
  regionsById: Record<string, MapRegionMeta> | undefined,
  preferredNationId?: string
): MapRegionMeta | null {
  if (!regionIdOrLabel || !regionsById) return null;
  const trimmed = regionIdOrLabel.trim();
  if (!trimmed) return null;

  // 1. Direct ID match
  if (regionsById[trimmed]) return regionsById[trimmed];
  const upper = trimmed.toUpperCase();
  if (regionsById[upper]) return regionsById[upper];

  const normQuery = normalizeSearchText(trimmed);
  if (normQuery.length < 3) return null;

  const all = Object.values(regionsById);

  // 2. Exact normalized name match (prefer preferredNationId if ambiguous)
  let exactMatch: MapRegionMeta | null = null;
  for (const r of all) {
    if (normalizeSearchText(r.name) === normQuery) {
      if (preferredNationId && r.nationId === preferredNationId) return r;
      if (!exactMatch) exactMatch = r;
    }
  }
  if (exactMatch) return exactMatch;

  // 3. Longest region name contained inside locationLabel (e.g. "Puerto de Melilla, España" -> Melilla)
  let bestContained: MapRegionMeta | null = null;
  let bestLen = 0;
  for (const r of all) {
    const rn = normalizeSearchText(r.name);
    if (rn.length < 4) continue;
    if (normQuery.includes(rn)) {
      const score = rn.length + (preferredNationId && r.nationId === preferredNationId ? 20 : 0);
      if (score > bestLen) {
        bestLen = score;
        bestContained = r;
      }
    }
  }
  return bestContained;
}

/**
 * Builds a compact, high-signal regional directory for Gemini prompts containing:
 * - All regions controlled by the player
 * - Any regions whose names are mentioned in the player's directives
 * - Regions of explicitly mentioned / neighbor / rival / war nations
 */
export function buildPromptRegionDirectory(
  allRegions: MapRegionMeta[],
  regionControllers: Record<string, string>,
  nations: Record<string, Nation>,
  playerNationId: string,
  directives: string[],
  highlightNationIds: string[],
  maxEntries = 140
): string {
  const normText = normalizeSearchText(directives.join(' '));
  const selected = new Map<string, MapRegionMeta>();

  // 1. All regions currently controlled by the player
  for (const r of allRegions) {
    const ctrl = getRegionControllerId(r, regionControllers, nations);
    if (ctrl === playerNationId || r.nationId === playerNationId) {
      selected.set(r.id, r);
    }
  }

  // 2. Any region worldwide explicitly mentioned in directives (e.g. Ceuta, Melilla, Gibraltar, Crimea, Texas)
  if (normText.length >= 3) {
    for (const r of allRegions) {
      if (selected.size >= maxEntries) break;
      const rn = normalizeSearchText(r.name);
      if (rn.length >= 4 && normText.includes(rn)) {
        selected.set(r.id, r);
      }
    }
  }

  // 3. Regions belonging to highlight nations (war targets, mentioned nations, immediate neighbors)
  const highlightSet = new Set(highlightNationIds);
  for (const r of allRegions) {
    if (selected.size >= maxEntries) break;
    if (selected.has(r.id)) continue;
    const ctrl = getRegionControllerId(r, regionControllers, nations);
    if (highlightSet.has(ctrl) || highlightSet.has(r.nationId)) {
      selected.set(r.id, r);
    }
  }

  return Array.from(selected.values())
    .slice(0, maxEntries)
    .map((r) => {
      const ctrl = getRegionControllerId(r, regionControllers, nations);
      const ownerName = nations[ctrl]?.name ?? ctrl;
      return `${r.id}:${r.name} [${ownerName} (${ctrl}), ${r.lon.toFixed(2)},${r.lat.toFixed(2)}]`;
    })
    .join('; ');
}
