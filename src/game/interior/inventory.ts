import { latestEconomy } from '../economy/accounts';
import { allocatePeople } from '../economy/labor';
import { clamp } from '../policies';
import { getRegionControllerId } from '../regions';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { interiorInventoryIds, interiorProfile, INTERIOR_INFRASTRUCTURES, type InteriorInventoryId } from './profile';

type Stock = Record<string, Partial<Record<InteriorInventoryId, number>>>;
type InventoryState = Pick<GameState, 'construction' | 'territorialEconomy' | 'playerNationId'>;
type ControlState = Pick<GameState, 'territorialEconomy' | 'playerNationId' | 'regionControllers' | 'nations'>;

export function interiorControl(state: ControlState, regionId: string, geography?: TransportGeography): boolean {
  if (!state.territorialEconomy?.regions[regionId]) return false;
  const region = geography?.regions[regionId] ?? { id: regionId, nationId: state.territorialEconomy.nationId };
  const controller = (meta: typeof region) => getRegionControllerId(meta, state.regionControllers, state.nations);
  if (geography && Object.keys(state.regionControllers).length) {
    const units = Object.values(geography.regions).filter(unit => unit.parentRegionId === regionId);
    if (units.length) return units.every(unit => controller(unit) === state.playerNationId);
  }
  return controller(region) === state.playerNationId;
}

export function openingInteriorInventory(state: InventoryState): Stock {
  const initial = state.territorialEconomy?.history.initial;
  const profile = interiorProfile(state.playerNationId);
  if (!initial || !profile) return {};
  const rows = Object.entries(initial.regions);
  const stock: Stock = Object.fromEntries(rows.map(([id]) => [id, {}]));
  for (const id of interiorInventoryIds) {
    const weights = rows.map(([regionId, f]) => interiorFacilityWeight(id, f.population, profile.regionalRate[regionId] ?? 1));
    const amounts = allocatePeople(profile.infrastructure[id], weights);
    rows.forEach(([regionId], index) => { stock[regionId][id] = amounts[index]; });
  }
  return stock;
}

function interiorFacilityWeight(id: InteriorInventoryId, population: number, crime: number) {
  if (id === 'centrales') return 1 + population / 9e6; // minimum territorial coordination
  if (id === 'parques') return .25 + Math.pow(population / 3e5, .76);
  return .16 + Math.pow(population / 3e5, .88) * crime;
}

export function interiorInventory(state: InventoryState): Stock {
  const stock = openingInteriorInventory(state);
  for (const p of state.construction?.projects ?? []) {
    if (p.ministry !== 'interior' || p.status !== 'finalizado') continue;
    for (const { regionId, amount } of p.aggregate.allocations) {
      const row = stock[regionId] ??= {};
      row[p.aggregate.id] = (row[p.aggregate.id] ?? 0) + amount;
    }
  }
  return stock;
}

export function interiorInventoryPosition(state: GameState, id: InteriorInventoryId, stock = interiorInventory(state), geography?: TransportGeography) {
  const existing = Object.entries(stock).reduce((total, [regionId, row]) =>
    total + (interiorControl(state, regionId, geography) ? row[id] ?? 0 : 0), 0);
  const projects = (state.construction?.projects ?? []).filter(p => p.ministry === 'interior'
    && p.aggregate.id === id && p.status !== 'finalizado' && p.status !== 'cancelado');
  const committed = projects.reduce((total, p) => p.ministry !== 'interior' ? total : total
    + p.aggregate.allocations.reduce((sum, part) => sum + part.amount, 0), 0);
  return { existing, committed, projects, target: Math.max(existing, state.construction?.goals?.[id] ?? existing + committed) };
}

export function distributeInteriorExpansion(state: GameState, id: InteriorInventoryId, amount: number, stock: Stock, geography?: TransportGeography) {
  const economy = state.territorialEconomy;
  const profile = interiorProfile(state.playerNationId);
  if (!economy || !profile) return [];
  const opening = openingInteriorInventory(state);
  const entries = Object.entries(latestEconomy(economy).regions).filter(([regionId, f]) =>
    interiorControl(state, regionId, geography) && f.sectors.construccion.employed > 0);
  const committed: Record<string, number> = {};
  for (const project of state.construction?.projects ?? []) if (project.ministry === 'interior'
    && project.aggregate.id === id && project.status !== 'cancelado' && project.status !== 'finalizado') {
    for (const row of project.aggregate.allocations) committed[row.regionId] = (committed[row.regionId] ?? 0) + row.amount;
  }
  const weights = entries.map(([regionId, f]) => {
    const reference = opening[regionId]?.[id] ?? 0;
    const shortage = (reference + 1) / ((stock[regionId]?.[id] ?? 0) + (committed[regionId] ?? 0) + 1);
    const weak = state.interior?.regions[regionId];
    const observed = id === 'comisarias' ? weak?.coverage : weak?.emergency;
    return interiorFacilityWeight(id, f.population, profile.regionalRate[regionId] ?? 1)
      * clamp(shortage, .1, 2) * (observed === undefined ? 1 : 1.65 - observed / 100);
  });
  return allocatePeople(amount, weights).map((value, index) => ({ regionId: entries[index][0], amount: value })).filter(row => row.amount > 0);
}

export function interiorUpkeep(state: GameState, closesOn?: string) {
  let upkeep = 0, operation = 0;
  for (const p of state.construction?.projects ?? []) {
    if (p.ministry !== 'interior' || p.status !== 'finalizado' || p.due === closesOn) continue;
    const def = INTERIOR_INFRASTRUCTURES[p.aggregate.id];
    upkeep += p.cost * def.maintenance / 12;
    operation += p.cost * def.operation / 12;
  }
  return { upkeep, operation };
}
