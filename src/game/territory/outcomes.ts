import { addMonths } from '../calendar';
import { economicServiceLevel } from '../economy/economicServices';
import type { EconomyArea } from '../economy/portfolioCatalog';
import { interiorRegions } from '../interior/security';
import { addNews, nationalNews } from '../news';
import { formatSpanishDateLong, formatSpanishNumber } from '../concepts';
import { clamp } from '../policies';
import type { GameState, NewsReference } from '../types';
import { controlsServiceRegion, territorialKey, territorialServices, type TerritorialTarget } from './orders';
import type { TransportGeography } from '../transportGeography';

export interface ServiceMeasure { label: string; value: number; unit: string; concern: number; higherIsBetter: boolean }

/** Use live fields shared with the regional indicators, never a separate score for the territory editor. */
export function territorialMeasure(state: GameState, { service, regionId }: TerritorialTarget): ServiceMeasure | undefined {
  const definition = territorialServices[service];
  if (definition.ministry === 'economia' && state.enterprises) {
    const paid = economicServiceLevel(state, definition.area as EconomyArea, regionId);
    return { label: 'Capacidad respecto al servicio ordinario', unit: '%', value: paid * 100,
      concern: clamp((1 - paid) * 2, 0, 1), higherIsBetter: true };
  }
  if (service === 'justicia/tribunales' || service === 'justicia/prisiones') {
    const row = state.justice?.regions[regionId];
    if (!row) return;
    return service === 'justicia/tribunales'
      ? { label: 'Capacidad de resolución', unit: 'asuntos/mes', value: row.capacity, concern: clamp((row.days - 220) / 250, 0, 1), higherIsBetter: true }
      : { label: 'Plazas operativas', unit: 'plazas', value: row.effectivePlaces,
        concern: clamp((row.prisoners / Math.max(1, row.effectivePlaces) - .94) / .42, 0, 1), higherIsBetter: true };
  }
  if (service === 'transporte/conservacion-viaria' || service === 'transporte/conservacion-ferroviaria') {
    const field = service === 'transporte/conservacion-viaria' ? 'road' : 'rail';
    const condition = state.transport?.regionalCondition?.[regionId]?.[field] ?? state.transport?.condition[field] ?? 1;
    return { label: 'Estado de conservación', unit: '%', value: condition * 100, concern: clamp((.85 - condition) / .25, 0, 1), higherIsBetter: true };
  }
  if (service !== 'interior/publica' && service !== 'interior/bomberos' && service !== 'interior/112') return;
  const row = interiorRegions(state)[regionId];
  if (!row) return;
  return service === 'interior/publica'
    ? { label: 'Cobertura policial', unit: '/100', value: row.coverage, concern: clamp((62 - row.coverage) / 27, 0, 1), higherIsBetter: true }
    : { label: 'Capacidad de respuesta', unit: '/100', value: row.emergency, concern: clamp((62 - row.emergency) / 27, 0, 1), higherIsBetter: true };
}

export function territorialReferences(target: TerritorialTarget): NewsReference[] {
  return [{ kind: 'region', id: target.regionId }, { kind: 'ministry', id: territorialServices[target.service].ministry },
    { kind: 'territorial-service', id: territorialKey(target) }];
}

export function reportTerritorialBalance(before: GameState, state: GameState, geography?: TransportGeography) {
  const orders = before.territorialManagement?.reinforcements ?? [];
  const date = state.currentDate;
  if (!orders.length || state.newsFeed.some(event => event.id.startsWith('balance-territorial-') && event.date >= addMonths(date, -3))) return state;
  const paid = new Set(state.finance?.entries.filter(entry => entry.date === date && entry.kind === 'gasto' && !!entry.territorialPurchase)
    .map(entry => entry.ref));
  const outcome = orders.flatMap(order => {
    if (!paid.has(territorialKey(order) + '/' + order.startsOn) || !controlsServiceRegion(state, order.regionId, geography)) return [];
    const old = territorialMeasure(before, order), current = territorialMeasure(state, order);
    if (!old || !current) return [];
    const shift = current.value - old.value;
    return Math.abs(shift) >= Math.max(2.5, old.value * .06) ? [{ order, current, shift }] : [];
  }).sort((a, b) => Math.abs(b.shift / Math.max(1, b.current.value)) - Math.abs(a.shift / Math.max(1, a.current.value)))[0];
  if (!outcome) return state;
  const { order, current, shift } = outcome;
  const region = state.territorialEconomy?.regions[order.regionId]?.name ?? order.regionId;
  return addNews(state, [nationalNews(state, { id: 'balance-territorial-' + date, category: 'economia',
    headline: region + ' actualiza el balance de ' + territorialServices[order.service].name.toLocaleLowerCase('es'),
    summary: `${current.label} en ${region} ${shift > 0 ? 'sube' : 'baja'} a ${current.value.toLocaleString('es-ES', { maximumFractionDigits: 1 })} ${current.unit}. El resultado refleja tanto el refuerzo territorial aplicado como la evolución ordinaria del servicio en el último mes.`,
    references: territorialReferences(order),
    editorial: {
      headline: `${shift > 0 ? 'Sube' : 'Baja'} el indicador de ${current.label.toLocaleLowerCase('es')} en ${region}`,
      lead: `El balance del ${formatSpanishDateLong(date)} pasa de ${formatSpanishNumber(current.value - shift)} a ${formatSpanishNumber(current.value)} ${current.unit === '/100' ? 'puntos sobre 100' : current.unit}.`,
      paragraphs: ['En este periodo se registraron pagos del refuerzo territorial. La medida del servicio también recoge su evolución ordinaria.'],
    },
  })]);
}
