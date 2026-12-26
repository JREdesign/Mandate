import { addMonths } from '../calendar';
import type { MinistryId } from '../ministries';
import { addNews, nationalNews } from '../news';
import { clamp } from '../policies';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, NewsReference } from '../types';
import { dueTotal } from './maturities';
import { consolidate } from './ledger';

export function financeNews(s: GameState, title: string, summary: string, direction: number,
  ministry: MinistryId = 'hacienda', representative?: string, impact = 0, extraReferences: NewsReference[] = []) {
  const f = s.finance!;
  const id = 'hacienda-' + (f.sequence + 1);
  const references: NewsReference[] = [...extraReferences, {kind:'ministry',id:ministry},{kind:'issue',id:'fiscalidad'}];
  if (representative) references.push({kind:'person',id:representative});
  const news = nationalNews(s,{id,category:'economia',headline:title,summary,references});
  const next = addNews({...s,finance:{...f,sequence:f.sequence+1}},[news]);
  const pressure = f.distress ? 1 : (100-f.confidence)/100;
  const response = impact + direction * (.35 - pressure);
  return scheduleRepercussion(next,{ id, kind:'presupuesto', title, relatedNewsId:news.id, references,
    changes:[{issue:'fiscalidad',attention:1,satisfaction:response},{issue:'sector-publico',attention:.7,satisfaction:impact+direction*.6}],
    relationships:s.civic.contacts.filter(p=>p.id===representative || p.kind==='parlamentario' || p.kind==='social')
      .map(p=>({personId:p.id, days:35, value:clamp(impact-direction*(p.axis/80+pressure*.3),-5,5),detail:summary})),
    organizationReactions:{id,days:35,entries:[
      {organizationId:'trabajo',value:impact+direction*.55,reason:'Empleo y continuidad de servicios'},
      {organizationId:'empresas',value:impact-direction*pressure*.55,reason:'Financiación y riesgo de impago'}]},
  });
}

export function fiscalEvents(s: GameState, hadArrears: boolean) {
  const f = s.finance!;
  const last = f.monthly.at(-1)!;
  const trend = consolidate(f.monthly.slice(-6))!;
  const mature = dueTotal(f.debts,addMonths(s.currentDate,3));
  const stress = f.distress;
  const recovered = hadArrears && !stress;
  const signal = stress >= 3 ? 'Impagos persistentes' : stress ? 'Dificultades de pago' :
    recovered ? 'Regularización de pagos' :
    f.confidence<42 ? 'Se encarece el crédito' :
    last.cash<mature && !f.automatic ? 'Vencimientos sin cobertura' :
    trend.months>=3 && -trend.balance>trend.income*.15 ? 'Déficit continuado' :
    last.issued>0 && !f.monthly.slice(0,-1).some(m=>m.issued>0) ? 'Primera financiación automática' : '';
  if (!signal || (!recovered && f.warning===signal && f.lastNotice && addMonths(f.lastNotice,6)>s.currentDate)) return s;
  const next = {...s,finance:{...f,warning:signal,lastNotice:s.currentDate}};
  const money = (x:number)=>x.toFixed(2)+' mil M$';
  return financeNews(next,signal,'El último mes cerró con un saldo de '+money(last.balance)+
    '. Quedan '+money(last.cash)+' en caja y '+money(last.arrears+last.overdue)+' sin pagar. Se han emitido '+money(last.issued)+'.',
    0,'hacienda',undefined,stress ? -Math.min(4,stress*.5) : signal==='Regularización de pagos' ? .6 : 0);
}
