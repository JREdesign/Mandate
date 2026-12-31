import { MONTHLY_HISTORY_LIMIT } from '../statisticalHistory';
import { addMonths, daysBetween, isValidIsoDate } from '../calendar';
import { populationSize } from '../economy/demography';
import { count } from '../economy/labor';
import { realValueAdded } from '../economy/production';
import type { RegionEconomy } from '../economy/types';
import { clamp } from '../policies';
import { energyEquivalent, PRIMARY_FUELS, RESOURCES, RESOURCE_IDS, type ResourceId } from './catalog';
import { endUseImpacts, forecastDemand, outputCoverage, totalRequirements, type Demand } from './demand';
import { emptyEnvironment, emptyPower, latestResources, recordResourceMonth, sumEnvironment, sumPower } from './history';
import { balancedShare, DAYS_PER_YEAR, SupplyPool } from './market';
import { dispatchPower, emptyFacilityMonth, extractResources, finalizeSites, naturalConditions, planFacility, plannedFuelDemand, refineFuel } from './operations';
import { SPAIN_RESOURCES } from './spain';
import { activityForSite, facilityParameters, GENERATORS, SITE_ACTIVITIES } from './technologies';
import { MODERNIZATION, STATUS_LABELS, type Environment, type Facility, type PowerSource,
  type RegionalResources, type ResourceEconomy, type ResourceProfile, type ResourceRecord } from './types';
import { distributeSiteLabor, groupSiteLabor } from './workforce';

const profiles = [SPAIN_RESOURCES];
export const resourceProfileForNation = (nationId: string) => profiles.find(profile => profile.nationId === nationId);
export const resourceProfileById = (id: string) => profiles.find(profile => profile.id === id);

export function resolveResourceProfile(economy: ResourceEconomy): ResourceProfile | undefined {
  const profile = resourceProfileById(economy.profileId);
  if (!profile || !economy.campaignDeposits && !economy.campaignFacilities && !economy.campaignCapacities && !economy.removedFacilities) return profile;
  const facilities = { ...profile.facilities, ...economy.campaignFacilities };
  for (const [id, capacity] of Object.entries(economy.campaignCapacities ?? {})) {
    const site = facilities[id];
    if (site) facilities[id] = { ...site, capacity,
      jobs: site.jobs === undefined ? undefined : Math.round(site.jobs * capacity / site.capacity) };
  }
  for (const id of Object.keys(economy.removedFacilities ?? {})) delete facilities[id];
  return { ...profile, facilities, deposits: { ...profile.deposits, ...economy.campaignDeposits } };
}

type Stocks = Pick<ResourceEconomy, 'facilities' | 'reserves' | 'renewableStocks' | 'conditions'>;
type MonthContext = { from: string; to: string; technology: number; seed: number; drought?: Record<string, number>;
  roadFuel?: Record<string, number>; constructionOrders?: Demand[] };
type Requirements = Partial<Record<ResourceId, number>>;
const CONSTRUCTION_SCARCE_SHARE = .12;

function accumulate<T extends string>(target: Partial<Record<T, number>>, key: T, amount: number) {
  target[key] = (target[key] ?? 0) + amount;
}
function observedReserves(profile: ResourceProfile, reserves: Record<string, number>) {
  return Object.fromEntries(Object.entries(reserves).filter(([id]) => profile.deposits[id]?.location
    || RESOURCES[profile.deposits[id].resource].strategic));
}

function renewableSupply(profile: ResourceProfile, stocks: Stocks, regions: Record<string, RegionEconomy>, requirements: Requirements,
  market: Record<ResourceId, SupplyPool>, fraction: number,
) {
  const harvested: Record<string, Requirements> = {};
  const nextStocks: ResourceEconomy['renewableStocks'] = {};
  const regionalPotential: Record<string, Requirements> = {};
  const totalPotential: Requirements = {};
  for (const [regionId, territory] of Object.entries(profile.territories)) {
    const region = regions[regionId];
    if (!region) continue;
    harvested[regionId] = {};
    regionalPotential[regionId] = {};
    const regenerated: Requirements = {};
    nextStocks[regionId] = regenerated;
    for (const [id, resource] of Object.entries(territory.renewables)) {
      const key = id as ResourceId;
      const previous = stocks.renewableStocks[regionId]?.[key] ?? resource.stock;
      const scarcity = .42 + balancedShare(previous, resource.stock) * .58;
      regenerated[key] = Math.min(resource.stock, previous + resource.regeneration * fraction * scarcity);
      const activity = key === 'madera' ? region.activities.forestal : key === 'pesca' ? region.activities.pesca : undefined;
      const mobilized = key === 'madera' || key === 'pesca'
        ? activity ? clamp(.72 + realValueAdded(activity) / 2.8, .72, 1) : .48 : 1;
      const potential = Math.min(regenerated[key]!, resource.annualCapacity * fraction * mobilized);
      regionalPotential[regionId][key] = potential;
      accumulate(totalPotential, key, potential);
    }
  }
  for (const [regionId, potentials] of Object.entries(regionalPotential)) {
    for (const [id, amount] of Object.entries(potentials) as [ResourceId, number][]) {
      const visitors = (requirements[id] ?? 0) + market[id].exportLimit;
      const production = amount * balancedShare(visitors, totalPotential[id] ?? 0);
      nextStocks[regionId][id] = Math.max(0, nextStocks[regionId][id]! - production);
      market[id].produce(production);
      harvested[regionId][id] = production;
    }
  }
  return { nextStocks, harvested };
}

function runPass(profile: ResourceProfile, stocks: Stocks, regions: Record<string, RegionEconomy>, context: MonthContext,
  entries: Demand[], fraction: number, gridReadiness: number) {
  const hours = daysBetween(context.from, context.to) * 24;
  const ref = Object.fromEntries(RESOURCE_IDS.map(id => [id, new SupplyPool(id, profile.market[id], stocks.conditions.imports[id] ?? 1, fraction)])) as Record<ResourceId, SupplyPool>;
  const grid = new SupplyPool('electricidad', profile.market.electricidad, stocks.conditions.imports.electricidad ?? 1, fraction);
  const weather = Object.fromEntries(Object.entries(profile.territories).map(([regionId, territory]) => [
    regionId, naturalConditions(regionId, territory, context.from.slice(0, 7), context.seed, stocks.conditions.hydro * (1-(context.drought?.[regionId] ?? 0)*.62)),
  ]));
  const water = Object.fromEntries(Object.entries(weather).map(([id, climate]) => [id, profile.territories[id].waterM3 * climate.water * fraction]));
  const waterAvailable = { ...water };
  const labor = distributeSiteLabor(regions, groupSiteLabor(profile, stocks));
  const plans = Object.fromEntries(Object.values(profile.facilities).map(site => [
    site.id, planFacility(site, stocks.facilities[site.id], labor[site.id], context.technology,
      site.kind === 'extraction' ? stocks.reserves[site.depositId] : undefined, fraction, hours, weather[site.regionId]),
  ]));
  const requests = totalRequirements(entries);
  const fuels = plannedFuelDemand(plans);
  const offtakes = { ...requests };
  for (const [key, quantity] of Object.entries(fuels) as [ResourceId, number][]) accumulate(offtakes, key, quantity);
  const reserves = { ...stocks.reserves };
  const renewable = renewableSupply(profile, stocks, regions, offtakes, ref, fraction);
  extractResources(plans, offtakes, reserves, ref, water, gridReadiness);
  const household = entries.filter(entry => entry.use === 'residential');
  const business = entries.filter(entry => entry.use !== 'residential' && !entry.projectId);
  refineFuel(plans, ref, water, gridReadiness, (requests.derivados ?? 0) + (fuels.derivados ?? 0) * .35);
  const householdMaterials = allocateMaterials(household, ref, water);
  // Secure a first tranche of process heat before flexible electricity generation bids for gas.
  const firmGas = Math.max(0, (requests.gas ?? 0) - (totalRequirements(household).gas ?? 0)) * .60;
  const gasCommitment = { requested: firmGas, supplied: ref.gas.take(firmGas, true) };
  const siteDraw = count(Object.values(plans).map(plan => plan.observation.electricity));
  const totalLoad = siteDraw + count(entries.map(entry => entry.electricity));
  grid.produce(dispatchPower(plans, ref, water, totalLoad, grid.exportLimit));
  return { reserves, renewable, ref, grid, water, waterAvailable, siteDraw, plans, hours, household, business, householdMaterials, gasCommitment };
}

function allocateMaterials(entries: Demand[], markets: Record<ResourceId, SupplyPool>, water: Record<string, number>,
  gasCommitment?: { requested: number; supplied: number }) {
  const requirements = totalRequirements(entries);
  const shares: Requirements = {};
  for (const [id, quantity] of Object.entries(requirements) as [ResourceId, number][]) {
    if (id === 'agua') continue;
    const committed = id === 'gas' ? gasCommitment : undefined;
    const additional = markets[id].take(Math.max(0, quantity - (committed?.requested ?? 0)), true);
    shares[id] = balancedShare(additional + (committed?.supplied ?? 0), quantity);
  }
  const needs: Record<string, number> = {};
  for (const entry of entries) accumulate(needs, entry.regionId, entry.inputs.agua ?? 0);
  const waterShares: Record<string, number> = {};
  for (const [id, requested] of Object.entries(needs)) {
    const used = Math.min(water[id], requested);
    water[id] -= used;
    markets.agua.produce(used);
    markets.agua.take(used, true);
    markets.agua.balance.demand += requested - used;
    waterShares[id] = balancedShare(used, requested);
  }
  return { shares, waterShares };
}

function supplyEnergy(materials: ResourceRecord['materials'], electrical: ResourceRecord['power'], finalMWh: number) {
  let domesticMWh = 0;
  let externalMWh = electrical.imports;
  for (const key of PRIMARY_FUELS) {
    const flow = materials[key];
    if (!flow) continue;
    domesticMWh += energyEquivalent(key, Math.max(0, flow.served - flow.imports));
    externalMWh += energyEquivalent(key, flow.imports);
  }
  externalMWh += energyEquivalent('derivados', materials.derivados?.imports ?? 0);
  for (const id of ['madera', 'residuo-renovable', 'residuo-no-renovable'] as const) {
    const source = materials[id];
    if (!source) continue;
    const feed = source.served - source.finalUse;
    const imported = feed * balancedShare(source.imports, source.served);
    domesticMWh += energyEquivalent(id, Math.max(0, feed - imported));
    externalMWh += energyEquivalent(id, imported);
  }
  for (const [id, source] of Object.entries(electrical.bySource) as [PowerSource, { generated: number }][]) {
    if (!GENERATORS[id].fuel) domesticMWh += source.generated;
  }
  return { domesticMWh, externalMWh, finalMWh };
}

function addEnvironmentalImpact(target: Environment, sector: keyof Environment['bySector'], co2: number, biogenic: number, water: number, pressure: number) {
  target.co2 += co2;
  target.biogenicCo2 += biogenic;
  target.bySector[sector] += co2;
  target.water += water;
  target.pressure += pressure;
}

export function simulateResourceMonth(profile: ResourceProfile, stocks: Stocks, regions: Record<string, RegionEconomy>,
  context: MonthContext, prior?: Record<string, RegionalResources>) {
  const days = daysBetween(context.from, context.to);
  const fraction = days / DAYS_PER_YEAR;
  const month = Number(context.from.slice(5, 7));
  const entries = forecastDemand(regions, fraction, -Math.cos((month - 1) * Math.PI / 6), context.roadFuel).concat(context.constructionOrders ?? []);
  let plan = runPass(profile, stocks, regions, context, entries, fraction, 1);
  if (plan.siteDraw > plan.grid.available) {
    plan = runPass(profile, stocks, regions, context, entries, fraction, plan.grid.available / plan.siteDraw * .97);
    if (plan.siteDraw > plan.grid.available) plan = runPass(profile, stocks, regions, context, entries, fraction, 0);
  }
  const { grid, ref, reserves, renewable, water, plans, waterAvailable, hours } = plan;
  const sites = finalizeSites(plans);
  const regional: ResourceEconomy['current']['regions'] = Object.fromEntries(Object.values(regions).map(region => [region.id, {
    power: emptyPower(), environment: emptyEnvironment(), extracted: { ...renewable.harvested[region.id] },
    waterAvailable: waterAvailable[region.id], renewableStocks: renewable.nextStocks[region.id], population: populationSize(region.population),
  }]));
  const output: Record<string, Record<string, { output: number; potential: number }>> = {};
  const modernization: ResourceRecord['modernization'] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const site of Object.values(profile.facilities)) {
    const result = sites[site.id];
    const region = regional[site.regionId];
    const state = stocks.facilities[site.id];
    if (site.location) modernization[state.level]++;
    const activityId = activityForSite(site);
    const sector = site.kind === 'extraction' && !['petroleo', 'gas'].includes(site.resource) ? 'industria' : 'energia';
    addEnvironmentalImpact(region.environment, sector, result.co2, result.biogenicCo2, result.water, result.pressure);
    const power = region.power;
    if (site.kind === 'power') {
      const source = power.bySource[site.technology] ??= { installedMW: 0, generated: 0, co2: 0 };
      const installed = state.status === 'cerrada' ? 0 : site.capacity;
      source.installedMW += installed;
      source.generated += result.output;
      source.co2 += result.co2;
      power.installedMW += installed;
      if (site.location) power.mappedMW += installed;
      power.potential += result.potential;
      power.availableMW += result.potential / hours;
      power.production += result.output;
      if (GENERATORS[site.technology].renewable) power.renewables += result.output;
    } else {
      power.uses.energy.demand += result.electricity;
      power.uses.energy.served += result.electricity;
      if (site.kind === 'extraction') accumulate(region.extracted, site.resource, result.output);
    }
    const quantities = (output[site.regionId] ??= {})[activityId] ??= { output: 0, potential: 0 };
    const weight = settlementWeight(site);
    quantities.output += result.output * weight / fraction;
    quantities.potential += result.potential * weight / fraction;
    ref.agua.produce(result.water);
    ref.agua.take(result.water);
  }
  grid.take(plan.siteDraw);
  const coverageByRegion: Record<string, Record<string, number>> = {};
  let finalEnergy = 0;
  const serveConsumers = (kind: 'residential' | 'business', consumers: Demand[]) => {
    const requested = count(consumers.map(entry => entry.electricity));
    const supplied = grid.take(requested, true);
    const portion = balancedShare(supplied, requested);
    const { shares, waterShares } = kind === 'residential' ? plan.householdMaterials : allocateMaterials(consumers, ref, water, plan.gasCommitment);
    finalEnergy += supplied;
    for (const entry of consumers) {
      const region = regional[entry.regionId];
      const covered = { ...shares, agua: waterShares[entry.regionId] };
      const supply = outputCoverage(entry, portion, covered);
      if (entry.activity) (coverageByRegion[entry.regionId] ??= {})[entry.activity] = supply;
      const use = region.power.uses[entry.use];
      use.demand += entry.electricity;
      use.served += entry.electricity * portion;
      const impact = endUseImpacts(entry, covered, supply);
      finalEnergy += impact.finalMWh;
      addEnvironmentalImpact(region.environment, entry.sector, impact.co2, 0, impact.water, impact.pressure);
    }
  };
  serveConsumers('residential', plan.household);
  const constructionSupply: Record<string, number> = {};
  const constructionMaterials: Record<string, number> = {};
  const workOrders = new Map<string, Demand[]>();
  const ordersForMonth = (context.constructionOrders ?? []).filter(order => !!order.projectId);
  for (const order of ordersForMonth) {
    const id = order.projectId!;
    const orders = workOrders.get(id) ?? [];
    orders.push(order);
    workOrders.set(id, orders);
  }
  const reserveQuota = (available: number, ordinary: number, requested: number) => {
    if (!requested) return 0;
    const surplus = Math.max(0, available - ordinary);
    // Works compete for a bounded share of scarce supply; unused quota returns to regular consumers.
    const contestedShare = Math.min(CONSTRUCTION_SCARCE_SHARE, requested / Math.max(1, requested + ordinary));
    return Math.min(requested, surplus + (available - surplus) * contestedShare);
  };
  const ordinaryRequirements = workOrders.size ? totalRequirements(plan.business) : {};
  const buildingRequirements = totalRequirements(ordersForMonth);
  const quota = Object.fromEntries((Object.entries(buildingRequirements) as [ResourceId, number][]).map(([id, requested]) => [
    id, reserveQuota(ref[id].available, ordinaryRequirements[id] ?? 0, requested),
  ])) as Requirements;
  let electricalQuota = workOrders.size ? reserveQuota(grid.available, count(plan.business.map(entry => entry.electricity)),
    count(ordersForMonth.map(order => order.electricity))) : 0;
  for (const [id, orders] of workOrders) {
    const electricity = count(orders.map(order => order.electricity));
    const inputs = Object.entries(totalRequirements(orders)) as [ResourceId, number][];
    const share = Math.min(electricity > 0 ? Math.min(1, electricalQuota / electricity) : 1,
      ...inputs.map(([resource, quantity]) => quantity > 0 ? Math.min(1, (quota[resource] ?? 0) / quantity) : 1));
    constructionSupply[id] = share;
    electricalQuota = Math.max(0, electricalQuota - grid.take(electricity, true, electricity * share));
    for (const [resource, quantity] of inputs) quota[resource] = Math.max(0,
      (quota[resource] ?? 0) - ref[resource].take(quantity, true, quantity * share));
    for (const order of orders) {
      const region = regional[order.regionId];
      region.power.uses[order.use].demand += order.electricity;
      region.power.uses[order.use].served += order.electricity * share;
      finalEnergy += order.electricity * share;
      const fulfilled = Object.fromEntries(Object.keys(order.inputs).map(resource => [resource, share]));
      const impact = endUseImpacts(order, fulfilled, share);
      finalEnergy += impact.finalMWh;
      addEnvironmentalImpact(region.environment, order.sector, impact.co2, 0, impact.water, impact.pressure);
      accumulate(constructionMaterials, order.regionId, (order.inputs.aridos ?? 0) * share);
    }
  }
  serveConsumers('business', plan.business);
  for (const [id, region] of Object.entries(regional)) {
    const power = region.power;
    power.demand = count(Object.values(power.uses).map(use => use.demand));
    power.served = count(Object.values(power.uses).map(use => use.served));
    power.finalUse = power.served - count(Object.values(profile.facilities).filter(site => site.regionId === id).map(site => sites[site.id].electricity));
    power.deficit = Math.max(0, power.demand - power.served);
    power.imports = Math.max(0, power.served - power.production);
    power.exports = Math.max(0, power.production - power.served);
    const density = region.environment.pressure / (Math.max(1_000, region.population * .29) * days / 30.44);
    const target = 100 * (1 - Math.exp(-density));
    const previous = prior?.[id]?.environment.pressure ?? target;
    region.environment.pressure = .40 * target + .60 * previous;
  }
  const rows = Object.values(regional);
  const power = { ...sumPower(rows.map(region => region.power)), ...grid.settle() };
  const materials: ResourceRecord['materials'] = {};
  for (const id of RESOURCE_IDS) {
    const flow = ref[id].settle();
    if (flow.demand || flow.production) materials[id] = flow;
  }
  const population = count(rows.map(row => row.population));
  const pressure = rows.reduce((sum, row) => sum + row.environment.pressure * row.population, 0) / Math.max(1, population);
  const environment = sumEnvironment(rows.map(row => row.environment), pressure);
  const record: ResourceRecord = {
    from: context.from, to: context.to, months: 1, power, materials, energy: supplyEnergy(materials, power, finalEnergy),
    environment, population, reserves: observedReserves(profile, reserves), modernization,
    regions: Object.fromEntries(Object.entries(regional).map(([id, region]) => [id, {
      generated: region.power.production, consumed: region.power.served, co2: region.environment.co2,
      water: region.environment.water, pressure: region.environment.pressure,
    }])),
  };
  return { record, current: { facilities: sites, regions: regional, constructionSupply, constructionMaterials },
    reserves, renewableStocks: renewable.nextStocks, output, coverageByRegion };
}

function settlementWeight(site: Facility): number {
  if (site.kind === 'power') return .000045;
  if (site.kind === 'refinery') return .000065;
  return RESOURCES[site.resource].price * .00000048;
}

export function createResourceEconomy(profile: ResourceProfile, regions: Record<string, RegionEconomy>,
  date: string, technology: number, seed: number, realGdp?: number,
  inputs?: Pick<MonthContext, 'roadFuel' | 'constructionOrders'>): ResourceEconomy {
  const stocks: Stocks = {
    facilities: Object.fromEntries(Object.values(profile.facilities).map(site => [site.id, { ...site.initial }])),
    reserves: Object.fromEntries(Object.values(profile.deposits).flatMap(deposit =>
      deposit.reserve.kind === 'unknown' ? [] : [[deposit.id, deposit.reserve.amount]])),
    renewableStocks: {}, conditions: { imports: {}, hydro: 1 },
  };
  for (const [regionId, territory] of Object.entries(profile.territories)) {
    stocks.renewableStocks[regionId] = Object.fromEntries(Object.entries(territory.renewables).map(([id, item]) => [id, item.stock]));
  }
  const to = addMonths(date.slice(0, 7) + '-01', 1);
  const preview = simulateResourceMonth(profile, stocks, regions, { ...inputs, from: date, to, technology, seed });
  for (const [id, region] of Object.entries(preview.current.regions)) region.renewableStocks = stocks.renewableStocks[id];
  const valuation: ResourceEconomy['valuation'] = {};
  for (const [region, activities] of Object.entries(preview.output)) {
    valuation[region] = Object.fromEntries(Object.entries(activities).map(([id, { output, potential }]) => {
      const current = regions[region].activities[id];
      const perUnit = current ? realValueAdded(current) / Math.max(output || potential, .000001) : .001;
      return [id, clamp(perUnit, 0, .15)];
    }));
  }
  if (realGdp !== undefined) preview.record.realGdp = realGdp * daysBetween(date, to) / DAYS_PER_YEAR;
  preview.record.reserves = observedReserves(profile, stocks.reserves);
  return { version: 1, profileId: profile.id, ...stocks, valuation, current: preview.current,
    history: { initial: preview.record, monthly: [], annual: [] } };
}

export function closeResourceMonth(economy: ResourceEconomy, profile: ResourceProfile, regions: Record<string, RegionEconomy>,
  context: MonthContext, productTax: number) {
  const inventory = reconcileResourceFacilities(economy, profile);
  const closed = simulateResourceMonth(profile, inventory, regions, context, economy.current.regions);
  const facilities = { ...inventory.facilities };
  for (const site of Object.values(profile.facilities)) {
    if (site.kind === 'extraction' && closed.reserves[site.depositId] === 0 && facilities[site.id].status !== 'cerrada') {
      closed.current.facilities[site.id].status = 'agotada';
      facilities[site.id] = { ...facilities[site.id], status: 'agotada' };
    }
  }
  for (const [regionId, region] of Object.entries(regions)) {
    for (const [id, activity] of Object.entries(region.activities)) {
      if (SITE_ACTIVITIES.has(id)) {
        const quantity = closed.output[regionId]?.[id];
        const rate = economy.valuation[regionId]?.[id] ?? .001;
        activity.physicalValueAdded = (quantity?.output ?? 0) * rate;
        activity.capacity = (quantity?.potential ?? 0) * rate;
      } else {
        activity.supplyFactor = closed.coverageByRegion[regionId]?.[id] ?? 1;
      }
    }
  }
  const value = Object.values(regions).reduce((sum, region) =>
    sum + Object.values(region.activities).reduce((regionValue, activity) => regionValue + realValueAdded(activity), 0), 0);
  closed.record.realGdp = value * (1 + productTax) * daysBetween(context.from, context.to) / DAYS_PER_YEAR;
  return { ...economy, facilities, reserves: closed.reserves, renewableStocks: closed.renewableStocks,
    current: closed.current, history: recordResourceMonth(economy.history, closed.record) };
}

export function energyDependency(record: ResourceRecord): number {
  const { domesticMWh, externalMWh } = record.energy;
  return externalMWh / Math.max(1, domesticMWh + externalMWh);
}

export function materialStress(record: ResourceRecord) {
  return Math.max(1 - balancedShare(record.power.served, record.power.demand), ...(['gas', 'derivados', 'hierro', 'cobre', 'litio'] as const).map(id => {
    const item = record.materials[id];
    return item ? balancedShare(item.deficit, item.demand) : 0;
  }));
}

export function resourceOpinionSignals(economy: ResourceEconomy | undefined) {
  if (!economy) return {};
  const record = latestResources(economy);
  const initial = economy.history.initial;
  return {
    supplyDifficulty: materialStress(record) * 100,
    energyDependencyShift: (energyDependency(record) - energyDependency(initial)) * 100,
    environmentalShift: record.environment.pressure - initial.environment.pressure,
  };
}

/** Applied experience converges toward a bounded reference, independently of equipment upgrades. */
export function technologyDiffusion(economy: ResourceEconomy | undefined, technology: number): number {
  if (!economy || technology >= 80) return 0;
  const skilled = Object.entries(economy.current.facilities).reduce((total, [id, facility]) =>
    total + (facility.output > 0 && economy.facilities[id].level >= 4 ? facility.employed[2] : 0), 0);
  return ((80 - technology) / 30) * .045 * (1 - Math.exp(-skilled / 4500));
}

/** Restore same-profile test saves after a catalog revision, without synthesizing past production. */
export function reconcileResourceFacilities(economy: ResourceEconomy, profile: ResourceProfile): ResourceEconomy {
  if (economy?.version !== 1 || economy.profileId !== profile.id || !economy.facilities || !economy.current?.facilities) return economy;
  const sites = Object.values(profile.facilities);
  const previous = economy.current.facilities;
  if (Object.keys(economy.facilities).length === sites.length && Object.keys(previous).length === sites.length
    && sites.every(({ id }) => economy.facilities[id] && previous[id])) return economy;

  const facilities: ResourceEconomy['facilities'] = {};
  const observations: ResourceEconomy['current']['facilities'] = {};
  for (const site of sites) {
    const state = facilities[site.id] = economy.facilities[site.id] ?? { ...site.initial };
    observations[site.id] = previous[site.id] ?? emptyFacilityMonth(site, facilityParameters(site, state.level).efficiency, state.status);
  }
  return { ...economy, facilities, current: { ...economy.current, facilities: observations } };
}

export function validResourceEconomy(economy: ResourceEconomy, nationId: string, date: string): boolean {
  const profile = economy && resolveResourceProfile(economy);
  if (profile?.nationId !== nationId) return false;
  if (!profile || economy?.version !== 1 || economy.profileId !== profile.id || !economy.current?.regions || !economy.current.facilities
    || !economy.reserves || !economy.renewableStocks || !economy.valuation || !economy.conditions?.imports
    || !Number.isFinite(economy.conditions.hydro) || !economy.history?.initial || !Array.isArray(economy.history.monthly)
    || !Array.isArray(economy.history.annual) || economy.history.monthly.length > MONTHLY_HISTORY_LIMIT) return false;
  if (!Object.values(economy.conditions.imports).every(value => Number.isFinite(value) && value >= 0)) return false;
  for (const id of Object.keys(profile.facilities)) {
    const state = economy.facilities?.[id];
    const result = economy.current.facilities[id];
    if (!state || !Object.hasOwn(MODERNIZATION, state.level) || !Object.hasOwn(STATUS_LABELS, state.status)
      || !(state.condition >= 0 && state.condition <= 1) || !result || !(result.output >= 0 && Number.isFinite(result.output))) return false;
  }
  for (const { id, reserve } of Object.values(profile.deposits)) {
    if (reserve.kind !== 'unknown' && !(economy.reserves[id] >= 0 && economy.reserves[id] <= reserve.amount)) return false;
  }
  return Object.keys(profile.territories).every(id => !!economy.current.regions[id])
    && isValidIsoDate(economy.history.initial.from) && economy.history.initial.from <= date
    && (!economy.history.monthly.length || latestResources(economy).to <= date);
}
