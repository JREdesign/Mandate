import type { Amounts } from '../finance/types';
import { SPAIN_TRANSPORT, transportNetwork } from '../transportInfrastructure';
import { clamp, currentValue, sum } from '../policies';
import type { GameState } from '../types';
import { TRANSPORT_AREAS, TRANSPORT_INVENTORIES, transportAreas, type TransportArea, type TransportLevels } from './catalog';
import { transportObligations } from './fiscal';
import { SPAIN_TRANSPORT_BUDGET } from './profiles';

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 50;
export const OPENING_LEVEL = 25;
export const levelLabels = ['Muy baja', 'Baja', 'Ordinaria', 'Reforzada', 'Muy reforzada'];
export const budgetLevelLabel = (level: number) => levelLabels[Math.floor((level - MIN_LEVEL) / 10)];
export const transportBudgetItem = (id: TransportArea) => 'Transporte · ' + TRANSPORT_AREAS[id].name;
export const levelFactor = (level: number) => 1 + .02 * (level - OPENING_LEVEL);

export function transportBudgetLevel(state: GameState, id: TransportArea) {
  const prior = state.finance?.funding.transporte;
  const inherited = prior === undefined ? OPENING_LEVEL : clamp(Math.round(OPENING_LEVEL + (prior - 100) / 2), MIN_LEVEL, MAX_LEVEL);
  return state.transport?.levels[id] ?? inherited;
}

export function incrementalUpkeep(state: GameState, closesOn?: string) {
  const active = new Map(transportNetwork(state.construction?.transport).map(asset => [asset.id, asset]));
  const initial = new Map(SPAIN_TRANSPORT.map(asset => [asset.id, asset]));
  const money = { road: 0, rail: 0, other: 0 };
  const latestBuild = new Set<string>();
  const price = state.territorialEconomy?.priceIndex ?? 1;
  for (const project of state.construction?.projects ?? []) {
    if (project.ministry !== 'transporte' || project.status !== 'finalizado' || closesOn && project.due === closesOn) continue;
    if (project.aggregate && project.action === 'construir') {
      const { id } = project.aggregate;
      const key = id === 'red-secundaria' ? 'road' : ['tren-convencional', 'metro', 'tranvia'].includes(id) ? 'rail' : 'other';
      money[key] += project.cost * TRANSPORT_INVENTORIES[id].maintenance;
    } else if (project.asset && project.action === 'construir' && !latestBuild.has(project.asset.id)) {
      const asset = active.get(project.asset.id);
      if (!asset || asset.status === 'cerrada' || initial.has(asset.id)) continue;
      latestBuild.add(asset.id);
      const key = asset.kind === 'autovia' ? 'road' : asset.kind === 'alta-velocidad' ? 'rail' : 'other';
      const utilization = asset.capacity / project.asset.capacity;
      money[key] += project.cost * .025 * utilization;
    } else if (project.asset && project.action === 'ampliar' && initial.has(project.asset.id) && active.get(project.asset.id)?.status !== 'cerrada'
      && active.has(project.asset.id)) {
      money.other += project.cost * .025;
    }
  }
  return { road: money.road * price / 12, rail: money.rail * price / 12, other: money.other * price / 12 };
}

export function transportBudgetPlan(state: GameState, services: number, regulated: number, ceiling: number,
  prices: number, population: number, proposed?: TransportLevels, closesOn?: string) {
  const obligations = transportObligations(state, prices, population);
  const reference = transportObligations(state, prices, population, true);
  const upkeep = incrementalUpkeep(state, closesOn);
  const baseMaintenance = services * .14;
  const minimum: Amounts = {
    'Servicios regulados': Math.max(0, regulated - reference.radar - reference.fares),
    'Dotación legal de radares': obligations.radar,
    'Compensación de tarifas': obligations.fares,
    'Conservación ordinaria de referencia': baseMaintenance,
    'Conservación viaria de ampliaciones': upkeep.road,
    'Conservación ferroviaria de ampliaciones': upkeep.rail,
    'Conservación de otras ampliaciones': upkeep.other,
  };
  // The protected reference remains available. Staff and supplies bound the discretionary purchasing programme.
  const delivery = clamp(ceiling / Math.max(.001, services * .73), .2, 1.25);
  const lines = transportAreas.map(id => {
    const level = proposed?.[id] ?? transportBudgetLevel(state, id);
    const base = services * .35 * SPAIN_TRANSPORT_BUDGET[id];
    const planned = base * levelFactor(level);
    const executable = Math.min(planned, base * delivery * 1.30);
    return { id, level, base, planned, executable, item: transportBudgetItem(id) };
  });
  const execution = sum(lines.map(line => line.executable));
  const adjustable = sum(lines.map(line => line.planned));
  return { minimum, lines, execution, adjustable, upkeep, baseMaintenance, delivery,
    fareRegime: currentValue(state.civic, 'tarifa-transporte'),
    // At nominal funding the same .38/.35/.14 base is repartitioned across protected and adjustable lines.
    reference: services * .73, planned: sum(Object.values(minimum)) + adjustable };
}

export type TransportBudgetPlan = ReturnType<typeof transportBudgetPlan>;
