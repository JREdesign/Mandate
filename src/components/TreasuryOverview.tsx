import { useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Coins, ReceiptText, Scale, Wallet } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { fiscalMonthLabel, isInheritedFinance } from '../game/finance/history';
import type { treasuryOverview } from '../game/finance/treasury';
import { quantity, usd } from './IndicatorCharts';
import { AdviceIcon, adviceLabel } from './MinisterAdviceWindow';

type Overview = ReturnType<typeof treasuryOverview>;
const signedPercent = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const colors = ['var(--treasury-chart-gold)', 'var(--treasury-chart-blue)', 'var(--treasury-chart-green)',
  'var(--treasury-chart-clay)', 'var(--treasury-chart-slate)'];

export function TreasuryIndicators({ overview, date }: { overview: Overview; date: string }) {
  const { taxPeriod, comparison, taxChange, fiscalBalance, debtRatio } = overview;
  const direction = taxChange === undefined || Math.abs(taxChange) < .005 ? 0 : Math.sign(taxChange);
  const Arrow = direction < 0 ? ArrowDownRight : ArrowUpRight;
  const balance = fiscalBalance?.balance ?? 0;
  const balanceLabel = balance < 0 ? 'Déficit sobre el PIB' : balance > 0 ? 'Superávit sobre el PIB' : 'Saldo equilibrado';
  const taxDates = comparison && (comparison.cadence === 'year'
    ? comparison.current.date.slice(0, 4) + ' frente a ' + comparison.previous.date.slice(0, 4)
    : `${fiscalMonthLabel(comparison.current.date)} frente a ${fiscalMonthLabel(comparison.previous.date)}`);
  const taxReference = comparison && (isInheritedFinance(comparison.current) || isInheritedFinance(comparison.previous));
  return <ul className="treasury-indicators" aria-label="Situación de las cuentas públicas">
    <li>
      <Wallet size={23} aria-hidden="true" />
      <span>Tesorería</span>
      <strong title={`Disponible al ${formatCalendarDateShort(date)}`}>{quantity(overview.cash * 1000, 0)} M</strong>
      <small>USD disponibles</small>
    </li>
    <li>
      <Coins size={23} aria-hidden="true" />
      <span>Recaudación</span>
      <strong data-tone={direction > 0 ? 'opportunity' : direction < 0 ? 'problem' : undefined}>
        {direction !== 0 && <Arrow size={18} aria-hidden="true" />}
        {taxChange !== undefined ? `${signedPercent.format(taxChange)} %` : taxPeriod ? usd(taxPeriod.taxes) : '—'}
      </strong>
      <small>{taxChange !== undefined ? taxDates : taxPeriod ? `${fiscalMonthLabel(taxPeriod.date)} · Sin comparación interanual` : 'Sin cierres disponibles'}</small>
      {taxReference && <small>Referencia heredada</small>}
    </li>
    <li>
      <Scale size={23} aria-hidden="true" />
      <span>Balance fiscal</span>
      <strong title={fiscalBalance && usd(balance)} data-tone={balance < 0 ? 'problem' : balance > 0 ? 'opportunity' : undefined}>
        {fiscalBalance ? `${signedPercent.format(fiscalBalance.ratio)} %` : '—'}
      </strong>
      <small>{fiscalBalance ? balanceLabel : 'Sin cierres disponibles'}</small>
      {fiscalBalance && <small>{fiscalBalance.inherited ? `${fiscalBalance.date.slice(0, 4)} · Ejercicio heredado`
        : `${fiscalBalance.months} ${fiscalBalance.months === 1 ? 'mes cerrado' : 'meses cerrados'}`}</small>}
    </li>
    <li>
      <ReceiptText size={23} aria-hidden="true" />
      <span>Deuda pública</span>
      <strong title={`${usd(overview.debt)} de deuda pendiente`}>{debtRatio === undefined ? '—' : `${quantity(debtRatio, 2)} %`}</strong>
      <small>Deuda pendiente sobre el PIB</small>
    </li>
  </ul>;
}

function BudgetChart({ title, rows }: { title: string; rows: Overview['income'] }) {
  const sum = rows.reduce((total, row) => total + row.amount, 0);
  let end = 0;
  const parts = rows.map((row, i) => {
    const share = sum ? row.amount * 100 / sum : 0;
    const start = end;
    end += share;
    return { ...row, share, color: colors[i], stop: `${colors[i]} ${start}% ${end}%` };
  }).filter(part => part.amount > 0);
  return <figure className="treasury-budget-chart">
    <figcaption>{title}</figcaption>
    <div className="treasury-budget-ring" style={sum ? { background: `conic-gradient(${parts.map(part => part.stop).join(',')})` } : undefined}>
      <div><strong>{quantity(sum * 1000, 0)}</strong><small>M USD</small></div>
    </div>
    {parts.length > 0 ? <dl>{parts.map(part => <div key={part.name}>
      <dt><i style={{ backgroundColor: part.color }} aria-hidden="true" />{part.name}</dt>
      <dd><span>{usd(part.amount)}</span><b>{quantity(part.share)} %</b></dd>
    </div>)}</dl> : <p>Sin movimientos en el periodo.</p>}
  </figure>;
}

export function TreasuryBudget({ overview, date }: { overview: Overview; date: string }) {
  const [expanded, setExpanded] = useState(true);
  const { budget } = overview;
  const period = budget && (budget.date.startsWith(date.slice(0, 4))
    ? `Ejercicio en curso · hasta ${fiscalMonthLabel(budget.date).toLowerCase()} · ${budget.months} ${budget.months === 1 ? 'cierre' : 'cierres'}`
    : `Último año cerrado · ${budget.date.slice(0, 4)}${isInheritedFinance(budget) ? ' · Referencia heredada' : ''}`);
  return <details className="treasury-budget treasury-disclosure" open={expanded} onToggle={event => setExpanded(event.currentTarget.open)}>
    <summary>Distribución del presupuesto</summary>
    {budget ? <>
      <div className="treasury-budget-charts">
        <BudgetChart title="Ingresos" rows={overview.income} />
        <BudgetChart title="Gastos" rows={overview.expenses} />
      </div>
      <p className="treasury-caption">{period}</p>
    </> : <p className="treasury-quiet">Todavía no hay cierres con los que desglosar ingresos y gastos.</p>}
  </details>;
}

export function TreasuryAttention({ overview, onAdvice, advisorLabel }: {
  overview: Overview; onAdvice: () => void; advisorLabel: string;
}) {
  return <section className="treasury-attention">
    <h3>Asuntos que requieren tu atención</h3>
    {overview.advice.length ? <ul className="treasury-notices">
      {overview.advice.map(item => <li key={item.id} data-tone={item.tone}>
        <AdviceIcon item={item} />
        <div>
          <h4>{item.title}<span>{adviceLabel[item.tone]}</span></h4>
          <p>{item.finding}</p>
        </div>
      </li>)}
    </ul> : <p className="treasury-quiet">Las cuentas actuales no señalan asuntos que requieran una decisión.</p>}
    {overview.advice.length > 0 && <button className="treasury-link" type="button" aria-haspopup="dialog" onClick={onAdvice}>
      {advisorLabel} <ArrowRight size={14} aria-hidden="true" />
    </button>}
  </section>;
}
