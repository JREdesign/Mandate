import { clamp } from '../policies';
import { SITE_ACTIVITIES } from '../resources/technologies';
import type { ProductiveInvestment } from '../enterprises/types';
import type { ProductionSignal } from '../exchange/types';
import { ACTIVITIES, ACTIVITY_BY_ID, activityPotential, type ActivityDefinition } from './activities';
import { allocateGrades, allocatePeople, count, emptyStaff, employment, matchWorkers, staffingRatio } from './labor';
import { ECONOMIC_SECTORS, GRADES, type ActivityState, type Counts, type EconomicSector, type RegionEconomy, type RegionEconomySeed } from './types';

const INITIAL_SPECIALTIES: Record<EconomicSector, number> = {
  agricultura: 13, industria: 15, tecnologia: 8, servicios: 18, energia: 6, construccion: 7,
};

export function realValueAdded(activity: ActivityState): number {
  return activity.physicalValueAdded ?? unconstrainedValueAdded(activity) * (activity.supplyFactor ?? 1);
}

export function unconstrainedValueAdded(activity: ActivityState): number {
  return Math.min(activity.capacity, activity.demand) * activity.productivity * staffingRatio(activity);
}

interface SiteAllocation { jobs: Counts; weight: number }
export function prepareActivities(seed: RegionEconomySeed, valueAdded: number, technology: number,
  sites?: Record<string, SiteAllocation>): Record<string, ActivityState> {
  const scale = count(Object.values(seed.sectorWeights));
  const rows = ECONOMIC_SECTORS.flatMap(sector => {
    const sectorValue = valueAdded * seed.sectorWeights[sector] / scale;
    if (sectorValue <= 0) return [];
    const ranked = ACTIVITIES.filter(activity => activity.sector === sector && activity.minTechnology <= technology)
      .filter(activity => !sites || !SITE_ACTIVITIES.has(activity.id) || !!sites[activity.id])
      .map(activity => ({ activity, weight: sites?.[activity.id]
        ? sites[activity.id].weight / (sector === 'energia' ? 485 : 330)
        : activity.weight * activityPotential(activity, seed.potentials) }))
      .filter(row => row.weight > 0)
      .sort((a, b) => b.weight - a.weight);
    if (!ranked.length) throw new Error('Falta una actividad inicial para ' + sector);
    const limit = Math.min(INITIAL_SPECIALTIES[sector], 2 + Math.floor(Math.log2(1 + seed.employed / 1000) * 2));
    const selected = ranked.filter(({ activity }, i) => i < limit || !!sites?.[activity.id] || seed.referenceActivities?.includes(activity.id));
    const sectorTotal = count(selected.map(row => row.weight));
    return selected.map(({ activity, weight }) => ({ activity, value: sectorValue * weight / sectorTotal }));
  });
  const siteJobs = rows.reduce((sum, row) => sum + count(sites?.[row.activity.id]?.jobs ?? []), 0);
  const employed = allocatePeople(seed.employed - siteJobs, rows.map(row => sites?.[row.activity.id] ? 0 : row.value * row.activity.workersPerUnit));

  return Object.fromEntries(rows.map(({ activity, value }, i) => {
    const jobs = sites?.[activity.id]?.jobs ?? allocateGrades(employed[i], activity.workforce);
    const staff = emptyStaff();
    for (const grade of GRADES) staff[grade][grade] = jobs[grade];
    return [activity.id, { demand: value, capacity: value * 1.075, productivity: 1, jobs, staff,
      ...(sites?.[activity.id] ? { physicalValueAdded: value } : {}),
      workersPerUnit: count(jobs) / value, growth: 0, idleMonths: 0 } satisfies ActivityState];
  }));
}

export interface ProductionConditions {
  signals?: Record<string, ProductionSignal>;
  technology: number;
  trend: number;
  demandImpulse: number;
  sectorImpulses: Partial<Record<EconomicSector, number>>;
  support: Partial<Record<EconomicSector, number>>;
  research: number;
  laborCost: number;
  workingHours: number;
  populationChange: number;
  additionalPublicJobs?: number;
}

const SECTOR_TRENDS: Record<EconomicSector, number> = {
  agricultura: -.3, industria: .03, tecnologia: .85, servicios: .12, energia: -.1, construccion: -.05,
};

export function marketDemandFactor(signal?: ProductionSignal): number {
  return Math.max(.05, 1 + (signal?.demand ?? 0) - (signal?.cost ?? 0) * .32);
}

function updateActivity(activity: ActivityState, definition: ActivityDefinition, potential: number, conditions: ProductionConditions,
  financed?: ProductiveInvestment): ActivityState {
  const { sector, workforce } = definition;
  const support = conditions.support[sector] ?? 0;
  const staffed = staffingRatio(activity);
  const researchExposure = sector === 'tecnologia' ? 1 : sector === 'industria' ? .35 : .10;
  const inputScarcity = 1 - (activity.supplyFactor ?? 1);
  const costPressure = conditions.laborCost * (.35 + workforce[0] * .7) + inputScarcity * 4.5;
  const hours = clamp(1 + conditions.workingHours * .012, .83, 1.12);
  const technicalRoom = clamp((conditions.technology - definition.minTechnology) / 80, 0, 1);
  const demandRate = conditions.trend * .53 + SECTOR_TRENDS[sector] + (potential - 1) * .55
    + conditions.demandImpulse + (conditions.sectorImpulses[sector] ?? 0) + support * .24
    + conditions.populationChange * (sector === 'servicios' || sector === 'construccion' ? .54 : .17)
    - costPressure - (1 - staffed) * 5.2;
  const signal = conditions.signals?.[definition.id];
  const baseDemand = (activity.baseDemand ?? activity.demand) * (1-(signal?.remove??0)/Math.max(.00001,activity.capacity)) * (1 + clamp(demandRate, -15, 11) / 1200) + (financed?.demand ?? 0);
  const demand = baseDemand * marketDemandFactor(signal);
  // A funded order book raises desired construction plant while the work lasts.
  const sustainedOrders=sector==='construccion' ? Math.max(0,demand-baseDemand) : 0;
  const intendedCapacity = (baseDemand+sustainedOrders) * clamp((1.075 + support * .026) * (.54 + staffed * .46), .44, 1.34);
  const adjustment = clamp((intendedCapacity - activity.capacity) * .13, -activity.capacity * .023, activity.capacity * .022);
  const capacity = Math.max(.00001, activity.capacity - (signal?.remove ?? 0) + (financed ? Math.min(0, adjustment) + financed.capacity : adjustment));
  const productivityRate = .47 + technicalRoom * .43 + conditions.research * researchExposure * .42 - (1 - staffed) * 1.45;
  const productivity = clamp(activity.productivity + clamp(productivityRate, -2, 3) / 1200 + (financed?.productivity ?? 0) + (signal?.productivity ?? 0), .60, 2.25);
  const standardJobs = Math.max(1, Math.round(Math.min(capacity, demand) * activity.workersPerUnit
    * (1 - inputScarcity * .48) * (1 + clamp(financed?.employment ?? 0, 0, .18)) / (Math.sqrt(productivity) * hours)));
  const jobs = allocateGrades(Math.max(1, standardJobs + (definition.id === 'administracion-publica' ? conditions.additionalPublicJobs ?? 0 : 0)), workforce);
  const idleMonths = staffed < .31 && realValueAdded(activity) < .035 ? activity.idleMonths + 1 : 0;
  return { ...activity, capacity, demand, productivity, jobs, idleMonths, unsoldShare: 0,
    ...(signal && { baseDemand, inputPremium: signal.cost }) };
}

function potentialEntrant(region: RegionEconomy, conditions: ProductionConditions, monthIndex: number, physical: boolean) {
  if (monthIndex % 4 !== 0 || conditions.trend + conditions.demandImpulse < -.8) return undefined;
  const workers: Counts = [...region.active];
  let existingValue = 0;
  for (const activity of Object.values(region.activities)) {
    const occupied = employment(activity);
    for (const grade of GRADES) workers[grade] -= occupied[grade];
    existingValue += realValueAdded(activity);
  }
  const scale = clamp(existingValue * .0015, .012, .18);
  const opportunities = ACTIVITIES.filter(definition => !Object.hasOwn(region.activities, definition.id)
    && definition.minTechnology <= conditions.technology && (!physical || !SITE_ACTIVITIES.has(definition.id)));
  let best: { score: number; definition: ActivityDefinition; jobs: Counts } | undefined;
  for (const definition of opportunities) {
    const potential = activityPotential(definition, region.potentials);
    const boost = (conditions.support[definition.sector] ?? 0) * .1;
    const research = definition.sector === 'tecnologia' ? conditions.research * .12 : 0;
    const score = potential + boost + research + conditions.demandImpulse * .025;
    const jobs = allocateGrades(Math.max(8, Math.round(scale * definition.workersPerUnit)), definition.workforce);
    const scarce = GRADES.some(grade => count(workers.slice(grade)) < count(jobs.slice(grade)));
    if (potential < .65 || score < 1.03 || scarce || (best && score <= best.score)) continue;
    best = { score, definition, jobs };
  }
  if (!best) return undefined;
  const { definition, jobs } = best;
  return { id: definition.id, state: { capacity: scale * 1.08, demand: scale, productivity: .96,
    workersPerUnit: definition.workersPerUnit, jobs, staff: emptyStaff(), growth: 0, idleMonths: 0 } satisfies ActivityState };
}

export function evolveProduction(region: RegionEconomy, conditions: ProductionConditions, monthIndex: number,
  siteLabor?: Record<string, { jobs: Counts }>, investment?: Record<string, ProductiveInvestment>): Record<string, ActivityState> {
  const activities: Record<string, ActivityState> = {};
  for (const [id, activity] of Object.entries(region.activities)) {
    if (siteLabor && SITE_ACTIVITIES.has(id)) continue;
    const definition = ACTIVITY_BY_ID[id];
    const funded = investment && id !== 'administracion-publica' ? investment[id] ?? NO_INVESTMENT : undefined;
    const next = updateActivity(activity, definition, activityPotential(definition, region.potentials), conditions, funded);
    if (next.idleMonths < 18) activities[id] = next;
  }
  for (const [id, { jobs }] of Object.entries(siteLabor ?? {})) {
    const base = region.activities[id];
    activities[id] = base ? { ...base, jobs } : {
      jobs, staff: emptyStaff(), capacity: .01, demand: .01, productivity: 1, workersPerUnit: 0, idleMonths: 0, growth: 0,
    };
  }
  const entrant = investment ? undefined : potentialEntrant(region, conditions, monthIndex, !!siteLabor);
  if (entrant) activities[entrant.id] = entrant.state;
  for (const [id, funded] of Object.entries(investment ?? {})) {
    const definition = ACTIVITY_BY_ID[id];
    if (activities[id] || !definition || SITE_ACTIVITIES.has(id) || funded.capacity < .001 || definition.minTechnology > conditions.technology) continue;
    activities[id] = { capacity: funded.capacity, demand: funded.demand, productivity: .96 + funded.productivity,
      workersPerUnit: definition.workersPerUnit, jobs: allocateGrades(Math.round(funded.demand * definition.workersPerUnit), definition.workforce),
      staff: emptyStaff(), growth: 0, idleMonths: 0 };
  }
  const matched = matchWorkers(region.active, activities);
  for (const [id, activity] of Object.entries(matched)) {
    const previous = region.activities[id];
    const base = previous ? realValueAdded(previous) : 0;
    activity.growth = base > .0001 ? (realValueAdded(activity) / base - 1) * 100 : 0;
  }
  return matched;
}

const NO_INVESTMENT: ProductiveInvestment = { capacity: 0, productivity: 0, demand: 0, employment: 0 };
