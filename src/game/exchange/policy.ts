import { taxActive } from '../policies';
import { addMonths } from '../calendar';
import { formatSpanishDateLong } from '../concepts';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { activeAgreement, bilateralRelation, changeBilateralRelation } from '../diplomacy/relations';
import { foreignExecutive } from '../foreignLeaders';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { addNews, nationalNews, newsOutlet } from '../news';
import { clamp, round1 } from '../policies';
import { scheduleRepercussion } from '../repercussions';
import { RESOURCES, type ResourceId } from '../resources/catalog';
import type { GameState, NewsReference } from '../types';
import { union, resourceOrigins, routeProfile } from './profiles';
import type { Agreement, AgreementKind, PolicyKind, Proposal } from './types';
import { shock } from './world';

export const policyLabels: Record<PolicyKind, string> = { comercial: 'Acuerdo comercial', suministro: 'Acuerdo de suministro',
  arancel: 'Arancel', embargo: 'Embargo comercial' };
export const agreementLabels: Record<AgreementKind, string> = { ...policyLabels, alianza: 'Tratado de alianza',
  cooperacion: 'Acuerdo de cooperación', representacion: 'Apertura y ampliación de embajadas y consulados', 'promocion-inversion': 'Acuerdo de promoción de inversiones' };
export const isTradePolicy = (kind: AgreementKind): kind is PolicyKind => Object.hasOwn(policyLabels, kind);
const embargoEffect = 'El embargo suspende el comercio de los productos incluidos mientras esté vigente.';
const europeanApproval = 'La medida cuenta con el respaldo europeo. ';

export function tradePolicyReason(agreement: Agreement) {
  return agreement.reason.replace(/^Dictamen europeo simulado\. /, agreement.accepted ? europeanApproval : '')
    .replace('Se suspende el flujo y se deteriora la relación.', embargoEffect);
}
export const productName = (id: string) => id === '*' ? 'Todos los productos' : id === 'viajes' ? 'Viajes internacionales'
  : id === 'electricidad' ? 'Electricidad' : id.startsWith('act/') ? ACTIVITY_BY_ID[id.slice(4)]?.name
  : RESOURCES[id as ResourceId]?.name;
export { activeAgreement };
export const blocked = (state: GameState, partner: string, product: string) =>
  state.exchange?.agreements.some(a => a.kind === 'embargo' && a.partner === partner &&
    (a.product === '*' || a.product === product) && activeAgreement(a,state.currentDate));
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
  if (internal && joint) return fail('El mercado único impide esta medida bilateral. Se admite un acuerdo de suministro.');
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
  if (overlaps.some(a => a.cancelled===state.currentDate || a.announced === state.currentDate || a.accepted && a.end > state.currentDate &&
    (a.kind === kind || a.kind === 'embargo' || kind === 'embargo' || (a.kind === 'arancel' || kind === 'arancel'))))
    return fail('Existe un compromiso incompatible o una propuesta reciente para este socio.');
  if (overlaps.some(a => !a.accepted && addMonths(a.announced,3) > state.currentDate))
    return fail('Tras un rechazo deben pasar tres meses para volver a negociar.');
  const link=state.exchange!.products.some(x=>x.partners.some(f=>f.partner===partner && f.imports+f.exports>.2));
  const relation = bilateralRelation(state, partner) ?? 50;
  const assessment = relation+(link?3:0) + territory.stability * .35 + foreign.logistics * .17 -
    shock(state.exchange!,'interrupcion',partner)*65 - shock(state.exchange!,'restriccion',partner)*60;
  const accepted = kind === 'embargo' ? !joint || relation < 40 || territory.stability < 48 ||
    shock(state.exchange!,'restriccion',partner) > 0 : kind === 'arancel' ? !joint || rate! <= 15 : assessment >= 65;
  const reason = (joint && accepted ? europeanApproval : '') + (kind === 'embargo' ? accepted ? embargoEffect : 'Falta consenso para imponer restricciones.'
    : kind === 'arancel' ? accepted ? 'Se encarece la importación y puede caer el acceso al mercado de destino.' : 'El tipo supera el margen común.'
    : accepted ? 'Hay interés mutuo. El volumen seguirá sujeto a disponibilidad.' : 'El socio rechaza el compromiso por su situación y la relación bilateral.');
  return { error: undefined as string | undefined, joint, accepted, reason };
}

function publish(state: GameState, a: Agreement, cancel: boolean) {
  if (!isTradePolicy(a.kind)) return state;
  const partner = state.nations[a.partner];
  const title = policyLabels[a.kind] + ' con ' + partner.name + ' · ' + (cancel ? 'cancelación' : a.accepted ? 'aprobación' : 'rechazo');
  const id = a.id + (cancel ? '-fin' : '');
  const leader = foreignExecutive(state.civic,a.partner)?.person;
  const refs: NewsReference[] = [{kind:'nation',id:a.partner},{kind:'ministry',id:a.kind === 'arancel' ? 'hacienda' : 'exteriores'}];
  if (Object.hasOwn(RESOURCES,a.product)) refs.push({kind:'resource',id:a.product});
  if (leader) refs.push({kind:'person',id:leader.id});
  const restrictive = a.kind === 'embargo' || a.kind === 'arancel';
  const exposed=state.exchange!.products.filter(p=>a.product==='*'||a.product===p.id)
    .reduce((sum,p)=>sum+p.partners.reduce((n,f)=>n+(f.partner===a.partner?f.imports+f.exports:0),0),0);
  const reach=clamp(.25+Math.log1p(exposed)*.48,.25,1.35);
  const effect = (!a.accepted ? -.15 : (cancel ? -.55 : 1) * (restrictive ? -1 : 1))*reach;
  const market = state.exchange!;
  const next = changeBilateralRelation(state, a.partner, effect * (restrictive ? 9 : 4), title, restrictive ? 'actuacion' : 'acuerdo');
  const news = nationalNews(next,{id, headline:title,category:'diplomacia',references:refs,
    summary: productName(a.product) + '. ' + (cancel ? 'El cese se reflejará en el siguiente balance.' : a.reason +
      (a.accepted ? ' En vigor desde ' + a.effective + '.' : '')),
    editorialTone: !a.accepted ? 'informativa' : effect < 0 ? 'critica' : 'favorable',
    editorial: {
      headline: cancel ? `El Gobierno retira el ${policyLabels[a.kind].toLocaleLowerCase('es')} con ${partner.name}`
        : !a.accepted ? `El ${policyLabels[a.kind].toLocaleLowerCase('es')} con ${partner.name} queda rechazado`
          : a.joint ? `Se aprueba el ${policyLabels[a.kind].toLocaleLowerCase('es')} con ${partner.name}`
            : `El Gobierno aprueba un ${policyLabels[a.kind].toLocaleLowerCase('es')} para el comercio con ${partner.name}`,
      lead: cancel ? 'La retirada se reflejará en el siguiente balance comercial.' : !a.accepted ? a.reason
        : `La medida entrará en vigor el ${formatSpanishDateLong(a.effective)}.`,
      paragraphs: [`${a.product === '*' ? 'La medida abarca todos los productos.' : `El ámbito de la medida es ${productName(a.product)?.toLocaleLowerCase('es')}.`}${a.accepted && !cancel ? ' ' + a.reason : ''}`],
      context: [{ kind: 'trade-agreement', id: a.id }, { kind: 'nation-subject',
        id: market.products.some(product => product.id === a.product) ? `economia:comercio:${a.product}` : 'economia:comercio' }],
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
  const effective = addMonths(state.currentDate.slice(0,8)+'01', result.joint ? 3 : 2);
  const entry: Agreement = { ...input, id:'comercio-'+state.currentDate+'-'+market.agreements.length+'-'+input.partner+'-'+input.kind,
    announced:state.currentDate, effective,end:addMonths(effective,36),accepted:result.accepted,joint:result.joint,reason:result.reason };
  return publish({...state,exchange:{...market,agreements:[...market.agreements,entry]}},entry,false);
}
export function cancelPolicy(state: GameState, id: string) {
  const market = state.exchange;
  const a = market?.agreements.find(x=>x.id===id);
  if (!market || !canTakeDirectExecutiveDecision(state) || !a?.accepted || !isTradePolicy(a.kind) || a.signedBy || a.inherited
    || a.cancelled || a.end <= state.currentDate) return state;
  const agreements = market.agreements.map(x=>x===a ? {...x,cancelled:state.currentDate} : x);
  return publish({...state,exchange:{...market,agreements}},a,true);
}
