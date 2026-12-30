import { clamp } from '../policies';
import { bilateralRelation } from '../diplomacy/relations';
import { tradeOutreachBonus } from '../diplomacy/service';
import { closingContracts } from './deliveries';
import { currentValue, taxActive } from '../policies';
import type { GameState } from '../types';
import type { EconomicSector } from '../economy/types';
import type { Product, PartnerFlow } from './types';
import { nearby, shock } from './world';
import { activeAgreement, isTradePolicy, suppliers, tradePolicyDate } from './policy';
import { union, usdPerEuro } from './profiles';

export function rankedMarkets(state: GameState, sector: EconomicSector) {
  const abroad = state.exchange!.abroad;
  const values = Object.entries(abroad).map(([id,f])=>{
    const n = state.nations[id];
    const value = n.population > .02 ? (f.capacity[sector] + f.logistics*.38) * Math.pow(n.gdp,.31)
      * (.47 + nearby(state,id)) * (sector === 'tecnologia' ? n.technology/75 : 1) : 0;
    return {id,value};
  });
  return values.sort((a,b)=>b.value-a.value).slice(0,8).map(x=>x.id);
}

export function quotation(state: GameState, id: string, sector: EconomicSector, pool: string[], freight: number,
  base: number, last?: Product, annual?: { purchases: number; sales: number; technology?: number }) {
  const market = state.exchange!;
  const preferred = suppliers(state,id);
  const candidates = preferred ?? pool;
  const date = tradePolicyDate(state.currentDate);
  const agreements = market.agreements.filter(a => isTradePolicy(a.kind) && !a.contract && activeAgreement(a, date) && (a.product === '*' || a.product === id));
  const contracts = closingContracts(state, id);
  const links = [...new Set([...candidates,...agreements.map(a=>a.partner).filter(k=>!preferred || preferred.includes(k)), ...contracts.map(a => a.partner)])];
  const options = links.flatMap((partner,i) => {
    const n = state.nations[partner];
    const f = market.abroad[partner];
    if (!n || !f || !n.population) return [];
    const deals = agreements.filter(a => a.partner === partner);
    const embargo = deals.some(a=>a.kind==='embargo');
    const supply = deals.some(a=>a.kind==='suministro');
    const free = deals.some(a=>a.kind==='comercial');
    const exempt = sector==='servicios' || sector==='construccion' || free || union.has(state.playerNationId) && union.has(partner);
    const duty = exempt || !taxActive(state.civic, 'arancel') ? 0
      : (deals.find(a=>a.kind==='arancel')?.rate ?? currentValue(state.civic, 'arancel')) / 100;
    const distance = 1 - nearby(state,partner);
    const friction = distance * .075 + (100-f.logistics) * .00055 + (1-freight) * .038
      + (free || union.has(state.playerNationId) && union.has(partner) ? 0 : .035);
    const restriction = shock(market,'restriccion',partner);
    const crisis = shock(market,'crisis',partner);
    const blocked = shock(market,'interrupcion',partner);
    const confidence = clamp(.8+(bilateralRelation(state, partner) ?? 50)*.004,.8,1.16);
    const access = embargo ? 0 : confidence * (free ? 1.18 : 1) * (1 - restriction*.9);
    const resource = preferred ? (.67 + f.resources*.004 + f.energy*.002) : .6 + f.capacity[sector]*.006;
    const share = id==='gas' && i===0 ? .35 : id==='gas' ? [.26,.14,.10,.08,.07][i-1] ?? .02 : 1/Math.pow(i+1,.78);
    const weight = share * (preferred ? 1 : Math.pow(n.gdp/1000,.19));
    const exportable = resource * clamp(n.stability/65,.25,1.05) * (1-blocked) * (1-crisis*.65);
    const offer = weight * access * exportable * (supply ? 1.28 : 1) * (1 + (preferred ? tradeOutreachBonus(state, partner, 'suministro') : 0))
      / (1 + duty + friction);
    const want = weight * access * clamp(1 + n.gdpGrowth*.04 + shock(market,'demanda',partner)*.45 - crisis*.8,.05,1.8)
      * (1 - duty*.6) * Math.min(1.2,Math.sqrt(n.gdp/170)) * (1 + tradeOutreachBonus(state, partner, 'exportacion')) / (1+friction);
    const pressure = n.inflation/120 + (sector==='energia' ? shock(market,'energia',partner)*.75 : 0);
    const capacity = f.capacity[sector]/100;
    const canProduce = n.technology >= (annual?.technology??0) && (!preferred || preferred.includes(partner));
    const potential = n.gdp * (preferred ? .095 : .022) * capacity * resource * Math.min(1, access);
    return [{partner,weight,offer:canProduce?offer:0,want,friction,duty,pressure,
      sales:potential, purchases:n.gdp*.018*Math.min(1,access)}];
  });
  const sum = (key: 'weight'|'offer'|'want')=>options.reduce((n,k)=>n+k[key],0);
  const total = sum('weight') || 1;
  // Limit each route before normalisation, including small markets admitted through agreements.
  if(annual) for(const option of options) {
    if(annual.purchases>0) option.offer=Math.min(option.offer,option.sales*total/(annual.purchases*1.9));
    if(annual.sales>0) option.want=Math.min(option.want,option.purchases*total/(annual.sales*1.35));
  }
  const offered=sum('offer'), wanted=sum('want');
  const capacity = offered/total;
  const demand = wanted/total;
  // Additional suppliers build a limited reserve over successive settlements.
  const unavailable = new Set(options.filter(o=>o.offer<=0).map(o=>o.partner));
  const lost = last?.partners.reduce((s,p)=>s+(unavailable.has(p.partner)?p.bought??0:0),0)??0;
  const backup = capacity < .8 ? Math.min(.38, (last?.backup ?? 0) + .065, capacity*.9) : 0;
  const available = clamp(capacity + backup,0,1.12);
  const exposure = options.reduce((n,k)=>n+k.pressure*k.offer/Math.max(.000001,offered),0);
  const target = clamp(1 + (demand - capacity)*.48 + exposure + (last?.shortage ?? 0)*.35,.67,2.4);
  const prior = (last?.price ?? base)/base;
  const price = base * (prior + clamp((target-prior)*.21,-.055,.095));
  const rates = options.map(option=>({...option,inbound:option.offer/(offered||1), outbound:option.want/(wanted||1)}));
  const surcharge = rates.reduce((n,r)=>n+r.inbound*(1+r.friction)*r.duty,0);
  const logistics = rates.reduce((n,r)=>n+r.inbound*r.friction,0);
  const landed = price*(1+logistics+surcharge+(backup ? .12*backup : 0));
  const sale = price*clamp(.895 + demand*.042 - (1-freight)*.03,.72,1.05);
  const distribute = (imports: number,exports: number,dependence: number,shortage: number,unit?: string,
    quantities?: [number,number], residual?: readonly { partner: string; inbound: number; outbound: number }[]): Product => {
    const pool = residual ? rates.map(route => ({ ...route, ...residual.find(row => row.partner === route.partner) })) : rates;
    const freightCharge = residual ? pool.reduce((sum, route) => sum + route.inbound * route.friction, 0) : logistics;
    const duties = residual ? pool.reduce((sum, route) => sum + route.inbound * (1 + route.friction) * route.duty, 0) : surcharge;
    const partners: PartnerFlow[] = pool.filter(r=>r.inbound || r.outbound).map(r=>({
      partner:r.partner,imports:imports*r.inbound*(1+r.friction)*(1+r.duty)/(1+freightCharge+duties),
      exports:exports*r.outbound,...(quantities && {bought:quantities[0]*r.inbound,sold:quantities[1]*r.outbound}) }));
    return { id,sector,price,priceChange:last?landed/Math.max(.00001,last.landed)-1:0,landed:quantities?.[0] ? imports*1e9/usdPerEuro/quantities[0] : landed,sale,unit,dependence,shortage,backup,partners,
      service:sector==='servicios' || sector==='construccion',
      concentration:imports ? Math.max(0,...partners.map(p=>p.imports/imports)) : 0,
      alternatives:Math.max(0,pool.filter(r=>r.inbound>.025).length-1),tariff:imports*duties/(1+freightCharge+duties) };
  };
  return { available, demand, price, landed, sale, distribute, lost, routes: rates };
}

export function operatingCosts(state: GameState) {
  return clamp((currentValue(state.civic,'smi')-1100)/7200 + (currentValue(state.civic,'cotizacion-patronal')-30)/240
    + (currentValue(state.civic,'sociedades')-25)/330,-.12,.25);
}
