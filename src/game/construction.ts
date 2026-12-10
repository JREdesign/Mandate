import { addMonths } from './calendar';
import { ministryManagement } from './policyExecution';
import { employment } from './economy/labor';
import { ACTIVITY_BY_ID } from './economy/activities';
import { RESOURCES } from './resources/catalog';
import type { Counts } from './economy/types';
import type { Facility, Location, PowerSource } from './resources/types';
import { latestResources } from './resources/history';
import { reconcileResourceFacilities, resolveResourceProfile } from './resources/model';
import type { GameState } from './types';
import { routeKm, TRANSPORT_CATALOG, transportAccess, transportNetwork, type TransportAsset, type TransportKind, type TransportPoint } from './transportInfrastructure';
import type { Demand } from './resources/demand';

type Action = 'construir' | 'ampliar' | 'modernizar' | 'rehabilitar' | 'desmantelar';
export type SiteKind = 'eolica' | 'fotovoltaica' | 'ciclo' | 'hidraulica' | 'mina' | 'cantera';
export const CONSTRUCTION_CATALOG = {
  eolica: { name: 'Parque eólico', unit: 'MW', sizes: [50, 100, 200], cost: 1.65, months: 24, jobs: 180 },
  fotovoltaica: { name: 'Parque solar fotovoltaico', unit: 'MW', sizes: [50, 100, 200], cost: .9, months: 18, jobs: 165 },
  ciclo: { name: 'Central de ciclo combinado', unit: 'MW', sizes: [200, 400, 800], cost: 1.4, months: 36, jobs: 420 },
  hidraulica: { name: 'Central hidroeléctrica', unit: 'MW', sizes: [25, 50, 100], cost: 4.1, months: 48, jobs: 375 },
  mina: { name: 'Mina', unit: 't/año', sizes: [25_000, 50_000, 100_000], cost: .0024, months: 30, jobs: 240 },
  cantera: { name: 'Cantera', unit: 't/año', sizes: [100_000, 250_000, 500_000], cost: .00014, months: 15, jobs: 90 },
} satisfies Record<SiteKind, { name: string; unit: string; sizes: number[]; cost: number; months: number; jobs: number }>;

interface ProjectBase {
  id: string;
  name: string;
  action: Action;
  regionId: string;
  location: Location;
  approved: string;
  started?: string;
  due: string;
  cost: number;
  spent: number;
  workers: Counts;
  progress: number;
  status: 'planificado' | 'en construcción' | 'ralentizado' | 'suspendido' | 'finalizado' | 'cancelado';
  months: number;
  delays: string[];
  history: { date: string; status: ConstructionProject['status'] }[];
}
export type ConstructionProject = ProjectBase & (
  { ministry: 'industria'; site: Facility } | { ministry: 'transporte'; asset: TransportAsset }
);

export interface ConstructionState {
  sequence: number;
  lastMonth?: string;
  projects: ConstructionProject[];
  transport?: Record<string, TransportAsset | null>;
  operations?: { id: string; date: string; status: string }[];
  annual?: { date: string; roadKm: number; railKm: number; portCapacity: number; airportCapacity: number;
    powerMW: number; paid: number; averageModernization: number; access: Record<string, number> }[];
}

export type ConstructionProposal = { kind: SiteKind; capacity: number; regionId: string; location: Location; depositId?: string }
  | { action: Exclude<Action, 'construir'>; targetId: string }
  | { transportKind: TransportKind; points: TransportPoint[]; capacity: number }
  | { action: Exclude<Action, 'construir'>; transportId: string };

const isOpen = (project: ConstructionProject) => project.status !== 'finalizado' && project.status !== 'cancelado';
const validLocation = ({ lon, lat }: Location) => Number.isFinite(lon) && Math.abs(lon) <= 180 && Number.isFinite(lat) && Math.abs(lat) <= 90;

function registerProject(state: GameState, payload: Pick<ProjectBase, 'name' | 'regionId' | 'location' | 'action'> &
  ({ ministry: 'industria'; site: Facility } | { ministry: 'transporte'; asset: TransportAsset }), cost: number, months: number, crew: number) {
  const construction = state.construction ?? { sequence: 0, projects: [] };
  const project: ConstructionProject = { ...payload, id: 'obra-' + (construction.sequence + 1), approved: state.currentDate,
    due: addMonths(state.currentDate, months), cost, spent: 0, workers: [Math.ceil(crew * .32), Math.ceil(crew * .46), Math.ceil(crew * .22)],
    progress: 0, status: 'planificado', months, delays: [], history: [{ date: state.currentDate, status: 'planificado' }] };
  return { ...state, construction: { ...construction, sequence: construction.sequence + 1, projects: [...construction.projects, project] } };
}

function controlled(state: GameState, point: TransportPoint) {
  return validLocation(point) && !!state.territorialEconomy?.regions[point.regionId] &&
    (state.regionControllers[point.provinceId ?? point.regionId] ?? state.regionControllers[point.regionId] ?? state.playerNationId) === state.playerNationId;
}

export function placeTransportProject(state: GameState, proposal: Extract<ConstructionProposal, { transportKind: TransportKind } | { transportId: string }>) {
  let asset: TransportAsset;
  const action = 'action' in proposal ? proposal.action : 'construir';
  if ('transportId' in proposal) {
    const target = transportNetwork(state.construction?.transport).find(item => item.id === proposal.transportId);
    if (!target || target.status === 'cerrada' && action !== 'desmantelar' || action === 'modernizar' && target.level >= 5 ||
      action === 'desmantelar' && target.status !== 'cerrada' || state.construction?.projects.some(project =>
        project.ministry === 'transporte' && project.asset.id === target.id && isOpen(project))) return state;
    asset = target;
  } else {
    const definition = TRANSPORT_CATALOG[proposal.transportKind];
    if (!definition || proposal.points.length < (definition.line ? 2 : 1) || proposal.points.length > (definition.line ? 12 : 1) ||
      !proposal.points.every(point => controlled(state, point))) return state;
    if (proposal.transportKind === 'puerto' && (!proposal.points[0].coastal || !SPAIN_COASTAL_REGIONS.has(proposal.points[0].regionId))) return state;
    const capacity = definition.line ? routeKm(proposal.points) : proposal.capacity;
    if (definition.line ? capacity < 2 || capacity > 850 : !definition.sizes.includes(capacity)) return state;
    const regions = [...new Set(proposal.points.map(point => state.territorialEconomy?.regions[point.regionId].name))];
    asset = { id: 'obra-' + ((state.construction?.sequence ?? 0) + 1), name: definition.name + ' · ' + regions.join('–'), kind: proposal.transportKind,
      capacity, points: proposal.points, condition: 1, level: 3, status: 'operativa' };
  }
  const definition = TRANSPORT_CATALOG[asset.kind];
  const location = asset.points[0];
  if (!asset.points.every(point => controlled(state, point))) return state;
  const fraction = { construir: 1, ampliar: .4, modernizar: .23, rehabilitar: .15, desmantelar: .1 }[action];
  const size = asset.capacity / (definition.line ? 80 : definition.sizes[0]);
  return registerProject(state, { name: asset.name, regionId: location.regionId, location, action, ministry: 'transporte', asset },
    Math.max(.005, asset.capacity * definition.cost * fraction / 1_000), Math.ceil(definition.months * size ** .24 * fraction ** .55),
    Math.ceil(definition.jobs * size ** .5 * fraction ** .5));
}

const SPAIN_COASTAL_REGIONS = new Set([
  'ES-ANDALUCIA', 'ES-CANTABRIA', 'ES-CATALUNA', 'ES-COMUNIDAD_VALENCIA', 'ES-GALICIA', 'ES-ISLAS_BALEARES',
  'ES-ISLAS_CANARIAS', 'ES-PAIS_VASCO', 'ES-PRINCIPADO_DE_ASTU', 'ES-REGION_DE_MURCIA', 'ES-CE', 'ES-ML',
]);

export function constructionOrders(state: GameState): Demand[] {
  let funds = state.nations[state.playerNationId].treasury;
  const orders: Demand[] = [];
  for (const project of state.construction?.projects ?? []) {
    if (!isOpen(project) || project.status === 'suspendido' || project.approved >= state.currentDate) continue;
    const scale = Math.min(funds, project.cost / project.months, project.cost - project.spent);
    if (scale <= 0) continue;
    funds -= scale;
    const civil = project.ministry === 'transporte' && TRANSPORT_CATALOG[project.asset.kind].line;
    const regions = civil && project.ministry === 'transporte'
      ? [...new Set(project.asset.points.map(point => point.regionId))] : [project.regionId];
    const allotment = scale / regions.length;
    for (const regionId of regions) orders.push({
      regionId, sector: 'construccion', use: 'industry', electricity: allotment * (civil ? 27_000 : 52_000),
      inputs: { aridos: allotment * (civil ? 1_050_000 : 340_000), derivados: allotment * 16_000,
        cobre: allotment * (civil ? 1_100 : 6_000) },
    });
  }
  return orders;
}

export function proposeConstruction(state: GameState, proposal: ConstructionProposal): GameState {
  if ('transportKind' in proposal || 'transportId' in proposal) return placeTransportProject(state, proposal);
  const economy = state.territorialEconomy;
  const resources = economy?.resources;
  const profile = resources && resolveResourceProfile(resources);
  if (!economy || !resources || !profile) return state;
  const construction = state.construction ?? { sequence: 0, projects: [] };
  const id = 'obra-' + (construction.sequence + 1);
  const action = 'action' in proposal ? proposal.action : 'construir';
  let site: Facility;
  let cost: number, months: number, crew: number;
  if ('action' in proposal) {
    const target = profile.facilities[proposal.targetId];
    const operating = resources.facilities[proposal.targetId];
    if (!target?.location || !operating || construction.projects.some(project => project.ministry === 'industria' && isOpen(project) && project.site.id === target.id)
      || (operating.status === 'cerrada' && action !== 'desmantelar')
      || (action === 'modernizar' && operating.level >= 5)
      || (action === 'desmantelar' && operating.status !== 'cerrada')) return state;
    site = target;
    const fraction = { construir: 1, ampliar: .4, modernizar: .23, rehabilitar: .15, desmantelar: .1 }[action];
    cost = Math.max(.005, target.capacity * (target.kind === 'power' ? .0018 : .00000028) * fraction);
    months = action === 'ampliar' ? 16 : 10;
    crew = Math.max(50, Math.min(750, 45 + target.capacity * (target.kind === 'power' ? .27 : .00007)));
  } else {
    const item = CONSTRUCTION_CATALOG[proposal.kind];
    const territory = profile.territories[proposal.regionId];
    if (!item || !item.sizes.includes(proposal.capacity) || !territory || !validLocation(proposal.location)
      || state.regionControllers[proposal.location.provinceId ?? proposal.regionId] && state.regionControllers[proposal.location.provinceId ?? proposal.regionId] !== state.playerNationId
      || state.regionControllers[proposal.regionId] && state.regionControllers[proposal.regionId] !== state.playerNationId) return state;
    const deposit = proposal.depositId ? profile.deposits[proposal.depositId] : undefined;
    const base = { id, name: item.name, regionId: proposal.regionId, location: proposal.location, capacity: proposal.capacity,
      source: 'Construcción durante la campaña', initial: { level: 3 as const, condition: 1, status: 'operativa' as const } };
    if (proposal.kind === 'mina' || proposal.kind === 'cantera') {
      if (!deposit?.location || deposit.regionId !== proposal.regionId || !(resources.reserves[deposit.id] > 0)
        || RESOURCES[deposit.resource].unit !== 't' || RESOURCES[deposit.resource].category === 'energetico'
        || (proposal.kind === 'cantera') !== (RESOURCES[deposit.resource].category === 'noMetalico')
        || Object.values(profile.facilities).some(site => site.kind === 'extraction' && site.depositId === deposit.id)
        || construction.projects.some(project => project.ministry === 'industria' && isOpen(project) && project.site.kind === 'extraction' && project.site.depositId === deposit.id)) return state;
      site = { ...base, location: deposit.location, name: item.name + ' · ' + deposit.name, kind: 'extraction', jobs: Math.max(12, Math.round(item.jobs * .28)),
        resource: deposit.resource, subtype: proposal.kind, depositId: deposit.id };
    } else {
      const potential = proposal.kind === 'eolica' ? territory.potentials.eolico : proposal.kind === 'hidraulica' ? territory.potentials.hidraulico
        : proposal.kind === 'fotovoltaica' ? territory.potentials.solar : 1;
      if (potential < (proposal.kind === 'hidraulica' ? .85 : .45)) return state;
      site = { ...base, technology: proposal.kind as PowerSource, kind: 'power' };
    }
    const size = proposal.capacity / item.sizes[0];
    cost = proposal.capacity * item.cost / 1_000;
    months = Math.ceil(item.months * size ** .24);
    crew = Math.ceil(item.jobs * size ** .65);
  }
  return registerProject(state, { name: site.name, action, ministry: 'industria', regionId: site.regionId, location: site.location!, site }, cost, months, crew);
}

export function setFacilityOperation(state: GameState, id: string, operation: 'inactiva' | 'operativa' | 'cerrada'): GameState {
  const economy = state.territorialEconomy;
  const resources = economy?.resources;
  const site = resources?.facilities[id];
  if (!economy || !resources || !site || site.status === operation || site.status === 'cerrada' || site.status === 'agotada') return state;
  const current = resources.current.facilities[id];
  const construction = state.construction ?? { projects: [], sequence: 0 };
  return { ...state, construction: { ...construction, operations: [...(construction.operations ?? []),
    { id, date: state.currentDate, status: operation }].slice(-200) }, territorialEconomy: { ...economy, resources: {
    ...resources, facilities: { ...resources.facilities, [id]: { ...site, status: operation } },
    current: { ...resources.current, facilities: { ...resources.current.facilities, [id]: { ...current, status: operation } } },
  } } };
}

export function setTransportOperation(state: GameState, id: string, status: TransportAsset['status']): GameState {
  const asset = transportNetwork(state.construction?.transport).find(item => item.id === id);
  if (!asset || asset.status === status || asset.status === 'cerrada' || !asset.points.every(point => controlled(state, point))) return state;
  const construction = state.construction ?? { projects: [], sequence: 0 };
  return { ...state, construction: { ...construction, transport: { ...construction.transport, [id]: { ...asset, status } },
    operations: [...(construction.operations ?? []), { id, date: state.currentDate, status }].slice(-200) } };
}
export function setConstructionStatus(state: GameState, id: string, status: 'planificado' | 'suspendido' | 'cancelado'): GameState {
  const construction = state.construction;
  const project = construction?.projects.find(item => item.id === id);
  if (!construction || !project || !isOpen(project) || project.status === status || status === 'planificado' && project.status !== 'suspendido') return state;
  const changed = { ...project, status, delays: [], history: [...project.history, { date: state.currentDate, status }] };
  return { ...state, construction: { ...construction, projects: construction.projects.map(item => item.id === id ? changed : item) } };
}

export function advanceConstructionMonth(state: GameState): GameState {
  const { construction, territorialEconomy: economy, currentDate: date } = state;
  const resources = economy?.resources;
  const month = date.slice(0, 7);
  if (!construction || !economy || !resources || construction.lastMonth === month || !date.endsWith('-01')) return state;
  const nation = state.nations[state.playerNationId];
  const availableWorkers = new Map<string, Counts>();
  const monthBalance = latestResources(resources);
  const inputs = [monthBalance.materials.cobre, monthBalance.materials.aridos, monthBalance.materials.derivados, monthBalance.power];
  let materials = inputs.reduce((ratio, balance) => balance?.demand ? Math.min(ratio, balance.served / balance.demand) : ratio, 1);
  const facilities = { ...resources.facilities };
  const additions = { ...resources.campaignFacilities };
  const capacities = { ...resources.campaignCapacities };
  const removed = { ...resources.removedFacilities };
  const transport = { ...construction.transport };
  let funds = nation.treasury;
  const projects = construction.projects.map((project): ConstructionProject => {
    if (!isOpen(project) || project.status === 'suspendido' || project.approved >= date) return project;
    const territory = project.ministry === 'transporte' ? project.asset.points : [{ ...project.location, regionId: project.regionId }];
    if (!territory.every(point => controlled(state, point))) {
      return { ...project, status: 'suspendido', delays: ['Control territorial'],
        history: [...project.history, { date, status: 'suspendido' }] };
    }
    const workers = availableWorkers.get(project.regionId) ?? Object.entries(economy.regions[project.regionId]?.activities ?? {})
      .reduce<Counts>((pool, [id, activity]) => {
        if (ACTIVITY_BY_ID[id]?.sector === 'construccion') {
          employment(activity).forEach((value, grade) => { pool[grade] += Math.floor(value * .23); });
        }
        return pool;
      }, [0, 0, 0]);
    const labor = Math.min(1, ...workers.map((workers, grade) => workers / project.workers[grade]));
    const administration = .5 + ministryManagement(state.civic, project.ministry).effectiveness / 200;
    const funding = Math.min(1, funds / (project.cost / project.months));
    const supply = materials;
    const availability = Math.min(labor, funding, supply);
    const work = Math.min(1 - project.progress, availability * administration / project.months);
    const progress = project.progress + work;
    const finished = progress >= 1 - 1e-10;
    const status = finished ? 'finalizado' : availability < .95 ? 'ralentizado' : 'en construcción';
    const spent = Math.min(funds, work * project.cost);
    funds -= spent;
    const used = work * project.months;
    materials = Math.max(0, materials - used * .035);
    availableWorkers.set(project.regionId, workers.map((count, grade) => Math.max(0, count - Math.ceil(project.workers[grade] * used))) as Counts);
    if (finished && project.ministry === 'industria') {
      const { site, action } = project;
      const operating = facilities[site.id];
      if (action === 'construir') additions[site.id] = { ...site, openingYear: Number(date.slice(0, 4)) };
      if (action === 'ampliar') capacities[site.id] = site.capacity * 1.3;
      if (action === 'modernizar') facilities[site.id] = { ...operating, level: Math.min(5, operating.level + 1) as typeof operating.level };
      if (action === 'rehabilitar') facilities[site.id] = { ...operating, condition: 1 };
      if (action === 'desmantelar') removed[site.id] = true;
    }
    if (finished && project.ministry === 'transporte') {
      const { asset, action } = project;
      const active = transport[asset.id] ?? asset;
      transport[asset.id] = action === 'desmantelar' ? null : {
        ...active, capacity: action === 'ampliar' && !TRANSPORT_CATALOG[asset.kind].line ? active.capacity * 1.3 : active.capacity,
        level: action === 'modernizar' || action === 'ampliar' && TRANSPORT_CATALOG[asset.kind].line
          ? Math.min(5, active.level + 1) : active.level, condition: action === 'rehabilitar' ? 1 : active.condition,
      };
    }
    const delays = [labor < .95 && 'Personal cualificado', funding < .95 && 'Tesorería', supply < .95 && 'Abastecimiento'].filter((item): item is string => !!item);
    return { ...project, progress: finished ? 1 : progress, spent: project.spent + spent, status, delays,
      started: project.started ?? (work > 0 ? date : undefined),
      due: finished ? date : addMonths(date, Math.ceil((1 - progress) * project.months / Math.max(.05, availability * administration))),
      history: project.status === status ? project.history : [...project.history, { date, status }] };
  });
  const next = { ...resources, facilities, campaignFacilities: additions, campaignCapacities: capacities, removedFacilities: removed };
  const profile = resolveResourceProfile(next);
  const annual = [...(construction.annual ?? [])];
  if (date.endsWith('-01-01')) {
    const network = transportNetwork(transport);
    const capacity = (kind: TransportKind) => network.reduce((sum, asset) => sum + (asset.kind === kind && asset.status !== 'cerrada' ? asset.capacity : 0), 0);
    const sites = Object.values(profile?.facilities ?? {});
    const levels = [...network.map(asset => asset.level), ...sites.map(site => next.facilities[site.id]?.level ?? site.initial.level)];
    annual.push({
      date, roadKm: capacity('autovia'), railKm: capacity('alta-velocidad'), portCapacity: capacity('puerto'), airportCapacity: capacity('aeropuerto'),
      powerMW: sites.reduce((sum, site) => sum + (site.kind === 'power' && next.facilities[site.id]?.status !== 'cerrada' ? site.capacity : 0), 0),
      paid: projects.reduce((sum, project) => sum + project.spent, 0),
      averageModernization: levels.reduce((sum, level) => sum + level, 0) / Math.max(1, levels.length),
      access: Object.fromEntries(Object.keys(economy.regions).map(id => [id, transportAccess(network, id)])),
    });
  }
  return { ...state, construction: { ...construction, transport, lastMonth: month, projects, annual },
    nations: { ...state.nations, [nation.id]: { ...nation, treasury: funds } },
    territorialEconomy: { ...economy, resources: profile ? reconcileResourceFacilities(next, profile) : next } };
}
