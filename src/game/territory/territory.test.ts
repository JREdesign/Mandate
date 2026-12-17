import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction, aggregateConstructionPosition, evaluateConstruction, proposeConstruction } from '../construction';
import { settleBills } from '../finance/debt';
import { closeFinance } from '../finance/model';
import { ministryPlans, spendingSchedule, territorialBudgetLines } from '../finance/spending';
import { interiorRegions } from '../interior/security';
import { justiceInventory } from '../justice/inventory';
import { justiceCut } from '../justice/model';
import { newsReferenceDestination } from '../navigation';
import { sum } from '../policies';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { donorReferenceFloor, donorShareFloor, territorialBudget, territorialPostings } from './budget';
import { authorizeReinforcement, quoteReinforcement, removeTerritorialReinforcement, setTerritorialPriority } from './decisions';
import { territorialInitiativeReview, territorialObservations } from './initiatives';
import { deploymentWeight, territorialNeeds } from './needs';
import { nextTerritorialClose, territorialDecisionAvailable, territorialKey, type ReinforcementDraft } from './orders';
import { territorialMeasure } from './outcomes';
import { deployRoster, monthlyTransferShare } from './roster';

const regionId = 'ES-ANDALUCIA';
const court = { service: 'justicia/tribunales', regionId } as const;
const start = (seed = 42) => createInitialGameState('playing', seed);
const month = (state: GameState) => advanceEconomyAndConstruction({ ...state, currentDate: nextTerritorialClose(state.currentDate) });
const close = (state: GameState, date = nextTerritorialClose(state.currentDate)) => closeFinance({ ...state, currentDate: date });
const closeEnough = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
const proposal = (mode: ReinforcementDraft['mode'] = 'adicional', months: ReinforcementDraft['months'] = 3): ReinforcementDraft =>
  ({ ...court, mode, intensity: 'alta', months });
const rosterTotal = (record: Record<string, number>) => sum(Object.values(record));

test('necesidad, prioridad por servicio y capacidad ya en cartera determinan el reparto, sin mover plazas al guardar', () => {
  const opening = start();
  const baseline = territorialNeeds(opening, court.service).find(row => row.regionId === regionId)!;
  const before = opening.justice!.regions[regionId];
  const stressed = { ...opening, justice: { ...opening.justice!, regions: { ...opening.justice!.regions,
    [regionId]: { ...before, pending: before.pending * 3, civil: before.civil * 2 } } } };
  const need = territorialNeeds(stressed, court.service).find(row => row.regionId === regionId)!;
  assert.ok(deploymentWeight(stressed, court.service, need) > deploymentWeight(opening, court.service, baseline));
  const prioritised = setTerritorialPriority(stressed, court, 'muy prioritaria');
  assert.equal(prioritised.justice, stressed.justice);
  assert.ok(deploymentWeight(prioritised, court.service, need) > deploymentWeight(stressed, court.service, need));
  assert.equal(deploymentWeight(prioritised, 'justicia/prisiones', need), deploymentWeight(stressed, 'justicia/prisiones', need));
  const queued = proposeConstruction(stressed, { aggregate: 'juzgados', regionId, target: aggregateConstructionPosition(stressed, 'juzgados', undefined, regionId).target + 100 });
  const queuedNeed = territorialNeeds(queued, court.service).find(row => row.regionId === regionId)!;
  assert.ok(queuedNeed.pressure < need.pressure);
  assert.equal(queuedNeed.facts.find(fact => fact.label === 'Juzgados en cartera')?.value, 100);
  const a = close(opening), b = close(setTerritorialPriority(opening, court, 'muy prioritaria'));
  assert.ok(b.justice!.regions[regionId].judges > a.justice!.regions[regionId].judges);
  assert.equal(justiceCut(a)!.judges, justiceCut(b)!.judges);
  assert.equal(rosterTotal(Object.fromEntries(Object.entries(b.justice!.regions).map(([id, row]) => [id, row.judges]))), justiceCut(b)!.judges);
  const roster = [{ regionId: 'norte', present: 500, weight: 1 }, { regionId: 'sur', present: 500, weight: 4 }];
  const moved = deployRoster(roster, 1_000, 10, 10);
  assert.deepEqual(deployRoster([...roster].reverse(), 1_000, 10, 10), moved);
  assert.equal(rosterTotal(moved), 1_000);
  assert.ok(moved.sur > 500 && moved.sur <= 510 + Math.floor(1000 * monthlyTransferShare));
});

test('la obra local compromete y entrega una vez, en su región y dentro del objetivo nacional de las tres carteras', () => {
  let state = start(31);
  const works = [['red-secundaria', 4], ['parques', 1], ['prisiones', 1]] as const;
  const positions = works.map(([id, volume]) => {
    const local = aggregateConstructionPosition(state, id, undefined, regionId);
    const national = aggregateConstructionPosition(state, id);
    const draft = { aggregate: id, target: local.target + volume, regionId };
    const quote = evaluateConstruction(state, draft);
    assert.ok(quote.project && quote.project.ministry !== 'industria');
    assert.deepEqual(quote.project.aggregate?.allocations, [{ regionId, amount: volume }]);
    assert.deepEqual(quote.work?.fronts.map(front => front.regionId), [regionId]);
    state = proposeConstruction(state, draft);
    assert.equal(proposeConstruction(state, draft), state);
    assert.equal(aggregateConstructionPosition(state, id, undefined, regionId).committed, volume);
    assert.equal(aggregateConstructionPosition(state, id).target, national.existing + volume);
    assert.equal(aggregateConstructionPosition(state, id).existing, national.existing);
    return { id, local, national, volume, project: quote.project.id };
  });
  const places = justiceInventory(state)[regionId].places;
  for (let i = 0; i < 48 && positions.some(p => state.construction?.projects.find(project => project.id === p.project)?.status !== 'finalizado'); i++) state = month(state);
  for (const { id, local, national, volume, project } of positions) {
    assert.equal(state.construction?.projects.find(row => row.id === project)?.status, 'finalizado');
    assert.equal(aggregateConstructionPosition(state, id, undefined, regionId).existing, local.existing + volume);
    assert.equal(aggregateConstructionPosition(state, id).existing, national.existing + volume);
    assert.equal(aggregateConstructionPosition(state, id).committed, 0);
  }
  assert.ok(justiceInventory(state)[regionId].places > places);
});

test('compra adicional: la previsión es pura, el pago se anota una vez y la cobertura cambia después del cierre', () => {
  const opening = start(19), draft = proposal();
  const before = serializeCampaign(opening), forecast = quoteReinforcement(opening, draft)!;
  assert.ok(forecast.canAssign && forecast.paid > 0 && forecast.after!.value > forecast.before!.value);
  assert.equal(serializeCampaign(opening), before);
  const authorised = authorizeReinforcement(opening, draft);
  assert.equal(authorised.finance, opening.finance);
  assert.equal(authorised.justice, opening.justice);
  assert.equal(authorised.territorialManagement?.reinforcements.length, 1);
  const baseline = close(opening), funded = close(authorised);
  const rows = funded.finance!.entries.filter(row => row.date === funded.currentDate && row.territorialPurchase === 'adicional');
  assert.equal(rows.length, 1);
  assert.equal(rows[0].region, regionId);
  assert.equal(rows[0].ref, territorialKey(court) + '/' + funded.currentDate);
  closeEnough(rows[0].amount, forecast.paid);
  closeEnough(baseline.finance!.current.cash - funded.finance!.current.cash, rows[0].amount);
  closeEnough(funded.finance!.monthly.at(-1)!.paidLines!['justicia/' + rows[0].item],
    baseline.finance!.monthly.at(-1)!.paidLines!['justicia/' + rows[0].item] + rows[0].amount);
  assert.ok(territorialMeasure(funded, court)!.value > territorialMeasure(baseline, court)!.value);
  assert.equal(closeFinance(funded), funded);
  const broke = { ...opening, finance: { ...opening.finance!, automatic: false }, nations: { ...opening.nations,
    [opening.playerNationId]: { ...opening.nations[opening.playerNationId], treasury: 0 } } };
  const optional = { kind: 'gasto', amount: 1, item: rows[0].item, ministry: 'justicia', region: regionId, territorialPurchase: 'adicional' } as const;
  const noPurchase = settleBills(broke, [optional]);
  assert.ok(noPurchase.finance!.entries.every(row => row.item !== optional.item));
  assert.ok(noPurchase.finance!.pending.every(row => row.item !== optional.item));
});

test('redistribuir conserva el presupuesto y limita las pérdidas de los territorios de origen', () => {
  const opening = start();
  const draft = proposal('redistribucion');
  const prepared = authorizeReinforcement(opening, draft);
  const currentDate = nextTerritorialClose(opening.currentDate);
  const scenario = { ...prepared, currentDate };
  const line = territorialBudgetLines(ministryPlans(scenario))[court.service]!;
  const rows = territorialBudget(scenario, court.service, line, currentDate);
  const quote = quoteReinforcement(opening, draft)!;
  assert.ok(quote.redistributed > 0 && quote.donors.length > 0);
  closeEnough(sum(quote.donors.map(row => -row.redistributed)), quote.redistributed);
  closeEnough(sum(rows.map(row => row.redistributed)), 0);
  closeEnough(sum(territorialPostings(court.service, line.item, rows).map(row => row.amount)), line.executable);
  for (const row of rows.filter(row => row.redistributed < 0)) {
    assert.ok(row.ordinary + row.redistributed >= Math.max(row.ordinary * donorShareFloor, row.base * donorReferenceFloor) - 1e-10);
  }
  const ordinary = close(opening), local = close(prepared), donor = quote.donors[0];
  assert.ok(territorialMeasure(local, court)!.value > territorialMeasure(ordinary, court)!.value);
  assert.ok(territorialMeasure(local, { ...court, regionId: donor.regionId })!.value < territorialMeasure(ordinary, { ...court, regionId: donor.regionId })!.value);
  closeEnough(ordinary.finance!.monthly.at(-1)!.planned.justicia, local.finance!.monthly.at(-1)!.planned.justicia);
  closeEnough(ordinary.finance!.current.cash, local.finance!.current.cash);
  assert.ok(local.finance!.entries.every(row => row.territorialPurchase !== 'adicional'));
  assert.ok(spendingSchedule(scenario).lines.every(row => row.territorialPurchase !== 'adicional'));
});

test('autoridad, retirada y vencimiento usan el mismo ámbito y no crean series de asignaciones', () => {
  const state = start();
  const region = { id: regionId, nationId: state.playerNationId };
  const province = { id: 'TEST-PROVINCE', parentRegionId: regionId, nationId: state.playerNationId };
  const geography = { cities: [], regions: { [regionId]: region, [province.id]: province }, locate: () => undefined,
    foreignLand: () => false } as unknown as TransportGeography;
  const lost = { ...state, regionControllers: { [province.id]: '250' } };
  assert.equal(territorialDecisionAvailable(lost, regionId, geography), false);
  assert.equal(authorizeReinforcement(lost, proposal(), geography), lost);
  assert.equal(setTerritorialPriority(lost, court, 'prioritaria', geography), lost);
  const work = { aggregate: 'juzgados', target: 2000, regionId } as const;
  assert.equal(proposeConstruction(lost, work, geography), lost);
  const authorised = authorizeReinforcement(state, proposal());
  const first = close(authorised);
  const stopped = removeTerritorialReinforcement(first, court);
  assert.ok(stopped.territorialManagement?.reinforcements.length === 0);
  const afterStop = close(stopped);
  const key = territorialKey(court) + '/' + first.currentDate;
  assert.ok(!afterStop.finance!.entries.some(row => row.territorialPurchase === 'adicional' && row.ref === key && row.date === afterStop.currentDate));
  let expired = first;
  for (let i = 0; i < 3; i++) expired = close(expired);
  assert.equal(expired.territorialManagement?.reinforcements.length, 0);
  assert.equal(expired.currentDate, addMonths(first.currentDate, 3));
  assert.ok(!expired.finance!.entries.some(row => row.territorialPurchase === 'adicional' && row.date === expired.currentDate));
  const deviation = (s: GameState) => s.justice?.localDelivery?.[court.service]?.[regionId] ?? 0;
  assert.ok(deviation(afterStop) < deviation(first) && deviation(afterStop) >= 0);
});

test('referencia e iniciativa leen las necesidades existentes; el refuerzo cruza el cierre en ambos modos', () => {
  const opening = start(), frozen = authorizeReinforcement({ ...opening, currentDate: '2027-01-30' }, proposal());
  const record = serializeCampaign(frozen);
  const slow = advanceRealTimeMinutes(frozen, 3 * 1440).nextState;
  let fast = deserializeCampaign(record);
  while (fast.currentDate < '2027-02-02') fast = advanceFastForwardTick(fast, '2027-02-02', 'week').nextState;
  assert.deepEqual(fast.territorialManagement, slow.territorialManagement);
  const compact = <T>(value: T): T => JSON.parse(JSON.stringify(value));
  for (const field of ['territorialManagement', 'finance', 'interior', 'justice', 'transport'] as const) {
    assert.deepEqual(compact(fast[field]), compact(slow[field]));
    assert.deepEqual(deserializeCampaign(serializeCampaign(slow))[field], compact(slow[field]));
  }
  const police = interiorRegions(slow)[regionId];
  assert.ok(police.officers > 0);
  const state = { ...slow, justice: { ...slow.justice!, regions: {
    ...slow.justice!.regions, [regionId]: { ...slow.justice!.regions[regionId], days: 700 },
  } } };
  assert.equal(territorialInitiativeReview(state, court), 'en ejecución');
  const notPaid = { ...state, finance: { ...state.finance!, entries: [] } };
  const observation = territorialObservations(notPaid, 'justicia').find(row => row.situationId.endsWith(territorialKey(court)));
  assert.equal(observation?.action.kind, 'reference');
  if (observation?.action.kind === 'reference') assert.deepEqual(newsReferenceDestination(notPaid, observation.action.reference), { territorial: court });
});
