import { latestEconomy } from '../economy/accounts';
import { allocatePeople } from '../economy/labor';
import { interiorControl } from '../interior/inventory';
import { clamp } from '../policies';
import { worksPriority } from '../territory/orders';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { JUSTICE_FACILITIES, justiceProfile, type JusticeFacilityId } from './profile';

type InventoryState = Pick<GameState, 'construction' | 'territorialEconomy' | 'playerNationId'>;

export function justiceInventory(state: InventoryState) {
  const profile = justiceProfile(state.playerNationId);
  const initial = state.territorialEconomy?.history.initial;
  if (!profile || !initial) return {};
  const regions = Object.entries(initial.regions);
  const population = regions.map(([, row]) => row.population);
  const custodial = regions.map(([id, row]) => profile.prisonWeights[id] ?? row.population / 840);
  const courts = allocatePeople(profile.buildings.juzgados, population);
  const prisons = allocatePeople(profile.buildings.prisiones, custodial);
  const places = allocatePeople(profile.places, custodial);
  const prisoners = allocatePeople(profile.prisoners, custodial);
  const stock = Object.fromEntries(regions.map(([id], index) => [id, {
    juzgados: courts[index], prisiones: prisons[index], places: places[index], prisoners: prisoners[index],
  }]));
  for (const project of state.construction?.projects ?? []) {
    if (project.ministry !== 'justicia' || project.status !== 'finalizado') continue;
    for (const { regionId, amount } of project.aggregate.allocations) {
      const local = stock[regionId];
      if (!local) continue;
      local[project.aggregate.id] += amount;
      if (project.aggregate.id === 'prisiones') local.places += amount * profile.placesPerPrison;
    }
  }
  return stock;
}

export function justiceInventoryPosition(state: GameState, id: JusticeFacilityId, stock = justiceInventory(state), geography?: TransportGeography) {
  const existing = Object.entries(stock).reduce((total, [regionId, row]) => total + (interiorControl(state, regionId, geography) ? row[id] : 0), 0);
  const committed = (state.construction?.projects ?? []).reduce((total, p) => p.ministry === 'justicia' && p.aggregate.id === id
    && p.status !== 'finalizado' && p.status !== 'cancelado' ? total + p.aggregate.allocations.reduce((sum, part) => sum + part.amount, 0) : total, 0);
  return { existing, committed, target: Math.max(existing, state.construction?.goals?.[id] ?? existing + committed) };
}

export function distributeJusticeExpansion(state: GameState, id: JusticeFacilityId, amount: number,
  stock: ReturnType<typeof justiceInventory>, geography?: TransportGeography) {
  const profile = justiceProfile(state.playerNationId);
  if (!state.territorialEconomy || !profile) return [];
  const entries = Object.entries(latestEconomy(state.territorialEconomy).regions).filter(([regionId, row]) =>
    stock[regionId] && row.sectors.construccion.employed > 0 && interiorControl(state, regionId, geography));
  const reserved: Record<string, number> = {};
  for (const p of state.construction?.projects ?? []) if (p.ministry === 'justicia' && p.aggregate.id === id
    && p.status !== 'finalizado' && p.status !== 'cancelado') {
    for (const part of p.aggregate.allocations) reserved[part.regionId] = (reserved[part.regionId] ?? 0) + part.amount;
  }
  const weights = entries.map(([regionId, row]) => {
    const local = state.justice?.regions[regionId];
    const reservedHere = reserved[regionId] ?? 0;
    const occupants = local?.prisoners ?? stock[regionId].prisoners;
    const volume = local ? local.civil + local.penal : row.population / 80;
    const capacity = (local?.capacity ?? volume) + reservedHere * profile.monthlyCases / profile.buildings.juzgados;
    const courtPressure = (.65 * volume + .055 * (local?.pending ?? volume * 6)) / Math.max(1, capacity);
    const prisonPressure = occupants / Math.max(1, stock[regionId].places + reservedHere * profile.placesPerPrison);
    const need = id === 'prisiones' ? prisonPressure : courtPressure;
    return Math.sqrt(1 + (id === 'prisiones' ? occupants : volume)) * clamp(need, .02, 3) * worksPriority(state, id, regionId);
  });
  return allocatePeople(amount, weights).map((count, index) => ({ regionId: entries[index][0], amount: count })).filter(part => part.amount > 0);
}

export function justiceUpkeep(state: InventoryState, closesOn?: string) {
  let upkeep = 0, operation = 0;
  for (const project of state.construction?.projects ?? []) {
    if (project.ministry !== 'justicia' || project.status !== 'finalizado' || project.due === closesOn) continue;
    const facility = JUSTICE_FACILITIES[project.aggregate.id];
    upkeep += project.cost * facility.maintenance / 12;
    operation += project.cost * facility.operation / 12;
  }
  return { upkeep, operation };
}
