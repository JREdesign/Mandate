import { addMonths, daysBetween } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { ECONOMIC_SECTORS } from '../economy/types';
import { ECONOMY_LAWS } from '../economy/portfolioCatalog';
import { controlsServiceRegion } from '../territory/orders';
import { post } from '../finance/ledger';
import type { Posting } from '../finance/types';
import { formatUsdExact } from '../nationState';
import { addNews, nationalNews } from '../news';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, NewsReference } from '../types';
import { ECONOMIC_INSTRUMENTS, type EconomicProgram, type EconomicProgramRequest, type EconomicScope } from './programTypes';
import { isAdministration } from './rules';
import { economicPrograms, economicScopeName, fundingCeiling, isEconomicProgram, monthlyFundingLimit, nextProgramClose,
  programInForce, programStatus, reliefCeiling, scopeKey, scopeObservation, surchargeCeiling } from './selectivePolicy';

export const MAX_PROGRAM_MONTHS = 120;
export const PROGRAM_ACCOUNT = 'Programas de financiación productiva';
export const programReference = (id: string): NewsReference => ({ kind: 'ministry-tab', id: `economia/politica-economica/${id}` });

function programPosting(program: EconomicProgram, kind: Posting['kind'], amount: number, region = program.region): Posting {
  return { kind, amount, item: PROGRAM_ACCOUNT, ref: program.id, ministry: 'economia', region };
}

const persistedScope = ({ sector, activityId, regionId }: EconomicScope): EconomicScope => ({ sector,
  ...(activityId && { activityId }), ...(regionId && { regionId }) });

export function programActionAvailable(state: GameState) {
  return !!state.enterprises && !!state.finance && state.phase === 'playing' && canTakeDirectExecutiveDecision(state);
}

export function quoteEconomicProgram(state: GameState, request: EconomicProgramRequest, id?: string) {
  const { scope, instrument, intensity, months } = request;
  const funding = instrument === 'financiacion-selectiva';
  const starts = nextProgramClose(state.currentDate);
  const expires = months > 0 && months <= MAX_PROGRAM_MONTHS && Number.isInteger(months) ? addMonths(starts, months - 1) : undefined;
  const existing = id ? economicPrograms(state).find(item => item.id === id) : undefined;
  const cash = (state.nations[state.playerNationId]?.treasury ?? 0) + (existing?.remaining ?? 0);
  const maximum = funding ? fundingCeiling(state) : instrument === 'exencion-selectiva' ? reliefCeiling(state) : surchargeCeiling(state);
  const quote = { starts, expires, cash, maximum, monthly: 0, annual: 0, reserve: 0, error: undefined as string | undefined };
  const fail = (error: string) => ({ ...quote, error });
  if (!programActionAvailable(state)) return fail('La actuación requiere un Gobierno en ejercicio y acceso a Hacienda.');
  if (id && (!existing || ['Cancelado', 'Finalizado'].includes(programStatus(state, existing)))) return fail('El programa ya ha terminado.');
  if (existing && (existing.instrument !== instrument || scopeKey(existing.scope) !== scopeKey(scope))) {
    return fail('Para cambiar de instrumento o de ámbito, cierra este programa y abre otro.');
  }
  if (!Object.hasOwn(ECONOMIC_INSTRUMENTS, instrument) || !ECONOMIC_SECTORS.includes(scope.sector)
    || scope.activityId && ACTIVITY_BY_ID[scope.activityId]?.sector !== scope.sector) {
    return fail('Selecciona un sector o una actividad empresarial del catálogo.');
  }
  if (scope.activityId && isAdministration(scope.activityId)) return fail(funding
    ? 'La administración pública se financia con su presupuesto ordinario.' : 'La administración pública no paga este impuesto.');
  if (scope.regionId && !controlsServiceRegion(state, scope.regionId)) return fail('El Gobierno carece de control efectivo sobre la región.');
  if (!Number.isInteger(months) || months < (funding ? 0 : 1) || months > MAX_PROGRAM_MONTHS) {
    return fail('El programa puede durar entre 1 y 120 meses. La financiación también puede quedar abierta.');
  }
  const legal = funding ? ECONOMY_LAWS.aid : instrument === 'exencion-selectiva' ? ECONOMY_LAWS.relief : ECONOMY_LAWS.surcharge;
  if (state.civic.policyExecution[legal]) return fail('La administración todavía está aplicando el último cambio del marco legal.');
  if (!Number.isInteger(intensity) || intensity < 1 || intensity > maximum) return fail(funding
    ? 'El nivel supera lo que permite la ley de ayudas públicas.'
    : 'La variación supera lo que permite el marco fiscal vigente.');
  const sameFamily = (item: EconomicProgram) => (item.instrument === 'financiacion-selectiva') === funding;
  if (economicPrograms(state).some(item => item.id !== id && sameFamily(item) && scopeKey(item.scope) === scopeKey(scope)
    && !item.cancelled && (!item.expires || item.expires >= starts))) return fail('Ya hay un programa para este ámbito. Puedes cambiar sus condiciones desde la lista.');
  if (!funding) return quote;
  quote.monthly = monthlyFundingLimit(state, scope, intensity);
  quote.annual = quote.monthly * 12;
  quote.reserve = quote.monthly * months;
  if (!quote.monthly) return fail('En el ámbito elegido aún no hay actividad que pueda aprovechar este programa con el marco y la tecnología vigentes.');
  if (quote.reserve > cash + 1e-9) return fail('El Tesoro no puede reservar el importe previsto. Reduce el alcance, el nivel o la duración.');
  return quote;
}

type Milestone = 'aprobación' | 'modificación' | 'suspensión' | 'cancelación' | 'ejecución' | 'vencimiento';

function communicateProgram(state: GameState, program: EconomicProgram, event: Milestone) {
  const id = `news-programa-${program.id}-${program.revision}-${event}`;
  const name = economicScopeName(state, program.scope);
  const instrument = ECONOMIC_INSTRUMENTS[program.instrument].toLocaleLowerCase('es');
  const target = `${instrument} para ${name}`;
  const financing = program.instrument === 'financiacion-selectiva';
  const announced = financing ? `El programa prevé hasta ${formatUsdExact(program.monthlyLimit)} al mes. El gasto dependerá de las inversiones que puedan ejecutarse.`
    : `La disposición modifica el impuesto sobre los beneficios empresariales en hasta ${program.intensity} puntos porcentuales respecto al tipo general.`;
  const events: Record<Milestone, [string, string]> = {
    aprobación: [`El Gobierno aprueba un programa de ${target}`, announced],
    modificación: [`Economía revisa el programa de ${target}`, announced],
    suspensión: [`Economía suspende el programa de ${target}`, 'La medida queda en pausa y el Tesoro recupera los fondos que todavía estaban reservados, si los había.'],
    cancelación: [`El Gobierno pone fin al programa de ${target}`, 'La decisión interrumpe la medida. Se conservan las inversiones ya realizadas y las liquidaciones anteriores.'],
    ejecución: [`Comienza a aplicarse el programa de ${target}`, financing
      ? `Hacienda registra un primer desembolso de ${formatUsdExact(program.lastPayment ?? 0)} para las inversiones y los gastos de operación autorizados.`
      : 'Hacienda ya aplica la disposición en el impuesto sobre los beneficios de las actividades en las que resulta aplicable.'],
    vencimiento: [`Termina el plazo del programa de ${target}`, financing
      ? `Durante su vigencia se desembolsaron ${formatUsdExact(program.delivered ?? 0)}. Se liberan los fondos que quedaron sin ejecutar.`
      : 'En el siguiente cálculo del impuesto se aplicará el régimen general o la disposición que siga vigente en cada actividad y región.'],
  };
  const [headline, summary] = events[event];
  const references = [programReference(program.id)];
  if (program.scope.activityId) references.push({ kind: 'economic-activity', id: program.scope.activityId });
  if (program.region) references.push({ kind: 'region', id: program.region });
  const next = addNews(state, [nationalNews(state, { id, headline, summary, references, category: 'economia',
    editorial: { headline, lead: summary, context: references, protagonistId: null } })]);
  if (event !== 'ejecución' || next === state) return next;
  const repeated = economicPrograms(state).some(other => other.id !== program.id && other.firstExecuted
    && other.instrument === program.instrument && scopeKey(other.scope) === scopeKey(program.scope)
    && daysBetween(other.firstExecuted, state.currentDate) < 120);
  if (repeated) return next;
  const effect = Math.min(1.3, financing ? (program.lastPayment ?? 0) * 2.5 : program.baseline.valueAdded * program.intensity / 2600);
  if (effect < .08) return next;
  const surcharge = program.instrument === 'recargo-selectivo';
  const union = Object.values(state.civic.sectorUnions ?? {}).find(item => item.activityId === program.scope.activityId);
  return scheduleRepercussion(next, { id, kind: 'economia', title: headline, relatedNewsId: id, references,
    changes: [{ issue: 'empresas', attention: effect, satisfaction: surcharge ? -effect * .35 : effect * .35 },
      { issue: 'fiscalidad', attention: effect * .6, satisfaction: surcharge ? effect * .22 : -effect * .12 }],
    organizationReactions: { id, days: 48, entries: [
      { organizationId: 'empresas', value: surcharge ? -effect : effect, reason: 'Cambio en las condiciones de inversión y rentabilidad' },
      { organizationId: union?.id ?? 'trabajo', value: financing ? effect * .7 : -effect * .18, reason: 'Perspectivas de continuidad del empleo' },
    ] },
  });
}

export function enactEconomicProgram(state: GameState, request: EconomicProgramRequest, id?: string) {
  const quote = quoteEconomicProgram(state, request, id);
  const books = state.enterprises;
  if (quote.error || !books) return state;
  const old = economicPrograms(state).find(item => item.id === id);
  if (old && !old.suspended && old.intensity === request.intensity && old.months === request.months && old.starts === quote.starts) return state;
  const delta = quote.reserve - (old?.remaining ?? 0);
  const program: EconomicProgram = {
    ...request, scope: persistedScope(request.scope), id: old?.id ?? `programa-${books.nextMeasure}`, date: old?.date ?? state.currentDate,
    ministry: 'economia', label: `${ECONOMIC_INSTRUMENTS[request.instrument]} · ${economicScopeName(state, request.scope)}`,
    ...(request.scope.regionId && { region: request.scope.regionId }), ...(quote.expires && { expires: quote.expires }),
    starts: quote.starts, paid: (old?.delivered ?? 0) + quote.reserve, remaining: quote.reserve,
    delivered: old?.delivered ?? 0, monthlyLimit: quote.monthly, revisedOn: state.currentDate, revision: (old?.revision ?? 0) + 1,
    baseline: old?.baseline ?? scopeObservation(state, request.scope), ...(old?.firstExecuted && { firstExecuted: old.firstExecuted }),
  };
  const measures = old ? books.measures.map(item => item.id === old.id ? program : item) : [...books.measures, program];
  const next = { ...state, enterprises: { ...books, measures, nextMeasure: books.nextMeasure + (old ? 0 : 1) } };
  return communicateProgram(delta ? post(next, [programPosting(program, delta > 0 ? 'reserva' : 'reintegro', Math.abs(delta))]) : next,
    program, old ? 'modificación' : 'aprobación');
}

export function programForProjection(state: GameState, request: EconomicProgramRequest, id?: string): EconomicProgram | undefined {
  const quote = quoteEconomicProgram(state, request, id);
  if (quote.error || request.instrument === 'financiacion-selectiva') return;
  return { ...request, id: id ?? 'prevision', date: state.currentDate, ministry: 'economia', region: request.scope.regionId,
    label: '', starts: quote.starts, expires: quote.expires, paid: 0, remaining: 0, monthlyLimit: 0,
    revisedOn: state.currentDate, revision: 0, baseline: scopeObservation(state, request.scope) };
}

export function stopEconomicProgram(state: GameState, id: string, suspend: boolean) {
  const books = state.enterprises;
  const current = economicPrograms(state).find(item => item.id === id);
  if (!books || !current || !programActionAvailable(state) || ['Cancelado', 'Finalizado'].includes(programStatus(state, current))
      || (suspend && current.suspended)) return state;
  const program = { ...current, remaining: 0, paid: current.delivered ?? 0, revision: current.revision + 1,
    ...(suspend ? { suspended: state.currentDate } : { cancelled: state.currentDate, outcome: scopeObservation(state, current.scope) }) };
  const next = post({ ...state, enterprises: { ...books, measures: books.measures.map(item => item.id === id ? program : item) } },
    [programPosting(program, 'reintegro', current.remaining)]);
  return communicateProgram(next, program, suspend ? 'suspensión' : 'cancelación');
}

export function reserveRecurringPrograms(state: GameState) {
  const books = state.enterprises;
  if (!books) return state;
  const lines: Posting[] = [];
  let cash = state.nations[state.playerNationId].treasury;
  const ceiling = fundingCeiling(state);
  const measures = books.measures.map(item => {
    if (!isEconomicProgram(item) || item.instrument !== 'financiacion-selectiva' || item.expires || item.remaining
      || item.intensity > ceiling || !programInForce(item, state.currentDate)) return item;
    const remaining = Math.min(cash, item.monthlyLimit);
    if (!remaining) return item;
    cash -= remaining;
    lines.push(programPosting(item, 'reserva', remaining));
    return { ...item, remaining, paid: (item.delivered ?? 0) + remaining };
  });
  return lines.length ? post({ ...state, enterprises: { ...books, measures } }, lines) : state;
}

/** Close the common reserve once, attributing executed aid to the region that received it. */
export function closeEconomicPrograms(state: GameState, lines: Posting[], paid: Map<string, Map<string, number>>, taxation: ReadonlySet<string>) {
  let next = state;
  for (const program of economicPrograms(state)) {
    if (program.cancelled || program.expires && program.expires < state.currentDate && program.outcome) continue;
    const funding = program.instrument === 'financiacion-selectiva';
    const spent = paid.get(program.id);
    if (funding) program.lastPayment = spent ? [...spent.values()].reduce((sum, amount) => sum + amount, 0) : 0;
    for (const [region, amount] of spent ?? []) lines.push(programPosting(program, 'ejecución', amount, region));
    const due = !!program.expires && program.expires <= state.currentDate;
    if (program.remaining && (due || !program.expires)) {
      lines.push(programPosting(program, 'reintegro', program.remaining));
      program.remaining = 0;
      program.paid = program.delivered ?? 0;
    }
    if (!program.firstExecuted && (funding ? !!program.lastPayment : taxation.has(program.id))) {
      program.firstExecuted = state.currentDate;
      next = communicateProgram(next, program, 'ejecución');
    }
    if (due && !program.outcome) {
      program.outcome = scopeObservation(state, program.scope);
      next = communicateProgram(next, program, 'vencimiento');
    }
  }
  return next;
}
