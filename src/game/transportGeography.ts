import { geoBounds, geoContains, geoInterpolate } from 'd3-geo';
import { feature } from 'topojson-client';
import { getRegionControllerId, type LoadedWorldAtlas } from './regions';
import { resolveResourceProfile } from './resources/model';
import {
  coordinates, corridorPosition, distanceKm, isCorridor, routeKm, transportNetwork,
  type CorridorKind, type RouteTerritory, type TransportAsset, type TransportPoint,
} from './transportInfrastructure';
import { nodeKey } from './transportNetwork';
import type { GameState, MapRegionMeta } from './types';

type Coord = [number, number];
const SAMPLE_KM = 1.2;
const COAST_GAP_KM = 1.25;
export const MAX_ROUTE_POINTS = 24;
const derivedTerritories = new WeakMap<TransportGeography, WeakMap<TransportPoint[], RouteTerritory[]>>();
export interface TransportGeography {
  cities: LoadedWorldAtlas['cities'];
  regions: LoadedWorldAtlas['regionsById'];
  locate: (coord: Coord) => MapRegionMeta | undefined;
  foreignLand: (coord: Coord) => boolean;
}

export function createTransportGeography(atlas: LoadedWorldAtlas): TransportGeography {
  const provinces = atlas.spanishProvinceTopology;
  const world = atlas.topology;
  const land = feature(world, world.objects.regions).features;
  const main = land.filter(shape => shape.properties?.n === '724');
  const neighbours = new Set(['020', '250', '292', '504', '620']);
  const foreign = land.filter(shape => neighbours.has(shape.properties?.n)).map(shape => ({ shape, box: geoBounds(shape) }))
    .filter(({ box: [[west, south], [east, north]] }) => west < 5 && east > -19 && north > 27 && south < 45);
  const rawShapes = provinces ? [
    ...feature(provinces, provinces.objects.provinces).features,
    ...main.filter(shape => !atlas.provincesByRegionId[shape.properties.id]?.length),
  ] : main;
  const bins = new Map<string, { meta: MapRegionMeta; shape: (typeof rawShapes)[number]; box: [Coord, Coord] }[]>();
  for (const shape of rawShapes) {
    const meta = atlas.regionsById[shape.properties?.id ?? ''];
    if (!meta) continue;
    const box = geoBounds(shape);
    for (let x = Math.floor(box[0][0]); x <= Math.floor(box[1][0]); x++) {
      for (let y = Math.floor(box[0][1]); y <= Math.floor(box[1][1]); y++) {
        const key = `${x}:${y}`;
        const bin = bins.get(key) ?? [];
        bin.push({ meta, shape, box });
        bins.set(key, bin);
      }
    }
  }
  return {
    cities: atlas.cities.filter(city => atlas.regionsById[city.regionId]?.nationId === '724'),
    regions: atlas.regionsById,
    locate: coord => bins.get(coord.map(Math.floor).join(':'))?.find(({ box: [[west, south], [east, north]], shape }) =>
      coord[0] >= west && coord[0] <= east && coord[1] >= south && coord[1] <= north && geoContains(shape, coord))?.meta,
    foreignLand: coord => foreign.some(({ box: [[west, south], [east, north]], shape }) =>
      coord[0] >= west && coord[0] <= east && coord[1] >= south && coord[1] <= north && geoContains(shape, coord)),
  };
}

type TerritoryState = Pick<GameState, 'territorialEconomy' | 'playerNationId' | 'nations' | 'regionControllers'>;
function canUse(state: TerritoryState, meta: MapRegionMeta) {
  return !!state.territorialEconomy?.regions[meta.parentRegionId ?? meta.id] &&
    getRegionControllerId(meta, state.regionControllers, state.nations) === state.playerNationId;
}

export function groundPoint(state: TerritoryState, geography: TransportGeography, [lon, lat]: Coord): TransportPoint | undefined {
  const meta = geography.locate([lon, lat]);
  return meta && canUse(state, meta) ? { lon, lat, regionId: meta.parentRegionId ?? meta.id, provinceId: meta.parentRegionId ? meta.id : undefined } : undefined;
}

export interface RouteAnchor { name: string; point: TransportPoint }
export interface RouteOptions { anchors: RouteAnchor[]; corridors: TransportAsset[] }

export function routeOptions(state: GameState, geography: TransportGeography, mode: CorridorKind): RouteOptions {
  const assets = transportNetwork(state.construction?.transport);
  const anchors: RouteAnchor[] = [];
  function add(name: string, point: TransportPoint) {
    const meta = geography.regions[point.provinceId ?? point.regionId];
    if (meta && canUse(state, meta)) anchors.push({ name, point });
  }
  for (const city of geography.cities) add(city.name, {
    lon: city.lon, lat: city.lat, regionId: city.regionId, provinceId: city.provinceId, node: { kind: 'city', id: city.id },
  });
  for (const asset of assets) if (asset.status === 'operativa' && (asset.kind === 'aeropuerto' || mode === 'autovia' && asset.kind === 'puerto')) {
    add(asset.name, { ...asset.points[0], coastal: asset.kind === 'puerto', node: { kind: 'terminal', id: asset.id } });
  }
  const resources = state.territorialEconomy?.resources;
  const profile = resources && resolveResourceProfile(resources);
  if (mode === 'autovia' && profile && resources) for (const site of Object.values(profile.facilities)) {
    if (site.location && site.kind !== 'power' && ['operativa', 'parcial'].includes(resources.facilities[site.id]?.status)) {
      add(site.name, { ...site.location, regionId: site.regionId, node: { kind: 'facility', id: site.id } });
    }
  }
  return { anchors, corridors: assets.filter(asset => asset.kind === mode && asset.status === 'operativa') };
}

export function linkAnchor(
  state: TerritoryState, geography: TransportGeography, asset: TransportAsset, segment: number, fraction: number,
): RouteAnchor | undefined {
  if (!Number.isInteger(segment) || segment < 0 || segment + 1 >= asset.points.length || !(fraction >= 0 && fraction <= 1)) return;
  const rounded = Math.round(fraction * 10_000) / 10_000;
  const coord = corridorPosition(asset, segment, rounded);
  const atVertex = rounded === 0 || rounded === 1;
  const vertexIndex = segment + Number(rounded === 1);
  const land = groundPoint(state, geography, coord);
  if (!land) return;
  // Both adjacent segments identify an exact shared vertex the same way.
  // An existing city/terminal is snapped at its published map point. A cut at a schematic vertex
  // with an offset still uses an explicit chainage rather than moving the endpoint.
  return { name: asset.name, point: { ...land, node: {
    kind: 'link', id: asset.id, segment: atVertex ? Math.min(vertexIndex, asset.points.length - 2) : segment,
    fraction: atVertex ? Number(vertexIndex === asset.points.length - 1) : rounded,
  } } };
}

function* routeSamples(a: TransportPoint, b: TransportPoint, km: number) {
  const interpolate = geoInterpolate(coordinates(a), coordinates(b));
  const intervals = Math.max(2, Math.ceil(km / SAMPLE_KM));
  for (let i = 0; i < intervals; i++) yield { position: interpolate((i + .5) / intervals), step: km / intervals, index: i };
}

function appendTerritory(territory: RouteTerritory[], regionId: string, provinceId: string | undefined, km: number) {
  const last = territory.at(-1);
  if (last && last.regionId === regionId && last.provinceId === provinceId) last.km += km;
  else territory.push({ regionId, provinceId, km });
}

/** Reconstruct the footprint of legacy routes from the atlas for the directory, regardless of controller. */
export function transportTerritory(asset: TransportAsset, geography?: TransportGeography): readonly RouteTerritory[] {
  if (asset.territory?.length) return asset.territory;
  const vertices = () => asset.points.map(({ regionId, provinceId }) => ({ regionId, provinceId, km: 0 }));
  if (!geography || !isCorridor(asset.kind)) return vertices();
  let cache = derivedTerritories.get(geography);
  if (!cache) derivedTerritories.set(geography, cache = new WeakMap());
  const existing = cache.get(asset.points);
  if (existing) return existing;
  const territory: RouteTerritory[] = [];
  for (let index = 1; index < asset.points.length; index++) {
    const a = asset.points[index - 1], b = asset.points[index];
    for (const { position, step } of routeSamples(a, b, distanceKm(a, b))) {
      const meta = geography.locate(position);
      if (meta) appendTerritory(territory, meta.parentRegionId ?? meta.id, meta.parentRegionId ? meta.id : undefined, step);
    }
  }
  for (const vertex of vertices()) {
    if (!territory.some(unit => unit.regionId === vertex.regionId)) territory.push(vertex);
  }
  cache.set(asset.points, territory);
  return territory;
}

export function sampleRouteSegment(state: TerritoryState, geography: TransportGeography, a: TransportPoint, b: TransportPoint) {
  const km = distanceKm(a, b);
  if (!(km >= .001) || km > 850) return { error: 'El tramo debe medir entre un metro y 850 km.', territory: [] as RouteTerritory[] };
  const territory: RouteTerritory[] = [];
  let gap = 0;
  let previous: MapRegionMeta | undefined;
  const portEndpoint = (point: TransportPoint) => point.node?.kind === 'terminal' && point.coastal;
  for (const { position, step, index: i } of routeSamples(a, b, km)) {
    const meta = geography.locate(position);
    if (meta && !canUse(state, meta)) return { error: 'Un tramo cruza territorio fuera de tu control.', territory: [] };
    if (!meta) {
      if (geography.foreignLand(position)) return { error: 'Un tramo cruza territorio no autorizado al otro lado de una frontera.', territory: [] };
      gap += step;
      const portApproach = (i * step < 1.8 && portEndpoint(a)) || (km - i * step <= 1.8 && portEndpoint(b));
      if (gap > (portApproach ? 2.4 : COAST_GAP_KM)) return { error: 'Un tramo cruza mar abierto o territorio no autorizado.', territory: [] };
    } else {
      gap = 0;
    }
    const unit = meta ?? previous ?? geography.regions[a.provinceId ?? a.regionId];
    if (!unit) continue;
    appendTerritory(territory, unit.parentRegionId ?? unit.id, unit.parentRegionId ? unit.id : undefined, step);
    previous = unit;
  }
  return { territory, error: undefined };
}

export function closestFraction(a: Coord, b: Coord, point: Coord) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  return Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
}

function nearSegment(point: TransportPoint, a: TransportPoint, b: TransportPoint): number {
  const scale = Math.cos(point.lat * Math.PI / 180);
  const scaled = (p: TransportPoint): Coord => [p.lon * scale, p.lat];
  const fraction = closestFraction(scaled(a), scaled(b), scaled(point));
  return distanceKm(point, { lon: a.lon + fraction * (b.lon - a.lon), lat: a.lat + fraction * (b.lat - a.lat) });
}

function intersects(a: TransportPoint, b: TransportPoint, c: TransportPoint, d: TransportPoint) {
  const side = (p: TransportPoint, q: TransportPoint, r: TransportPoint) =>
    (q.lon - p.lon) * (r.lat - p.lat) - (q.lat - p.lat) * (r.lon - p.lon);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

export function validateCorridor(state: GameState, geography: TransportGeography, mode: CorridorKind, points: TransportPoint[], options: RouteOptions) {
  const length = routeKm(points);
  const fail = (error: string) => ({ error, territory: [] as RouteTerritory[], points, length });
  if (points.length < 2) return fail('Selecciona el origen y el destino del trazado.');
  if (points.length > MAX_ROUTE_POINTS || !(length >= 2 && length <= 850)) return fail(`Máximo ${MAX_ROUTE_POINTS} puntos y entre 2 y 850 km por corredor.`);
  if (!points[0].node || !points.at(-1)?.node) return fail('El origen y el destino deben enlazar con nodos compatibles.');
  const anchorKeys = new Map(options.anchors.map(anchor => [nodeKey(anchor.point.node!), anchor.point]));
  const seen = new Set<string>();
  const normalized: TransportPoint[] = [];
  for (const point of points) {
    const ground = groundPoint(state, geography, coordinates(point));
    if (!point.node) {
      if (!ground) return fail('Hay un vértice fuera del territorio disponible.');
      normalized.push(ground);
      continue;
    }
    const key = nodeKey(point.node);
    const node = point.node;
    const linked = node.kind === 'link' ? options.corridors.find(asset => asset.id === node.id) : undefined;
    const actual = linked ? linkAnchor(state, geography, linked, node.kind === 'link' ? node.segment : 0, node.kind === 'link' ? node.fraction : 0)?.point
      : anchorKeys.get(key);
    if (!actual || distanceKm(actual, point) > .05) return fail('Un nodo ha dejado de estar disponible o no es compatible.');
    if (seen.has(key)) return fail('El trazado pasa dos veces por el mismo nodo.');
    seen.add(key);
    normalized.push(actual);
  }
  const candidates = [
    ...transportNetwork(state.construction?.transport).filter(asset => asset.kind === mode),
    ...(state.construction?.projects ?? []).flatMap(project => project.ministry === 'transporte' && project.action === 'construir'
      && !['finalizado', 'cancelado'].includes(project.status) && project.asset.kind === mode ? [project.asset] : []),
  ];
  const territory: RouteTerritory[] = [];
  let overlap = 0;
  for (let i = 1; i < normalized.length; i++) {
    const a = normalized[i - 1], b = normalized[i];
    const sampled = sampleRouteSegment(state, geography, a, b);
    if (sampled.error) return fail(sampled.error);
    territory.push(...sampled.territory);
    if (normalized.slice(0, i - 1).some(point => distanceKm(point, b) < .001)) return fail('El trazado repite un vértice.');
    for (let j = 1; j < i - 1; j++) if (intersects(a, b, normalized[j - 1], normalized[j])) return fail('El trazado se cruza consigo mismo.');
    if (i > 1 && (nearSegment(b, normalized[i - 2], a) < .015 || nearSegment(normalized[i - 2], a, b) < .015)) {
      return fail('El trazado retrocede sobre uno de sus tramos.');
    }
    // Measure substantial parallel overlap with same-mode routes. Crossing at a point is allowed.
    const segmentKm = distanceKm(a, b);
    const pieces = Math.ceil(segmentKm / 3);
    const interpolate = geoInterpolate(coordinates(a), coordinates(b));
    for (let step = 0; step < pieces; step++) {
      const [lon, lat] = interpolate((step + .5) / pieces);
      const midpoint = { lon, lat, regionId: a.regionId };
      if (candidates.some(asset => asset.points.slice(1).some((end, n) => nearSegment(midpoint, asset.points[n], end) < .45))) {
        overlap += segmentKm / pieces;
      }
    }
  }
  if (overlap > Math.max(1.7, length * .60)) return fail('El recorrido se solapa con una vía existente o ya aprobada. Puedes ampliarla desde Operaciones.');
  return { territory, points: normalized, length: routeKm(normalized), error: undefined };
}
