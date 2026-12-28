import { addMonths, formatCalendarDateLong } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { publishEndorsement } from '../endorsements';
import { agreementLabels, evaluatePolicy, productName } from '../exchange/policy';
import type { Agreement } from '../exchange/types';
import { addNews, nationalNews } from '../news';
import { clamp } from '../policies';
import { announcePublicRepercussion } from '../repercussions';
import type { GameState, NewsReference, PoliticalContact } from '../types';
import { internationalProblem, type InternationalTerms } from './agreements';
import { changeBilateralRelation } from './relations';

const link = (id: string): NewsReference => ({ kind: 'trade-agreement', id });
const referencesFor = (partner: string, id?: string): NewsReference[] =>
  [{ kind: 'nation', id: partner }, ...(id ? [link(id)] : []), { kind: 'ministry-tab', id: `exteriores/diplomacia/${partner}` }];

function tradeLink(state: GameState, partner: string) {
  const exposure = state.exchange?.products.reduce((sum, product) => sum + product.partners
    .filter(route => route.partner === partner).reduce((total, route) => total + route.imports + route.exports, 0), 0) ?? 0;
  return clamp(Math.log1p(exposure * 3) / 3.5, 0, 1);
}

export function terminateInternational(state: GameState, id: string, mode: 'unilateral' | 'mutua') {
  const agreement = state.exchange?.agreements.find(deal => deal.id === id);
  if (!agreement?.signedBy || agreement.inherited || agreement.cancelled || agreement.end <= state.currentDate
    || !canTakeDirectExecutiveDecision(state)) return state;
  const exchange = state.exchange!;
  const agreements = exchange.agreements.map(deal => deal === agreement ? { ...deal, cancelled: state.currentDate, termination: mode } : deal);
  const next = changeBilateralRelation({ ...state, exchange: { ...exchange, agreements } }, agreement.partner,
    mode === 'mutua' ? -.6 : agreement.kind === 'alianza' ? -6 : -2.6, mode === 'mutua' ? 'Terminación de mutuo acuerdo' : 'Retirada unilateral del acuerdo', 'acuerdo');
  const nation = state.nations[agreement.partner].name;
  const title = `${mode === 'mutua' ? 'Termina de mutuo acuerdo el' : 'El Gobierno pone fin al'} ${agreementLabels[agreement.kind].toLocaleLowerCase('es')} con ${nation}`;
  return announcePublicRepercussion(next, { id: `${id}/terminacion`, title, kind: 'declaracion', references: referencesFor(agreement.partner, id),
    coverage: { headline: title, summary: mode === 'mutua' ? 'Los dos gobiernos han aceptado la terminación. Los demás acuerdos conservan su vigencia.'
      : 'La decisión pone fin a este compromiso. Los demás acuerdos entre ambos países conservan sus condiciones.', category: 'diplomacia' },
    changes: agreement.kind === 'alianza' ? [{ issue: 'exteriores', attention: 1.5, satisfaction: mode === 'mutua' ? -.4 : -1.6 }] : [] });
}

export function signInternational(state: GameState, person: PoliticalContact, term: InternationalTerms, negotiation: string): {
  state: GameState; reference?: NewsReference;
} {
  if (internationalProblem(state, person, term)) return { state };
  const exchange = state.exchange!;
  const date = state.currentDate;
  const { partner, act } = term;
  const nation = state.nations[partner].name;
  if (act === 'terminacion') return { state: terminateInternational(state, term.agreementId, 'mutua'), reference: link(term.agreementId) };
  if (act === 'declaracion') {
    const key = `declaracion-exterior/${partner}`;
    const id = `interlocucion-acuerdo/${negotiation}/${key}`;
    const next = changeBilateralRelation({ ...state, exchange: { ...exchange, last: { ...exchange.last, [key]: date } } }, partner, 1.25, 'Declaración pública de cooperación', 'acuerdo');
    const recent = Object.entries(exchange.last).filter(([subject, since]) => subject.startsWith('declaracion-exterior/') && addMonths(since, 4) > date).length;
    const weight = tradeLink(state, partner);
    return { state: publishEndorsement(next, person, state.constitution.playerPersonId, {
      id: key, ministryId: 'exteriores', title: `La cooperación entre ${state.nations[state.playerNationId].name} y ${nation}`,
      issue: 'exteriores', summary: 'El otro Gobierno expresa su disposición a seguir colaborando.',
      priority: 40 + 32 * weight, references: referencesFor(partner),
    }, id, weight, recent, undefined, .25 + .46 * weight) };
  }
  const joint = act === 'comercial' && evaluatePolicy(state, { kind: 'comercial', partner, product: '*' }).joint;
  const effective = act === 'alianza' || act === 'representacion' ? date : addMonths(date.slice(0, 7) + '-01', act === 'suministro'
    ? term.delivery.startsIn ?? 1 : joint ? 3 : 1);
  const end = addMonths(effective, act === 'suministro' ? term.delivery.months : term.months);
  const replaces = term.replaces;
  const id = `${negotiation}/${act}${act === 'suministro' ? `/${term.product}/${term.delivery.direction}${term.replaces ? `/${exchange.agreements.length}` : ''}` : ''}`;
  if (exchange.agreements.some(deal => deal.id === id)) return { state };
  const product = act === 'suministro' ? term.product : '*';
  const agreement: Agreement = { id, kind: act, partner, product, announced: date, effective, end, accepted: true, joint,
    reason: act === 'suministro' ? 'El contrato se liquidará cada mes según las entregas que puedan realizarse.'
      : act === 'representacion' ? 'El país receptor autoriza la apertura o ampliación de la representación.' : 'Las dos partes han dado su consentimiento.',
    signedBy: { domestic: state.constitution.playerPersonId, foreign: person.id, negotiation },
    ...(act === 'suministro' && { contract: term.delivery }), ...(replaces && { replaces }) };
  const current = replaces && effective === date ? exchange.agreements.map(deal => deal.id === replaces
    ? { ...deal, cancelled: date, termination: 'renovacion' as const } : deal) : exchange.agreements;
  const next = changeBilateralRelation({ ...state, exchange: { ...exchange, agreements: [...current, agreement] } }, partner,
    replaces ? .35 : act === 'alianza' ? 3.2 : act === 'suministro' ? .35 : 1.4, replaces ? 'Revisión de las condiciones de un acuerdo' : agreementLabels[act], 'acuerdo');
  const title = replaces ? `El Gobierno revisa las condiciones de un acuerdo con ${nation}`
    : act === 'suministro' ? `Se firma un contrato de ${productName(product)?.toLocaleLowerCase('es')} con ${nation}`
    : act === 'representacion' ? `${nation} autoriza las obras de representación diplomática`
      : `El Gobierno firma un ${agreementLabels[act].toLocaleLowerCase('es')} con ${nation}`;
  const summary = `${agreement.reason} ${effective === date ? 'Entra en vigor hoy.' : `Entrará en vigor el ${formatCalendarDateLong(effective)}.`}`;
  const references = [...referencesFor(partner, id), { kind: 'person' as const, id: person.id }];
  const updated = act === 'alianza' && !replaces ? announcePublicRepercussion(next, { id: `${id}/firma`, title, kind: 'declaracion', references,
    coverage: { headline: title, summary, category: 'diplomacia' }, changes: [{ issue: 'exteriores', attention: 1 + tradeLink(state, partner) * 2,
      satisfaction: tradeLink(state, partner) * 1.25 }] })
    : addNews(next, [nationalNews(next, { id: `${id}/firma`, headline: title, summary, category: 'diplomacia', references })]);
  return { state: updated, reference: link(id) };
}

export function renewInternationalObligations(state: GameState) {
  if (!state.exchange) return state;
  const { currentDate: date, exchange } = state;
  const replacements = new Map(exchange.agreements.filter(deal => deal.replaces && deal.accepted && !deal.cancelled && deal.effective <= date)
    .map(deal => [deal.replaces, deal.effective]));
  const replaced = exchange.agreements.filter(deal => !deal.cancelled && replacements.has(deal.id));
  let next = replaced.length ? { ...state, exchange: { ...exchange, agreements: exchange.agreements.map(deal => replaced.includes(deal)
    ? { ...deal, cancelled: replacements.get(deal.id)!, termination: 'renovacion' as const } : deal) } } : state;
  for (const deal of exchange.agreements) {
    if (!deal.signedBy || deal.cancelled || replacements.has(deal.id) || deal.end !== date) continue;
    const title = `Vence el ${agreementLabels[deal.kind].toLocaleLowerCase('es')} con ${state.nations[deal.partner].name}`;
    next = addNews(next, [nationalNews(next, { id: `${deal.id}/vencimiento`, headline: title, category: 'diplomacia', references: referencesFor(deal.partner, deal.id),
      summary: 'El acuerdo ha llegado a la fecha pactada. Sus condiciones y resultados siguen disponibles en el expediente.' })]);
  }
  return next;
}
