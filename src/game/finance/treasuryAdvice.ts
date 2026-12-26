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
  const recommendation = offer ? `Solicita una reunión para estudiar un préstamo de ${money(offer.request.amount)}. Hoy se estima un tipo del ${rate(offer.rate)} anual.`
    : 'Revisa el calendario de pagos y las opciones de financiación disponibles.';
  return {
    id: 'liquidity', tone: hasLatePayments ? 'problem' : 'risk',
    title: hasLatePayments ? 'Pagos pendientes' : gap > 0 ? 'Vencimientos por cubrir' : 'Reserva de caja ajustada',
    finding: hasLatePayments ? `Quedan ${money(arrears)} en gastos e intereses atrasados y ${money(overdue)} en deuda por devolver.`
      : gap > 0 ? `Faltan ${money(gap)} para cubrir la deuda que hay que devolver en los próximos tres meses.`
        : due > 0 ? `Tras reservar ${money(due)} para devolver deuda, quedaría menos de un mes de gasto habitual.`
          : 'La caja de hoy no cubre un mes de gasto habitual.',
    consequence: hasLatePayments ? 'Si los atrasos persisten, podrían retrasar otros pagos y encarecer el crédito.'
      : 'Los próximos cobros pueden aliviar la presión. Si se retrasan, quedará menos dinero para pagar las facturas.',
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
    finding: inherited ? `El último año antes de la partida cerró con un déficit de ${money(-inherited.balance)}. En el anterior también hubo déficit.`
      : `En los tres últimos meses se gastaron ${money(-quarter!.balance)} más de los que ingresaron.`,
    consequence: projected !== undefined && projected < 0
      ? `Al ritmo previsto de ingresos y gastos habituales, el año podría cerrar con un déficit de ${money(-projected)}.`
      : 'Si el gasto sigue superando a los ingresos, quedará menos dinero en caja y quizá haga falta pedir financiación.',
    recommendation: spending ? `${spending.name} registra el mayor aumento de gasto del último cierre, con ${money(spending.change)}. Consulta su peso en el desglose.`
      : 'Compara los principales gastos con los ingresos antes de decidir qué medidas estudiar.',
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
    recommendation: 'Compara el efecto sobre los hogares y la recaudación antes de plantear un cambio en el tipo.',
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
    recommendation: 'Revisa qué impuestos y cotizaciones explican el cambio cuando se cierren las próximas cuentas.',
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
    finding: `El gasto creció en ${money(current.expense - previous.expense)} ${comparableLabel(comparison)} y el saldo se deterioró.`,
    consequence: 'Si el gasto sigue creciendo más que los ingresos, podría aumentar la necesidad de financiación.',
    recommendation: leading ? `Compara el peso de ${leading.name}, la cartera con el mayor aumento en ese periodo.` : 'Consulta las carteras que más pesan en el gasto.',
    action: { label: 'Consultar desglose de gastos', target: { kind: 'spending', ministry: leading?.id } },
  };
}

function debtAdvice(state: GameState, quarter: Period | undefined, due: number): Advice | undefined {
  const { debts, current: { cash, debt }, confidence } = state.finance!;
  if (confidence < 42) return {
    id: 'credit', tone: 'risk', title: 'Condiciones de crédito más exigentes',
    finding: `La confianza de quienes prestan dinero al país está en ${number.format(confidence)} sobre 100.`,
    consequence: 'Con la confianza actual, pedir prestado cuesta más y hay menos tiempo para devolverlo.',
    recommendation: 'Contrasta las condiciones y el coste antes de renovar o solicitar más deuda.',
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
    finding: `La caja cubre la deuda que vence pronto y deja margen para gastos. Puedes devolver por adelantado deuda al ${rate(obligation.rate)} anual.`,
    consequence: 'Pagar parte de esa deuda reduciría los intereses futuros y consumiría algo de caja.',
    recommendation: `Compara cuánto ahorrarías en intereses con el dinero que quedaría en caja al devolver ${money(offer.request.amount)}.`,
    action: { label: 'Consultar devolución de deuda', target: { kind: 'debt', request: offer.request } },
  };
}

function sustainedFinanceAdvice(state: GameState): Advice | undefined {
  const situation = state.civic.management?.areas.finance;
  if (!situation?.observation || Math.abs(situation.level) < .22) return;
  const improving = situation.level > 0;
  return {
    id: 'sustained-finance', tone: improving ? 'opportunity' : 'risk',
    title: (improving ? situation.favorableLabel : situation.adverseLabel) ?? 'Evolución de las cuentas públicas',
    finding: situation.observation.detail,
    consequence: improving ? 'La mejora durante varios cierres reduce la preocupación por las cuentas.'
      : 'Si la presión continúa, podría pesar más en la satisfacción con la gestión.',
    recommendation: 'Compara los cierres efectivos en el informe de cuentas públicas.',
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
  let assessment = 'Hay dinero para los próximos pagos. Conviene revisar los ingresos y gastos del mes antes de asumir nuevos compromisos.';
  if (liquidity) assessment = 'La prioridad es revisar qué pagos podemos cubrir con el dinero en caja y los cobros previstos.';
  else if (deficit) assessment = 'Hay dinero para devolver la deuda que vence en los próximos meses. El gasto sigue superando a los ingresos.';
  else if (advice.length) assessment = advice[0].finding;
  else if (!report.latest && !f.openingReference) assessment = 'El primer cierre nos permitirá valorar la recaudación y el saldo del ejercicio.';
  return { advice, assessment };
}
