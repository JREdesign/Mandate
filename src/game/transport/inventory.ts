import { latestEconomy } from '../economy/accounts';
import type { EconomySnapshot } from '../economy/types';
import { clamp } from '../policies';
import { SPAIN_REGION_PROFILES } from '../regionProfiles';
import { worksPriority } from '../territory/orders';
import { transportNetwork, SPAIN_TRANSPORT, type TransportKind } from '../transportInfrastructure';
import { accessScore, transportAccessibility } from '../transportNetwork';
import type { GameState } from '../types';
import { transportInventories, type TransportAllocation, type TransportInventory, type TransportInventoryId } from './catalog';
import { SPAIN_ORDINARY_NETWORK, SPAIN_STRATEGIC_REFERENCE, urbanNetworks } from './profiles';

type RegionalInventory = Record<string, TransportInventory>;
export type TransportInventoryState = Pick<GameState, 'construction' | 'territorialEconomy' | 'playerNationId'>;
const openings = new WeakMap<EconomySnapshot, RegionalInventory>();
const urbanRail = new Set(['ES-ANDALUCIA', 'ES-ARAGON', 'ES-ISLAS_BALEARES', 'ES-ISLAS_CANARIAS', 'ES-CATALUNA',
  'ES-COMUNIDAD_VALENCIA', 'ES-COMUNIDAD_DE_MADRI', 'ES-REGION_DE_MURCIA', 'ES-PAIS_VASCO', 'ES-NAVARRA']);

export function regionDensity(id: string, population: number) {
  return population / (SPAIN_REGION_PROFILES[id]?.areaKm2 ?? 10_000);
}

function geographicWeight(id: TransportInventoryId, region: string, people: number, output: number) {
  const density = regionDensity(region, people);
  if (id === 'red-secundaria') return people / 1e6 * .35 + (SPAIN_REGION_PROFILES[region]?.areaKm2 ?? 0) / 10_000;
  if (id === 'tren-convencional' && ['ES-CE', 'ES-ML', 'ES-ISLAS_CANARIAS'].includes(region)) return 0;
  if ((id === 'metro' || id === 'tranvia') && !urbanRail.has(region)) return 0;
  if (urbanNetworks.includes(id)) return people / 1e6 * clamp(Math.sqrt(density / 90), .3, 3.2);
  return people / 1e6 * .6 + output / 60;
}

export const supportsOrdinaryNetwork = (id: TransportInventoryId, regionId: string, population: number, output: number) =>
  geographicWeight(id, regionId, population, output) > 0;

/** Reconcile whole units exactly, using the largest fractional remainders for the final units. */
function allocate(total: number, items: { regionId: string; weight: number }[]): TransportAllocation[] {
  const weights = items.reduce((sum, item) => sum + item.weight, 0);
  if (total <= 0 || !weights) return [];
  const ranked = items.filter(item => item.weight > 0).map(({ regionId, weight }) => {
    const raw = total * weight / weights;
    return { regionId, amount: Math.floor(raw), fraction: raw % 1 };
  }).sort((a, b) => b.fraction - a.fraction || a.regionId.localeCompare(b.regionId));
  const left = total - ranked.reduce((sum, item) => sum + item.amount, 0);
  return ranked.map(({ regionId, amount }, index) => ({ regionId, amount: amount + (index < left ? 1 : 0) })).filter(item => item.amount > 0);
}

export function openingInventory(state: TransportInventoryState): RegionalInventory {
  const initial = state.territorialEconomy?.history.initial;
  if (!initial || state.playerNationId !== '724') return {};
  const cached = openings.get(initial);
  if (cached) return cached;
  const stock: RegionalInventory = Object.fromEntries(Object.keys(initial.regions).map(id => [id, {}]));
  for (const id of transportInventories) {
    const weights = Object.entries(initial.regions).map(([regionId, figures]) => ({
      regionId, weight: geographicWeight(id, regionId, figures.population, figures.realGdp),
    }));
    for (const { regionId, amount } of allocate(SPAIN_ORDINARY_NETWORK[id], weights)) stock[regionId][id] = amount;
  }
  openings.set(initial, stock);
  return stock;
}

export function ordinaryInventory(state: TransportInventoryState): RegionalInventory {
  const stock = Object.fromEntries(Object.entries(openingInventory(state)).map(([id, row]) => [id, { ...row }]));
  for (const project of state.construction?.projects ?? []) {
    if (project.ministry !== 'transporte' || !project.aggregate || project.status !== 'finalizado') continue;
    const { id, allocations } = project.aggregate;
    for (const { regionId, amount } of allocations) {
      const row = stock[regionId] ??= {};
      row[id] = (row[id] ?? 0) + amount;
    }
  }
  return stock;
}

export function inventoryTotal(stock: RegionalInventory, id: TransportInventoryId) {
  return Object.values(stock).reduce((sum, row) => sum + (row[id] ?? 0), 0);
}

export function inventoryPosition(state: GameState, id: TransportInventoryId, stock = ordinaryInventory(state)) {
  const existing = inventoryTotal(stock, id);
  const projects = (state.construction?.projects ?? []).filter(project =>
    project.ministry === 'transporte' && project.aggregate?.id === id && project.status !== 'finalizado' && project.status !== 'cancelado');
  const committed = projects.reduce((sum, project) => sum + (project.ministry === 'transporte'
    ? project.aggregate?.allocations.reduce((total, part) => total + part.amount, 0) ?? 0 : 0), 0);
  return { existing, committed, projects, target: Math.max(existing, state.construction?.goals?.[id] ?? existing + committed) };
}

export function distributeExpansion(state: GameState, id: TransportInventoryId, amount: number, stock: RegionalInventory,
  eligible: (regionId: string) => boolean) {
  const economy = state.territorialEconomy;
  if (!economy) return [];
  const current = latestEconomy(economy);
  const opening = openingInventory(state);
  const access = transportAccessibility(transportNetwork(state.construction?.transport), current.regions, economy.resources?.current.facilities);
  const booked: Record<string, number> = {};
  for (const project of state.construction?.projects ?? []) {
    if (project.ministry !== 'transporte' || project.aggregate?.id !== id || project.status === 'cancelado' || project.status === 'finalizado') continue;
    for (const row of project.aggregate.allocations) booked[row.regionId] = (booked[row.regionId] ?? 0) + row.amount;
  }
  return allocate(amount, Object.entries(current.regions).filter(([regionId]) => eligible(regionId)).map(([regionId, figures]) => {
    const reference = opening[regionId]?.[id] ?? 0;
    const inPlace = (stock[regionId]?.[id] ?? 0) + (booked[regionId] ?? 0);
    const workforce = figures.sectors.construccion.employed;
    const openingRegion = economy.history.initial.regions[regionId];
    const demand = .55 * figures.population / (openingRegion?.population || figures.population)
      + .45 * figures.realGdp / Math.max(1e-8, openingRegion?.realGdp || figures.realGdp);
    const need = clamp((reference + 1) / (inPlace + 1) * demand, .03, 1.8);
    const geography = geographicWeight(id, regionId, figures.population, figures.realGdp);
    const connectionGap = 1.35 - .55 * accessScore(access[regionId]);
    return { regionId, weight: geography * need * connectionGap * clamp(Math.sqrt(workforce / 25_000), 0, 2) * worksPriority(state, id, regionId) };
  }));
}

export function strategicInventory(state: TransportInventoryState) {
  if (state.playerNationId !== '724' || !state.territorialEconomy) return [];
  const current = transportNetwork(state.construction?.transport);
  const count = (assets: typeof SPAIN_TRANSPORT, kind: TransportKind) => assets.reduce((n, asset) => n
    + (asset.kind === kind && asset.status !== 'cerrada' ? kind === 'autovia' || kind === 'alta-velocidad' ? asset.capacity : 1 : 0), 0);
  return (Object.keys(SPAIN_STRATEGIC_REFERENCE) as TransportKind[]).map(kind => {
    const initial = count(SPAIN_TRANSPORT, kind);
    const modelled = count(current, kind);
    return { kind, initial, modelled, reference: SPAIN_STRATEGIC_REFERENCE[kind], national: SPAIN_STRATEGIC_REFERENCE[kind] + (modelled - initial) };
  });
}
