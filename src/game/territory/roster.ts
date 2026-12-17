import { allocatePeople } from '../economy/labor';
import { sum } from '../policies';

export interface RosterTarget { regionId: string; present: number; weight: number }

/** Use this share of the existing roster per month for non-replacement transfers. */
export const monthlyTransferShare = .0025;

export function deployRoster(rows: readonly RosterTarget[], before: number, exits: number, entries: number) {
  const ordered = [...rows].sort((a, b) => a.regionId.localeCompare(b.regionId));
  const reserve = Math.max(0, before - sum(ordered.map(row => row.present)));
  const departures = allocatePeople(exits, [...ordered.map(row => row.present), reserve]);
  const active = before - exits + entries;
  const target = allocatePeople(active, ordered.map(row => row.weight));
  const remaining = ordered.map((row, i) => row.present - departures[i]);
  const missing = (stock: readonly number[]) => target.map((value, i) => Math.max(0, value - stock[i]));
  const vacancy = missing(remaining);
  const intake = allocatePeople(Math.min(entries, sum(vacancy)), vacancy);
  const stock = remaining.map((value, i) => value + intake[i]);
  const gap = missing(stock);
  const transferLimit = Math.max(1, Math.floor(active * monthlyTransferShare));
  const fromReserve = Math.min(sum(gap), active - sum(stock), transferLimit);
  const placed = allocatePeople(fromReserve, gap);
  const placedStock = stock.map((value, i) => value + placed[i]);
  const excess = placedStock.map((value, i) => Math.max(0, value - target[i] - Math.ceil(target[i] * .02)));
  const vacancies = missing(placedStock);
  // The dead band prevents small changes in demand from moving the same posts repeatedly.
  const transfers = Math.min(sum(excess), sum(vacancies), transferLimit - fromReserve);
  const from = allocatePeople(transfers, excess);
  const to = allocatePeople(transfers, vacancies);
  return Object.fromEntries(ordered.map(({ regionId }, i) => [regionId, placedStock[i] - from[i] + to[i]]));
}
