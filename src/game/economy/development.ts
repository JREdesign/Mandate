import { addMonths } from '../calendar';
import { clamp } from '../policies';
import { latestEconomy, perCapita, populationWeightedValue, unemploymentRate } from './accounts';
import { count } from './labor';
import { ECONOMIC_SECTORS, type EconomyFigures, type TerritorialEconomy } from './types';

export const DEVELOPMENT_MONTHLY_ADJUSTMENT = .022;

export function developmentTarget(figures: EconomyFigures, technology: number) {
  const skill = figures.active[2] / Math.max(1, count(figures.active));
  const sectors = Object.values(figures.sectors);
  const added = count(sectors.map(sector => sector.realValueAdded));
  const diversity = added ? 1 - count(sectors.map(sector => (sector.realValueAdded / added) ** 2)) : 0;
  const perResident = perCapita(figures.realGdp, figures.population);
  const perWorker = perCapita(figures.realGdp, count(figures.employed));
  const employment = 100 - unemploymentRate(figures);
  const factors = [
    { id: 'base', points: 12, limit: 12 },
    { id: 'technology', points: technology * .28, limit: 28, input: technology },
    { id: 'income', points: clamp(perResident / 2_500, 0, 27), limit: 27, input: perResident },
    { id: 'productivity', points: clamp(perWorker / 12_000, 0, 9), limit: 9, input: perWorker },
    { id: 'employment', points: employment * .10, limit: 10, input: employment },
    { id: 'qualification', points: skill * 18, limit: 18, input: skill * 100 },
    { id: 'diversity', points: diversity * 8, limit: 8 * (1 - 1 / ECONOMIC_SECTORS.length) },
  ] as const;
  const raw = count(factors.map(factor => factor.points));
  return { target: clamp(raw, 0, 100), raw, factors };
}

export const stepDevelopment = (effective: number, target: number) =>
  clamp(effective + (target - effective) * DEVELOPMENT_MONTHLY_ADJUSTMENT, 0, 100);

export function developmentReading(economy: TerritorialEconomy, regionId?: string) {
  const snapshot = latestEconomy(economy);
  const initial = economy.history.initial;
  const regional = Object.values(snapshot.regions);
  const technology = snapshot.developmentTechnology;
  const current = regionId ? snapshot.regions[regionId] : snapshot.national;
  if (!current) return;
  const opening = snapshot === initial;
  const initialScore = regionId ? initial.regions[regionId]?.development : initial.national.development;
  const prior = economy.history.monthly.at(-2) ?? initial;
  const previous = !opening && addMonths(prior.date, 1) === snapshot.date ? prior : undefined;
  const previousScore = regionId ? previous?.regions[regionId]?.development : previous?.national.development;
  const rows = Object.entries(snapshot.regions).map(([id, figures]) => {
    const calculation = technology === undefined ? undefined : developmentTarget(figures, technology);
    return { id, figures, calculation, weight: snapshot.national.population ? figures.population / snapshot.national.population : 0 };
  });
  const read = technology === undefined ? undefined : regionId ? developmentTarget(current, technology) : (() => {
    if (!regional.length) return;
    const factors = rows[0].calculation!.factors.map((factor, index) => ({
      id: factor.id, limit: factor.limit, points: populationWeightedValue(rows, row => row.figures.population,
        row => row.calculation!.factors[index].points),
    }));
    return { target: populationWeightedValue(rows, row => row.figures.population, row => row.calculation!.target),
      raw: count(factors.map(factor => factor.points)), factors };
  })();
  // With the current month's weights, the remaining change is the movement of the regional indices.
  const previousReweighted = !regionId && previous && rows.every(row => previous.regions[row.id])
    ? populationWeightedValue(rows, row => row.figures.population, row => previous.regions[row.id].development) : undefined;
  return { snapshot, opening, initialScore, effective: current.development, previousScore,
    previousDate: previous?.date, previousWasOpening: previous === initial, previousReweighted,
    target: read?.target, limitChange: read ? read.target - read.raw : undefined,
    factors: read?.factors, rows };
}
