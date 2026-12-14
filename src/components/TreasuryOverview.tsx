import { ArrowDownRight, ArrowRight, ArrowUpRight, Coins, Lightbulb, ReceiptText, Scale, TriangleAlert, Wallet } from 'lucide-react';
import { formatCalendarDateShort, MONTHS_ES } from '../game/calendar';
import type { Request } from '../game/finance/debt';
import type { treasuryOverview } from '../game/finance/treasury';
import type { MinistryId } from '../game/ministries';
import { quantity, usd } from './IndicatorCharts';

type Overview = ReturnType<typeof treasuryOverview>;
const monthName = (date: string) => MONTHS_ES[Number(date.slice(5, 7)) - 1];
const signedPercent = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const fiscalPercent = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });
const colors = ['var(--treasury-chart-gold)', 'var(--treasury-chart-teal)', 'var(--treasury-chart-violet)',
  'var(--treasury-chart-blue)', 'var(--treasury-chart-slate)'];

export function treasuryAssessment(overview: Overview) {
  const { latest, previous, cash, due, notices } = overview;
  if (notices[0]?.kind === 'overdue') return `Hay ${usd(notices[0].arrears + notices[0].overdue)} pendientes de pago. La prioridad es atenderlos con los recursos disponibles.`;
  if (notices[0]?.kind === 'coverage') return `Vencen ${usd(due)} de principal en los próximos tres meses y tenemos ${usd(cash)} en caja. Conviene revisar cómo cubrir la diferencia.`;
  if (!latest) return `Disponemos de ${usd(cash)} en las arcas públicas. El primer cierre nos dará la recaudación efectiva y el saldo del mes.`;
  const result = latest.balance < 0 ? `un déficit de ${usd(-latest.balance)}`
    : latest.balance > 0 ? `un superávit de ${usd(latest.balance)}` : 'ingresos y gastos equilibrados';
  const improved = previous && latest.balance > previous.balance;
  const context = improved ? `El saldo mejoró en ${usd(latest.balance - previous.balance)} frente a ${monthName(previous.date)}.`
    : latest.interest > 0 ? `Los intereses devengados sumaron ${usd(latest.interest)}.` : `Las arcas disponen hoy de ${usd(cash)}.`;
  return `Cerramos ${monthName(latest.date)} con ${result}. ${context}`;
}

export function TreasuryIndicators({ overview, date }: { overview: Overview; date: string }) {
  const { latest, previous, taxChange, recent, balanceRatio, debtRatio } = overview;
  const direction = taxChange === undefined || Math.abs(taxChange) < .05 ? 0 : Math.sign(taxChange);
  const Arrow = direction < 0 ? ArrowDownRight : ArrowUpRight;
  const balance = recent?.balance ?? 0;
  const balanceLabel = balance < 0 ? 'Déficit' : balance > 0 ? 'Superávit' : 'Equilibrio';
  return <ul className="treasury-indicators" aria-label="Situación de las cuentas públicas">
    <li>
      <Wallet size={23} aria-hidden="true" />
      <span>Tesorería disponible</span>
      <strong>{usd(overview.cash)}</strong>
      <small>Saldo al {formatCalendarDateShort(date)}</small>
    </li>
    <li>
      <Coins size={23} aria-hidden="true" />
      <span>Evolución de la recaudación fiscal</span>
      <strong data-tone={direction > 0 ? 'positive' : direction < 0 ? 'negative' : undefined}>
        {direction !== 0 && <Arrow size={18} aria-hidden="true" />}
        {taxChange !== undefined ? `${signedPercent.format(taxChange)} %` : latest ? usd(latest.taxes) : '—'}
      </strong>
      <small>{!latest ? 'Tras el primer cierre' : taxChange !== undefined && previous
        ? `${monthName(latest.date)} frente a ${monthName(previous.date)}` : `${monthName(latest.date)} · Sin base de comparación`}</small>
    </li>
    <li>
      <Scale size={23} aria-hidden="true" />
      <span>Balance fiscal</span>
      <strong title={recent ? usd(balance) : undefined}>{balanceRatio === undefined ? '—' : `${fiscalPercent.format(balanceRatio)} % del PIB`}</strong>
      <small data-tone={recent && balance < 0 ? 'warning' : recent && balance > 0 ? 'positive' : undefined}>
        {recent ? `${balanceLabel} · ${recent.months} ${recent.months === 1 ? 'mes cerrado' : 'meses cerrados'}` : 'Tras el primer cierre'}
      </small>
      {recent && <small>{balance < 0 ? 'El gasto supera a los ingresos.' : balance > 0 ? 'Los ingresos superan al gasto.' : 'Ingresos y gastos coinciden.'}</small>}
    </li>
    <li>
      <ReceiptText size={23} aria-hidden="true" />
      <span>Deuda pública</span>
      <strong>{debtRatio === undefined ? '—' : `${quantity(debtRatio, 2)} % del PIB`}</strong>
      <small>{usd(overview.debt)} de principal pendiente</small>
    </li>
  </ul>;
}

function BudgetChart({ title, period, rows }: { title: string; period: string; rows: Overview['income'] }) {
  const sum = rows.reduce((total, row) => total + row.amount, 0);
  let end = 0;
  const parts = rows.map((row, i) => {
    const share = sum ? row.amount * 100 / sum : 0;
    const start = end;
    end += share;
    return { ...row, share, color: colors[i], stop: `${colors[i]} ${start}% ${end}%` };
  }).filter(part => part.amount > 0);
  return <figure className="treasury-budget-chart">
    <figcaption>
      <span>{title}</span><strong>{usd(sum)}</strong>
      <small>{period}</small>
    </figcaption>
    <div className="treasury-budget-breakdown">
      <div className="treasury-budget-ring" aria-hidden="true" style={sum ? { background: `conic-gradient(${parts.map(part => part.stop).join(',')})` } : undefined} />
      {parts.length > 0 ? <dl>{parts.map(part => <div key={part.name}>
        <dt><i style={{ backgroundColor: part.color }} aria-hidden="true" />{part.name}</dt>
        <dd title={usd(part.amount)}>{quantity(part.share)} %</dd>
      </div>)}</dl> : <p>Sin movimientos registrados.</p>}
    </div>
  </figure>;
}

export function TreasuryBudget({ overview, date }: { overview: Overview; date: string }) {
  const registered = `Registrado en ${overview.year} · hasta el ${formatCalendarDateShort(date)}`;
  return <section className="treasury-budget">
    <h3>Distribución del presupuesto</h3>
    <div className="treasury-budget-charts">
      <BudgetChart title="Ingresos" period={registered} rows={overview.income} />
      <BudgetChart title="Gastos" period={overview.planned ? 'Estimación mensual del gasto ordinario' : registered} rows={overview.expenses} />
    </div>
    <p>Los intereses forman parte del gasto. La emisión y devolución de principal se consultan en Financiación.</p>
  </section>;
}

export function TreasuryAttention({ overview, onDebt, onSpending }: {
  overview: Overview; onDebt: (request?: Request) => void; onSpending: (ministry?: MinistryId) => void;
}) {
  return <>
    {!overview.notices.length && <p className="treasury-quiet">Las cuentas actuales no señalan asuntos que requieran una decisión.</p>}
    <ul className="treasury-notices">
      {overview.notices.map(notice => {
        if (notice.kind === 'deficit') return <li key={notice.kind} data-tone="warning">
          <TriangleAlert size={20} aria-hidden="true" />
          <div>
            <h4>Déficit continuado</h4>
            <p>Los últimos tres cierres acumulan un déficit de {usd(-notice.balance)}.
              {notice.spendingRise && ` ${notice.spendingRise.name} registra el mayor aumento de gasto del último mes (${usd(notice.spendingRise.increase)}).`}</p>
            <button type="button" className="treasury-link" onClick={() => onSpending(notice.spendingRise?.id)}>Revisar el gasto <ArrowRight size={14} aria-hidden="true" /></button>
          </div>
        </li>;
        if (notice.kind === 'repayment') return <li key={notice.kind} data-tone="positive">
          <Lightbulb size={20} aria-hidden="true" />
          <div>
            <h4>Margen para amortizar deuda</h4>
            <p>La caja cubre el principal próximo y deja margen respecto al gasto reciente. Se puede valorar amortizar {usd(notice.review.request.amount)} de deuda al {quantity(notice.debtRate, 2)} % anual.</p>
            <button type="button" className="treasury-link" onClick={() => onDebt(notice.review.request)}>Consultar amortización <ArrowRight size={14} aria-hidden="true" /></button>
          </div>
        </li>;
        const { financing } = notice;
        return <li key={notice.kind} data-tone={notice.kind === 'overdue' ? 'negative' : 'warning'}>
          <TriangleAlert size={20} aria-hidden="true" />
          <div>
            <h4>{notice.kind === 'overdue' ? 'Pagos pendientes' : 'Vencimientos por cubrir'}</h4>
            <p>{notice.kind === 'overdue'
              ? `Quedan ${usd(notice.arrears)} en gastos e intereses atrasados y ${usd(notice.overdue)} en principal vencido.`
              : `Los pagos de principal previstos para los próximos tres meses superan en ${usd(notice.gap)} la caja de hoy. Los próximos cobros pueden reducir la diferencia.`}
              {financing && ` La oferta actual permite estudiar una emisión de ${usd(financing.request.amount)} al ${quantity(financing.rate, 2)} % anual.`}</p>
            <button type="button" className="treasury-link" onClick={() => onDebt(financing?.request)}>
              {financing ? 'Revisar oferta del Tesoro' : 'Consultar vencimientos'} <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </li>;
      })}
    </ul>
  </>;
}
