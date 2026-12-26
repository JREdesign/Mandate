import { addMonths } from '../calendar';
import { contactRole } from '../characters';
import { communicationFact } from '../concepts';
import type { InitiativeFact } from '../initiativeTypes';
import type { InitiativeActor, InitiativeObservation } from '../initiativeTypes';
import { MINISTRIES } from '../ministries';
import { currentValue } from '../policies';
import type { GameState, NewsReference, PoliticalContact } from '../types';
import { dueTotal, representative, type Creditor } from './debt';
import { consolidate } from './ledger';
import type { Period } from './types';

export const sustainedFiscalDeficit = (p: Period) => p.months >= 3 && p.balance < -p.income * .09;
export const hasRepaymentMargin = (p: Pick<Period, 'balance' | 'cash' | 'expense' | 'debt'>, due: number) =>
  p.balance > 0 && p.cash > due + p.expense && p.debt > 0;

export function fiscalSignalsForActors(s: GameState) {
  const f = s.finance;
  const rows: InitiativeObservation[] = [];
  if (!f?.monthly.length || s.politics.playerRole!=='gobierno') return rows;
  const window = consolidate(f.monthly.slice(-3))!;
  const due = dueTotal(f.debts,addMonths(s.currentDate,3));
  const open = f.current.arrears+f.current.overdue;
  const add = (actor: string, id: string, title: string, summary: string, priority: number, fact: InitiativeFact) => {
    const reference: NewsReference = {kind:'ministry',id:'hacienda'};
    rows.push({situationId:'hacienda/'+actor+'/'+id,objective:{kind:'finance',actor,id},title,summary,priority,
      kind:actor.startsWith('acreedor') ? (open ? 'exigencia' : 'negociación') : priority>70?'advertencia':'recomendación',
      persistence:priority>70?1:2, facts:[fact], references:[reference],action:{kind:'reference',reference}});
  };
  const nextQuarter = { label: 'Deuda que vence en tres meses', value: due, unit: 'mil M USD',
    explanation: 'Principal pendiente cuyo vencimiento se alcanza en los próximos tres meses, según el calendario de deuda de Hacienda.' };
  if (open || window.cash<due*.65 && !f.automatic) add('hacienda','liquidez','Riesgo de impago',
    open ? 'Ya tenemos pagos atrasados. Recomiendo revisar las fechas e importes pendientes antes de comprometer más dinero.'
      : 'Con la caja disponible y la financiación automática desactivada, podemos quedarnos cortos en los próximos vencimientos. Revisemos el calendario antes de asumir pagos nuevos.',
    92, open ? communicationFact('arrears', open, 'Suma del gasto y los intereses atrasados y el principal vencido en la cuenta actual.') : nextQuarter);
  else if (due>window.cash && f.confidence<65) add('hacienda','vencimiento','Revisar las condiciones de refinanciación',
    'La caja actual queda por debajo de lo que vence en los próximos tres meses. Propongo contrastar las fechas con el coste de renovar deuda.', 73, nextQuarter);
  if (sustainedFiscalDeficit(window))
    add('hacienda','saldo','El gasto supera de forma sostenida los ingresos',
      'Durante los últimos tres meses hemos gastado más de lo ingresado. Revisemos qué partidas pesan más y qué recauda el IVA antes de decidir si hay que ajustar el gasto o buscar financiación.',
      68, communicationFact('fiscalBalance', window.balance, 'Suma de los tres últimos cierres mensuales de Hacienda.'));
  if (hasRepaymentMargin(window, due))
    add('hacienda','amortizar','Valorar una amortización anticipada',
      'La caja supera los pagos próximos y queda margen para estudiar una devolución por adelantado. Comparemos el ahorro de intereses con el dinero que quedaría disponible.',
      56, communicationFact('publicCash', window.cash, 'Saldo al final del último cierre mensual.'));
  for (const {id,name} of MINISTRIES) if ((f.capacity[id]??1)<.86 && (f.funding[id]??100)<95)
    add(id,'recursos',name+' pide recuperar recursos',
      `Con los recursos que se han podido ejecutar en ${name}, estamos por debajo de nuestra capacidad habitual. Le pido que revise la financiación de la cartera y su ejecución en el próximo cierre.`,
      63, communicationFact('ministryFunding', f.funding[id]));
  const late = f.debts.find(d=>d.status==='vencida');
  if (late || window.cash<due && !f.automatic) add('acreedor-'+(late?.creditor??'nacional'),'pago',
    late?'Solicitud de regularización':'Oferta de negociación',
    late?'Ha vencido una obligación con nuestra entidad. Quisiera reunirnos para acordar cómo regularizarla.':
      'Estamos dispuestos a estudiar una refinanciación. Revisemos primero el calendario de pagos y las condiciones que podemos ofrecer.',
    late?90:60,late ? { label: 'Principal e intereses afectados', value: late.principal + late.unpaid, unit: 'mil M USD',
      explanation: 'Principal pendiente más intereses impagados de la obligación vencida con el emisor.' } : nextQuarter);
  const vat = currentValue(s.civic,'iva');
  if (vat>24 && s.nations[s.playerNationId].inflation>2)
    add('trabajo-social','iva','El sindicato pide revisar el IVA',
      'Los precios suben y los salarios tienen que dar para la compra de cada día. Pedimos que revise el tipo general del IVA.',
      65, communicationFact('taxRate', vat, 'IVA sobre el consumo.'));
  if (currentValue(s.civic,'sociedades')>30) add('empresas-social','sociedades','La patronal pide incentivos',
    'A las empresas que representamos les preocupa cuánto beneficio quedará para reinvertir. Queremos que estudie el tipo general de Sociedades.',
    60, communicationFact('taxRate', currentValue(s.civic,'sociedades'), 'Impuesto sobre los beneficios de las sociedades.'));
  if (window.balance < -window.income*.1 && vat>21) {
    add('partido','ajuste','Revisar el gasto antes de subir impuestos',
      'Nuestro grupo quiere examinar en qué se está gastando antes de apoyar otra subida de los impuestos al consumo.',
      61, communicationFact('fiscalBalance', window.balance, `Suma de los últimos ${window.months} cierres mensuales disponibles.`));
    add('consumidores-social','precios','Proteger la cesta de la compra',
      'Nos preocupa cuánto pagan los hogares al hacer la compra. Pedimos revisar el IVA y valorar su efecto antes de decidir recortes en los servicios.',
      62, communicationFact('taxRate', vat, 'IVA sobre el consumo.'));
  }
  return rows;
}

export function financeIssuers(s:GameState, o:InitiativeObservation) {
  if (o.objective.kind!=='finance') return [];
  const key=o.objective.actor;
  const active=s.civic.contacts.filter(p=>!p.retiredOn && !p.deceased);
  let person:PoliticalContact|undefined;
  const ministryId=MINISTRIES.find(m=>m.id===key)?.id;
  if (ministryId) person=active.find(p=>p.id===s.civic.cabinet[ministryId]);
  else if (key.startsWith('acreedor-')) person=representative(s,key.slice(9) as Creditor);
  else if (key==='partido') person=active.find(p=>p.kind==='parlamentario' && p.axis>25);
  else person=active.find(p=>p.kind==='social' && p.affiliationId===key.split('-')[0]);
  if (!person) return [];
  const actor:InitiativeActor = {personId:person.id,name:person.name,post:contactRole(s.civic,person),ministryId,
    represented:ministryId?{kind:'ministry',id:ministryId}:person.kind==='social'?{kind:'organization',id:person.affiliationId}:undefined};
  return [{scopeId:key,person,actor}];
}
