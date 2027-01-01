import { constructionControl, crewPool, workInputs } from '../constructionWork';
import { ACTIVITY_BY_ID, activityPotential } from '../economy/activities';
import { economicConditions } from '../economy/economicServices';
import { ECONOMY_LAWS } from '../economy/portfolioCatalog';
import { count, employment, staffingRatio } from '../economy/labor';
import { GRADES, type Counts } from '../economy/types';
import { ministryManagement } from '../policyExecution';
import { clamp, currentValue } from '../policies';
import type { Demand } from '../resources/demand';
import { SITE_ACTIVITIES } from '../resources/technologies';
import type { GameState } from '../types';
import { bookCapital } from '../exchange/history';
import { inputAccess } from '../exchange/demand';
import { canInvest } from './foreign';
import { expand, remainingShare } from './shares';
import { emptyCell } from './initialize';
import { economicPrograms, financingTargets, isEconomicProgram, policyForClose } from './selectivePolicy';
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
  marketAccess?: number;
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
  const operatingGrants: { regionId: string; activityId: string; budget: number; measureId: string }[] = [];
  if (!economy || !enterprises || enterprises.closedOn >= state.currentDate) return { investments, orders, obstacles, operatingGrants };
  const nation = state.nations[state.playerNationId];
  const stability = clamp(nation.stability / 75, .24, 1.18);
  const prices = economy.priceIndex;
  const goods = new Map(state.exchange?.products.map(p=>[p.id,p]));
  const selective = policyForClose(state, state.currentDate);
  const support = economicConditions(state);
  const aidAdministration = clamp(.74 + .26 * support.service('administracion'), .62, 1.17);
  const competition = currentValue(state.civic, ECONOMY_LAWS.competition) - 2;
  const supervision = support.service('competencia');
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
    const economicGrant = offer.measureId && offer.marketAccess !== undefined;
    const ministry = economicGrant ? 'economia' : definition.ministry;
    const administration = efficiencies.get(ministry) ?? ministryManagement(state.civic, ministry).effectiveness / 100;
    efficiencies.set(ministry, administration);
    const strategic = support.strategic(definition.sector, regionId);
    const coordination = economicGrant ? aidAdministration * clamp(.82 + .18 * support.service('territorio', regionId)
      + .10 * support.facility('parques-empresariales', regionId), .68, 1.28) : 1;
    const efficiency = (offer.measureId ? administration * coordination : clamp(.60 + stability * .32, .3, 1))
      * (1 + strategic.local * .27 + strategic.elsewhere * .065);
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
    const modernization = offer.modernization * clamp(.84 + .16 * support.service('innovacion', regionId)
      + (definition.sector === 'tecnologia' ? .22 * support.facility('parques-tecnologicos', regionId) : 0), .67, 1.42);
    investments.push({ ...offer, budget: assigned, modernization });
    const finishing=project && project.budget-project.spent-assigned<.00008;
    if(finishing) investments.at(-1)!.finishing=true;
    const ordersByRegion=finishing?finalPayments:expensesByRegion;
    ordersByRegion[regionId]=(ordersByRegion[regionId]??0)+assigned;
  }

  function marketAccess(regionId: string, activityId: string, potential = 1) {
    const observed = goods.get(`act/${activityId}`)?.goods;
    const row = economy!.regions[regionId].activities[activityId];
    const openMarket = observed ? clamp((observed.imported + observed.exported * .8 - observed.unsold) /
      Math.max(.001, observed.consumption + observed.intermediate), 0, .85) : .22;
    const localDemand = row ? clamp((row.baseDemand ?? row.demand) / Math.max(.001, row.capacity), 0, 1.15) : clamp(potential, .3, 1);
    return clamp(.13 + openMarket * .64 + Math.max(0, localDemand - .65) * .75, .12, .92);
  }

  for (const measure of enterprises.measures) {
    if (isEconomicProgram(measure) || !activeMeasure(measure, state.currentDate) || !['capacidad', 'modernizacion', 'incentivo'].includes(measure.instrument) || measure.remaining <= 0) continue;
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

  for (const program of economicPrograms(state)) {
    if (program.instrument !== 'financiacion-selectiva' || program.remaining <= 0) continue;
    const targets = financingTargets(state, program.scope);
    const total = targets.reduce((sum, cell) => sum + cell.scale, 0);
    const envelope = Math.min(program.remaining, program.monthlyLimit);
    for (const cell of targets) {
      const { regionId, activityId, scale, physical, potential } = cell;
      if (selective.funding(regionId, activityId) !== program) continue;
      const row = economy.regions[regionId].activities[activityId];
      const budget = envelope * scale / total;
      if (physical) {
        const workers = row ? staffingRatio(row) : 0;
        const strategic = support.strategic(ACTIVITY_BY_ID[activityId].sector, regionId);
        const operational = Math.min(1, ministryManagement(state.civic, 'economia').effectiveness / 100 * aidAdministration
          * (1 + strategic.local * .12 + strategic.elsewhere * .035));
        operatingGrants.push({ regionId, activityId, measureId: program.id, budget: budget * workers * operational });
        continue;
      }
      // Investment only finances salable expansion and modernization. Existing buyers and market headroom determine uptake.
      const access = marketAccess(regionId, activityId, potential);
      const uptake = clamp(access * 1.35 + (row ? .18 * staffingRatio(row) : .10), .12, 1);
      const offer = investment(regionId, activityId, budget * uptake, 'produccion', 0);
      reserve({ ...offer, measureId: program.id, expansion: .77, modernization: .23, marketAccess: access });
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
    const savedTax = Math.min(company.balance.profit, company.balance.retainedTax ?? 0, company.balance.cash * .20);
    const reinvest = Math.min(company.balance.cash * .035, (company.balance.profit - savedTax) * (.48 - DIRECTION_WEIGHTS[direction].reserve)) * management;
    const creditRisk = Math.min(1,companyValue(company.balance, sales) / Math.max(.001, company.balance.assets + company.balance.cash));
    if (!SITE_ACTIVITIES.has(company.activityId) && (controlled || framework.lawful) && company.recoveryMonths >= 8 && reinvest >= .01) {
      const potential = Object.values(economy.regions).filter(region => !company.shares[region.id] && region.activities[company.activityId]?.growth > .02)
        .sort((a, b) => b.activities[company.activityId].growth - a.activities[company.activityId].growth)[0];
      if (potential) reserve({ ...investment(potential.id, company.activityId, reinvest * .18, direction, company.publicShare), companyId: company.id });
    }
    for (const item of presence) {
      const room = item.staffing * item.availableInputs;
      const weight = controlled ? .82 : framework.confidence;
      const scrutiny = clamp(1 - (competition * .16 + (supervision - 1) * .32) * clamp((item.share - .18) / .30, 0, 1) * supervision, .42, 1.38);
      reserve({ ...investment(item.regionId, company.activityId, reinvest * stability * weight * creditRisk * room * scrutiny * item.annualSales / Math.max(.001, sales),
        direction, company.publicShare), companyId: company.id });
      if (savedTax > 0 && framework.lawful) {
        const access = marketAccess(item.regionId, company.activityId);
        const reinvestment = savedTax * clamp(access * 1.35, .15, .95) * room * scrutiny * item.annualSales / Math.max(.001, sales);
        reserve({ ...investment(item.regionId, company.activityId, reinvestment, 'produccion', company.publicShare), companyId: company.id, marketAccess: access });
      }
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
      const savedTax = Math.max(0, Math.min(cell.balance.profit, (cell.balance.retainedTax ?? 0) * (1 - cell.publicShare), privateFunds * .20));
      const reinvest=Math.min(privateFunds*(.024+.09*orders),(cell.balance.profit - savedTax)*(.25+orders));
      const promotion = .16 * (support.service('promocion', region.id) - 1) + .13 * support.facility('oficinas-desarrollo-empresarial', region.id);
      const smallBusiness = .11 * (support.service('pequenos', region.id) - 1) + .15 * support.facility('centros-digitalizacion', region.id);
      const multiplier = clamp(1 + promotion + smallBusiness * (cell.selfEmployed ?? 0) / Math.max(1, cell.firms), .65, 1.6);
      reserve(investment(region.id, id, reinvest*room*demand*framework.confidence*multiplier, orders>.035?'produccion':'rentabilidad', 0));
      if (savedTax > 0 && framework.lawful) {
        const access = marketAccess(region.id, id);
        const roomForExpansion = staffingRatio(row) * (row.supplyFactor ?? 1) * stability;
        reserve({ ...investment(region.id, id, savedTax * clamp(access * 1.65, .15, 1) * roomForExpansion, 'produccion', 0), marketAccess: access });
      }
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
  return { investments, orders, obstacles, operatingGrants };
}

export function settleBusinessInvestment(state: GameState, enterprises: EnterpriseState, plan: ReturnType<typeof planBusinessMonth>) {
  enterprises.investment = {};
  const economy = state.territorialEconomy!;
  const payments = new Map<string, Map<string, number>>();
  function recordGrant(id: string, region: string, amount: number) {
    const regional = payments.get(id) ?? new Map<string, number>();
    regional.set(region, (regional.get(region) ?? 0) + amount);
    payments.set(id, regional);
  }
  for (const grant of plan.operatingGrants ?? []) {
    const program = enterprises.measures.find(item => item.id === grant.measureId);
    const cell = enterprises.cells[grant.regionId]?.[grant.activityId];
    if (!program || !isEconomicProgram(program) || !cell) continue;
    const amount = Math.min(program.remaining, grant.budget);
    if (amount <= 0) continue;
    // An aid payment for installed physical activities supports working capital, with ownership apportioned once.
    const residual = remainingShare(enterprises, grant.regionId, grant.activityId);
    cell.balance.cash += residual * amount;
    cell.publicLiquidity += residual * amount * cell.publicShare;
    for (const company of Object.values(enterprises.companies)) {
      if (company.status === 'cerrada' || company.activityId !== grant.activityId) continue;
      company.balance.cash += amount * (company.shares[grant.regionId] ?? 0);
    }
    program.remaining -= amount;
    program.delivered = (program.delivered ?? 0) + amount;
    recordGrant(program.id, grant.regionId, amount);
  }
  for (const offer of plan.investments) {
    const { regionId, activityId, companyId, measureId } = offer;
    const donor = companyId?.startsWith('fondo/') ? companyId.slice(6) : undefined;
    const company = companyId && !donor ? enterprises.companies[companyId] : undefined;
    const measure = measureId ? enterprises.measures.find(item => item.id === measureId) : undefined;
    const program = measure && isEconomicProgram(measure) ? measure : undefined;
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
    const cells = enterprises.cells[regionId] ??= {};
    const target = program ? cells[activityId] ??= { ...emptyCell(activityId), publicShare: 0 } : cells[activityId];
    const seed = !row ? target?.entryCapital : undefined;
    const improvements = regionInvestment[activityId] ??= seed ? { ...seed } : { capacity: 0, productivity: 0, demand: 0, employment: 0 };
    improvements.capacity += expansion;
    improvements.productivity += upgrading / Math.max(.05, row?.capacity ?? expansion) * .32;
    improvements.employment += offer.employment * Math.min(1, spent / Math.max(.01, (row?.capacity ?? .05) * .02));
    if (offer.marketAccess !== undefined) improvements.demand += expansion * (row ? offer.marketAccess : .72);
    else if (!row || offer.strategic) improvements.demand += expansion * (!row ? .87 : .75);
    if (company && !company.shares[regionId])
      company.events = [...company.events, {date:state.currentDate,label:'Inicia actividad en '+economy.regions[regionId].name}];
    expand(enterprises,regionId,activityId,(row?.capacity??0)+improvements.capacity-expansion,expansion,company,offer.publicShare);
    const privateMatch = measure?.instrument === 'incentivo' ? spent / 2 : 0;
    if (measure) {
      const publicCost = spent - privateMatch;
      measure.remaining = Math.max(0, measure.remaining - publicCost);
      measure.delivered = (measure.delivered ?? 0) + publicCost;
      if (program) recordGrant(program.id, regionId, publicCost);
    }
    if (balance) {
      const debit = measure ? privateMatch : spent;
      balance.cash = Math.max(0, balance.cash - debit);
      if (cell && !company && offer.publicShare && !measure) cell.publicLiquidity = Math.max(0, cell.publicLiquidity - debit);
    }
    const books = company?.balance ?? target?.balance;
    if (books) { books.assets += spent; books.investment += spent; }
    if (!row && target && (program || seed)) {
      if (improvements.capacity < .001) {
        target.entryCapital = improvements;
        delete regionInvestment[activityId];
      } else delete target.entryCapital;
    }
  }
  return payments;
}
