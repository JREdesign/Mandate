import type { MinistryId } from '../ministries';
import { MAX_MAP_ZOOM } from '../regions';
import { mapMarkerBuckets } from '../mapMarkerGroups';
import { physicalEntity } from './queries';
import type { Facility, PhysicalTarget, ResourceProfile } from './types';

export type MapLayerCategoryId =
  | 'general'
  | 'sociedad'
  | 'economia'
  | 'exteriores'
  | 'interior'
  | 'justicia'
  | 'transporte'
  | 'energia-y-recursos'
  | 'patrimonio';

export const MAP_LAYER_GROUPS = [
  { id: 'territory', title: 'Política y territorio', kind: 'territorial', categoryId: 'general', source: 'atlas', entries: [
    { id: 'borders', label: 'Divisiones territoriales' }, { id: 'capitals', label: 'Capitales' }, { id: 'cities', label: 'Ciudades' },
  ] },
  { id: 'business', title: 'Empresas', kind: 'business', categoryId: 'economia', ministryId: 'economia', source: 'enterprises', entries: [{ id: 'companies', label: 'Empresas destacadas' }] },
  { id: 'productive-infrastructure', title: 'Infraestructuras económicas', kind: 'physical', categoryId: 'economia', ministryId: 'economia', source: 'construction.projects',
    entries: [{ id: 'economicSites', label: 'Complejos de desarrollo' }] },
  { id: 'personal', title: 'Patrimonio personal', kind: 'personal', categoryId: 'patrimonio', source: 'personalFinances.properties', entries: [{ id: 'properties', label: 'Propiedades personales' }] },
  { id: 'energy', title: 'Generación eléctrica', kind: 'physical', categoryId: 'energia-y-recursos', ministryId: 'industria', source: 'territorialEconomy.resources', entries: [
    { id: 'nuclear', label: 'Centrales nucleares' }, { id: 'thermal', label: 'Centrales térmicas' }, { id: 'wind', label: 'Parques eólicos' },
    { id: 'solar', label: 'Parques solares' }, { id: 'hydro', label: 'Hidroeléctricas' }, { id: 'otherPower', label: 'Otras centrales' },
  ] },
  { id: 'industry', title: 'Gran industria', kind: 'physical', categoryId: 'energia-y-recursos', ministryId: 'industria', source: 'territorialEconomy.resources', entries: [
    { id: 'mines', label: 'Minas' }, { id: 'refineries', label: 'Refinerías' },
    { id: 'quarries', label: 'Canteras y salinas' }, { id: 'wells', label: 'Pozos de petróleo y gas' },
  ] },
  { id: 'resources', title: 'Recursos naturales', kind: 'physical', categoryId: 'energia-y-recursos', ministryId: 'industria', source: 'territorialEconomy.resources', entries: [
    { id: 'deposits', label: 'Yacimientos sin explotación' },
  ] },
  { id: 'transport', title: 'Transporte y obras', kind: 'physical', categoryId: 'transporte', ministryId: 'transporte', source: 'construction.transport', entries: [
    { id: 'autovia', label: 'Autovías' }, { id: 'alta-velocidad', label: 'Alta velocidad' },
    { id: 'puerto', label: 'Puertos' }, { id: 'aeropuerto', label: 'Aeropuertos' }, { id: 'works', label: 'Obras en curso' },
  ] },
] as const satisfies readonly {
  id: string;
  title: string;
  kind: 'territorial' | 'business' | 'personal' | 'physical';
  categoryId: MapLayerCategoryId;
  ministryId?: MinistryId;
  source: string;
  entries: readonly { id: string; label: string }[];
}[];
export type MapLayer = typeof MAP_LAYER_GROUPS[number]['entries'][number]['id'];
export type MapLayerGroupId = typeof MAP_LAYER_GROUPS[number]['id'];
export type MapLayers = Record<MapLayer, boolean>;
export const DEFAULT_MAP_LAYERS = Object.fromEntries(MAP_LAYER_GROUPS.flatMap(group => group.entries.map(entry =>
  [entry.id, entry.id !== 'properties']))) as MapLayers;

function layerForFacility(site: Facility): MapLayer {
  if (site.kind === 'refinery') return 'refineries';
  if (site.kind === 'extraction') return site.subtype === 'pozo' ? 'wells' : site.subtype === 'mina' ? 'mines' : 'quarries';
  switch (site.technology) {
    case 'nuclear': return 'nuclear';
    case 'carbon': case 'ciclo': case 'fuel': case 'cogeneracion': case 'vapor': return 'thermal';
    case 'eolica': return 'wind';
    case 'hidraulica': return 'hydro';
    case 'fotovoltaica': case 'termosolar': return 'solar';
    default: return 'otherPower';
  }
}

function mappedExtractionByDeposit(profile: ResourceProfile) {
  const sites = new Map<string, Facility>();
  for (const site of Object.values(profile.facilities)) {
    if (site.kind === 'extraction' && site.location) sites.set(site.depositId, site);
  }
  return sites;
}

export function physicalMapLocation(profile: ResourceProfile, target: PhysicalTarget) {
  const site = target.kind === 'facility' ? profile.facilities[target.id] : mappedExtractionByDeposit(profile).get(target.id);
  const entity = site ?? physicalEntity(profile, target);
  if (!entity?.location) return;
  return { location: entity.location, layer: site ? layerForFacility(site) : 'deposits' as const };
}

export interface PhysicalMapPoint {
  target: PhysicalTarget;
  name: string;
  lon: number;
  lat: number;
  layer: MapLayer;
  facility?: Facility;
}

export function physicalMapPoints(profile: ResourceProfile, layers: MapLayers, zoom: number): PhysicalMapPoint[] {
  if (zoom < 3.8) return [];
  const points: PhysicalMapPoint[] = [];
  for (const facility of Object.values(profile.facilities)) {
    const layer = layerForFacility(facility);
    if (!facility.location || !layers[layer]) continue;
    points.push({ target: { kind: 'facility', id: facility.id }, name: facility.name, ...facility.location, layer, facility });
  }
  if (layers.deposits && zoom >= 5.2) {
    const mappedExtraction = mappedExtractionByDeposit(profile);
    for (const deposit of Object.values(profile.deposits)) {
      if (deposit.location && !mappedExtraction.has(deposit.id)) {
        points.push({ target: { kind: 'deposit', id: deposit.id }, name: deposit.name, ...deposit.location, layer: 'deposits' });
      }
    }
  }
  return points;
}

type PositionedPoint = PhysicalMapPoint & { x: number; y: number };
export interface PhysicalCluster { id: string; x: number; y: number; points: PositionedPoint[] }

function separatePhysicalMarkers(points: readonly PositionedPoint[], viewport: { w: number; h: number }): PhysicalCluster[] {
  const spacing = 34;
  const offsets = [0, 1, -1, 2, -2];
  const markers: PhysicalCluster[] = [];
  const ordered = [...points].sort((a, b) => a.x - b.x || a.y - b.y || a.target.id.localeCompare(b.target.id));
  const fit = (coordinate: number, extent: number) => extent < spacing ? extent / 2
    : Math.max(spacing / 2, Math.min(extent - spacing / 2, coordinate));
  for (const point of ordered) {
    // Try positions on the same row first, then move vertically if the row is full.
    const positions = offsets.flatMap(dy => offsets.map(dx => ({
      x: fit(point.x + dx * spacing, viewport.w), y: fit(point.y + dy * spacing, viewport.h),
    })));
    const position = positions.find(({ x, y }) => markers.every(marker =>
      Math.abs(marker.x - x) >= spacing || Math.abs(marker.y - y) >= spacing));
    if (position) {
      markers.push({ id: point.target.kind + '/' + point.target.id, ...position, points: [point] });
    } else {
      // On very crowded screens, keep a list available at the closest displayed marker.
      const nearest = markers.reduce((a, b) =>
        Math.hypot(a.x - point.x, a.y - point.y) <= Math.hypot(b.x - point.x, b.y - point.y) ? a : b);
      nearest.points.push(point);
    }
  }
  return markers;
}

/** Screen-space buckets keep the number of active markers proportional to the viewport. */
export function groupPhysicalPoints(points: readonly PositionedPoint[], viewport: { w: number; h: number }, zoom: number): PhysicalCluster[] {
  if (zoom >= MAX_MAP_ZOOM) return separatePhysicalMarkers(
    points.filter(({ x, y }) => x >= 8 && x <= viewport.w - 8 && y >= 8 && y <= viewport.h - 8), viewport);
  const size = zoom < 10 ? 44 : zoom < 25 ? 33 : 25;
  return mapMarkerBuckets(points, viewport, size).map(group => {
    const members = [...group].sort((a, b) => a.target.id.localeCompare(b.target.id));
    return {
      id: members.map(point => point.target.kind + '/' + point.target.id).join('|'),
      x: group.reduce((sum, point) => sum + point.x, 0) / group.length,
      y: group.reduce((sum, point) => sum + point.y, 0) / group.length, points: members,
    };
  });
}
