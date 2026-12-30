import { activityTradeInputs, goods } from '../exchange/demand';
import { productName } from '../exchange/catalog';
import { tourismDemandActivities } from '../exchange/tourism';
import { tradeProductIds } from '../exchange/tradeReadings';
import { ordinaryActivityInputs } from '../resources/demand';
import { resolveResourceProfile } from '../resources/model';
import { activityForSite, GENERATORS, SITE_ACTIVITIES } from '../resources/technologies';
import type { GameState } from '../types';
import { latestEconomy } from './accounts';
import { ACTIVITIES, ACTIVITY_BY_ID } from './activities';
import { count, employment, vacancies } from './labor';
import { realValueAdded, unconstrainedValueAdded } from './production';
import { productionByActivity } from './queries';

const aggregateGoods = new Set(goods.map(activity => activity.id));
const generators = Object.values(GENERATORS);
const powerActivities = new Set(generators.map(row => row.activity));

function activityProducts(state: GameState) {
  const resources = state.territorialEconomy?.resources;
  const profile = resources && resolveResourceProfile(resources);
  const available = new Set(tradeProductIds(state));
  const physical = new Map<string, Set<string>>();
  for (const site of Object.values(profile?.facilities ?? {})) {
    if (site.kind !== 'extraction' || resources?.facilities[site.id]?.status === 'cerrada') continue;
    const id = activityForSite(site);
    const products = physical.get(id) ?? new Set<string>();
    products.add(site.resource);
    physical.set(id, products);
  }
  // These resources enter their respective activity even without an individual installation in the scenario.
  physical.set('pesca', new Set(['pesca']));
  physical.set('forestal', new Set(['madera']));
  return (id: string) => {
    const output = [
      ...(aggregateGoods.has(id) ? [`act/${id}`] : []),
      ...(powerActivities.has(id) ? ['electricidad'] : []),
      ...(id === 'refino' ? ['derivados'] : []),
      ...(physical.get(id) ?? []),
    ];
    const travel = tourismDemandActivities.includes(id) && available.has('viajes');
    return { output, markets: [...output.filter(product => available.has(product)), ...(travel ? ['viajes'] : [])], travel };
  };
}

export function tradeProductActivities(state: GameState, product: string) {
  const products = activityProducts(state);
  return ACTIVITIES.flatMap(activity => {
    const origin = products(activity.id);
    const role = origin.output.includes(product) ? 'producer'
      : product === 'viajes' && origin.travel ? 'tourism' : undefined;
    return role ? [{ activity, role }] : [];
  });
}

function activityInputs(state: GameState, activityId: string) {
  const physical = state.territorialEconomy?.resources;
  const requires = new Set<string>(activityTradeInputs(activityId));
  if (physical) {
    if (!SITE_ACTIVITIES.has(activityId)) {
      const profile = ordinaryActivityInputs(activityId);
      if (profile.electricity > 0) requires.add('electricidad');
      for (const [resource, scale] of Object.entries(profile.materials)) if (scale > 0) requires.add(resource);
    } else {
      const sites = resolveResourceProfile(physical)?.facilities ?? {};
      for (const [id, reading] of Object.entries(physical.current.facilities)) {
        const site = sites[id];
        if (!site || activityForSite(site) !== activityId) continue;
        if (reading.electricity > 0) requires.add('electricidad');
        for (const [resource, amount] of Object.entries(reading.inputs ?? {})) if (amount > 0) requires.add(resource);
      }
      if (activityId === 'refino') requires.add('petroleo');
      for (const generator of generators) if (generator.activity === activityId && generator.fuel) requires.add(generator.fuel);
    }
  }
  return [...requires].filter(id => productName(id));
}

export function activityCatalogue(state: GameState) {
  const rows = productionByActivity(Object.values(state.territorialEconomy?.regions ?? {}));
  const measured = new Map(rows.map(row => [row.definition.id, row]));
  return ACTIVITIES.map(definition => ({ definition, figures: measured.get(definition.id) }));
}

export function economicActivityReading(state: GameState, id: string) {
  const definition = ACTIVITY_BY_ID[id];
  const economy = state.territorialEconomy;
  if (!definition || !economy) return;
  const allRegions = Object.values(economy.regions);
  const [figures] = productionByActivity(allRegions, id);
  const snapshot = latestEconomy(economy);
  const period = economy.history.monthly.length ? snapshot.date : undefined;
  const rows = allRegions.flatMap(region => {
    const activity = region.activities[id];
    if (!activity) return [];
    return [{ regionId: region.id, name: region.name, activity, valueAdded: realValueAdded(activity),
      employed: count(employment(activity)), vacancies: count(vacancies(activity)) }];
  }).sort((a, b) => b.valueAdded - a.valueAdded || b.employed - a.employed);
  let totalPotential = 0, supported = 0;
  for (const { activity } of rows) {
    if (activity.physicalValueAdded !== undefined || activity.supplyFactor === undefined) continue;
    const potential = unconstrainedValueAdded(activity);
    totalPotential += potential;
    supported += potential * activity.supplyFactor;
  }
  const employed = figures && count(figures.employed);
  const posts = figures ? count(figures.employed) + count(figures.vacancies) : undefined;
  const presence = !!figures && (figures.valueAdded > 0 || (employed ?? 0) > 0);
  const { output, markets, travel } = activityProducts(state)(id);
  const inputs = activityInputs(state, id);
  const available = new Set(tradeProductIds(state));
  return { definition, figures, rows, period, presence, output, markets, travel,
    inputs: inputs.map(product => ({ product, canOpen: available.has(product) })),
    employed, posts,
    supply: totalPotential > 0 ? supported / totalPotential : undefined,
    utilisation: figures && figures.capacity > 0 && (period || !SITE_ACTIVITIES.has(id)) ? figures.valueAdded / figures.capacity : undefined };
}
