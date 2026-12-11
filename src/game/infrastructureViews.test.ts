import assert from 'node:assert/strict';
import test from 'node:test';
import { placeInfrastructureMarkers, routesAtPoint, type ProjectedRoute } from '../components/transportMapGeometry';
import { proposeConstruction } from './construction';
import { transportRegionLengths } from './infrastructureQueries';
import { SPAIN_TRANSPORT } from './transportInfrastructure';
import { testTransportGeography } from './transportTestAtlas';
import { createInitialGameState } from './worldData';

test('the atlas locates corridors in regions between their recorded vertices', () => {
  const road = SPAIN_TRANSPORT.find(asset => asset.id === 'a2')!;
  const airport = SPAIN_TRANSPORT.find(asset => asset.id === 'aeropuerto-mad')!;
  const geo = testTransportGeography();
  const footprint = transportRegionLengths(road, geo);
  assert.ok(!road.points.some(point => point.regionId === 'ES-CASTILLA_LA_MANCHA'));
  assert.ok(footprint.some(unit => unit.regionId === 'ES-CASTILLA_LA_MANCHA' && unit.km > 20));
  assert.equal(new Set(footprint.map(unit => unit.regionId)).size, footprint.length);
  assert.deepEqual(transportRegionLengths(airport, geo), [{ regionId: 'ES-COMUNIDAD_DE_MADRI', km: 0 }]);
  const planned = proposeConstruction(createInitialGameState('playing', 42), { transportId: road.id, action: 'rehabilitar' }, geo);
  const article = planned.newsFeed.find(item => item.id.startsWith('news-obra-aprobacion-'))!;
  assert.ok(article.references?.some(ref => ref.kind === 'region' && ref.id === 'ES-CASTILLA_LA_MANCHA'));
  assert.match(article.summary, /Castilla-La Mancha/);
});

test('screen-space route selection finds distinct paths and offers a choice at overlapping segments', () => {
  const route = (id: string, mode: ProjectedRoute['mode'], y: number): ProjectedRoute => ({
    key: id, target: { kind: 'transport', id }, name: id, mode, line: [[0, y], [100, y]],
  });
  const road = route('A-2', 'autovia', 10);
  const rail = route('AVE', 'alta-velocidad', 10);
  const other = route('A-3', 'autovia', 15);
  assert.deepEqual(routesAtPoint([road, rail, other], [55, 10], 2), [road, rail]);
  assert.deepEqual(routesAtPoint([road, rail, other], [55, 15], 2), [other]);
  assert.deepEqual(routesAtPoint([road], [55, 11], 640), []);
});

test('a clustered airport keeps its real anchor and reserves room for the visible square', () => {
  const [airport, port] = placeInfrastructureMarkers([
    { key: 'first', target: { kind: 'transport', id: 'airport' }, name: 'Airport', mode: 'aeropuerto', x: 200, y: 200 },
    { key: 'second', target: { kind: 'transport', id: 'port' }, name: 'Port', mode: 'puerto', x: 200, y: 200 },
  ], [{ x: 200, y: 200, radius: 19 }], { w: 400, h: 400 });
  assert.equal(airport.x, 200);
  assert.equal(port.x, 200);
  assert.ok(Math.hypot(airport.display.x - 200, airport.display.y - 200) >= 34);
  assert.ok(Math.hypot(port.display.x - airport.display.x, port.display.y - airport.display.y) >= 27);
});

test('company markers sharing a headquarters keep their square hit areas separate', () => {
  const headquarters = { x: 320, y: 240 };
  const companies = Array.from({ length: 17 }, (_, index) => ({ ...headquarters, id: 'empresa-' + index }));
  const markers = placeInfrastructureMarkers(companies, [{ ...headquarters, radius: 19 }], { w: 640, h: 480 }, 16, [35, 48, 65, 87, 108, 132]);
  assert.equal(markers.length, companies.length);
  for (const [index, marker] of markers.entries()) {
    assert.deepEqual({ x: marker.x, y: marker.y }, headquarters);
    assert.ok(markers.slice(index + 1).every(other =>
      Math.abs(other.display.x - marker.display.x) >= 23 || Math.abs(other.display.y - marker.display.y) >= 23));
  }
});
