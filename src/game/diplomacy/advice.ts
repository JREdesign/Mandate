import { canRequestAppointmentWith } from '../appointments';
import { addDays } from '../calendar';
import { formatSpanishMonthLong } from '../concepts';
import { openTradeAgreement } from '../exchange/agreementRecords';
import { productName } from '../exchange/policy';
import { productMarkets, tradeProductReading, type TradeProductReading } from '../exchange/tradeReadings';
import type { Agreement, Product, TradeIntent } from '../exchange/types';
import { foreignExecutive } from '../foreignLeaders';
import type { InitiativeFact } from '../initiativeTypes';
import type { GameState, NewsReference } from '../types';
import { foreignActionForecast, type ForeignAction } from './actions';
import { internationalProblem, suggestedSupplyTerm } from './agreements';
import { activeAgreement, bilateralRelation } from './relations';

type AdviceAction =
  | { kind: 'product'; id: string; direction: TradeIntent['direction'] }
  | { kind: 'agreement'; id: string }
  | { kind: 'relations'; id: string; order?: ForeignAction }
  | { kind: 'alliance'; id: string }
  | { kind: 'maintenance' };

export type ForeignAdvice = {
  id: string;
  country?: string;
  title: string;
  text: string;
  tone: 'opportunity' | 'risk' | 'problem';
  action: AdviceAction;
  facts?: InitiativeFact[];
  /** Includes significant changes worth sending again. Routine fluctuations leave this key alone. */
  notice?: string;
};

const topic = 'consejo-exteriores';
const lowerName = (id: string) => productName(id)?.toLocaleLowerCase('es') ?? 'el producto acordado';

export function foreignAdviceReference({ action, country }: ForeignAdvice): NewsReference {
  switch (action.kind) {
    case 'product': return { kind: 'nation-subject', id: `economia:produccion-comercio:${action.id}:${country}:${action.direction}` };
    case 'agreement': return { kind: 'trade-agreement', id: action.id };
    case 'relations': return { kind: 'ministry-tab', id: `exteriores/diplomacia/${action.id}${action.order ? '/' + action.order : ''}` };
    case 'alliance': return { kind: 'ministry-tab', id: `exteriores/acuerdos/${action.id}/negociar` };
    case 'maintenance': return { kind: 'ministry-budget', id: 'exteriores/representacion' };
  }
}

function contractWarning(state: GameState, agreements: readonly Agreement[]): ForeignAdvice | undefined {
  const interrupted = agreements.filter(deal => activeAgreement(deal, state.currentDate) && deal.contract
    && deal.deliveries?.at(-1)?.reason && state.nations[deal.partner] && !agreements.some(next => next.replaces === deal.id))
    .map(deal => ({ deal, last: deal.deliveries!.at(-1)! }))
    .sort((a, b) => a.last.quantity / a.deal.contract!.quantity - b.last.quantity / b.deal.contract!.quantity)[0];
  if (!interrupted) return;
  const { deal, last } = interrupted;
  const share = last.quantity / deal.contract!.quantity;
  const nation = state.nations[deal.partner].name;
  return { id: `entrega/${deal.id}`, country: deal.partner, tone: 'problem',
    title: `Revisar el contrato de ${lowerName(deal.product)} con ${nation}`,
    text: `En ${formatSpanishMonthLong(last.period)} se entregó menos de lo pactado con ${nation}. Conviene revisar la incidencia antes de decidir si pedimos cambiar las condiciones.`,
    action: { kind: 'agreement', id: deal.id },
    facts: [{ label: 'Entrega del último mes', value: share * 100, unit: '%',
      explanation: 'Cantidad que se entregó durante el último mes liquidado, dividida por la cantidad pactada para ese mes.' }],
    notice: share < .8 ? `entrega/${deal.id}/${last.reason}/${share < .5 ? 'grave' : 'parcial'}` : undefined };
}

function tradeOpportunities(state: GameState, agreements: readonly Agreement[]) {
  const products = state.exchange!.products;
  const eligible = (product: string, partner: string, direction: TradeIntent['direction']) => {
    if (agreements.some(deal => deal.product === product && deal.partner === partner && deal.contract?.direction === direction)) return false;
    const actor = foreignExecutive(state.civic, partner)?.person;
    const term = suggestedSupplyTerm(state, partner, product, direction);
    return canRequestAppointmentWith(state, actor) && term && !internationalProblem(state, actor, term);
  };
  const score = (product: Product, partner: string, direction: TradeIntent['direction']) =>
    product.partners.find(flow => flow.partner === partner)?.[direction === 'importacion' ? 'imports' : 'exports'] ?? 0;
  type Route = { reading: TradeProductReading; partner: string; weight: number; main?: { partner: string; share: number }; shortage?: number };
  const supplies: Route[] = [], alternatives: Route[] = [], exports: Route[] = [];
  for (const product of products) {
    if (!product.unit && !product.goods) continue;
    const reading = tradeProductReading(state, product.id);
    if (!reading) continue;
    const dependence = reading.dependency ?? 0;
    const shortage = reading.demand ? (reading.deficit ?? 0) / reading.demand : 0;
    if (dependence >= .55 || shortage >= .04) {
      const providers = productMarkets(reading, 'importacion');
      const main = providers[0];
      for (const row of providers) {
        const weight = score(product, row.partner, 'importacion') * Math.max(dependence, shortage);
        if (dependence >= .65 || shortage >= .04) supplies.push({ reading, partner: row.partner, weight, shortage });
        if (main && main.partner !== row.partner && main.share >= .4) alternatives.push({
          reading, partner: row.partner, weight: weight * main.share, main, shortage,
        });
      }
    }
    if ((reading.exports ?? 0) > 0) {
      const fraction = Math.min(1, (reading.unused ?? 0) / reading.exports!);
      for (const row of productMarkets(reading, 'exportacion')) exports.push({
        reading, partner: row.partner, weight: score(product, row.partner, 'exportacion') * (1 + fraction),
      });
    }
  }
  const best = (rows: Route[], direction: TradeIntent['direction'], omitProduct?: string) => rows.sort((a, b) => b.weight - a.weight)
    .find(row => row.weight > 0 && row.reading.id !== omitProduct && eligible(row.reading.id, row.partner, direction));
  const alternative = best(alternatives, 'importacion');
  const supply = best(supplies, 'importacion', alternative?.reading.id);
  const exporting = best(exports, 'exportacion');
  const result: ForeignAdvice[] = [];
  for (const route of [supply, alternative]) {
    if (!route) continue;
    const { reading, partner, main, shortage } = route;
    const nation = state.nations[partner].name;
    const name = lowerName(reading.id);
    const id = `${main ? 'alternativa' : 'abastecimiento'}/${reading.id}/${partner}`;
    result.push({ id, country: partner, tone: main || shortage ? 'risk' : 'opportunity',
      title: main ? `Diversificar las compras de ${name} con ${nation}` : `Asegurar el suministro de ${name} con ${nation}`,
      text: main ? `${state.nations[main.partner].name} concentra buena parte de nuestras compras de ${name}. ${nation} también nos abastece. Propongo estudiar si podemos ampliar los envíos desde allí.`
        : `${shortage && shortage >= .04 ? `Parte de la demanda de ${name} quedó sin atender` : `Dependemos de las importaciones de ${name}`}. ${nation} ya nos vende este producto. Podemos explorar un contrato a plazo con su gobernante.`,
      action: { kind: 'product', id: reading.id, direction: 'importacion' },
      facts: [...(reading.dependency === undefined ? [] : [{ label: 'Dependencia exterior', value: reading.dependency * 100, unit: '%',
        explanation: `${reading.period}. Parte de la demanda atendida con compras a todos los proveedores extranjeros.` }]),
        ...(main ? [{ label: `Cuota de ${state.nations[main.partner].name}`, value: main.share * 100, unit: '%',
          explanation: `${reading.period}. Parte de las compras exteriores de este producto procedente del mayor proveedor.` }] : [])],
      notice: `${id}${main ? '/' + main.partner : ''}/${(shortage ?? 0) >= .04 ? 'escasez' : 'disponible'}` });
  }
  if (exporting) {
    const { reading, partner } = exporting;
    const nation = state.nations[partner].name;
    const id = `ventas/${reading.id}/${partner}`;
    const spare = (reading.unused ?? 0) > 0;
    const sales = reading.partners.find(row => row.partner === partner)!.exports * 1_000;
    result.push({ id, country: partner, tone: 'opportunity',
      title: `${spare ? 'Explorar nuevas ventas' : 'Consolidar ventas'} en ${nation} · ${reading.name}`,
      text: spare ? `El último balance registra oferta sin colocar y ventas de este producto a ${nation}. Podemos tantear si sus compradores aceptarían un contrato para parte del excedente.`
        : `Ya vendemos este producto a ${nation}. Un contrato a plazo permitiría dar continuidad a parte de esas ventas con cantidades y precios pactados.`,
      action: { kind: 'product', id: reading.id, direction: 'exportacion' },
      facts: [{ label: `Ventas a ${nation}`, value: sales, unit: 'M USD', explanation: `${reading.period}. Valor de las exportaciones de este producto a ese país.` },
        ...(spare ? [{ label: 'Oferta sin colocar', value: reading.unused!, unit: reading.unit ?? 'M USD de referencia',
          explanation: `${reading.period}. Oferta que sobró tras atender las ventas nacionales y las exportaciones.` }] : [])],
      notice: spare ? id + '/excedente' : id });
  }
  return result;
}

export function foreignRecommendations(state: GameState, limit = 3): ForeignAdvice[] {
  const { exchange, exterior } = state;
  if (!exchange || !exterior) return [];
  const open = exchange.agreements.filter(deal => openTradeAgreement(deal, state.currentDate));
  const interruption = contractWarning(state, open);
  const advice: ForeignAdvice[] = interruption ? [interruption] : [];
  if (!exchange.history.monthly.length) return advice;
  const interruptedId = interruption?.action.kind === 'agreement' ? interruption.action.id : undefined;
  const interruptedDeal = open.find(deal => deal.id === interruptedId);
  advice.push(...tradeOpportunities(state, open).filter(item => item.action.kind !== 'product'
    || !interruptedDeal || item.country !== interruptedDeal.partner || item.action.id !== interruptedDeal.product));

  const totals = new Map<string, number>();
  for (const product of exchange.products) for (const route of product.partners) {
    totals.set(route.partner, (totals.get(route.partner) ?? 0) + route.imports + route.exports);
  }
  const keyMarkets = [...totals].filter(([id, value]) => value > 0 && state.nations[id])
    .sort((a, b) => b[1] - a[1]).slice(0, 8);
  const strained = keyMarkets.find(([id]) => (bilateralRelation(state, id) ?? 50) < 45);
  if (strained) {
    const [country] = strained;
    const name = state.nations[country].name;
    const order = (['restablecer', 'explicaciones'] as const).find(action => !foreignActionForecast(state, country, action).problem);
    advice.splice(interruption ? 1 : 0, 0, { id: `relacion/${country}`, country, tone: 'risk',
      title: `Recomponer la relación con ${name}`,
      text: `${name} está entre nuestros principales socios comerciales y la relación es tensa. ${order === 'restablecer'
        ? 'Podemos plantearnos reanudar el trabajo de nuestra representación.' : order === 'explicaciones'
          ? 'Podemos pedir en privado que aclare las dificultades recientes.' : 'Conviene revisar qué ha cambiado y valorar si abrimos una vía de diálogo.'}`,
      action: { kind: 'relations', id: country, order }, notice: `relacion/${country}/${order ?? 'dialogo'}` });
  }
  const ally = keyMarkets.find(([id]) => {
    const actor = foreignExecutive(state.civic, id)?.person;
    return canRequestAppointmentWith(state, actor) && !internationalProblem(state, actor, { kind: 'international', partner: id, act: 'alianza', months: 60 });
  });
  if (ally) {
    const [country] = ally;
    const name = state.nations[country].name;
    const id = `alianza/${country}`;
    advice.push({ id, country, tone: 'opportunity', title: `Explorar una alianza con ${name}`,
      text: `${name} es un socio comercial importante y la relación ya permite plantear una alianza. Podemos incluirla en una reunión con su gobernante, que deberá decidir si le interesa.`,
      action: { kind: 'alliance', id: country }, notice: id });
  }
  if (exterior.paid.maintenance < .76) advice.push({ id: 'sedes', title: 'Revisar los fondos de las sedes', tone: 'risk',
    text: 'Los pagos del último balance quedaron por debajo de lo necesario para sostener las embajadas y los consulados.',
    action: { kind: 'maintenance' }, notice: 'sedes' });
  return advice.slice(0, limit);
}

/** Reuse the commercial calendar and recurrence dates, including after a message expires or is dismissed. */
export function foreignAdviceDispatch(state: GameState) {
  const { exchange, currentDate: date } = state;
  if (!date.endsWith('-01') || !exchange || exchange.history.monthly.at(-1)?.date !== date) return;
  const last = exchange.last[topic];
  if (last && addDays(last, 28) > date) return;
  const advice = foreignRecommendations(state, Infinity).find(item => item.notice && !exchange.last[`${topic}/${item.notice}`]);
  if (!advice) return;
  const reference = foreignAdviceReference(advice);
  const references: NewsReference[] = [reference, ...(advice.country ? [{ kind: 'nation' as const, id: advice.country }] : [])];
  const previous = Object.entries(exchange.last).filter(([key]) => key.startsWith(`${topic}/`)).sort((a, b) => b[1].localeCompare(a[1]));
  const dates = { ...exchange.last };
  for (const [key] of previous.slice(23)) delete dates[key];
  dates[topic] = date;
  dates[`${topic}/${advice.notice}`] = date;
  return { advice, topic, references, exchange: { ...exchange, last: dates } };
}
