import test from 'node:test';
import assert from 'node:assert/strict';
import { addMonths } from './calendar.ts';
import { advanceConstructionMonth, advanceEconomyAndConstruction, evaluateConstruction, proposeConstruction, setConstructionStatus, setFacilityOperation, setTransportOperation } from './construction.ts';
import { resolveResourceProfile, simulateResourceMonth } from './resources/model.ts';
import { latestResources } from './resources/history.ts';
import { SPAIN_TRANSPORT, routeKm, transportNetwork } from './transportInfrastructure.ts';
import { transportAccess } from './transportNetwork.ts';
import { routeOptions } from './transportGeography.ts';
import { testTransportGeography } from './transportTestAtlas.ts';
import { createInitialGameState } from './worldData.ts';
import type { GameState } from './types.ts';

const start = () => createInitialGameState('playing', 42);
const solar = { kind: 'fotovoltaica', capacity: 50, regionId: 'ES-ANDALUCIA', location: { lon: -5.7, lat: 37.4 } } as const;
const physical = (state: GameState) => state.territorialEconomy!.resources!;
function month(state: GameState) {
  const dated = { ...state, currentDate: addMonths(state.currentDate.slice(0, 7) + '-01', 1) };
  return advanceEconomyAndConstruction(dated);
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
  const fiscal = first.enterprises!.history.monthly.at(-1)!.fiscal;
  const booked = first.finance!.monthly[0];
  assert.equal(fiscal.tax, booked.sources.sociedades);
  assert.ok(Math.abs(booked.lines['industria/Obras'] - initial.spent) < 1e-8);
  assert.ok(Math.abs(initialFunds + booked.receipts - booked.payments - first.nations['724'].treasury) < 1e-8);
  assert.equal(advanceConstructionMonth(first), first);
  assert.ok(initial.settlement?.used.inputs.aridos);
  assert.equal(initial.settlement?.used.inputs.aridos, initial.spent * 340_000);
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

test('scarce copper is assigned at most once and other inputs are consumed in the executable ratio', () => {
  const state = start();
  const resources = physical(state);
  const economy = state.territorialEconomy!;
  const profile = resolveResourceProfile(resources)!;
  const request = { regionId: solar.regionId, sector: 'construccion', use: 'industry',
    electricity: 100, inputs: { aridos: 2_500, cobre: 100_000_000 } } as const;
  const period = { from: state.currentDate, to: addMonths(state.currentDate, 1), seed: state.civic.seed, technology: state.nations['724'].technology };
  const one = simulateResourceMonth(profile, resources, economy.regions, { ...period, constructionOrders: [{ ...request, projectId: 'primera' }] });
  const both = simulateResourceMonth(profile, resources, economy.regions, { ...period, constructionOrders: [
    { ...request, projectId: 'primera' }, { ...request, projectId: 'segunda' },
  ] });
  const delivered = both.current.constructionSupply;
  assert.ok(delivered.primera > 0 && delivered.primera < 1);
  assert.ok(delivered.segunda < 1e-12);
  assert.equal(delivered.primera, one.current.constructionSupply.primera);
  assert.ok(Math.abs((both.current.constructionMaterials[request.regionId] ?? 0) - 2_500 * delivered.primera) < 1e-8);
});

test('construction assessment exposes the two supply constraints without changing the limiting rate', () => {
  const state = structuredClone(start());
  const record = latestResources(physical(state));
  const copper = record.materials.cobre;
  assert.ok(copper);
  for (const id of ['aridos', 'derivados'] as const) {
    const balance = record.materials[id];
    if (balance) Object.assign(balance, { unused: 1e10, exports: 0 });
  }
  Object.assign(copper, { unused: 0, exports: 0, imports: 0, demand: 100, served: 72 });
  Object.assign(record.power, { unused: 0, exports: 0, imports: 0, demand: 100, served: 45 });
  const first = evaluateConstruction(state, solar);
  assert.ok(first.work);
  assert.deepEqual(first.work.supply, { from: record.from, to: record.to, materials: .72, electricity: .45 });
  assert.equal(first.work.materialSupply, .45);
  const unservedRate = Math.min(...first.work.fronts.map(front => front.rate));
  assert.ok(unservedRate > 0);
  assert.equal(first.work.rate, unservedRate * .45);

  record.power.served = 100;
  const second = evaluateConstruction(state, solar);
  assert.ok(second.work);
  assert.equal(second.work.supply?.electricity, 1);
  assert.equal(second.work.materialSupply, .72);
  assert.equal(second.work.rate, unservedRate * .72);
});

test('zero funding and suspensions preserve progress and never create debt', () => {
  const initial = proposeConstruction(start(), solar);
  const state = { ...initial, nations: { ...initial.nations, '724': { ...initial.nations['724'], treasury: 0 } } };
  const slowed = month(state);
  const project = slowed.construction!.projects[0];
  assert.equal(project.status, 'ralentizado');
  assert.equal(project.progress, 0);
  assert.equal(project.spent, 0);
  assert.equal(project.due, undefined);
  assert.equal(project.settlement?.used.electricity, 0);
  assert.equal(slowed.finance!.monthly[0].lines['industria/Obras'], undefined);
  assert.equal(slowed.nations['724'].debtRatio, slowed.finance!.current.debt * 100 / slowed.finance!.current.nominal);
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
  const geography = testTransportGeography();
  const options = routeOptions(state, geography, 'autovia');
  const points = ['zaragoza', 'huesca'].map(id => options.anchors.find(item => item.point.node?.id === id)!.point);
  const proposal = { transportKind: 'autovia', capacity: 0, points } as const;
  assert.equal(proposeConstruction(state, { ...proposal, points: points.slice(0, 1) }, geography), state);
  assert.equal(proposeConstruction(state, { ...proposal, points: [points[0], { ...points[1], node: undefined }] }, geography), state);
  const assessment = evaluateConstruction(state, proposal, geography);
  assert.ok(assessment.project && assessment.demand?.passenger);
  let current = proposeConstruction(state, proposal, geography);
  assert.equal(proposeConstruction(current, proposal, geography), current);
  assert.equal(transportAccess(transportNetwork(current.construction?.transport), points[0].regionId),
    transportAccess(SPAIN_TRANSPORT, points[0].regionId));
  for (let i = 0; i < 70 && current.construction!.projects[0].status !== 'finalizado'; i++) current = month(current);
  assert.equal(current.construction!.projects[0].status, 'finalizado');
  assert.ok(transportAccess(transportNetwork(current.construction!.transport), points[0].regionId) >
    transportAccess(SPAIN_TRANSPORT, points[0].regionId));
  assert.ok(latestResources(physical(current)).power.production > 0);
  assert.deepEqual(JSON.parse(JSON.stringify(current)).construction.transport, current.construction!.transport,
    'el guardado conserva kilómetros, zonas y nodos de la obra');
  t.diagnostic(JSON.stringify({ roadsKm: roads.reduce((sum, asset) => sum + routeKm(asset.points), 0),
    railKm: rail.reduce((sum, asset) => sum + routeKm(asset.points), 0), ports: 5, airports: 5, builtKm: routeKm(points) }));
});
