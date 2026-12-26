import { useId, useState } from 'react';
import { MONTHS_SHORT_ES } from '../game/calendar';
import { isInheritedFinance, type financeHistory } from '../game/finance/history';
import type { FinanceReportPeriod } from '../game/finance/types';
import { ExplanationTooltip } from './Explain';
import { quantity, usd } from './IndicatorCharts';
import { activateChartMark, exactUsd, fiscalScope, fiscalShare, useChartInspection } from './treasuryFigures';

const ranges = [
  { label: '6 meses', frequency: 'monthly', count: 6 },
  { label: '12 meses', frequency: 'monthly', count: 12 },
  { label: '5 años', frequency: 'annual', count: 5 },
] as const;
const labels = { income: 'Ingresos', expense: 'Gastos', taxes: 'Tributos y cotizaciones' };
const accountsSeries = ['income', 'expense'] as const;
export const revenueSeries = ['income', 'taxes'] as const;
export const spendingSeries = ['expense'] as const;
type Series = keyof typeof labels;

const plot = { width: 720, height: 184, left: 49, right: 709, top: 13, bottom: 153 };

function periodIndex(period: FinanceReportPeriod, annual: boolean) {
  const year = Number(period.date.slice(0, 4));
  return annual ? year : year * 12 + Number(period.date.slice(5, 7));
}

export function TreasuryTimeChart({ title, records, series, annual = false, scale, selectedDate, onSelect }: {
  title: string; records: FinanceReportPeriod[]; series: readonly Series[]; annual?: boolean; scale?: number[];
  selectedDate?: string; onSelect: (date: string) => void;
}) {
  const titleId = useId();
  const { detail, tooltipId, pointer } = useChartInspection();
  const first = records[0], last = records.at(-1);
  if (!first || !last) return <p className="treasury-quiet">Aún no hay cuentas {annual ? 'anuales' : 'mensuales'} cerradas en este periodo.</p>;

  const selected = records.find(period => period.date === selectedDate);
  const inspected = records.find(period => period.date === detail?.id);
  const readout = selected ?? last;
  const scope = (period: FinanceReportPeriod) => fiscalScope(period, annual ? 'year' : 'month');
  const offset = periodIndex(first, annual);
  const step = (plot.right - plot.left) / (periodIndex(last, annual) - offset + 1);
  const x = (period: FinanceReportPeriod) => plot.left + step * (periodIndex(period, annual) - offset + .5);
  const amounts = scale ?? records.flatMap(period => series.map(field => period[field]));
  const min = Math.min(...amounts), max = Math.max(...amounts);
  const spread = Math.max(max - min, 1);
  const floor = Math.max(0, Math.floor(min - spread * .16));
  const ceiling = Math.ceil(max + spread * .16);
  const y = (value: number) => plot.bottom - (value - floor) * (plot.bottom - plot.top) / (ceiling - floor);

  return <figure className="treasury-time-chart" aria-labelledby={titleId}>
    <figcaption className="treasury-time-head">
      <h4 id={titleId}>{title}</h4>
      <small className="treasury-chart-unit">Miles de millones USD</small>
      {records.some(isInheritedFinance) && <small className="treasury-reference-key">Referencia heredada</small>}
    </figcaption>
    <svg viewBox={`0 0 ${plot.width} ${plot.height}`} role="group" aria-label={`${title} · miles de millones USD`}>
      {Array.from({ length: 5 }, (_, i) => {
        const value = floor + (ceiling - floor) * i / 4;
        return <g key={i} className="treasury-chart-axis" aria-hidden="true">
          <line x1={plot.left} x2={plot.right} y1={y(value)} y2={y(value)} />
          <text x={plot.left - 8} y={y(value) + 4} textAnchor="end">{quantity(value)}</text>
        </g>;
      })}
      {records.filter(period => period === selected || period === inspected).map(period => <line key={period.date}
        className="treasury-time-guide" data-selected={period === selected} x1={x(period)} x2={x(period)} y1={plot.top} y2={plot.bottom} />)}
      {series.map(field => <g key={field} data-series={field} aria-hidden="true">
        {records.slice(1).map((current, i) => {
          const previous = records[i];
          if (periodIndex(current, annual) - periodIndex(previous, annual) !== 1) return null;
          const inherited = isInheritedFinance(current) || isInheritedFinance(previous);
          return <line key={current.date} x1={x(previous)} x2={x(current)} y1={y(previous[field])} y2={y(current[field])}
            className="treasury-series-line" strokeDasharray={inherited ? '6 4' : undefined} />;
        })}
        {records.map(period => <circle key={period.date} className="treasury-series-point" cx={x(period)} cy={y(period[field])}
          r={period === selected ? 5 : period === inspected ? 4.5 : 3.2} data-inherited={isInheritedFinance(period)} />)}
      </g>)}
      {records.map(period => {
        const events = pointer(period.date);
        const cut = scope(period);
        const label = annual ? period.date.slice(0, 4) : MONTHS_SHORT_ES[Number(period.date.slice(5, 7)) - 1];
        return <g key={period.date} className="treasury-time-point" role="button" tabIndex={0} aria-pressed={period === selected}
          aria-label={`${cut.label}${cut.inherited ? ' · Referencia heredada' : ''} · ${series.map(field => `${labels[field]} ${usd(period[field])}`).join(' · ')}`}
          data-period={period.date} onClick={() => onSelect(period.date)} {...events}
          onKeyDown={event => {
            events.onKeyDown(event);
            activateChartMark(event, () => onSelect(period.date));
          }}>
          <rect x={x(period) - step / 2} width={step} y={plot.top} height={plot.height - plot.top} className="treasury-time-target" />
          <text className="treasury-chart-month" x={x(period)} y={174} textAnchor="middle">{label}</text>
        </g>;
      })}
    </svg>
    <div className="treasury-time-readout" aria-live="polite" {...pointer(readout.date)}>
      <span className="treasury-time-date">{scope(readout).label}{isInheritedFinance(readout) && ' · Heredado'}</span>
      {series.map(field => <span className="treasury-series-key" key={field} data-series={field}>
        <i aria-hidden="true" />{labels[field]} <b>{usd(readout[field])}</b>
      </span>)}
    </div>
    {detail && inspected && <ExplanationTooltip chart id={tooltipId} title={scope(inspected).label} anchor={detail.anchor} content={<>
      {series.map(field => <span className="treasury-tooltip-row" key={field}>{labels[field]} <b>{exactUsd(inspected[field])}</b></span>)}
      {series.includes('taxes') && inspected.income > 0 && <span className="tooltip-copy">
        Los tributos y las cotizaciones aportan el {quantity(fiscalShare(inspected.taxes, inspected.income), 2)} % de los ingresos.
      </span>}
      {series.includes('expense') && inspected.interest > 0 && <span className="tooltip-copy">El gasto incluye {exactUsd(inspected.interest)} en intereses.</span>}
      <span className="tooltip-copy">{scope(inspected).origin}</span>
    </>} />}
  </figure>;
}

export function TreasuryTrend({ history, title = 'Evolución de las cuentas públicas', series = accountsSeries }: {
  history: ReturnType<typeof financeHistory>; title?: string; series?: typeof accountsSeries;
}) {
  const [range, setRange] = useState<(typeof ranges)[number]>(ranges[1]);
  const [date, setDate] = useState<string>();
  const records = history[range.frequency].slice(-range.count);
  const annual = range.frequency === 'annual';
  return <section className="treasury-trend" aria-label={title}>
    <div className="treasury-section-head">
      <h3>{title}</h3>
      <div className="treasury-periods" role="group" aria-label="Horizonte de las cuentas públicas">
        {ranges.map(option => <button key={option.label} type="button" className="treasury-action" aria-pressed={option === range}
          onClick={() => { setRange(option); setDate(undefined); }}>{option.label}</button>)}
      </div>
    </div>
    <TreasuryTimeChart key={range.label} title={annual ? 'Cierres anuales' : 'Cierres mensuales'} records={records} series={series} annual={annual}
      selectedDate={records.find(period => period.date === date)?.date ?? records.at(-1)?.date} onSelect={setDate} />
  </section>;
}
