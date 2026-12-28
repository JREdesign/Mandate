import { offerInstitutionalAppointment } from '../appointments';
import { addMonths } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { blocked, productName } from '../exchange/policy';
import { foreignExecutive } from '../foreignLeaders';
import type { GameState, NewsReference } from '../types';
import { internationalProblem, referenceContractVolume, type InternationalTerms } from './agreements';
import { activeAgreement, bilateralRelation } from './relations';
import { outreachStrength } from './service';

type Occasion = {
  country: string; weight: number; title: string; body: string; agreement?: string; terms?: InternationalTerms;
};

function contractOccasions(state: GameState): Occasion[] {
  const { currentDate: date, exchange } = state;
  return exchange!.agreements.flatMap(deal => {
    if (!deal.contract || !activeAgreement(deal, date) || exchange!.agreements.some(next => next.replaces === deal.id && !next.cancelled)) return [];
    const last = deal.deliveries?.at(-1);
    const short = last?.reason && last.quantity < deal.contract.quantity * .8;
    const expiring = deal.end <= addMonths(date, 4);
    if (!short && !expiring) return [];
    const product = productName(deal.product)?.toLocaleLowerCase('es') ?? 'el producto acordado';
    const feasible = referenceContractVolume(state, deal.partner, deal.product, deal.contract.direction);
    const quantity = Math.min(deal.contract.quantity, feasible, short ? (last.quantity || feasible) * .85 : Infinity);
    return [{
      country: deal.partner, weight: short ? 130 : 110, agreement: deal.id,
      title: short ? `Una reunión sobre las entregas de ${product}` : `Una propuesta para renovar el suministro de ${product}`,
      body: short ? 'El último mes quedaron entregas pendientes. Me gustaría que habláramos de las dificultades y acordáramos un volumen que ambas partes puedan sostener.'
        : 'El contrato vence en los próximos meses. ¿Podríamos reunirnos para revisar las condiciones antes de esa fecha?',
      ...(quantity > 0 && !blocked(state, deal.partner, deal.product) && { terms: {
        kind: 'international', partner: deal.partner, act: 'suministro', product: deal.product, replaces: deal.id,
        delivery: { ...deal.contract, quantity, price: { mode: 'mercado' }, startsIn: short ? 1 : 3 },
      } }),
    } satisfies Occasion];
  });
}

function tradeOccasions(state: GameState): Occasion[] {
  const opportunities: Occasion[] = [];
  for (const product of state.exchange!.products) {
    if (!product.unit || product.dependence < .45) continue;
    for (const route of product.partners) {
      if (route.imports < .025 || !route.bought || (bilateralRelation(state, route.partner) ?? 0) < 60
        || blocked(state, route.partner, product.id) || !outreachStrength(state, route.partner, 'suministro')
        || state.exchange!.agreements.some(deal => deal.partner === route.partner && deal.product === product.id && deal.contract
          && deal.accepted && !deal.cancelled && deal.end > state.currentDate)) continue;
      const name = productName(product.id)?.toLocaleLowerCase('es');
      opportunities.push({ country: route.partner, weight: 55 + Math.min(20, route.imports * 55),
        title: `Interés en un contrato de ${name}`,
        body: `Nuestros proveedores ya abastecen parte de su mercado de ${name}. El trabajo de su enviado nos ha permitido preparar una oferta de entregas regulares. Podemos hablar de ella en una reunión.`,
        terms: { kind: 'international', partner: route.partner, act: 'suministro', product: product.id,
          delivery: { direction: 'importacion', quantity: route.bought * .24, price: { mode: 'mercado' }, months: 12, startsIn: 1 } },
      });
    }
  }
  return opportunities;
}

export function foreignInitiatives(state: GameState) {
  const { currentDate: date, exchange } = state;
  if (!exchange || !state.exterior || !date.endsWith('-01') || !canTakeDirectExecutiveDecision(state) || state.campaignEnd) return state;
  const last = exchange.last['iniciativa-diplomatica'];
  if (last && addMonths(last, 3) > date) return state;
  const restrictions = exchange.agreements.filter(deal => deal.kind === 'embargo' && activeAgreement(deal, date)
    && addMonths(deal.effective, 2) > date && (bilateralRelation(state, deal.partner) ?? 100) < 50);
  const occasions: Occasion[] = [...contractOccasions(state), ...tradeOccasions(state), ...restrictions.map(deal => ({
    country: deal.partner, agreement: deal.id, weight: 95, title: 'Petición de reunión sobre la restricción comercial',
    body: 'La restricción comercial que acaba de entrar en vigor afecta a nuestras empresas. Queremos que nos explique las razones y valorar las condiciones en las que podría revisarse.',
  }))];
  for (const occasion of occasions.sort((a, b) => b.weight - a.weight || a.country.localeCompare(b.country))) {
    const key = `iniciativa-diplomatica/${occasion.country}`;
    if (exchange.last[key] && addMonths(exchange.last[key], 9) > date) continue;
    const leader = foreignExecutive(state.civic, occasion.country)?.person;
    if (!leader) continue;
    const terms = occasion.terms && !internationalProblem(state, leader, occasion.terms) ? occasion.terms : undefined;
    const references: NewsReference[] = [{ kind: 'nation', id: occasion.country }, { kind: 'ministry-tab', id: `exteriores/diplomacia/${occasion.country}` }];
    if (occasion.agreement) references.push({ kind: 'trade-agreement', id: occasion.agreement });
    const offered = offerInstitutionalAppointment(state, leader, { title: occasion.title,
      body: occasion.terms && !terms ? `${occasion.body.split('. ')[0]}. ¿Podríamos reunirnos para buscar una salida?` : occasion.body, references, terms });
    if (offered !== state) return { ...offered, exchange: { ...exchange, last: { ...exchange.last, 'iniciativa-diplomatica': date, [key]: date } } };
  }
  return state;
}
