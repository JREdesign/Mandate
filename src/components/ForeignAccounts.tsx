import { useMemo } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { foreignAccounts } from '../game/finance/foreignAccounts';
import type { GameState } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { ReadingRows } from './EconomyReadings';
import { money } from './ConstructionEstimate';
import { TreasuryDistribution } from './TreasuryDistribution';
import { TreasuryTrend } from './TreasuryTrend';
import { exactUsd, fiscalScope } from './treasuryFigures';

export function ForeignAccounts({ state, openTreasury }: { state: GameState; openTreasury?: () => void }) {
  const accounts = useMemo(() => foreignAccounts(state), [state]);
  if (!accounts) return null;
  const { current, hasAccounts, committed, pending, paid, works, annualOrdinary, annualAllocations, history } = accounts;
  const scope = fiscalScope(current, 'current', state.currentDate);
  const recorded = `${scope.label}. ${scope.origin}`;
  const opening = { label: 'Estimación anual de apertura', origin: 'Aplica durante doce meses las asignaciones, la nómina y los precios vigentes.', inherited: false };
  const forecast = 'Proyecta durante doce meses la nómina y las asignaciones ordinarias vigentes con los precios actuales. Las obras y los gastos extraordinarios se consultan aparte.';
  const currency = (amount: number | undefined) => amount === undefined ? '—' : money(amount);
  const source = hasAccounts ? current.lines : annualAllocations;
  const rows = Object.entries(source).map(([label, amount]) => ({ id: label, label, amount })).sort((a, b) => b.amount - a.amount);
  const hasHistoricIncome = [...history.monthly, ...history.annual].some(period => period.income > 0);

  return <section className="transport-section foreign-section foreign-accounts">
    <div className="treasury-section-head"><h3>Cuentas de Asuntos Exteriores</h3>
      {openTreasury && <button type="button" className="treasury-link" onClick={openTreasury}>Consultar en Hacienda <ArrowUpRight size={14} aria-hidden="true" /></button>}
    </div>
    <p className="transport-caption">{hasAccounts ? scope.label : 'Estimación anual de apertura · Primer cierre del ejercicio pendiente'}</p>
    <dl className="budget-costs">
      {hasAccounts
        ? <ConstructionMetric label="Gasto registrado" explanation={`${recorded} Hacienda ha contabilizado ${exactUsd(current.expense)} en las partidas de Exteriores, incluidas las obras en el extranjero.`}>{money(current.expense)}</ConstructionMetric>
        : <ConstructionMetric label="Asignación ordinaria prevista" explanation={forecast}>{money(annualOrdinary)}</ConstructionMetric>}
      <ConstructionMetric label="Ingresos públicos atribuidos" explanation={`${recorded} Son únicamente los ingresos imputados a Exteriores por Hacienda. Los aranceles forman parte de la recaudación de Hacienda.`}>{money(current.income)}</ConstructionMetric>
      <ConstructionMetric label="Gasto pagado al registrarse" explanation={paid === undefined ? 'Los balances disponibles carecen de un desglose completo de los pagos de Exteriores.'
        : `${recorded} Se abonaron ${exactUsd(paid)} al registrar los gastos de Exteriores. Hacienda contabiliza por separado los pagos de atrasos.`}>{currency(paid)}</ConstructionMetric>
      <ConstructionMetric label="Obras pagadas" explanation={works === undefined ? 'Los balances disponibles carecen de un desglose completo de los pagos de obras.'
        : `${recorded} Pagos de obras diplomáticas imputados a «Obras en el extranjero». Forman parte del gasto registrado y del importe pagado al registrarlo.`}>{currency(works)}</ConstructionMetric>
    </dl>
    <details className="treasury-detail foreign-finance-detail">
      <summary>Distribución, compromisos y evolución</summary>
      <TreasuryDistribution title={hasAccounts ? 'Gasto por partidas' : 'Asignación por partidas'} rows={rows}
        total={hasAccounts ? current.expense : annualOrdinary} kind="expense" scope={hasAccounts ? scope : opening}
        interactive totalOrigin={hasAccounts ? 'Suma del gasto de Exteriores contabilizado en Hacienda.' : 'Incluye la nómina y las asignaciones ordinarias del servicio exterior.'} />
      <ReadingRows values={[
        { label: 'Pagos pendientes', value: money(pending), help: 'Importe de las obligaciones de Exteriores que aún figuran por pagar en Hacienda.' },
        { label: 'Compromisos pendientes', value: money(committed), help: 'Importes comprometidos por el Estado que aún quedan por desembolsar en las actuaciones ya aprobadas de esta cartera.' },
        ...(hasAccounts ? [{ label: 'Asignación ordinaria a ritmo anual', value: money(annualOrdinary), help: forecast }] : []),
      ]} />
      <TreasuryTrend history={history} title="Evolución de las cuentas de Exteriores" series={hasHistoricIncome ? undefined : ['expense']} />
    </details>
  </section>;
}
