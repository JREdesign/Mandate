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
      scope: hasExpenses ? 'Ejercicio en curso' : 'Asignación anual de apertura', origin: hasExpenses
        ? 'Gasto devengado de Transporte, incluidas las obras públicas, en el libro de Hacienda.'
        : `Estimación a actividad actual. Incluye ${transportMoney(fixed * 12)} anuales de gasto protegido y fijo.` },
    { Icon: Coins, label: 'Ingresos públicos', value: transportMoney(current.months > 0 ? current.income : sum(Object.values(currentReceipts)) * 12),
      scope: current.months > 0 ? 'Ejercicio en curso' : 'Estimación anual de apertura', origin: 'Peajes públicos y tributos sobre matriculación y circulación asignados a Transporte.' },
    { Icon: HardHat, label: 'Obras públicas', value: transportMoney(current.lines.Obras ?? 0), scope: 'Inversión ejecutada en el ejercicio',
      origin: `Pagos de obra asociados a Transporte en el libro. Compromisos pendientes por ${transportMoney(overview.committed)}.` },
    { Icon: Gauge, label: 'Servicio efectivo', value: quantity(services.quality * 100, 1) + ' %', scope: 'Respecto a la apertura',
      origin: `Índice ponderado de las áreas. Seguridad vial ${quantity(services.safety * 100, 1)} % y cobertura ${quantity(services.access * 100, 1)} % de referencia. Se actualiza tras pagar y ejecutar el servicio mensual.` },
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
  const scope = plan ? { label: 'Apertura · estimación anual', origin: 'Plan y bases tributarias de Transporte a precios y actividad actuales.', inherited: false }
    : period === overview.current ? fiscalScope(period, 'current', date) : fiscalScope(period, 'year');
  const f = overview.forecast;
  return <>
    {overview.attention.length > 0 && <section className="transport-section">
      <div className="treasury-section-head"><h3>Asuntos que requieren tu atención</h3>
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
      <dl className="transport-budget-costs">
        <div><dt>Comprometido en obras</dt><dd><Explain title="Compromisos de obra" content={<span className="tooltip-copy">Presupuesto menos avance ya desembolsado para las obras abiertas de Transporte.</span>}>{transportMoney(overview.committed)}</Explain></dd></div>
        <div><dt>Ingresos al cierre</dt><dd>{f ? <Explain title="Previsión de ingresos" content={<span className="tooltip-copy">Registro del año más {overview.upcoming} mensualidades con los tipos y bases vigentes.</span>}>{transportMoney(f.income)}</Explain> : '—'}</dd></div>
        <div><dt>Gasto al cierre</dt><dd>{f ? <Explain title="Previsión de gasto" content={<span className="tooltip-copy">Devengado del año más los servicios ejecutables y las obligaciones de los meses restantes. Refuerzos adicionales: hasta {transportMoney(f.territorialExtra)} según vigencia y capacidad actual, sujetos a caja.
          {f.workRate === undefined ? ' El ritmo futuro de obras se incorpora tras tres cierres.' : ` El ritmo de obra de los últimos tres cierres es de ${transportMoney(f.workRate)} al mes, limitado por el compromiso pendiente.`}
        </span>}>{transportMoney(f.expense)}</Explain> : '—'}</dd></div>
      </dl>
      <div className="treasury-actions">{Object.keys(overview.incomeLabels).map(id => <Explain key={id} title={incomeName(id)} focusable={false}
        content={<span className="tooltip-copy">{TAX_BASES[id]}</span>}>
        <button type="button" className="treasury-link" onClick={() => onLaw(id)}>{incomeName(id)} <ArrowRight size={14} /></button>
      </Explain>)}</div>
    </section>
  </>;
}
