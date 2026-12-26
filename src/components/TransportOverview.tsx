import { useState } from 'react';
import { ArrowRight, Coins, Gauge, HardHat, Wallet } from 'lucide-react';
import { TAX_BASES } from '../game/finance/catalog';
import { sum } from '../game/policies';
import { transportMoney, type transportOverview, type TransportAdviceTarget } from '../game/transport/portfolio';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { AdviceIcon } from './MinisterAdviceWindow';
import { TreasuryDistribution } from './TreasuryDistribution';
import { TreasuryTrend } from './TreasuryTrend';
import { fiscalScope, incomeName } from './treasuryFigures';

type Overview = ReturnType<typeof transportOverview>;

export function TransportIndicators({ overview }: { overview: Overview }) {
  const { current, plan, plannedRows, currentReceipts, services } = overview;
  const hasExpenses = current.months > 0 || current.expense > 0;
  const fixed = sum(Object.values(plan.fixed));
  const metrics = [
    { Icon: Wallet, label: 'Gasto propio', value: transportMoney(hasExpenses ? current.expense : sum(Object.values(plannedRows)) * 12),
      scope: hasExpenses ? 'Ejercicio en curso' : 'Previsión anual inicial', origin: hasExpenses
        ? 'Gasto de Transporte registrado en las cuentas de Hacienda, incluidas las obras públicas.'
        : `Estimación con la actividad actual. Incluye ${transportMoney(fixed * 12)} al año de gastos fijos y protegidos por ley.` },
    { Icon: Coins, label: 'Ingresos públicos', value: transportMoney(current.months > 0 ? current.income : sum(Object.values(currentReceipts)) * 12),
      scope: current.months > 0 ? 'Ejercicio en curso' : 'Estimación anual de apertura', origin: 'Ingresos que se atribuyen a Transporte por los peajes públicos y los impuestos de matriculación y circulación.' },
    { Icon: HardHat, label: 'Obras públicas', value: transportMoney(current.lines.Obras ?? 0), scope: 'Inversión ejecutada en el ejercicio',
      origin: `Pagos realizados en las obras de Transporte y registrados en Hacienda. Quedan compromisos pendientes por ${transportMoney(overview.committed)}.` },
    { Icon: Gauge, label: 'Calidad del servicio', value: quantity(services.quality * 100, 1) + ' %', scope: 'Respecto al inicio de la campaña',
      origin: `Resume la capacidad de las distintas áreas del transporte. La seguridad vial está al ${quantity(services.safety * 100, 1)} % y la cobertura al ${quantity(services.access * 100, 1)} % de sus valores iniciales. Se actualiza cada mes, una vez que se pagan y prestan los servicios.` },
  ];
  return <ul className="treasury-indicators" aria-label="Situación de Transporte">
    {metrics.map(({ label, Icon, value, scope, origin }) => <li key={label}>
      <Icon size={22} aria-hidden="true" /><span>{label}</span>
      <Explain title={label} content={<span className="tooltip-copy">{scope}. {origin}</span>}><strong className="treasury-indicator-value">{value}</strong></Explain>
      <small>{scope}</small>
    </li>)}
  </ul>;
}

export function TransportOverview({ overview, date, onAdvice, onAction, onLaw }: {
  overview: Overview; date: string; onAdvice: () => void; onAction: (target: TransportAdviceTarget) => void; onLaw: (id: string) => void;
}) {
  const [cut, setCut] = useState('current');
  const years = overview.history.annual.filter(period => period.months === 12);
  const hasActivity = overview.current.months > 0 || overview.current.expense > 0;
  const period = years.find(row => row.date === cut) ?? overview.current;
  const plan = period === overview.current && !hasActivity;
  const expense = plan ? Object.fromEntries(Object.entries(overview.plannedRows).map(([id, value]) => [id, value * 12])) : period.lines;
  const income = plan ? Object.fromEntries(Object.entries(overview.currentReceipts).map(([id, value]) => [id, value * 12])) : period.sources;
  const rows = (items: Record<string, number>, labels: (id: string) => string) =>
    Object.entries(items).map(([id, amount]) => ({ id, label: labels(id), amount })).sort((a, b) => b.amount - a.amount);
  const scope = plan ? { label: 'Previsión anual al inicio', origin: 'Estimación según la actividad, los precios, el presupuesto y los impuestos de Transporte actuales.', inherited: false }
    : period === overview.current ? fiscalScope(period, 'current', date) : fiscalScope(period, 'year');
  const f = overview.forecast;
  return <>
    {overview.attention.length > 0 && <section className="transport-section">
      <div className="treasury-section-head"><h3>Asuntos que requieren su atención</h3>
        <button type="button" className="treasury-link" onClick={onAdvice}>Consultar al ministerio</button></div>
      <ul className="transport-advice">
        {overview.attention.map(item => <li key={item.id} data-tone={item.tone}><AdviceIcon item={item} />
          <div><h4>{item.title}</h4><p>{item.finding}</p>
            <button type="button" className="treasury-link" onClick={() => onAction(item.action.target)}>{item.action.label} <ArrowRight size={14} /></button></div>
        </li>)}
      </ul>
    </section>}
    <section className="transport-section">
      <div className="treasury-section-head"><h3>Cuentas del Ministerio de Transporte</h3>
        {years.length > 0 && <label>Ejercicio <select value={cut} onChange={event => setCut(event.currentTarget.value)}>
          <option value="current">En curso</option>{[...years].reverse().map(row => <option key={row.date} value={row.date}>{row.date.slice(0, 4)}</option>)}
        </select></label>}
      </div>
      <p className="transport-caption">{scope.label}</p>
      <div className="treasury-budget-rings transport-rings">
        <TreasuryDistribution title="Gasto por áreas" rows={rows(expense, id => id)} total={sum(Object.values(expense))}
          scope={scope} kind="expense" interactive totalOrigin="Suma de las partidas del Ministerio de Transporte." />
        <TreasuryDistribution title="Fuentes de ingreso público" rows={rows(income, incomeName)} total={sum(Object.values(income))}
          scope={scope} kind="income" interactive />
      </div>
    </section>
    <TreasuryTrend history={overview.history} title="Evolución mensual de Transporte" />
    <section className="transport-section">
      <h3>Informe financiero ministerial</h3>
      <dl className="budget-costs">
        <div><dt>Comprometido en obras</dt><dd><Explain title="Compromisos de obra" content={<span className="tooltip-copy">Dinero que falta por desembolsar del presupuesto de las obras de Transporte que todavía están abiertas.</span>}>{transportMoney(overview.committed)}</Explain></dd></div>
        <div><dt>Ingresos previstos al acabar el año</dt><dd>{f ? <Explain title="Previsión de ingresos" content={<span className="tooltip-copy">Se suma lo recaudado este año a lo que se espera ingresar en los {overview.upcoming} meses restantes, según los impuestos y la actividad actuales.</span>}>{transportMoney(f.income)}</Explain> : '—'}</dd></div>
        <div><dt>Gasto previsto al acabar el año</dt><dd>{f ? <Explain title="Previsión de gasto" content={<span className="tooltip-copy">Se suma el gasto registrado este año al coste previsto de los servicios y las obligaciones en los meses restantes. También podrían pagarse hasta {transportMoney(f.territorialExtra)} en refuerzos territoriales mientras sigan vigentes y haya fondos.
          {f.workRate === undefined ? ' Para estimar el gasto restante en obras hacen falta tres meses completos.' : ` En los últimos tres meses se han destinado ${transportMoney(f.workRate)} al mes a obras. La previsión no supera lo que queda comprometido.`}
        </span>}>{transportMoney(f.expense)}</Explain> : '—'}</dd></div>
      </dl>
      <div className="treasury-actions">{Object.keys(overview.incomeLabels).map(id => <Explain key={id} title={incomeName(id)} focusable={false}
        content={<span className="tooltip-copy">{TAX_BASES[id]}</span>}>
        <button type="button" className="treasury-link" onClick={() => onLaw(id)}>{incomeName(id)} <ArrowRight size={14} /></button>
      </Explain>)}</div>
    </section>
  </>;
}
