import { addMonths } from '../calendar';
import { formatSpanishMonth } from '../concepts';
import { formatUsdExact } from '../nationState';
import type { MinistryId } from '../ministries';
import { addNews, nationalNews } from '../news';
import { clamp } from '../policies';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, NewsEditorialDetail, NewsReference } from '../types';
import { publishBudgetChange, type BudgetPublication } from './budgetRepercussions';
import { dueTotal } from './maturities';
import { consolidate } from './ledger';

export function financeNews(s: GameState, title: string, summary: string, direction: number,
  ministry: MinistryId = 'hacienda', representative?: string, impact = 0,
  publication: { references?: NewsReference[]; editorial?: NewsEditorialDetail; budget?: BudgetPublication } = {}) {
  const f = s.finance!;
  const budget = publication.budget;
  const pending = budget?.change.announced ? budget.change.pending : undefined;
  const id = budget ? pending?.id ?? `hacienda-asignacion/${budget.change.scope}/${budget.change.closesOn}` : 'hacienda-' + (f.sequence + 1);
  const references: NewsReference[] = [...publication.references ?? [], {kind:'ministry',id:ministry},{kind:'issue',id:'fiscalidad'}];
  if (representative) references.push({kind:'person',id:representative});
  const news = nationalNews(s,{id,category:'economia',headline:title,summary,references,editorial:publication.editorial});
  const next = budget ? s : { ...s, finance: { ...f, sequence: f.sequence + 1 } };
  const pressure = f.distress ? 1 : (100-f.confidence)/100;
  const response = impact + direction * (.35 - pressure);
  const reaction: Parameters<typeof scheduleRepercussion>[1] = { id, kind:'presupuesto', title, relatedNewsId:news.id, references,
    changes:[{issue:'fiscalidad',attention:1,satisfaction:response},{issue:'sector-publico',attention:.7,satisfaction:impact+direction*.6}],
    relationships:s.civic.contacts.filter(p=>p.id===representative || p.kind==='parlamentario' || p.kind==='social')
      .map(p=>({personId:p.id, days:35, value:clamp(impact-direction*(p.axis/80+pressure*.3),-5,5),detail:summary})),
    organizationReactions:{id,days:35,entries:[
      {organizationId:'trabajo',value:impact+direction*.55,reason:'Empleo y continuidad de servicios'},
      {organizationId:'empresas',value:impact-direction*pressure*.55,reason:'Financiación y riesgo de impago'}]},
  };
  return budget ? publishBudgetChange(next, budget, news, reaction) : scheduleRepercussion(addNews(next, [news]), reaction);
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
  const month = formatSpanishMonth(last.date);
  const arrears = formatUsdExact(last.arrears + last.overdue);
  const story = {
    'Impagos persistentes': ['Persisten los pagos pendientes del Tesoro', `Quedaban ${arrears} pendientes al terminar ${month}.`],
    'Dificultades de pago': ['El Tesoro deja obligaciones sin pagar', `Al terminar ${month}, Hacienda registraba ${arrears} pendientes de pago.`],
    'Regularización de pagos': ['El Tesoro regulariza los pagos pendientes', `El balance de ${month} refleja la salida de la situación de impago.`],
    'Se encarece el crédito': ['El Tesoro afronta condiciones de crédito más difíciles', 'La confianza en la capacidad de financiación del Estado sigue en niveles bajos.'],
    'Vencimientos sin cobertura': ['Los próximos vencimientos superan las disponibilidades de caja', `El calendario del Tesoro suma ${formatUsdExact(mature)} en vencimientos hasta dentro de tres meses. La caja registrada era de ${formatUsdExact(last.cash)} al terminar ${month}.`],
    'Déficit continuado': ['Los gastos públicos superan los ingresos en el balance de varios meses', `Los últimos ${trend.months} meses suman un déficit de ${formatUsdExact(-trend.balance)}.`],
    'Primera financiación automática': ['El Tesoro recurre por primera vez a la financiación automática', `En ${month} se emitieron ${formatUsdExact(last.issued)} de deuda.`],
  }[signal];
  const headline = story?.[0] ?? signal;
  const lead = story?.[1] ?? '';
  return financeNews(next,signal,'El último mes cerró con un saldo de '+money(last.balance)+
    '. Quedan '+money(last.cash)+' en caja y '+money(last.arrears+last.overdue)+' sin pagar. Se han emitido '+money(last.issued)+'.',
    0,'hacienda',undefined,stress ? -Math.min(4,stress*.5) : signal==='Regularización de pagos' ? .6 : 0, {
      editorial: {
        headline, lead,
        facts: [
          { label: 'Saldo del mes', value: formatUsdExact(last.balance), source: `Saldo de ingresos y gastos registrado en las cuentas públicas de ${month}.` },
          { label: 'Pagos pendientes', value: arrears, source: `Atrasos de Hacienda y vencimientos de deuda impagados al terminar ${month}.` },
        ],
        context: [{ kind: 'treasury-section', id: signal === 'Vencimientos sin cobertura' || stress ? 'debt-calendar'
          : signal === 'Se encarece el crédito' || signal === 'Primera financiación automática' ? 'creditors' : 'accounts' }],
        protagonistId: null,
      },
    });
}
