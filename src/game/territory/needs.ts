import { latestEconomy } from '../economy/accounts';
import { economicInventory, economicSites } from '../economy/economicFacilities';
import { interiorInventory } from '../interior/inventory';
import { interiorProfile } from '../interior/profile';
import { justiceInventory } from '../justice/inventory';
import { justiceProfile } from '../justice/profile';
import { clamp, sum } from '../policies';
import { ordinaryInventory } from '../transport/inventory';
import type { TransportGeography } from '../transportGeography';
import { transportNetwork } from '../transportInfrastructure';
import type { GameState } from '../types';
import { controlsServiceRegion, priorities, priorityFor, territorialServices, type TerritorialService } from './orders';

export interface NeedRow {
  regionId: string;
  basis: number;
  pressure: number;
  facts: { label: string; value: number; unit: string }[];
}

/** Ordinary programme attribution. Priorities instead apply to new staffing and new construction. */
export const needWeight = (row: NeedRow) => row.basis * row.pressure;
export const deploymentWeight = (state: GameState, service: TerritorialService, row: NeedRow) =>
  needWeight(row) * priorities[priorityFor(state, { service, regionId: row.regionId })];

function pendingUnits(state: GameState, id: string) {
  const result: Record<string, number> = {};
  for (const project of state.construction?.projects ?? []) {
    if (project.ministry === 'industria' || project.aggregate?.id !== id
      || project.status === 'cancelado' || project.status === 'finalizado') continue;
    for (const row of project.aggregate.allocations) result[row.regionId] = (result[row.regionId] ?? 0) + row.amount;
  }
  return result;
}

/** Strategic corridors share operating requirements by physical kilometres in each region. */
export function regionalNetworkKm(state: GameState) {
  const ordinary = ordinaryInventory(state);
  const result = Object.fromEntries(Object.entries(ordinary).map(([id, row]) => [id, {
    road: row['red-secundaria'] ?? 0, rail: (row['tren-convencional'] ?? 0) + (row.metro ?? 0) + (row.tranvia ?? 0),
  }]));
  for (const asset of transportNetwork(state.construction?.transport)) {
    if (asset.status !== 'operativa' || asset.kind !== 'autovia' && asset.kind !== 'alta-velocidad') continue;
    const mode = asset.kind === 'autovia' ? 'road' : 'rail';
    if (asset.territory?.length) {
      for (const part of asset.territory) if (result[part.regionId]) result[part.regionId][mode] += part.km;
    } else {
      const regions = [...new Set(asset.points.map(point => point.regionId))];
      for (const id of regions) if (result[id]) result[id][mode] += asset.capacity / regions.length;
    }
  }
  return result;
}

export function territorialNeeds(state: GameState, service: TerritorialService, geography?: TransportGeography): NeedRow[] {
  const economy = state.territorialEconomy;
  if (!economy || economy.nationId !== state.playerNationId) return [];
  const current = latestEconomy(economy);
  const rows = Object.entries(current.regions).filter(([id]) => controlsServiceRegion(state, id, geography));
  if (territorialServices[service].ministry === 'economia') {
    if (!state.enterprises) return [];
    const definition = territorialServices[service];
    const stock = economicInventory(state);
    const projects = economicInventory(state, false);
    const sites = economicSites(state);
    return rows.map(([regionId, figures]) => {
      const works = definition.works as readonly import('../economy/portfolioCatalog').EconomyInventoryId[];
      const operating = service === 'economia/mantenimiento'
        ? Object.values(stock[regionId] ?? {}).reduce((a, b) => a + b, 0) + sites.filter(site => site.regionId === regionId).length
        : works.reduce((sum, id) => sum + (stock[regionId]?.[id] ?? 0), 0);
      const planned = works.reduce((sum, id) => sum + (projects[regionId]?.[id] ?? 0), 0);
      const employed = sum(figures.employed);
      const unemployment = Math.max(0, sum(figures.active) - employed) / Math.max(1, sum(figures.active));
      return { regionId, basis: Math.max(1, employed + figures.population * .08) * (service === 'economia/mantenimiento' ? 1 + .4 * operating : 1),
        pressure: clamp(.85 + unemployment * 1.7 + (service === 'economia/mantenimiento' ? .06 * operating : .12 / (1 + operating + planned)), .7, 1.7),
        facts: [{ label: 'Personas ocupadas', value: employed, unit: 'personas' },
          { label: 'Tasa de paro', value: unemployment * 100, unit: '%' },
          { label: 'Dotaciones en servicio', value: operating, unit: 'unidades' },
          ...(!works.length ? [] : [{ label: 'Ampliaciones en cartera', value: planned, unit: 'unidades' }])],
      };
    });
  }
  if (service === 'transporte/conservacion-viaria' || service === 'transporte/conservacion-ferroviaria') {
    if (state.playerNationId !== '724') return [];
    const mode = service === 'transporte/conservacion-viaria' ? 'road' : 'rail';
    const networks = regionalNetworkKm(state);
    return rows.flatMap(([regionId, f]) => {
      const km = networks[regionId]?.[mode] ?? 0;
      if (!km) return [];
      const condition = state.transport?.regionalCondition?.[regionId]?.[mode] ?? state.transport?.condition[mode] ?? 1;
      const intensity = f.realGdp / Math.max(1, f.population) * current.national.population / Math.max(1e-8, current.national.realGdp);
      const pressure = clamp(.75 + .25 * intensity + Math.max(0, 1 - condition), .8, 1.65);
      return [{ regionId, basis: km, pressure, facts: [
        { label: 'Red en servicio', value: km, unit: 'km' }, { label: 'Estado de conservación', value: condition * 100, unit: '%' },
        { label: 'PIB real por habitante respecto al país', value: intensity * 100, unit: '%' },
      ] }];
    });
  }
  if (service === 'justicia/tribunales' || service === 'justicia/prisiones') {
    const profile = justiceProfile(state.playerNationId);
    if (!profile || !state.justice) return [];
    const courts = service === 'justicia/tribunales';
    const inventory = justiceInventory(state);
    const planned = pendingUnits(state, courts ? 'juzgados' : 'prisiones');
    return rows.flatMap(([regionId]) => {
      const region = state.justice!.regions[regionId];
      const local = inventory[regionId];
      if (!region || !local || !courts && !local.places) return [];
      const committed = planned[regionId] ?? 0;
      if (courts) {
        const flow = region.civil + region.penal;
        const capacity = region.capacity + committed * profile.monthlyCases / profile.buildings.juzgados;
        const backlog = region.pending / Math.max(1, capacity);
        return [{ regionId, basis: Math.max(1, flow), pressure: clamp(.55 + .26 * flow / Math.max(1, capacity) + .032 * backlog, .65, 1.8), facts: [
          { label: 'Asuntos ingresados', value: flow, unit: 'por mes' }, { label: 'Asuntos pendientes', value: region.pending, unit: 'asuntos' },
          { label: 'Capacidad observada', value: region.capacity, unit: 'asuntos/mes' }, { label: 'Juzgados en cartera', value: committed, unit: 'unidades' },
        ] }];
      }
      return [{ regionId, basis: Math.max(1, region.prisoners + local.places * .25),
        pressure: clamp(.55 + .55 * region.prisoners / Math.max(1, local.places + committed * profile.placesPerPrison), .65, 1.8), facts: [
          { label: 'Población alojada', value: region.prisoners, unit: 'personas' }, { label: 'Aforo físico', value: local.places, unit: 'plazas' },
          { label: 'Ampliaciones en cartera', value: committed * profile.placesPerPrison, unit: 'plazas' },
        ] }];
    });
  }
  // Do not silently interpret a future service as emergency response.
  if (service !== 'interior/publica' && service !== 'interior/bomberos' && service !== 'interior/112') return [];
  const profile = interiorProfile(state.playerNationId);
  if (!profile || !state.interior) return [];
  if (service === 'interior/publica') {
    const reference = sum(Object.entries(profile.recorded).map(([id, rate]) => rate / profile.registration[id as keyof typeof profile.registration]));
    const booked = pendingUnits(state, 'comisarias');
    const inventory = interiorInventory(state);
    return rows.map(([regionId, f]) => {
      const local = state.interior!.regions[regionId];
      const incidence = local?.population ? sum(Object.values(local.crimes).map(row => row.estimated)) * 1_200_000 / local.population
        : reference * (profile.regionalRate[regionId] ?? 1);
      const coverage = local?.coverage ?? 76;
      const committed = booked[regionId] ?? 0;
      const future = committed / Math.max(1, inventory[regionId]?.comisarias ?? 0);
      return { regionId, basis: f.population, pressure: clamp((.55 + .45 * incidence / reference + Math.max(0, 76 - coverage) / 140) / (1 + future * .2), .58, 1.8), facts: [
        { label: 'Población', value: f.population, unit: 'hab.' }, { label: 'Incidencia estimada', value: incidence, unit: 'por 100.000 hab./año' },
        { label: 'Cobertura policial', value: coverage, unit: '/100' }, { label: 'Comisarías en cartera', value: committed, unit: 'unidades' },
      ] };
    });
  }
  const facilities = service === 'interior/bomberos' ? 'parques' : 'centrales';
  const inventory = interiorInventory(state);
  const planned = pendingUnits(state, facilities);
  const incident = state.interior.incident;
  return rows.map(([regionId, f]) => {
    const coverage = state.interior!.regions[regionId]?.emergency ?? 73;
    const severity = incident?.regionId === regionId && incident.endsOn >= state.currentDate ? incident.severity : 0;
    const sites = inventory[regionId]?.[facilities] ?? 0;
    const committed = planned[regionId] ?? 0;
    const pressure = clamp((1 + (73 - coverage) / 100 + .18 * severity) / (1 + .25 * committed / (1 + sites)), .55, 1.8);
    return { regionId, basis: Math.sqrt(f.population) * (1 + Math.log1p(sites) * .2), pressure, facts: [
      { label: 'Población', value: f.population, unit: 'hab.' }, { label: 'Respuesta a emergencias', value: coverage, unit: '/100' },
      { label: 'Gravedad del incidente vigente', value: severity, unit: 'índice' },
      { label: 'Instalaciones abiertas', value: sites, unit: 'unidades' }, { label: 'Ampliaciones en cartera', value: committed, unit: 'unidades' },
    ] };
  });
}
