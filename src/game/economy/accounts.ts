import type { Nation } from '../types';
import { ACTIVITY_BY_ID } from './activities';
import { EMPTY_FLOWS, populationSize, workingAge } from './demography';
import { count, employment, vacancies } from './labor';
import { realValueAdded } from './production';
import { ECONOMIC_SECTORS, GRADES, type EconomyFigures, type EconomySnapshot, type RegionEconomy, type TerritorialEconomy } from './types';

const emptySectors = () => ({
  agricultura: { realValueAdded: 0, employed: 0 }, industria: { realValueAdded: 0, employed: 0 },
  tecnologia: { realValueAdded: 0, employed: 0 }, servicios: { realValueAdded: 0, employed: 0 },
  energia: { realValueAdded: 0, employed: 0 }, construccion: { realValueAdded: 0, employed: 0 },
});

export function annualizedGrowth(previous: number, current: number, months: number): number {
  return previous > 0 && months > 0 ? (Math.pow(current / previous, 12 / months) - 1) * 100 : 0;
}

export const economyMonth = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));

export function economyGrowthReference(history: TerritorialEconomy['history'], date: string) {
  const end = economyMonth(date);
  const from = history.monthly.find(snapshot => economyMonth(snapshot.date) === end - 12) ?? history.initial;
  return { from, months: end - economyMonth(from.date) };
}

export function unemploymentRate(figures: Pick<EconomyFigures, 'active' | 'employed'>): number {
  const active = count(figures.active);
  return active > 0 ? (1 - count(figures.employed) / active) * 100 : 0;
}

export function perCapita(gdp: number, population: number): number {
  return population > 0 ? gdp * 1_000_000_000 / population : 0;
}

export function summarizeRegion(region: RegionEconomy, priceIndex: number, productTaxRate: number): EconomyFigures {
  const figures: EconomyFigures = {
    population: populationSize(region.population), workingAge: workingAge(region.population), active: [...region.active],
    employed: [0, 0, 0], vacancies: [0, 0, 0], flows: { ...region.flows }, realGdp: 0, nominalGdp: 0,
    growth: region.growth, development: region.development, sectors: emptySectors(),
  };
  for (const [id, activity] of Object.entries(region.activities)) {
    const sector = figures.sectors[ACTIVITY_BY_ID[id].sector];
    const workers = employment(activity);
    const open = vacancies(activity);
    const value = realValueAdded(activity);
    sector.realValueAdded += value;
    sector.employed += count(workers);
    for (const grade of GRADES) {
      figures.employed[grade] += workers[grade];
      figures.vacancies[grade] += open[grade];
    }
  }
  figures.realGdp = count(Object.values(figures.sectors).map(sector => sector.realValueAdded)) * (1 + productTaxRate);
  figures.nominalGdp = figures.realGdp * priceIndex;
  return figures;
}

export function populationWeightedValue<T>(rows: readonly T[], population: (row: T) => number, value: (row: T) => number) {
  let total = 0, weighted = 0;
  for (const row of rows) {
    const residents = population(row);
    total += residents;
    weighted += value(row) * residents;
  }
  return total ? weighted / total : 0;
}

export function takeSnapshot(economy: Pick<TerritorialEconomy, 'regions' | 'priceIndex' | 'productTaxRate'>,
  date: string, growth: number, developmentTechnology?: number): EconomySnapshot {
  const regions = Object.fromEntries(Object.values(economy.regions).map(region =>
    [region.id, summarizeRegion(region, economy.priceIndex, economy.productTaxRate)]));
  const national: EconomyFigures = {
    population: 0, workingAge: 0, active: [0, 0, 0], employed: [0, 0, 0], vacancies: [0, 0, 0], flows: { ...EMPTY_FLOWS },
    realGdp: 0, nominalGdp: 0, growth, development: 0, sectors: emptySectors(),
  };
  for (const region of Object.values(regions)) {
    for (const key of ['population', 'workingAge', 'realGdp', 'nominalGdp'] as const) national[key] += region[key];
    for (const grade of GRADES) {
      national.active[grade] += region.active[grade];
      national.employed[grade] += region.employed[grade];
      national.vacancies[grade] += region.vacancies[grade];
    }
    for (const key of Object.keys(EMPTY_FLOWS) as (keyof EconomyFigures['flows'])[]) national.flows[key] += region.flows[key];
    for (const sector of ECONOMIC_SECTORS) {
      national.sectors[sector].realValueAdded += region.sectors[sector].realValueAdded;
      national.sectors[sector].employed += region.sectors[sector].employed;
    }
  }
  national.development = populationWeightedValue(Object.values(regions), region => region.population, region => region.development);
  return { date, national, regions, developmentTechnology };
}

export function latestEconomy(economy: TerritorialEconomy): EconomySnapshot {
  return economy.history.monthly.at(-1) ?? economy.history.initial;
}

export function economyTimeline(economy: TerritorialEconomy, annualFlows = false): EconomySnapshot[] {
  const { initial, annual, monthly } = economy.history;
  const timeline = annualFlows ? [initial, ...monthly, ...annual] : [initial, ...annual, ...monthly];
  return [...new Map(timeline
    .map(snapshot => [snapshot.date, snapshot])).values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function projectEconomy(nation: Nation, economy: TerritorialEconomy): Nation {
  const current = latestEconomy(economy).national;
  return { ...nation, gdp: current.nominalGdp, gdpGrowth: economy.history.monthly.length ? current.growth : economy.trend,
    population: current.population / 1_000_000 };
}
