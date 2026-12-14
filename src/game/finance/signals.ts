import { addMonths } from '../calendar';
import { contactRole } from '../characters';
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
  const add = (actor:string,id:string,title:string,summary:string,priority:number,value:number,label:string,unit='mil M USD') => {
    const reference: NewsReference = {kind:'ministry',id:'hacienda'};
    rows.push({situationId:'hacienda/'+actor+'/'+id,objective:{kind:'finance',actor,id},title,summary,priority,
      kind:actor.startsWith('acreedor') ? (open ? 'exigencia' : 'negociación') : priority>70?'advertencia':'recomendación',
      persistence:priority>70?1:2, facts:[{label,value,unit}], references:[reference],action:{kind:'reference',reference}});
  };
  if (open || window.cash<due*.65 && !f.automatic) add('hacienda','liquidez','Riesgo de impago',
    'Recomiendo revisar vencimientos, preservar nóminas y buscar crédito antes de asumir nuevos compromisos.',92,open || due,open?'Atrasos':'Vence en tres meses');
  else if (due>window.cash && f.confidence<65) add('hacienda','vencimiento','Revisar las condiciones de refinanciación',
    'La caja no cubre los próximos vencimientos. Compruebe el límite automático y el coste de sustituir deuda.',73,due,'Vence en tres meses');
  if (sustainedFiscalDeficit(window))
    add('hacienda','saldo','El gasto supera de forma sostenida los ingresos',
      'Conviene revisar el IVA, las partidas ajustables y el coste de intereses antes de renovar más deuda.',68,window.balance,'Saldo trimestral');
  if (hasRepaymentMargin(window, due))
    add('hacienda','amortizar','Valorar una amortización anticipada','Hay liquidez por encima de los pagos próximos. Compare el ahorro de intereses con la reserva de caja.',56,window.cash,'Caja');
  for (const {id,name} of MINISTRIES) if ((f.capacity[id]??1)<.86 && (f.funding[id]??100)<95)
    add(id,'recursos',name+' pide recuperar recursos','La capacidad ejecutada sigue por debajo de la referencia. Solicito revisar el tramo de gestión.',63,f.funding[id],'Financiación','%');
  const late = f.debts.find(d=>d.status==='vencida');
  if (late || window.cash<due && !f.automatic) add('acreedor-'+(late?.creditor??'nacional'),'pago',
    late?'Solicitud de regularización':'Oferta de negociación',
    late?'Solicito una reunión para acordar el pago de las obligaciones vencidas.':'Podemos estudiar una refinanciación sujeta a la capacidad de pago vigente.',
    late?90:60,late ? late.principal+late.unpaid : due,'Principal e intereses afectados');
  const vat = currentValue(s.civic,'iva');
  if (vat>24 && s.nations[s.playerNationId].inflation>2)
    add('trabajo-social','iva','El sindicato pide revisar el IVA','La subida de precios presiona la renta disponible de los trabajadores.',65,vat,'Tipo general','%');
  if (currentValue(s.civic,'sociedades')>30) add('empresas-social','sociedades','La patronal pide incentivos',
    'Las empresas reclaman revisar el gravamen sobre beneficios para facilitar nuevas inversiones.',60,currentValue(s.civic,'sociedades'),'Tipo general','%');
  if (window.balance < -window.income*.1 && vat>21) {
    add('partido','ajuste','Revisar el gasto antes de subir impuestos','Pedimos revisar las prioridades de gasto antes de aumentar la carga sobre el consumo.',61,window.balance,'Saldo reciente');
    add('consumidores-social','precios','Proteger la cesta de la compra','Pedimos aliviar la carga del IVA antes de recortar servicios.',62,vat,'Tipo general','%');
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
