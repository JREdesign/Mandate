import test from 'node:test';
import assert from 'node:assert/strict';
import { addMonths } from './calendar.ts';
import { advanceConstructionMonth, constructionOrders, proposeConstruction, setConstructionStatus, setFacilityOperation, setTransportOperation } from './construction.ts';
import { advanceTerritorialDay } from './economy/model.ts';
import { resolveResourceProfile } from './resources/model.ts';
import { latestResources } from './resources/history.ts';
import { SPAIN_TRANSPORT, routeKm, transportAccess, transportNetwork } from './transportInfrastructure.ts';
import { createInitialGameState } from './worldData.ts';
import type { GameState } from './types.ts';

const start = () => createInitialGameState('playing', 42);
const solar = { kind: 'fotovoltaica', capacity: 50, regionId: 'ES-ANDALUCIA', location: { lon: -5.7, lat: 37.4 } } as const;
const physical = (state: GameState) => state.territorialEconomy!.resources!;
function month(state: GameState) {
  const dated = { ...state, currentDate: addMonths(state.currentDate.slice(0, 7) + '-01', 1) };
  return advanceConstructionMonth(advanceTerritorialDay(dated, constructionOrders(dated)));
}

test('construction pays progressively, persists and commissions a compatible generator once', t => {
  let state = proposeConstruction(start(), solar);
  assert.equal(state.construction?.projects.length, 1);
  const id = state.construction!.projects[0].id;
  const initialFunds = state.nations['724'].treasury;
  assert.equal(resolveResourceProfile(physical(state))!.facilities[id], undefined);
  const first = month(state);
  const initial = first.construction!.projects[0];
  assert.ok(initial.progress > 0 && initial.progress < 1);
  assert.ok(initial.spent > 0);
  assert.ok(Math.abs(initialFunds - first.nations['724'].treasury - initial.spent) < 1e-8);
  assert.equal(advanceConstructionMonth(first), first);
  state = JSON.parse(JSON.stringify(first)) as GameState;
  for (let count = 0; count < 60 && state.construction!.projects[0].status !== 'finalizado'; count++) state = month(state);
  const completed = state.construction!.projects[0];
  assert.equal(completed.status, 'finalizado');
  assert.equal(completed.progress, 1);
  assert.ok(Math.abs(completed.cost - completed.spent) < 1e-8);
  assert.equal(resolveResourceProfile(physical(state))!.facilities[id].capacity, 50);
  assert.equal(physical(state).current.facilities[id].output, 0);
  state = month(state);
  assert.ok(physical(state).current.facilities[id].output > 0);
  const paused = month(setFacilityOperation(state, id, 'inactiva'));
  assert.equal(physical(paused).current.facilities[id].output, 0);
  t.diagnostic(JSON.stringify({ date: completed.due, usdMillions: completed.spent * 1000, generationMWh: physical(state).current.facilities[id].output }));
});

test('zero funding and suspensions preserve progress and never create debt', () => {
  const initial = proposeConstruction(start(), solar);
  const state = { ...initial, nations: { ...initial.nations, '724': { ...initial.nations['724'], treasury: 0 } } };
  const slowed = month(state);
  const project = slowed.construction!.projects[0];
  assert.equal(project.status, 'ralentizado');
  assert.equal(project.progress, 0);
  assert.equal(project.spent, 0);
  assert.equal(slowed.nations['724'].debtRatio, state.nations['724'].debtRatio);
  const suspended = setConstructionStatus(initial, project.id, 'suspendido');
  assert.equal(month(suspended).construction!.projects[0].progress, 0);
  const cancelled = setConstructionStatus(suspended, project.id, 'cancelado');
  assert.equal(setConstructionStatus(cancelled, project.id, 'planificado'), cancelled);
});

test('extraction requires a compatible deposit and consumes the reserve after commissioning', () => {
  const state = start();
  const profile = resolveResourceProfile(physical(state))!;
  const deposit = profile.deposits['recurso-caliza-morata'];
  const proposal = { kind: 'cantera', capacity: 100_000, regionId: deposit.regionId, location: deposit.location!, depositId: deposit.id } as const;
  assert.equal(proposeConstruction(state, { ...proposal, depositId: undefined }), state);
  let current = proposeConstruction(state, proposal);
  assert.notEqual(current, state);
  assert.equal(proposeConstruction(current, proposal), current);
  const id = current.construction!.projects[0].id;
  for (let i = 0; i < 50 && current.construction!.projects[0].status !== 'finalizado'; i++) current = month(current);
  assert.equal(current.construction?.projects[0].status, 'finalizado');
  const reserve = physical(current).reserves[deposit.id];
  const settlement = month(current);
  assert.ok(physical(settlement).current.facilities[id].output > 0);
  assert.ok(physical(settlement).reserves[deposit.id] < reserve);
});

test('transport routes measure distance and shutdown changes access without deleting the route', t => {
  const state = start();
  const roads = SPAIN_TRANSPORT.filter(asset => asset.kind === 'autovia');
  const rail = SPAIN_TRANSPORT.filter(asset => asset.kind === 'alta-velocidad');
  const startAccess = transportAccess(SPAIN_TRANSPORT, 'ES-EXTREMADURA');
  const closed = setTransportOperation(state, 'a5', 'inactiva');
  assert.ok(transportAccess(transportNetwork(closed.construction!.transport), 'ES-EXTREMADURA') < startAccess);
  assert.equal(transportNetwork(closed.construction!.transport).find(asset => asset.id === 'a5')!.status, 'inactiva');
  const points = [{ ...roads[0].points[0] }, { ...roads[0].points[0], lon: roads[0].points[0].lon + .19 }];
  const proposal = { transportKind: 'autovia', capacity: 0, points } as const;
  assert.equal(proposeConstruction(state, { ...proposal, points: points.slice(0, 1) }), state);
  let current = proposeConstruction(state, proposal);
  for (let i = 0; i < 70 && current.construction!.projects[0].status !== 'finalizado'; i++) current = month(current);
  assert.equal(current.construction!.projects[0].status, 'finalizado');
  assert.ok(transportAccess(transportNetwork(current.construction!.transport), points[0].regionId) >
    transportAccess(SPAIN_TRANSPORT, points[0].regionId));
  assert.ok(latestResources(physical(current)).power.production > 0);
  t.diagnostic(JSON.stringify({ roadsKm: roads.reduce((sum, asset) => sum + routeKm(asset.points), 0),
    railKm: rail.reduce((sum, asset) => sum + routeKm(asset.points), 0), ports: 5, airports: 5, builtKm: routeKm(points) }));
});
