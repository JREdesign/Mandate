import { addMonths } from '../calendar';
import { formatSpanishMonthLong } from '../concepts';
import { contractBenchmark, productUnit } from '../diplomacy/agreements';
import { SECTOR_LABELS } from '../economy/activities';
import { latestResources } from '../resources/history';
import { foreignShare, marketPrice } from '../resources/market';
import { RESOURCES, RESOURCE_CATEGORIES, type ResourceId } from '../resources/catalog';
import { resolveResourceProfile } from '../resources/model';
import type { Commodity } from '../resources/types';
import type { GameState } from '../types';
import { productName } from './policy';
import { usdPerEuro } from './profiles';
import { tradeValue } from './trade';
import type { DeliveryTerms, PartnerFlow } from './types';

export function tradeMonth(state: GameState) {
  const month = state.exchange?.history.monthly.at(-1);
  if (!month) return;
  const imports = (month.goodsIn + month.servicesIn) * 1_000;
  const exports = (month.goodsOut + month.servicesOut) * 1_000;
  return { date: addMonths(month.date, -1), closesOn: month.date, imports, exports, balance: exports - imports };
}

export function tradeProductIds(state: GameState) {
  const resources = state.territorialEconomy?.resources;
  const record = resources && latestResources(resources);
  return [...new Set([...(record ? ['electricidad', ...Object.keys(record.materials)] : []),
    ...(state.exchange?.products ?? []).map(product => product.id)])];
}

export function tradeProductReading(state: GameState, id: string) {
  const name = productName(id);
  if (!name) return;
  const product = state.exchange?.products.find(item => item.id === id);
  const resources = state.territorialEconomy?.resources;
  const record = resources && latestResources(resources);
  const physical = id === 'electricidad' ? record?.power : record?.materials[id as ResourceId];
  if (!product && !physical) return;
  const resource = RESOURCES[id as ResourceId];
  const group = productUnit(id) ? 'resource' : product?.service ? 'service' : 'goods';
  const goods = product?.goods;
  const trade = product && tradeMonth(state);
  const projected = !!physical && record === resources?.history.initial;
  const date = physical ? record?.from : trade?.date;
  const period = date ? `${projected ? 'Proyección de ' : 'Balance de '}${formatSpanishMonthLong(date)}` : undefined;
  // Physical balances use the commodity's unit. Goods balances use billions of USD at scenario prices.
  const production = physical?.production ?? (goods && goods.output * 1_000);
  const demand = physical?.demand ?? (goods && (goods.consumption + goods.intermediate) * 1_000);
  const served = physical?.served ?? (goods && (goods.domestic + goods.imported) * 1_000);
  const imports = physical?.imports ?? (goods && goods.imported * 1_000);
  const exports = physical?.exports ?? (goods && goods.exported * 1_000);
  const unused = physical?.unused ?? (goods && goods.unsold * 1_000);
  const deficit = physical?.deficit ?? (demand !== undefined && served !== undefined ? Math.max(0, demand - served) : undefined);
  const dependency = served && imports !== undefined ? physical ? foreignShare(physical) : product?.dependence : undefined;
  const importsValue = trade && tradeValue(product, 'imports') * 1_000;
  const exportsValue = trade && tradeValue(product, 'exports') * 1_000;
  const baseMarket = resources && resolveResourceProfile(resources)?.market[id as Commodity];
  const referenceUSD = group === 'resource' && (product || baseMarket)
    ? contractBenchmark(state, id, 'importacion') : undefined;
  const productionPrice = baseMarket && (baseMarket.price ?? marketPrice(id as Commodity));
  const productionReferenceValue = goods?.output !== undefined ? goods.output * 1_000
    : production !== undefined && productionPrice && productionPrice > 0 ? production * productionPrice * usdPerEuro / 1e6 : undefined;
  const landedUSD = physical?.imports ? physical.importCost * usdPerEuro / physical.imports : undefined;
  const priceIndex = goods && product.price;
  const landedRatio = goods?.imported && importsValue !== undefined ? importsValue / (goods.imported * 1_000) : undefined;
  return { id, name, group, classification: resource ? RESOURCE_CATEGORIES[resource.category]
    : id === 'electricidad' ? 'Energía' : product ? SECTOR_LABELS[product.sector] : undefined,
  unit: productUnit(id), sector: product?.sector, resourceCategory: resource?.category,
  period, projected, production, productionReferenceValue, demand, served, imports, exports, unused, deficit, dependency, importsValue, exportsValue,
  referenceUSD, landedUSD, priceIndex, priceBaseYear: state.territorialEconomy?.history.initial.date.slice(0, 4),
  landedRatio, availableMW: id === 'electricidad' ? record?.power.availableMW : undefined,
  partners: trade ? product.partners : [] } as const;
}

export type TradeProductReading = NonNullable<ReturnType<typeof tradeProductReading>>;

export type ProductionOrder = 'higher' | 'lower' | 'name';

/** Split only the numeric comparisons that lack a common value or physical unit. */
export function orderProduction(rows: readonly TradeProductReading[], order: ProductionOrder) {
  const byName = (a: TradeProductReading, b: TradeProductReading) => a.name.localeCompare(b.name, 'es');
  if (order === 'name') return [{ measure: undefined, rows: rows.slice().sort(byName) }];
  const groups = new Map<string, TradeProductReading[]>();
  for (const product of rows) {
    const measure = product.productionReferenceValue !== undefined ? 'value' : product.unit ?? 'unknown';
    const group = groups.get(measure) ?? [];
    group.push(product);
    groups.set(measure, group);
  }
  const sign = order === 'higher' ? -1 : 1;
  return [...groups].sort(([a], [b]) => Number(b === 'value') - Number(a === 'value') || a.localeCompare(b, 'es'))
    .map(([measure, products]) => ({ measure,
      rows: products.sort((a, b) => measure === 'unknown' ? byName(a, b)
        : sign * ((a.productionReferenceValue ?? a.production!) - (b.productionReferenceValue ?? b.production!)) || byName(a, b)) }));
}

export function productMarkets(reading: TradeProductReading, direction: DeliveryTerms['direction']) {
  const input = direction === 'importacion';
  const amount = (flow: PartnerFlow) => reading.unit ? (input ? flow.bought : flow.sold) : (input ? flow.imports : flow.exports) * 1_000;
  const rows = reading.partners.flatMap(flow => {
    const volume = amount(flow);
    if (!volume || volume <= 0) return [];
    const value = input ? flow.imports : flow.exports;
    return [{ partner: flow.partner, volume, unitCost: reading.unit && value > 0 ? value * 1e9 / volume : undefined }];
  }).sort((a, b) => b.volume - a.volume);
  const total = rows.reduce((sum, row) => sum + row.volume, 0);
  return rows.map(row => ({ ...row, share: row.volume / total }));
}
