import { addMonths, daysBetween } from './calendar';
import { foreignContractor, foreignWorkPermission } from './diplomacy/works';
import type { ConstructionProject } from './construction';
import { ACTIVITY_BY_ID } from './economy/activities';
import { employment } from './economy/labor';
import type { Counts } from './economy/types';
import { ministryManagement } from './policyExecution';
import type { Demand } from './resources/demand';
import { latestResources } from './resources/history';
import { isCorridor, type RouteTerritory } from './transportInfrastructure';
import type { GameState } from './types';
import { interiorControl } from './interior/inventory';
import type { TransportGeography } from './transportGeography';
import { companyDirector, underPublicControl } from './enterprises/queries';
import { privateFramework } from './enterprises/rules';

const GRADES = [0, 1, 2] as const;
import { clamp } from './policies';
import type { EconomicContext } from './exchange/types';
export const isOpenProject = ({ status }: ConstructionProject) => status !== 'finalizado' && status !== 'cancelado';
export const projectTerritory = (project: ConstructionProject) => project.ministry === 'exteriores' ? [] : project.ministry === 'interior' || project.ministry === 'justicia'
  ? project.aggregate.allocations.map(({ regionId }) => ({ regionId }))
  : project.ministry === 'economia' && project.aggregate ? project.aggregate.allocations.map(({ regionId }) => ({ regionId }))
  : project.ministry === 'transporte'
  ? project.aggregate?.allocations.map(({ regionId }) => ({ regionId })) ?? project.asset!.territory ?? project.asset!.points
  : [{ ...project.location, regionId: project.regionId }];

export function projectProblem(project: ConstructionProject, date: string) {
  const age = daysBetween(project.approved, date);
  if (project.status === 'suspendido') return age >= 120 && project.cost >= .3;
  return age >= 90 && project.status === 'ralentizado'
    && (!project.due || project.due >= addMonths(project.baselineDue ?? addMonths(project.approved, project.months), 4));
}

export function projectRegionShares(project: ConstructionProject) {
  if (project.ministry === 'exteriores') return [];
  if (project.ministry !== 'industria' && project.aggregate) {
    const allocations = project.aggregate.allocations;
    const total = allocations.reduce((sum, part) => sum + part.amount, 0);
    return allocations.map(({ regionId, amount }) => ({ regionId, share: amount / total }));
  }
  const weights: Record<string, number> = {};
  const territory = projectTerritory(project);
  for (const unit of territory) weights[unit.regionId] = (weights[unit.regionId] ?? 0) + ('km' in unit ? (unit as RouteTerritory).km : 1);
  const total = Object.values(weights).reduce((sum, weight) => sum + weight, 0);
  return Object.entries(weights).map(([regionId, weight]) => ({ regionId, share: weight / total }));
}

export const constructionControl = (state: GameState, point: { regionId: string; provinceId?: string }) =>
  !!state.territorialEconomy?.regions[point.regionId] &&
  (state.regionControllers[point.provinceId ?? point.regionId] ?? state.regionControllers[point.regionId]
    ?? state.nations[state.playerNationId]?.controllerId ?? state.playerNationId) === state.playerNationId;

export function projectInputs(project: ConstructionProject, progress = 1) {
  if (project.ministry === 'exteriores') return workInputs(0);
  const money = project.cost * progress; // Billion USD at reference prices. The ratios are scenario calibration.
  const civil = project.ministry === 'transporte' && (project.aggregate
    ? !['recarga', 'terminal-logistica'].includes(project.aggregate.id) : isCorridor(project.asset!.kind));
  return workInputs(money, civil);
}

export function workInputs(money: number, civil = false) {
  return {
    electricity: money * (civil ? 27_000 : 52_000),
    inputs: { aridos: money * (civil ? 1_050_000 : 340_000), derivados: money * 16_000,
      cobre: money * (civil ? 1_100 : 6_000) },
  };
}

export interface WorkFront {
  regionId:string;
  share:number;
  progress:number;
  rate:number;
  spent:number;
  required:number;
  labor:number;
  supply:number;
  delay?:string;
}

interface PlannedFront {
  regionId:string; share:number; progress:number; labor:number;
  orderId:string; rate:number; workers:Counts; blocked:boolean;
}

export interface WorkAllocation {
  fronts:PlannedFront[];
  id: string;
  work: number;
  labor: number;
  funding: number;
  administration: number;
  workersAvailable: Counts;
  staffing: { regionId: string; workers: Counts }[];
  territorialBlock: boolean;
  foreignSupply?: number;
}

export function constructionCapacity(state:GameState,id:string) {
  const region=state.territorialEconomy?.regions[id];
  const staff:Counts=[0,0,0];
  let capacity=0, equipment=0, demand=0, investment=0, orders=0;
  for(const [key,row] of Object.entries(region?.activities??{})) {
    if(ACTIVITY_BY_ID[key].sector!=='construccion') continue;
    const people=employment(row);
    for(const grade of GRADES) staff[grade]+=people[grade];
    capacity+=row.capacity;
    demand+=row.demand;
    orders+=Math.max(0,row.demand-(row.baseDemand??row.demand));
    equipment+=row.capacity*row.productivity*(row.supplyFactor??1);
    investment+=state.enterprises?.investment[id]?.[key]?.capacity??0;
  }
  const efficiency=clamp(equipment/Math.max(.001,capacity),.45,1.65);
  // Construction outside the project book still employs part of the workforce.
  const share=clamp(.17+.09*efficiency+.34*Math.max(0,1-demand/Math.max(.001,capacity))
    +.62*orders/Math.max(.001,capacity)+Math.min(.10,6*investment/Math.max(.001,capacity)),.12,.54);
  return {staff,efficiency,available:staff.map(n=>Math.floor(n*share)) as Counts};
}
export function crewPool(state: GameState, id: string): Counts {
  return constructionCapacity(state,id).available;
}

// Orders affect vacancies and the subsequent investment decision. Actual teams come from the previous payroll.
export function constructionDemand(state:GameState,context:EconomicContext,requests:Record<string,number>) {
  for(const [id,required] of Object.entries(requests)) {
    const {staff}=constructionCapacity(state,id);
    const pressure=clamp(required/Math.max(1,staff[0]+staff[1]+staff[2]),0,.35);
    for(const [key,signal] of Object.entries(context.signals[id]??{})) {
      if(ACTIVITY_BY_ID[key].sector==='construccion') signal.demand+=pressure;
    }
  }
}

/** Reserve the maximum executable work once, in approval order. Scarce inputs settle afterwards. */
export function planConstructionMonth(state: GameState, additional?: ConstructionProject, geography?: TransportGeography, assumeForeignPermission = false) {
  const previous = state.finance?.monthly.at(-1);
  const buffer = previous ? previous.arrears + previous.overdue + Math.max(0, -previous.balance) : 0;
  let funds = Math.max(0, (state.nations[state.playerNationId]?.treasury ?? 0) - buffer);
  const pools = new Map<string, Counts>();
  const sponsors = new Map<string, number>();
  const requests:Record<string,number>={};
  const allocations: WorkAllocation[] = [];
  const orders: Demand[] = [];
  const capacities=new Map<string,ReturnType<typeof constructionCapacity>>();
  const foreignCrews = new Map<string, number>();
  const projects = (state.construction?.projects ?? []).filter(project => isOpenProject(project)
    && project.status !== 'suspendido' && (additional || project.approved < state.currentDate));
  if (additional) projects.push(additional);
  for (const project of projects) {
    if (project.ministry === 'exteriores') {
      const country = project.foreignWork.country;
      const host = foreignContractor(state, country);
      const free = foreignCrews.get(country) ?? host.workers;
      const staff = project.workers.reduce((sum, workers) => sum + workers, 0);
      const labor = Math.min(1, free / Math.max(1, staff));
      const blocked = !(assumeForeignPermission && project === additional) && !!foreignWorkPermission(state, country);
      const administration = ministryManagement(state.civic, 'exteriores').effectiveness / 100;
      const requested = blocked ? 0 : Math.min(1 - project.progress, labor * administration * host.supply / project.months);
      const funding = requested ? clamp(funds / (project.cost * requested), 0, 1) : 1;
      const work = requested * funding;
      const workers = project.workers.map(workers => workers * labor * funding * Number(!blocked)) as Counts;
      funds = Math.max(0, funds - project.cost * work);
      foreignCrews.set(country, Math.max(0, free - workers.reduce((sum, amount) => sum + amount, 0)));
      const front = { regionId: project.regionId, share: 1, progress: project.progress, blocked, labor, rate: work, workers, orderId: project.id };
      allocations.push({ id: project.id, work, labor, funding, administration, territorialBlock: false, foreignSupply: host.supply,
        workersAvailable: workers, fronts: [front], staffing: [{ regionId: project.regionId, workers }] });
      continue;
    }
    const company = project.sponsorCompanyId ? state.enterprises?.companies[project.sponsorCompanyId] : undefined;
    const privateFunds = project.sponsorCompanyId ? sponsors.get(project.sponsorCompanyId) ??
      (company && company.status !== 'cerrada' && (underPublicControl(company) || privateFramework(state, company.activityId).lawful) ? company.balance.cash : 0) : undefined;
    const availableFunds = privateFunds ?? funds;
    const shares=projectRegionShares(project);
    const available:Counts=[0,0,0];
    const administration = company ? .58 + (companyDirector(state, company)?.competence ?? 50) * .004
      : ministryManagement(state.civic, project.ministry).effectiveness / 100 * (state.finance?.capacity[project.ministry] ?? 1);
    const fronts:PlannedFront[]=shares.map(({regionId,share})=>{
      const progress=project.fronts?.find(f=>f.regionId===regionId)?.progress??project.progress;
      const blocked = project.ministry !== 'industria' && project.aggregate ? !interiorControl(state, regionId, geography)
        : projectTerritory(project).some(unit=>unit.regionId===regionId&&!constructionControl(state,unit));
      if(!capacities.has(regionId)) capacities.set(regionId,constructionCapacity(state,regionId));
      const {available:crew,efficiency}=capacities.get(regionId)!;
      const pool=pools.get(regionId)??crew;
      pools.set(regionId,pool);
      let labor=1;
      const workers=project.workers.map((n,grade)=>{
        const required=progress>=1 ? 0 : n*share;
        if(required>0) labor=Math.min(labor,pool[grade]/required);
        available[grade]+=Math.min(required,pool[grade]);
        return required;
      }) as Counts;
      const rate=blocked?0:Math.min(1-progress,labor*efficiency*administration/project.months);
      return {regionId,share,progress,blocked,labor,rate,workers,
        orderId:shares.length>1 ? project.id+'/'+regionId : project.id};
    });
    const planned=fronts.reduce((sum,f)=>sum+f.rate*f.share,0);
    const funding=planned>0?clamp(availableFunds/(project.cost*planned),0,1):1;
    let work=0;
    for(const front of fronts) {
      const {regionId,workers,share}=front;
      const pool=pools.get(regionId)!;
      const speed=capacities.get(regionId)!.efficiency*administration;
      if(!front.blocked && availableFunds>0)
        requests[regionId]=(requests[regionId]??0)+workers.reduce((s,n)=>s+n,0)*funding;
      front.rate*=funding;
      work+=share*front.rate;
      for(const grade of GRADES) {
        const used=Math.min(pool[grade],workers[grade]*front.rate*project.months/Math.max(.001,speed));
        pool[grade]-=used;
        workers[grade]=used;
      }
      if(front.rate>0) orders.push({regionId,use:'industry',sector:'construccion',projectId:front.orderId,
        ...projectInputs(project,front.rate*share)});
    }
    if(project.sponsorCompanyId) sponsors.set(project.sponsorCompanyId,Math.max(0,availableFunds-work*project.cost));
    else funds=Math.max(0,funds-work*project.cost);
    const pending=fronts.filter(f=>f.progress<1);
    const labor=Math.min(1,...pending.map(f=>f.labor));
    const territorialBlock=pending.length>0&&pending.every(f=>f.blocked);
    const staffing=fronts.map(({regionId,workers})=>({regionId,workers}));
    allocations.push({id:project.id,work,labor,funding,administration,staffing,territorialBlock,workersAvailable:available,fronts});
  }
  return { allocations, orders, pools, requests };
}

export function estimateConstructionWork(state: GameState, project: ConstructionProject, geography?: TransportGeography, assumeForeignPermission = false) {
  const allocation = planConstructionMonth(state, project, geography, assumeForeignPermission).allocations.at(-1)!;
  const resources = state.territorialEconomy?.resources;
  const record = resources && latestResources(resources);
  const requirement = projectInputs(project, allocation.work);
  const coverage = (needed: number, unused: number, exports: number, imports: number, demand: number, served: number) => {
    if (!needed) return 1;
    // The latest cut is an indication of scarcity, not a reservation for a future closing.
    return Math.max(0, Math.min(1, unused || exports ? (unused + exports) / needed
      : demand > 0 ? Math.min(served / demand, imports > 0 ? .8 : 1) : 1));
  };
  const supply = record && {
    from: record.from,
    to: record.to,
    electricity: coverage(requirement.electricity, record.power.unused, record.power.exports,
      record.power.imports, record.power.demand, record.power.served),
    materials: Math.min(...(['aridos', 'derivados', 'cobre'] as const).map(id => {
      const flow = record.materials[id];
      return flow ? coverage(requirement.inputs[id], flow.unused, flow.exports, flow.imports, flow.demand, flow.served) : 1;
    })),
  };
  const materialSupply = allocation.foreignSupply ?? (supply ? Math.min(supply.electricity, supply.materials) : 0);
  const potential = Math.min(...allocation.fronts.map(f=>f.rate)) * (allocation.foreignSupply === undefined ? materialSupply : 1);
  const committed = (state.construction?.projects ?? []).filter(item => isOpenProject(item) && item.status !== 'suspendido')
    .reduce((sum, item) => sum + item.cost - item.spent, 0);
  const fundingCoverage = Math.max(0, Math.min(1, (state.nations[state.playerNationId]?.treasury ?? 0) / (committed + project.cost)));
  const rate=fundingCoverage<1 && !project.sponsorCompanyId ? 0 : potential;
  return { ...allocation, materialSupply, supply, fundingCoverage, rate, months: rate > 1e-8 ? Math.ceil(1 / rate) : undefined };
}

export function settleFronts(project:ConstructionProject,allocation:WorkAllocation,supply:Record<string,number>) {
  const volume=project.workVolume??project.workers.reduce((a,b)=>a+b,0)*project.months;
  const fronts:WorkFront[]=allocation.fronts.map(f=>{
    const delivered=f.rate>0?allocation.foreignSupply??supply[f.orderId]??0:1;
    const work=f.rate*(allocation.foreignSupply === undefined ? delivered : 1);
    const progress=f.progress+work>=1-1e-10?1:f.progress+work;
    const old=project.fronts?.find(p=>p.regionId===f.regionId);
    const rate=work>0 && old?.rate ? old.rate*.55+work*.45 : work;
    const delay=progress===1?undefined:f.blocked?project.ministry === 'exteriores' ? 'Autorización y relación con el país receptor' : 'Control territorial':allocation.funding<.95?'Financiación':
      f.labor<.95?'Personal cualificado':delivered<.95 ? project.ministry === 'exteriores' ? 'Ritmo del contratista local' : 'Abastecimiento'
        : allocation.administration<.65?'Capacidad de gestión':undefined;
    return {regionId:f.regionId,share:f.share,progress,rate,spent:progress*f.share*project.cost,
      required:volume*f.share,labor:f.labor,supply:delivered,delay};
  });
  const delays=[...new Set(fronts.flatMap(f=>f.delay?[f.delay]:[]))];
  const progress=fronts.reduce((n,f)=>n+f.share*f.progress,0);
  const remaining=Math.max(0,...fronts.map(f=>f.progress===1?0:f.rate>0?(1-f.progress)/f.rate:Infinity));
  return {fronts,progress,delays,remaining};
}

export function workDue(date: string, remaining: number, rate: number) {
  const months = rate >= 1e-8 ? Math.ceil(remaining / rate - 1e-9) : Infinity;
  return months <= 1_200 ? addMonths(date.slice(0, 7) + '-01', Math.max(1, months)) : undefined;
}
