import { addMonths } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { agreementLabels, blocked, evaluatePolicy, productName, suppliers } from '../exchange/policy';
import { routeProfile, usdPerEuro } from '../exchange/profiles';
import type { DeliveryTerms, TradeIntent } from '../exchange/types';
import { foreignExecutive } from '../foreignLeaders';
import { clamp, currentValue } from '../policies';
import { marketPrice } from '../resources/market';
import { resolveResourceProfile } from '../resources/model';
import { RESOURCES } from '../resources/catalog';
import type { Commodity } from '../resources/types';
import { personalRelationship } from '../socialInteractions';
import type { GameState, PoliticalContact } from '../types';
import { activeAgreement, bilateralRelation } from './relations';
import { outreachStrength } from './service';
import { inheritedAlliance } from './scenario';

export type DiplomaticAgreementKind = 'alianza' | 'cooperacion' | 'comercial' | 'representacion' | 'promocion-inversion';
export type InternationalTerms =
  | { kind: 'international'; partner: string; act: 'suministro'; product: string; delivery: DeliveryTerms; replaces?: string }
  | { kind: 'international'; partner: string; act: DiplomaticAgreementKind; months: number; replaces?: string }
  | { kind: 'international'; partner: string; act: 'terminacion'; agreementId: string }
  | { kind: 'international'; partner: string; act: 'declaracion' };

export type SupplyTerm = Extract<InternationalTerms, { act: 'suministro' }>;
export const ALLIANCE_MIN_RELATION = 72;

export function diplomaticMeetingPurpose(state: GameState, partner: string, intent?: TradeIntent) {
  const country = state.nations[partner]?.name;
  if (!country) return;
  const product = intent && productName(intent.product)?.toLocaleLowerCase('es');
  return product ? `Negociar la ${intent.direction === 'importacion' ? 'importación' : 'exportación'} de ${product} con ${country}`
    : `Negociar un acuerdo con ${country}`;
}

export const internationalLabel = (act: InternationalTerms['act']) => act === 'terminacion' ? 'Terminación de un acuerdo'
  : act === 'declaracion' ? 'Declaración de cooperación' : agreementLabels[act];

export function representedCountries(state: GameState, person: PoliticalContact) {
  return (person.foreignOffice?.offices ?? []).map(office => office.nationId).filter(id => id !== state.playerNationId
    && foreignExecutive(state.civic, id)?.person.id === person.id);
}

export function productUnit(id: string) {
  return id === 'electricidad' ? 'MWh' : RESOURCES[id as keyof typeof RESOURCES]?.unit;
}

export function contractBenchmark(state: GameState, id: string, side: DeliveryTerms['direction']) {
  const product = state.exchange?.products.find(item => item.id === id);
  if (!productUnit(id)) return 1;
  return (product ? side === 'importacion' ? product.price : product.sale : marketPrice(id as Commodity)) * usdPerEuro;
}

export function referenceContractVolume(state: GameState, partner: string, id: string, side: DeliveryTerms['direction']) {
  const input = side === 'importacion';
  const product = state.exchange?.products.find(row => row.id === id);
  const route = product?.partners.find(flow => flow.partner === partner);
  const foreign = state.exchange?.abroad[partner];
  const nation = state.nations[partner];
  if (!foreign || !nation?.population) return 0;
  if (id.startsWith('act/')) {
    const activity = ACTIVITY_BY_ID[id.slice(4)];
    if (!activity || !product?.goods || input && nation.technology < activity.minTechnology) return 0;
    const previous = route ? (input ? route.imports : route.exports) * 1_000 : 0;
    const base = input ? product.goods.imported + product.goods.consumption * .08 : product.goods.exported + product.goods.unsold;
    return Math.max(previous, Math.min(base, nation.gdp * .002) * Math.max(.02, foreign.capacity[activity.sector] / 450) * 1_000);
  }
  const resource = state.territorialEconomy?.resources;
  const base = resource && resolveResourceProfile(resource)?.market[id as Commodity];
  if (!base) return 0;
  const origins = suppliers(state, id);
  if ((id === 'electricidad' || input) && origins && !origins.includes(partner)) return 0;
  const last = input ? route?.bought : route?.sold;
  return last || (input ? base.annualImports : base.annualExports) / 12
    * clamp((foreign.logistics / 100) * (input ? foreign.resources / 100 : .6) / Math.max(2, origins?.length ?? 4), 0, .35);
}

export function suggestedSupplyTerm(state: GameState, partner: string, product: string, direction: DeliveryTerms['direction']): SupplyTerm | undefined {
  const reference = referenceContractVolume(state, partner, product, direction);
  if (reference <= 0) return;
  const quantity = Math.min(reference, Math.max(.001, Math.round(reference * 25) / 100));
  return { kind: 'international', partner, act: 'suministro', product,
    delivery: { direction, quantity, price: { mode: 'mercado' }, months: 12 } };
}

export function agreementsWith(state: GameState, nationId: string) {
  const inherited = inheritedAlliance(state, nationId);
  return [...(inherited ? [inherited] : []), ...(state.exchange?.agreements ?? []).filter(deal => deal.partner === nationId && !deal.inherited)];
}

export function activeCooperation(state: GameState, nationId: string) {
  return agreementsWith(state, nationId).some(deal => deal.kind === 'cooperacion' && activeAgreement(deal, state.currentDate));
}

export function internationalProblem(state: GameState, person: PoliticalContact, term: InternationalTerms) {
  if (!canTakeDirectExecutiveDecision(state) || !state.exchange) return 'Se necesita autoridad ejecutiva para firmar en nombre del Estado.';
  const { partner } = term;
  if (!representedCountries(state, person).includes(partner)) return 'La otra parte ya no tiene autoridad para comprometer a ese país.';
  const relation = bilateralRelation(state, partner);
  if (relation === undefined) return 'No hay una relación diplomática registrada con este país.';
  const existing = agreementsWith(state, partner).filter(deal => deal.accepted && !deal.cancelled && deal.end > state.currentDate);
  if (term.act === 'terminacion') return existing.some(deal => deal.id === term.agreementId && deal.signedBy && !deal.inherited)
    ? undefined : 'El acuerdo ya no puede terminarse por esta vía.';
  if (term.act === 'declaracion') {
    if (state.constitution.provisions.expresion === 'controlada') return 'Las reglas vigentes impiden este pronunciamiento público.';
    const since = state.exchange.last[`declaracion-exterior/${partner}`];
    return since && addMonths(since, 3) > state.currentDate ? 'Ya hubo una declaración de cooperación reciente con este país.' : undefined;
  }
  if (term.act === 'suministro') {
    const { delivery, product, replaces } = term;
    if (state.constitution.provisions['libertad-empresa'] === 'prohibida' || state.constitution.provisions['propiedad-privada'] === 'colectiva')
      return 'Las disposiciones vigentes impiden realizar este contrato entre empresas.';
    if (blocked(state, partner, product)) return 'Una restricción comercial impide el intercambio de este producto.';
    if (!['importacion', 'exportacion'].includes(delivery.direction) || !Number.isInteger(delivery.months) || delivery.months < 3 || delivery.months > 60
      || ![1, 2, 3].includes(delivery.startsIn ?? 1) || !Number.isFinite(delivery.quantity) || delivery.quantity <= 0)
      return 'Indica una cantidad positiva y un plazo de entre 3 y 60 meses.';
    const reference = referenceContractVolume(state, partner, product, delivery.direction);
    if (!reference) return 'El motor comercial no acredita una ruta y capacidad para este intercambio.';
    if (delivery.quantity > reference * 3) return 'La cantidad supera el margen de la capacidad comercial de esta ruta.';
    const benchmark = contractBenchmark(state, product, delivery.direction);
    if (delivery.price.mode === 'fijo' && (!Number.isFinite(delivery.price.usd) || delivery.price.usd < benchmark * .15 || delivery.price.usd > benchmark * 4))
      return 'El precio fijo debe ser positivo y estar dentro del margen admitido para este producto.';
    if (delivery.price.mode !== 'fijo' && delivery.price.mode !== 'mercado') return 'Selecciona una modalidad de precio.';
    const prior = existing.find(deal => deal.id === replaces);
    if (replaces && (!prior?.contract || prior.product !== product || prior.contract.direction !== delivery.direction
      || existing.some(deal => deal.replaces === replaces))) return 'El contrato de origen ya no admite esta revisión.';
    return;
  }
  if (!['alianza', 'cooperacion', 'comercial', 'representacion', 'promocion-inversion'].includes(term.act)) return 'Esta actuación no está disponible.';
  if (!Number.isInteger(term.months) || term.months < 12 || term.months > 120) return 'Elige una duración de entre uno y diez años.';
  const prior = term.replaces && existing.find(deal => deal.id === term.replaces && deal.signedBy && deal.kind === term.act);
  if (term.replaces && (!prior || existing.some(deal => deal.replaces === term.replaces))) return 'El acuerdo de origen ya no admite esta revisión.';
  if (existing.some(deal => deal.kind === term.act && deal !== prior)) return 'Ya hay otro compromiso de este tipo con el mismo país.';
  const minimum = term.act === 'alianza' ? ALLIANCE_MIN_RELATION : term.act === 'representacion' ? 47 : 40;
  if (relation < minimum) return `La relación debe alcanzar al menos ${minimum} puntos para negociar este acuerdo.`;
  if (term.act === 'comercial') {
    const policy = evaluatePolicy(prior ? { ...state, exchange: { ...state.exchange, agreements: state.exchange.agreements.filter(deal => deal !== prior) } }
      : state, { kind: 'comercial', product: '*', partner });
    if (policy.error || !policy.accepted) return policy.error ?? 'La propuesta comercial carece de respaldo conforme a las competencias vigentes.';
  }
  if (term.act === 'alianza' && currentValue(state.civic, 'mandato-acuerdos') < 1)
    return 'La ley vigente no delega en el Gobierno la firma de nuevas alianzas.';
}

export function internationalScore(state: GameState, person: PoliticalContact, term: InternationalTerms) {
  const relation = bilateralRelation(state, term.partner) ?? 50;
  const trust = personalRelationship(state, person).value;
  const economy = state.nations[term.partner];
  const near = routeProfile(state.playerNationId).nearby.split(' ').includes(term.partner);
  const crisis = state.exchange?.shocks.filter(shock => shock.target === term.partner && ['crisis', 'interrupcion', 'restriccion'].includes(shock.kind))
    .reduce((sum, shock) => sum + shock.intensity, 0) ?? 0;
  const preparation = outreachStrength(state, term.partner, 'preparacion') * 12;
  const monitoring = term.act === 'suministro' && term.replaces ? outreachStrength(state, term.partner, 'seguimiento') * 8 : 0;
  const starting = 42 + (relation - 50) * .68 + (trust - 50) * .23 + (economy.stability - 60) * .12
    + preparation + monitoring + (near ? 4 : 0) - crisis * 25;
  if (term.act === 'suministro') {
    const ratio = term.delivery.quantity / Math.max(.001, referenceContractVolume(state, term.partner, term.product, term.delivery.direction));
    const margin = term.delivery.price.mode === 'mercado' ? 0 : (term.delivery.price.usd / contractBenchmark(state, term.product, term.delivery.direction) - 1)
      * (term.delivery.direction === 'importacion' ? 1 : -1);
    return clamp(starting + 18 - 12 * ratio + clamp(margin * 28, -45, 28) - (term.delivery.months - 12) * .13, 2, 97);
  }
  const context = term.act === 'alianza' ? -9 : term.act === 'terminacion' ? 52 - relation : term.act === 'declaracion' ? 9 : 12;
  return clamp(starting + context, 2, 96);
}
