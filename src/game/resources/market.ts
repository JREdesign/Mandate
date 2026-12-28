import { clamp } from '../policies';
import { realizedDeliveries, type DeliveryLane } from '../exchange/deliveries';
import { RESOURCES } from './catalog';
import type { Commodity, ExternalMarket, MaterialBalance } from './types';

export const DAYS_PER_YEAR = 365.2425;
const DEFAULT_ELECTRICITY_PRICE = 76;

export function emptyBalance(): MaterialBalance {
  return { production: 0, demand: 0, served: 0, finalUse: 0, imports: 0, exports: 0,
    deficit: 0, unused: 0, importCost: 0, exportRevenue: 0 };
}

export function balancedShare(served: number, demand: number): number {
  return demand > 0 ? clamp(served / demand, 0, 1) : 1;
}

export function foreignShare(balance: MaterialBalance): number {
  return balance.served ? clamp(balance.imports / balance.served, 0, 1) : 0;
}

export function marketPrice(id: Commodity): number {
  return id === 'electricidad' ? DEFAULT_ELECTRICITY_PRICE : RESOURCES[id].price;
}

/** One period's domestic pool, plus a bounded external market. All flows are in the same unit. */
export class SupplyPool {
  readonly balance = emptyBalance();
  readonly exportLimit: number;
  private readonly importLimit: number;
  private readonly referencePrice: number;
  private readonly exportPrice: number;
  private readonly availability: number;
  private readonly priority: readonly DeliveryLane[];

  constructor(id: Commodity, market: ExternalMarket | undefined, availability: number, yearFraction: number) {
    this.availability = clamp(availability, 0, 1);
    this.referencePrice = market?.price ?? marketPrice(id);
    this.exportPrice = market?.exportPrice ?? this.referencePrice * .91;
    this.importLimit = (market?.annualImports ?? 0) * yearFraction * this.availability;
    this.exportLimit = (market?.annualExports ?? 0) * yearFraction;
    this.priority = market?.priorityDeliveries ?? [];
  }

  get available() {
    const balance = this.balance;
    return Math.max(0, balance.production + this.importLimit - balance.served);
  }

  produce(amount: number) {
    this.balance.production += amount;
  }

  take(requested: number, final = false, usable = requested): number {
    const balance = this.balance;
    const amount = Math.min(requested, usable, this.available);
    balance.demand += requested;
    balance.served += amount;
    if (final) balance.finalUse += amount;
    return amount;
  }

  settle(): MaterialBalance {
    const balance = this.balance;
    balance.imports = Math.max(0, balance.served - balance.production);
    const surplus = Math.max(0, balance.production - balance.served);
    balance.exports = Math.min(this.exportLimit, surplus);
    balance.unused = surplus - balance.exports;
    balance.deficit = Math.max(0, balance.demand - balance.served);
    const scarcity = 1 - balancedShare(balance.served, balance.demand);
    const price = this.referencePrice * (1 + scarcity * .9 + (1 - this.availability) * .75);
    balance.importCost = balance.imports * price;
    balance.exportRevenue = balance.exports * this.exportPrice;
    for (const delivery of realizedDeliveries(this.priority, balance.imports, balance.exports)) {
      if (delivery.direction === 'importacion') balance.importCost += delivery.delivered * (delivery.unitCost - price);
      else balance.exportRevenue += delivery.delivered * (delivery.unitPrice - this.exportPrice);
    }
    return balance;
  }
}
