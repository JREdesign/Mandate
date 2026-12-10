import test from 'node:test';
import assert from 'node:assert/strict';
import { addMonths } from './calendar';
import { corridorQuote, evaluateConstruction, proposeConstruction, setConstructionStatus } from './construction';
import { planConstructionMonth, projectRegionShares } from './constructionWork';
import { ACTIVITY_BY_ID } from './economy/activities';
import { linkAnchor, routeOptions } from './transportGeography';
import { distanceKm, routeKm, transportNetwork, type TransportAsset, type TransportPoint } from './transportInfrastructure';
import { buildTransportGraph, corridorConnection, corridorDemand, nodeKey, transportAccessibility } from './transportNetwork';
import { testTransportGeography } from './transportTestAtlas';
import { createInitialGameState } from './worldData';
import type { GameState } from './types';

const start = () => createInitialGameState('playing', 42);
const geography = testTransportGeography;
const city = (state: GameState, id: string) => routeOptions(state, geography(), 'autovia').anchors.find(anchor => anchor.point.node?.id === id)!.point;
const roadProposal = (state: GameState, a: string, b: string) => ({ transportKind: 'autovia' as const, capacity: 0, points: [city(state, a), city(state, b)] });
const road = (id: string, points: TransportPoint[]): TransportAsset & { kind: 'autovia' } =>
  ({ id, kind: 'autovia', name: id, points, capacity: routeKm(points), condition: 1, level: 3, status: 'operativa' });

test('only explicit compatible nodes connect routes that cross or share a region', () => {
  const state = start();
  const madrid = city(state, 'madrid'), toledo = city(state, 'toledo'), cuenca = city(state, 'cuenca');
  const albacete = city(state, 'albacete');
  const a = road('a', [madrid, albacete]);
  const b = road('b', [toledo, cuenca]);
  const disconnected = buildTransportGraph([a, b], 'autovia');
  assert.equal(corridorConnection(disconnected, madrid, toledo).hours, undefined);
  assert.equal(corridorConnection(buildTransportGraph([a, { ...b, kind: 'alta-velocidad', points: [madrid, cuenca] }], 'autovia'),
    madrid, cuenca).hours, undefined);
  const point = linkAnchor(state, geography(), a, 0, .4)!.point;
  const joined = road('branch', [toledo, point]);
  const graph = buildTransportGraph([a, b, joined], 'autovia');
  const full = corridorConnection(graph, madrid, albacete);
  assert.ok(corridorConnection(graph, madrid, toledo).hours);
  assert.ok(Math.abs(full.hours! - corridorConnection(disconnected, madrid, albacete).hours!) < 1e-8);
  assert.equal(a.capacity, routeKm(a.points));
  assert.equal(a.points.length, 2);
  assert.ok(graph.paths(nodeKey(madrid.node!)).has(nodeKey(point.node!)));
  assert.equal(corridorConnection(buildTransportGraph([{ ...a, status: 'inactiva' }, b, joined], 'autovia'), madrid, toledo).hours, undefined);
});

test('atlas checks sea, borders, territorial control, incompatible links and overlapping projects', () => {
  const state = start();
  assert.match(evaluateConstruction(state, roadProposal(state, 'valencia', 'palma'), geography()).error!, /mar abierto/);
  assert.match(evaluateConstruction(state, roadProposal(state, 'badajoz', 'ourense'), geography()).error!, /territorio no autorizado/);
  const valid = roadProposal(state, 'murcia', 'almeria');
  const assessment = evaluateConstruction(state, valid, geography());
  assert.ok(assessment.project);
  const onlyEndpointsElsewhere = roadProposal(state, 'almeria', 'alicante');
  assert.match(evaluateConstruction({ ...state, regionControllers: { 'ES-P-30': '250' } }, onlyEndpointsElsewhere, geography()).error!,
    /fuera de tu control|mar abierto/);
  const mixed = transportNetwork().find(asset => asset.id === 'ave-norte')!;
  const linked = linkAnchor(state, geography(), mixed, 0, .5)!.point;
  const invalid = { ...valid, points: [city(state, 'madrid'), linked] };
  assert.match(evaluateConstruction(state, invalid, geography()).error!, /no es compatible/);
  assert.match(evaluateConstruction(state, { ...valid, points: [valid.points[0], valid.points[0], valid.points[1]] }, geography()).error!, /dos veces/);
  const newState = proposeConstruction(state, valid, geography());
  assert.match(evaluateConstruction(newState, valid, geography()).error!, /solapa/);
});

test('multi-region work and funding are explicit shared reservations', () => {
  const state = start();
  const geo = geography();
  const proposal = { ...roadProposal(state, 'murcia', 'almeria'), transportKind: 'alta-velocidad' as const };
  const { project, work } = evaluateConstruction(state, proposal, geo);
  assert.ok(project && work);
  const shares = projectRegionShares(project);
  assert.equal(shares.length, 2);
  assert.ok(shares.every(item => item.share > .1 && item.share < .9));
  assert.ok(Math.abs(shares.reduce((sum, item) => sum + item.share, 0) - 1) < 1e-9);
  const shortened = corridorQuote('alta-velocidad', [proposal.points[0], { ...proposal.points[1], lon: -1.5, lat: 37.7 }]);
  assert.ok(project.cost > shortened.cost && project.months > shortened.months && project.workVolume! > shortened.volume);
  const vacancy = { ...state, civic: { ...state.civic, cabinet: { ...state.civic.cabinet, transporte: '' } } };
  assert.ok(evaluateConstruction(vacancy, proposal, geo).work!.rate < work.rate);
  const planned = proposeConstruction(state, proposal, geo);
  const dated = { ...planned, currentDate: addMonths(state.currentDate, 1) };
  const actual = planConstructionMonth(dated);
  assert.deepEqual(actual.orders.map(item => item.regionId), shares.map(item => item.regionId));
  assert.ok(Math.abs(actual.orders[0].electricity / actual.orders[1].electricity - shares[0].share / shares[1].share) < 1e-12);
  const constrained = structuredClone(dated);
  for (const { regionId } of shares) for (const [id, activity] of Object.entries(constrained.territorialEconomy!.regions[regionId].activities)) {
    if (ACTIVITY_BY_ID[id].sector === 'construccion') for (const gradeRow of activity.staff) gradeRow[2] = 4;
  }
  const first = constrained.construction!.projects[0];
  const before = planConstructionMonth(constrained).allocations[0];
  assert.ok(before.work > 0 && before.work < actual.allocations[0].work);
  constrained.construction!.projects.push({ ...first, id: 'obra-2' });
  const competing = planConstructionMonth(constrained).allocations;
  assert.ok(competing[1].work < before.work * .001, 'la segunda obra no usa nuevamente la cualificación asignada');
  const released = planConstructionMonth(setConstructionStatus(constrained, first.id, 'suspendido')).allocations;
  assert.equal(released[0].work, before.work, 'la suspensión libera la cuadrilla');
});

test('the demand estimate counts each useful pair once and gives negligible returns to redundancy', () => {
  const state = start();
  const madrid = city(state, 'madrid'), toledo = city(state, 'toledo'), cuenca = city(state, 'cuenca');
  const local = road('local', [madrid, toledo]);
  const newLine = road('new', [toledo, cuenca]);
  assert.ok(corridorDemand([local], newLine).passenger > 0);
  const identical = road('parallel', newLine.points);
  assert.equal(corridorDemand([local, newLine], identical).passenger, 0);
  assert.deepEqual(transportAccessibility([local, newLine]), transportAccessibility([local, newLine, identical]));
  const railAccess = transportAccessibility([{ ...newLine, kind: 'alta-velocidad' }]);
  assert.ok(railAccess[toledo.regionId].passenger > 0);
  assert.equal(railAccess[toledo.regionId].freight, 0);
  assert.ok(distanceKm(madrid, toledo) > 0);
});
