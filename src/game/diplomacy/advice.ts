import { canRequestAppointmentWith } from '../appointments';
import { productName } from '../exchange/policy';
import { foreignExecutive } from '../foreignLeaders';
import type { GameState } from '../types';
import { internationalProblem, suggestedSupplyTerm } from './agreements';
import { activeAgreement, bilateralRelation } from './relations';

export type ForeignAdvice = {
  country?: string; title: string; text: string;
  action: { kind: 'product'; id: string } | { kind: 'agreement'; id: string } | { kind: 'relations'; id: string } | { kind: 'maintenance' };
};

export function foreignRecommendations(state: GameState): ForeignAdvice[] {
  const { exchange, exterior } = state;
  if (!exchange || !exterior) return [];
  const advice: ForeignAdvice[] = [];
  const active = exchange.agreements.filter(deal => activeAgreement(deal, state.currentDate));
  const interrupted = active.find(deal => deal.contract && deal.deliveries?.at(-1)?.reason && state.nations[deal.partner]);
  if (interrupted) advice.push({ country: interrupted.partner, title: 'Revisar un contrato con entregas incompletas',
    text: 'Las últimas entregas quedaron por debajo de lo pactado. Conviene consultar el expediente y decidir si hacen falta otras condiciones.',
    action: { kind: 'agreement', id: interrupted.id } });

  if (!exchange.history.monthly.length) return advice;
  const supply = exchange.products.flatMap(product => product.unit && product.dependence >= .65 && product.id !== interrupted?.product
    ? product.partners.filter(route => (route.bought ?? 0) > 0).map(route => ({ product: product.id, country: route.partner,
      importance: route.imports * product.dependence })) : []).sort((a, b) => b.importance - a.importance).find(row => {
    if (active.some(deal => deal.product === row.product && deal.partner === row.country && deal.contract?.direction === 'importacion')) return false;
    const actor = foreignExecutive(state.civic, row.country)?.person;
    const offer = suggestedSupplyTerm(state, row.country, row.product, 'importacion');
    return canRequestAppointmentWith(state, actor) && offer && !internationalProblem(state, actor, offer);
  });
  if (supply) advice.push({ country: supply.country, title: `Asegurar el suministro de ${productName(supply.product)?.toLocaleLowerCase('es')}`,
    text: 'Las importaciones cubren buena parte de lo que utilizamos. Este país ya nos abastece y podemos estudiar un contrato a plazo con él.',
    action: { kind: 'product', id: supply.product } });

  const partners = new Map<string, number>();
  for (const product of exchange.products) for (const route of product.partners) {
    partners.set(route.partner, (partners.get(route.partner) ?? 0) + route.imports + route.exports);
  }
  const keyMarkets = [...partners].filter(([, value]) => value > 0).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const strained = keyMarkets.find(([id]) => (bilateralRelation(state, id) ?? 50) < 45 && !advice.some(row => row.country === id));
  const ally = !strained && keyMarkets.find(([id]) => {
    const actor = foreignExecutive(state.civic, id)?.person;
    return canRequestAppointmentWith(state, actor) && !advice.some(row => row.country === id)
      && !internationalProblem(state, actor, { kind: 'international', partner: id, act: 'alianza', months: 60 });
  });
  if (strained) advice.push({ country: strained[0], title: 'Recomponer la relación con un socio comercial',
    text: 'Está entre nuestros principales socios comerciales y la relación atraviesa un momento delicado. Podemos revisar sus causas y decidir qué vía de diálogo conviene abrir.',
    action: { kind: 'relations', id: strained[0] } });
  if (ally) advice.push({ country: ally[0], title: 'Explorar una alianza bilateral',
    text: 'Tenemos una buena relación y un intercambio importante. Hay margen para plantear una alianza en una reunión con su gobernante.',
    action: { kind: 'relations', id: ally[0] } });
  if (exterior.paid.maintenance < .76) advice.push({ title: 'Revisar los fondos de las sedes',
    text: 'Los pagos del último balance quedaron por debajo de lo necesario para sostener las embajadas y los consulados.', action: { kind: 'maintenance' } });
  return advice.slice(0, 3);
}
