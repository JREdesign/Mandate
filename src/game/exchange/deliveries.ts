import { addMonths } from '../calendar';
import type { GameState } from '../types';
import type { Agreement, DeliveryReceipt, DeliveryTerms, PartnerFlow } from './types';

export interface DeliveryRoute {
  partner: string;
  inbound: number;
  outbound: number;
  duty: number;
  friction: number;
}

export interface DeliveryLane {
  id: string;
  partner: string;
  direction: DeliveryTerms['direction'];
  quantity: number;
  /** Price before freight and duty, in the unit used by the current product. */
  unitPrice: number;
  marketPrice: number;
  unitCost: number;
  unitDuty: number;
  requested: number;
  limit?: DeliveryReceipt['reason'];
}

export function closingContracts(state: GameState, product: string) {
  const start = addMonths(state.currentDate.slice(0, 7) + '-01', -1);
  return (state.exchange?.agreements ?? []).filter((deal): deal is Agreement & { contract: DeliveryTerms } =>
    !!deal.contract && deal.product === product && deal.accepted && deal.effective <= start && start < deal.end
    && (!deal.cancelled || start < deal.cancelled));
}

export function allocateDeliveryLanes(state: GameState, product: string, routes: readonly DeliveryRoute[], capacity: {
  imports: number; exports: number;
}, prices: { imports: number; exports: number; fixed: (usd: number) => number }, size = 1): DeliveryLane[] {
  const deals = closingContracts(state, product);
  if (!deals.length) return [];
  const remaining = new Map(routes.map(route => [route.partner, { imports: route.inbound * capacity.imports, exports: route.outbound * capacity.exports }]));
  return deals.map(deal => {
    const terms = deal.contract;
    const inbound = terms.direction === 'importacion';
    const side = inbound ? 'imports' : 'exports';
    const route = routes.find(row => row.partner === deal.partner);
    const bucket = remaining.get(deal.partner);
    const blocked = state.exchange?.agreements.some(policy => policy.partner === deal.partner && policy.kind === 'embargo'
      && policy.accepted && !policy.cancelled && policy.effective <= state.currentDate && state.currentDate < policy.end
      && (policy.product === '*' || policy.product === product));
    const requested = terms.quantity * size;
    const quantity = blocked ? 0 : Math.min(requested, Math.max(0, bucket?.[side] ?? 0));
    if (bucket) bucket[side] -= quantity;
    const marketPrice = prices[side];
    const unitPrice = terms.price.mode === 'fijo' ? prices.fixed(terms.price.usd) : marketPrice;
    const freight = inbound ? route?.friction ?? 0 : 0;
    const unitDuty = inbound ? unitPrice * (1 + freight) * (route?.duty ?? 0) : 0;
    return { id: deal.id, partner: deal.partner, direction: terms.direction, quantity, unitPrice, marketPrice,
      unitCost: unitPrice * (1 + freight) + unitDuty, unitDuty, requested,
      limit: blocked ? 'restriccion' : !route ? 'acceso' : quantity < requested ? inbound ? 'oferta' : 'demanda' : undefined };
  });
}

/** Deliver contracts in signing order from actual volumes, then leave the rest to the ordinary market. */
export function realizedDeliveries(lanes: readonly DeliveryLane[], imports: number, exports: number) {
  return lanes.map(lane => {
    const inbound = lane.direction === 'importacion';
    const delivered = Math.min(lane.quantity, inbound ? imports : exports);
    if (inbound) imports -= delivered;
    else exports -= delivered;
    const reason = delivered >= lane.requested - 1e-8 ? undefined : delivered < lane.quantity - 1e-8
      ? inbound ? 'demanda' as const : 'oferta' as const : lane.limit;
    return { ...lane, delivered, reason };
  });
}

export type RealizedDelivery = ReturnType<typeof realizedDeliveries>[number];

export function residualRoutes(routes: readonly DeliveryRoute[], deliveries: readonly RealizedDelivery[], imports: number, exports: number) {
  const parts = routes.map(route => ({ partner: route.partner,
    inbound: Math.max(0, route.inbound * imports - deliveries.reduce((sum, lane) =>
      sum + (lane.partner === route.partner && lane.direction === 'importacion' ? lane.delivered : 0), 0)),
    outbound: Math.max(0, route.outbound * exports - deliveries.reduce((sum, lane) =>
      sum + (lane.partner === route.partner && lane.direction === 'exportacion' ? lane.delivered : 0), 0)),
  }));
  const inbound = parts.reduce((sum, part) => sum + part.inbound, 0);
  const outbound = parts.reduce((sum, part) => sum + part.outbound, 0);
  return parts.map(part => ({ ...part, inbound: inbound ? part.inbound / inbound : 0, outbound: outbound ? part.outbound / outbound : 0 }));
}

export function deliveredRoutes(deliveries: readonly RealizedDelivery[], scale: number, physical: boolean) {
  const routes = new Map<string, PartnerFlow>();
  let tariff = 0;
  let bought = 0;
  let sold = 0;
  let imports = 0;
  let exports = 0;
  for (const lane of deliveries) {
    if (!lane.delivered) continue;
    const route = routes.get(lane.partner) ?? { partner: lane.partner, imports: 0, exports: 0, ...(physical && { bought: 0, sold: 0 }) };
    const total = lane.delivered * lane.unitCost * scale;
    if (lane.direction === 'importacion') {
      route.imports += total;
      imports += total;
      tariff += lane.delivered * lane.unitDuty * scale;
      bought += lane.delivered;
      if (physical) route.bought! += lane.delivered;
    } else {
      route.exports += total;
      exports += total;
      sold += lane.delivered;
      if (physical) route.sold! += lane.delivered;
    }
    routes.set(lane.partner, route);
  }
  return { routes, tariff, imports, exports, bought, sold };
}

export function saveDeliveryReceipts(state: GameState, receipts: Map<string, DeliveryReceipt>): GameState {
  if (!state.exchange || !receipts.size) return state;
  const agreements = state.exchange.agreements.map(deal => {
    const receipt = receipts.get(deal.id);
    if (!receipt || deal.deliveries?.at(-1)?.period === receipt.period) return deal;
    return { ...deal, deliveries: [...deal.deliveries ?? [], receipt].slice(-24),
      partialMonths: (deal.partialMonths ?? 0) + Number(!!receipt.reason) };
  });
  return { ...state, exchange: { ...state.exchange, agreements } };
}
