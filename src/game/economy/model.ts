import { daysBetween, isValidIsoDate } from '../calendar';
import { clamp } from '../policies';
import type { GameState, Nation } from '../types';
import { latestEconomy, perCapita, projectEconomy, summarizeRegion, takeSnapshot, unemploymentRate } from './accounts';
import { ACTIVITY_BY_ID } from './activities';
import { EMPTY_FLOWS, evolvePopulation, migrateInternally, mortalityExposure, populationSize, trainWorkers } from './demography';
import { allocateGrades, count, employment } from './labor';
import { evolveProduction, prepareActivities } from './production';
import { ECONOMIC_SECTORS, GRADES, type Counts, type EconomicSector, type EconomyFigures, type EconomySnapshot, type RegionEconomy, type RegionEconomySeed, type TerritorialEconomy } from './types';

const MONTHLY_HISTORY_LIMIT = 24;
const monthNumber = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));

function annualizedGrowth(previous: number, current: number, months: number): number {
  return previous > 0 && months > 0 ? (Math.pow(current / previous, 12 / months) - 1) * 100 : 0;
}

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

export function createTerritorialEconomy(nation: Nation, date: string, seeds: readonly RegionEconomySeed[], productTaxRate: number): TerritorialEconomy {
  const profileTotal = count(seeds.map(seed => seed.gdpWeight));
  // The regional shares allocate the scenario's existing GDP in USD billions.
  const valueAddedPerWeight = nation.gdp / (1 + productTaxRate) / profileTotal;
  const regions = Object.fromEntries(seeds.map(seed => {
    const { id, name, population, potentials } = seed;
    const activities = prepareActivities(seed, seed.gdpWeight * valueAddedPerWeight, nation.technology);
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
  return { ...economy, history };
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

function evolveMonth(economy: TerritorialEconomy, nation: Nation, date: string): TerritorialEconomy {
  const previous = latestEconomy(economy);
  const month = monthNumber(date);
  const from = economy.history.monthly.find(snapshot => monthNumber(snapshot.date) === month - 12) ?? economy.history.initial;
  const span = month - monthNumber(from.date);
  const national = previous.national;
  const attractions = Object.fromEntries(Object.values(economy.regions).map(region => {
    const figures = previous.regions[region.id];
    const opportunity = (unemploymentRate(national) - unemploymentRate(figures)) / 24;
    const relativeIncome = perCapita(figures.realGdp, figures.population) / Math.max(1, perCapita(national.realGdp, national.population)) - 1;
    const availableJobs = count(figures.vacancies) / Math.max(1, count(figures.active));
    return [region.id, clamp(opportunity + relativeIncome * .50 + availableJobs * 1.8
      + (figures.development - national.development) / 160, -1, 1)];
  }));
  const policy = (id: string) => economy.appliedPolicies[id] ?? 0;
  const education = clamp(policy('becas') * .55 - policy('tasas-universidad') * .48 + policy('investigacion') * .10, -3, 5);
  const demographics = Object.fromEntries(Object.values(economy.regions).map(region => {
    const evolved = evolvePopulation(region, attractions[region.id], clamp(policy('jubilacion'), -5, 5));
    return [region.id, { ...evolved, active: trainWorkers(evolved.active, education) }];
  }));
  const moved = migrateInternally(demographics, attractions);

  const priceIndex = economy.priceIndex * economy.accruedPrices;
  const regions = Object.fromEntries(Object.values(moved).map(region => {
    const populationChange = (populationSize(region.population) / Math.max(1, previous.regions[region.id].population) - 1) * 1200;
    const support = { agricultura: clamp(policy('ayuda-agraria'), -4, 8), industria: clamp(policy('ayuda-industrial'), -4, 8) };
    const activities = evolveProduction(region, {
      technology: nation.technology, trend: economy.trend, demandImpulse: economy.demandImpulse + clamp(policy('prestacion-paro') * .13, -.8, .8),
      sectorImpulses: economy.sectorImpulses, support, research: clamp(policy('investigacion'), -3, 6),
      laborCost: clamp(policy('smi') * .25 + policy('cotizacion-patronal') * .13, -2.6, 3.8),
      workingHours: policy('jornada'), populationChange,
    }, month);
    const evolved = { ...region, activities };
    const figures = summarizeRegion(evolved, priceIndex, economy.productTaxRate);
    return [region.id, { ...evolved,
      growth: annualizedGrowth(from.regions[region.id].realGdp, figures.realGdp, span),
      development: clamp(region.development + (developmentTarget(figures, nation.technology) - region.development) * .022, 0, 100),
    }];
  }));
  const next = {
    ...economy, regions, priceIndex, accruedPrices: 1, demandImpulse: economy.demandImpulse * .60,
    sectorImpulses: Object.fromEntries(Object.entries(economy.sectorImpulses).map(([key, value]) => [key, value * .60])),
  };
  const snapshot = takeSnapshot(next, date, 0);
  snapshot.national.growth = annualizedGrowth(from.national.realGdp, snapshot.national.realGdp, span);
  return { ...next, history: {
    ...economy.history, monthly: [...economy.history.monthly, snapshot].slice(-MONTHLY_HISTORY_LIMIT),
    annual: date.slice(5, 7) === '01' ? [...economy.history.annual, snapshot] : economy.history.annual,
  } };
}

export function advanceTerritorialDay(state: GameState): GameState {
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
  const monthly = evolveMonth({ ...daily, priceImpulse }, nation, currentDate);
  return { ...state, territorialEconomy: monthly, nations: { ...state.nations, [nation.id]: projectEconomy({ ...nation, inflation }, monthly) } };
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
        && Number.isFinite(activity.growth);
    });
    return activityStateValid && validFigures(summarizeRegion(region, economy.priceIndex, economy.productTaxRate));
  });
}
