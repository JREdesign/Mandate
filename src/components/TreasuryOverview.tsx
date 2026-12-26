import { ArrowDownRight, ArrowRight, ArrowUpRight, CalendarDays, Coins, ReceiptText, Scale, Wallet } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { fiscalMonthLabel, isInheritedFinance } from '../game/finance/history';
import type { treasuryOverview } from '../game/finance/treasury';
import type { TreasuryAdviceTarget } from '../game/finance/treasuryAdvice';
import type { Period } from '../game/finance/types';
import { Explain } from './Explain';
import { quantity, usd } from './IndicatorCharts';
import { AdviceIcon, adviceLabel } from './MinisterAdviceWindow';
import { TreasuryDistribution } from './TreasuryDistribution';
import { exactUsd, fiscalScope } from './treasuryFigures';

type Overview = ReturnType<typeof treasuryOverview>;
const signedPercent = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });

export function TreasuryIndicators({ overview, date }: { overview: Overview; date: string }) {
  const { current, report, taxPeriod, comparison, taxChange, fiscalBalance, debtRatio } = overview;
  const direction = taxChange === undefined || Math.abs(taxChange) < .005 ? 0 : Math.sign(taxChange);
  const Arrow = direction < 0 ? ArrowDownRight : ArrowUpRight;
  const balance = fiscalBalance?.balance ?? 0;
  const balanceLabel = balance < 0 ? 'Déficit sobre el PIB' : balance > 0 ? 'Superávit sobre el PIB' : 'Saldo equilibrado';
  const balancePeriod = fiscalBalance?.inherited ? overview.history.annual.find(period => period.date === fiscalBalance.date) : report.recent;
  const balanceNominal = fiscalBalance?.inherited ? balancePeriod?.nominal : current.nominal;
  const taxDates = comparison && (comparison.cadence === 'year'
    ? comparison.current.date.slice(0, 4) + ' frente a ' + comparison.previous.date.slice(0, 4)
    : `${fiscalMonthLabel(comparison.current.date)} frente a ${fiscalMonthLabel(comparison.previous.date)}`);
  const taxReference = comparison && (isInheritedFinance(comparison.current) || isInheritedFinance(comparison.previous));
  const taxScope = taxPeriod && fiscalScope(taxPeriod, report.latest ? 'month' : 'year');
  return <ul className="treasury-indicators" aria-label="Situación de las cuentas públicas">
    <li>
      <Wallet size={23} aria-hidden="true" />
      <span>Tesorería</span>
      <Explain title="Tesorería" content={<>
        <span className="tooltip-copy">{exactUsd(overview.cash)} disponibles al {formatCalendarDateShort(date)}.</span>
        <span className="treasury-tooltip-row">Caja al empezar el mes <b>{exactUsd(current.opening)}</b></span>
        <span className="treasury-tooltip-row">+ Cobros <b>{exactUsd(current.receipts)}</b></span>
        <span className="treasury-tooltip-row">− Pagos <b>{exactUsd(current.payments)}</b></span>
        <span className="tooltip-copy">Los cobros incluyen el dinero recibido mediante préstamos. Los pagos incluyen las devoluciones del importe prestado.</span>
      </>}><strong className="treasury-indicator-value">{quantity(overview.cash * 1000, 0)} M</strong></Explain>
      <small>USD disponibles</small>
    </li>
    <li>
      <Coins size={23} aria-hidden="true" />
      <span>Recaudación</span>
      <Explain title="Recaudación" content={taxChange !== undefined && comparison ? <>
        <span className="tooltip-copy">Cuánto han subido o bajado los ingresos por impuestos y cotizaciones respecto al periodo anterior comparable.</span>
        <span className="treasury-tooltip-row">{comparison.cadence === 'year' ? comparison.current.date.slice(0, 4) : fiscalMonthLabel(comparison.current.date)} <b>{exactUsd(comparison.current.taxes)}</b></span>
        <span className="treasury-tooltip-row">{comparison.cadence === 'year' ? comparison.previous.date.slice(0, 4) : fiscalMonthLabel(comparison.previous.date)} <b>{exactUsd(comparison.previous.taxes)}</b></span>
        {taxReference && <span className="tooltip-copy">La comparación incluye estimaciones de las cuentas anteriores al inicio de la campaña.</span>}
      </> : taxPeriod && taxScope ? <>
        <span className="tooltip-copy">{exactUsd(taxPeriod.taxes)} en tributos y cotizaciones. {taxScope.label}. {taxScope.origin}</span>
        <span className="tooltip-copy">{comparison ? 'En el periodo anterior no se recaudó nada, por lo que no se puede calcular una variación porcentual.' : 'Todavía no hay cifras de un periodo anterior con el que comparar.'}</span>
      </> : <span className="tooltip-copy">Todavía no se ha contabilizado la recaudación de un mes completo.</span>}>
      <strong className="treasury-indicator-value">
        {direction !== 0 && <Arrow size={18} aria-hidden="true" />}
        {taxChange !== undefined ? `${signedPercent.format(taxChange)} %` : taxPeriod ? usd(taxPeriod.taxes) : '—'}
      </strong></Explain>
      <small>{taxChange !== undefined ? taxDates : taxScope?.label ?? 'Sin cierres disponibles'}</small>
      {(taxReference || taxScope?.inherited) && <small>Referencia heredada</small>}
    </li>
    <li>
      <Scale size={23} aria-hidden="true" />
      <span>Balance fiscal</span>
      <Explain title="Balance fiscal" content={fiscalBalance && balancePeriod && balanceNominal !== undefined ? <>
        <span className="tooltip-copy">{fiscalBalance.inherited ? 'Diferencia entre los ingresos y los gastos de aquel año, expresada como porcentaje del PIB nominal de entonces.'
          : `Diferencia entre ingresos y gastos de ${fiscalBalance.months} ${fiscalBalance.months === 1 ? 'mes contabilizado' : 'meses contabilizados'} hasta ${fiscalMonthLabel(fiscalBalance.date).toLowerCase()}, como porcentaje del PIB nominal anual estimado actualmente.`}</span>
        <span className="treasury-tooltip-row">Ingresos <b>{exactUsd(balancePeriod.income)}</b></span>
        <span className="treasury-tooltip-row">− Gastos <b>{exactUsd(balancePeriod.expense)}</b></span>
        <span className="treasury-tooltip-row">Saldo <b>{exactUsd(balance)}</b></span>
        <span className="treasury-tooltip-row">PIB nominal <b>{exactUsd(balanceNominal)}</b></span>
      </> : <span className="tooltip-copy">El saldo compara ingresos y gastos. Aún no hay un cierre con el que calcularlo.</span>}>
      <strong className="treasury-indicator-value" data-tone={balance < 0 ? 'problem' : balance > 0 ? 'opportunity' : undefined}>
        {fiscalBalance ? `${signedPercent.format(fiscalBalance.ratio)} %` : '—'}
      </strong></Explain>
      <small>{fiscalBalance ? balanceLabel : 'Sin cierres disponibles'}</small>
      {fiscalBalance && <small>{fiscalBalance.inherited ? `${fiscalBalance.date.slice(0, 4)} · Ejercicio heredado`
        : `${fiscalBalance.months} ${fiscalBalance.months === 1 ? 'mes cerrado' : 'meses cerrados'}`}</small>}
    </li>
    <li>
      <ReceiptText size={23} aria-hidden="true" />
      <span>Deuda pública</span>
      <Explain title="Deuda pública" content={<>
        <span className="tooltip-copy">Dinero que el Tesoro aún debe devolver, sin contar intereses, al {formatCalendarDateShort(date)}. Se expresa como porcentaje del PIB nominal anual estimado actualmente.</span>
        <span className="treasury-tooltip-row">Principal pendiente <b>{exactUsd(overview.debt)}</b></span>
        {debtRatio !== undefined && <span className="treasury-tooltip-row">PIB nominal <b>{exactUsd(current.nominal)}</b></span>}
      </>}><strong className="treasury-indicator-value">{debtRatio === undefined ? '—' : `${quantity(debtRatio, 2)} %`}</strong></Explain>
      <small>Deuda pendiente sobre el PIB</small>
    </li>
  </ul>;
}

export function TreasuryBudget({ overview, date }: { overview: Overview; date: string }) {
  const { budget } = overview;
  const scope = budget && fiscalScope(budget, budget.date.startsWith(date.slice(0, 4)) ? 'closed' : 'year');
  return <section className="treasury-budget" aria-label="Distribución de ingresos y gastos">
    <div className="treasury-section-head">
      <h3>Distribución de ingresos y gastos</h3>
      {scope && <p className="treasury-caption">{scope.label}{scope.inherited && ' · Referencia heredada'}</p>}
    </div>
    {budget && scope ? <>
      <div className="treasury-budget-charts">
        <TreasuryDistribution title="Ingresos" rows={overview.income.map(row => ({ ...row, id: row.name, label: row.name }))}
          total={budget.income} kind="income" scope={scope} />
        <TreasuryDistribution title="Gastos" rows={overview.expenses.map(row => ({ ...row, id: row.name, label: row.name }))}
          total={budget.expense} kind="expense" scope={scope} />
      </div>
    </> : <p className="treasury-quiet">Todavía no se ha contabilizado un mes completo que permita desglosar los ingresos y gastos.</p>}
  </section>;
}

export function TreasuryAttention({ overview, onAdvice, advisorLabel, onAction }: {
  overview: Overview; onAdvice: () => void; advisorLabel: string; onAction: (target: TreasuryAdviceTarget) => void;
}) {
  return <section className="treasury-attention">
    <h3>Asuntos que requieren tu atención</h3>
    {overview.advice.length ? <ul className="treasury-notices">
      {overview.advice.map(item => <li key={item.id} data-tone={item.tone}>
        <AdviceIcon item={item} />
        <div>
          <h4>{item.title}<span>{adviceLabel[item.tone]}</span></h4>
          <p>{item.finding}</p>
          <button type="button" className="treasury-link" onClick={() => onAction(item.action.target)}>
            {item.action.label} <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
      </li>)}
    </ul> : <p className="treasury-quiet">Por ahora, las cuentas del Estado no muestran ningún asunto que requiera una decisión.</p>}
    {overview.advice.length > 0 && <button className="treasury-link" type="button" aria-haspopup="dialog" onClick={onAdvice}>
      {advisorLabel} <ArrowRight size={14} aria-hidden="true" />
    </button>}
  </section>;
}

export function TreasuryCash({ current, today, onAccounts, onPayments }: {
  current: Period; today: string; onAccounts: () => void; onPayments: () => void;
}) {
  const rows = [
    { key: 'opening', label: 'Al empezar el mes', value: current.opening, detail: 'Dinero disponible tras el cierre anterior o al abrir la campaña.' },
    { key: 'receipts', label: 'Cobros', value: current.receipts, detail: `Todo lo que ha entrado en caja este mes. Las emisiones de deuda aportaron ${exactUsd(current.issued)}.` },
    { key: 'payments', label: 'Pagos', value: current.payments, detail: `Todo lo abonado este mes. Se han devuelto ${exactUsd(current.repaid)} de principal y se han pagado ${exactUsd(current.interestPaid)} de intereses.` },
    { key: 'cash', label: 'Disponible hoy', value: current.cash, detail: 'Saldo inicial más los cobros, menos los pagos registrados hasta hoy.' },
  ];
  return <section className="treasury-cash" aria-label="Movimientos de caja del mes">
    <header className="treasury-section-head">
      <h3><Wallet size={19} aria-hidden="true" /> Movimientos de caja</h3>
      <p className="treasury-caption">Del {formatCalendarDateShort(current.date)} al {formatCalendarDateShort(today)}</p>
    </header>
    <dl>{rows.map(row => <div key={row.key} data-cash={row.key}>
      <dt>{row.label}</dt>
      <dd><Explain title={row.label} content={<span className="tooltip-copy">{exactUsd(row.value)}. {row.detail}</span>}>{usd(row.value)}</Explain></dd>
    </div>)}</dl>
    <footer>
      <button type="button" className="treasury-link" onClick={onAccounts}>Cuentas y previsión <ArrowRight size={15} aria-hidden="true" /></button>
      <button type="button" className="treasury-link" onClick={onPayments}>Calendario de pagos <CalendarDays size={15} aria-hidden="true" /></button>
    </footer>
  </section>;
}
