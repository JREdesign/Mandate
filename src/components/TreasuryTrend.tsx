import { useId, useState } from 'react';
import { addMonths, MONTHS_SHORT_ES } from '../game/calendar';
import { fiscalMonthLabel, isInheritedFinance, type financeHistory } from '../game/finance/history';
import { quantity, usd } from './IndicatorCharts';

const ranges = [
  { label: '6 meses', frequency: 'monthly', count: 6 },
  { label: '12 meses', frequency: 'monthly', count: 12 },
  { label: '5 años', frequency: 'annual', count: 5 },
] as const;

export function TreasuryTrend({ history }: { history: ReturnType<typeof financeHistory> }) {
  const [range, setRange] = useState<(typeof ranges)[number]>(ranges[1]);
  const title = useId();
  const description = useId();
  const records = history[range.frequency].slice(-range.count);
  const annual = range.frequency === 'annual';
  const hasInherited = records.some(isInheritedFinance);
  const hasSimulated = records.some(period => !isInheritedFinance(period));
  const source = hasInherited ? hasSimulated ? 'Referencia heredada y cierres de campaña' : 'Referencia heredada' : 'Cierres de campaña';
  const periodLabel = (date: string) => annual ? date.slice(0, 4) : fiscalMonthLabel(date);
  const first = records[0], last = records.at(-1);
  const interval = first && last && (first === last ? periodLabel(first.date) : `${periodLabel(first.date)} – ${periodLabel(last.date)}`);
  const amounts = records.flatMap(period => [period.income, period.expense]);
  const min = Math.min(...amounts), max = Math.max(...amounts);
  const spread = Math.max(max - min, 1);
  const floor = Math.max(0, Math.floor(min - spread * .16));
  const ceiling = Math.ceil(max + spread * .16);
  const plot = { left: 47, right: 700, top: 14, bottom: 157 };
  const x = (index: number) => records.length === 1 ? (plot.left + plot.right) / 2
    : plot.left + index * (plot.right - plot.left) / (records.length - 1);
  const y = (value: number) => plot.bottom - (value - floor) * (plot.bottom - plot.top) / (ceiling - floor);

  return <section className="treasury-trend" aria-labelledby={title}>
    <h3 id={title}>Evolución de las cuentas públicas</h3>
    <div className="treasury-periods" role="group" aria-label="Periodo del gráfico">
      {ranges.map(option => <button key={option.label} type="button" className="treasury-action" aria-pressed={option === range}
        onClick={() => setRange(option)}>{option.label}</button>)}
    </div>
    {last ? <figure>
      <svg viewBox="0 0 720 188" role="img" aria-labelledby={title} aria-describedby={description}>
        <desc id={description}>{interval}. {source}. Ingresos y gastos en miles de millones de USD.</desc>
        {Array.from({ length: 5 }, (_, i) => {
          const value = floor + (ceiling - floor) * i / 4;
          return <g key={i} className="treasury-chart-axis">
            <line x1={plot.left} x2={plot.right} y1={y(value)} y2={y(value)} />
            <text x={plot.left - 8} y={y(value) + 4} textAnchor="end">{quantity(value)}</text>
          </g>;
        })}
        {(['income', 'expense'] as const).map(field => <g key={field} data-series={field}>
          {records.slice(1).map((current, i) => {
            const previous = records[i];
            if (addMonths(previous.date, annual ? 12 : 1) !== current.date) return null;
            const inherited = isInheritedFinance(current) || isInheritedFinance(previous);
            return <line key={current.date} x1={x(i)} x2={x(i + 1)} y1={y(previous[field])} y2={y(current[field])}
              strokeDasharray={inherited ? '6 4' : undefined} />;
          })}
          {records.map((period, i) => <circle key={period.date} cx={x(i)} cy={y(period[field])} r={3} data-inherited={isInheritedFinance(period)}>
            <title>{periodLabel(period.date)} · {field === 'income' ? 'Ingresos' : 'Gastos'} · {usd(period[field])}
              {annual && period.months < 12 ? ` · ${period.months} cierres` : ''}
              {isInheritedFinance(period) ? ' · Referencia heredada' : ''}</title>
          </circle>)}
        </g>)}
        {records.map((period, i) => <text key={period.date} className="treasury-chart-month" x={x(i)} y={177} textAnchor="middle">
          {annual ? period.date.slice(0, 4) : MONTHS_SHORT_ES[Number(period.date.slice(5, 7)) - 1]}
        </text>)}
      </svg>
      <figcaption className="treasury-chart-legend">
        <span data-series="income"><i aria-hidden="true" />Ingresos</span>
        <span data-series="expense"><i aria-hidden="true" />Gastos</span>
        <small>Miles de millones USD {annual ? 'por ejercicio' : 'por mes'}</small>
      </figcaption>
      <p className="treasury-caption">{interval} · {source}{hasInherited && ' (línea discontinua)'}
        {annual && records.some(period => period.months < 12) && ' · Incluye ejercicios parciales'}</p>
    </figure> : <p className="treasury-quiet">Todavía no hay cierres en este periodo.</p>}
  </section>;
}
