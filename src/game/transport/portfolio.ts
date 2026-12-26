import { addMonths } from '../calendar';
import { TAX_BASES } from '../finance/catalog';
import { consolidate } from '../finance/ledger';
import { commitments, ministryPlans, territorialExtraForecast } from '../finance/spending';
import type { Amounts, Period } from '../finance/types';
import type { MinisterAdvice } from '../finance/treasuryAdvice';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { addNews, nationalNews } from '../news';
import { clamp, sum } from '../policies';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, NewsReference } from '../types';
import { MAX_LEVEL, MIN_LEVEL, transportBudgetLevel } from './budget';
import { TRANSPORT_AREAS, transportAreas, type TransportArea } from './catalog';
import { transportReceipts } from './fiscal';
import { serviceTargets, transportServices, transportState } from './services';
import { projectProblem } from '../constructionWork';

const forecastPaid = (_: string, value: number) => value;
const money = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
export const transportMoney = (amount: number) => money.format(amount * 1000) + ' M USD';

export function quoteTransportBudget(state: GameState, id: TransportArea, level: number) {
  if (!state.territorialEconomy || state.playerNationId !== '724' || !Object.hasOwn(TRANSPORT_AREAS, id)
    || !Number.isInteger(level) || level < MIN_LEVEL || level > MAX_LEVEL) return;
  const current = ministryPlans(state).transporte.transport!;
  const draft = ministryPlans(state, { [id]: level }).transporte.transport!;
  const before = current.lines.find(line => line.id === id)!;
  const after = draft.lines.find(line => line.id === id)!;
  const transport = transportState(state);
  const assess = (plan: typeof current) => transportServices(state, { ...transport, ...serviceTargets(plan, forecastPaid) });
  const effects = assess(draft), baseline = assess(current);
  const outcome = effects.modes[id] - baseline.modes[id];
  const change = (after.planned - before.planned) * 12;
  const publicNotice = Math.abs(change) >= .02 && (!transport.lastBudgetNotice || addMonths(transport.lastBudgetNotice, 1) <= state.currentDate);
  return { before, after, change, publicNotice, initialReaction: publicNotice ? clamp(outcome * 4, -.65, .65) : 0,
    executable: (after.executable - before.executable) * 12, outcome,
    currentService: transportServices(state).modes[id], target: effects.modes[id],
    delivery: draft.delivery, obligation: id === 'publico' ? draft.minimum['Compensación de tarifas']
      : id === 'seguridad' ? draft.minimum['Dotación legal de radares'] : undefined };
}

export function setTransportBudget(state: GameState, id: TransportArea, level: number): GameState {
  if (!state.finance || !canTakeDirectExecutiveDecision(state) || transportBudgetLevel(state, id) === level) return state;
  const quote = quoteTransportBudget(state, id, level);
  if (!quote) return state;
  const prior = transportState(state);
  const changed: GameState = { ...state, transport: { ...prior, levels: { ...prior.levels, [id]: level } } };
  if (!quote.publicNotice) return changed;
  changed.transport!.lastBudgetNotice = state.currentDate;
  const reference = TRANSPORT_AREAS[id];
  const newsId = 'transporte-presupuesto-' + state.currentDate;
  const references: NewsReference[] = [{ kind: 'ministry', id: 'transporte' }, { kind: 'issue', id: reference.issue }];
  const title = 'Transporte ajusta su financiación · ' + reference.name;
  const summary = 'La asignación cambia en ' + transportMoney(quote.change) + ' al año. La ejecución dependerá de la plantilla, el suministro y los pagos.';
  const initial = quote.initialReaction;
  return scheduleRepercussion(addNews(changed, [nationalNews(state, {
    id: newsId, headline: title, summary, category: 'economia', references,
    editorial: {
      headline: `Transporte ${quote.change > 0 ? 'amplía' : 'reduce'} la financiación prevista de ${reference.name.toLocaleLowerCase('es')}`,
      lead: `La asignación prevista cambia en ${transportMoney(quote.change)} anuales. El gasto efectivo dependerá de los pagos, el personal y el suministro.`,
      context: [{ kind: 'ministry-budget', id: 'transporte/' + id }], protagonistId: null,
    },
  })]), {
    id: newsId, title, references, relatedNewsId: newsId, kind: 'presupuesto',
    changes: [{ issue: reference.issue, attention: .65, satisfaction: initial }],
    organizationReactions: Math.abs(initial) > .05 ? { id: newsId, days: 25, entries: [
      { organizationId: 'transporte', value: initial, reason: 'Efecto previsto sobre el servicio de transporte.' },
      { organizationId: 'consumidores', value: initial * .7, reason: 'Efecto previsto sobre la disponibilidad del servicio.' },
    ] } : undefined,
  });
}

function spendingRows(period: Period) {
  return Object.fromEntries(Object.entries(period.lines).filter(([id]) => id.startsWith('transporte/'))
    .map(([id, value]) => [id.replace(/^transporte\/(?:Transporte · )?/, ''), value]));
}

export function transportPeriod(period: Period): Period {
  const income = period.ministryIncome?.transporte ?? 0;
  const expense = period.ministries.transporte ?? 0;
  const lines = spendingRows(period);
  const ids = ['peajes', 'matriculacion', 'circulacion'];
  const sources = Object.fromEntries(ids.filter(id => id in period.sources).map(id => [id, period.sources[id]]));
  return { ...period, income, expense, balance: income - expense, sources, lines,
    taxes: income - (sources.peajes ?? 0), interest: 0 };
}

export type TransportAdviceTarget = { tab: 'presupuestos'; area?: TransportArea } | { tab: 'construccion'; projectId?: string };

export function transportOverview(state: GameState) {
  const f = state.finance!;
  const year = state.currentDate.slice(0, 4);
  const plans = ministryPlans(state);
  const plan = plans.transporte;
  const plannedRows: Amounts = { ...plan.fixed };
  for (const line of plan.transport?.lines ?? []) plannedRows[TRANSPORT_AREAS[line.id].name] = line.planned;
  const closed = f.monthly.filter(period => period.date.startsWith(year));
  const current = transportPeriod(consolidate([...closed, f.current])!);
  const currentReceipts: Amounts = transportReceipts(state)?.amount ?? {};
  const upcoming = 12 - closed.length;
  const territorialExtra = territorialExtraForecast(state, upcoming, plans).transporte ?? 0;
  const recent = f.monthly.slice(-3).map(transportPeriod);
  const workRate = recent.length === 3 ? sum(recent.map(period => period.lines.Obras ?? 0)) / 3 : undefined;
  const committed = commitments(state).transporte ?? 0;
  const services = transportServices(state);
  const advice: MinisterAdvice<TransportAdviceTarget>[] = [];
  const distressed = (f.pending ?? []).filter(line => line.ministry === 'transporte').reduce((sum, item) => sum + item.amount, 0);
  if (distressed > .005) advice.push({ id: 'arrears', tone: 'problem', title: 'Pagos pendientes',
    finding: transportMoney(distressed) + ' en obligaciones pendientes de Transporte en el libro de Hacienda.',
    consequence: 'La falta de pago puede reducir la capacidad de servicio de los próximos cierres.',
    recommendation: 'Revisa primero las obligaciones protegidas y las asignaciones ajustables.', action: { label: 'Consultar presupuestos', target: { tab: 'presupuestos' } } });
  const problem = state.construction?.projects.find(p => p.ministry === 'transporte' && projectProblem(p, state.currentDate));
  if (problem) advice.push({ id: problem.id, tone: 'risk', title: 'Obra con retraso',
    finding: problem.name + ' · ' + (problem.delays.join(', ') || 'plazo de entrega aplazado') + '.',
    consequence: 'El servicio previsto sigue pendiente de la entrega de la obra.',
    recommendation: 'Consulta los frentes y la cobertura de trabajo y materiales.', action: { label: 'Abrir expediente de obra', target: { tab: 'construccion', projectId: problem.id } } });
  const weakest = [...transportAreas].sort((a, b) => services.modes[a] - services.modes[b])[0];
  if (services.modes[weakest] < .97) advice.push({ id: weakest, tone: 'risk', title: 'Servicio por debajo de la referencia',
    finding: TRANSPORT_AREAS[weakest].name + ' · ' + money.format(services.modes[weakest] * 100) + ' % de la referencia de apertura.',
    consequence: TRANSPORT_AREAS[weakest].scope, recommendation: 'Compara la financiación y el efecto que puede absorber el servicio.',
    action: { label: 'Consultar partida', target: { tab: 'presupuestos', area: weakest } } });
  const attention = [...advice];
  const networkLines = plan.transport?.lines.filter(line => line.id.startsWith('conservacion-')) ?? [];
  const maintenance = sum(networkLines.map(line => line.planned)) + (plan.transport?.baseMaintenance ?? 0)
    + sum(Object.values(plan.transport?.upkeep ?? {}));
  const share = money.format(100 * maintenance / Math.max(.001, plan.monthly));
  const assessment = attention[0]?.finding ?? `La conservación absorbe el ${share} % de la asignación ordinaria prevista. Las nuevas redes ampliarán esa obligación al entrar en servicio.`;
  if (!advice.length) advice.push({ id: 'conservation', tone: 'opportunity', title: 'Prever el coste de conservación',
    finding: `El plan actual dedica ${transportMoney(maintenance * 12)} al año a conservación ordinaria y refuerzo de las redes.`,
    consequence: 'Cada ampliación entregada eleva el gasto recurrente. La financiación sostiene la calidad del servicio a lo largo de los cierres.',
    recommendation: 'Compara el plan de conservación viaria con el coste de las próximas ampliaciones.',
    action: { label: 'Consultar conservación viaria', target: { tab: 'presupuestos', area: 'conservacion-viaria' } } });
  return { current, plan, plannedRows, currentReceipts, upcoming, committed, advice, attention, assessment, services,
    history: { monthly: f.monthly.map(transportPeriod), annual: f.annual.map(transportPeriod) },
    forecast: upcoming ? { income: current.income + sum(Object.values(currentReceipts)) * upcoming,
      expense: current.expense + (plan.monthly - plan.service + (plan.transport?.execution ?? plan.service)) * upcoming
        + Math.min(committed, (workRate ?? 0) * upcoming) + territorialExtra, workRate, territorialExtra } : undefined,
    incomeLabels: Object.fromEntries(Object.keys(currentReceipts).map(id => [id, TAX_BASES[id]])),
  };
}
