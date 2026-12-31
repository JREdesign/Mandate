import assert from 'node:assert/strict';
import { acknowledgeCriticalNotice, pendingCriticalNotice } from './interruptions';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { addMonths, daysBetween } from './calendar.ts';
import { proposeBill, castPlenaryVote, acknowledgeVote } from './legislation.ts';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep } from './simulation.ts';
import { buildWorldRegionsAtlas, setTerritorialController } from './regions.ts';
import { createInitialGameState, initialTerritorialEconomy } from './worldData.ts';
import { deserializeCampaign, loadCampaign, saveCampaign, serializeCampaign } from '../utils/storage.ts';
import { proposeConstruction } from './construction.ts';
import { latestEconomy, perCapita, unemploymentRate } from './economy/accounts.ts';
import { ACTIVITIES } from './economy/activities.ts';
import { populationSize, transferInternalResidents, evolvePopulation, trainWorkers } from './economy/demography.ts';
import { count, employment, matchWorkers, staffingRatio, vacancies } from './economy/labor.ts';
import { addDemandImpulse, advanceTerritorialDay, applyMaterialPolicy } from './economy/model.ts';
import { evolveProduction, realValueAdded, type ProductionConditions } from './economy/production.ts';
import { hiringNeedsBySector, shortageByGrade } from './economy/queries.ts';
import { ECONOMIC_SECTORS, GRADES, type ActivityState, type Counts } from './economy/types.ts';
import type { GameState, TimeAdvanceStep } from './types.ts';

const start = () => createInitialGameState('playing', 42);
const tolerance = (actual: number, expected: number, epsilon = 1e-8) =>
  assert.ok(Math.abs(actual - expected) < epsilon, `${actual} ≠ ${expected}`);

function checkAccounts(state: GameState) {
  const economy = state.territorialEconomy!;
  const figures = latestEconomy(economy);
  const player = state.nations[state.playerNationId];
  const regions = Object.values(figures.regions);
  assert.equal(regions.length, 19);
  assert.equal(figures.national.population, count(regions.map(region => region.population)));
  tolerance(player.population * 1_000_000, figures.national.population, 1e-6);
  assert.equal(player.gdp, count(regions.map(region => region.nominalGdp)));
  assert.equal(figures.national.flows.internalArrivals, figures.national.flows.internalDepartures);
  for (const [id, region] of Object.entries(economy.regions)) {
    const row = figures.regions[id];
    const active = count(row.active);
    const occupied = count(row.employed);
    assert.ok(occupied <= active && active <= row.workingAge && row.workingAge <= row.population);
    assert.equal(row.population, populationSize(region.population));
    assert.ok(row.nominalGdp > 0 && row.realGdp > 0);
    const activities = Object.values(region.activities);
    assert.equal(occupied, count(activities.map(activity => count(employment(activity)))));
    tolerance(row.realGdp, count(activities.map(realValueAdded)) * (1 + economy.productTaxRate));
    assert.ok(Number.isFinite(row.growth) && row.development >= 0 && row.development <= 100);
    assert.ok(row.employed.every((workers, grade) => workers <= row.active[grade] && workers >= 0));
    for (const activity of activities) {
      assert.ok([activity.capacity, activity.demand, activity.productivity, ...activity.jobs].every(value => Number.isFinite(value) && value >= 0));
      for (const grade of GRADES) assert.ok(activity.staff[grade].slice(0, grade).every(workers => workers === 0));
      assert.ok(vacancies(activity).every(value => Number.isInteger(value) && value >= 0));
    }
  }
}

function advanceTo(state: GameState, date: string, method: 'daily' | 'normal' | TimeAdvanceStep = 'daily'): GameState {
  let iterations = 0;
  const maxIterations = daysBetween(state.currentDate, date) * 2 + 20;
  while (state.currentDate < date) {
    assert.ok(!state.campaignEnd, 'La campaña del ensayo terminó por sentencia el ' + state.currentDate);
    if (++iterations > maxIterations) throw new Error('El reloj no llega al objetivo de la prueba');
    if (state.civic.plenary.queue.length) state = castPlenaryVote(state, state.civic.plenary.queue[0]);
    if (state.civic.plenary.result) state = acknowledgeVote(state, state.civic.plenary.result.id);
    for (let notice = pendingCriticalNotice(state); notice; notice = pendingCriticalNotice(state)) state = acknowledgeCriticalNotice(state, notice.id);
    if (method === 'daily') state = simulateSingleDayStep(state, 480).nextState;
    else if (method === 'normal') state = advanceRealTimeMinutes(state, 1440).nextState;
    else state = advanceFastForwardTick(state, date, method).nextState;
  }
  return state;
}

test('construction follows the same monthly ledger in daily and accelerated modes', () => {
  const campaign = proposeConstruction(start(), { kind: 'eolica', capacity: 50, regionId: 'ES-ANDALUCIA',
    location: { lon: -4.58, lat: 37.36 } });
  const normal = advanceTo(campaign, '2027-04-01', 'daily');
  const fast = advanceTo(campaign, '2027-04-01', 'month');
  assert.ok(normal.construction!.projects[0].spent > 0);
  assert.deepEqual(normal.construction, fast.construction);
  tolerance(normal.nations['724'].treasury, fast.nations['724'].treasury);
});

test('territorial starting accounts reconcile with the atlas, national aggregates and official reference totals', () => {
  const state = start();
  checkAccounts(state);
  const e = state.territorialEconomy!;
  const atlas = buildWorldRegionsAtlas(JSON.parse(readFileSync(new URL('../../public/world-regions-10m.topo.json', import.meta.url), 'utf8')));
  for (const id of Object.keys(e.regions)) assert.equal(atlas.regionsById[id].nationId, state.playerNationId);
  assert.equal(Object.keys(e.regions).length, atlas.regionsByOriginalNation['724'].length);
  assert.equal(latestEconomy(e).national.population, 49_618_622);
  tolerance(state.nations['724'].gdp, 1750);
  const reference = initialTerritorialEconomy(state.nations['724'], state.currentDate, state.civic.seed)!;
  for (const [id, row] of Object.entries(e.history.initial.regions)) {
    const prior = reference.history.initial.regions[id];
    assert.deepEqual(row.active, prior.active);
    assert.deepEqual(row.employed, prior.employed);
    for (const sector of ECONOMIC_SECTORS) tolerance(row.sectors[sector].realValueAdded, prior.sectors[sector].realValueAdded);
  }
  assert.ok(count(e.history.initial.national.vacancies) > 0);
  assert.deepEqual(e.resources!.facilities, reference.resources!.facilities);
  assert.deepEqual(e.resources!.reserves, reference.resources!.reserves);
  assert.deepEqual(e.resources!.renewableStocks, reference.resources!.renewableStocks);
  for (const history of [e.history, e.resources!.history, state.exchange!.history, state.finance!]) {
    assert.equal(history.monthly.length + history.annual.length, 0);
  }
  assert.equal(state.exchange!.products.length, 0);
  assert.equal(state.finance!.entries.length, 0);
  assert.equal(new Set(ACTIVITIES.map(activity => activity.id)).size, ACTIVITIES.length);
  assert.equal(new Set(ACTIVITIES.map(activity => activity.sector)).size, ECONOMIC_SECTORS.length);
  const transfer = Object.values(atlas.territorialUnits).find(region => region.nationId !== '724')!;
  const occupied = setTerritorialController(state, atlas, transfer.id, state.playerNationId);
  assert.equal(occupied.territorialEconomy, e);
  assert.equal(Object.keys(occupied.territorialEconomy!.regions).length, 19);
  assert.notDeepEqual(e.regions['ES-ISLAS_BALEARES'].activities, e.regions['ES-PAIS_VASCO'].activities);
});

test('qualifications constrain production and allow simultaneous unemployment and skilled vacancies', () => {
  const activity: ActivityState = { capacity: 1.1, demand: 1, productivity: 1, jobs: [80, 20, 20],
    staff: [[80, 0, 0], [0, 20, 0], [0, 0, 20]], workersPerUnit: 120, growth: 0, idleMonths: 0 };
  const full = matchWorkers([80, 20, 20], { plant: activity }).plant;
  const scarce = matchWorkers([140, 10, 5], { plant: activity }).plant;
  assert.ok(vacancies(scarce)[2] > 0);
  assert.ok(140 - employment(scarce)[0] > 0);
  assert.equal(scarce.staff[2][0], 0);
  assert.equal(scarce.staff[2][1], 0);
  assert.ok(staffingRatio(scarce) < staffingRatio(full));
  assert.ok(realValueAdded(scarce) < realValueAdded(full));
  const alternative: ActivityState = { ...activity, jobs: [10, 0, 0], staff: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] };
  assert.ok(matchWorkers([0, 0, 10], { shop: alternative }).shop.staff[0][2] > 0);
});

test('migration conserves internal population and skills and external flows change the resident total', () => {
  const { regions } = start().territorialEconomy!;
  const origin = regions['ES-CATALUNA'];
  const destination = regions['ES-ARAGON'];
  const [from, to] = transferInternalResidents(origin, destination, 1000);
  assert.equal(populationSize(from.population) + populationSize(to.population), populationSize(origin.population) + populationSize(destination.population));
  for (const grade of GRADES) assert.equal(from.active[grade] + to.active[grade], origin.active[grade] + destination.active[grade]);
  assert.equal(from.flows.internalDepartures, to.flows.internalArrivals);
  assert.equal(from.flows.internalDepartures, 1000);
  const changed = evolvePopulation(origin, .3, 0);
  const flows = changed.flows;
  assert.equal(populationSize(changed.population) - populationSize(origin.population), flows.births - flows.deaths + flows.immigration - flows.emigration);
  assert.ok(flows.immigration > 0 && flows.emigration > 0 && flows.births > 0 && flows.deaths > 0);
  assert.ok(count(changed.active) - count(origin.active) !== flows.immigration);
  assert.equal(count(trainWorkers(origin.active, 2)), count(origin.active));
  assert.ok(trainWorkers(origin.active, 2)[2] > trainWorkers(origin.active, 0)[2]);
});

test('activities expand or shrink as demand changes and favorable conditions allow a new activity', () => {
  const seed = start().territorialEconomy!.regions['ES-COMUNIDAD_DE_MADRI'];
  const region = { ...seed, active: [200_000, 200_000, 250_000] as Counts, activities: { software: {
    capacity: 1, demand: .95, productivity: 1, workersPerUnit: 100, jobs: [10, 30, 55] as Counts,
    staff: [[10, 0, 0], [0, 30, 0], [0, 0, 55]] as ActivityState['staff'], growth: 0, idleMonths: 0,
  } } };
  const conditions: ProductionConditions = { technology: 90, trend: 3, demandImpulse: 2, sectorImpulses: {},
    support: {}, research: 1, laborCost: 0, workingHours: 0, populationChange: .5 };
  const upward = evolveProduction(region, conditions, 12);
  const downward = evolveProduction(region, { ...conditions, demandImpulse: -7, laborCost: 3 }, 12);
  assert.ok(upward.software.demand > region.activities.software.demand);
  assert.ok(downward.software.demand < region.activities.software.demand);
  assert.ok(realValueAdded(upward.software) > realValueAdded(downward.software));
  assert.ok(Object.keys(upward).length > Object.keys(region.activities).length);
  assert.equal(Object.keys(downward).length, Object.keys(region.activities).length);
});

test('prices and effective policies have distinct effects on nominal and real activity', () => {
  const state = start();
  const nextDate = addMonths(state.currentDate, 1);
  const deflate = (inflation: number) => advanceTerritorialDay({ ...state, currentDate: nextDate,
    nations: { ...state.nations, '724': { ...state.nations['724'], inflation } } });
  const slowPrices = deflate(0);
  const risingPrices = deflate(12);
  const slow = latestEconomy(slowPrices.territorialEconomy!).national;
  const rising = latestEconomy(risingPrices.territorialEconomy!).national;
  assert.equal(slow.realGdp, rising.realGdp);
  assert.equal(slow.growth, rising.growth);
  assert.ok(rising.nominalGdp > slow.nominalGdp);
  assert.equal(advanceTerritorialDay(risingPrices), risingPrices);
  const priceShock = advanceTerritorialDay({ ...state, currentDate: nextDate,
    territorialEconomy: { ...state.territorialEconomy!, priceImpulse: 4 },
    nations: { ...state.nations, '724': { ...state.nations['724'], inflation: 6 } } });
  tolerance(priceShock.nations['724'].inflation, 4.4);
  tolerance(priceShock.territorialEconomy!.priceImpulse, 2.4);
  assert.equal(latestEconomy(priceShock.territorialEconomy!).national.realGdp, slow.realGdp);
  const impulse = { ...state, territorialEconomy: addDemandImpulse(state.territorialEconomy!, -4) };
  const shocked = advanceTerritorialDay({ ...impulse, currentDate: nextDate });
  assert.ok(latestEconomy(shocked.territorialEconomy!).national.realGdp < rising.realGdp);
});

test('all clock modes share the territorial monthly path and cross the turn of the year once', () => {
  const state = start();
  const dated = advanceTo(state, '2027-12-29');
  const end = '2028-02-01';
  const normal = advanceTo(dated, end, 'normal');
  for (const method of ['day', 'week', 'month'] as const) {
    const accelerated = advanceTo(dated, end, method);
    assert.deepEqual(accelerated.territorialEconomy, normal.territorialEconomy, method);
    assert.deepEqual(accelerated.enterprises, normal.enterprises, method);
    assert.deepEqual(accelerated.finance, normal.finance, method);
  }
  const datedHistory = normal.territorialEconomy!.history;
  assert.equal(datedHistory.annual.filter(cut => cut.date === '2028-01-01').length, 1);
  assert.equal(datedHistory.monthly.filter(cut => cut.date === end).length, 1);
});

test('national and sector labor figures preserve regional shortages and feed public opinion', () => {
  const initial = start();
  const demandShock = addDemandImpulse(initial.territorialEconomy!, -7);
  const withShock = { ...initial, territorialEconomy: applyMaterialPolicy(demandShock, 'jornada', 2, 1) };
  const state = advanceTo(withShock, '2027-02-01');
  const economy = state.territorialEconomy!;
  const snapshot = latestEconomy(economy);
  const needs = hiringNeedsBySector(economy.regions, snapshot);
  assert.ok(count(snapshot.national.vacancies) > 0);
  assert.equal(count(Object.values(needs.sectors).map(sector => count(sector.vacancies))), count(snapshot.national.vacancies));
  assert.equal(count(Object.values(needs.sectors).map(sector => sector.shortage)), count(needs.shortage));
  for (const grade of GRADES) assert.equal(needs.shortage[grade], count(Object.values(snapshot.regions).map(region => shortageByGrade(region)[grade])));
  assert.equal(state.civic.performance.unemployment, unemploymentRate(snapshot.national));
  const reports = state.newsFeed.filter(news => news.id.startsWith('news-economia-'));
  assert.equal(reports.length, 1);
  assert.equal(reports[0].date, snapshot.date);
  assert.ok(reports[0].references?.some(reference => reference.kind === 'issue' && reference.id === 'empleo'));
  assert.equal(advanceTo(state, '2027-02-07').newsFeed.filter(news => news.id.startsWith('news-economia-')).length, 1);
});

test('local save and load preserve the exact territorial trajectory', t => {
  const values = new Map<string, string>();
  const storage = {
    get length() { return values.size; }, key: (i: number) => [...values.keys()][i] ?? null,
    getItem: (id: string) => values.get(id) ?? null, setItem: (id: string, raw: string) => values.set(id, raw),
    removeItem: (id: string) => values.delete(id), clear: () => values.clear(),
  };
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: storage } });
  t.after(() => Reflect.deleteProperty(globalThis, 'window'));
  const campaign = advanceTo(start(), '2027-03-19');
  saveCampaign(campaign);
  const restored = loadCampaign();
  assert.ok(restored);
  assert.deepEqual(restored.territorialEconomy, campaign.territorialEconomy);
  assert.deepEqual(advanceTo(restored, '2027-05-01').territorialEconomy, advanceTo(campaign, '2027-05-01').territorialEconomy);

  const originalOpening = start();
  const uncalibrated = initialTerritorialEconomy(originalOpening.nations['724'], originalOpening.currentDate, originalOpening.civic.seed)!;
  const legacyCampaign = advanceTo({ ...originalOpening, territorialEconomy: uncalibrated }, '2027-03-01');
  saveCampaign(legacyCampaign);
  assert.equal(count(loadCampaign()!.territorialEconomy!.history.initial.national.vacancies), 0);
  assert.deepEqual(loadCampaign()!.territorialEconomy, legacyCampaign.territorialEconomy);

  const withWorks = proposeConstruction(campaign, { kind: 'fotovoltaica', capacity: 50, regionId: 'ES-ANDALUCIA',
    location: { lon: -5.7, lat: 37.4 } });
  saveCampaign(withWorks);
  assert.ok(withWorks.construction?.projects.length);
  assert.deepEqual(loadCampaign()?.construction, withWorks.construction);

  const previousCatalog = structuredClone(campaign);
  const inventory = previousCatalog.territorialEconomy!.resources!;
  delete inventory.facilities['escombreras-cc'];
  delete inventory.current.facilities['escombreras-cc'];
  inventory.facilities.barruecopardo.level = 5;
  inventory.reserves['reserva-barruecopardo'] = 300;
  saveCampaign(previousCatalog);
  const reconciled = loadCampaign()?.territorialEconomy?.resources;
  assert.ok(reconciled);
  assert.deepEqual(reconciled.facilities.barruecopardo, inventory.facilities.barruecopardo);
  assert.deepEqual(reconciled.reserves, inventory.reserves);
  assert.deepEqual(reconciled.history, inventory.history);
  assert.equal(reconciled.current.facilities['escombreras-cc'].output, 0);

  saveCampaign({ ...campaign, territorialEconomy: { ...campaign.territorialEconomy!, resources: undefined } });
  const previousPhase = loadCampaign();
  assert.ok(previousPhase?.territorialEconomy?.resources);
  assert.deepEqual(previousPhase.territorialEconomy.history, campaign.territorialEconomy!.history);
  const firstResourceMonth = advanceTo(previousPhase, '2027-04-01').territorialEconomy!.resources!.history.monthly[0];
  assert.equal(firstResourceMonth.from, campaign.currentDate);
  assert.equal(firstResourceMonth.to, '2027-04-01');

  saveCampaign({ ...campaign, territorialEconomy: undefined });
  const earlierFormat = loadCampaign();
  assert.ok(earlierFormat?.territorialEconomy);
  assert.equal(earlierFormat.territorialEconomy.history.initial.date, campaign.currentDate);
  tolerance(earlierFormat.nations['724'].gdp, campaign.nations['724'].gdp);
  values.clear();
  const legacyDate = '2026-07-17';
  const legacy = { ...campaign, scenarioId: 'energy-shock-2026', currentDate: legacyDate, territorialEconomy: undefined };
  values.set('mandate_save_v5', JSON.stringify(legacy));
  const continued = loadCampaign();
  assert.ok(continued?.territorialEconomy);
  assert.equal(continued.scenarioId, legacy.scenarioId);
  assert.equal(continued.currentDate, legacyDate);
  assert.equal(continued.territorialEconomy.history.initial.date, legacyDate);
  assert.equal(continued.civic.seed, legacy.civic.seed);
  assert.equal(start().currentDate, '2027-01-01');
  const invalid = { ...campaign, territorialEconomy: { ...campaign.territorialEconomy!, priceIndex: 0 } };
  saveCampaign(invalid);
  const warning = t.mock.method(console, 'warn', () => {});
  assert.equal(loadCampaign(), null);
  assert.equal(warning.mock.callCount(), 1);
});

function summarizeRun(state: GameState) {
  const { national: current } = latestEconomy(state.territorialEconomy!);
  return { fecha: state.currentDate, poblacion: current.population, pibReal: Number(current.realGdp.toFixed(2)),
    pibNominal: Number(current.nominalGdp.toFixed(2)), pibPorHabitante: Math.round(perCapita(current.nominalGdp, current.population)),
    indicePrecios: Number((state.territorialEconomy!.priceIndex * 100).toFixed(2)),
    ocupados: count(current.employed), paro: Number(unemploymentRate(current).toFixed(2)), activosAlta: current.active[2] };
}

test('enacted education and industry measures lead to a different economy over three years', t => {
  const initial = start();
  const proposed = proposeBill(proposeBill(initial, 'becas', 7500), 'ayuda-industrial', 950);
  assert.equal(proposed.civic.bills.length, 2);
  const voted = advanceTo(proposed, '2027-02-01');
  assert.equal(voted.civic.history.filter(record => record.status === 'aprobada').length, 2);
  assert.ok(voted.territorialEconomy!.appliedPolicies.becas > 0);
  assert.ok(voted.territorialEconomy!.appliedPolicies['ayuda-industrial'] > 0);
  const reform = advanceTo(voted, '2030-01-01');
  const baseline = advanceTo(initial, '2030-01-01');
  checkAccounts(reform);
  assert.ok(latestEconomy(reform.territorialEconomy!).national.active[2] > latestEconomy(baseline.territorialEconomy!).national.active[2]);
  assert.ok(latestEconomy(reform.territorialEconomy!).national.sectors.industria.realValueAdded
    > latestEconomy(baseline.territorialEconomy!).national.sectors.industria.realValueAdded);
  t.diagnostic(JSON.stringify({ base: summarizeRun(baseline), reformas: summarizeRun(reform) }));
});

test('a twenty-year campaign remains finite and diversified with compact retained history', t => {
  const original = start();
  const beginning = performance.now();
  let state = original;
  for (const years of [4, 8, 12, 16, 20]) {
    state = advanceTo(state, addMonths(original.currentDate, years * 12));
    checkAccounts(state);
  }
  const initial = latestEconomy(original.territorialEconomy!).national;
  const current = latestEconomy(state.territorialEconomy!);
  assert.ok(current.national.population > initial.population * .70 && current.national.population < initial.population * 1.55);
  assert.ok(current.national.realGdp > initial.realGdp * .55 && current.national.realGdp < initial.realGdp * 3);
  assert.ok(unemploymentRate(current.national) > .25 && unemploymentRate(current.national) < 38);
  assert.ok(state.territorialEconomy!.priceIndex < 3);
  const sectors = (id: string) => current.regions[id].sectors;
  const share = (id: string) => sectors(id).industria.realValueAdded / count(Object.values(sectors(id)).map(row => row.realValueAdded));
  assert.ok(share('ES-PAIS_VASCO') - share('ES-ISLAS_BALEARES') > .10);
  const history = state.territorialEconomy!.history;
  assert.equal(history.monthly.length, 24);
  assert.equal(history.annual.length, 20);
  assert.equal(history.initial.date, original.currentDate);
  const payload = serializeCampaign(state);
  const bytes = Buffer.byteLength(payload);
  assert.ok(bytes < 2_500_000, `La partida ocupa ${bytes} bytes`);
  const restored = deserializeCampaign(payload);
  assert.deepEqual(restored.enterprises, JSON.parse(JSON.stringify(state.enterprises)));
  assert.equal(state.enterprises?.history.annual.length, 20);
  t.diagnostic(JSON.stringify({ inicio: summarizeRun(original), final: summarizeRun(state), bytes, segundos: Number(((performance.now() - beginning) / 1000).toFixed(2)) }));
});
