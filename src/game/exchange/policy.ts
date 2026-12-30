import { clamp, currentValue, round1, taxActive } from '../policies';
import { addDays, addMonths } from '../calendar';
import { formatSpanishDateLong } from '../concepts';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { activeAgreement, bilateralImpact, bilateralRelation, changeBilateralRelation } from '../diplomacy/relations';
import { foreignExecutive } from '../foreignLeaders';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { addNews, nationalNews, newsOutlet } from '../news';
import { scheduleRepercussion } from '../repercussions';
import { RESOURCES } from '../resources/catalog';
import type { GameState, NewsReference } from '../types';
import { union, resourceOrigins, routeProfile } from './profiles';
import { productName } from './catalog';
import type { Agreement, AgreementKind, PolicyKind, Proposal } from './types';
import { shock } from './world';

export const policyLabels: Record<PolicyKind, string> = { comercial: 'Acuerdo comercial', suministro: 'Acuerdo de suministro',
  arancel: 'Arancel', embargo: 'Embargo comercial' };
export const agreementLabels: Record<AgreementKind, string> = { ...policyLabels, alianza: 'Tratado de alianza',
  cooperacion: 'Acuerdo de cooperación', representacion: 'Apertura y ampliación de embajadas y consulados', 'promocion-inversion': 'Acuerdo de promoción de inversiones' };
export const isTradePolicy = (kind: AgreementKind): kind is PolicyKind => Object.hasOwn(policyLabels, kind);
export const isSanction = (kind: AgreementKind) => kind === 'embargo' || kind === 'arancel';
const embargoEffect = 'El embargo suspende el comercio de los productos incluidos mientras esté vigente.';
const europeanApproval = 'La medida cuenta con el respaldo europeo. ';

export function tradePolicyReason(agreement: Agreement) {
  return agreement.reason.replace(/^Dictamen europeo simulado\. /, agreement.accepted ? europeanApproval : '')
    .replace('Se suspende el flujo y se deteriora la relación.', embargoEffect)
    .replace('Falta consenso para imponer restricciones.', 'El marco comercial europeo rechazó el embargo. El expediente original no indica qué condición faltaba.');
}
export { productName };
export { activeAgreement };
/** Use the rules in force on the last day covered by the monthly balance. */
export const tradePolicyDate = (closesOn: string) => addDays(closesOn.slice(0, 7) + '-01', -1);

export const blocked = (state: GameState, partner: string, product: string, date = state.currentDate) =>
  state.exchange?.agreements.some(a => a.kind === 'embargo' && a.partner === partner &&
    (a.product === '*' || a.product === product) && activeAgreement(a, date));
export function suppliers(state: GameState, product: string) {
  return (product === 'electricidad' ? routeProfile(state.playerNationId).grid : resourceOrigins[product])?.split(' ')
    .filter(id => id && id !== state.playerNationId && state.exchange?.abroad[id]);
}

export function evaluatePolicy(state: GameState, request: Proposal) {
  const { partner, product, kind, rate } = request;
  const eu = union.has(state.playerNationId);
  const internal = eu && union.has(partner);
  const joint = eu && kind !== 'suministro';
  const foreign = state.exchange?.abroad[partner];
  const p = state.constitution.provisions;
  const territory = state.nations[partner];
  const fail = (error: string) => ({ error, joint, accepted: false, reason: error });
  if (!canTakeDirectExecutiveDecision(state)) return fail('La actuación exige un Gobierno legitimado con autoridad ejecutiva.');
  if (!foreign || !territory || !territory.population || !Object.hasOwn(policyLabels,kind) ||
    !productName(product) || partner === state.playerNationId) return fail('El destino o el producto no están disponibles.');
  if (internal && joint) return fail('El país forma parte del mercado único europeo. Sus reglas impiden imponerle esta medida bilateral.');
  if (kind === 'arancel' && !taxActive(state.civic, 'arancel')) return fail('El arancel está suprimido.');
  if (kind === 'arancel' && p['poder-legislativo'] !== 'pleno') return fail('Falta el cauce legislativo ordinario para la medida fiscal.');
  if (kind === 'arancel' && (![5,10,15,20].includes(rate ?? 0) || product === '*' || product === 'viajes'
    || product.startsWith('act/') && ['servicios','construccion'].includes(ACTIVITY_BY_ID[product.slice(4)].sector)))
    return fail('Selecciona una mercancía y un tipo del 5 al 20 %.');
  if (kind === 'comercial' && product !== '*') return fail('El acuerdo comercial se aplica al conjunto de los intercambios.');
  if (kind === 'comercial' && (p['libertad-empresa'] === 'prohibida' || p['propiedad-privada'] === 'colectiva'))
    return fail('El modelo de acceso a empresas privadas es incompatible con las disposiciones vigentes.');
  const productData = state.exchange!.products.find(x => x.id === product);
  if (product !== '*' && !productData) return fail('Hace falta un cierre con oferta contrastada.');
  if (kind === 'suministro' && (!productData?.unit ||
    !(suppliers(state,product)?.includes(partner) ?? productData.partners.some(v => v.partner === partner && v.imports > 0))))
    return fail('No se ha acreditado capacidad física de suministro para ese producto.');
  const overlaps = state.exchange!.agreements.filter(a => isTradePolicy(a.kind) && a.partner === partner && (!a.cancelled || a.cancelled===state.currentDate) &&
    (a.product === product || product === '*' || a.product === '*'));
  const retryOn = overlaps.filter(a => !a.accepted).map(a => addMonths(a.announced, 3)).sort().at(-1);
  if (retryOn && retryOn > state.currentDate)
    return fail(`Tras el rechazo, podrás volver a presentar una propuesta sobre este intercambio a partir del ${formatSpanishDateLong(retryOn)}.`);
  if (overlaps.some(a => a.accepted && !a.cancelled && a.end > state.currentDate
    && (a.kind === kind || isSanction(a.kind) || isSanction(kind))))
    return fail('Ya hay una medida o un acuerdo incompatible para este país y producto, en vigor o pendiente de aplicación.');
  if (overlaps.some(a => a.cancelled === state.currentDate || a.announced === state.currentDate))
    return fail('Ya se ha presentado o retirado una medida sobre este intercambio hoy. Podrás volver a intentarlo a partir de mañana si se cumplen los demás requisitos.');
  const link=state.exchange!.products.some(x=>x.partners.some(f=>f.partner===partner && f.imports+f.exports>.2));
  const relation = bilateralRelation(state, partner) ?? 50;
  const assessment = relation+(link?3:0) + territory.stability * .35 + foreign.logistics * .17 -
    shock(state.exchange!,'interrupcion',partner)*65 - shock(state.exchange!,'restriccion',partner)*60;
  const grounds = relation < 40 ? 'La relación bilateral está por debajo de 40 puntos.'
    : territory.stability < 48 ? 'La estabilidad del país está por debajo del umbral de 48 puntos.'
    : shock(state.exchange!, 'restriccion', partner) > 0 ? 'El país mantiene restricciones comerciales activas.' : undefined;
  const accepted = kind === 'embargo' ? !joint || !!grounds : kind === 'arancel' ? !joint || rate! <= 15 : assessment >= 65;
  const reason = kind === 'embargo' ? accepted
    ? (joint ? `${europeanApproval}${grounds} ` : 'El Gobierno puede aprobar el embargo en el marco vigente. ') + embargoEffect
    : 'Para respaldar un embargo, el marco comercial europeo exige una relación inferior a 40 puntos, una estabilidad inferior a 48 o restricciones comerciales activas del país. Aquí no se cumple ninguna de las tres condiciones.'
    : kind === 'arancel' ? accepted
      ? `${joint ? `El tipo del ${rate} % está dentro del margen europeo de hasta el 15 %. ` : 'El Gobierno puede fijar el tipo conforme a las disposiciones vigentes. '}${rate === currentValue(state.civic, 'arancel')
        ? 'El tipo coincide con el arancel general vigente.' : 'El tipo modifica el coste de importar y puede afectar a las ventas a ese país.'}`
      : `El ${rate} % supera el máximo del 15 % que admite el marco comercial europeo.`
    : (joint && accepted ? europeanApproval : '') + (accepted
      ? 'Hay interés mutuo. El volumen seguirá sujeto a disponibilidad.' : 'El socio rechaza el compromiso por su situación y la relación bilateral.');
  return { error: undefined as string | undefined, joint, accepted, reason };
}

export function policyExposure(state: GameState, { product, partner }: Pick<Proposal, 'product' | 'partner'>) {
  let imports = 0, exports = 0, bilateral = 0, total = 0;
  for (const item of state.exchange?.products ?? []) {
    for (const flow of item.partners) {
      total += flow.imports + flow.exports;
      if (flow.partner !== partner) continue;
      bilateral += flow.imports + flow.exports;
      if (product !== '*' && product !== item.id) continue;
      imports += flow.imports;
      exports += flow.exports;
    }
  }
  return { imports, exports, partnerShare: total > 0 ? bilateral / total : undefined };
}

function policyEffect(state: GameState, input: Proposal, accepted: boolean, cancel: boolean) {
  const { imports, exports } = policyExposure(state, input);
  const reach = clamp(.25 + Math.log1p(imports + exports) * .48, .25, 1.35);
  return (!accepted ? -.15 : (cancel ? -.55 : 1) * (isSanction(input.kind) ? -1 : 1)) * reach;
}

export function sanctionRelationImpact(state: GameState, input: Proposal, accepted: boolean) {
  return bilateralImpact(state, input.partner, policyEffect(state, input, accepted, false) * 9);
}

export function tradePolicyDates(state: GameState, joint: boolean) {
  const effective = addMonths(state.currentDate.slice(0, 8) + '01', joint ? 3 : 2);
  return { effective, end: addMonths(effective, 36) };
}

export function tradePolicyId(state: GameState, { partner, product, kind }: Proposal) {
  return `comercio-${state.currentDate}-${partner}-${kind}-${encodeURIComponent(product)}`;
}

const policyReferences = (a: Agreement): NewsReference[] => [
  { kind: 'trade-agreement', id: a.id }, { kind: 'nation', id: a.partner },
  { kind: 'ministry', id: a.kind === 'arancel' ? 'hacienda' : 'exteriores' },
];

function publish(state: GameState, a: Agreement, cancel: boolean) {
  if (!isTradePolicy(a.kind)) return state;
  const partner = state.nations[a.partner];
  const title = policyLabels[a.kind] + ' con ' + partner.name + ' · ' + (cancel ? 'retirada' : a.accepted ? 'aprobación' : 'rechazo');
  const id = a.id + (cancel ? '-fin' : '');
  const leader = foreignExecutive(state.civic, a.partner)?.person;
  const refs = policyReferences(a);
  if (Object.hasOwn(RESOURCES, a.product)) refs.push({ kind: 'resource', id: a.product });
  if (leader) refs.push({ kind: 'person', id: leader.id });
  const restrictive = isSanction(a.kind);
  const effect = policyEffect(state, { ...a, kind: a.kind }, a.accepted, cancel);
  const points = effect * (restrictive ? 9 : 4);
  const market = state.exchange!;
  const recorded = restrictive ? bilateralImpact(state, a.partner, points) : undefined;
  const agreement = recorded === undefined ? a : { ...a, [cancel ? 'withdrawalRelationChange' : 'policyRelationChange']: recorded };
  const next = changeBilateralRelation(agreement === a ? state : { ...state,
    exchange: { ...market, agreements: market.agreements.map(row => row === a ? agreement : row) } },
  a.partner, points, title, restrictive ? 'actuacion' : 'acuerdo');
  const news = nationalNews(next,{id, headline:title,category:'diplomacia',references:refs,
    summary: productName(a.product) + '. ' + (cancel ? 'El cese se reflejará en el siguiente balance.' : a.reason +
      (a.accepted ? ' Entrará en vigor el ' + formatSpanishDateLong(a.effective) + '.' : '')),
    editorialTone: !a.accepted ? 'informativa' : effect < 0 ? 'critica' : 'favorable',
    editorial: {
      headline: cancel ? `El Gobierno retira el ${policyLabels[a.kind].toLocaleLowerCase('es')} con ${partner.name}`
        : !a.accepted ? `El ${policyLabels[a.kind].toLocaleLowerCase('es')} con ${partner.name} queda rechazado`
          : a.joint ? `Se aprueba el ${policyLabels[a.kind].toLocaleLowerCase('es')} con ${partner.name}`
            : `El Gobierno aprueba un ${policyLabels[a.kind].toLocaleLowerCase('es')} para el comercio con ${partner.name}`,
      lead: cancel ? 'La retirada se reflejará en el siguiente balance comercial.' : !a.accepted ? a.reason
        : `La medida entrará en vigor el ${formatSpanishDateLong(a.effective)}.`,
      paragraphs: [`${a.product === '*' ? 'La medida abarca todos los productos.' : `La medida afecta a este producto: ${productName(a.product)}.`}${a.accepted && !cancel ? ' ' + a.reason : ''}`],
      context: [{ kind: 'trade-agreement', id: a.id }, policyMarketReference(a.product)],
      protagonistId: null,
    },
    sourceOrganizationId:newsOutlet(state.civic,id,g=>Math.abs(g.interests.exteriores ?? 0))});
  return scheduleRepercussion(addNews(next,[news]),{id,kind:'economia',title,references:refs,relatedNewsId:id,
    publicity:{id,value:round1(effect*.18),days:24},
    changes:[{issue:'poder-adquisitivo',attention:1,satisfaction:effect*.45},{issue:'empresas',attention:.7,satisfaction:effect*.25}],
    relationships:leader ? [{personId:leader.id,days:50,value:effect*2,detail:title,reference:refs[0]}] : [],
    organizationReactions:{id,days:45,entries:[
      {organizationId:'consumidores',value:effect,reason:'Coste previsto del abastecimiento'},
      {organizationId:'empresas',value:a.kind === 'arancel' ? -effect*.55 : effect*.7,reason:'Acceso a mercados y competencia exterior'}]}});
}

export function proposePolicy(state: GameState, input: Proposal) {
  const result = evaluatePolicy(state,input);
  if (result.error) return state;
  const market = state.exchange!;
  const entry: Agreement = { ...input, id: tradePolicyId(state, input), ...tradePolicyDates(state, result.joint),
    announced: state.currentDate, accepted: result.accepted, joint: result.joint, reason: result.reason };
  return publish({...state,exchange:{...market,agreements:[...market.agreements,entry]}},entry,false);
}
export function cancelPolicy(state: GameState, id: string) {
  const market = state.exchange;
  const a = market?.agreements.find(x=>x.id===id);
  if (!market || !canTakeDirectExecutiveDecision(state) || !a?.accepted || !isTradePolicy(a.kind) || a.signedBy || a.inherited
    || a.cancelled || a.end <= state.currentDate) return state;
  const withdrawn = { ...a, cancelled: state.currentDate };
  const agreements = market.agreements.map(x => x === a ? withdrawn : x);
  return publish({ ...state, exchange: { ...market, agreements } }, withdrawn, true);
}

export function policyMarketReference(product: string): NewsReference {
  return { kind: 'nation-subject', id: `economia:produccion-comercio${product === '*' ? '' : ':' + product}` };
}

export function tradeSanctionExpiryNews(state: GameState, previous: GameState) {
  const expired = (date: string) => previous.currentDate < date && date <= state.currentDate;
  const domestic = (state.exchange?.agreements ?? []).flatMap(a => {
    const partner = state.nations[a.partner];
    if (!isSanction(a.kind) || !a.accepted || a.cancelled || !partner || !expired(a.end)) return [];
    const label = policyLabels[a.kind];
    const scope = a.product === '*' ? 'Todos los productos' : productName(a.product) ?? 'El producto incluido en la medida';
    const headline = `Vence el ${label.toLocaleLowerCase('es')} aplicado al comercio con ${partner.name}`;
    const summary = `La medida ha llegado a su fecha de vencimiento. El próximo balance mostrará qué intercambios pueden continuar con las demás reglas vigentes.`;
    return [nationalNews(state, { id: `${a.id}-vencimiento`, headline, summary, category: 'diplomacia', references: policyReferences(a),
      editorial: { lead: summary, paragraphs: [`Ámbito de la medida: ${scope}.`],
        context: [{ kind: 'trade-agreement', id: a.id }, policyMarketReference(a.product)] } })];
  });
  // The world may already have removed expired shocks during this day's settlement.
  const incoming = (previous.exchange?.shocks ?? []).flatMap(restriction => {
    const partner = state.nations[restriction.target];
    if (restriction.kind !== 'restriccion' || !partner || !expired(restriction.end)) return [];
    if (state.exchange?.shocks.some(other => other.kind === 'restriccion' && other.target === restriction.target
      && other.start <= state.currentDate && other.end > state.currentDate)) return [];
    const headline = `Vencen las restricciones comerciales de ${partner.name}`;
    const summary = 'Finaliza la restricción temporal. Su efecto en los intercambios podrá comprobarse en el próximo balance comercial.';
    return [nationalNews(state, { id: `restriccion-exterior-${restriction.target}-${restriction.end}-vencimiento`, headline, summary,
      category: 'diplomacia', references: [{ kind: 'nation', id: restriction.target }],
      editorial: { lead: summary, context: [policyMarketReference('*')] } })];
  });
  return [...domestic, ...new Map(incoming.map(news => [news.id, news])).values()];
}
