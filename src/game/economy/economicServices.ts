import { MAX_LEVEL, MIN_LEVEL, OPENING_LEVEL, levelFactor } from '../budgetLevels';
import { clamp } from '../policies';
import { advanceLocalDelivery, type LocalDelivery } from '../territory/budget';
import { controlsServiceRegion, type TerritorialService } from '../territory/orders';
import type { GameState } from '../types';
import { economicInventory, economicSites, economicUpkeep } from './economicFacilities';
import { ECONOMY_AREAS, economyAreas, type EconomyArea, type EconomyInventoryId } from './portfolioCatalog';
import type { EconomicSector } from './types';

export type EconomyLevels = Partial<Record<EconomyArea, number>>;
export interface EconomicServices {
  levels: EconomyLevels;
  delivered?: EconomyLevels;
  regional?: LocalDelivery;
}

export function economyLevel(state: GameState, area: EconomyArea) {
  const inherited = state.finance?.funding.economia ?? 100;
  return state.enterprises?.economicServices?.levels[area] ?? clamp(Math.round(OPENING_LEVEL + (inherited - 100) / 2), MIN_LEVEL, MAX_LEVEL);
}

export function economicBudgetPlan(state: GameState, reference: number, ceiling: number, prices: number, draft?: EconomyLevels, closesOn?: string) {
  const upkeep = economicUpkeep(state, closesOn) * prices;
  const execution = clamp(ceiling / Math.max(.001, reference), .15, 1.33);
  return economyAreas.map(id => {
    const area = ECONOMY_AREAS[id];
    const level = draft?.[id] ?? economyLevel(state, id);
    const base = reference * area.weight + (id === 'mantenimiento' ? upkeep : 0);
    const planned = base * levelFactor(level);
    const capacity = base * execution * 1.3;
    return { id, name: area.name, item: area.name, level, base, planned, capacity, executable: Math.min(planned, capacity) };
  });
}

export function closeEconomicServices(state: GameState, lines: ReturnType<typeof economicBudgetPlan>, paid: Record<string, number>, deviations: LocalDelivery) {
  const books = state.enterprises;
  if (!books) return state;
  const previous = books.economicServices;
  const local = Object.fromEntries(Object.entries(deviations).filter(([id]) => id.startsWith('economia/')));
  const delivered = Object.fromEntries(lines.map(line => {
    const reference = previous?.delivered?.[line.id] ?? 1;
    const current = clamp((paid[`economia/${line.item}`] ?? 0) / Math.max(.0000001, line.base), 0, 1.5);
    return [line.id, reference + .19 * (current - reference)];
  }));
  const economicServices = { levels: previous?.levels ?? {}, delivered, regional: advanceLocalDelivery(previous?.regional, local) };
  return { ...state, enterprises: { ...books, economicServices } };
}

/** Ordinary operation and its local adjustment derive from the same paid service line. */
export function economicServiceLevel(state: GameState, area: EconomyArea, regionId?: string) {
  const current = state.enterprises?.economicServices;
  const regional = regionId ? current?.regional?.[`economia/${area}` as TerritorialService]?.[regionId] ?? 0 : 0;
  return clamp((current?.delivered?.[area] ?? 1) + regional, 0, 1.5);
}

export function economicConditions(state: GameState) {
  const stock = economicInventory(state);
  const sites = economicSites(state).filter(site => controlsServiceRegion(state, site.regionId));
  const local = new Map<string, number>();
  const national = new Map<EconomicSector, number>();
  for (const site of sites) {
    const operation = clamp(economicServiceLevel(state, 'mantenimiento', site.regionId), 0, 1);
    const territory = `${site.economySite}/${site.regionId}`;
    local.set(territory, (local.get(territory) ?? 0) + operation);
    national.set(site.economySite, (national.get(site.economySite) ?? 0) + operation);
  }
  const diminishing = (units: number) => units / (1 + units * .65);
  return {
    service: (area: EconomyArea, region?: string) => economicServiceLevel(state, area, region),
    facility: (id: EconomyInventoryId, region: string) => diminishing((stock[region]?.[id] ?? 0)
      * clamp(economicServiceLevel(state, 'mantenimiento', region), 0, 1)),
    strategic: (sector: EconomicSector, region: string) => {
      const nearby = local.get(`${sector}/${region}`) ?? 0;
      return { local: diminishing(nearby), elsewhere: diminishing(Math.max(0, (national.get(sector) ?? 0) - nearby)) };
    },
  };
}
