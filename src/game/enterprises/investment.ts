import { constructionControl, crewPool, workInputs } from '../constructionWork';
import { ACTIVITY_BY_ID, activityPotential } from '../economy/activities';
import { count, employment, staffingRatio } from '../economy/labor';
import { GRADES, type Counts } from '../economy/types';
import { ministryManagement } from '../policyExecution';
import { clamp } from '../policies';
import type { Demand } from '../resources/demand';
import { SITE_ACTIVITIES } from '../resources/technologies';
import type { GameState } from '../types';
import { bookCapital } from '../exchange/history';
import { inputAccess } from '../exchange/demand';
import { canInvest } from './foreign';
import { expand } from './shares';
import { companyValue } from './accounts';
import { companyDirector, companyPresence, underPublicControl } from './queries';
import { activityTargetKey, BUSINESS_RULES as RULES, DIRECTION_WEIGHTS, isAdministration, privateFramework } from './rules';
import type { BusinessDirection, BusinessMeasure, EnterpriseState } from './types';

interface Investment {
  regionId: string;
  activityId: string;
  budget: number;
  companyId?: string;
  incoming?: boolean;
  finishing?: boolean;
  measureId?: string;
  publicShare: number;
  expansion: number;
  modernization: number;
  employment: number;
  strategic: boolean;
}

// Regional invoices compete at the same instant, after approved works. One resource
// order gives them the same fill ratio, with each delivery recorded in its own region.
const businessOrderId = 'capacidad-empresarial';
const finalOrderId = 'entregas-empresariales';

function investment(regionId: string, activityId: string, budget: number, direction: BusinessDirection, publicShare: number) {
  const weights = DIRECTION_WEIGHTS[direction];
  return { regionId, activityId, budget, publicShare, expansion: weights.expansion, modernization: weights.modernization,
    employment: weights.employment, strategic: direction === 'estrategica' } satisfies Investment;
}

export function activeMeasure(measure: BusinessMeasure, date: string) {
  return !measure.cancelled && (!measure.expires || measure.expires >= date);
}

export function planBusinessMonth(state: GameState, constructionPools: Map<string, Counts>) {
  const economy = state.territorialEconomy;
  const enterprises = state.enterprises;
  const investments: Investment[] = [];
  const obstacles:Record<string,string>={};
  const orders: Demand[] = [];
  if (!economy || !enterprises || enterprises.closedOn >= state.currentDate) return { investments, orders, obstacles };
  const nation = state.nations[state.playerNationId];
  const stability = clamp(nation.stability / 75, .24, 1.18);
  const prices = economy.priceIndex;
  const goods = new Map(state.exchange?.products.map(p=>[p.id,p]));
  const committed:Record<string,number>={};
  const pools = new Map<string, Counts>();
  const expensesByRegion: Record<string, number> = {};
  const finalPayments: Record<string,number>={};
  const efficiencies = new Map<string, number>();
  function reserve(offer: Investment) {
    const { regionId, activityId } = offer;
    const definition = ACTIVITY_BY_ID[activityId];
    if (offer.budget < .00004 || !constructionControl(state, { regionId }) || !definition || definition.minTechnology > nation.technology || SITE_ACTIVITIES.has(activityId)) return;
    const pool = pools.get(regionId) ?? [...(constructionPools.get(regionId) ?? crewPool(state, regionId))] as Counts;
    pools.set(regionId, pool);
    const labor = Math.min(...GRADES.map(grade => pool[grade] * prices / RULES.laborPerBillion[grade]));
    const { ministry } = definition;
    const administration = efficiencies.get(ministry) ?? ministryManagement(state.civic, ministry).effectiveness / 100;
    efficiencies.set(ministry, administration);
    const efficiency = offer.measureId ? administration : clamp(.60 + stability * .32, .3, 1);
    const input=inputAccess(activityId,goods);
    // Efficiency limits monthly throughput. Applying it to a shrinking remainder
    // would prevent a fully funded project from ever paying its last invoice.
    const project=offer.incoming && offer.companyId ? enterprises!.companies[offer.companyId].establishment : undefined;
    const throughput=project?Math.min(offer.budget,project.budget/8*efficiency):offer.budget*efficiency;
    const assigned = Math.min(throughput, labor)*input.coverage;
    if (assigned < (offer.incoming ? .000001 : .00004)) {
      if(offer.incoming && offer.companyId) obstacles[offer.companyId]=input.coverage<.1
        ? 'No hay componentes suficientes para la actividad receptora.' : 'No quedan cuadrillas de la cualificación necesaria en la región.';
      return;
    }
    for (const grade of GRADES) pool[grade] -= assigned / prices * RULES.laborPerBillion[grade];
    investments.push({ ...offer, budget: assigned });
    const finishing=project && project.budget-project.spent-assigned<.00008;
    if(finishing) investments.at(-1)!.finishing=true;
    const ordersByRegion=finishing?finalPayments:expensesByRegion;
    ordersByRegion[regionId]=(ordersByRegion[regionId]??0)+assigned;
  }

  for (const measure of enterprises.measures) {
    if (!activeMeasure(measure, state.currentDate) || !['capacidad', 'modernizacion', 'incentivo'].includes(measure.instrument) || measure.remaining <= 0) continue;
    const { target } = measure;
    const tranche = Math.min(measure.remaining, (measure.amount ?? 0) / Math.max(1, measure.months ?? 1));
    const company = 'companyId' in target ? enterprises.companies[target.companyId] : undefined;
    const direction = measure.instrument === 'modernizacion' ? 'modernizacion' : measure.direction ?? company?.direction ?? 'produccion';
    if (company && company.status !== 'cerrada') {
      const location = companyPresence(state, company).sort((a, b) => b.capacity - a.capacity)[0];
      if (location && underPublicControl(company)) reserve({ ...investment(location.regionId, company.activityId, tranche, direction, company.publicShare), measureId: measure.id, companyId: company.id });
    } else if ('regionId' in target) {
      const cell = enterprises.cells[target.regionId]?.[target.activityId];
      const row = economy.regions[target.regionId]?.activities[target.activityId];
      const incentive = measure.instrument === 'incentivo';
      if (incentive && (!cell || !row || !privateFramework(state, target.activityId).lawful || cell.balance.cash - cell.publicLiquidity < tranche)) continue;
      reserve({ ...investment(target.regionId, target.activityId, incentive ? tranche * 2 : tranche, direction, incentive ? 0 : 1), measureId: measure.id });
    }
  }

  for (const company of Object.values(enterprises.companies)) {
    const project = company.establishment;
    if(company.status==='cerrada') continue;
    if(project && !project.opened) {
      const origin=company.originNationId!;
      const fund = Math.max(0,(state.exchange?.abroad[origin]?.capital??0)-(committed[origin]??0));
      if((project.stage==='decisión'||project.stage==='ejecución') && canInvest(state,company)) {
        const tranche = Math.min(project.budget-project.spent,fund+Math.min(company.balance.cash,fund*.25),project.budget/8);
        if(tranche<.00004) obstacles[company.id]='Los fondos disponibles en origen no cubren la siguiente partida.';
        const prior=investments.length;
        reserve({...investment(company.headquarters.regionId,company.activityId,tranche,'produccion',0),companyId:company.id,incoming:true});
        if(investments.length>prior) committed[origin]=(committed[origin]??0)+Math.min(fund,investments.at(-1)!.budget);
      }
      continue;
    }
    if (project?.stage==='salida'|| company.balance.cash < .004 || company.balance.profit <= 0) continue;
    const presence = companyPresence(state, company);
    const sales = presence.reduce((sum, item) => sum + item.annualSales, 0);
    const controlled = underPublicControl(company);
    const direction = controlled ? company.direction : 'rentabilidad';
    const framework = privateFramework(state, company.activityId);
    const management = .67 + (companyDirector(state, company)?.competence ?? 50) * .004;
    const reinvest = Math.min(company.balance.cash * .035, company.balance.profit * (.48 - DIRECTION_WEIGHTS[direction].reserve)) * management;
    const creditRisk = Math.min(1,companyValue(company.balance, sales) / Math.max(.001, company.balance.assets + company.balance.cash));
    if (!SITE_ACTIVITIES.has(company.activityId) && (controlled || framework.lawful) && company.recoveryMonths >= 8 && reinvest >= .01) {
      const potential = Object.values(economy.regions).filter(region => !company.shares[region.id] && region.activities[company.activityId]?.growth > .02)
        .sort((a, b) => b.activities[company.activityId].growth - a.activities[company.activityId].growth)[0];
      if (potential) reserve({ ...investment(potential.id, company.activityId, reinvest * .18, direction, company.publicShare), companyId: company.id });
    }
    for (const item of presence) {
      const room = item.staffing * item.availableInputs;
      const weight = controlled ? .82 : framework.confidence;
      reserve({ ...investment(item.regionId, company.activityId, reinvest * stability * weight * creditRisk * room * item.annualSales / Math.max(.001, sales),
        direction, company.publicShare), companyId: company.id });
    }
  }

  for (const region of Object.values(economy.regions)) {
    let opportunity: { id: string; potential: number } | undefined;
    let seedMoney = 0;
    const vacant = Math.max(0, count(region.active) - Object.values(region.activities).reduce((sum, row) => sum + count(employment(row)), 0));
    const rows=Object.entries(enterprises.cells[region.id] ?? {});
    const pressure=(id:string)=>{
      const row=region.activities[id];
      return row && ACTIVITY_BY_ID[id].sector==='construccion'
        ? clamp((row.demand-(row.baseDemand??row.demand))/Math.max(.001,row.capacity),0,.35):0;
    };
    // Competing builders reinvest retained profits before offering crews to other activities.
    if(constructionPools.has(region.id)) rows.sort(([a],[b])=>pressure(b)-pressure(a));
    for (const [id, cell] of rows) {
      const row = region.activities[id];
      if (!row || isAdministration(id)) continue;
      const framework = privateFramework(state, id);
      const demand = clamp(row.demand / Math.max(.001, row.capacity), .2, 1.25);
      const returnSignal = clamp((cell.balance.profit * 12 / Math.max(.001, cell.balance.assets)) / RULES.returnOnInvestment, 0, 1);
      const room = staffingRatio(row) * (row.supplyFactor ?? 1) * stability * returnSignal;
      const privateFunds = Math.max(0, cell.balance.cash - cell.publicLiquidity);
      const publicDirection = enterprises.directions[activityTargetKey(region.id, id)] ?? 'rentabilidad';
      const publicNeed = publicDirection === 'estrategica' ? Math.max(.6, demand) : demand;
      const orders=pressure(id);
      const reinvest=Math.min(privateFunds*(.024+.09*orders),cell.balance.profit*(.25+orders));
      reserve(investment(region.id, id, reinvest*room*demand*framework.confidence, orders>.035?'produccion':'rentabilidad', 0));
      reserve(investment(region.id, id, Math.min(cell.publicLiquidity * .028, cell.balance.profit * cell.publicShare * .34) * room * publicNeed, publicDirection, 1));
      if (framework.lawful && privateFunds > seedMoney) seedMoney = privateFunds;
    }
    if (vacant > 450 && seedMoney > .025 && nation.stability > 52 && economy.trend > .6 && Number(state.currentDate.slice(5, 7)) % 4 === 0) {
      for (const definition of Object.values(ACTIVITY_BY_ID)) {
        if (definition.minTechnology > nation.technology || SITE_ACTIVITIES.has(definition.id) || region.activities[definition.id]) continue;
        const framework = privateFramework(state, definition.id);
        const inputs=inputAccess(definition.id,goods);
        const substitution=goods.get('act/'+definition.id)?.dependence??0;
        const potential = activityPotential(definition, region.potentials)*framework.confidence*
          (1+substitution*.22)*inputs.coverage;
        if (potential >= 1.08 && (!opportunity || opportunity.potential < potential)) opportunity = { id: definition.id, potential };
      }
      if (opportunity) {
        const donor = Object.entries(enterprises.cells[region.id]).find(([, cell]) => cell.balance.cash - cell.publicLiquidity === seedMoney)?.[0];
        if (donor) reserve({ ...investment(region.id, opportunity.id, Math.min(.09, seedMoney * RULES.seedFundingShare), 'produccion', 0), companyId: 'fondo/' + donor });
      }
    }
  }
  // Pay final tranches of committed projects first, without reserving them a second time.
  for (const [regionId, amount] of Object.entries(finalPayments)) orders.push({ regionId, use:'industry',sector:'construccion',
    projectId:finalOrderId,...workInputs(amount/prices) });
  for (const [regionId, amount] of Object.entries(expensesByRegion)) orders.push({ regionId, use: 'industry', sector: 'construccion',
    projectId: businessOrderId, ...workInputs(amount/prices) });
  return { investments, orders, obstacles };
}

export function settleBusinessInvestment(state: GameState, enterprises: EnterpriseState, plan: ReturnType<typeof planBusinessMonth>) {
  enterprises.investment = {};
  const economy = state.territorialEconomy!;
  for (const offer of plan.investments) {
    const { regionId, activityId, companyId, measureId } = offer;
    const donor = companyId?.startsWith('fondo/') ? companyId.slice(6) : undefined;
    const company = companyId && !donor ? enterprises.companies[companyId] : undefined;
    const measure = measureId ? enterprises.measures.find(item => item.id === measureId) : undefined;
    const cell = enterprises.cells[regionId]?.[donor ?? activityId];
    const balance = company?.balance ?? cell?.balance;
    const publicLiquidity = cell?.publicLiquidity ?? 0;
    const capital = state.exchange?.investment;
    const origin = company?.originNationId;
    const funds = origin ? Math.max(0,(state.exchange?.abroad[origin]?.capital??0)-(capital?.origins[origin]??0)) : 0;
    const available = offer.incoming ? funds+(balance?.cash??0) : measure?.instrument === 'incentivo' ? 2 * Math.min(measure.remaining, Math.max(0, (balance?.cash ?? 0) - publicLiquidity))
      : measure ? measure.remaining : !balance ? 0 : company ? balance.cash : offer.publicShare ? publicLiquidity : balance.cash - publicLiquidity;
    const coverage = economy.resources ? economy.resources.current.constructionSupply?.[offer.finishing?finalOrderId:businessOrderId] ?? 0 : 1;
    const spent = Math.min(offer.budget * coverage, available);
    if (spent < .000001) {
      if(offer.incoming && companyId) plan.obstacles[companyId]=coverage<1
        ? 'Faltan materiales o electricidad tras atender las obras comprometidas.' : 'Se ha agotado la financiación disponible.';
      continue;
    }
    const prices = economy.priceIndex;
    const row = economy.regions[regionId].activities[activityId];
    const expansion = spent * offer.expansion / (RULES.expansionCost * prices);
    const upgrading = spent * offer.modernization / (RULES.modernizationCost * prices);
    if(offer.incoming && company?.establishment && origin) {
      const funding = Math.min(company.balance.cash,spent*.2);
      const paid = Math.min(spent,funds+funding);
      if(paid<=0) continue;
      const project = company.establishment;
      project.received += paid-funding;
      project.spent += paid;
      project.capacity += paid*offer.expansion/(RULES.expansionCost*prices);
      company.balance.cash -= funding;
      company.balance.assets += paid;
      company.balance.investment += paid;
      bookCapital(capital,regionId,activityId,paid-funding,0,origin);
      bookCapital(capital,regionId,activityId,funding,1);
      continue;
    }
    bookCapital(capital,regionId,activityId,spent,measure ? (measure.instrument==='incentivo'?.5:1) : offer.publicShare);
    const regionInvestment = enterprises.investment[regionId] ??= {};
    const improvements = regionInvestment[activityId] ??= { capacity: 0, productivity: 0, demand: 0, employment: 0 };
    improvements.capacity += expansion;
    improvements.productivity += upgrading / Math.max(.05, row?.capacity ?? expansion) * .32;
    improvements.employment += offer.employment * Math.min(1, spent / Math.max(.01, (row?.capacity ?? .05) * .02));
    if (!row || offer.strategic) improvements.demand += expansion * (!row ? .87 : .75);
    const target = enterprises.cells[regionId]?.[activityId];
    if (company && !company.shares[regionId])
      company.events = [...company.events, {date:state.currentDate,label:'Inicia actividad en '+economy.regions[regionId].name}];
    expand(enterprises,regionId,activityId,(row?.capacity??0)+improvements.capacity-expansion,expansion,company,offer.publicShare);
    const privateMatch = measure?.instrument === 'incentivo' ? spent / 2 : 0;
    if (measure) {
      const publicCost = spent - privateMatch;
      measure.remaining = Math.max(0, measure.remaining - publicCost);
      measure.delivered = (measure.delivered ?? 0) + publicCost;
    }
    if (balance) {
      const debit = measure ? privateMatch : spent;
      balance.cash = Math.max(0, balance.cash - debit);
      if (cell && !company && offer.publicShare && !measure) cell.publicLiquidity = Math.max(0, cell.publicLiquidity - debit);
    }
    const books = company?.balance ?? target?.balance;
    if (books) { books.assets += spent; books.investment += spent; }
  }
}
