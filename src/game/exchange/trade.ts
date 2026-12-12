import { emptyCapital } from './history';
import { latestEconomy } from '../economy/accounts';
import { ACTIVITIES, ACTIVITY_BY_ID } from '../economy/activities';
import { staffingRatio } from '../economy/labor';
import { realValueAdded } from '../economy/production';
import { ECONOMIC_SECTORS, type EconomicSector } from '../economy/types';
import { businessSeat } from '../enterprises/profile';
import { clamp } from '../policies';
import { RESOURCES } from '../resources/catalog';
import { latestResources } from '../resources/history';
import { addMonths } from '../calendar';
import { DAYS_PER_YEAR, marketPrice } from '../resources/market';
import { resolveResourceProfile } from '../resources/model';
import { SITE_ACTIVITIES } from '../resources/technologies';
import type { Commodity, ExternalMarket } from '../resources/types';
import { transportNetwork } from '../transportInfrastructure';
import { transportAccessibility } from '../transportNetwork';
import type { GameState } from '../types';
import { operatingCosts, quotation, rankedMarkets } from './pricing';
import { periodDays, tourismPlan, travelProduct } from './tourism';
import type { Domestic, EconomicContext, Product } from './types';
import { shock } from './world';

import { usdPerEuro } from './profiles';
const physicalSector = (id: Commodity): EconomicSector => id==='electricidad' || RESOURCES[id].category==='energetico'
  ? 'energia' : id==='pesca' || id==='madera' ? 'agricultura' : 'industria';
export const tradeValue = (p: Product, side: 'imports'|'exports')=>p.partners.reduce((n,x)=>n+x[side],0);
const transportable = (id: string) => !SITE_ACTIVITIES.has(id) && !['pesca','forestal','administracion-publica','alojamiento','restauracion','servicios-turisticos'].includes(id);

export function planExchange(state: GameState) {
  const market = state.exchange!, e = state.territorialEconomy!, physical = e.resources;
  const previous = latestEconomy(e);
  const profile = physical && resolveResourceProfile(physical);
  const last = new Map(market.products.map(p=>[p.id,p]));
  const access = profile ? transportAccessibility(transportNetwork(state.construction?.transport ?? {}),previous.regions,physical?.current.facilities) : {};
  const regions = Object.values(e.regions);
  const context: EconomicContext = {access,markets:{},signals:{},priceShift:0,drought:{}};
  const domestic:Record<string,Domestic> = {};
  const pools = Object.fromEntries(ECONOMIC_SECTORS.map(id=>[id,rankedMarkets(state,id)]));
  const costs = operatingCosts(state);
  let freight = 0;
  for (const r of regions) {
    const link = access[r.id] ?? {freight:0,passenger:0};
    const port = shock(market,'puerto',r.id);
    domestic[r.id] = {...link,freight:link.freight*(1-port),sent:0,received:0,shipping:0,destinations:{}};
    freight += domestic[r.id].freight/regions.length;
    context.drought[r.id] = shock(market,'sequia',r.id);
    context.signals[r.id] = Object.fromEntries(Object.keys(r.activities).map(id=>[id,{demand:0,cost:0,productivity:0,remove:0}]));
  }
  const quotes = new Map<Commodity,ReturnType<typeof quotation>>();
  let inflation = 0, bill = 0;
  for (const [key,base] of Object.entries(profile?.market ?? {}) as [Commodity,ExternalMarket][]) {
    const sector = physicalSector(key);
    const prior = last.get(key);
    const reference = base.price ?? marketPrice(key);
    const q = quotation(state,key,sector,pools[sector],freight,reference,prior);
    quotes.set(key,q);
    let annualImports=base.annualImports*Math.min(1,q.available);
    const previousVolume=prior?.partners.reduce((sum,p)=>sum+(p.bought??0),0)??0;
    // Surviving routes cannot take over a lost contract in a single settlement.
    if(previousVolume && (q.lost>0 || (prior?.backup??0)>0 && q.available<1)) {
      const flow=previousVolume/periodDays(addMonths(state.currentDate,-1))*DAYS_PER_YEAR;
      const ramp=Math.max(base.annualImports*.015,flow*.08);
      annualImports=Math.min(annualImports,flow*(1-q.lost/previousVolume)+ramp);
    }
    context.markets[key] = {annualImports,
      annualExports:base.annualExports*Math.min(1,q.demand),price:q.landed,exportPrice:q.sale};
    const imports = prior ? tradeValue(prior,'imports') : 0;
    inflation += imports*(q.landed/Math.max(.0001,prior?.landed ?? q.landed)-1);
    bill += imports;
    const cost = (q.landed/reference-1)*(prior?.dependence??0);
    for(const region of regions) {
      const row = context.signals[region.id];
      if(key==='electricidad') for(const signal of Object.values(row)) signal.cost += cost*.08;
      else for(const id of RESOURCES[key].activities) if(row[id]) row[id].cost += cost*.12;
    }
  }
  for(const p of market.products) if(p.id.startsWith('act/')) {
    const imports = tradeValue(p,'imports');
    inflation += imports*(p.landed/100-1)*.025;
    bill += imports*.08;
  }
  context.priceShift = clamp(inflation/Math.max(.1,bill)*3.2,-.25,.25);
  for (const r of regions) for(const [id,signal] of Object.entries(context.signals[r.id])) {
    const p = last.get('act/'+id);
    const sector = p?.sector;
    const local = market.domestic[r.id];
    if(local) signal.cost += local.shipping/Math.max(.0001,previous.regions[r.id].realGdp/12)*.15;
    if(p) {
      const out = tradeValue(p,'exports');
      signal.demand += clamp((out/(out+tradeValue(p,'imports')+.005)-.45)*.032,-.024,.024);
      signal.cost += (p.landed/100-1)*p.dependence*.12 + p.shortage*.14;
    }
    if(sector==='agricultura') signal.demand += shock(market,'cosecha',r.id)*.13-context.drought[r.id]*.12;
    if(sector==='tecnologia') signal.productivity += shock(market,'ciencia',r.id)*.002;
    signal.cost = clamp(signal.cost,-.045,.22);
  }
  for(const company of Object.values(state.enterprises?.companies??{})) {
    if(company.establishment?.stage!=='salida' || company.publicShare>.5) continue;
    for(const [region,share] of Object.entries(company.shares)) {
      const row=e.regions[region]?.activities[company.activityId];
      if(row) context.signals[region][company.activityId].remove += row.capacity*share*.65;
    }
  }
  const travel = tourismPlan(state,context);
  return {context,domestic,quotes,pools,costs,freight,last,...travel};
}

type Plan = ReturnType<typeof planExchange>;
function settleGoods(state: GameState, plan: Plan) {
  const e = state.territorialEconomy!, figures = latestEconomy(e);
  const areas = Object.values(e.regions);
  const centers = areas.map(r=>businessSeat(state.playerNationId,r.id));
  const routes = centers.map((a,i)=>centers.map((b,j)=>{
    const distance = a && b ? Math.hypot((a.lon-b.lon)*80,(a.lat-b.lat)*111) : 400;
    const access = (plan.domestic[areas[i].id].freight+plan.domestic[areas[j].id].freight)/2;
    return {j, cost:(.015 + Math.min(.13,distance*.00013))*(1-access*.64)};
  }).sort((a,b)=>a.cost-b.cost));
  const result:Product[] = [];
  for (const act of ACTIVITIES) {
    const {id,sector} = act;
    if (!transportable(id)) continue;
    const service = sector==='servicios' || sector==='construccion';
    const key = 'act/'+id;
    const q = quotation(state,key,sector,plan.pools[sector],plan.freight,100,plan.last.get(key));
    let saleable = 0, competitiveness = 0;
    const flows = areas.map(r=>{
      const row = r.activities[id];
      const sales = row ? Math.max(0,realValueAdded(row)*e.priceIndex/act.valueAddedShare/12-(plan.allocation[r.id][id]??0)) : 0;
      const link = plan.domestic[r.id];
      const reach = service ? link.passenger : link.freight;
      const tech = state.nations[state.playerNationId].technology-act.minTechnology;
      const cost = plan.context.signals[r.id][id]?.cost ?? 0;
      const edge = row ? clamp(row.productivity*staffingRatio(row)*(row.supplyFactor??1)*(.78+reach*.22+tech*.002)
        /(1+cost+plan.costs),.1,1.35) : 0;
      saleable += sales;
      competitiveness += sales*edge;
      return {id:r.id,sales,edge,offer:0,need:0};
    });
    if (!saleable) continue;
    const exportRatio = sector==='construccion' ? .012 : service ? .065 : sector==='tecnologia' ? .27 : .19;
    const addressable = saleable * exportRatio * clamp(q.demand,0,1.35);
    let sold = 0, needed = 0;
    const mobility = service ? .23 : .53;
    for(const item of flows) {
      const r = figures.regions[item.id];
      const weight = r.population/figures.national.population*.57+r.realGdp/figures.national.realGdp*.43;
      const exports = Math.min(item.sales*.42,addressable*item.edge*item.sales/saleable);
      const demand = (saleable*weight*mobility+item.sales*(1-mobility))*(1+exportRatio*.16);
      const net = item.sales-exports-demand;
      item.offer = Math.max(0,net);
      item.need = Math.max(0,-net);
      sold += exports;
    }
    // One debit and one credit per route. Distances are an impedance, not lost cargo.
    for(const [i,item] of flows.entries()) {
      if(!item.offer) continue;
      for(const {j,cost} of routes[i]) {
        const to = flows[j];
        if(!to.need || j===i) continue;
        const fee = service ? .01 : cost;
        const sent = Math.min(item.offer,to.need)*(1-fee*1.6);
        const destinations=plan.domestic[item.id].destinations;
        destinations[to.id]=(destinations[to.id]??0)+sent;
        plan.domestic[item.id].sent += sent;
        plan.domestic[to.id].received += sent;
        plan.domestic[to.id].shipping += sent*fee;
        item.offer -= sent;
        to.need -= sent;
        if(item.offer<1e-8)break;
      }
    }
    for (const item of flows) needed += item.need;
    const imported = Math.min(needed,saleable*exportRatio*q.available*1.7*clamp(100/q.landed,.45,1.28));
    const product = q.distribute(imported*q.landed/100,sold*q.sale/100,imported/Math.max(.000001,saleable-sold+imported),
      (needed-imported)/Math.max(.000001,saleable+needed));
    product.competitiveness = competitiveness/saleable;
    result.push(product);
  }
  return result;
}

export function settleExchange(state: GameState, plan: Plan): GameState {
  const e = state.territorialEconomy!, record = e.resources && latestResources(e.resources);
  // Reconcile visitor expenditure with the goods and services actually sold this month.
  for(const [region,assigned] of Object.entries(plan.allocation)) {
    const visit = plan.tourism.regions[region];
    let actual=0;
    for(const [id,value] of Object.entries(assigned)) {
      const row=e.regions[region].activities[id];
      const sales=row ? realValueAdded(row)*e.priceIndex/ACTIVITY_BY_ID[id].valueAddedShare/12 : 0;
      assigned[id]=Math.min(value,sales);
      actual+=assigned[id];
    }
    const ratio=actual/Math.max(.0000001,visit.domesticSpend+visit.foreignSpend);
    visit.domesticSpend*=ratio;
    visit.foreignSpend*=ratio;
  }
  const products = settleGoods(state,plan);
  if(record) for (const [id,q] of plan.quotes) {
    const balance = id==='electricidad' ? record.power : record.materials[id];
    if(!balance) continue;
    const unit = id==='electricidad' ? 'MWh' : RESOURCES[id].unit;
    products.push(q.distribute(balance.importCost*usdPerEuro/1e9,balance.exportRevenue*usdPerEuro/1e9,
      balance.imports/Math.max(1e-8,balance.served),balance.deficit/Math.max(1e-8,balance.demand),unit,[balance.imports,balance.exports]));
  }
  products.push(travelProduct(plan.tourism));
  const n = state.nations[state.playerNationId];
  const tariffs = products.reduce((sum,p)=>sum+p.tariff,0);
  return {...state,exchange:{...state.exchange!,investment:emptyCapital(),products,domestic:plan.domestic,tourism:plan.tourism},
    nations:{...state.nations,[n.id]:{...n,treasury:n.treasury+tariffs}}};
}
