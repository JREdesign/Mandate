import { initialBasket } from './demand';
import { addMonths } from '../calendar';
import type { GameState, Nation } from '../types';
import { clamp } from '../policies';
import { randomDraw } from '../random';
import { ECONOMIC_SECTORS } from '../economy/types';
import { withInheritedAlliances } from '../diplomacy/scenario';
import { specialists, routeProfile } from './profiles';
import type { EconomyAbroad, Exchange, Sectors, ShockKind } from './types';

export const sectors = (value = 0) => Object.fromEntries(ECONOMIC_SECTORS.map(id => [id, value])) as Sectors;
export const shock = (market: Exchange, kind: ShockKind, id: string) =>
  market.shocks.find(s => s.kind === kind && s.target === id)?.intensity ?? 0;
const round = (n: number) => Math.round(n * 1e5) / 1e5;
export const bounded = (n: number) => round(clamp(n, 0, 100));

function profile(n: Nation, seed: number): EconomyAbroad {
  const capacity = sectors();
  const development = bounded(n.technology * .52 + n.stability * .24 + Math.min(24, n.gdp / Math.max(.001, n.population) * .55));
  const unemployment = bounded(14 - development * .11 + randomDraw(seed, 'paro/'+n.id, 6));
  for (const id of ECONOMIC_SECTORS) {
    const specialist = specialists[id]?.includes(n.id);
    capacity[id] = bounded((specialist ? 42 : 5) + randomDraw(seed, id+'/'+n.id, 22)
      + (id === 'tecnologia' ? n.technology ** 2 / 180 : development * .32));
  }
  return { development, unemployment, employed: round(n.population * .54 * (1 - unemployment / 100)),
    logistics: bounded(development * .72 + n.stability * .26), appeal: bounded(n.prestige * .62 + n.stability * .36),
    capital: round(n.gdp * development * .00012), capacity, energy: capacity.energia, relation: 50,
    resources: bounded(capacity.energia * .6 + capacity.agricultura * .4) };
}

export function startExchange(state: GameState): GameState {
  const basket=state.exchange?.basket ?? (state.territorialEconomy && initialBasket(state.territorialEconomy));
  if (state.exchange) {
    const market = state.exchange.basket || !basket ? state.exchange : { ...state.exchange, basket };
    const exchange = withInheritedAlliances(state, market, false);
    return exchange === state.exchange ? state : { ...state, exchange };
  }
  const abroad = Object.fromEntries(Object.values(state.nations).filter(n => n.id !== state.playerNationId)
    .map(n => [n.id, profile(n, state.civic.seed)]));
  const exchange = withInheritedAlliances(state, { abroad, basket, products: [], domestic: {}, agreements: [], last: {}, shocks: [], events: [],
    landmarks: {}, history: { monthly: [], annual: [] } }, true);
  return { ...state, exchange };
}

export function worldGrowth(state: GameState) {
  let total = 0, value = 0;
  for (const nation of Object.values(state.nations)) {
    if (nation.id === state.playerNationId) continue;
    total += nation.gdp;
    value += nation.gdp * nation.gdpGrowth;
  }
  return value / Math.max(.001, total);
}

export function evolveWorld(state: GameState): GameState {
  const prior = state.exchange!;
  const nations = { ...state.nations };
  const retain = addMonths(state.currentDate,-60);
  const agreements=prior.agreements.filter(a=>(a.cancelled??(a.accepted?a.end:a.announced))>=retain);
  const market = { ...prior, agreements, abroad: { ...prior.abroad }, shocks: prior.shocks.filter(s => s.end > state.currentDate) };
  const global = worldGrowth(state);
  const links: Record<string, number> = {};
  for (const product of prior.products) for (const p of product.partners)
    links[p.partner] = (links[p.partner] ?? 0) + p.imports - p.exports;
  for (const [id, old] of Object.entries(prior.abroad)) {
    if (id === state.playerNationId) continue;
    const n = nations[id];
    if (!n || !n.population) continue;
    const noise = (key: string) => randomDraw(state.civic.seed, state.currentDate + '/' + id + '/' + key, 1001) / 500 - 1;
    const crisis = shock(market,'crisis',id) + shock(market,'interrupcion',id) * .5;
    const innovation = shock(market,'avance',id);
    const demand = shock(market,'demanda',id);
    const bilateral = clamp((links[id] ?? 0) * 12 / Math.max(1,n.gdp), -.1,.1);
    const technology = bounded(n.technology + .017 + noise('ciencia') * .055 + innovation * .21);
    const stability = clamp(bounded(n.stability + noise('estabilidad') * .49 - crisis * .9 + bilateral), 12, 98);
    const growthTarget = 1.75 + (global - 2) * .23 + (stability - 60) * .035 + (old.resources - 40) * .008
      + (technology - old.development) * .025 + (old.logistics - 50) * .007 + bilateral * 10 - crisis * 11 + demand * 4;
    const gdpGrowth = round(clamp(n.gdpGrowth * .86 + growthTarget * .14 + noise('ciclo') * .54,-12,12));
    const inflation = round(clamp(n.inflation * .94 + .06 * (2 + crisis * 9 + (70-stability)*.04) + noise('ipc')*.19,-1,35));
    const population = n.population * (1 + clamp((64-old.development)*.024 + (stability-50)*.009,-1,2.4)/1200);
    const gdp = n.gdp * (1 + gdpGrowth / 1200);
    nations[id] = { ...n, gdp, gdpGrowth, population, stability, technology, inflation };
    const unemployment = round(clamp(old.unemployment * .955 + (9 - gdpGrowth + crisis * 6) * .045 + noise('paro') * .12,1,45));
    const capacity = { ...old.capacity };
    for (const sector of ECONOMIC_SECTORS) capacity[sector] = bounded(capacity[sector] +
      (gdpGrowth - 1.7) * .028 + noise(sector) * .29 + (sector === 'tecnologia' ? innovation * .6 : 0));
    const development = bounded(old.development + (technology * .69 + stability * .31 - old.development) * .012);
    const outlay = prior.investment?.origins[id] ?? 0;
    market.abroad[id] = { ...old, capacity, development, unemployment, employed: round(population*.54*(1-unemployment/100)),
      resources: bounded(old.resources + shock(market,'recursos',id)*1.6 + noise('recursos')*.06),
      logistics: bounded(old.logistics + (development - old.logistics)*.008 - crisis*.32),
      appeal: bounded(old.appeal + shock(market,'destino',id)*1.7 + noise('turismo')*.22 - crisis),
      capital: round(Math.max(0,old.capital*.94 + gdp*development*.0000072*(1+shock(market,'inversion',id)) - outlay)),
      energy: bounded(old.energy + (capacity.energia - old.energy)*.09 + shock(market,'recursos',id)) };
  }
  return { ...state, nations, exchange: market };
}

export function nearby(state: GameState, partner: string) {
  return routeProfile(state.playerNationId).nearby.split(' ').includes(partner) ? 1 :
    state.nations[partner]?.continentId === state.nations[state.playerNationId].continentId ? .62 : .18;
}
