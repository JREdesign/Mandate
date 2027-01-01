import { useId, useMemo, useState, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { increment, total } from '../game/finance/ledger';
import { ministryFiscalPeriods, ministryLineName } from '../game/finance/reports';
import { commitments, ministryPlannedLines, ministryPlans } from '../game/finance/spending';
import type { Amounts, Period } from '../game/finance/types';
import { getMinistryTitle, type MinistryId } from '../game/ministries';
import type { GameState } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { Explain } from './Explain';
import { usd } from './IndicatorCharts';
import { distributionRows, TreasuryDistribution } from './TreasuryDistribution';
import { TreasuryTrend } from './TreasuryTrend';
import { exactUsd, fiscalScope } from './treasuryFigures';
import './treasuryCharts.css';

export interface MinistryAccountOptions {
  plan?: ReturnType<typeof ministryPlans>[string];
  periods?: ReturnType<typeof ministryFiscalPeriods>;
  openingReceipts?: Amounts;
  expenseRows?: (lines: Amounts) => ReturnType<typeof distributionRows>;
  details?: (period: Period, current: boolean) => ReactNode;
}

const annualize = (items: Amounts) => Object.fromEntries(Object.entries(items).map(([id, amount]) => [id, 12 * amount]));
const spendingRows = (items: Amounts) => Object.entries(items).map(([id, amount]) => ({ id, label: id, amount }));
const planScope = {
  label: 'Previsión anual de apertura', origin: 'Estima doce meses de gasto ordinario con la financiación, los precios y las obligaciones vigentes.', inherited: false,
};

export function MinistryAccounts({ state, ministry, options, openTreasury }: {
  state: GameState; ministry: Exclude<MinistryId, 'hacienda'>; options?: MinistryAccountOptions; openTreasury?: () => void;
}) {
  const heading = useId();
  const [cut, setCut] = useState('current');
  const periods = useMemo(() => options?.periods ?? (state.finance && ministryFiscalPeriods(state, ministry)), [options?.periods, state, ministry]);
  const plan = useMemo(() => options?.plan ?? (state.territorialEconomy && ministryPlans(state)[ministry]), [options?.plan, state, ministry]);
  const years = periods?.history.annual.filter(row => row.months === 12) ?? [];
  const closedYear = years.find(period => period.date === cut);
  const period = closedYear ?? periods?.current;

  const header = <header className="treasury-section-head">
      <h3 id={heading}>Cuentas del {getMinistryTitle(ministry)}</h3>
      <div className="treasury-actions">
        {years.length > 0 && <select className="treasury-report-period" aria-label="Ejercicio de las cuentas ministeriales"
          value={closedYear?.date ?? 'current'} onChange={event => setCut(event.currentTarget.value)}>
          <option value="current">Ejercicio en curso</option>
          {years.slice().reverse().map(year => <option key={year.date} value={year.date}>{year.date.slice(0, 4)}</option>)}
        </select>}
        {openTreasury && <button type="button" className="treasury-link" onClick={openTreasury}>
          Consultar en Hacienda <ArrowUpRight size={14} aria-hidden="true" />
        </button>}
      </div>
    </header>;
  if (!period || !periods) return <section className="ministry-accounts" aria-labelledby={heading}>
    {header}<p className="treasury-quiet">Las cuentas de esta cartera aún no están disponibles en Hacienda.</p>
  </section>;

  const current = !closedYear;
  const opening = current && !period.months && !period.expense && !period.income;
  const estimate = opening && plan;
  const scope = fiscalScope(period, current ? 'current' : 'year', state.currentDate);
  const expenseScope = estimate ? planScope : scope;
  const incomeEstimate = opening && options?.openingReceipts;
  const incomeScope = incomeEstimate ? { ...planScope, origin: 'Estima doce meses de ingresos con las tarifas, los tributos y la actividad vigentes.' } : scope;
  const sources = incomeEstimate ? annualize(incomeEstimate) : period.sources;
  const income = incomeEstimate ? total(sources) : period.income;
  const incomeRows = distributionRows(sources, 'income');
  const undisclosed = income - total(sources);
  if (incomeRows.some(row => row.amount > 0) && undisclosed > 1e-10) {
    incomeRows.push({ id: 'sin-desglose', label: 'Otros ingresos atribuidos', amount: undisclosed });
  }
  const lines = estimate ? {} : period.lines;
  if (estimate) for (const [item, amount] of Object.entries(ministryPlannedLines(ministry, estimate))) {
    increment(lines, ministryLineName(ministry, item), amount * 12);
  }
  const expenses = estimate ? 12 * estimate.monthly : period.expense;
  const expenseRows = (options?.expenseRows ?? spendingRows)(lines).sort((a, b) => b.amount - a.amount);
  const committed = current ? commitments(state)[ministry] ?? 0 : 0;
  const pending = current ? (state.finance?.pending ?? []).filter(posting => posting.ministry === ministry)
    .reduce((sum, posting) => sum + posting.amount, 0) : 0;
  const showPayments = current && !opening;
  const paid = period.paidLines && total(period.paidLines);
  const details = options?.details?.(period, current);
  const currentPlan = current && !estimate ? plan : undefined;
  const missingBreakdown = (kind: 'income' | 'expense', amount: number) => <Explain title={kind === 'income' ? 'Ingresos atribuidos' : 'Gasto contabilizado'}
    content={<span className="tooltip-copy">{exactUsd(amount)}. {scope.label}. {scope.origin} El libro de Hacienda conserva el total de la cartera para este periodo.</span>}>
    {usd(amount)} · Hacienda conserva el total, sin desglose por partidas.
  </Explain>;

  return <section className="ministry-accounts" aria-labelledby={heading}>
    {header}
    <p className="treasury-quiet">{expenseScope.label}{opening && ' · Primer cierre del ejercicio pendiente'}</p>
    <div className="ministry-account-charts">
      <TreasuryDistribution title={incomeEstimate ? 'Ingresos previstos' : 'Ingresos atribuidos'} rows={incomeRows} total={income}
        kind="income" scope={incomeScope} interactive totalOrigin={incomeEstimate ? 'Suma de los ingresos ordinarios previstos para el ejercicio.' : 'Ingresos que Hacienda atribuye a este ministerio.'}
        empty={income > 0 ? missingBreakdown('income', income) : 'Hacienda no atribuye ingresos propios a esta cartera en el periodo.'} />
      <TreasuryDistribution title={estimate ? 'Dotación ordinaria prevista' : 'Gastos contabilizados'} rows={expenseRows} total={expenses}
        kind="expense" scope={expenseScope} interactive totalOrigin={estimate ? 'Suma de las asignaciones y obligaciones ordinarias.' : 'Gasto de la cartera registrado en el libro de Hacienda.'}
        empty={expenses > 0 ? missingBreakdown('expense', expenses) : estimate ? 'La previsión no incluye gasto ordinario para esta cartera.' : undefined} />
    </div>
    {(currentPlan || showPayments || committed > 0 || pending > 0 || details) && <>
      <h4>Previsiones, compromisos y pagos</h4>
      <dl className="budget-costs">
        {currentPlan && <ConstructionMetric label="Dotación ordinaria prevista" explanation={`${planScope.origin} Los compromisos extraordinarios se consultan por separado.`}>{usd(currentPlan.monthly * 12)} al año</ConstructionMetric>}
        {committed > 0 && <ConstructionMetric label="Compromisos pendientes" explanation="Dinero que queda por desembolsar en las obras y demás actuaciones aprobadas con cargo a la cartera.">{usd(committed)}</ConstructionMetric>}
        {pending > 0 && <ConstructionMetric label="Obligaciones pendientes de pago" explanation="Importe de los gastos de la cartera que ya se han registrado en Hacienda y todavía están pendientes de pago.">{usd(pending)}</ConstructionMetric>}
        {showPayments && <ConstructionMetric label="Abonado al registrar el gasto" explanation={paid === undefined
          ? 'Hacienda conserva el gasto contabilizado, pero falta un desglose completo de los pagos del ejercicio.'
          : `${scope.label}. Recoge los pagos en el momento de contabilizar el gasto. Hacienda registra por separado el abono de atrasos.`}>
          {paid === undefined ? 'Sin desglose' : usd(paid)}
        </ConstructionMetric>}
        {details}
      </dl>
    </>}
    {periods.history.monthly.length > 0 || periods.history.annual.length > 0
      ? <TreasuryTrend history={periods.history} title="Evolución de las cuentas ministeriales" />
      : <p className="treasury-quiet">La evolución de estas cuentas estará disponible después del primer cierre mensual.</p>}
  </section>;
}
