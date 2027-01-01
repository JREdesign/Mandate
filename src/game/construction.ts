import { post } from './finance/ledger';
import { foreignWorkDraft, foreignWorkPermission, type ForeignWork, type ForeignWorkProposal } from './diplomacy/works';
import { deliverForeignWork } from './diplomacy/service';
import { closeFinance } from './finance/model';
import type { Posting } from './finance/types';
import { projectRegionShares } from './constructionWork';
import { marketReactions } from './exchange/signals';
import { retainAnnual, yearAtClose } from './statisticalHistory';
import { recordExchange } from './exchange/history';
import { closePersonalEstatePeriod } from './estate/closing';
import { planExchange, settleExchange } from './exchange/trade';
import { evolveWorld, startExchange } from './exchange/world';
import { addMonths } from './calendar';
import { RESOURCES } from './resources/catalog';
import type { Counts, EconomicSector } from './economy/types';
import { distributeEconomicExpansion, economicInventory, economicInventoryPosition } from './economy/economicFacilities';
import { ECONOMY_INVENTORIES, ECONOMY_SITES, type EconomyInventoryId } from './economy/portfolioCatalog';
import type { Facility, Location, PowerSource } from './resources/types';
import { reconcileResourceFacilities, resolveResourceProfile } from './resources/model';
import type { GameState } from './types';
import { distanceKm, isCorridor, isPort, routeKm, TRANSPORT_CATALOG, transportNetwork, type CorridorKind, type TransportAsset, type TransportKind, type TransportPoint } from './transportInfrastructure';
import { latestEconomy } from './economy/accounts';
import { accessScore, corridorDemand, transportAccessibility } from './transportNetwork';
import { groundPoint, routeOptions, validateCorridor, type TransportGeography } from './transportGeography';
import { constructionDemand, settleFronts, type WorkFront, constructionControl, estimateConstructionWork, isOpenProject, planConstructionMonth, projectInputs, workDue } from './constructionWork';
import { advanceTerritorialDay } from './economy/model';
import { canExerciseExecutive, canTakeDirectExecutiveDecision } from './constitution/rules';
import { announceConstruction, assessOperation } from './constructionPublicity';
import { planBusinessMonth } from './enterprises/investment';
import { closeBusinessMonth } from './enterprises/model';
import { reserveRecurringPrograms } from './enterprises/programs';
import { companyFigures, underPublicControl } from './enterprises/queries';
import { privateFramework } from './enterprises/rules';
import { addNews, nationalNews } from './news';
import { activityForSite } from './resources/technologies';
import { distributeExpansion, inventoryPosition, ordinaryInventory, supportsOrdinaryNetwork } from './transport/inventory';
import { TRANSPORT_INVENTORIES, type AggregateTransportWork, type TransportInventory, type TransportInventoryId } from './transport/catalog';
import { SPAIN_PROVINCIAL_CAPITALS } from './spainCities';
import { SPAIN_REGION_PROFILES } from './regionProfiles';
import { CAPITAL_LOCATIONS } from './capitalLocations';
import { distributeInteriorExpansion, interiorInventory, interiorInventoryPosition } from './interior/inventory';
import { INTERIOR_INFRASTRUCTURES, interiorProfile, type InteriorInventoryId } from './interior/profile';
import { prepareInteriorIncident } from './interior/emergency';
import { startInterior } from './interior/model';
import { distributeJusticeExpansion, justiceInventory, justiceInventoryPosition } from './justice/inventory';
import { JUSTICE_FACILITIES, justiceProfile, type JusticeFacilityId } from './justice/profile';
import { controlsServiceRegion, territorialDecisionAvailable } from './territory/orders';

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
  location?: Location;
  approved: string;
  started?: string;
  due?: string;
  baselineDue?: string;
  cost: number;
  spent: number;
  sponsorCompanyId?: string;
  beneficiaryCompanyId?: string;
  workers: Counts;
  workVolume?: number;
  fronts?: WorkFront[];
  progress: number;
  status: 'planificado' | 'en construcción' | 'ralentizado' | 'suspendido' | 'finalizado' | 'cancelado';
  months: number;
  delays: string[];
  settlement?: {
    date: string;
    reserved: ReturnType<typeof projectInputs>;
    used: ReturnType<typeof projectInputs>;
    crews: { regionId: string; workers: Counts }[];
    rate: number;
  };
  history: { date: string; status: ConstructionProject['status'] }[];
}
type ConstructionAsset = { ministry: 'industria'; site: Facility }
  | { ministry: 'transporte'; asset: TransportAsset; aggregate?: never }
  | { ministry: 'transporte'; aggregate: AggregateTransportWork; asset?: never }
  | { ministry: 'interior'; aggregate: { id: InteriorInventoryId; allocations: AggregateTransportWork['allocations'] }; asset?: never }
  | { ministry: 'justicia'; aggregate: { id: JusticeFacilityId; allocations: AggregateTransportWork['allocations'] }; asset?: never }
  | { ministry: 'economia'; aggregate: { id: EconomyInventoryId; allocations: AggregateTransportWork['allocations'] }; economySite?: never; asset?: never }
  | { ministry: 'economia'; economySite: EconomicSector; aggregate?: never; asset?: never }
  | { ministry: 'exteriores'; foreignWork: ForeignWork; aggregate?: never; asset?: never };
export type ConstructionProject = ProjectBase & ConstructionAsset;
export type AggregateInventoryId = TransportInventoryId | InteriorInventoryId | JusticeFacilityId | EconomyInventoryId;

export interface ConstructionState {
  sequence: number;
  lastMonth?: string;
  projects: ConstructionProject[];
  goals?: TransportInventory & Partial<Record<InteriorInventoryId | JusticeFacilityId | EconomyInventoryId, number>>;
  transport?: Record<string, TransportAsset | null>;
  operations?: { id: string; date: string; status: string }[];
  annual?: { date: string; roadKm: number; railKm: number; portCapacity: number; airportCapacity: number;
    powerMW: number; paid: number; averageModernization: number; access: Record<string, number> }[];
}

export type ConstructionProposal = { kind: SiteKind; capacity: number; regionId: string; location: Location; depositId?: string }
  | { action: Exclude<Action, 'construir'>; targetId: string }
  | { transportKind: TransportKind; points: TransportPoint[]; capacity: number }
  | { economicSite: EconomicSector; regionId: string; location: Location }
  | { aggregate: AggregateInventoryId; target: number; regionId?: string }
  | ForeignWorkProposal
  | { action: Exclude<Action, 'construir'>; transportId: string };

export function constructionProposalMinistry(proposal: ConstructionProposal): ConstructionProject['ministry'] {
  if ('foreignCountry' in proposal) return 'exteriores';
  if ('economicSite' in proposal) return 'economia';
  if ('aggregate' in proposal) {
    if (Object.hasOwn(INTERIOR_INFRASTRUCTURES, proposal.aggregate)) return 'interior';
    if (Object.hasOwn(JUSTICE_FACILITIES, proposal.aggregate)) return 'justicia';
    if (Object.hasOwn(ECONOMY_INVENTORIES, proposal.aggregate)) return 'economia';
    return 'transporte';
  }
  return 'transportKind' in proposal || 'transportId' in proposal ? 'transporte' : 'industria';
}

const isOpen = isOpenProject;
const validLocation = ({ lon, lat }: Location) => Number.isFinite(lon) && Math.abs(lon) <= 180 && Number.isFinite(lat) && Math.abs(lat) <= 90;

export function corridorQuote(kind: CorridorKind, points: readonly TransportPoint[], fraction = 1) {
  const definition = TRANSPORT_CATALOG[kind];
  const km = routeKm(points);
  const size = km / 80;
  const direct = points.length > 1 ? distanceKm(points[0], points.at(-1)!) : 0;
  const complexity = 1 + .18 * Math.max(0, Math.min(1, km / Math.max(1, direct) - 1));
  const crew = Math.ceil(definition.jobs * Math.min(3, Math.max(.42, Math.sqrt(size))));
  const volume = definition.months * definition.jobs * size * fraction * complexity;
  const months = Math.max(2, Math.ceil(volume / crew));
  return { km, cost: Math.max(.005, km * definition.cost * fraction * complexity / 1_000), crew, volume, months };
}

function draftProject<T extends Pick<ProjectBase, 'name' | 'regionId' | 'location' | 'action'> & ConstructionAsset>(
  state: GameState, payload: T, cost: number, months: number, crew: number): ProjectBase & T {
  const { name, regionId, location, action } = payload;
  const base: ProjectBase = { name, regionId, location, action, id: 'obra-' + ((state.construction?.sequence ?? 0) + 1), approved: state.currentDate,
    baselineDue: addMonths(state.currentDate, months), cost, spent: 0, workers: [Math.ceil(crew * .32), Math.ceil(crew * .46), Math.ceil(crew * .22)],
    workVolume: months * crew, progress: 0, status: 'planificado', months, delays: [], history: [{ date: state.currentDate, status: 'planificado' }] };
  return { ...base, ...payload };
}

function controlled(state: GameState, point: TransportPoint) {
  return validLocation(point) && constructionControl(state, point);
}

function draftTransportProject(state: GameState, proposal: Extract<ConstructionProposal, { transportKind: TransportKind } | { transportId: string }>,
  geography?: TransportGeography): { project: ConstructionProject & { ministry: 'transporte' }; error?: undefined } | { error: string; project?: undefined } {
  let asset: TransportAsset;
  const unavailable = { error: 'Esta actuación no está disponible para la infraestructura seleccionada.' };
  const action = 'action' in proposal ? proposal.action : 'construir';
  if ('transportId' in proposal) {
    const target = transportNetwork(state.construction?.transport).find(item => item.id === proposal.transportId);
    if (!target || target.status === 'cerrada' && action !== 'desmantelar' || (action === 'modernizar' || action === 'ampliar' && isCorridor(target.kind)) && target.level >= 5 ||
      action === 'desmantelar' && target.status !== 'cerrada' || state.construction?.projects.some(project =>
        project.ministry === 'transporte' && project.asset?.id === target.id && isOpen(project))) return unavailable;
    asset = target;
  } else {
    const kind = proposal.transportKind;
    const definition = TRANSPORT_CATALOG[kind];
    if (!definition) return unavailable;
    const id = 'obra-' + ((state.construction?.sequence ?? 0) + 1);
    if (isCorridor(kind)) {
      if (!geography) return { error: 'El atlas todavía no está disponible para comprobar el recorrido.' };
      const options = routeOptions(state, geography, kind);
      const result = validateCorridor(state, geography, kind, proposal.points, options);
      if (result.error) return { error: result.error };
      const nameOf = (point: TransportPoint) => options.anchors.find(item => item.point.node?.id === point.node?.id)?.name
        ?? options.corridors.find(item => item.id === point.node?.id)?.name ?? state.territorialEconomy?.regions[point.regionId]?.name ?? point.regionId;
      asset = { id, name: definition.name + ' · ' + nameOf(result.points[0]) + '–' + nameOf(result.points.at(-1)!),
        kind, capacity: result.length, points: result.points, territory: result.territory, condition: 1, level: 3, status: 'operativa' };
    } else {
      const point = proposal.points[0];
      if (proposal.points.length !== 1 || !controlled(state, point) || !definition.sizes.includes(proposal.capacity)) return unavailable;
      if (isPort(kind) && (!point.coastal || !SPAIN_COASTAL_REGIONS.has(point.regionId))) return { error: 'El puerto necesita un emplazamiento próximo al litoral.' };
      if (kind === 'puerto-petrolero') {
        const resources = state.territorialEconomy?.resources;
        const profile = resources && resolveResourceProfile(resources);
        const servesRefinery = Object.values(profile?.facilities ?? {}).some(site =>
          site.kind === 'refinery' && site.location && resources?.current.facilities[site.id]?.status !== 'cerrada'
          && distanceKm(point, site.location) <= 80);
        if (!servesRefinery) return { error: 'El puerto petrolero debe quedar a menos de 80 km de una refinería disponible.' };
      }
      if (isPort(kind) && [...transportNetwork(state.construction?.transport),
        ...(state.construction?.projects ?? []).flatMap(p => p.ministry === 'transporte' && p.asset && isOpen(p) && p.action === 'construir' ? [p.asset] : [])]
        .some(other => isPort(other.kind) && distanceKm(other.points[0], point) < 1)) return { error: 'Ya hay un puerto en este emplazamiento.' };
      asset = { id, name: definition.name + ' · ' + state.territorialEconomy?.regions[point.regionId]?.name, kind, capacity: proposal.capacity,
        points: [{ ...point, node: { kind: 'terminal', id } }], condition: 1, level: 3, status: 'operativa' };
    }
  }
  const definition = TRANSPORT_CATALOG[asset.kind];
  const location = asset.points[0];
  if (!(asset.territory ?? asset.points).every(point => constructionControl(state, point))) return { error: 'El Gobierno no controla todo el recorrido.' };
  const fraction = { construir: 1, ampliar: .4, modernizar: .23, rehabilitar: .15, desmantelar: .1 }[action];
  // Long routes can mobilize multiple fronts, with a matching rise in simultaneous crew and material needs.
  const size = isCorridor(asset.kind) ? 0 : asset.capacity / definition.sizes[0];
  const terminalCrew = Math.max(1, Math.ceil(definition.jobs * Math.sqrt(size * fraction)));
  const terminalVolume = definition.months * definition.jobs * size * fraction;
  const { cost, months, crew, volume } = isCorridor(asset.kind) ? corridorQuote(asset.kind, asset.points, fraction) : {
    cost: Math.max(.005, asset.capacity * definition.cost * fraction / 1_000),
    months: Math.max(2, Math.ceil(terminalVolume / terminalCrew)), crew: terminalCrew, volume: terminalVolume,
  };
  return { project: { ...draftProject(state, { name: asset.name, regionId: location.regionId, location, action, ministry: 'transporte', asset },
    cost, months, crew),
    workVolume: Math.round(volume) } };
}

const SPAIN_COASTAL_REGIONS = new Set([
  'ES-ANDALUCIA', 'ES-CANTABRIA', 'ES-CATALUNA', 'ES-COMUNIDAD_VALENCIA', 'ES-GALICIA', 'ES-ISLAS_BALEARES',
  'ES-ISLAS_CANARIAS', 'ES-PAIS_VASCO', 'ES-PRINCIPADO_DE_ASTU', 'ES-REGION_DE_MURCIA', 'ES-CE', 'ES-ML',
]);

export function aggregateConstructionPosition(state: GameState, id: AggregateInventoryId, geography?: TransportGeography, regionId?: string) {
  const interiorId = Object.hasOwn(INTERIOR_INFRASTRUCTURES, id) ? id as InteriorInventoryId : undefined;
  const justiceId = Object.hasOwn(JUSTICE_FACILITIES, id) ? id as JusticeFacilityId : undefined;
  const economyId = Object.hasOwn(ECONOMY_INVENTORIES, id) ? id as EconomyInventoryId : undefined;
  const transportId = id as TransportInventoryId;
  if (!regionId) return interiorId ? interiorInventoryPosition(state, interiorId, undefined, geography)
    : justiceId ? justiceInventoryPosition(state, justiceId, undefined, geography)
    : economyId ? economicInventoryPosition(state, economyId, geography) : inventoryPosition(state, transportId);
  const stock = interiorId ? interiorInventory(state) : justiceId ? justiceInventory(state) : economyId ? economicInventory(state) : ordinaryInventory(state);
  const local = stock[regionId] as Partial<Record<AggregateInventoryId, number>> | undefined;
  const existing = local?.[id] ?? 0;
  const committed = (state.construction?.projects ?? []).reduce((total, project) => {
    if (project.ministry === 'industria' || project.aggregate?.id !== id || !isOpen(project)) return total;
    return total + (project.aggregate.allocations.find(row => row.regionId === regionId)?.amount ?? 0);
  }, 0);
  return { existing, committed, target: existing + committed };
}

export function aggregateConstructionRegions(state: GameState, id: AggregateInventoryId, geography?: TransportGeography) {
  if (!state.territorialEconomy) return [];
  const transportId = Object.hasOwn(TRANSPORT_INVENTORIES, id) ? id as TransportInventoryId : undefined;
  return Object.entries(latestEconomy(state.territorialEconomy).regions).flatMap(([regionId, row]) => {
    if (!controlsServiceRegion(state, regionId, geography) || row.sectors.construccion.employed <= 0
      || transportId && !supportsOrdinaryNetwork(transportId, regionId, row.population, row.realGdp)) return [];
    return [{ id: regionId, name: state.territorialEconomy!.regions[regionId].name }];
  }).sort((a, b) => a.name.localeCompare(b.name, 'es'));
}

export function aggregateConstructionQuote(state: GameState, id: AggregateInventoryId, target: number, geography?: TransportGeography, regionId?: string): {
  project?: ConstructionProject; remaining?: number; error?: string;
} {
  const interiorId = Object.hasOwn(INTERIOR_INFRASTRUCTURES, id) ? id as InteriorInventoryId : undefined;
  const justiceId = Object.hasOwn(JUSTICE_FACILITIES, id) ? id as JusticeFacilityId : undefined;
  const economyId = Object.hasOwn(ECONOMY_INVENTORIES, id) ? id as EconomyInventoryId : undefined;
  const transportId = interiorId || justiceId || economyId ? undefined : id as TransportInventoryId;
  const definition = interiorId ? INTERIOR_INFRASTRUCTURES[interiorId] : justiceId ? JUSTICE_FACILITIES[justiceId]
    : economyId ? ECONOMY_INVENTORIES[economyId] : TRANSPORT_INVENTORIES[transportId!];
  if (!definition || !(interiorId ? interiorProfile(state.playerNationId) : justiceId ? justiceProfile(state.playerNationId)
    : economyId ? state.enterprises : state.playerNationId === '724')
    || !state.territorialEconomy || !Number.isSafeInteger(target) || ((interiorId || justiceId || economyId) && target > 10_000))
    return { error: 'Indique una cantidad entera para una red de la que disponga el Ministerio.', project: undefined };
  const eligible = aggregateConstructionRegions(state, id, geography);
  if (regionId && !eligible.some(region => region.id === regionId))
    return { error: 'La obra no está disponible en esta región: es necesario que el Gobierno tenga autoridad, que haya capacidad de construcción y que exista una red compatible.', project: undefined };
  const transportStock = transportId ? ordinaryInventory(state) : {};
  const interiorStock = interiorId ? interiorInventory(state) : {};
  const justiceStock = justiceId ? justiceInventory(state) : {};
  const { existing, committed } = aggregateConstructionPosition(state, id, geography, regionId);
  if (target < existing) return { error: 'El objetivo no puede ser inferior a la cantidad de infraestructura que ya está en servicio.', project: undefined };
  const amount = Math.max(0, target - existing - committed);
  if (!amount) return { remaining: 0, project: undefined };
  const allocations = regionId ? [{ regionId, amount }] : interiorId ? distributeInteriorExpansion(state, interiorId, amount, interiorStock, geography)
    : justiceId ? distributeJusticeExpansion(state, justiceId, amount, justiceStock, geography)
    : economyId ? distributeEconomicExpansion(state, economyId, amount, eligible.map(row => row.id))
    : distributeExpansion(state, transportId!, amount, transportStock, regionId => eligible.some(row => row.id === regionId));
  if (!allocations.length) return { error: 'No hay ninguna región que reúna las condiciones y disponga de capacidad para ejecutar esta ampliación.', project: undefined };
  const largest = allocations.reduce((a, b) => a.amount > b.amount ? a : b);
  const work = Math.ceil(amount * definition.work);
  const crew = Math.ceil(Math.sqrt(work) * 2.3);
  const months = Math.max(3, Math.ceil(work / crew));
  const cost = amount * definition.cost / 1_000;
  const seat = SPAIN_PROVINCIAL_CAPITALS.find(city => city[2] === SPAIN_REGION_PROFILES[largest.regionId]?.seat);
  const national = CAPITAL_LOCATIONS.find(([nationId]) => nationId === state.playerNationId);
  const title = regionId ? state.territorialEconomy.regions[regionId].name : 'ampliación nacional';
  const project = draftProject(state, { name: definition.name + ' · ' + title, regionId: largest.regionId,
    location: economyId ? undefined : { lon: seat?.[4] ?? national?.[3] ?? -3.70, lat: seat?.[5] ?? national?.[4] ?? 40.41 }, action: 'construir',
    ...(interiorId ? { ministry: 'interior' as const, aggregate: { id: interiorId, allocations } }
      : justiceId ? { ministry: 'justicia' as const, aggregate: { id: justiceId, allocations } }
      : economyId ? { ministry: 'economia' as const, aggregate: { id: economyId, allocations } }
      : { ministry: 'transporte' as const, aggregate: { id: transportId!, allocations } }) }, cost, months, crew);
  return { remaining: amount, project };
}

function draftIndustryProject(state: GameState, proposal: Extract<ConstructionProposal, { kind: SiteKind } | { targetId: string }>) {
  const economy = state.territorialEconomy;
  const resources = economy?.resources;
  const profile = resources && resolveResourceProfile(resources);
  if (!economy || !resources || !profile) return;
  const construction = state.construction ?? { sequence: 0, projects: [] };
  const id = 'obra-' + (construction.sequence + 1);
  const action = 'action' in proposal ? proposal.action : 'construir';
  let site: Facility;
  let cost: number, months: number, crew: number;
  if ('action' in proposal) {
    const target = profile.facilities[proposal.targetId];
    const operating = resources.facilities[proposal.targetId];
    if (!target?.location || !operating || construction.projects.some(project => project.ministry === 'industria' && isOpen(project) && project.site.id === target.id)
      || !constructionControl(state, { ...target.location, regionId: target.regionId })
      || (['cerrada', 'agotada'].includes(operating.status) && action !== 'desmantelar')
      || (action === 'modernizar' && operating.level >= 5)
      || (action === 'desmantelar' && operating.status !== 'cerrada')) return;
    site = target;
    const fraction = { construir: 1, ampliar: .4, modernizar: .23, rehabilitar: .15, desmantelar: .1 }[action];
    cost = Math.max(.005, target.capacity * (target.kind === 'power' ? .0018 : .00000028) * fraction);
    months = action === 'ampliar' ? 16 : 10;
    crew = Math.max(50, Math.min(750, 45 + target.capacity * (target.kind === 'power' ? .27 : .00007)));
  } else {
    const item = CONSTRUCTION_CATALOG[proposal.kind];
    const territory = profile.territories[proposal.regionId];
    if (!item || !item.sizes.includes(proposal.capacity) || !territory || !validLocation(proposal.location)
      || !constructionControl(state, { ...proposal.location, regionId: proposal.regionId })) return;
    const deposit = proposal.depositId ? profile.deposits[proposal.depositId] : undefined;
    const base = { id, name: item.name, regionId: proposal.regionId, location: proposal.location, capacity: proposal.capacity,
      source: 'Construcción durante la campaña', initial: { level: 3 as const, condition: 1, status: 'operativa' as const } };
    if (proposal.kind === 'mina' || proposal.kind === 'cantera') {
      if (!deposit?.location || deposit.regionId !== proposal.regionId || !(resources.reserves[deposit.id] > 0)
        || RESOURCES[deposit.resource].unit !== 't' || RESOURCES[deposit.resource].category === 'energetico'
        || (proposal.kind === 'cantera') !== (RESOURCES[deposit.resource].category === 'noMetalico')
        || Object.values(profile.facilities).some(site => site.kind === 'extraction' && site.depositId === deposit.id)
        || !constructionControl(state, { ...deposit.location, regionId: deposit.regionId })
        || construction.projects.some(project => project.ministry === 'industria' && isOpen(project) && project.site.kind === 'extraction' && project.site.depositId === deposit.id)) return;
      site = { ...base, location: deposit.location, name: item.name + ' · ' + deposit.name, kind: 'extraction', jobs: Math.max(12, Math.round(item.jobs * .28)),
        resource: deposit.resource, subtype: proposal.kind, depositId: deposit.id };
    } else {
      const potential = proposal.kind === 'eolica' ? territory.potentials.eolico : proposal.kind === 'hidraulica' ? territory.potentials.hidraulico
        : proposal.kind === 'fotovoltaica' ? territory.potentials.solar : 1;
      if (potential < (proposal.kind === 'hidraulica' ? .85 : .45)) return;
      site = { ...base, technology: proposal.kind as PowerSource, kind: 'power' };
    }
    const size = proposal.capacity / item.sizes[0];
    cost = proposal.capacity * item.cost / 1_000;
    months = Math.ceil(item.months * size ** .24);
    crew = Math.ceil(item.jobs * size ** .65);
  }
  return draftProject(state, { name: site.name, action, ministry: 'industria', regionId: site.regionId, location: site.location!, site }, cost, months, crew);
}

function prepareConstruction(state: GameState, proposal: ConstructionProposal, geography?: TransportGeography, companyId?: string): {
  project?: ConstructionProject; error?: string;
} {
  if ('economicSite' in proposal) {
    const { economicSite, regionId, location } = proposal;
    const region = state.territorialEconomy?.regions[regionId];
    const site = Object.hasOwn(ECONOMY_SITES, economicSite) && ECONOMY_SITES[economicSite];
    const point = geography && validLocation(location) ? groundPoint(state, geography, [location.lon, location.lat]) : undefined;
    if (!site || !state.enterprises || !region || companyId || !validLocation(location) || !controlsServiceRegion(state, regionId, geography)
      || (geography && point?.regionId !== regionId)) return { project: undefined, error: 'Elige un emplazamiento terrestre en una región bajo control del Gobierno.' };
    const projects = state.construction?.projects ?? [];
    if (projects.some(project => project.ministry === 'economia' && project.economySite === economicSite && project.location
      && project.status !== 'cancelado' && distanceKm(project.location, location) < 2)) {
      return { project: undefined, error: 'Ya hay un complejo de este tipo a menos de dos kilómetros. Elige otro emplazamiento.' };
    }
    const crew = 245;
    return { project: draftProject(state, { ministry: 'economia' as const, economySite: economicSite,
      action: 'construir' as const, name: site.name + ' · ' + region.name, regionId, location }, site.cost / 1_000,
      Math.ceil(site.work / crew), crew), error: undefined };
  }
  if ('foreignCountry' in proposal) {
    const result = foreignWorkDraft(state, proposal);
    if (!result.draft || companyId) return { project: undefined, error: result.error ?? 'La representación exterior es una obra de la Administración.' };
    const { name, cost, months, country, facility, units, newSites, action } = result.draft;
    return { project: draftProject<Pick<ProjectBase, 'name' | 'regionId' | 'action'> & Extract<ConstructionAsset, { ministry: 'exteriores' }>>(
      state, { name, regionId: `exterior/${country}`, action, ministry: 'exteriores',
      foreignWork: { country, facility, units, newSites } }, cost, months, 36 * units), error: result.error };
  }
  if ('aggregate' in proposal) return companyId ? { project: undefined, error: 'Esta actuación corresponde a la Administración.' }
    : aggregateConstructionQuote(state, proposal.aggregate, proposal.target, geography, proposal.regionId);
  if ('transportKind' in proposal || 'transportId' in proposal) return draftTransportProject(state, proposal, geography);
  const project = draftIndustryProject(state, proposal);
  if (project?.ministry === 'industria' && companyId) {
    const company = state.enterprises?.companies[companyId];
    if (!canTakeDirectExecutiveDecision(state) || !company || company.status === 'cerrada' || !underPublicControl(company) || company.activityId !== activityForSite(project.site) ||
      (project.action !== 'construir' && !company.facilityIds.includes(project.site.id)))
      return { project: undefined, error: 'La actuación requiere control público y una instalación de la actividad de la empresa.' };
    project.beneficiaryCompanyId = companyId;
  }
  return { project, error: project ? undefined : 'El emplazamiento o la actuación no cumplen los requisitos.' };
}

export function evaluateConstruction(state: GameState, proposal: ConstructionProposal, geography?: TransportGeography, companyId?: string) {
  const draft = prepareConstruction(state, proposal, geography, companyId);
  if (!draft.project) return { error: draft.error, project: undefined };
  const project = draft.project;
  const informational = project.ministry === 'exteriores' && !!draft.error;
  const work = estimateConstructionWork(state, project, geography, informational);
  project.due = workDue(state.currentDate, 1, work.rate);
  if (informational) return { project: undefined, estimate: project, work, error: draft.error };
  const figures = state.territorialEconomy && latestEconomy(state.territorialEconomy).regions;
  const industrial = state.territorialEconomy?.resources?.current.facilities;
  const network = transportNetwork(state.construction?.transport);
  const corridor = project.ministry === 'transporte' && project.asset && project.action === 'construir' && isCorridor(project.asset.kind)
    ? { ...project.asset, kind: project.asset.kind } : undefined;
  const demand = corridor ? corridorDemand(network, corridor, figures, industrial) : undefined;
  const after = corridor ? transportAccessibility([...network, corridor], figures, industrial) : undefined;
  const before = corridor ? transportAccessibility(network, figures, industrial) : undefined;
  const accessDelta = after && before ? Object.fromEntries(Object.entries(after).map(([id, access]) => [
    id, accessScore(access) - accessScore(before[id]),
  ]).filter(([, delta]) => Math.abs(delta as number) >= .0005)) as Record<string, number> : undefined;
  const upkeep = project.ministry === 'transporte' && project.action === 'construir'
    ? project.aggregate ? { annualMaintenance: project.cost * TRANSPORT_INVENTORIES[project.aggregate.id].maintenance, annualOperation: 0 }
      : { annualMaintenance: project.cost * .018, annualOperation: project.cost * .007 }
    : project.ministry === 'interior' ? { annualMaintenance: project.cost * INTERIOR_INFRASTRUCTURES[project.aggregate.id].maintenance,
      annualOperation: project.cost * INTERIOR_INFRASTRUCTURES[project.aggregate.id].operation }
    : project.ministry === 'justicia' ? { annualMaintenance: project.cost * JUSTICE_FACILITIES[project.aggregate.id].maintenance,
      annualOperation: project.cost * JUSTICE_FACILITIES[project.aggregate.id].operation }
    : project.ministry === 'economia' ? { annualMaintenance: project.cost * (project.aggregate
      ? ECONOMY_INVENTORIES[project.aggregate.id].maintenance : ECONOMY_SITES[project.economySite].maintenance), annualOperation: 0 } : undefined;
  return { project, work, demand, accessDelta, inputs: projectInputs(project), upkeep, error: undefined };
}

function recordCommitment(state: GameState, project: ConstructionProject, kind: 'compromiso' | 'liberación') {
  if (project.sponsorCompanyId) return state;
  if (project.ministry === 'exteriores') return post(state, [{ kind, ref: project.id, ministry: project.ministry,
    item: 'Obras en el extranjero', milestone: true, entity: project.foreignWork.country, amount: project.cost - project.spent }]);
  return post(state, projectRegionShares(project).map(({regionId, share}) => ({
    kind, ref: project.id, ministry: project.ministry, region: regionId, item: 'Obras', milestone: true,
    entity: project.beneficiaryCompanyId,
    amount: project.cost * share * (1 - (project.fronts?.find(f => f.regionId === regionId)?.progress ?? project.progress)),
  })));
}

export function proposeConstruction(state: GameState, proposal: ConstructionProposal, geography?: TransportGeography, companyId?: string): GameState {
  if (!canExerciseExecutive(state)) return state;
  if ('aggregate' in proposal && proposal.regionId && !territorialDecisionAvailable(state, proposal.regionId, geography)) return state;
  const { project, error } = prepareConstruction(state, proposal, geography, companyId);
  if ('foreignCountry' in proposal && error) return state;
  const construction = state.construction ?? { sequence: 0, projects: [] };
  let goal = construction.goals;
  if ('aggregate' in proposal && !error) {
    if (!proposal.regionId) goal = { ...goal, [proposal.aggregate]: proposal.target };
    else if (project && project.ministry !== 'industria' && project.ministry !== 'exteriores') {
      const position = aggregateConstructionPosition(state, proposal.aggregate, geography);
      const added = project.aggregate?.allocations[0]?.amount ?? 0;
      goal = { ...goal, [proposal.aggregate]: Math.max(position.target, position.existing + position.committed + added) };
    }
  }
  if (!project) return goal !== construction.goals && 'aggregate' in proposal && goal?.[proposal.aggregate] !== construction.goals?.[proposal.aggregate]
    ? { ...state, construction: { ...construction, goals: goal } } : state;
  project.due = workDue(state.currentDate, 1, estimateConstructionWork(state, project, geography).rate);
  return announceConstruction({
    ...recordCommitment(state, project, 'compromiso'),
    construction: { ...construction, ...(goal && { goals: goal }), sequence: construction.sequence + 1, projects: [...construction.projects, project] },
  }, project, geography);
}

function planPrivateSiteWork(state: GameState): GameState {
  const resources = state.territorialEconomy?.resources;
  if (!resources || !state.enterprises || !state.currentDate.endsWith('-01')) return state;
  const profile = resolveResourceProfile(resources);
  const source = state.construction ?? { sequence: 0, projects: [] };
  for (const company of Object.values(state.enterprises.companies)) {
    if (company.status !== 'activa' || underPublicControl(company) || !company.facilityIds.length || company.balance.profit <= 0 ||
      !privateFramework(state, company.activityId).lawful || source.projects.some(project => project.sponsorCompanyId === company.id
        && (isOpen(project) || addMonths(project.approved, 18) > state.currentDate))) continue;
    const finances = companyFigures(state, company);
    const candidates = company.facilityIds.flatMap(id => {
      const active = resources.facilities[id];
      if (!profile?.facilities[id] || !active || active.status !== 'operativa') return [];
      const action = active.condition < .78 ? 'rehabilitar' : active.level < 4 ? 'modernizar' : undefined;
      return action ? [{ id, action, score: active.condition + active.level / 10 } as const] : [];
    }).sort((a, b) => a.score - b.score);
    const affordable = company.balance.cash - finances.annualSales * .05;
    const found = candidates.map(choice => ({ choice, project: prepareConstruction(state, { action: choice.action, targetId: choice.id }).project }))
      .find(({ project }) => project && affordable >= project.cost * 1.15);
    if (!found?.project) continue;
    const { choice, project } = found;
    const attributed = { ...project, sponsorCompanyId: company.id, beneficiaryCompanyId: company.id };
    const construction = { ...source, sequence: source.sequence + 1, projects: [...source.projects, attributed] };
    return addNews({ ...state, construction }, [nationalNews(state, { id: 'news-inversion-' + project.id,
      headline: company.name + ' inicia una inversión en sus instalaciones', category: 'economia',
      summary: 'La empresa compromete su propia financiación para ejecutar una actuación de mejora con el motor de obras.',
      references: [{ kind: 'company', id: company.id }, { kind: 'project', id: project.id }, { kind: 'facility', id: choice.id }],
      editorial: {
        headline: company.name + ' aprueba una inversión para mejorar sus instalaciones',
        lead: `La empresa financia con fondos propios la actuación en «${project.name}». La mejora sigue pendiente de ejecución.`,
      },
    })]);
  }
  return state;
}

export function setFacilityOperation(state: GameState, id: string, operation: 'inactiva' | 'operativa' | 'cerrada'): GameState {
  if (!canExerciseExecutive(state)) return state;
  const economy = state.territorialEconomy;
  const resources = economy?.resources;
  const site = resources?.facilities[id];
  if (!economy || !resources || !site || site.status === operation || site.status === 'cerrada' || site.status === 'agotada') return state;
  const current = resources.current.facilities[id];
  const construction = state.construction ?? { projects: [], sequence: 0 };
  const definition=resolveResourceProfile(resources)?.facilities[id];
  return assessOperation({ ...state, construction: { ...construction, operations: [...(construction.operations ?? []),
    { id, date: state.currentDate, status: operation }].slice(-200) }, territorialEconomy: { ...economy, resources: {
    ...resources, facilities: { ...resources.facilities, [id]: { ...site, status: operation } },
    current: { ...resources.current, facilities: { ...resources.current.facilities, [id]: { ...current, status: operation } } },
  } } }, {kind:'facility',id},definition?.name??id,operation,definition?.kind==='power'?'energia':'industria');
}

export function setTransportOperation(state: GameState, id: string, status: TransportAsset['status']): GameState {
  if (!canExerciseExecutive(state)) return state;
  const asset = transportNetwork(state.construction?.transport).find(item => item.id === id);
  if (!asset || asset.status === status || asset.status === 'cerrada'
    || !(asset.territory ?? asset.points).every(unit => constructionControl(state, unit))) return state;
  const construction = state.construction ?? { projects: [], sequence: 0 };
  return assessOperation({ ...state, construction: { ...construction, transport: { ...construction.transport, [id]: { ...asset, status } },
    operations: [...(construction.operations ?? []), { id, date: state.currentDate, status }].slice(-200) } }, {kind:'transport',id},asset.name,status,'transporte');
}
export function setConstructionStatus(state: GameState, id: string, status: 'planificado' | 'suspendido' | 'cancelado'): GameState {
  if (!canExerciseExecutive(state)) return state;
  const construction = state.construction;
  const project = construction?.projects.find(item => item.id === id);
  if (!construction || !project || !isOpen(project) || project.status === status || status === 'planificado' && project.status !== 'suspendido') return state;
  const changed = { ...project, status, due: undefined, delays: [], history: [...project.history, { date: state.currentDate, status }] };
  if (status === 'planificado' && project.ministry === 'exteriores' && foreignWorkPermission(state, project.foreignWork.country)) return state;
  const next = status === 'cancelado' ? recordCommitment(state, project, 'liberación') : state;
  return assessOperation({ ...next, construction: { ...construction, projects: construction.projects.map(item => item.id === id ? changed : item) } },
    {kind:'project',id},project.name,status,project.ministry==='transporte'?'transporte':project.ministry==='interior'?'seguridad':project.ministry==='justicia'?'justicia':
      project.ministry==='exteriores'?'exteriores':project.ministry==='economia'?'empresas':'industria');
}

export function advanceConstructionMonth(state: GameState, plan = planConstructionMonth(state)): GameState {
  const { construction, territorialEconomy: economy, currentDate: date } = state;
  const resources = economy?.resources;
  const month = date.slice(0, 7);
  if (!construction || !economy || !resources || construction.lastMonth === month || !date.endsWith('-01')) return state;
  const nation = state.nations[state.playerNationId];
  const allocations = new Map(plan.allocations.map(item => [item.id, item]));
  const facilities = { ...resources.facilities };
  const additions = { ...resources.campaignFacilities };
  const capacities = { ...resources.campaignCapacities };
  const removed = { ...resources.removedFacilities };
  const transport = { ...construction.transport };
  const companies = { ...state.enterprises?.companies };
  let funds = nation.treasury;
  let delivered = state;
  const payments: Posting[] = [];
  const projects = construction.projects.map((project): ConstructionProject => {
    if (!isOpen(project) || project.status === 'suspendido' || project.approved >= date) return project;
    const allocation = allocations.get(project.id);
    if (!allocation) return project;
    if (allocation.territorialBlock) {
      return { ...project, status: 'suspendido', due: undefined, delays: ['Control territorial'],
        history: [...project.history, { date, status: 'suspendido' }] };
    }
    const supply = resources.current.constructionSupply ?? {};
    const {progress,fronts,delays,remaining}=settleFronts(project,allocation,supply);
    const work=Math.max(0,progress-project.progress);
    const finished=fronts.every(f=>f.progress===1);
    const status = finished ? 'finalizado' : delays.length ? 'ralentizado' : 'en construcción';
    const sponsor = project.sponsorCompanyId ? companies[project.sponsorCompanyId] : undefined;
    const spent = Math.min(sponsor?.balance.cash ?? (project.sponsorCompanyId ? 0 : funds), work * project.cost);
    if (sponsor) companies[sponsor.id] = { ...sponsor, balance: { ...sponsor.balance, cash: sponsor.balance.cash - spent } };
    else if (!project.sponsorCompanyId && spent > 0) {
      funds -= spent;
      for (const front of fronts) {
        const prior = project.fronts?.find(f => f.regionId === front.regionId)?.progress ?? project.progress;
        payments.push({ kind: 'gasto', ref: project.id, region: project.ministry === 'exteriores' ? undefined : front.regionId, ministry: project.ministry,
          entity: project.ministry === 'exteriores' ? project.foreignWork.country : project.beneficiaryCompanyId,
          item: project.ministry === 'exteriores' ? 'Obras en el extranjero' : 'Obras', milestone: true,
          amount: spent * front.share * (front.progress - prior) / work });
      }
    }
    if (finished && project.ministry === 'exteriores') {
      const { country, facility, units, newSites } = project.foreignWork;
      delivered = deliverForeignWork(delivered, country, facility, units, newSites);
    }
    if (finished && project.ministry === 'industria') {
      const { site, action } = project;
      const operating = facilities[site.id];
      if (action === 'construir') additions[site.id] = { ...site, openingYear: Number(date.slice(0, 4)) };
      if (action === 'ampliar') capacities[site.id] = site.capacity * 1.3;
      if (action === 'modernizar') facilities[site.id] = { ...operating, level: Math.min(5, operating.level + 1) as typeof operating.level };
      if (action === 'rehabilitar') facilities[site.id] = { ...operating, condition: 1 };
      if (action === 'desmantelar') removed[site.id] = true;
    }
    if (finished && project.ministry === 'transporte' && project.asset) {
      const { asset, action } = project;
      const active = transport[asset.id] ?? asset;
      transport[asset.id] = action === 'desmantelar' ? null : {
        ...active, capacity: action === 'ampliar' && !TRANSPORT_CATALOG[asset.kind].line ? active.capacity * 1.3 : active.capacity,
        level: action === 'modernizar' || action === 'ampliar' && TRANSPORT_CATALOG[asset.kind].line
          ? Math.min(5, active.level + 1) : active.level, condition: action === 'rehabilitar' ? 1 : active.condition,
      };
    }
    return { ...project, fronts, progress: finished ? 1 : progress, spent: project.spent + spent, status, delays,
      started: project.started ?? (work > 0 ? date : undefined),
      due: finished ? date : workDue(date, remaining, 1),
      settlement: { date, reserved: projectInputs(project, allocation.work), used: projectInputs(project, work), crews: allocation.staffing, rate: work },
      history: project.status === status ? project.history : [...project.history, { date, status }] };
  });
  const next = { ...resources, facilities, campaignFacilities: additions, campaignCapacities: capacities, removedFacilities: removed };
  const profile = resolveResourceProfile(next);
  let annual = construction.annual ?? [];
  if (date.endsWith('-01-01')) {
    const network = transportNetwork(transport);
    const capacity = (kind: TransportKind) => network.reduce((sum, asset) => sum + (asset.kind === kind && asset.status !== 'cerrada' ? asset.capacity : 0), 0);
    const sites = Object.values(profile?.facilities ?? {});
    const levels = [...network.map(asset => asset.level), ...sites.map(site => next.facilities[site.id]?.level ?? site.initial.level)];
    const access = transportAccessibility(network, latestEconomy(economy).regions, next.current.facilities);
    annual = retainAnnual([...annual, {
      date, roadKm: capacity('autovia'), railKm: capacity('alta-velocidad'), portCapacity: capacity('puerto') + capacity('puerto-petrolero'), airportCapacity: capacity('aeropuerto'),
      powerMW: sites.reduce((sum, site) => sum + (site.kind === 'power' && next.facilities[site.id]?.status !== 'cerrada' ? site.capacity : 0), 0),
      paid: projects.reduce((sum, project) => sum + project.spent, 0),
      averageModernization: levels.reduce((sum, level) => sum + level, 0) / Math.max(1, levels.length),
      access: Object.fromEntries(Object.keys(economy.regions).map(id => [id, accessScore(access[id])])),
    }], date, yearAtClose);
  }
  return post({ ...delivered, construction: { ...construction, transport, lastMonth: month, projects, annual },
    enterprises: state.enterprises ? { ...state.enterprises, companies } : undefined,
    territorialEconomy: { ...economy, resources: profile ? reconcileResourceFacilities(next, profile) : next } }, payments);
}

export function advanceEconomyAndConstruction(state: GameState, geography?: TransportGeography) {
  if ((!state.construction && !state.enterprises) || !state.currentDate.endsWith('-01') ||
    !state.territorialEconomy || state.territorialEconomy.lastProcessedDate >= state.currentDate) return advanceTerritorialDay(state);
  const prepared = reserveRecurringPrograms(planPrivateSiteWork(evolveWorld(startExchange(prepareInteriorIncident(startInterior(state), geography)))));
  const exchange = planExchange(prepared);
  const plan = planConstructionMonth(prepared, undefined, geography);
  const businesses = planBusinessMonth(prepared, plan.pools);
  constructionDemand(prepared,exchange.context,plan.requests);
  const produced = advanceTerritorialDay(prepared, [...exchange.extra, ...plan.orders, ...businesses.orders], exchange.context);
  const economy = settleExchange(produced, exchange);
  return closePersonalEstatePeriod(closeFinance(
    marketReactions(recordExchange(closeBusinessMonth(advanceConstructionMonth(economy, plan), prepared, businesses), prepared)), geography));
}
