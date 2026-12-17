import { fiscalSignals } from '../finance/taxes';
import { addMonths, daysBetween, isValidIsoDate } from '../calendar';
import { clamp } from '../policies';
import { latestResources } from '../resources/history';
import { SPAIN_TRANSPORT, transportNetwork } from '../transportInfrastructure';
import { NO_ACCESS, transportAccessibility } from '../transportNetwork';
import type { Demand } from '../resources/demand';
import { createResourceEconomy, closeResourceMonth, materialStress, resolveResourceProfile, technologyDiffusion, validResourceEconomy } from '../resources/model';
import type { ResourceProfile } from '../resources/types';
import { groupSiteLabor, planSiteLabor, seedSiteLabor } from '../resources/workforce';
import type { GameState, Nation } from '../types';
import { annualizedGrowth, latestEconomy, perCapita, projectEconomy, summarizeRegion, takeSnapshot, unemploymentRate } from './accounts';
import { ACTIVITY_BY_ID } from './activities';
import { EMPTY_FLOWS, evolvePopulation, migrateInternally, mortalityExposure, populationSize, trainWorkers } from './demography';
import { migrationPolicy } from '../interior/migration';
import { policeEmploymentOffset, securityEconomicSignal } from '../interior/model';
import { judgeEmploymentOffset } from '../justice/model';
import { emergencyDisruption } from '../interior/emergency';
import { MOBILITY_FACTORS } from '../constitution/rules';
import { allocateGrades, count, employment } from './labor';
import { evolveProduction, prepareActivities, realValueAdded } from './production';
import { ECONOMIC_SECTORS, GRADES, type Counts, type EconomicSector, type EconomyFigures, type EconomySnapshot,
  type PopulationFlows, type RegionEconomy, type RegionEconomySeed, type TerritorialEconomy } from './types';

import { MONTHLY_HISTORY_LIMIT, recordMonth, retainAnnual, yearAtClose } from '../statisticalHistory';
const monthNumber = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));

function developmentTarget(figures: EconomyFigures, technology: number): number {
  const skill = figures.active[2] / Math.max(1, count(figures.active));
  const sectors = Object.values(figures.sectors);
  const added = count(sectors.map(sector => sector.realValueAdded));
  const diversity = added ? 1 - count(sectors.map(sector => (sector.realValueAdded / added) ** 2)) : 0;
  const outputPerWorker = perCapita(figures.realGdp, count(figures.employed));
  return clamp(12 + technology * .28 + clamp(perCapita(figures.realGdp, figures.population) / 2_500, 0, 27)
    + clamp(outputPerWorker / 12_000, 0, 9) + (100 - unemploymentRate(figures)) * .10
    + skill * 18 + diversity * 8, 0, 100);
}

export function createTerritorialEconomy(nation: Nation, date: string, seeds: readonly RegionEconomySeed[], productTaxRate: number,
  resourceProfile?: ResourceProfile, seed = 0): TerritorialEconomy {
  const profileTotal = count(seeds.map(seed => seed.gdpWeight));
  // The regional shares allocate the scenario's existing GDP in USD billions.
  const valueAddedPerWeight = nation.gdp / (1 + productTaxRate) / profileTotal;
  const siteGroups = resourceProfile && groupSiteLabor(resourceProfile);
  const regions = Object.fromEntries(seeds.map(seed => {
    const { id, name, population, potentials } = seed;
    const activities = prepareActivities(seed, seed.gdpWeight * valueAddedPerWeight, nation.technology,
      siteGroups ? seedSiteLabor(siteGroups[id]) : undefined);
    const unemployed = allocateGrades(seed.active - seed.employed, [.58, .34, .08]);
    const active: Counts = [...unemployed];
    for (const activity of Object.values(activities)) {
      const staffed = employment(activity);
      for (const grade of GRADES) active[grade] += staffed[grade];
    }

    const region: RegionEconomy = {
      id, name, population: { ...population }, potentials, activities, active, flows: { ...EMPTY_FLOWS },
      birthRate: seed.births / Math.max(1, population.adults),
      mortalityScale: seed.deaths / Math.max(1, mortalityExposure(population)),
      immigrationRate: seed.immigration / populationSize(population),
      emigrationRate: seed.emigration / populationSize(population),
      adultParticipation: clamp((seed.active - population.seniors * .045) / Math.max(1, population.adults), .42, .94),
      growth: 0, development: 0,
    };
    region.development = developmentTarget(summarizeRegion(region, 1, productTaxRate), nation.technology);
    return [id, region];
  }));
  const economy = {
    version: 1, nationId: nation.id, regions, productTaxRate, trend: nation.gdpGrowth, priceIndex: 1, accruedPrices: 1,
    priceImpulse: 0, demandImpulse: 0, sectorImpulses: {}, appliedPolicies: {}, lastProcessedDate: date,
  } as const;
  const history = { initial: takeSnapshot(economy, date, 0), monthly: [], annual: [] };
  const resources = resourceProfile ? createResourceEconomy(resourceProfile, regions, date, nation.technology, seed, history.initial.national.realGdp) : undefined;
  return { ...economy, history, resources };
}

/** Growth impulses affect demand at the monthly update. Published GDP and real growth come from accounts. */
export function addDemandImpulse(economy: TerritorialEconomy, points: number, sector?: EconomicSector): TerritorialEconomy {
  if (!points) return economy;
  if (sector) return { ...economy, sectorImpulses: {
    ...economy.sectorImpulses, [sector]: clamp((economy.sectorImpulses[sector] ?? 0) + points, -6, 6),
  } };
  return { ...economy, demandImpulse: clamp(economy.demandImpulse + points, -7, 7) };
}

const MATERIAL_POLICIES = new Set([
  'ayuda-agraria', 'ayuda-industrial', 'investigacion', 'becas', 'tasas-universidad',
  'smi', 'jornada', 'cotizacion-patronal', 'jubilacion', 'prestacion-paro',
]);

export function hasMaterialPolicy(id: string): boolean {
  return MATERIAL_POLICIES.has(id);
}

export function applyMaterialPolicy(economy: TerritorialEconomy, id: string, target: number, share: number): TerritorialEconomy {
  const previous = economy.appliedPolicies[id] ?? 0;
  return { ...economy, appliedPolicies: { ...economy.appliedPolicies, [id]: previous + (target - previous) * share } };
}

function addPopulationFlows(first: PopulationFlows, second: PopulationFlows): PopulationFlows {
  const sum = { ...first };
  for (const id of Object.keys(EMPTY_FLOWS) as (keyof PopulationFlows)[]) sum[id] += second[id];
  return sum;
}

function recordEconomyMonth(history: TerritorialEconomy['history'], snapshot: EconomySnapshot): TerritorialEconomy['history'] {
  const year = addMonths(snapshot.date, -1).slice(0, 4);
  const accrued = history.yearFlows?.year === year ? history.yearFlows : undefined;
  const previous = accrued?.regions ?? {};
  const months = (accrued?.months ?? 0) + 1;
  const regions = Object.fromEntries(Object.entries(snapshot.regions).map(([id, figures]) => [
    id, addPopulationFlows(previous[id] ?? EMPTY_FLOWS, figures.flows),
  ]));
  const monthly = recordMonth(history.monthly, snapshot);
  if (!snapshot.date.endsWith('-01-01')) return { ...history, monthly, yearFlows: { year, months, regions } };
  const annual: EconomySnapshot = { ...snapshot, flowMonths: months,
    regions: Object.fromEntries(Object.entries(snapshot.regions).map(([id, figures]) => [id, { ...figures, flows: regions[id] }])),
    national: { ...snapshot.national, flows: Object.values(regions).reduce(addPopulationFlows, EMPTY_FLOWS) },
  };
  return { ...history, monthly, annual: retainAnnual([...history.annual, annual], snapshot.date, yearAtClose), yearFlows: undefined };
}

function evolveMonth(economy: TerritorialEconomy, nation: Nation, date: string, seed: number,
  transport: NonNullable<GameState['construction']>['transport'], orders: Demand[], mobility: { external: number; internal: number },
  investment?: NonNullable<GameState['enterprises']>['investment'], trade?: import('../exchange/types').EconomicContext,
  services: Record<string,number> = {}, state?: GameState): TerritorialEconomy {
  const previous = latestEconomy(economy);
  const month = monthNumber(date);
  const from = economy.history.monthly.find(snapshot => monthNumber(snapshot.date) === month - 12) ?? economy.history.initial;
  const span = month - monthNumber(from.date);
  const national = previous.national;
  const physical = economy.resources;
  const resourceProfile = physical && resolveResourceProfile(physical);
  const siteGroups = resourceProfile && groupSiteLabor(resourceProfile, physical);
  const previousEnvironment = physical && latestResources(physical).environment.pressure;
  const activeTransport = transport && nation.id === '724' ? transportNetwork(transport) : undefined;
  const access = trade?.access ?? (activeTransport ? transportAccessibility(activeTransport, previous.regions, physical?.current.facilities) : {});
  const baseline = nation.id === '724' && (activeTransport || trade?.access)
    ? transportAccessibility(SPAIN_TRANSPORT, previous.regions, physical?.current.facilities) : {};
  const attractions = Object.fromEntries(Object.values(economy.regions).map(region => {
    const figures = previous.regions[region.id];
    const opportunity = (unemploymentRate(national) - unemploymentRate(figures)) / 24;
    const relativeIncome = perCapita(figures.realGdp, figures.population) / Math.max(1, perCapita(national.realGdp, national.population)) - 1;
    const availableJobs = count(figures.vacancies) / Math.max(1, count(figures.active));
    const regionPressure = physical?.current.regions[region.id]?.environment.pressure ?? previousEnvironment ?? 0;
    const environment = (regionPressure - (previousEnvironment ?? regionPressure)) / 250;
    const passengerAccess = (access[region.id]?.passenger ?? 0) - (baseline[region.id]?.passenger ?? 0);
    return [region.id, clamp(opportunity + relativeIncome * .50 + availableJobs * 1.8
      + (figures.development - national.development) / 160 + passengerAccess * .25 - environment, -1, 1)];
  }));
  const policy = (id: string) => economy.appliedPolicies[id] ?? 0;
  const education = clamp(((services.educacion ?? 1) - 1) * 2 + policy('becas') * .55 - policy('tasas-universidad') * .48 + policy('investigacion') * .10, -3, 5);
  const migration = state ? migrationPolicy(state) : { entries: 1, exits: 1 };
  const incident = state?.interior?.incident;
  const demographics = Object.fromEntries(Object.values(economy.regions).map(region => {
    const local=previous.regions[region.id];
    const jobs=count(local.employed);
    const earlier=count(from.regions[region.id].employed);
    const growth=(jobs-earlier)/Math.max(1,earlier)*Math.min(3,12/span);
    const applicants=count(local.active)-jobs;
    // A vacant post attracts fewer arrivals when many local candidates are already looking for work.
    const prospects=clamp(growth*2.4+(count(local.vacancies)-applicants)/Math.max(1,count(local.active))*1.65,-.55,.29);
    const evolved = evolvePopulation(region, attractions[region.id], clamp(policy('jubilacion'), -5, 5), mobility.external * migration.entries,
      economy.history.initial.regions[region.id].population, prospects, migration.exits / migration.entries,
      incident?.date === date && incident.regionId === region.id ? incident.deaths : 0);
    return [region.id, { ...evolved, active: trainWorkers(evolved.active, education) }];
  }));
  const moved = migrateInternally(demographics, attractions, mobility.internal);

  const priceIndex = economy.priceIndex * economy.accruedPrices;
  const regions = Object.fromEntries(Object.values(moved).map(region => {
    const populationChange = (populationSize(region.population) / Math.max(1, previous.regions[region.id].population) - 1) * 1200;
    const currentAccess = access[region.id] ?? NO_ACCESS;
    const initialAccess = baseline[region.id] ?? NO_ACCESS;
    const freight = currentAccess.freight - initialAccess.freight;
    const passenger = currentAccess.passenger - initialAccess.passenger;
    const works = physical?.current.constructionMaterials?.[region.id] ?? 0;
    const support = { agricultura: clamp(policy('ayuda-agraria'), -4, 8) + freight * 2,
      industria: clamp(policy('ayuda-industrial'), -4, 8) + freight * 5 + Math.min(3, works / 220_000),
      servicios: passenger * 4, construccion: Math.min(6, works / 90_000) };
    const loss = state ? securityEconomicSignal(state, region.id).cost : 0;
    const disruption = state ? emergencyDisruption(state, region.id, previous.date, date) : 0;
    const activities = evolveProduction(region, {
      technology: nation.technology, trend: economy.trend, demandImpulse: economy.demandImpulse + clamp(policy('prestacion-paro') * .13, -.8, .8) - loss - disruption,
      sectorImpulses: economy.sectorImpulses, support, research: clamp(policy('investigacion') + ((services.ciencia ?? 1) - 1) * 3, -3, 6),
      laborCost: clamp(policy('smi') * .25 + policy('cotizacion-patronal') * .13, -2.6, 3.8),
      signals: trade?.signals[region.id], workingHours: policy('jornada'), populationChange,
      additionalPublicJobs: state ? policeEmploymentOffset(state, region.id) + judgeEmploymentOffset(state, region.id) : 0,
    }, month, siteGroups ? planSiteLabor(siteGroups[region.id]) : undefined, investment && (investment[region.id] ?? {}));
    return [region.id, { ...region, activities }];
  }));
  const fromDate = addMonths(date, -1);
  const start = physical?.history.initial.from;
  const resources = physical && resourceProfile ? closeResourceMonth(physical, trade ? { ...resourceProfile, market: trade.markets } : resourceProfile, regions, {
    drought: trade?.drought,
      roadFuel: trade?.roadFuel,
    from: start && start > fromDate ? start : fromDate, to: date, seed, technology: nation.technology, constructionOrders: orders,
  }, economy.productTaxRate) : undefined;

  for (const [regionId, evolved] of Object.entries(regions)) {
    if (resources) {
      for (const [id, activity] of Object.entries(evolved.activities)) {
        const base = realValueAdded(economy.regions[regionId].activities[id] ?? activity);
        activity.growth = base > .0001 ? (realValueAdded(activity) / base - 1) * 100 : 0;
      }
    }
    const figures = summarizeRegion(evolved, priceIndex, economy.productTaxRate);
    evolved.growth = annualizedGrowth(from.regions[regionId].realGdp, figures.realGdp, span);
    evolved.development = clamp(evolved.development + (developmentTarget(figures, nation.technology) - evolved.development) * .022, 0, 100);
  }
  const next = {
    ...economy, regions, resources, priceIndex, accruedPrices: 1, demandImpulse: economy.demandImpulse * .60,
    sectorImpulses: Object.fromEntries(Object.entries(economy.sectorImpulses).map(([key, value]) => [key, value * .60])),
  };
  const snapshot = takeSnapshot(next, date, 0);
  snapshot.national.growth = annualizedGrowth(from.national.realGdp, snapshot.national.realGdp, span);
  return { ...next, history: recordEconomyMonth(economy.history, snapshot) };
}

export function advanceTerritorialDay(state: GameState, orders: Demand[] = [], trade?: import('../exchange/types').EconomicContext): GameState {
  const { territorialEconomy: economy, currentDate } = state;
  if (!economy || economy.lastProcessedDate >= currentDate) return state;
  const nation = state.nations[economy.nationId];
  const elapsed = daysBetween(economy.lastProcessedDate, currentDate);
  const daily = {
    ...economy, lastProcessedDate: currentDate,
    accruedPrices: economy.accruedPrices * (1 + nation.inflation / 100) ** (elapsed / 365.2425),
  };
  if (monthNumber(currentDate) === monthNumber(economy.lastProcessedDate)) return { ...state, territorialEconomy: daily };
  // Event-driven inflation dissipates. The policy changes applied to the underlying rate remain.
  const inflation = daily.priceImpulse ? clamp(nation.inflation - daily.priceImpulse * .40, .2, 24) : nation.inflation;
  const priceImpulse = daily.priceImpulse + inflation - nation.inflation;
  const fiscal = fiscalSignals(state);
  const mobility = MOBILITY_FACTORS[state.constitution.provisions.circulacion];
  let monthly = evolveMonth({ ...daily, priceImpulse }, nation, currentDate, state.civic.seed, state.construction?.transport, orders,
    { ...mobility, external: mobility.external * clamp(1 - fiscal.labor * .009,.65,1.35) },
    state.enterprises?.investment, trade, state.finance?.capacity, state);
  // Wholesale scarcity reaches prices gradually. The trade bill remains outside the public accounts.
  const relativeScarcity = monthly.resources ? materialStress(latestResources(monthly.resources)) : 0;
  const scarcityInflation = clamp((relativeScarcity - .035) * .33, 0, .45);
  const taxShift = (fiscal.prices - (state.finance?.taxPrices ?? 0)) * .45;
  const projectedInflation = clamp(inflation + taxShift + scarcityInflation + (trade?.priceShift ?? 0), .2, 24);
  monthly = { ...monthly, priceImpulse: monthly.priceImpulse + projectedInflation - inflation,
    priceDrivers:{tax:taxShift,persistence:inflation-nation.inflation,scarcity:scarcityInflation,trade:trade?.priceShift??0} };
  const technology = nation.technology + technologyDiffusion(monthly.resources, nation.technology);
  return { ...state, territorialEconomy: monthly,
    nations: { ...state.nations, [nation.id]: projectEconomy({ ...nation, technology, inflation: projectedInflation }, monthly) } };
}

const nonNegative = (value: number) => Number.isFinite(value) && value >= 0;
const validCounts = (values: Counts): boolean => Array.isArray(values) && values.length === 3
  && values.every(value => Number.isSafeInteger(value) && value >= 0);

function validFigures(figures: EconomyFigures): boolean {
  return !!figures && validCounts(figures.active) && validCounts(figures.employed) && validCounts(figures.vacancies)
    && figures.employed.every((workers, grade) => workers <= figures.active[grade])
    && [figures.population, figures.workingAge, figures.realGdp, figures.nominalGdp, figures.development].every(nonNegative)
    && count(figures.active) <= figures.workingAge && figures.workingAge <= figures.population && Number.isFinite(figures.growth)
    && Object.keys(EMPTY_FLOWS).every(key => nonNegative(figures.flows?.[key as keyof EconomyFigures['flows']]))
    && ECONOMIC_SECTORS.every(sector => nonNegative(figures.sectors?.[sector]?.realValueAdded) && nonNegative(figures.sectors?.[sector]?.employed));
}

export function validTerritorialEconomy(economy: TerritorialEconomy, nationId: string, date: string, expectedIds: string[]): boolean {
  if (economy?.version !== 1 || economy.nationId !== nationId || !isValidIsoDate(economy.lastProcessedDate)
    || economy.lastProcessedDate !== date || !economy.regions || !economy.history?.initial
    || !economy.sectorImpulses || !economy.appliedPolicies
    || !Array.isArray(economy.history.monthly) || economy.history.monthly.length > MONTHLY_HISTORY_LIMIT
    || !Array.isArray(economy.history.annual) || !nonNegative(economy.productTaxRate)
    || !(economy.priceIndex > 0) || !(economy.accruedPrices > 0)
    || ![economy.priceIndex, economy.accruedPrices, economy.trend, economy.priceImpulse, economy.demandImpulse,
      ...Object.values(economy.sectorImpulses), ...Object.values(economy.appliedPolicies)].every(Number.isFinite)
    || Object.keys(economy.regions).length !== expectedIds.length) return false;

  function validSnapshot(snapshot: EconomySnapshot) {
    return !!snapshot && isValidIsoDate(snapshot.date) && snapshot.date <= date && validFigures(snapshot.national)
      && expectedIds.every(id => validFigures(snapshot.regions?.[id]));
  }
  if (![economy.history.initial, ...economy.history.monthly, ...economy.history.annual].every(validSnapshot)) return false;
  if (economy.resources && !validResourceEconomy(economy.resources, nationId, date)) return false;
  return expectedIds.every(id => {
    const region = economy.regions[id];
    if (region?.id !== id || !region.population || !region.activities || !region.potentials || !validCounts(region.active)
      || !Object.values(region.population).every(value => Number.isSafeInteger(value) && value >= 0)
      || ![region.birthRate, region.mortalityScale, region.immigrationRate, region.emigrationRate, region.adultParticipation,
        region.development, ...Object.values(region.potentials)].every(nonNegative)) return false;
    const activityStateValid = Object.entries(region.activities).every(([activityId, activity]) => {
      return !!ACTIVITY_BY_ID[activityId] && !!activity && validCounts(activity.jobs)
        && Array.isArray(activity.staff) && activity.staff.length === 3 && activity.staff.every((staff, required) =>
          validCounts(staff) && count(staff) <= activity.jobs[required] && staff.slice(0, required).every(value => value === 0))
        && [activity.capacity, activity.demand, activity.productivity, activity.workersPerUnit, activity.idleMonths].every(nonNegative)
        && (activity.supplyFactor === undefined || activity.supplyFactor >= 0 && activity.supplyFactor <= 1)
        && (activity.physicalValueAdded === undefined || nonNegative(activity.physicalValueAdded))
        && Number.isFinite(activity.growth);
    });
    return activityStateValid && validFigures(summarizeRegion(region, economy.priceIndex, economy.productTaxRate));
  });
}
