import { fiscalSignals } from '../finance/taxes';
import { addMonths, daysBetween } from '../calendar';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { staffingRatio } from '../economy/labor';
import { realValueAdded } from '../economy/production';
import { clamp } from '../policies';
import type { Demand } from '../resources/demand';
import type { GameState } from '../types';
import { securityEconomicSignal } from '../interior/model';
import { destinations, routeProfile, winterSun } from './profiles';
import { blocked, tradePolicyDate } from './policy';
import { nearby, shock } from './world';
import type { EconomicContext, Product, Tourism, Visit } from './types';

const spending = { alojamiento: .325, restauracion: .23, 'servicios-turisticos': .095, minorista: .115,
  'transporte-carretera': .055, 'transporte-aereo': .065, 'transporte-ferroviario': .025,
  'ocio-deporte': .055, 'cine-musica': .035 };
export const tourismDemandActivities = Object.keys(spending);
const sum = (arr: number[]) => arr.reduce((n,x)=>n+x,0);
export const periodDays = (date: string)=>daysBetween(addMonths(date,-1),date);

export function tourismPlan(state: GameState, context: EconomicContext) {
  const market = state.exchange!;
  const economy = state.territorialEconomy!;
  const home = state.nations[state.playerNationId];
  const routes = routeProfile(home.id);
  const external = routes.visitors ? routes.visitors.split(' ') : Object.keys(market.abroad)
    .sort((a,b)=>state.nations[b].gdp-state.nations[a].gdp).slice(0,12);
  const origins: Record<string,number> = {}, outbound: Record<string, number> = {};
  const month = Number(addMonths(state.currentDate,-1).slice(5,7));
  const days = periodDays(state.currentDate);
  const date = tradePolicyDate(state.currentDate);
  const summer = Math.cos((month-7.5)*Math.PI/6);
  for (const [i,id] of external.entries()) {
    const n = state.nations[id], f = market.abroad[id];
    if (!n || !f || blocked(state, id, 'viajes', date)) continue;
    const weight = Math.pow(i+1,-.84) * (.54+nearby(state,id)*.49);
    origins[id] = weight * clamp(1 + n.gdpGrowth*.04 - n.inflation*.016 - shock(market,'crisis',id)*.6,.15,1.3);
    outbound[id] = weight * f.appeal/65 * clamp(n.stability/75,.25,1.1);
  }
  const visitors = sum(Object.values(origins));
  const travel = sum(Object.values(outbound));
  const provisional = Object.values(economy.regions).map(region=>{
    const id = region.id;
    const [beach,culture,urban,rural,mountain,business,ratio] = destinations[id] ?? [1,2,2,3,1,1,41000];
    const weight = beach+culture+urban+rural+mountain+business;
    const season = 1 + (beach*summer*(winterSun.has(id)?-.24:1.04) + culture*summer*.19 + urban*summer*.08 +
      rural*summer*.59 + mountain*(.53*Math.cos((month-1)*Math.PI/3)) - business*summer*.38)/weight;
    const hotels = region.activities.alojamiento;
    const restaurants = region.activities.restauracion;
    const base = hotels ?? restaurants;
    const staff = base ? staffingRatio(base) : 0;
    const capacity = (hotels?.capacity ?? (restaurants?.capacity ?? 0)*.35);
    const beds = Math.floor(capacity*ratio*clamp(staff,0,1));
    const transient = shock(market,'festival',id)*12 + shock(market,'hallazgo',id)*5;
    const pressure = economy.resources?.current.regions[id]?.environment.pressure ?? 0;
    const access = context.access[id]?.passenger ?? 0;
    const safety = securityEconomicSignal(state, id).confidence;
    const target = clamp(14+weight*.85 + region.development*.21 + access*16 + home.stability*.2 +
      staff*10 - pressure*.18 - home.inflation*.52 + transient + (market.landmarks[id] ?? 0) + safety * 14 -
      shock(market,'incendio',id)*13 - (market.tourism?.regions[id]?.saturation ?? 0)*.07,8,98);
    const previous = market.tourism?.regions[id]?.appeal ?? target;
    const appeal = previous+(target-previous)*.19;
    const draw = Math.pow(beds,.78) * appeal;
    return { region, id, season, appeal, beds, draw, beach, urban, rural, business, mountain, culture };
  });
  const scale = sum(provisional.map(v=>v.draw)) || 1;
  const fiscal = fiscalSignals(state);
  const domesticDemand = fiscal.purchasing*home.population*1e6*3.13/12*clamp(1+(home.gdpGrowth-2)*.012-(home.inflation-2)*.013,.65,1.14);
  const foreignDemand = clamp(1 - fiscal.prices * .012,.65,1.3)*home.population*1e6*routes.touristScale/12 * clamp(visitors/3.2,0,1.25);
  const extra: Demand[] = [];
  const allocation: Record<string, Record<string,number>> = {};
  const regions: Record<string,Visit> = {};
  for (const p of provisional) {
    const {id,region,beds,season,appeal,beach,rural,urban,business,culture} = p;
    const factor = p.draw/scale*season*clamp(appeal/71,.4,1.32);
    const domesticWant = domesticDemand*factor*(.91+rural*.06);
    const foreignWant = foreignDemand*factor*(.56+beach*.128+urban*.034);
    const stay = 3.65 + beach*.16 - business*.095;
    const longer = stay + 2.4 + beach*.11;
    const wanted = domesticWant*stay + foreignWant*longer;
    const fraction = Math.min(1,beds*days/Math.max(1,wanted));
    const domestic = Math.floor(domesticWant*fraction), international = Math.floor(foreignWant*fraction);
    const nights = Math.min(beds*days,Math.round(domestic*stay+international*longer));
    const occupancy = nights/Math.max(1,beds*days);
    const crowd = nights / days / Math.max(1000,region.population.adults);
    const saturation = clamp((occupancy-.78)*128 + crowd*138 + (1-fraction)*39 - (context.access[id]?.passenger??0)*12,0,100);
    const prices = economy.priceIndex * (1 + urban*.032 + business*.025 + culture*.011 + occupancy*.08);
    let domesticSpend = domestic*stay*89*prices/1e9;
    let foreignSpend = international*longer*181*prices/1e9;
    const weights = Object.entries(spending).filter(([key])=>region.activities[key]);
    const total = sum(weights.map(([,w])=>w)) || 1;
    const assigned = allocation[id] = {} as Record<string,number>;
    for (const [key,w] of weights) {
      const row = region.activities[key], share = ACTIVITY_BY_ID[key].valueAddedShare;
      const available = realValueAdded(row)*economy.priceIndex/(12*share);
      const paid = Math.min((domesticSpend+foreignSpend)*w/total,available*.87);
      assigned[key] = paid;
      const signal = context.signals[id][key];
      const intensity = key === 'alojamiento' || key === 'servicios-turisticos' ? .74 : .29;
      // Replace the tourist component of existing demand every month, preserving its underlying trend.
      const seasonal = (season - 1)*.52 + (appeal/71-1)*.27 + (occupancy-.63)*.25;
      signal.demand += intensity * clamp(seasonal + (paid/Math.max(.00001,available)-.33)*.22,-.58,.42);
    }
    const fulfilled = sum(Object.values(assigned))/Math.max(.0000001,domesticSpend+foreignSpend);
    domesticSpend *= fulfilled;
    foreignSpend *= fulfilled;
    regions[id] = {domestic,international,nights,beds,domesticSpend,foreignSpend,occupancy,appeal,season,saturation};
    // Overnight household demand is additional to the operating inputs of the firms.
    extra.push({regionId:id,sector:'hogares',use:'residential',electricity:nights*.0025,inputs:{agua:nights*.09}});
  }
  const sources: Record<string,number> = {}, targets: Record<string,number> = {};
  let remaining = sum(Object.values(regions).map(v=>v.international));
  for (const [i,[id,w]] of Object.entries(origins).entries()) {
    sources[id] = i===Object.keys(origins).length-1 ? remaining :
      Math.floor(sum(Object.values(regions).map(v=>v.international))*w/visitors);
    remaining -= sources[id];
  }
  const outgoing = home.population*.43/12 * (1+summer*.37)*1.13*economy.priceIndex*clamp(travel/3.25,0,1.32);
  for (const [id,w] of Object.entries(outbound)) targets[id] = travel ? outgoing*w/travel : 0;
  const tourism: Tourism = {regions,sources,destinations:targets,outgoing};
  return { tourism, extra, allocation };
}

export function travelProduct(t: Tourism): Product {
  const exports = sum(Object.values(t.regions).map(r=>r.foreignSpend));
  const visitors = sum(Object.values(t.sources));
  const partners = [...new Set([...Object.keys(t.sources),...Object.keys(t.destinations)])].map(partner=>({partner,
    imports:t.destinations[partner]??0,exports:exports*(t.sources[partner]??0)/Math.max(1,visitors)}));
  return {id:'viajes',sector:'servicios',service:true,price:0,landed:0,sale:0,dependence:0,shortage:0,tariff:0,
    partners,backup:0,concentration:Math.max(0,...partners.map(p=>p.imports/Math.max(.00001,t.outgoing))), alternatives:Math.max(0,partners.length-1)};
}
