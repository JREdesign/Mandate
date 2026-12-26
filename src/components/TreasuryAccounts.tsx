import { ArrowDownToLine, ArrowUpFromLine, Scale } from 'lucide-react';
import type { ReactNode } from 'react';
import { isInheritedFinance } from '../game/finance/history';
import { total } from '../game/finance/ledger';
import type { reports } from '../game/finance/reports';
import type { FinanceReportPeriod } from '../game/finance/types';
import { Explain } from './Explain';
import { usd } from './IndicatorCharts';
import { exactUsd, fiscalScope, type FiscalScope } from './treasuryFigures';

type Forecast = ReturnType<typeof reports>['forecast'];

export function TreasuryForecast({ forecast }: { forecast: Forecast }) {
  const { year, income, expense, balance, remainingMonths, incomeSampleMonths } = forecast;
  const ceiling = Math.max(income.total ?? 0, income.recorded, expense.total);
  const width = (value: number) => ceiling > 0 ? `${value * 100 / ceiling}%` : '0%';
  const result = balance === undefined ? 'Resultado pendiente' : balance < 0 ? 'Déficit previsto' : balance > 0 ? 'Superávit previsto' : 'Equilibrio previsto';
  const reason = balance === undefined ? 'El primer cierre permitirá estimar los ingresos.'
    : balance < 0 ? 'El gasto podría superar los ingresos al cerrar el año.'
      : balance > 0 ? 'Los ingresos podrían cubrir el gasto y dejar un excedente.' : 'Con los datos actuales, ingresos y gastos se igualarían.';

  return <section className="treasury-forecast" aria-label={`Previsión de cierre de ${year}`}>
    <h4>Previsión de cierre de {year}</h4>
    <div className="treasury-forecast-layout">
      <div className="treasury-forecast-flows">
        {([{ id: 'income', label: 'Ingresos previstos', values: income, Icon: ArrowDownToLine },
          { id: 'expense', label: 'Gastos previstos', values: expense, Icon: ArrowUpFromLine }] as const).map(({ id, label, values, Icon }) => <div key={id}
          className="treasury-forecast-item" data-series={id}>
          <Explain title={`${label} · ${year}`} content={<>
            <span className="treasury-tooltip-row">Registrado hasta hoy <b>{exactUsd(values.recorded)}</b></span>
            {values.estimated === undefined ? <span className="tooltip-copy">Falta el primer cierre de campaña para estimar la recaudación. Las referencias heredadas quedan fuera de la previsión.</span> : <>
              <span className="treasury-tooltip-row">+ Estimado · {remainingMonths} {remainingMonths === 1 ? 'mes sin cierre' : 'meses sin cierre'} <b>{exactUsd(values.estimated)}</b></span>
              <span className="treasury-tooltip-row">Total previsto <b>{exactUsd(values.total!)}</b></span>
              <span className="tooltip-copy">{id === 'income'
                ? `La media de ${incomeSampleMonths} ${incomeSampleMonths === 1 ? 'cierre reciente' : 'cierres recientes'} aporta ${exactUsd(values.monthly!)} por mes sin cierre.`
                : `El plan vigente y los refuerzos territoriales adicionales estiman ${exactUsd(values.monthly!)} de media por mes sin cierre. Incluye los intereses al ritmo actual y hasta ${exactUsd(expense.territorialExtra)} de refuerzos según vigencia y capacidad actual, sujetos a caja. Los demás gastos extraordinarios se incorporan al registrarse.`}</span>
              <span className="tooltip-copy">El mes abierto cuenta entre los meses pendientes. Lo que ya se ha registrado en él forma parte del primer importe.</span>
            </>}
          </>}>
            <span className="treasury-forecast-magnitude">
              <span><Icon size={16} aria-hidden="true" />{label}</span>
              <b>{values.total === undefined ? '—' : usd(values.total)}</b>
            </span>
            <span className="treasury-forecast-track" aria-hidden="true">
              <i style={{ width: width(values.recorded) }} />
              {values.estimated !== undefined && <i className="treasury-forecast-estimated" style={{ width: width(values.estimated) }} />}
            </span>
          </Explain>
        </div>)}
        <div className="treasury-forecast-key"><span><i />Registrado</span><span><i />Estimado</span></div>
      </div>
      <div className="treasury-forecast-result" data-tone={balance === undefined || balance === 0 ? undefined : balance < 0 ? 'problem' : 'opportunity'}>
        <Explain title={`${result} · ${year}`} content={<>
          <span className="tooltip-copy">El resultado previsto es la diferencia entre los ingresos y los gastos de todo el ejercicio.</span>
          {balance !== undefined && <>
            <span className="treasury-tooltip-row">Ingresos previstos <b>{exactUsd(income.total!)}</b></span>
            <span className="treasury-tooltip-row">− Gastos previstos <b>{exactUsd(expense.total)}</b></span>
            <span className="treasury-tooltip-row">Saldo previsto <b>{exactUsd(balance)}</b></span>
          </>}
          <span className="tooltip-copy">{balance === undefined ? reason : 'La previsión cambiará con los nuevos cierres y las decisiones del Gobierno.'}</span>
        </>}>
          <span className="treasury-forecast-result-figure"><Scale size={23} aria-hidden="true" />
            <span>{result}</span><b>{balance === undefined ? '—' : usd(Math.abs(balance))}</b>
          </span>
        </Explain>
        <p>{reason}</p>
      </div>
    </div>
  </section>;
}

export function TreasuryAccountDetails({ period, scope, today, control }: {
  period?: FinanceReportPeriod; scope: FiscalScope; today: string; control: ReactNode;
}) {
  const cut = period && fiscalScope(period, scope, today);
  const recorded = period && !isInheritedFinance(period) ? period : undefined;
  const items = [
    ['Ingresos registrados', period?.income, 'Ingresos reconocidos en el periodo. La deuda emitida se registra como financiación.'],
    ['Gastos registrados', period?.expense, 'Gasto reconocido, incluidos los intereses devengados. La devolución de principal se registra aparte.'],
    ['Saldo presupuestario', period?.balance, 'Ingresos menos gastos del mismo periodo. Un déficit puede coexistir con dinero disponible en caja.'],
    ...(recorded ? [
      ['Compromisos pendientes', total(recorded.commitments), 'Coste pendiente de obras públicas y programas de intervención vigentes en este corte.'],
      ['Gastos e intereses atrasados', recorded.arrears, 'Gastos e intereses reconocidos que quedan por pagar al final del periodo.'],
      ['Principal vencido', recorded.overdue, 'Parte de la deuda que ya debió devolverse y sigue pendiente.'],
      ['Financiación recibida', recorded.issued, 'Principal de la nueva deuda emitida en el periodo. Aumenta la caja y la deuda pendiente.'],
      ['Principal devuelto', recorded.repaid, 'Pagos que redujeron la deuda pendiente durante el periodo.'],
      ['Intereses pagados', recorded.interestPaid, 'Intereses abonados con cargo a la caja durante el periodo.'],
    ] as const : []),
    ['Intereses generados', period?.interest, 'Intereses reconocidos como gasto durante el periodo.'],
    ...(period && scope !== 'current' ? [
      ['Tesorería al cierre', period.cash, 'Caja que quedó disponible al final del periodo.'],
      ['Deuda al cierre', period.debt, 'Principal pendiente del Tesoro al final del periodo.'],
    ] as const : []),
  ] as const;
  return <section className="treasury-account-details">
    <div className="treasury-section-head"><h4>Resultado, obligaciones y pagos</h4>{control}</div>
    {period && cut ? <dl>{items.map(([label, amount, description]) => <div key={label}>
      <dt>{label}</dt>
      <dd><Explain title={label} content={<>
        <span className="tooltip-copy">{amount === undefined ? 'No se conserva esta cifra.' : exactUsd(amount)} · {cut.label}.</span>
        <span className="tooltip-copy">{description} {cut.origin}</span>
      </>}>{amount === undefined ? '—' : usd(amount)}</Explain></dd>
    </div>)}</dl> : <p className="treasury-quiet">Todavía no hay cierres en este periodo.</p>}
  </section>;
}
