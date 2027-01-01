import { ACTIVITY_BY_ID } from '../economy/activities';
import { count, employment } from '../economy/labor';
import { ECONOMY_LAWS } from '../economy/portfolioCatalog';
import type { GameState } from '../types';
import { clamp, currentValue } from '../policies';
import { isAdministration } from './rules';
import type { BusinessCell } from './types';

export const OPENING_SELF_CONTRIBUTION = 36.5;

export function estimatedOwnAccount(cell: BusinessCell, activity: string, residualEmployment: number) {
  if (isAdministration(activity)) return 0;
  const sector = ACTIVITY_BY_ID[activity]?.sector;
  const share = sector === 'agricultura' ? .85 : sector === 'servicios' || sector === 'construccion' ? .76 : .58;
  const maximum = Math.floor(residualEmployment * (1 - cell.publicShare));
  return Math.min(maximum, cell.firms, cell.selfEmployed ?? Math.round(cell.firms * share));
}

export function evolveOwnAccount(state: GameState, cell: BusinessCell, previous: number, residualEmployment: number,
  assistance: { entry: number; retention: number }, viable: boolean) {
  const value = (id: string) => currentValue(state.civic, id);
  const entry = clamp(.64 + (2 - value(ECONOMY_LAWS.entry)) * .075 + (value(ECONOMY_LAWS.startup) - 2) * assistance.entry * .07
    + (assistance.entry - 1) * .22, .18, .98);
  const part = previous / Math.max(1, cell.firms - cell.births + cell.closures);
  const protection = clamp((value(ECONOMY_LAWS.protection) - 2) * assistance.retention * .12 + (assistance.retention - 1) * .24, -.35, .50);
  const exits = Math.min(previous, Math.round(cell.closures * part * (viable ? 1 - protection : 1)));
  return Math.min(cell.firms, Math.floor(residualEmployment * (1 - cell.publicShare)), previous + Math.round(cell.births * entry) - exits);
}

export function ownAccountEmployment(state: GameState, regionId?: string) {
  const economy = state.territorialEconomy, books = state.enterprises;
  if (!economy || !books) return 0;
  let total = 0;
  const owners: Record<string, number> = {};
  for (const company of Object.values(books.companies)) {
    if (company.status === 'cerrada' || company.establishment && !company.establishment.opened) continue;
    for (const [region, share] of Object.entries(company.shares)) {
      const key = `${region}/${company.activityId}`;
      owners[key] = (owners[key] ?? 0) + share;
    }
  }
  for (const [region, cells] of Object.entries(books.cells)) {
    if (regionId && regionId !== region) continue;
    for (const [id, cell] of Object.entries(cells)) {
      const row = economy.regions[region]?.activities[id];
      if (row) total += estimatedOwnAccount(cell, id, count(employment(row)) * (1 - (owners[`${region}/${id}`] ?? 0)));
    }
  }
  return total;
}
