import type { Posting } from '../finance/types';
import { clamp, sum } from '../policies';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { needWeight, territorialNeeds } from './needs';
import { intensities, territorialKey, territorialServices, type TerritorialReinforcement, type TerritorialService } from './orders';

export interface ServiceBudgetLine { item: string; base: number; executable: number; capacity: number }
export type TerritorialBudgetLines = Partial<Record<TerritorialService, ServiceBudgetLine>>;
export type LocalDelivery = Partial<Record<TerritorialService, Record<string, number>>>;

export const donorShareFloor = .75;
export const donorReferenceFloor = .60;
const serviceCeiling = 1.48;
const minimumAmount = 1e-8;

/** Allocations of future purchases only. All amount fields use billions USD per closing. */
export interface RegionalBudget {
  regionId: string;
  base: number;
  ordinary: number;
  order?: TerritorialReinforcement;
  requested: number;
  headroom: number;
  redistributed: number;
  extra: number;
}

export function territorialBudget(state: GameState, service: TerritorialService, line: ServiceBudgetLine, date: string,
  geography?: TransportGeography): RegionalBudget[] {
  const active = state.territorialManagement?.reinforcements.filter(order => order.service === service
    && order.startsOn <= date && (!order.expiresOn || date < order.expiresOn)) ?? [];
  // Attribute ordinary purchases consistently, even without an intervention.
  // The regional rows are transient and use the existing bounded fiscal ledger.
  if (line.base <= 0) return [];
  const needs = territorialNeeds(state, service, geography);
  const weight = sum(needs.map(needWeight));
  if (!weight) return [];
  const localOrders = new Map(active.map(order => [order.regionId, order]));
  const rows = needs.map((need): RegionalBudget => {
    const share = needWeight(need) / weight;
    const base = line.base * share;
    const ordinary = line.executable * share;
    const order = localOrders.get(need.regionId);
    const requested = order ? base * intensities[order.intensity] : 0;
    const headroom = Math.max(0, Math.min(line.capacity * share, base * serviceCeiling) - ordinary);
    return { regionId: need.regionId, base, ordinary, order, requested, headroom,
      redistributed: 0, extra: order?.mode === 'adicional' ? Math.min(headroom, requested) : 0 };
  });
  if (!rows.some(row => row.order)) return rows;
  const offers = rows.map(row => row.order ? 0 : Math.max(0, row.ordinary - Math.max(row.ordinary * donorShareFloor, row.base * donorReferenceFloor)));
  const claims = rows.map(row => row.order?.mode === 'redistribucion' ? Math.min(row.headroom, row.requested) : 0);
  const available = sum(offers), needed = sum(claims);
  const transferred = Math.min(available, needed);
  if (transferred > minimumAmount) rows.forEach((row, i) => { row.redistributed = transferred * (claims[i] / needed - offers[i] / available); });
  return rows;
}

export function territorialPostings(service: TerritorialService, item: string, rows: RegionalBudget[]): Posting[] {
  const { ministry } = territorialServices[service];
  return rows.flatMap(row => {
    const region = row.regionId;
    const ref = row.order ? territorialKey(row.order) + '/' + row.order.startsOn : undefined;
    const ordinary: Posting = { ministry, item, kind: 'gasto', region, amount: row.ordinary + row.redistributed,
      territorialPurchase: 'ordinaria', ...(ref && row.redistributed > 0 ? { ref } : {}) };
    return row.extra > minimumAmount ? [ordinary, { ...ordinary, amount: row.extra, territorialPurchase: 'adicional', ref }] : [ordinary];
  });
}

export interface TerritorialPayment { ordinary: number; extra: number }
export type TerritorialPayments = Map<string, TerritorialPayment>;
export const paymentKey = (ministry: string, item: string, region: string) => `${ministry}/${item}@${region}`;

export function captureTerritorialPayment(payments: TerritorialPayments, bill: Posting, amount: number) {
  if (!bill.territorialPurchase || !bill.ministry || !bill.region) return;
  const key = paymentKey(bill.ministry, bill.item, bill.region);
  const payment = payments.get(key) ?? { ordinary: 0, extra: 0 };
  if (bill.territorialPurchase === 'adicional') payment.extra += amount;
  else payment.ordinary += amount;
  payments.set(key, payment);
}

export function paidTerritorialServices(lines: TerritorialBudgetLines, budgets: Partial<Record<TerritorialService, RegionalBudget[]>>,
  payments: TerritorialPayments) {
  const extraByLine: Record<string, number> = {};
  const deviations: LocalDelivery = {};
  for (const [serviceKey, rows] of Object.entries(budgets)) {
    const service = serviceKey as TerritorialService;
    const { ministry } = territorialServices[service];
    const line = lines[service]!;
    const paid = rows.map(({ regionId }) => payments.get(paymentKey(ministry, line.item, regionId)));
    const baseline = sum(paid.map(row => row?.ordinary ?? 0)) / line.base;
    extraByLine[ministry + '/' + line.item] = sum(paid.map(row => row?.extra ?? 0));
    deviations[service] = Object.fromEntries(rows.map((row, i) => {
      const local = row.base ? ((paid[i]?.ordinary ?? 0) + (paid[i]?.extra ?? 0)) / row.base : 0;
      return [row.regionId, clamp(local, 0, serviceCeiling) - clamp(baseline, 0, serviceCeiling)];
    }));
  }
  return { extraByLine, deviations };
}

/** Persistent state is just the current adjustment. Ordinary ratios already exist in each portfolio. */
export function advanceLocalDelivery(before: LocalDelivery | undefined, target: LocalDelivery, speed = .19): LocalDelivery | undefined {
  const result: LocalDelivery = {};
  const services = new Set([...Object.keys(before ?? {}), ...Object.keys(target)] as TerritorialService[]);
  for (const service of services) {
    const regions = new Set([...Object.keys(before?.[service] ?? {}), ...Object.keys(target[service] ?? {})]);
    const values: Record<string, number> = {};
    for (const id of regions) {
      const previous = before?.[service]?.[id] ?? 0;
      const value = previous + speed * ((target[service]?.[id] ?? 0) - previous);
      if (Math.abs(value) >= .001) values[id] = value;
    }
    if (Object.keys(values).length) result[service] = values;
  }
  return Object.keys(result).length ? result : undefined;
}
