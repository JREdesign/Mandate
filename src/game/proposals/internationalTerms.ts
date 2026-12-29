import { agreementsWith, contractBenchmark, internationalLabel, internationalProblem, internationalScore, productUnit,
  representedCountries, suggestedSupplyTerm, type DiplomaticAgreementKind, type InternationalTerms } from '../diplomacy/agreements';
import { signInternational } from '../diplomacy/treaties';
import { agreementLabels, productName } from '../exchange/policy';
import { relationshipOwner } from '../relationships';
import { resolveResourceProfile } from '../resources/model';
import type { GameState } from '../types';
import type { OperatingFamily } from './catalog';
import type { ProposalSide } from './model';

const treatyKinds: DiplomaticAgreementKind[] = ['alianza', 'cooperacion', 'comercial', 'representacion', 'promocion-inversion'];
const number = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 2 });

export function internationalSubject(item: InternationalTerms) {
  return item.act === 'suministro' ? `${item.partner}/${item.product}/${item.delivery.direction}${item.replaces ? `/revision/${item.replaces}` : ''}`
    : item.act === 'terminacion' ? `${item.partner}/${item.agreementId}`
      : `${item.partner}/${item.act}${'replaces' in item && item.replaces ? `/revision/${item.replaces}` : ''}`;
}

export function internationalCategory(state: GameState, item: InternationalTerms): 'diplomacy' | 'trade' {
  const act = item.act === 'terminacion' ? state.exchange?.agreements.find(deal => deal.id === item.agreementId)?.kind : item.act;
  return act === 'suministro' || act === 'comercial' || act === 'promocion-inversion' ? 'trade' : 'diplomacy';
}

function existingTreaties(state: GameState, partner: string) {
  return agreementsWith(state, partner).filter(deal => deal.signedBy && !deal.cancelled && deal.end > state.currentDate);
}

export function diplomaticTerms(state: GameState, partner: string, side: ProposalSide = 'requested'): InternationalTerms[] {
  const terms: InternationalTerms[] = treatyKinds.map(act => ({ kind: 'international', partner, act, months: act === 'alianza' ? 60 : 36 }));
  if (side !== 'requested') return terms;
  terms.push({ kind: 'international', partner, act: 'declaracion' });
  for (const deal of existingTreaties(state, partner)) {
    terms.push({ kind: 'international', partner, act: 'terminacion', agreementId: deal.id });
    const act = treatyKinds.find(kind => kind === deal.kind);
    if (act) terms.push({ kind: 'international', partner, act, months: act === 'alianza' ? 60 : 36, replaces: deal.id });
  }
  return terms;
}

export const international: OperatingFamily<'international'> = {
  label: 'Acuerdo internacional', side: 'requested', bilateral: true,
  options: ({ state, person }, _source, side = 'requested') => representedCountries(state, person).flatMap(partner => {
    const direction = side === 'offered' ? 'exportacion' : 'importacion';
    const resource = state.territorialEconomy?.resources;
    const physical = resource ? Object.keys(resolveResourceProfile(resource)?.market ?? {}) : [];
    const goods = (state.exchange?.products ?? []).filter(product => product.goods).map(product => product.id);
    const supplies = [...physical, ...goods].flatMap(product => suggestedSupplyTerm(state, partner, product, direction) ?? []);
    const renewals = existingTreaties(state, partner).flatMap<InternationalTerms>(deal => deal.contract?.direction === direction
      ? [{ kind: 'international', partner, act: 'suministro', product: deal.product, delivery: { ...deal.contract }, replaces: deal.id }] : []);
    return [...diplomaticTerms(state, partner, side), ...supplies, ...renewals];
  }),
  card: ({ state }, item) => {
    const country = state.nations[item.partner]?.name;
    const core = { category: internationalCategory(state, item) === 'trade' ? 'Acuerdo comercial' : 'Diplomacia', ministryId: 'exteriores' as const };
    if (item.act === 'suministro') {
      const { quantity, months, price, direction } = item.delivery;
      const unit = productUnit(item.product);
      return { ...core, title: `${item.replaces ? 'Renegociar' : direction === 'importacion' ? 'Importar' : 'Exportar'} ${productName(item.product)?.toLocaleLowerCase('es') ?? 'el producto'}`,
        amount: `${number(quantity)} ${unit ?? 'M USD a precios de 2027'} al mes`,
        detail: `${country} · ${months} meses · ${price.mode === 'mercado' ? 'Precio de mercado' : unit ? `${number(price.usd)} USD por ${unit}` : `Precio pactado de ${number(price.usd)} USD por dólar de referencia`}`,
        explanation: 'Ambos Estados acuerdan las condiciones para el comercio entre sus empresas. Se liquidarán las entregas efectivas según la capacidad, la demanda y las restricciones de la ruta.' };
    }
    if (item.act === 'terminacion') {
      const deal = state.exchange?.agreements.find(row => row.id === item.agreementId);
      const contract = deal?.contract && productName(deal.product)?.toLocaleLowerCase('es');
      return { ...core, title: contract ? `Terminar el contrato de ${contract}` : `Terminar ${deal ? agreementLabels[deal.kind].toLocaleLowerCase('es') : 'el acuerdo'}`, detail: country,
        explanation: 'La terminación requiere el consentimiento de ambos gobiernos y solo afecta al expediente seleccionado.' };
    }
    return { ...core, title: 'replaces' in item && item.replaces ? `Revisar «${internationalLabel(item.act)}»` : internationalLabel(item.act),
      detail: item.act === 'declaracion' ? country : `${country} · ${item.months} meses`,
      explanation: item.act === 'alianza' ? 'Formaliza la condición de aliado mientras el tratado esté vigente y facilita la cooperación política.'
        : item.act === 'representacion' ? 'El país receptor autoriza la apertura o ampliación de embajadas y consulados durante la vigencia del acuerdo.'
          : item.act === 'declaracion' ? 'La otra parte hace pública su voluntad de cooperar. La repercusión depende del peso de ese país y de la novedad de la declaración.'
            : 'Requiere el consentimiento de los dos Estados y se ejecuta mediante las capacidades y competencias actualmente disponibles.' };
  },
  unavailable: ({ state, person }, item, _source, side) => item.act === 'suministro' && side
    && (item.delivery.direction === 'importacion') !== (side === 'requested')
    ? 'La condición debe quedar en la columna del país proveedor.' : internationalProblem(state, person, item),
  score: ({ state, person }, item) => internationalScore(state, person, item),
  alternatives: ({ state }, item) => {
    if (item.act !== 'suministro') return [];
    const { delivery } = item;
    const benchmark = contractBenchmark(state, item.product, delivery.direction);
    const price = delivery.price.mode === 'fijo' ? delivery.price.usd : benchmark;
    const quantity = Math.max(.001, Math.round(delivery.quantity * 700) / 1_000);
    const revisedPrice = { mode: 'fijo' as const, usd: Math.round(price * (delivery.direction === 'importacion' ? 1.18 : .82) * 100) / 100 };
    const months = Math.max(3, Math.round(delivery.months / 2));
    const secondChange = months < delivery.months ? { months } : { quantity };
    return [
      { ...item, delivery: { ...delivery, quantity } },
      { ...item, delivery: { ...delivery, price: revisedPrice } },
      { ...item, delivery: { ...delivery, months } },
      { ...item, delivery: { ...delivery, price: revisedPrice, ...secondChange } },
    ];
  },
  scope: ({ state, person }) => relationshipOwner(state.civic, person), goal: internationalSubject,
  execute: ({ state, person }, item, id) => signInternational(state, person, item, id),
};
