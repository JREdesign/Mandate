import { addMonths } from '../calendar';
import { formatSpanishNumber } from '../concepts';
import { MINISTRIES, type MinistryId } from '../ministries';
import type { GameState } from '../types';
import { quoteDebt, representative, type Creditor, type Request } from './debt';
import { fiscalMonthLabel, isInheritedFinance, type FiscalComparison } from './history';
import { consolidate } from './ledger';
import { dueTotal } from './maturities';
import type { reports } from './reports';
import { hasRepaymentMargin, sustainedFiscalDeficit } from './signals';
import type { Amounts, Period } from './types';

export type TreasuryAdviceTarget =
  | { kind: 'debt'; request?: Request; calendar?: boolean }
  | { kind: 'spending'; ministry?: MinistryId }
  | { kind: 'law'; lawId?: string }
  | { kind: 'report'; report: 'accounts' | 'income' };

export interface MinisterAdvice<Target> {
  id: string;
  tone: 'problem' | 'risk' | 'opportunity';
  direction?: 'up' | 'down';
  title: string;
  finding: string;
  consequence: string;
  recommendation: string;
  action: { label: string; target: Target };
}

type Advice = MinisterAdvice<TreasuryAdviceTarget>;
const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const rateNumber = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const money = (value: number) => `${formatSpanishNumber(value * 1000)} M USD`;
const rate = (value: number) => `${rateNumber.format(value)} %`;
const comparableLabel = (comparison: FiscalComparison) => {
  const { current, previous, cadence } = comparison;
  const label = (period: typeof current) => cadence === 'year' ? period.date.slice(0, 4) : fiscalMonthLabel(period.date).toLowerCase();
  const source = isInheritedFinance(current) || isInheritedFinance(previous) ? ' con referencia heredada' : '';
  return `en ${label(current)} frente a ${label(previous)}${source}`;
};

export function fiscalChange(current: number, previous: number) {
  return previous > 0 ? (current / previous - 1) * 100 : undefined;
}

function availableOperation(state: GameState, request: Request) {
  const actor = representative(state, request.creditor);
  if (!actor || actor.id === state.constitution.playerPersonId) return;
  const { limit } = quoteDebt(state, request, actor.id);
  // El formulario trabaja en millones. El redondeo hacia abajo mantiene el importe dentro de la oferta.
  const amount = Math.floor(Math.min(limit, request.amount) * 1000) / 1000;
  if (amount <= 0) return;
  const revised = { ...request, amount };
  const quote = quoteDebt(state, revised, actor.id);
  if (!quote.error) return { request: revised, rate: quote.rate };
}

function liquidityAdvice(state: GameState, due: number, ordinaryMonthly: number): Advice | undefined {
  const { arrears, overdue, cash } = state.finance!.current;
  const gap = Math.max(0, due + arrears - cash);
  const hasLatePayments = arrears + overdue > 1e-6;
  if (!hasLatePayments && cash - due >= ordinaryMonthly) return;
  const offer = gap > 0 ? availableOperation(state, { kind: 'emisión', creditor: 'nacional', amount: gap }) : undefined;
  const latePayments = [
    arrears > 0 ? `${money(arrears)} en gastos e intereses atrasados` : '',
    overdue > 0 ? `${money(overdue)} de deuda que ya debíamos haber devuelto` : '',
  ].filter(Boolean).join(' y ');
  const recommendation = offer ? `Puede pedir una reunión para estudiar un préstamo de ${money(offer.request.amount)}. El interés estimado hoy es del ${rate(offer.rate)} anual.`
    : 'El calendario recoge cuándo se deben abonar las próximas cuotas. También puede consultar las opciones de financiación.';
  return {
    id: 'liquidity', tone: hasLatePayments ? 'problem' : 'risk',
    title: hasLatePayments ? 'Pagos pendientes' : gap > 0 ? 'Vencimientos por cubrir' : 'Reserva de caja ajustada',
    finding: hasLatePayments ? `Seguimos teniendo pendiente el pago de ${latePayments}.`
      : gap > 0 ? `Faltan ${money(gap)} para cubrir la deuda que hay que devolver en los próximos tres meses.`
        : due > 0 ? `Tras reservar ${money(due)} para devolver deuda, quedaría menos de un mes de gasto habitual.`
          : 'La caja de hoy no cubre un mes de gasto habitual.',
    consequence: hasLatePayments ? 'Si se acumulan más atrasos, tendremos menos margen para atender nuevos pagos y podría encarecerse el crédito.'
      : 'Los próximos cobros pueden dar algo de margen. Si tardan en llegar, será más difícil atender los pagos.',
    recommendation, action: { label: offer ? 'Consultar entidad acreedora' : 'Consultar fechas de pago',
      target: offer ? { kind: 'debt', request: offer.request } : { kind: 'debt', calendar: true } },
  };
}

function spendingLeader(current: Amounts, previous: Amounts) {
  const largest = MINISTRIES.map(ministry => ({ ...ministry, change: (current[ministry.id] ?? 0) - (previous[ministry.id] ?? 0) }))
    .sort((a, b) => b.change - a.change)[0];
  return largest.change > 0 ? largest : undefined;
}

function spendingIncrease(current: Period | undefined, previous: Period | undefined) {
  if (current && previous && addMonths(previous.date, 1) === current.date && current.expense > previous.expense) {
    return spendingLeader(current.ministries, previous.ministries);
  }
}

function deficitAdvice(quarter: Period | undefined, months: Period[], comparison: FiscalComparison | undefined,
  report: ReturnType<typeof reports>): Advice | undefined {
  const persistent = quarter && months.length === 3 && months.every((period, i) => addMonths(months[0].date, i) === period.date)
    && (sustainedFiscalDeficit(quarter) || months.every(period => period.balance < -1e-6));
  const inherited = !report.latest && comparison?.cadence === 'year' && comparison.current.balance < 0 && comparison.previous.balance < 0
    ? comparison.current : undefined;
  if (!persistent && !inherited) return;
  const spending = persistent ? spendingIncrease(months.at(-1), months.at(-2)) : undefined;
  const projected = report.ytd.months >= 3 ? report.forecast.balance : undefined;
  return {
    id: 'deficit', tone: 'problem', direction: 'down', title: 'Déficit continuado',
    finding: inherited ? `El último ejercicio anterior a la campaña terminó con un déficit de ${money(-inherited.balance)}. Los ingresos tampoco cubrieron el gasto el año anterior.`
      : `En los tres últimos meses, el gasto del Estado superó a los ingresos en ${money(-quarter!.balance)}.`,
    consequence: projected !== undefined && projected < 0
      ? `Al ritmo previsto de ingresos y gastos habituales, el año podría cerrar con un déficit de ${money(-projected)}.`
      : 'Si el gasto sigue superando a los ingresos, quedará menos dinero en caja y quizá haga falta pedir financiación.',
    recommendation: spending ? `El mayor aumento del último mes corresponde a ${spending.name}, con ${money(spending.change)} más de gasto. Puede examinar sus partidas en el informe.`
      : 'En el informe puede comparar los principales gastos con los ingresos antes de decidir qué medidas estudiar.',
    action: { label: 'Revisar el gasto', target: { kind: 'spending', ministry: spending?.id } },
  };
}

function consumptionAdvice(months: Period[]): Advice | undefined {
  const current = months.at(-1);
  if (current?.householdConsumption === undefined) return;
  const sameMonth = months.find(period => period.date === addMonths(current.date, -12) && period.householdConsumption !== undefined);
  const previous = sameMonth ?? months.find(period => period.date === addMonths(current.date, -1));
  if (previous?.householdConsumption === undefined) return;
  const change = fiscalChange(current.householdConsumption, previous.householdConsumption);
  if (change === undefined || change > -2) return;
  return {
    id: 'consumption', tone: 'risk', direction: 'down', title: 'Consumo de los hogares a la baja',
    finding: `El consumo de los hogares, medido a los mismos precios, cayó un ${number.format(-change)} % en ${fiscalMonthLabel(current.date).toLowerCase()} frente a ${fiscalMonthLabel(previous.date).toLowerCase()}.`,
    consequence: 'Subir el IVA ahora podría reducir aún más la capacidad de compra y limitar lo que recauda el impuesto.',
    recommendation: 'Si está considerando cambiar el tipo del IVA, conviene revisar primero la previsión para los hogares y la recaudación.',
    action: { label: 'Consultar el IVA', target: { kind: 'law', lawId: 'iva' } },
  };
}

function revenueAdvice(comparison: FiscalComparison | undefined): Advice | undefined {
  if (!comparison) return;
  const change = fiscalChange(comparison.current.taxes, comparison.previous.taxes);
  if (change === undefined || Math.abs(change) < 2) return;
  const up = change > 0;
  const balanceWorsened = comparison.current.balance < comparison.previous.balance;
  return {
    id: 'revenue', tone: up ? 'opportunity' : 'risk', direction: up ? 'up' : 'down',
    title: up ? 'Mejora de la recaudación' : 'Menor recaudación',
    finding: `La recaudación de impuestos y cotizaciones ${up ? 'aumentó' : 'cayó'} un ${number.format(Math.abs(change))} % ${comparableLabel(comparison)}.`,
    consequence: up ? (balanceWorsened ? 'La diferencia entre ingresos y gastos empeoró. Conviene revisar cómo evolucionó el gasto.'
      : 'Si la recaudación sigue creciendo y el gasto se mantiene, podrían mejorar las cuentas.')
      : 'Si la caída se prolonga, habrá menos margen para pagar el gasto habitual.',
    recommendation: 'El informe de ingresos permite comparar qué aportó cada impuesto en los periodos disponibles.',
    action: { label: 'Consultar recaudación', target: { kind: 'report', report: 'income' } },
  };
}

function spendingAdvice(comparison: FiscalComparison | undefined): Advice | undefined {
  if (!comparison || isInheritedFinance(comparison.current)) return;
  const { current, previous } = comparison;
  if (current.balance >= previous.balance || (fiscalChange(current.expense, previous.expense) ?? 0) < 2) return;
  const leading = spendingLeader(current.ministries, previous.ministries);
  return {
    id: 'spending', tone: 'risk', direction: 'up', title: 'El crecimiento del gasto estrecha el margen',
    finding: `El gasto aumentó en ${money(current.expense - previous.expense)} ${comparableLabel(comparison)}. El saldo entre ingresos y gastos empeoró.`,
    consequence: 'Si el gasto sigue creciendo más que los ingresos, podría aumentar la necesidad de financiación.',
    recommendation: leading ? `Puede consultar las partidas de ${leading.name}, el ministerio con el mayor aumento en ese periodo.` : 'El informe muestra qué carteras concentran el grueso del gasto.',
    action: { label: 'Consultar desglose de gastos', target: { kind: 'spending', ministry: leading?.id } },
  };
}

function debtAdvice(state: GameState, quarter: Period | undefined, due: number): Advice | undefined {
  const { debts, current: { cash, debt }, confidence } = state.finance!;
  if (confidence < 42) return {
    id: 'credit', tone: 'risk', title: 'Condiciones de crédito más exigentes',
    finding: `La confianza de quienes prestan dinero al país está en ${number.format(confidence)} sobre 100.`,
    consequence: 'Con la confianza actual, pedir prestado cuesta más y hay menos tiempo para devolverlo.',
    recommendation: 'Conviene comparar los intereses y los plazos que ofrecen los acreedores antes de renovar un préstamo o pedir otro.',
    action: { label: 'Consultar financiación', target: { kind: 'debt' } },
  };
  if (!quarter || !hasRepaymentMargin({ ...quarter, cash, debt }, due)) return;
  const obligation = debts.filter(item => item.principal > 0 && item.rate > 0).sort((a, b) => b.rate - a.rate)[0];
  if (!obligation) return;
  const offer = availableOperation(state, { kind: 'amortización', creditor: obligation.creditor as Creditor,
    debtId: obligation.id, amount: cash - due - quarter.expense });
  if (!offer) return;
  return {
    id: 'repayment', tone: 'opportunity', direction: 'down', title: 'Margen para devolver deuda',
    finding: `Podemos afrontar los próximos vencimientos y todavía queda margen para devolver por adelantado parte de un préstamo al ${rate(obligation.rate)} anual.`,
    consequence: 'Adelantar el pago reduciría los intereses futuros y dejaría menos dinero disponible para otros gastos.',
    recommendation: `Puede comparar el ahorro en intereses con el dinero que quedaría en caja si se devuelven ${money(offer.request.amount)}.`,
    action: { label: 'Consultar devolución de deuda', target: { kind: 'debt', request: offer.request } },
  };
}

// El parte conserva las cifras del informe evaluado, aunque la partida haya avanzado.
function describeFiscalObservation(detail: string) {
  return detail
    .replace(/^Cuentas de campaña de (.+?) hasta (.+?)\. /u, 'El informe toma como referencia las cuentas de $1 hasta $2. ')
    .replace(/^Referencia fiscal heredada\. /u, 'El informe toma como referencia las cuentas anteriores al inicio de la campaña. ')
    .replace(/^Posición financiera de partida\. /u, 'Las cifras corresponden a la posición financiera de partida. ')
    .replace(/Deuda del ([^%]+%) del PIB(?: \(([^)]+) en seis meses\))?/u,
      (_match, debt: string, change?: string) => 'La deuda equivale al ' + debt + ' del PIB'
        + (change ? '. Su peso sobre el PIB ha variado ' + change + ' en seis meses' : ''))
    .replace(/, saldo del ([^%]+%) del PIB al ritmo del periodo/u, '. Al ritmo de ingresos y gastos de esas cuentas, el saldo anual equivaldría al $1 del PIB')
    .replace(/, intereses del ([^%]+%) de los ingresos/u, '. Los intereses contabilizados representan el $1 de los ingresos')
    .replace(/, atrasos equivalentes al ([^%]+%) de un mes de gasto/u, '. Los pagos atrasados equivalen al $1 del gasto de un mes medio del periodo');
}

function sustainedFinanceAdvice(state: GameState): Advice | undefined {
  const situation = state.civic.management?.areas.finance;
  if (!situation?.observation || Math.abs(situation.level) < .22) return;
  const improving = situation.level > 0;
  return {
    id: 'sustained-finance', tone: improving ? 'opportunity' : 'risk',
    title: (improving ? situation.favorableLabel : situation.adverseLabel) ?? 'Evolución de las cuentas públicas',
    finding: `${improving ? 'La valoración de las cuentas refleja una mejoría sostenida.'
      : 'Las dificultades de las cuentas públicas siguen pesando en la valoración de la gestión.'} ${describeFiscalObservation(situation.observation.detail)}`,
    consequence: improving ? 'Si la mejoría continúa, puede aliviar la preocupación por las finanzas del Estado.'
      : 'Mientras persista la presión sobre las cuentas, será más difícil recuperar la confianza en la gestión.',
    recommendation: 'En el informe puede comparar los ingresos, los gastos y las obligaciones pendientes de los últimos meses.',
    action: { label: 'Consultar cuentas públicas', target: { kind: 'report', report: 'accounts' } },
  };
}

export function treasuryBriefing(state: GameState, report: ReturnType<typeof reports>, comparison: FiscalComparison | undefined) {
  const f = state.finance!;
  const due = dueTotal(f.debts, addMonths(state.currentDate, 3));
  const months = f.monthly.slice(-3);
  const quarter = consolidate(months);
  const liquidity = liquidityAdvice(state, due, report.ordinaryMonthly);
  const deficit = deficitAdvice(quarter, months, comparison, report);
  const debtReview = !liquidity ? debtAdvice(state, quarter, due) : undefined;
  const sustained = liquidity || deficit ? undefined : sustainedFinanceAdvice(state);
  const advice = [liquidity, deficit, sustained, consumptionAdvice(f.monthly), deficit ? undefined : spendingAdvice(comparison),
    debtReview?.tone === 'risk' ? debtReview : undefined, revenueAdvice(comparison), debtReview?.tone === 'opportunity' ? debtReview : undefined]
    .filter((item): item is Advice => !!item).slice(0, 4);
  let assessment = 'La caja ofrece margen para los próximos pagos. En estas cuentas puede consultar los ingresos del Estado y los pagos que aún debe afrontar antes de asumir nuevos compromisos.';
  if (liquidity) assessment = 'Conviene revisar primero qué pagos podemos atender con la caja de hoy y con los cobros que esperamos recibir.';
  else if (deficit) assessment = `Podemos atender la deuda de los próximos meses con el dinero en caja. ${deficit.finding}`;
  else if (advice.length) assessment = advice[0].finding;
  else if (!report.latest && !f.openingReference) assessment = 'Ya puede consultar los recursos con los que cuenta el Estado. Cuando concluya el primer mes, dispondremos de cifras para valorar la recaudación y el saldo del ejercicio.';
  return { advice, assessment };
}
