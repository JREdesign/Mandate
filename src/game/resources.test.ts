import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { addMonths, daysBetween } from './calendar.ts';
import { latestEconomy, unemploymentRate } from './economy/accounts.ts';
import { ACTIVITY_BY_ID } from './economy/activities.ts';
import { count, employment } from './economy/labor.ts';
import { addDemandImpulse, advanceTerritorialDay } from './economy/model.ts';
import { realValueAdded } from './economy/production.ts';
import { newsReferenceDestination } from './navigation.ts';
import { buildWorldRegionsAtlas } from './regions.ts';
import { energyEquivalent, RESOURCES, RESOURCE_IDS } from './resources/catalog.ts';
import { latestResources } from './resources/history.ts';
import { DEFAULT_MAP_LAYERS, MAP_LAYER_GROUPS, groupPhysicalPoints, physicalMapLocation, physicalMapPoints } from './resources/mapLayers.ts';
import { DAYS_PER_YEAR, emptyBalance } from './resources/market.ts';
import { energyDependency, resourceProfileForNation } from './resources/model.ts';
import { reportResources } from './resources/reporting.ts';
import { SPAIN_RESOURCES } from './resources/spain.ts';
import { REE_PENINSULAR_OCT_2026, SPAIN_GENERATION_MW } from './resources/spainPower.ts';
import { activityForSite, GENERATORS, SITE_ACTIVITIES } from './resources/technologies.ts';
import type { MaterialBalance, ResourceRecord } from './resources/types.ts';
import type { GameState } from './types.ts';
import { createInitialGameState } from './worldData.ts';

const start = () => createInitialGameState('playing', 42);
const physical = (state: GameState) => state.territorialEconomy!.resources!;
const period = (state: GameState) => latestResources(physical(state));
const near = (a: number, b: number, tolerance = Math.max(.0000001, Math.abs(b) * 1e-10)) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`);
const tick = (state: GameState, target = addMonths(state.currentDate, 1)) => advanceTerritorialDay({ ...state, currentDate: target });

function assertFlow(flow: MaterialBalance) {
  for (const key of Object.keys(emptyBalance()) as (keyof MaterialBalance)[]) {
    assert.ok(Number.isFinite(flow[key]) && flow[key] >= 0, key + ' fuera de rango');
  }
  near(flow.production + flow.imports, flow.served + flow.exports + flow.unused);
  near(flow.demand, flow.served + flow.deficit);
  assert.ok(flow.finalUse <= flow.served + 1e-7);
}

function assertPeriod(record: ResourceRecord) {
  const { power, materials, energy, environment, regions } = record;
  assertFlow(power);
  Object.values(materials).forEach(assertFlow);
  near(power.production, count(Object.values(power.bySource).map(source => source.generated)));
  near(power.production, count(Object.values(regions).map(region => region.generated)));
  near(power.served, count(Object.values(regions).map(region => region.consumed)));
  near(power.served, count(Object.values(power.uses).map(use => use.served)));
  near(power.demand, count(Object.values(power.uses).map(use => use.demand)));
  near(environment.co2, count(Object.values(regions).map(region => region.co2)));
  near(environment.co2, count(Object.values(environment.bySector)));
  near(environment.water, count(Object.values(regions).map(region => region.water)));
  assert.ok(power.production <= power.potential + .000001);
  assert.ok(power.renewables <= power.production + .000001);
  assert.ok(energy.finalMWh <= energy.domesticMWh + energy.externalMWh);
  assert.ok(energyDependency(record) >= 0 && energyDependency(record) <= 1);
}

test('resource inventories share atlas IDs, compatible units and disjoint mapped and remaining capacity', () => {
  const raw = (file: string) => JSON.parse(readFileSync(new URL('../../public/' + file, import.meta.url), 'utf8'));
  const atlas = buildWorldRegionsAtlas(raw('world-regions-10m.topo.json'), raw('world-provinces-10m.json'));
  const profile = SPAIN_RESOURCES;
  assert.equal(RESOURCE_IDS.length, 33);
  assert.equal(Object.keys(profile.territories).length, 19);
  assert.equal(resourceProfileForNation('250'), undefined);
  assert.equal(RESOURCES['tierra-agricola'].mode, 'dotación');
  assert.equal(RESOURCES.madera.mode, 'regenerable');
  assert.equal(RESOURCES.cobre.mode, 'agotable');
  assert.equal(RESOURCES.derivados.mode, 'transformado');
  assert.ok(RESOURCE_IDS.every(id => RESOURCES[id].activities.every(activity => ACTIVITY_BY_ID[activity])));
  const facilities = Object.values(profile.facilities);
  const deposits = Object.values(profile.deposits);
  assert.ok(facilities.filter(site => site.location).length >= 35);
  assert.equal(facilities.filter(site => site.kind === 'power' && site.technology === 'nuclear').length, 5);
  const resolve = (site: { regionId: string; location?: { lon: number; lat: number; provinceId?: string } }) => {
    assert.equal(atlas.regionsById[site.regionId].nationId, '724');
    if (site.location) {
      assert.equal(atlas.regionsById[site.location.provinceId!].parentRegionId, site.regionId);
      assert.ok(site.location.lon >= -19 && site.location.lon <= 5 && site.location.lat >= 27 && site.location.lat <= 44);
    }
  };
  facilities.forEach(resolve);
  deposits.forEach(resolve);
  for (const site of facilities) {
    assert.ok(ACTIVITY_BY_ID[activityForSite(site)]);
    if (site.kind === 'extraction') {
      const deposit = profile.deposits[site.depositId];
      assert.equal(deposit.regionId, site.regionId);
      assert.equal(deposit.resource, site.resource);
      if (site.subtype !== 'salina') assert.ok(deposit.reserve.kind !== 'unknown' && deposit.reserve.amount > 0);
    }
  }
  for (const [region, totals] of Object.entries(SPAIN_GENERATION_MW)) {
    for (const [source, total] of Object.entries(totals)) near(count(facilities.flatMap(site => site.kind === 'power'
      && site.regionId === region && site.technology === source ? [site.capacity] : [])), total);
  }
  assert.equal(REE_PENINSULAR_OCT_2026.nuclear, 7117);
  assertPeriod(period(start()));
});

test('plant labor is a partition of the existing workforce, and direct emissions reconcile with physical fuel and refining', () => {
  const state = tick(start());
  const economy = state.territorialEconomy!;
  const snapshots = physical(state);
  const month = period(state);
  const hours = daysBetween(month.from, month.to) * 24;
  const total = latestEconomy(economy);
  for (const region of Object.values(economy.regions)) {
    for (const [activityId, activity] of Object.entries(region.activities)) {
      if (!SITE_ACTIVITIES.has(activityId)) continue;
      const sites = Object.values(SPAIN_RESOURCES.facilities).filter(site => site.regionId === region.id && activityForSite(site) === activityId);
      const stats = sites.map(site => snapshots.current.facilities[site.id]);
      assert.equal(count(stats.map(site => count(site.employed))), count(employment(activity)));
      assert.equal(count(stats.map(site => count(site.jobs))), count(activity.jobs));
      assert.equal(count(stats.map(site => count(site.vacancies))), count(activity.jobs) - count(employment(activity)));
      assert.equal(realValueAdded(activity), activity.physicalValueAdded);
    }
    near(total.regions[region.id].realGdp,
      count(Object.values(region.activities).map(realValueAdded)) * (1 + economy.productTaxRate));
  }
  for (const site of Object.values(SPAIN_RESOURCES.facilities)) {
    const observation = snapshots.current.facilities[site.id];
    if (site.kind === 'power') {
      assert.ok(observation.output <= site.capacity * hours && observation.output <= observation.potential + 1e-7);
      const fuel = GENERATORS[site.technology].fuel;
      if (fuel) {
        const quantity = observation.inputs[fuel] ?? 0;
        near(observation.output, energyEquivalent(fuel, quantity) * observation.efficiency);
        near(observation.co2, quantity * (RESOURCES[fuel].co2PerUnit ?? 0));
      }
    } else if (site.kind === 'refinery') {
      const input = observation.inputs.petroleo ?? 0;
      assert.ok(observation.electricity > 0);
      assert.ok(energyEquivalent('derivados', observation.output) < energyEquivalent('petroleo', input));
    }
  }
  assertPeriod(month);
});

test('binding gas and electricity imports create shortages, change activity and publish consistent links', t => {
  const initial = start();
  const baseline = tick(initial);
  const scenario = start();
  physical(scenario).conditions.imports = { gas: 0, electricidad: 0 };
  const shortage = tick(scenario);
  const values = period(shortage);
  assert.ok(values.power.deficit > 0);
  assert.equal(values.power.imports, 0);
  assert.equal(values.materials.gas!.imports, 0);
  assert.ok(values.materials.gas!.deficit > 0);
  const ironCrisis = start();
  physical(ironCrisis).conditions.imports = { hierro: 0 };
  const restrictedIron = tick(ironCrisis);
  assert.ok(period(restrictedIron).materials.hierro!.deficit > 0);
  const metallurgy = (state: GameState) => count(Object.values(state.territorialEconomy!.regions).flatMap(region =>
    region.activities.siderurgia ? [realValueAdded(region.activities.siderurgia)] : []));
  assert.ok(metallurgy(restrictedIron) < metallurgy(baseline) * .44);
  assert.ok(shortage.nations['724'].gdp < baseline.nations['724'].gdp);
  assert.equal(shortage.nations['724'].treasury, initial.nations['724'].treasury);
  assert.ok(Object.values(values.materials).some(flow => flow.importCost > 0));
  const report = reportResources(scenario, shortage)!;
  assert.ok(report.news.length);
  assert.ok(report.news.some(news => news.headline.includes('eléctrica') || news.references?.some(ref => ref.id === 'gas')));
  assert.deepEqual(newsReferenceDestination(shortage, { kind: 'resource', id: 'gas' }), {
    window: { menu: 'territorio', id: 'recursos-naturales' }, focusId: 'gas',
  });
  assertPeriod(values);
  t.diagnostic(JSON.stringify({ gdpBase: baseline.nations['724'].gdp, gdpRestricted: shortage.nations['724'].gdp,
    electricityDeficitMWh: values.power.deficit, gasDeficitMWh: values.materials.gas!.deficit }));
});

test('weather shocks reduce hydro while industrial growth increases energy and material demand', t => {
  const reference = tick(start());
  const dry = start();
  physical(dry).conditions.hydro = .27;
  const drought = tick(dry);
  assert.ok(period(drought).power.bySource.hidraulica!.generated < period(reference).power.bySource.hidraulica!.generated * .35);
  assert.ok(period(drought).power.bySource.ciclo!.generated > period(reference).power.bySource.ciclo!.generated);
  const rising = start();
  rising.territorialEconomy = addDemandImpulse(rising.territorialEconomy!, 5.5, 'industria');
  const growing = tick(rising);
  assert.ok(period(growing).power.uses.industry.demand > period(reference).power.uses.industry.demand);
  assert.ok(period(growing).materials.hierro!.demand > period(reference).materials.hierro!.demand);
  t.diagnostic(JSON.stringify({ hydroBaseMWh: period(reference).power.bySource.hidraulica!.generated,
    hydroDroughtMWh: period(drought).power.bySource.hidraulica!.generated,
    industrialElectricityBaseMWh: period(reference).power.uses.industry.demand,
    industrialElectricityGrowthMWh: period(growing).power.uses.industry.demand }));
});

test('extraction closes on exhaustion, preserves renewable stocks and stops drawing exhausted sites', () => {
  const state = start();
  const inventory = physical(state);
  const deposit = 'reserva-barruecopardo';
  inventory.reserves[deposit] = 9;
  assert.ok(inventory.renewableStocks['ES-GALICIA'].madera! > 0);
  const depleted = tick(state);
  const assets = physical(depleted);
  assert.equal(assets.current.facilities.barruecopardo.output, 9);
  assert.equal(assets.reserves[deposit], 0);
  assert.equal(assets.facilities.barruecopardo.status, 'agotada');
  assert.ok(reportResources(state, depleted)!.news.some(item => item.historical && item.references?.some(ref => ref.id === deposit)));
  const later = tick(depleted);
  assert.equal(physical(later).current.facilities.barruecopardo.output, 0);
  assert.equal(count(physical(later).current.facilities.barruecopardo.employed), 0);
  assert.equal(physical(later).history.initial.reserves[deposit], SPAIN_RESOURCES.deposits[deposit].reserve.kind === 'unknown'
    ? undefined : SPAIN_RESOURCES.deposits[deposit].reserve.amount);
  for (const [id, stocks] of Object.entries(physical(later).renewableStocks)) {
    for (const [resource, value] of Object.entries(stocks)) {
      assert.ok(value >= 0 && value <= SPAIN_RESOURCES.territories[id].renewables[resource as keyof typeof RESOURCES]!.stock);
    }
  }
});

test('the monthly close registers new catalog sites without resetting existing facilities or reserves', () => {
  const state = tick(start());
  const inventory = physical(state);
  const addition = 'escombreras-cc';
  delete inventory.facilities[addition];
  delete inventory.current.facilities[addition];
  inventory.facilities.barruecopardo.level = 5;
  inventory.reserves['reserva-barruecopardo'] = 300;

  const closed = tick(state);
  assert.deepEqual(physical(closed).facilities[addition], SPAIN_RESOURCES.facilities[addition].initial);
  assert.ok(physical(closed).current.facilities[addition].potential > 0);
  assert.equal(physical(closed).facilities.barruecopardo.level, 5);
  assert.ok(physical(closed).reserves['reserva-barruecopardo'] <= 300);
  assert.equal(physical(closed).history.monthly[0], inventory.history.monthly[0]);
  assertPeriod(period(closed));
});

test('five modernization levels change heat rates, staffing, productivity and local pollution independently of age', t => {
  const older = start(), improved = start();
  physical(older).facilities['escombreras-cc'].level = 1;
  physical(improved).facilities['escombreras-cc'].level = 5;
  physical(older).facilities['escombreras-cc'].status = 'parcial';
  physical(older).facilities.barruecopardo.level = 1;
  physical(improved).facilities.barruecopardo.level = 5;
  const base = physical(tick(older)).current.facilities, updatedState = tick(improved), updated = physical(updatedState).current.facilities;
  const a = base['escombreras-cc'], b = updated['escombreras-cc'];
  assert.ok(a.output > 0 && b.output > 0);
  assert.ok(b.efficiency > a.efficiency && b.co2 / b.output < a.co2 / a.output);
  assert.ok(b.pressure / b.output < a.pressure / a.output);
  assert.ok(b.co2 > a.co2);
  assert.ok(count(b.jobs) < count(a.jobs));
  assert.ok(b.jobs[2] / count(b.jobs) > a.jobs[2] / count(a.jobs));
  assert.ok(updated.barruecopardo.output > base.barruecopardo.output);
  assert.ok(updated.barruecopardo.electricity / updated.barruecopardo.output < base.barruecopardo.electricity / base.barruecopardo.output);
  const boosted = tick({ ...improved, nations: { ...improved.nations, '724': { ...improved.nations['724'], technology: 99 } } });
  for (const [id, site] of Object.entries(physical(improved).facilities)) assert.equal(physical(boosted).facilities[id].level, site.level);
  t.diagnostic(JSON.stringify({ gasImprovement: [a.efficiency, b.efficiency],
    barruecopardoOutput: [base.barruecopardo.output, updated.barruecopardo.output] }));
});

test('thematic controls filter the physical groups and screen clusters stay bounded on a large catalog', () => {
  const profile = SPAIN_RESOURCES;
  assert.equal(physicalMapPoints(profile, DEFAULT_MAP_LAYERS, 1).length, 0);
  const full = physicalMapPoints(profile, DEFAULT_MAP_LAYERS, 10);
  const filtered = physicalMapPoints(profile, { ...DEFAULT_MAP_LAYERS, nuclear: false, deposits: false }, 10);
  assert.ok(full.length > filtered.length);
  assert.ok(filtered.every(point => point.layer !== 'nuclear' && point.layer !== 'deposits'));
  const physicalGroupByLayer = new Map(MAP_LAYER_GROUPS.flatMap(group =>
    group.entries.map(({ id }) => [id, group.id] as const)));
  for (const point of full) {
    const category = !point.facility ? 'resources' : point.facility.kind === 'power' ? 'energy' : 'industry';
    assert.equal(physicalGroupByLayer.get(point.layer), category);
  }
  assert.equal(physicalMapLocation(profile, { kind: 'deposit', id: 'reserva-riotinto' })?.layer, 'mines');
  assert.equal(physicalMapLocation(profile, { kind: 'facility', id: 'cartagena-refino' })?.layer, 'refineries');
  const depositsOnly = { ...DEFAULT_MAP_LAYERS, mines: false, wells: false, quarries: false };
  const deposits = physicalMapPoints(profile, depositsOnly, 10).filter(point => point.layer === 'deposits');
  assert.ok(deposits.length > 0);
  assert.ok(!deposits.some(point => point.target.id === 'reserva-riotinto'));
  assert.deepEqual(physicalMapPoints(profile, Object.fromEntries(Object.keys(DEFAULT_MAP_LAYERS)
    .map(id => [id, false])) as typeof DEFAULT_MAP_LAYERS, 640), []);
  const viewport = { w: 1200, h: 780 };
  const many = Array.from({ length: 5_000 }, (_, i) => ({
    ...full[i % full.length], target: { kind: 'facility' as const, id: 'site-' + i },
    x: 10 + i % 110 * 10, y: 10 + i % 74 * 10,
  }));
  const clusters = groupPhysicalPoints(many, viewport, 5);
  assert.equal(count(clusters.map(cluster => cluster.points.length)), many.length);
  assert.ok(clusters.length < 535);
  assert.deepEqual(newsReferenceDestination(start(), { kind: 'facility', id: 'almaraz' }), { physical: { kind: 'facility', id: 'almaraz' } });
});

test('maximum zoom gives both Viura installations separate markers on the same row', () => {
  const viura = physicalMapPoints(SPAIN_RESOURCES, DEFAULT_MAP_LAYERS, 640)
    .filter(point => point.target.id === 'viura' || point.target.id === 'viura-condensado')
    .map(point => ({ ...point, x: 379, y: 120 }));
  const viewport = { w: 400, h: 220 };
  assert.equal(viura.length, 2);
  assert.equal(groupPhysicalPoints(viura, viewport, 160).length, 1);
  const markers = groupPhysicalPoints(viura, viewport, 640);
  assert.equal(markers.length, 2);
  assert.equal(markers[0].y, markers[1].y);
  assert.ok(Math.abs(markers[0].x - markers[1].x) >= 32);
  assert.deepEqual(markers.flatMap(marker => marker.points).map(point => point.target.id), ['viura', 'viura-condensado']);
  assert.deepEqual(groupPhysicalPoints([...viura].reverse(), viewport, 640), markers);
});

test('thirty annual closings retain balanced physical flows, demographic totals and compact history', t => {
  const time = performance.now();
  let state = start();
  const original = physical(state);
  let lastReserves = original.reserves;
  for (let month = 1; month <= 360; month++) {
    state = tick(state);
    const resources = physical(state), record = period(state);
    assertPeriod(record);
    const hoursFraction = daysBetween(record.from, record.to) / DAYS_PER_YEAR;
    for (const [id, flow] of Object.entries(record.materials)) {
      const cap = SPAIN_RESOURCES.market[id as keyof typeof RESOURCES]?.annualImports ?? 0;
      assert.ok(flow.imports <= cap * hoursFraction + .000001);
    }
    for (const [id, value] of Object.entries(resources.reserves)) {
      assert.ok(value >= 0 && value <= lastReserves[id]);
    }
    lastReserves = resources.reserves;
    if (month % 12 === 0) {
      const year = resources.history.annual.at(-1)!;
      assert.equal(year.months, 12);
      assertPeriod(year);
      near(year.power.production, count(resources.history.monthly.slice(-12).map(row => row.power.production)));
      const history = state.territorialEconomy!.history;
      const demographics = history.annual.at(-1)!;
      assert.equal(demographics.flowMonths, 12);
      assert.equal(demographics.national.flows.births, count(history.monthly.slice(-12).map(row => row.national.flows.births)));
      assert.equal(demographics.national.flows.internalArrivals, demographics.national.flows.internalDepartures);
    }
  }
  const latest = physical(state);
  assert.equal(latest.history.annual.length, 30);
  assert.equal(latest.history.monthly.length, 24);
  assert.equal(latest.history.initial, original.history.initial);
  const national = latestEconomy(state.territorialEconomy!).national;
  assert.ok(national.realGdp > 1_300 && national.realGdp < 5_250);
  assert.ok(unemploymentRate(national) < 30);
  const bytes = Buffer.byteLength(JSON.stringify(state));
  const { personalFinances, ...campaign } = state;
  const campaignBytes = Buffer.byteLength(JSON.stringify(campaign));
  const estateBytes = Buffer.byteLength(JSON.stringify(personalFinances));
  // Keep the campaign budget and bound the independent account and market data as well.
  assert.ok(campaignBytes < 3_025_000, `Campaign without personal accounts: ${campaignBytes} bytes`);
  assert.ok(estateBytes < 30_000, `Personal accounts and market: ${estateBytes} bytes`);
  t.diagnostic(JSON.stringify({ fecha: state.currentDate, pibReal: national.realGdp,
    paro: unemploymentRate(national), generacionAnualMWh: latest.history.annual.at(-1)!.power.production,
    deficitAnualMWh: latest.history.annual.at(-1)!.power.deficit, dependenciaAnual: energyDependency(latest.history.annual.at(-1)!),
    bytes, campaignBytes, estateBytes, segundos: (performance.now() - time) / 1000 }));
});
