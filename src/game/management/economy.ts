import { addMonths, formatMonthYear } from '../calendar';
import { annualizedGrowth, unemploymentRate } from '../economy/accounts';
import { count } from '../economy/labor';
import type { EconomyFigures } from '../economy/types';
import { inheritedFinanceYear } from '../finance/history';
import { consolidate } from '../finance/ledger';
import type { Finance, FinanceReportPeriod, Period } from '../finance/types';
import type { MinistryId } from '../ministries';
import type { CivicIssue, GameState } from '../types';
import { ramp, type SituationObservation } from './persistence';
import { transportObservation } from '../transport/services';

export const MANAGEMENT_AREAS = ['finance', 'employment', 'prices', 'activity', 'transport'] as const;
export type ManagementArea = typeof MANAGEMENT_AREAS[number];

type SituationProfile = {
  subject: string;
  ministry: MinistryId;
  issues: Partial<Record<CivicIssue, number>>;
  popularity: { loss: number; gain: number };
  advice: string;
};

export const MANAGEMENT_PROFILES: Record<ManagementArea, SituationProfile> = {
  finance: { subject: 'las cuentas públicas', ministry: 'hacienda', issues: { fiscalidad: 1, 'sector-publico': .55 }, popularity: { loss: 5.8, gain: 3.4 },
    advice: 'Conviene comprobar qué parte de la presión viene del saldo, los intereses y los próximos pagos en Hacienda.' },
  employment: { subject: 'el mercado laboral', ministry: 'trabajo', issues: { empleo: 1 }, popularity: { loss: 5.5, gain: 3.8 },
    advice: 'Conviene comparar los ocupados y los activos en el indicador de Empleo para ver si el cambio se mantiene.' },
  prices: { subject: 'los precios y el poder adquisitivo', ministry: 'economia', issues: { 'poder-adquisitivo': 1 }, popularity: { loss: 5, gain: 3.1 },
    advice: 'Conviene seguir la evolución de los precios y de la capacidad de compra antes de valorar nuevas medidas.' },
  activity: { subject: 'la actividad económica', ministry: 'economia', issues: { empresas: 1, industria: .55 }, popularity: { loss: 4.2, gain: 3.4 },
    advice: 'Conviene comparar la producción a precios constantes y ver qué sectores explican el cambio.' },
  transport: { subject: 'los servicios de transporte', ministry: 'transporte',
    issues: { transporte: .85, 'transporte-terrestre': .65, 'transporte-ferroviario': .55, discapacidad: .35 },
    popularity: { loss: 2.2, gain: 1.4 }, advice: 'Conviene revisar el servicio prestado, la cobertura y la conservación de las redes.' },
};

type Signal = { value: number; label: string };
const strongest = (signals: Signal[]) => signals.reduce((best, item) => item.value > best.value ? item : best);
const format = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const pct = (value: number) => format.format(value) + ' %';
const pp = (value: number) => (value > 0 ? '+' : '') + format.format(value) + ' pp';
const monthLabel = (date: string) => formatMonthYear(Number(date.slice(0, 4)), Number(date.slice(5, 7))).toLowerCase();
const change = (prior: number, current: number) => prior > 0 ? (current / prior - 1) * 100 : 0;
const debtRatio = (period: Pick<FinanceReportPeriod, 'debt' | 'nominal'>) => 100 * period.debt / Math.max(1, period.nominal);
const deficitRatio = (period: FinanceReportPeriod) => -1200 * period.balance / (Math.max(1, period.nominal) * period.months);
const priceIndex = (figures: EconomyFigures) => figures.realGdp > 0 ? figures.nominalGdp / figures.realGdp : undefined;

function financeObservation(finance: Finance, closedOn?: string): SituationObservation {
  const last = finance.monthly.at(-1);
  const consecutive = last && finance.monthly.slice(-3).filter(period => period.date >= addMonths(last.date, -2));
  const period = consecutive && consolidate(consecutive);
  const inherited = !closedOn && !period ? inheritedFinanceYear(finance) : undefined;
  const accounts = period ?? inherited;
  const outstanding = last && closedOn ? last : finance.current;
  const debt = debtRatio(outstanding);
  const deficit = accounts ? deficitRatio(accounts) : undefined;
  const interest = accounts ? 100 * accounts.interest / Math.max(.001, accounts.income) : undefined;
  const paymentPressure = accounts && accounts.expense > 0
    ? 100 * (outstanding.arrears + outstanding.overdue) / (accounts.expense / accounts.months) : undefined;
  const levels = [
    { value: ramp(debt, 105, 165), label: 'Endeudamiento prolongado' },
    { value: deficit === undefined ? 0 : ramp(deficit, 4, 12), label: 'Déficit persistente' },
    { value: interest === undefined ? 0 : ramp(interest, 8, 22), label: 'Carga de intereses prolongada' },
    { value: paymentPressure === undefined ? 0 : ramp(paymentPressure, 3, 65), label: 'Dificultades de pago persistentes' },
  ];
  const before = last && addMonths(last.date, -6);
  const opening = before && finance.monthly[0]?.date === addMonths(before, 1) ? inheritedFinanceYear(finance) : undefined;
  const older = finance.monthly.find(item => item.date === before) ?? (opening?.date === before ? opening : undefined);
  const debtMove = older && debt - debtRatio(older);
  const worsening = debtMove === undefined ? 0 : ramp(debtMove, 4, 20) * ramp(debt, 85, 110);
  const adverse = strongest([...levels, { value: worsening, label: 'Endeudamiento prolongado' }]);
  const hasMargin = !!period && period.months === 3 && outstanding.arrears + outstanding.overdue <= .001
    && (deficit ?? Infinity) < 3.5 && (interest ?? Infinity) < 10;
  const favorable = hasMargin ? Math.max(
    debtMove === undefined ? 0 : .80 * ramp(-debtMove, 3, 17),
    .30 * ramp(90 - debt, 0, 28) * ramp(3.5 - (deficit ?? 3.5), 0, 3.5),
  ) : 0;
  const facts = [
    `Deuda del ${pct(debt)} del PIB${debtMove !== undefined ? ` (${pp(debtMove)} en seis meses)` : ''}`,
    deficit === undefined ? '' : `saldo del ${pct(-deficit)} del PIB al ritmo del periodo`,
    interest === undefined ? '' : `intereses del ${pct(interest)} de los ingresos`,
    paymentPressure === undefined ? '' : `atrasos equivalentes al ${pct(paymentPressure)} de un mes de gasto`,
  ].filter(Boolean).join(', ');
  const periodLabel = period ? `Cuentas de campaña de ${period.months} ${period.months === 1 ? 'mes' : 'meses'} hasta ${monthLabel(period.date)}`
    : inherited ? 'Referencia fiscal heredada' : 'Posición financiera de partida';
  return { severity: strongest(levels).value, adverse: adverse.value, favorable: favorable * (1 - adverse.value),
    adverseLabel: adverse.label, favorableLabel: 'Saneamiento de las cuentas públicas', detail: `${periodLabel}. ${facts}.` };
}

function employmentObservation(current: EconomyFigures, prior: EconomyFigures | undefined, date: string): SituationObservation {
  const unemployment = unemploymentRate(current);
  const previous = prior && unemploymentRate(prior);
  const gap = previous === undefined ? undefined : unemployment - previous;
  const jobs = prior && change(count(prior.employed), count(current.employed));
  const severity = ramp(unemployment, 11.5, 24);
  const worsening = Math.max(gap === undefined ? 0 : ramp(gap, .8, 5), jobs === undefined ? 0 : ramp(-jobs, .9, 6));
  const adverse = Math.max(severity, worsening);
  const hiring = jobs === undefined || (gap ?? 0) > .3 ? 0 : .88 * ramp(jobs, .40, 2.4);
  const lowUnemployment = jobs === undefined || jobs < -.1 ? 0 : .30 * ramp(9 - unemployment, 0, 4);
  return { severity, adverse, favorable: Math.max(hiring, lowUnemployment) * (1 - adverse),
    adverseLabel: worsening > severity ? 'Deterioro continuado del empleo' : 'Desempleo persistente',
    favorableLabel: hiring > 0 && hiring >= lowUnemployment ? 'Creación sostenida de empleo' : 'Mejora sostenida del empleo',
    detail: `Corte laboral a ${monthLabel(date)}. Paro del ${pct(unemployment)}${gap !== undefined
      ? ` (${pp(gap)} en tres meses) y variación de ocupados del ${pct(jobs!)} en el mismo periodo` : ''}.` };
}

function pricesObservation(inflation: number, pay: number | undefined, date: string, closed: boolean): SituationObservation {
  const inflationPressure = ramp(inflation, 4.2, 12);
  const purchasingPressure = pay === undefined ? 0 : .70 * ramp(-pay, .7, 4);
  const adverse = Math.max(inflationPressure, purchasingPressure);
  const favorable = closed && inflation >= 0 && (pay === undefined || pay >= -.7)
    ? .60 * ramp(3.4 - inflation, 0, 1.65) : 0;
  return { severity: adverse, adverse, favorable,
    favorableLabel: inflation < 3.4 ? 'Estabilidad de precios sostenida' : 'Moderación de la presión sobre el poder adquisitivo',
    adverseLabel: inflationPressure >= purchasingPressure ? 'Inflación prolongada' : 'Pérdida sostenida de poder adquisitivo',
    detail: closed ? `Cierre a ${monthLabel(date)}. Precios del modelo ${pct(inflation)} anualizado en tres meses.${pay === undefined
      ? '' : ` Variación trimestral del salario neto real por ocupado ${pct(pay)}.`}`
      : `Tasa de inflación del escenario en la toma de posesión ${pct(inflation)}.` };
}

function activityObservation(growth: number, date: string, closed: boolean): SituationObservation {
  const adverse = ramp(.4 - growth, 0, 7.4);
  return { severity: adverse, adverse, favorable: closed ? .87 * ramp(growth, 2.3, 5.5) : 0,
    adverseLabel: growth < -1 ? 'Contracción económica prolongada' : 'Estancamiento económico',
    favorableLabel: growth > 2.3 ? 'Crecimiento económico sostenido' : 'Recuperación de la actividad económica',
    detail: closed ? `Cierre a ${monthLabel(date)}. Variación del PIB real de los últimos tres meses ${pct(growth)} anualizada.`
      : `Crecimiento de referencia en la toma de posesión ${pct(growth)}.` };
}

export function economicObservations(state: GameState, closedOn?: string): Partial<Record<ManagementArea, SituationObservation>> {
  const economy = state.territorialEconomy;
  const nation = state.nations[state.playerNationId];
  if (!economy || economy.nationId !== state.playerNationId || !nation) return {};
  const snapshot = economy.history.monthly.at(-1) ?? economy.history.initial;
  if (closedOn && snapshot.date !== closedOn) return {};
  const pastDate = addMonths(snapshot.date, -3);
  const previous = economy.history.monthly.find(item => item.date === pastDate)
    ?? (economy.history.initial.date === pastDate ? economy.history.initial : undefined);
  const latest = snapshot.national;
  const previousIndex = previous && priceIndex(previous.national);
  const currentIndex = priceIndex(latest);
  const finance = state.finance;
  const lastFinance = finance?.monthly.at(-1);
  const previousPay: Period | undefined = lastFinance && finance?.monthly.find(item => item.date === addMonths(lastFinance.date, -3));
  const pay = lastFinance?.realTakeHomePay !== undefined && previousPay?.realTakeHomePay !== undefined && previousPay.realTakeHomePay > 0
    ? change(previousPay.realTakeHomePay, lastFinance.realTakeHomePay) : undefined;
  const realGrowth = previous && annualizedGrowth(previous.national.realGdp, latest.realGdp, 3);
  const inflation = previousIndex && currentIndex ? annualizedGrowth(previousIndex, currentIndex, 3) : undefined;
  const hasFiscalClose = closedOn && lastFinance?.date === addMonths(closedOn, -1) && finance?.current.date === closedOn;
  return {
    ...finance && (!closedOn || hasFiscalClose) && { finance: financeObservation(finance, closedOn) },
    employment: employmentObservation(latest, previous?.national, snapshot.date),
    ...(!closedOn || inflation !== undefined) && { prices: pricesObservation(inflation ?? nation.inflation, pay, snapshot.date, inflation !== undefined) },
    ...(!closedOn || realGrowth !== undefined) && { activity: activityObservation(realGrowth ?? nation.gdpGrowth, snapshot.date, realGrowth !== undefined) },
    transport: transportObservation(state, closedOn),
  };
}
