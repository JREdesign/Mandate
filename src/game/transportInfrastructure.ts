import { geoDistance, geoInterpolate } from 'd3-geo';
import { SPAIN_PROVINCIAL_CAPITALS } from './spainCities';
import type { Location } from './resources/types';

export type TransportKind = 'autovia' | 'alta-velocidad' | 'puerto' | 'puerto-petrolero' | 'aeropuerto';
export type CorridorKind = 'autovia' | 'alta-velocidad';
export type TransportNode =
  | { kind: 'city' | 'terminal' | 'facility' | 'junction'; id: string }
  | { kind: 'link'; id: string; segment: number; fraction: number };
export type TransportPoint = Location & { regionId: string; coastal?: boolean; node?: TransportNode };
export interface RouteTerritory {
  regionId: string;
  provinceId?: string;
  km: number;
}
export interface TransportAsset {
  id: string;
  name: string;
  kind: TransportKind;
  points: TransportPoint[];
  territory?: RouteTerritory[];
  capacity: number;
  level: number;
  condition: number;
  status: 'operativa' | 'inactiva' | 'cerrada';
}

export const isCorridor = (kind: TransportKind): kind is CorridorKind => kind === 'autovia' || kind === 'alta-velocidad';
export const isPort = (kind: TransportKind) => kind === 'puerto' || kind === 'puerto-petrolero';
export const coordinates = ({ lon, lat }: Location): [number, number] => [lon, lat];
export const distanceKm = (a: Location, b: Location) => 6371 * geoDistance(coordinates(a), coordinates(b));

export const TRANSPORT_CATALOG: Record<TransportKind, { name: string; unit: string; cost: number; months: number; jobs: number; line: boolean; sizes: number[] }> = {
  autovia: { name: 'Autovía', unit: 'km', cost: 8, months: 32, jobs: 430, line: true, sizes: [] },
  'alta-velocidad': { name: 'Alta velocidad', unit: 'km', cost: 19, months: 52, jobs: 560, line: true, sizes: [] },
  puerto: { name: 'Puerto comercial', unit: 't/año', cost: .00008, months: 44, jobs: 420, line: false, sizes: [1e6, 3e6, 8e6] },
  'puerto-petrolero': { name: 'Puerto petrolero', unit: 't/año', cost: .00011, months: 47, jobs: 455, line: false, sizes: [1e6, 3e6, 8e6] },
  aeropuerto: { name: 'Aeropuerto', unit: 'pasajeros/año', cost: .00016, months: 48, jobs: 470, line: false, sizes: [1e6, 3e6, 8e6] },
};

const point = (regionId: string, lon: number, lat: number): TransportPoint => {
  // Preserve the schematic geometry and attach its named access points to existing city IDs.
  const city = SPAIN_PROVINCIAL_CAPITALS.find(([, , , , x, y]) => Math.hypot(lon - x, lat - y) < .021);
  return { regionId: 'ES-' + regionId, lon, lat, node: city ? { kind: 'city', id: city[1] } : undefined,
    provinceId: city && `ES-P-${city[0]}` };
};
const madrid = point('COMUNIDAD_DE_MADRI', -3.70, 40.41);
const burgos = point('CASTILLA_Y_LEON', -3.69, 42.34);
const valladolid = point('CASTILLA_Y_LEON', -4.72, 41.65);
const zaragoza = point('ARAGON', -.88, 41.65);
const barcelona = point('CATALUNA', 2.17, 41.39);
const valencia = point('COMUNIDAD_VALENCIA', -.38, 39.47);
const cuenca = point('CASTILLA_LA_MANCHA', -2.13, 40.06);
const albacete = point('CASTILLA_LA_MANCHA', -1.86, 38.99);
const ciudadReal = point('CASTILLA_LA_MANCHA', -3.93, 38.98);
const cordoba = point('ANDALUCIA', -4.77, 37.89);
const sevilla = point('ANDALUCIA', -5.98, 37.39);
const malaga = point('ANDALUCIA', -4.42, 36.72);
const caceres = point('EXTREMADURA', -6.37, 39.47);
const badajoz = point('EXTREMADURA', -6.97, 38.88);
const aCoruna = point('GALICIA', -8.40, 43.36);
const benavente: TransportPoint = { ...point('CASTILLA_Y_LEON', -5.68, 42.00), node: { kind: 'junction', id: 'benavente' } };
const leon = point('CASTILLA_Y_LEON', -5.57, 42.60);
const ourense = point('GALICIA', -7.86, 42.34);
const bilbao = point('PAIS_VASCO', -2.93, 43.26);
const santander = point('CANTABRIA', -3.81, 43.46);
const oviedo = point('PRINCIPADO_DE_ASTU', -5.84, 43.36);
const murcia = point('REGION_DE_MURCIA', -1.13, 37.99);
const alicante = point('COMUNIDAD_VALENCIA', -.48, 38.35);

export function routeKm(points: readonly TransportPoint[]) {
  return points.slice(1).reduce((sum, current, index) => sum + distanceKm(points[index], current), 0);
}

export function corridorPosition(asset: TransportAsset, segment: number, fraction: number) {
  return geoInterpolate(coordinates(asset.points[segment]), coordinates(asset.points[segment + 1]))(fraction);
}

function seed(id: string, name: string, kind: TransportKind, points: TransportPoint[], capacity = routeKm(points)): TransportAsset {
  return { id, name, kind, points: isCorridor(kind) ? points : points.map(point => ({ ...point, node: { kind: 'terminal', id } })),
    capacity, level: 3, condition: .86, status: 'operativa' };
}

export const SPAIN_TRANSPORT: readonly TransportAsset[] = [
  seed('a1', 'A-1 Madrid–Burgos–País Vasco', 'autovia', [madrid, burgos, bilbao]),
  seed('a2', 'A-2 Madrid–Zaragoza–Barcelona', 'autovia', [madrid, zaragoza, barcelona]),
  seed('a3', 'A-3 Madrid–Valencia', 'autovia', [madrid, point('CASTILLA_LA_MANCHA', -2.65, 39.93), valencia]),
  seed('a4', 'A-4 Madrid–Córdoba–Sevilla', 'autovia', [madrid, point('CASTILLA_LA_MANCHA', -3.37, 38.97), cordoba, sevilla]),
  seed('a5', 'A-5 Madrid–Extremadura', 'autovia', [madrid, point('CASTILLA_LA_MANCHA', -4.83, 39.96), caceres, badajoz]),
  seed('a6', 'A-6 Madrid–Benavente–A Coruña', 'autovia', [madrid, benavente, aCoruna]),
  seed('a7', 'A-7/AP-7 Corredor mediterráneo', 'autovia', [barcelona, valencia, alicante, murcia, malaga]),
  seed('a8', 'A-8 Corredor cantábrico', 'autovia', [bilbao, santander, oviedo, aCoruna]),
  seed('a66', 'A-66 Ruta de la Plata', 'autovia', [oviedo, leon, benavente, caceres, sevilla]),
  seed('ave-noreste', 'Alta velocidad Madrid–Barcelona', 'alta-velocidad', [madrid, zaragoza, barcelona]),
  seed('ave-levante', 'Alta velocidad Madrid–Valencia', 'alta-velocidad', [madrid, cuenca, valencia]),
  seed('ave-alicante', 'Alta velocidad Cuenca–Alicante–Murcia', 'alta-velocidad', [cuenca, albacete, alicante, murcia]),
  seed('ave-sur', 'Alta velocidad Madrid–Sevilla', 'alta-velocidad', [madrid, ciudadReal, cordoba, sevilla]),
  seed('ave-malaga', 'Alta velocidad Córdoba–Málaga', 'alta-velocidad', [cordoba, malaga]),
  seed('ave-norte', 'Alta velocidad Madrid–Valladolid–León', 'alta-velocidad', [madrid, valladolid, leon]),
  seed('ave-galicia', 'Alta velocidad Valladolid–Galicia', 'alta-velocidad', [valladolid, ourense, aCoruna]),
  seed('puerto-valencia', 'Puerto de Valencia', 'puerto', [point('COMUNIDAD_VALENCIA', -.325, 39.445)], 85e6),
  seed('puerto-barcelona', 'Puerto de Barcelona', 'puerto', [point('CATALUNA', 2.17, 41.34)], 72e6),
  seed('puerto-algeciras', 'Puerto de Algeciras', 'puerto', [point('ANDALUCIA', -5.43, 36.13)], 110e6),
  seed('puerto-bilbao', 'Puerto de Bilbao', 'puerto', [point('PAIS_VASCO', -3.07, 43.345)], 40e6),
  seed('puerto-las-palmas', 'Puerto de Las Palmas', 'puerto', [point('ISLAS_CANARIAS', -15.42, 28.14)], 30e6),
  seed('aeropuerto-mad', 'Madrid–Barajas', 'aeropuerto', [point('COMUNIDAD_DE_MADRI', -3.57, 40.47)], 75e6),
  seed('aeropuerto-bcn', 'Barcelona–El Prat', 'aeropuerto', [point('CATALUNA', 2.08, 41.30)], 58e6),
  seed('aeropuerto-pmi', 'Palma de Mallorca', 'aeropuerto', [point('ISLAS_BALEARES', 2.74, 39.55)], 36e6),
  seed('aeropuerto-agp', 'Málaga–Costa del Sol', 'aeropuerto', [point('ANDALUCIA', -4.50, 36.67)], 28e6),
  seed('aeropuerto-lpa', 'Gran Canaria', 'aeropuerto', [point('ISLAS_CANARIAS', -15.39, 27.93)], 16e6),
];

export function transportNetwork(changes?: Record<string, TransportAsset | null>) {
  if (!changes) return SPAIN_TRANSPORT;
  const initial = Object.fromEntries(SPAIN_TRANSPORT.map(asset => [asset.id, asset]));
  return Object.values({ ...initial, ...changes }).filter((asset): asset is TransportAsset => !!asset).map(asset => {
    const seed = initial[asset.id];
    if (!seed || asset.points.some(point => point.node) || asset.points.length !== seed.points.length) return asset;
    return { ...asset, points: asset.points.map((point, index) => ({
      ...point, node: seed.points[index].node, provinceId: point.provinceId ?? seed.points[index].provinceId,
    })) };
  });
}

export function terminalUse(asset: TransportAsset, regionalPopulation: number, regionalOutput: number) {
  const demand = isPort(asset.kind) ? regionalOutput * (asset.kind === 'puerto-petrolero' ? 120_000 : 420_000) : regionalPopulation * 2.4;
  const capacity = asset.status === 'operativa' ? asset.capacity * asset.condition * (.85 + .05 * asset.level) : 0;
  return { demand, capacity, served: Math.min(demand, capacity) };
}
