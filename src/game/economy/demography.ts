import { clamp } from '../policies';
import { allocateGrades, allocatePeople, count } from './labor';
import { GRADES, type Counts, type PopulationFlows, type PopulationStock, type RegionEconomy } from './types';

export const EMPTY_FLOWS: PopulationFlows = {
  births: 0, deaths: 0, immigration: 0, emigration: 0, internalArrivals: 0, internalDepartures: 0,
};

export function populationSize(population: PopulationStock): number {
  return population.children + population.adults + population.seniors;
}

export function workingAge(population: PopulationStock): number {
  return population.adults + population.seniors;
}

export function mortalityExposure(population: PopulationStock): number {
  return population.children * .00035 + population.adults * .0024 + population.seniors * .036;
}

function takePopulation(population: PopulationStock, total: number): PopulationStock {
  const [children, adults, seniors] = allocateGrades(Math.min(total, populationSize(population)),
    [population.children, population.adults, population.seniors]);
  return { children, adults, seniors };
}

function addPopulation(base: PopulationStock, change: PopulationStock, sign = 1): PopulationStock {
  return {
    children: base.children + sign * change.children,
    adults: base.adults + sign * change.adults,
    seniors: base.seniors + sign * change.seniors,
  };
}

function participantsLeaving(active: Counts, population: PopulationStock, leaving: PopulationStock): Counts {
  const employedOrSeeking = count(active);
  const retiredActive=Math.min(employedOrSeeking,Math.max(employedOrSeeking-population.adults,population.seniors*.045));
  const leavingActive=leaving.adults*(employedOrSeeking-retiredActive)/Math.max(1,population.adults)
    + leaving.seniors*retiredActive/Math.max(1,population.seniors);
  const remaining=workingAge(population)-workingAge(leaving);
  return allocateGrades(Math.min(workingAge(leaving),employedOrSeeking,
    Math.max(employedOrSeeking-remaining,Math.round(leavingActive))), active);
}

export function transferInternalResidents(origin: RegionEconomy, destination: RegionEconomy, residents: number): [RegionEconomy, RegionEconomy] {
  const transfer = takePopulation(origin.population, residents);
  const moved = populationSize(transfer);
  const participants = participantsLeaving(origin.active, origin.population, transfer);
  const from = origin.active.map((value, grade) => value - participants[grade]) as Counts;
  const to = destination.active.map((value, grade) => value + participants[grade]) as Counts;
  return [
    { ...origin, population: addPopulation(origin.population, transfer, -1), active: from,
      flows: { ...origin.flows, internalDepartures: origin.flows.internalDepartures + moved } },
    { ...destination, population: addPopulation(destination.population, transfer), active: to,
      flows: { ...destination.flows, internalArrivals: destination.flows.internalArrivals + moved } },
  ];
}

export function evolvePopulation(region: RegionEconomy, attraction: number, retirementShift: number, externalMobility = 1,
  openingResidents=populationSize(region.population), jobProspects=0, policyExits = 1, incidentDeaths = 0): RegionEconomy {
  const { population, active } = region;
  const natural: PopulationStock = {
    children: population.children - Math.round(population.children * .00035 * region.mortalityScale / 12),
    adults: population.adults - Math.round(population.adults * .0024 * region.mortalityScale / 12),
    seniors: population.seniors - Math.round(population.seniors * .036 * region.mortalityScale / 12),
  };
  const survival = incidentDeaths ? addPopulation(natural, takePopulation(natural, incidentDeaths), -1) : natural;
  const births = Math.round(survival.adults * region.birthRate / 12);
  const ofAge = Math.round(survival.children / (16 * 12));
  const older = Math.round(survival.adults / (49 * 12));
  const aged = { children: survival.children + births - ofAge, adults: survival.adults + ofAge - older, seniors: survival.seniors + older };
  // Immigration starts from a flow at origin, not a forever-compounding share of the destination.
  const pull=clamp(attraction*.21+jobProspects,-.68,.42);
  const immigration = Math.round(openingResidents*region.immigrationRate*(1+pull)*externalMobility/12);
  const emigration = Math.round(populationSize(population)*region.emigrationRate*(1-pull*.45)*externalMobility*policyExits/12);
  const departed = takePopulation(aged, emigration);
  const [children, adults, seniors] = allocateGrades(immigration, [.14, .80, .06]);
  const nextPopulation = addPopulation(addPopulation(aged, departed, -1), { children, adults, seniors });

  const deathLoss = participantsLeaving(active, population, addPopulation(population, survival, -1));
  const activeAfterDeaths = active.map((value, grade) => value - deathLoss[grade]) as Counts;
  const emigrationLoss = participantsLeaving(activeAfterDeaths, aged, departed);
  const retiring = Math.min(count(activeAfterDeaths) - count(emigrationLoss),
    Math.round(older * clamp(region.adultParticipation - retirementShift * .055, .38, .90)));
  const retirementLoss = allocateGrades(retiring, activeAfterDeaths.map((value, grade) => value - emigrationLoss[grade]) as Counts);
  const entrants = allocateGrades(Math.round(ofAge * .48), [.31, .49, .20]);
  const immigrantsActive = allocateGrades(Math.round(adults * .68), [.43, .36, .21]);
  const emerging = activeAfterDeaths.map((value, grade) =>
    value - emigrationLoss[grade] - retirementLoss[grade] + entrants[grade] + immigrantsActive[grade]) as Counts;

  const adultTarget = nextPopulation.adults * clamp(region.adultParticipation + attraction * .035 + retirementShift * .013, .42, .94);
  const target = Math.min(workingAge(nextPopulation), Math.round(adultTarget + nextPopulation.seniors * .045));
  const change = Math.round((target - count(emerging)) * .055);
  const entering = allocateGrades(Math.max(0, change), [.40, .37, .23]);
  const leaving = allocateGrades(Math.max(0, -change, count(emerging) - workingAge(nextPopulation)), emerging);
  for (const grade of GRADES) emerging[grade] += entering[grade] - leaving[grade];

  return {
    ...region, population: nextPopulation, active: emerging,
    flows: { ...EMPTY_FLOWS, births, deaths: populationSize(population) - populationSize(survival),
      immigration, emigration: populationSize(departed) },
  };
}

export function trainWorkers(active: Counts, education: number): Counts {
  const reach = clamp(1 + education * .23, .42, 2.4);
  const toMedium = Math.round(active[0] * .020 * reach / 12);
  const toHigh = Math.round(active[1] * .016 * reach / 12);
  const toBasic = Math.round(active[1] * .006 / 12);
  const loseHigh = Math.round(active[2] * .009 / 12);
  return [active[0] - toMedium + toBasic, active[1] + toMedium - toHigh - toBasic + loseHigh, active[2] + toHigh - loseHigh];
}

export function migrateInternally(regions: Record<string, RegionEconomy>, attractions: Record<string, number>, mobility = 1): Record<string, RegionEconomy> {
  const result = { ...regions };
  const all = Object.values(regions);
  if (all.length < 2) return result;
  const population = all.reduce((sum, region) => sum + populationSize(region.population), 0);
  const average = all.reduce((sum, region) => sum + attractions[region.id] * populationSize(region.population), 0) / population;
  const receivers = all.filter(region => attractions[region.id] > average + .02);
  const weights = receivers.map(region => Math.sqrt(populationSize(region.population)) * (attractions[region.id] - average));
  if (!receivers.length) return result;
  for (const origin of all) {
    const gap = average - attractions[origin.id];
    if (gap <= .02) continue;
    const departures = Math.round(populationSize(origin.population) * clamp(gap * .013, 0, .012) * mobility / 12);
    const moves = allocatePeople(departures, weights);
    receivers.forEach((destination, i) => {
      if (!moves[i]) return;
      const [from, to] = transferInternalResidents(result[origin.id], result[destination.id], moves[i]);
      result[origin.id] = from;
      result[destination.id] = to;
    });
  }
  return result;
}
