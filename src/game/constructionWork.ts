import { addMonths, daysBetween } from './calendar';
import type { ConstructionProject } from './construction';
import { ACTIVITY_BY_ID } from './economy/activities';
import { employment } from './economy/labor';
import type { Counts } from './economy/types';
import { ministryManagement } from './policyExecution';
import type { Demand } from './resources/demand';
import { latestResources } from './resources/history';
import { isCorridor, type RouteTerritory } from './transportInfrastructure';
import type { GameState } from './types';
import { companyDirector, underPublicControl } from './enterprises/queries';
import { privateFramework } from './enterprises/rules';

const GRADES = [0, 1, 2] as const;
const CREW_SHARE = .23;
export const isOpenProject = ({ status }: ConstructionProject) => status !== 'finalizado' && status !== 'cancelado';
export const projectTerritory = (project: ConstructionProject) => project.ministry === 'transporte'
  ? project.asset.territory ?? project.asset.points
  : [{ ...project.location, regionId: project.regionId }];

export function projectProblem(project: ConstructionProject, date: string) {
  const age = daysBetween(project.approved, date);
  if (project.status === 'suspendido') return age >= 120 && project.cost >= .3;
  return age >= 90 && project.status === 'ralentizado'
    && (!project.due || project.due >= addMonths(project.baselineDue ?? addMonths(project.approved, project.months), 4));
}

export function projectRegionShares(project: ConstructionProject) {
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
  const money = project.cost * progress; // Billion USD at reference prices. The ratios are scenario calibration.
  const civil = project.ministry === 'transporte' && isCorridor(project.asset.kind);
  return workInputs(money, civil);
}

export function workInputs(money: number, civil = false) {
  return {
    electricity: money * (civil ? 27_000 : 52_000),
    inputs: { aridos: money * (civil ? 1_050_000 : 340_000), derivados: money * 16_000,
      cobre: money * (civil ? 1_100 : 6_000) },
  };
}

export interface WorkAllocation {
  id: string;
  work: number;
  labor: number;
  funding: number;
  administration: number;
  workersAvailable: Counts;
  staffing: { regionId: string; workers: Counts }[];
  territorialBlock: boolean;
}

export function crewPool(state: GameState, id: string): Counts {
  return Object.entries(state.territorialEconomy?.regions[id]?.activities ?? {}).reduce<Counts>((pool, [activity, row]) => {
    if (ACTIVITY_BY_ID[activity]?.sector === 'construccion') for (const grade of GRADES) pool[grade] += employment(row)[grade];
    return pool;
  }, [0, 0, 0]).map(value => Math.floor(value * CREW_SHARE)) as Counts;
}

/** Reserve the maximum executable work once, in approval order. Scarce inputs settle afterwards. */
export function planConstructionMonth(state: GameState, additional?: ConstructionProject) {
  let funds = Math.max(0, state.nations[state.playerNationId]?.treasury ?? 0);
  const pools = new Map<string, Counts>();
  const sponsors = new Map<string, number>();
  const allocations: WorkAllocation[] = [];
  const orders: Demand[] = [];
  const projects = (state.construction?.projects ?? []).filter(project => isOpenProject(project)
    && project.status !== 'suspendido' && (additional || project.approved < state.currentDate));
  if (additional) projects.push(additional);
  for (const project of projects) {
    const company = project.sponsorCompanyId ? state.enterprises?.companies[project.sponsorCompanyId] : undefined;
    const privateFunds = project.sponsorCompanyId ? sponsors.get(project.sponsorCompanyId) ??
      (company && company.status !== 'cerrada' && (underPublicControl(company) || privateFramework(state, company.activityId).lawful) ? company.balance.cash : 0) : undefined;
    const availableFunds = privateFunds ?? funds;
    const territorialBlock = !projectTerritory(project).every(unit => constructionControl(state, unit));
    const shares = projectRegionShares(project);
    const available: Counts = [0, 0, 0];
    let labor = 1;
    for (const { regionId, share } of shares) {
      const pool = pools.get(regionId) ?? crewPool(state, regionId);
      pools.set(regionId, pool);
      for (const grade of GRADES) {
        const required = project.workers[grade] * share;
        if (required > 0) {
          labor = Math.min(labor, pool[grade] / required);
          available[grade] += Math.min(required, pool[grade]);
        }
      }
    }
    const administration = company ? .58 + (companyDirector(state, company)?.competence ?? 50) * .004
      : ministryManagement(state.civic, project.ministry).effectiveness / 100;
    const funding = Math.min(1, availableFunds / (project.cost / project.months));
    const work = territorialBlock ? 0 : Math.min(1 - project.progress, labor * administration / project.months, availableFunds / project.cost);
    const staffing = [];
    if (work > 0) {
      if (project.sponsorCompanyId) sponsors.set(project.sponsorCompanyId, Math.max(0, availableFunds - work * project.cost));
      else funds = Math.max(0, funds - work * project.cost);
      for (const { regionId, share } of shares) {
        const pool = pools.get(regionId)!;
        const workers = project.workers.map((count, grade) => {
          const assigned = Math.min(pool[grade], count * share * work * project.months / administration);
          pool[grade] -= assigned;
          return assigned;
        }) as Counts;
        staffing.push({ regionId, workers });
        orders.push({ regionId, use: 'industry', sector: 'construccion', projectId: project.id, ...projectInputs(project, work * share) });
      }
    }
    allocations.push({ id: project.id, work, labor, funding, administration, staffing, territorialBlock, workersAvailable: available });
  }
  return { allocations, orders, pools };
}

export function estimateConstructionWork(state: GameState, project: ConstructionProject) {
  const allocation = planConstructionMonth(state, project).allocations.at(-1)!;
  const resources = state.territorialEconomy?.resources;
  const record = resources && latestResources(resources);
  const requirement = projectInputs(project, allocation.work);
  const coverage = (needed: number, unused: number, exports: number, imports: number, demand: number, served: number) => {
    if (!needed) return 1;
    // The latest cut is an indication of scarcity, not a reservation for a future closing.
    return Math.max(0, Math.min(1, unused || exports ? (unused + exports) / needed
      : demand > 0 ? Math.min(served / demand, imports > 0 ? .8 : 1) : 1));
  };
  const materialSupply = !record ? 0 : Math.min(coverage(requirement.electricity, record.power.unused, record.power.exports,
    record.power.imports, record.power.demand, record.power.served), ...(['aridos', 'derivados', 'cobre'] as const).map(id => {
    const needed = requirement.inputs[id];
    const flow = record.materials[id];
    return flow ? coverage(needed, flow.unused, flow.exports, flow.imports, flow.demand, flow.served) : 1;
  }));
  const rate = allocation.work * materialSupply;
  const committed = (state.construction?.projects ?? []).filter(item => isOpenProject(item) && item.status !== 'suspendido')
    .reduce((sum, item) => sum + item.cost - item.spent, 0);
  const fundingCoverage = Math.max(0, Math.min(1, (state.nations[state.playerNationId]?.treasury ?? 0) / (committed + project.cost)));
  return { ...allocation, materialSupply, fundingCoverage, rate, months: rate > 1e-8 ? Math.ceil(1 / rate) : undefined };
}

export function workDue(date: string, remaining: number, rate: number) {
  const months = rate >= 1e-8 ? Math.ceil(remaining / rate - 1e-9) : Infinity;
  return months <= 1_200 ? addMonths(date.slice(0, 7) + '-01', Math.max(1, months)) : undefined;
}
