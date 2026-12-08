import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { geoArea, geoBounds, geoCentroid, geoContains } from 'd3-geo';
import { feature } from 'topojson-client';

if (!process.argv[2]) throw new Error('Uso: node scripts/build-province-atlas.mjs <directorio-de-fuentes>');
const input = resolve(process.argv[2]);
const requireInput = createRequire(join(input, 'package.json'));
const { topology } = requireInput('topojson-server');
const { presimplify, simplify, quantile, sphericalTriangleArea } = requireInput('topojson-simplify');
const iso = requireInput('i18n-iso-countries');
const read = file => JSON.parse(readFileSync(file, 'utf8'));
const publicDir = new URL('../public/', import.meta.url);
const world = read(new URL('world-regions-10m.topo.json', publicDir));
const metadata = new Map(read(join(input, 'adm2.json')).map(row => [row.boundaryISO, row]));
const earthRadiusKm = 6371.0088;

const spanishRegions = {
  1: 'ES-ANDALUCIA', 2: 'ES-ARAGON', 3: 'ES-PRINCIPADO_DE_ASTU', 4: 'ES-ISLAS_BALEARES',
  5: 'ES-ISLAS_CANARIAS', 6: 'ES-CANTABRIA', 7: 'ES-CASTILLA_Y_LEON', 8: 'ES-CASTILLA_LA_MANCHA',
  9: 'ES-CATALUNA', 10: 'ES-COMUNIDAD_VALENCIA', 11: 'ES-EXTREMADURA', 12: 'ES-GALICIA',
  13: 'ES-COMUNIDAD_DE_MADRI', 14: 'ES-REGION_DE_MURCIA', 15: 'ES-NAVARRA', 16: 'ES-PAIS_VASCO',
  17: 'ES-LA_RIOJA',
};

const regionsByNation = new Map();
for (const region of feature(world, world.objects.regions).features) {
  const regions = regionsByNation.get(region.properties.n) ?? [];
  regions.push({ region, bounds: geoBounds(region), area: geoArea(region) * earthRadiusKm ** 2 });
  regionsByNation.set(region.properties.n, regions);
}

function polygonArea(coordinates) {
  return geoArea({ type: 'Polygon', coordinates });
}

function normalizeGeometry(geometry) {
  const polygons = geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.coordinates;
  if (!polygons || !['Polygon', 'MultiPolygon'].includes(geometry.type)) return null;
  const parts = polygons.map(rings => polygonArea(rings) > 2 * Math.PI
    ? rings.map(ring => ring.toReversed())
    : rings);
  return { type: 'MultiPolygon', coordinates: parts };
}

function contains({ region, bounds }, point) {
  const [[west, south], [east, north]] = bounds;
  const [lon, lat] = point;
  const inLongitude = west <= east ? lon >= west && lon <= east : lon >= west || lon <= east;
  return inLongitude && lat >= south && lat <= north && geoContains(region, point);
}

function findParent(geometry, candidates) {
  const largest = geometry.coordinates.reduce((best, rings) => polygonArea(rings) > polygonArea(best) ? rings : best);
  const center = geoCentroid({ type: 'Polygon', coordinates: largest });
  const outline = largest[0];
  const checks = [center];
  for (let i = 0; i < 10; i++) checks.push(outline[Math.floor(i * (outline.length - 1) / 10)]);
  const scores = candidates.map(candidate => checks.filter(point => contains(candidate, point)).length);
  const match = Math.max(...scores);
  return match >= 5 ? candidates[scores.indexOf(match)].region : undefined;
}

function makeProvince(geometry, parent, id, name) {
  const [lon, lat] = geoCentroid(geometry);
  const [[west, south], [east, north]] = geoBounds(geometry);
  const round = value => Math.round(value * 10000) / 10000;
  return {
    type: 'Feature',
    geometry,
    properties: {
      id, name, n: parent.properties.n, p: parent.properties.id,
      lon: round(lon), lat: round(lat),
      s: round(Math.max((east - west + 360) % 360, north - south)),
      a: round(geoArea(geometry) * earthRadiusKm ** 2),
    },
  };
}

const provinces = [];
const spanishFile = read(join(input, 'esp-ign.geojson'));
for (const { properties, geometry } of spanishFile.features) {
  const parentId = spanishRegions[properties.CODINE_CCAA];
  if (!parentId || !properties.CODINE_PRO) continue;
  const parent = regionsByNation.get('724').find(({ region }) => region.properties.id === parentId).region;
  provinces.push(makeProvince(normalizeGeometry(geometry), parent,
    'ES-P-' + String(properties.CODINE_PRO).padStart(2, '0'), properties.NAMEUNIT));
}
if (provinces.length !== 50 || new Set(provinces.map(province => province.properties.id)).size !== 50) {
  throw new Error('La fuente española debe aportar las 50 provincias con sus códigos INE.');
}

const sources = [{
  code: 'ESP',
  source: 'Instituto Geográfico Nacional (IGN)',
  terms: 'Licencia de uso del IGN, compatible con CC BY 4.0',
  url: 'https://services1.arcgis.com/nCKYwcSONQTkPA4K/ArcGIS/rest/services/Prov/FeatureServer',
}];
for (const filename of readdirSync(input).filter(name => /^[A-Z]{3}\.geojson$/.test(name)).sort()) {
  const code = filename.slice(0, 3);
  const numeric = iso.alpha3ToNumeric(code);
  const candidates = regionsByNation.get(numeric);
  const record = metadata.get(code);
  if (!candidates || candidates.reduce((sum, item) => sum + item.area, 0) <= 3000) continue;
  if (/non.commercial|CC[- ]BY[- ]NC/i.test(record?.boundaryLicense ?? '')) continue;
  const grouped = new Map();
  for (const { properties, geometry: raw } of read(join(input, filename)).features) {
    const geometry = normalizeGeometry(raw);
    if (!geometry || !properties.shapeName?.trim()) continue;
    const parent = findParent(geometry, candidates);
    if (!parent) continue;
    const key = properties.shapeID ?? JSON.stringify(raw.coordinates[0][0]);
    const id = code + '-P-' + createHash('sha1').update(String(key)).digest('hex').slice(0, 10);
    const province = makeProvince(geometry, parent, id, properties.shapeName.trim());
    if (province.properties.a <= 0) continue;
    const siblings = grouped.get(parent.properties.id) ?? [];
    siblings.push(province);
    grouped.set(parent.properties.id, siblings);
  }
  const before = provinces.length;
  for (const { region, area } of candidates) {
    const siblings = grouped.get(region.properties.id);
    if (!siblings || siblings.length < 2) continue;
    const coverage = siblings.reduce((sum, province) => sum + province.properties.a, 0) / area;
    if (coverage >= .85 && coverage <= 1.18) provinces.push(...siblings);
  }
  if (provinces.length > before) sources.push({
    code,
    source: ['DEU', 'ITA'].includes(code) ? 'geoBoundaries gbOpen ADM3' : record?.boundarySource,
    terms: record?.boundaryLicense,
    url: 'https://www.geoboundaries.org/countryDownloads',
  });
}

// Keep shared edges as single arcs and simplify them together at map scale.
const atlas = topology({ provinces: { type: 'FeatureCollection', features: provinces } });
const weighted = presimplify(atlas, sphericalTriangleArea);
const reduced = simplify(weighted, quantile(weighted, .72));
const detailedByNation = new Map();
const index = [];
for (const shape of feature(reduced, reduced.objects.provinces).features) {
  const area = geoArea(shape);
  if (!shape.geometry || area <= 0 || area >= 2 * Math.PI) continue;
  const { id, name, n, p, lon, lat, s, a } = shape.properties;
  index.push([id, name, p, lon, lat, s, a]);
  shape.properties = { id, p };
  const features = detailedByNation.get(n) ?? [];
  features.push(shape);
  detailedByNation.set(n, features);
}
mkdirSync(new URL('provinces/', publicDir), { recursive: true });
for (const [nationId, features] of detailedByNation) {
  const local = topology({ provinces: { type: 'FeatureCollection', features } }, 1e6);
  writeFileSync(new URL(`provinces/${nationId}.topo.json`, publicDir), JSON.stringify(local));
}
writeFileSync(new URL('world-provinces-10m.json', publicDir), JSON.stringify(index));
writeFileSync(new URL('province-atlas-sources.json', publicDir), JSON.stringify(sources, null, 2) + '\n');
console.log(`${index.length} provincias · ${detailedByNation.size} países`);
