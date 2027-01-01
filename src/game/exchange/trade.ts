import { fiscalSignals } from '../finance/taxes';
import { post } from '../finance/ledger';
import { emptyCapital } from './history';
import { latestEconomy } from '../economy/accounts';
import { economicConditions } from '../economy/economicServices';
import { demandFor, exportOrientation, goods, inputAccess, purchasingPower } from './demand';
import { ACTIVITY_BY_ID } from '../economy/activities';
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
import type { Commodity, ExternalMarket } from '../resources/types';
import { transportAccessibility } from '../transportNetwork';
import { effectiveNetwork, transportAccessChanges, transportServices } from '../transport/services';
import { transportReceipts } from '../transport/fiscal';
import type { GameState } from '../types';
import { operatingCosts, quotation, rankedMarkets } from './pricing';
import { allocateDeliveryLanes, deliveredRoutes, realizedDeliveries, residualRoutes, saveDeliveryReceipts, type DeliveryLane } from './deliveries';
import { periodDays, tourismPlan, travelProduct } from './tourism';
import type { DeliveryReceipt, Domestic, EconomicContext, PartnerFlow, Product } from './types';
import { shock } from './world';

import { usdPerEuro } from './profiles';
const physicalSector = (id: Commodity): EconomicSector => id==='electricidad' || RESOURCES[id].category==='energetico'
  ? 'energia' : id==='pesca' || id==='madera' ? 'agricultura' : 'industria';
export const tradeValue = (p: Product, side: 'imports'|'exports')=>p.partners.reduce((n,x)=>n+x[side],0);

export function planExchange(state: GameState) {
  const market = state.exchange!, e = state.territorialEconomy!, physical = e.resources;
  const previous = latestEconomy(e);
  const profile = physical && resolveResourceProfile(physical);
  const last = new Map(market.products.map(p=>[p.id,p]));
  const network = effectiveNetwork(state);
  const access = profile ? transportAccessibility(network, previous.regions, physical?.current.facilities) : {};
  const mobility = transportAccessChanges(state);
  const service = transportServices(state);
  const receipts = transportReceipts(state);
  const oilHandling = network.reduce((sum, asset) => sum + (asset.kind === 'puerto-petrolero' && asset.status === 'operativa'
    ? asset.capacity * asset.condition * (.85 + .05 * asset.level) * (1 - shock(market, 'puerto', asset.points[0]?.regionId)) : 0), 0);
  const regions = Object.values(e.regions);
  const context: EconomicContext = { access, markets: {}, signals: {}, priceShift: 0, drought: {},
    roadFuel: Object.fromEntries(Object.entries(mobility).map(([id, figures]) => [id, figures.fuel])) };
  const domestic:Record<string,Domestic> = {};
  const pools = Object.fromEntries(ECONOMIC_SECTORS.map(id=>[id,rankedMarkets(state,id)]));
  const costs = operatingCosts(state);
  const fiscal = fiscalSignals(state);
  let freight = 0;
  for (const r of regions) {
    const strategic = access[r.id] ?? { freight: 0, passenger: 0 };
    const change = mobility[r.id];
    const link = access[r.id] = { freight: clamp(strategic.freight + (change?.freight ?? 0), 0, 1),
      passenger: clamp(strategic.passenger + (change?.passenger ?? 0), 0, 1) };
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
    // Dedicated fluid handling reduces route friction on existing deliveries.
    const liquid = key === 'petroleo' || key === 'derivados';
    const handling = liquid ? Math.min(.25, oilHandling / Math.max(1,
      (profile?.market.petroleo?.annualImports ?? 0) + (profile?.market.derivados?.annualImports ?? 0))) : 0;
    const q = quotation(state,key,sector,pools[sector],clamp(freight + handling, 0, 1),reference,prior,{
      purchases:base.annualImports*reference*usdPerEuro/1e9, sales:base.annualExports*reference*usdPerEuro/1e9,
    });
    quotes.set(key,q);
    let annualImports=base.annualImports*Math.min(1,q.available);
    const previousVolume=prior?.partners.reduce((sum,p)=>sum+(p.bought??0),0)??0;
    // Surviving routes cannot take over a lost contract in a single settlement.
    if(previousVolume && (q.lost>0 || (prior?.backup??0)>0 && q.available<1)) {
      const flow=previousVolume/periodDays(addMonths(state.currentDate,-1))*DAYS_PER_YEAR;
      const ramp=Math.max(base.annualImports*.015,flow*.08);
      annualImports=Math.min(annualImports,flow*(1-q.lost/previousVolume)+ramp);
    }
    const annualExports = base.annualExports * Math.min(1, q.demand);
    const fraction = periodDays(addMonths(state.currentDate, -1)) / DAYS_PER_YEAR;
    const priorityDeliveries = allocateDeliveryLanes(state, key, q.routes, {
      imports: annualImports * fraction * clamp(physical?.conditions.imports[key] ?? 1, 0, 1), exports: annualExports * fraction,
    }, { imports: q.price, exports: q.sale, fixed: usd => usd / usdPerEuro });
    context.markets[key] = {annualImports, annualExports, price:q.landed,exportPrice:q.sale,
      ...(priorityDeliveries.length && { priorityDeliveries }) };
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
    inflation += imports*(p.priceChange??0);
    bill += imports;
  }
  context.priceShift = clamp(inflation/Math.max(.1,bill)*3.2,-.25,.25);
  const roadEconomy = Math.max(.1, regions.reduce((total, region) =>
    total + ['transporte-carretera', 'logistica'].reduce((sum, id) => sum + (region.activities[id] ? realValueAdded(region.activities[id]) : 0), 0), 0) / 12);
  for (const r of regions) for(const [id,signal] of Object.entries(context.signals[r.id])) {
    const p = last.get('act/'+id);
    const sector = ACTIVITY_BY_ID[id].sector;
    const inputs=inputAccess(id,last);
    signal.cost += inputs.premium + fiscal.energy * (sector === 'industria' || sector === 'energia' ? .009 : .003);
    if (mobility[r.id]) {
      if (id === 'transporte-carretera' || id === 'logistica') {
        signal.cost += clamp(.28 * (receipts?.amount.peajes ?? 0) / roadEconomy, 0, .08) + (1 - service.freight) * .025;
        signal.productivity += service.automation * .005;
      }
      if (id === 'automocion' && receipts) {
        const burden = receipts.amount.matriculacion - receipts.inherited.matriculacion + receipts.amount.circulacion - receipts.inherited.circulacion;
        signal.demand -= clamp(burden / Math.max(.1, previous.national.realGdp / 12) * 4, -.045, .12);
      }
      if (id === 'transporte-ferroviario' || id === 'transporte-aereo' || id === 'transporte-maritimo') {
        const mode = id === 'transporte-ferroviario' ? 'ferroviario' : id === 'transporte-aereo' ? 'aereo' : 'maritimo';
        signal.demand += (service.modes[mode] - 1) * .11;
      }
    }
    signal.demand += (fiscal.purchasing - 1) * (sector === 'servicios' ? .24 : .11);
    signal.demand -= (1-inputs.coverage)*.30;
    const local = market.domestic[r.id];
    if(local) signal.cost += local.shipping/Math.max(.0001,previous.regions[r.id].realGdp/12)*.15;
    if(p) {
      const g=p.goods;
      if(g) signal.demand+=clamp((g.exported-g.unsold*2)/Math.max(.0001,g.output)*.12,-.2,.10);
    }
    if(sector==='agricultura') signal.demand += shock(market,'cosecha',r.id)*.13-context.drought[r.id]*.12;
    if(sector==='tecnologia') signal.productivity += shock(market,'ciencia',r.id)*.002;
    signal.cost = clamp(signal.cost,-.045,.22);
  }
  for(const [region,cells] of Object.entries(state.enterprises?.investment??{})) {
    for(const [id,change] of Object.entries(cells)) if(change.retired && context.signals[region]?.[id])
      context.signals[region][id].remove+=change.retired;
  }
  for(const company of Object.values(state.enterprises?.companies??{})) {
    if(company.establishment?.stage!=='salida' || company.publicShare>.5) continue;
    for(const [region,share] of Object.entries(company.shares)) {
      const row=e.regions[region]?.activities[company.activityId];
      if(row) context.signals[region][company.activityId].remove += row.capacity*share*.65;
    }
  }
  const travel = tourismPlan(state,context);
  return {context,domestic,quotes,pools,costs,freight,last,previous:previous.national,...travel};
}

type Plan = ReturnType<typeof planExchange>;

function addCommittedRoutes(product: Product, routeFlows: Map<string, PartnerFlow>, tariff: number) {
  for (const flow of product.partners) {
    const existing = routeFlows.get(flow.partner);
    routeFlows.set(flow.partner, existing ? { ...flow,
      imports: flow.imports + existing.imports, exports: flow.exports + existing.exports,
      ...(product.unit && { bought: (flow.bought ?? 0) + (existing.bought ?? 0), sold: (flow.sold ?? 0) + (existing.sold ?? 0) }),
    } : flow);
  }
  const partners = [...routeFlows.values()];
  const total = partners.reduce((sum, row) => sum + row.imports, 0);
  return { ...product, partners, tariff: product.tariff + tariff,
    concentration: total ? Math.max(...partners.map(row => row.imports / total)) : 0 };
}

function registerReceipts(state: GameState, receipts: Map<string, DeliveryReceipt>, actual: ReturnType<typeof realizedDeliveries>,
  amountScale: number, valueScale: number) {
  const period = addMonths(state.currentDate.slice(0, 7) + '-01', -1);
  for (const lane of actual) receipts.set(lane.id, { period, quantity: lane.delivered * amountScale,
    valueUSD: lane.delivered * lane.unitPrice * valueScale,
    ...(lane.delivered && lane.unitPrice !== lane.marketPrice && { referenceUSD: lane.delivered * lane.marketPrice * valueScale }),
    ...(lane.reason && { reason: lane.reason }) });
}

function settleGoods(state: GameState, plan: Plan, receipts: Map<string, DeliveryReceipt>) {
  const e = state.territorialEconomy!, figures = latestEconomy(e);
  const areas = Object.values(e.regions);
  const regions={...e.regions};
  const centers = areas.map(r=>businessSeat(state.playerNationId,r.id));
  const routes = centers.map((a,i)=>centers.map((b,j)=>{
    const distance = a && b ? Math.hypot((a.lon-b.lon)*80,(a.lat-b.lat)*111) : 400;
    const access = (plan.domestic[areas[i].id].freight+plan.domestic[areas[j].id].freight)/2;
    return {j, cost:(.015 + Math.min(.13,distance*.00013))*(1-access*.64)};
  }).sort((a,b)=>a.cost-b.cost));
  const result:Product[] = [];
  const previous=plan.previous;
  const base=e.history.initial.national;
  const power=purchasingPower(base,previous);
  power.households *= fiscalSignals(state).purchasing;
  const prices=e.priceIndex;
  const basket=state.exchange!.basket!;
  const support = economicConditions(state);
  for (const act of goods) {
    const {id,sector} = act;
    const service = sector==='servicios' || sector==='construccion';
    const key = 'act/'+id;
    const last=plan.last.get(key);
    const reference=basket[id]??0;
    const visitors=areas.reduce((s,r)=>s+(plan.allocation[r.id][id]??0),0)/prices;
    const {consumption,intermediate}=demandFor(act,reference,previous,base,last,visitors,power);
    const domesticDemand=consumption+intermediate;
    const access=service ? areas.reduce((s,r)=>s+plan.domestic[r.id].passenger,0)/areas.length : plan.freight;
    const importLimit=domesticDemand*(.82+.62*access)*clamp(power.output/Math.max(.01,power.households),.55,1.3);
    const buyers=plan.pools[sector].reduce((s,k)=>s+state.nations[k].gdp,0);
    const foreignMarket=reference*buyers*.000017;
    const q = quotation(state,key,sector,plan.pools[sector],plan.freight,100,last,{
      purchases:importLimit*12, sales:foreignMarket*12, technology:act.minTechnology,
    });
    let saleable = 0, competitiveness = 0, investment=0, promotion = 0;
    const flows = areas.map(r=>{
      const row = r.activities[id];
      const sales = row ? Math.max(0,realValueAdded(row)/act.valueAddedShare/12-(plan.allocation[r.id][id]??0)/prices) : 0;
      const link = plan.domestic[r.id];
      const reach = service ? link.passenger : link.freight;
      const tech = state.nations[state.playerNationId].technology-act.minTechnology;
      const cost = plan.context.signals[r.id][id]?.cost ?? 0;
      const edge = row ? clamp(row.productivity*staffingRatio(row)*(row.supplyFactor??1)*(.78+reach*.22+tech*.002)
        /(1+cost+plan.costs),.1,1.35) : 0;
      investment+=state.enterprises?.investment[r.id]?.[id]?.capacity??0;
      saleable += sales;
      competitiveness += sales*edge;
      promotion += sales * (.17 * (support.service('comercial', r.id) - 1) + .13 * support.facility('centros-promocion-comercial', r.id));
      return {id:r.id,sales,edge,offer:0,need:0};
    });
    const edge=competitiveness/Math.max(.000001,saleable);
    const commercialAccess = q.demand * clamp(1 + promotion / Math.max(.001, saleable), .75, 1.35);
    const orientation=exportOrientation(act,last,edge,commercialAccess,saleable,reference,investment/Math.max(.001,saleable));
    const marketLimit=foreignMarket*q.demand*clamp(edge,.25,1.35);
    const addressable=Math.min(marketLimit,orientation*saleable);
    let sold = 0, needed = 0;
    for(const item of flows) {
      const r = figures.regions[item.id];
      const weight = r.population/Math.max(1,figures.national.population)*.57+r.realGdp/Math.max(.001,figures.national.realGdp)*.43;
      const exports = Math.min(item.sales,addressable*item.edge*item.sales/Math.max(.000001,competitiveness));
      const net = item.sales-exports-domesticDemand*weight;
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
        const sent = Math.min(item.offer,to.need);
        const destinations=plan.domestic[item.id].destinations;
        destinations[to.id]=(destinations[to.id]??0)+sent*prices;
        plan.domestic[item.id].sent += sent*prices;
        plan.domestic[to.id].received += sent*prices;
        plan.domestic[to.id].shipping += sent*prices*fee;
        item.offer -= sent;
        to.need -= sent;
        if(item.offer<1e-8)break;
      }
    }
    let unsold=0;
    for (const item of flows) {
      needed+=item.need;
      unsold+=item.offer;
      const row=e.regions[item.id].activities[id];
      if(row && (item.offer>1e-8 || row.unsoldShare)) {
        if(regions[item.id]===e.regions[item.id]) regions[item.id]={...regions[item.id],activities:{...regions[item.id].activities}};
        regions[item.id].activities[id]={...row,unsoldShare:item.offer/Math.max(.000001,item.sales+(plan.allocation[item.id][id]??0)/prices)};
      }
    }
    const inboundCapacity = importLimit * q.available * clamp(100 / q.landed, .45, 1.22);
    const imported=Math.min(needed,inboundCapacity);
    const domestic=Math.max(0,saleable-sold-unsold);
    const lanes = allocateDeliveryLanes(state, key, q.routes, { imports: inboundCapacity, exports: addressable },
      { imports: prices * q.price / 100, exports: prices * q.sale / 100, fixed: usd => usd }, .001);
    const delivered = realizedDeliveries(lanes, imported, sold);
    const trade = deliveredRoutes(delivered, 1, false);
    registerReceipts(state, receipts, delivered, 1_000, 1e9);
    const residual = lanes.length ? residualRoutes(q.routes, delivered, inboundCapacity, addressable) : undefined;
    const ordinary = q.distribute((imported-trade.bought)*prices*q.landed/100,(sold-trade.sold)*prices*q.sale/100,
      imported/Math.max(.000001,domestic+imported),(needed-imported)/Math.max(.000001,domesticDemand), undefined, undefined, residual);
    const product = lanes.length ? addCommittedRoutes(ordinary, trade.routes, trade.tariff) : ordinary;
    if (lanes.length && imported) {
      product.landed = tradeValue(product, 'imports') / (imported * prices) * 100;
      product.priceChange = last ? product.landed / Math.max(.00001, last.landed) - 1 : 0;
    }
    product.goods={consumption,intermediate,output:saleable,domestic,imported,exported:sold,unsold,orientation,marketLimit};
    product.competitiveness = edge;
    result.push(product);
  }
  return {products:result,regions};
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
  const receipts = new Map<string, DeliveryReceipt>();
  const {products,regions} = settleGoods(state,plan,receipts);
  if(record) for (const [id,q] of plan.quotes) {
    const balance = id==='electricidad' ? record.power : record.materials[id];
    if(!balance) continue;
    const unit = id==='electricidad' ? 'MWh' : RESOURCES[id].unit;
    const market = plan.context.markets[id];
    const lanes: readonly DeliveryLane[] = market?.priorityDeliveries ?? [];
    const delivered = realizedDeliveries(lanes, balance.imports, balance.exports);
    const trade = deliveredRoutes(delivered, usdPerEuro / 1e9, true);
    registerReceipts(state, receipts, delivered, 1, usdPerEuro);
    const imports = balance.importCost * usdPerEuro / 1e9;
    const exports = balance.exportRevenue * usdPerEuro / 1e9;
    const fraction = periodDays(addMonths(state.currentDate, -1)) / DAYS_PER_YEAR;
    const limit = clamp(e.resources?.conditions.imports[id] ?? 1, 0, 1);
    const residual = lanes.length && market ? residualRoutes(q.routes, delivered,
      market.annualImports * fraction * limit, market.annualExports * fraction) : undefined;
    const ordinary = q.distribute(Math.max(0, imports-trade.imports),Math.max(0, exports-trade.exports),
      balance.imports/Math.max(1e-8,balance.served),balance.deficit/Math.max(1e-8,balance.demand),unit,
      [Math.max(0, balance.imports-trade.bought),Math.max(0, balance.exports-trade.sold)], residual);
    if (lanes.length) {
      const combined = addCommittedRoutes(ordinary, trade.routes, trade.tariff);
      combined.landed = balance.imports ? balance.importCost / balance.imports : q.landed;
      combined.sale = balance.exports ? balance.exportRevenue / balance.exports : q.sale;
      const last = plan.last.get(id);
      combined.priceChange = last ? combined.landed / Math.max(.00001, last.landed) - 1 : 0;
      products.push(combined);
    } else products.push(ordinary);
  }
  products.push(travelProduct(plan.tourism));
  const settled = saveDeliveryReceipts({ ...state, territorialEconomy:{...e,regions},
    exchange:{...state.exchange!,investment:emptyCapital(),products,domestic:plan.domestic,tourism:plan.tourism} }, receipts);
  return post(settled, products.map(p => ({ kind: 'ingreso', item: 'arancel', ref: p.id, amount: p.tariff })));
}
