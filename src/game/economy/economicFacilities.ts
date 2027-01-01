import type { ConstructionProject } from '../construction';
import { controlsServiceRegion, worksPriority } from '../territory/orders';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { latestEconomy } from './accounts';
import { allocatePeople } from './labor';
import { ECONOMY_INVENTORIES, ECONOMY_SITES, type EconomyInventoryId } from './portfolioCatalog';
import type { EconomicSector } from './types';

export type EconomicWorks = Extract<ConstructionProject, { ministry: 'economia' }>;
export type EconomicSite = EconomicWorks & { economySite: EconomicSector };

export function economicSites(state: Pick<GameState, 'construction'>) {
  return (state.construction?.projects ?? []).filter((row): row is EconomicSite =>
    row.ministry === 'economia' && !!row.economySite && !!row.location && row.status === 'finalizado');
}

export function economicInventory(state: Pick<GameState, 'construction'>, completed = true) {
  const stock: Record<string, Partial<Record<EconomyInventoryId, number>>> = {};
  for (const project of state.construction?.projects ?? []) {
    if (project.ministry !== 'economia' || !project.aggregate || project.status === 'cancelado'
      || completed !== (project.status === 'finalizado')) continue;
    for (const { regionId, amount } of project.aggregate.allocations) {
      const row = stock[regionId] ??= {};
      const id = project.aggregate.id;
      row[id] = (row[id] ?? 0) + amount;
    }
  }
  return stock;
}

export function economicInventoryPosition(state: GameState, id: EconomyInventoryId, geography?: TransportGeography) {
  const sum = (inventory: ReturnType<typeof economicInventory>) => Object.entries(inventory)
    .reduce((total, [region, entries]) => total + (controlsServiceRegion(state, region, geography) ? entries[id] ?? 0 : 0), 0);
  const existing = sum(economicInventory(state));
  const committed = sum(economicInventory(state, false));
  return { existing, committed, target: Math.max(existing, state.construction?.goals?.[id] ?? existing + committed) };
}

export function distributeEconomicExpansion(state: GameState, id: EconomyInventoryId, amount: number, regionIds: readonly string[]) {
  if (!state.territorialEconomy) return [];
  const { regions } = latestEconomy(state.territorialEconomy);
  const stock = economicInventory(state);
  const pending = economicInventory(state, false);
  const weights = regionIds.map(regionId => {
    const region = regions[regionId];
    const footprint = id === 'parques-tecnologicos' ? region.sectors.tecnologia.employed : region.population * .08;
    const need = Math.sqrt(30_000 + footprint) / (1 + (stock[regionId]?.[id] ?? 0) + (pending[regionId]?.[id] ?? 0)) ** .68;
    return need * worksPriority(state, id, regionId);
  });
  return allocatePeople(amount, weights).flatMap((quantity, index) => quantity ? [{ regionId: regionIds[index], amount: quantity }] : []);
}

export function economicUpkeep(state: GameState, closesOn?: string) {
  return (state.construction?.projects ?? []).reduce((total, project) => {
    if (project.ministry !== 'economia' || project.status !== 'finalizado' || project.due === closesOn) return total;
    const rate = project.aggregate ? ECONOMY_INVENTORIES[project.aggregate.id].maintenance : ECONOMY_SITES[project.economySite].maintenance;
    return total + project.cost * rate / 12;
  }, 0);
}
