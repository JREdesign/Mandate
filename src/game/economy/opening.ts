import { addMonths } from '../calendar';
import { initialBasket } from '../exchange/demand';
import { planExchange } from '../exchange/trade';
import type { ProductionSignal } from '../exchange/types';
import { createResourceEconomy, resolveResourceProfile } from '../resources/model';
import type { GameState } from '../types';
import { projectEconomy, takeSnapshot } from './accounts';
import { ACTIVITY_BY_ID } from './activities';
import { count, jobsWithReplacementVacancies, staffingRatio } from './labor';
import { marketDemandFactor, realValueAdded } from './production';
import type { ActivityState, RegionEconomy } from './types';

function prepareRegion(region: RegionEconomy, signals: Record<string, ProductionSignal>): RegionEconomy {
  const startingValue: Record<string, number> = {};
  const projectedValue: Record<string, number> = {};
  const projected = Object.entries(region.activities).map(([id, activity]) => {
    // Installed facilities have their own job requirements and physical valuation.
    if (activity.physicalValueAdded !== undefined) return { id, activity };
    const jobs = jobsWithReplacementVacancies(activity.staff);
    if (!count(jobs)) return { id, activity };
    const fill = staffingRatio({ jobs, staff: activity.staff });
    const baseDemand = activity.demand / fill;
    const plan: ActivityState = { ...activity, jobs, baseDemand, capacity: activity.capacity / fill,
      demand: baseDemand * marketDemandFactor(signals[id]) };
    const { sector } = ACTIVITY_BY_ID[id];
    startingValue[sector] = (startingValue[sector] ?? 0) + realValueAdded(activity);
    projectedValue[sector] = (projectedValue[sector] ?? 0) + realValueAdded(plan);
    return { id, activity: plan, sector };
  });
  const activities = Object.fromEntries(projected.map(({ id, activity, sector }) => {
    if (!sector || !projectedValue[sector]) return [id, activity];
    // Fit the seasonal mix to the approved regional and sector totals at the same prices.
    const scale = startingValue[sector] / projectedValue[sector];
    const demand = activity.demand * scale;
    const capacity = activity.capacity * scale;
    return [id, { ...activity, demand, capacity, baseDemand: activity.baseDemand! * scale,
      workersPerUnit: count(activity.jobs) / Math.min(capacity, demand) }];
  }));
  return { ...region, activities };
}

export function calibrateEconomicOpening(state: GameState): GameState {
  const { territorialEconomy: economy, exchange, currentDate: date } = state;
  if (!economy || !exchange) return state;
  const nation = state.nations[economy.nationId];
  // The trade plan for the opening month provides conditions, without settling or advancing the campaign.
  const { context, extra } = planExchange({ ...state, currentDate: addMonths(date, 1) });
  const regions = Object.fromEntries(Object.entries(economy.regions).map(([id, region]) =>
    [id, prepareRegion(region, context.signals[id])]));
  const next = { ...economy, regions };
  const initial = takeSnapshot(next, date, 0, nation.technology);
  const profile = economy.resources && resolveResourceProfile(economy.resources);
  const resources = profile ? createResourceEconomy({ ...profile, market: context.markets }, regions,
    date, nation.technology, state.civic.seed, initial.national.realGdp,
    { roadFuel: context.roadFuel, constructionOrders: extra }) : economy.resources;
  const calibrated = { ...next, resources, history: { ...economy.history, initial } };
  return { ...state, territorialEconomy: calibrated,
    exchange: { ...exchange, basket: initialBasket(calibrated) },
    nations: { ...state.nations, [nation.id]: projectEconomy(nation, calibrated) } };
}
