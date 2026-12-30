import { useState, type ReactNode } from 'react';
import { ECONOMY_CONCEPTS } from '../game/concepts';
import {
  formatInteger,
  formatPct,
  formatPeopleAbbrev,
  formatPeopleExact,
  formatUsdAbbrev,
  formatUsdExact,
  type SectorShareSlice,
} from '../game/nationState';
import { Explain } from './Explain';
import './nationState.css';

export interface CompositionSegment {
  id: string;
  label: string;
  share: number;
  color: string;
  exactLabel?: string;
}

export function CompositionBar({
  segments,
  large = true,
  showLegend = true,
}: {
  segments: readonly CompositionSegment[];
  large?: boolean;
  showLegend?: boolean;
}) {
  const total = segments.reduce((sum, item) => sum + Math.max(0, item.share), 0);
  const scale = total > 0 ? 100 / total : 0;
  return (
    <div>
      <div className={`ns-bar${large ? ' large' : ''}`} role="img"
        aria-label={segments.map(s => `${s.label} ${formatPct(s.share)}`).join(', ')}>
        {segments.map(item => (
          <span
            key={item.id}
            style={{ width: `${Math.max(0, item.share) * scale}%`, background: item.color }}
            title={`${item.label}: ${formatPct(item.share, 2)}${item.exactLabel ? ` (${item.exactLabel})` : ''}`}
          />
        ))}
      </div>
      {showLegend && (
        <div className="ns-legend">
          {segments.map(item => (
            <span key={item.id} className="ns-legend-item" title={item.exactLabel}>
              <i className="ns-swatch" style={{ background: item.color }} aria-hidden="true" />
              <span>{item.label} · {formatPct(item.share, item.share < 10 ? 2 : 1)}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function BudgetBalanceBars({
  income,
  expense,
  period,
  large = false,
}: {
  income: number;
  expense: number;
  period?: string;
  large?: boolean;
}) {
  const max = Math.max(income, expense, 0.001);
  const incomeWidth = (Math.max(0, income) / max) * 100;
  const coveredWidth = expense > income ? (Math.max(0, income) / max) * 100 : (Math.max(0, expense) / max) * 100;
  const deficitWidth = expense > income ? ((expense - income) / max) * 100 : 0;
  const surplusWidth = income > expense ? ((income - expense) / max) * 100 : 0;

  return (
    <div>
      <div className="ns-bar-label">
        <span>Ingresos públicos</span>
        <Explain title="Ingresos públicos" content={`${ECONOMY_CONCEPTS.revenue} ${period ? period + '. ' : ''}Total de ${formatUsdExact(income)} según el libro de Hacienda.`}>
          <strong>{formatUsdAbbrev(income)} USD</strong>
        </Explain>
      </div>
      <div className={`ns-bar${large ? ' large' : ''}`}>
        <span style={{ width: `${surplusWidth > 0 ? coveredWidth : incomeWidth}%`, background: '#729b85' }}
          title={`Ingresos: ${formatUsdExact(income)}`} />
        {surplusWidth > 0 && (
          <span style={{ width: `${surplusWidth}%`, background: '#92b99a' }}
            title={`Superávit: ${formatUsdExact(income - expense, true)}`} />
        )}
      </div>

      <div className="ns-bar-label">
        <span>Gastos públicos</span>
        <Explain title="Gastos públicos" content={`${ECONOMY_CONCEPTS.expense} ${period ? period + '. ' : ''}Total de ${formatUsdExact(expense)} contabilizado por Hacienda.`}>
          <strong>{formatUsdAbbrev(expense)} USD</strong>
        </Explain>
      </div>
      <div className={`ns-bar${large ? ' large' : ''}`}>
        <span style={{ width: `${coveredWidth}%`, background: '#b6a486' }}
          title={`Gasto cubierto por ingresos: ${formatUsdExact(Math.min(income, expense))}`} />
        {deficitWidth > 0 && (
          <span style={{ width: `${deficitWidth}%`, background: '#b77565' }}
            title={`Déficit: ${formatUsdExact(income - expense, true)}`} />
        )}
      </div>
    </div>
  );
}

export interface IndexMeterItem {
  id: string;
  label: string;
  value: number;
  max?: number;
  color: string;
  unit?: string;
  formatValue?: string;
  tooltip?: ReactNode;
  allowOverflow?: boolean;
}

export function IndexMeter({ item, large = false }: { item: IndexMeterItem; large?: boolean }) {
  const max = item.max ?? 100;
  const overflow = Boolean(item.allowOverflow && item.value > max);
  const scaleMax = overflow ? Math.max(item.value * 1.12, max * 1.25) : max;
  const baseFill = overflow ? (max / scaleMax) * 100 : Math.min(100, Math.max(0, (item.value / scaleMax) * 100));
  const extraFill = overflow ? ((item.value - max) / scaleMax) * 100 : 0;
  const thresholdPos = overflow ? (max / scaleMax) * 100 : undefined;

  const valueText = item.formatValue
    ?? (item.unit ? `${formatPct(item.value, 1).replace(' %', '')}${item.unit}` : `${Math.round(item.value)} / ${max}`);

  return (
    <div className="ns-meter">
      <div className="ns-bar-label">
        <span>{item.label}</span>
        {item.tooltip ? (
          <Explain title={item.label} content={item.tooltip}>
            <strong className={overflow ? 'ns-negative' : undefined}>
              {valueText}{overflow ? ' · saturación' : ''}
            </strong>
          </Explain>
        ) : (
          <strong className={overflow ? 'ns-negative' : undefined}>
            {valueText}{overflow ? ' · saturación' : ''}
          </strong>
        )}
      </div>
      {overflow ? (
        <div className={`ns-bar-overflow${large ? ' large' : ''}`}
          title={`${item.label}: ${valueText} (capacidad ordinaria: 100 %)`}>
          <span style={{ width: `${baseFill}%`, background: item.color }} />
          <span style={{ width: `${extraFill}%`, background: '#b77565' }} />
          {thresholdPos !== undefined && (
            <i className="ns-bar-threshold" style={{ left: `${thresholdPos}%` }} aria-hidden="true" />
          )}
        </div>
      ) : (
        <div className={`ns-bar${large ? ' large' : ''}`}>
          <span style={{ width: `${baseFill}%`, background: item.color }} />
        </div>
      )}
    </div>
  );
}

export interface RankingBarItem {
  id: string;
  label: string;
  value: number;
  displayValue: string;
  tooltip?: string;
  onSelect?: () => void;
}

export function RankingBars({
  items,
  color = '#7497a8',
  max,
}: {
  items: readonly RankingBarItem[];
  color?: string;
  max?: number;
}) {
  const ceiling = max ?? Math.max(0.001, ...items.map(item => item.value));
  return (
    <div>
      {items.map(item => (
        <div key={item.id} className="ns-ranking-row">
          <div className="ns-ranking-label">
            {item.onSelect ? (
              <button type="button" className="ns-ranking-btn" onClick={item.onSelect}>
                {item.label}
              </button>
            ) : (
              <span>{item.label}</span>
            )}
            <span className="ns-ranking-value" title={item.tooltip}>{item.displayValue}</span>
          </div>
          <div className="ns-bar">
            <span style={{ width: `${Math.min(100, Math.max(0, (item.value / ceiling) * 100))}%`, background: color }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SectorTreemap({
  slices,
}: {
  slices: readonly SectorShareSlice[];
}) {
  if (!slices.length) return <EmptyChartNotice message="Sin datos sectoriales disponibles." />;
  const [major, ...rest] = slices;
  const minorTotal = rest.reduce((sum, item) => sum + item.vabShare, 0);
  // Clamp major width slightly so minor stack always stays readable even if a country has >86% in one sector
  const majorWidth = Math.min(78, Math.max(38, major.vabShare));

  return (
    <div>
      <div className="ns-treemap" role="img"
        aria-label={`Estructura productiva: ${slices.map(s => `${s.label} ${formatPct(s.vabShare, 2)}`).join(', ')}`}>
        <div
          className="ns-tree-major"
          style={{ width: `${majorWidth}%`, background: major.treemapColor }}
          title={`${major.label}: ${formatPct(major.vabShare, 2)} del VAB (${formatUsdExact(major.realValueAdded)}) · ${formatPeopleExact(major.employed, 'ocupados')}`}
        >
          <span>{major.label}</span>
          <strong>{formatPct(major.vabShare, 2)}</strong>
          <small>{formatUsdAbbrev(major.realValueAdded, { currency: true })}</small>
        </div>
        {rest.length > 0 && (
          <div className="ns-tree-minor">
            {rest.map(slice => {
              const weight = minorTotal > 0 ? Math.max(slice.vabShare, minorTotal * 0.08) : 1;
              return (
                <div
                  key={slice.sector}
                  className="ns-tree-cell"
                  style={{ flex: weight, background: slice.treemapColor }}
                  title={`${slice.label}: ${formatPct(slice.vabShare, 2)} del VAB (${formatUsdExact(slice.realValueAdded)}) · ${formatPeopleExact(slice.employed, 'ocupados')}`}
                >
                  <span>{slice.shortLabel}</span>
                  <strong>{formatPct(slice.vabShare, 2)}</strong>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div className="ns-legend">
        {slices.map(slice => (
          <span key={slice.sector} className="ns-legend-item"
            title={`${slice.label}: ${formatUsdExact(slice.realValueAdded)} · ${formatPeopleExact(slice.employed, 'ocupados')}`}>
            <i className="ns-swatch" style={{ background: slice.color }} aria-hidden="true" />
            <span>{slice.label} · {formatPct(slice.vabShare, 2)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export interface DonutSlice {
  id: string;
  label: string;
  value: number;
  share: number;
  color: string;
  formattedValue: string;
  detail?: string;
}

export function InteractiveDonut({
  slices,
  centerValue,
  centerLabel,
  selectedId,
  onSelect,
}: {
  slices: readonly DonutSlice[];
  centerValue: string;
  centerLabel: string;
  selectedId?: string;
  onSelect?: (id: string) => void;
}) {
  const [hoveredId, setHoveredId] = useState<string | undefined>();
  const activeId = hoveredId ?? selectedId;
  const activeSlice = slices.find(s => s.id === activeId);
  const total = slices.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;
  const arcs = slices.map(slice => {
    const ratio = total > 0 ? Math.max(0, slice.value) / total : 0;
    const length = ratio * circumference;
    const arc = { slice, dashArray: `${Math.max(0, length - 0.8)} ${circumference}`, dashOffset: -offset };
    offset += length;
    return arc;
  });

  return (
    <div className="ns-donut-layout">
      <div className="ns-donut-wrap">
        <svg className="ns-donut-svg" viewBox="0 0 156 156" role="img"
          aria-label={slices.map(s => `${s.label}: ${formatPct(s.share, 1)}`).join(', ')}>
          <circle cx="78" cy="78" r={radius} fill="none" stroke="#26313b" strokeWidth="24" />
          {arcs.map(({ slice, dashArray, dashOffset }) => {
            const highlighted = !activeId || activeId === slice.id;
            return (
              <circle
                key={slice.id}
                cx="78"
                cy="78"
                r={radius}
                fill="none"
                stroke={slice.color}
                strokeWidth={activeId === slice.id ? 27 : 24}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
                opacity={highlighted ? 1 : 0.42}
                className="ns-donut-segment"
                onMouseEnter={() => setHoveredId(slice.id)}
                onMouseLeave={() => setHoveredId(undefined)}
                onClick={() => onSelect?.(slice.id)}
              >
                <title>{`${slice.label}: ${formatPct(slice.share, 1)} (${slice.formattedValue})`}</title>
              </circle>
            );
          })}
        </svg>
        <div className="ns-donut-center">
          <strong>{activeSlice ? formatPct(activeSlice.share, 1) : centerValue}</strong>
          <small>{activeSlice ? activeSlice.label : centerLabel}</small>
        </div>
      </div>

      <div className="ns-donut-list atlas-scroll">
        {slices.map(slice => (
          <button
            key={slice.id}
            type="button"
            className="ns-donut-row"
            aria-pressed={selectedId === slice.id}
            onMouseEnter={() => setHoveredId(slice.id)}
            onMouseLeave={() => setHoveredId(undefined)}
            onClick={() => onSelect?.(slice.id)}
            title={slice.detail ?? `${slice.label}: ${slice.formattedValue}`}
          >
            <span className="ns-donut-row-name">
              <i className="ns-swatch" style={{ background: slice.color }} aria-hidden="true" />
              <span>{slice.label}</span>
            </span>
            <span className="ns-donut-row-val">{formatPct(slice.share, 1)} · {slice.formattedValue}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function DemographicFlowDiagram({
  births,
  immigration,
  deaths,
  emigration,
  netChange,
  hasClosing,
  periodNote,
}: {
  births: number;
  immigration: number;
  deaths: number;
  emigration: number;
  netChange: number;
  hasClosing: boolean;
  periodNote: string;
}) {
  if (!hasClosing) {
    return <EmptyChartNotice message={periodNote} />;
  }

  return (
    <div>
      <div className="ns-flow-grid">
        <div className="ns-flow-item" title={formatPeopleExact(births, 'nacimientos', true)}>
          <div className="ns-label">Nacimientos</div>
          <div className="ns-hero-small">{formatInteger(births, true)}</div>
        </div>
        <div className="ns-flow-item" title={formatPeopleExact(immigration, 'inmigrantes', true)}>
          <div className="ns-label">Inmigración</div>
          <div className="ns-hero-small">{formatInteger(immigration, true)}</div>
        </div>
      </div>

      <svg className="ns-flow-arrow" viewBox="0 0 400 40" aria-hidden="true">
        <path d="M100 0V10L200 34L300 10V0" fill="none" stroke="#729b85" strokeWidth="2" />
        <path d="M193 27L200 34L207 27" fill="none" stroke="#729b85" strokeWidth="2" />
      </svg>

      <div className="ns-flow-result">
        <div className="ns-eyebrow">Cambio en la población · {periodNote}</div>
        <div className="ns-hero">
          <Explain title="Cambio en la población" content={
            `${formatPeopleExact(netChange, 'habitantes', true)} en el periodo. Se suman los nacimientos y la inmigración y se restan los fallecimientos y la emigración.`
          }>{formatPeopleAbbrev(netChange, { signed: true })}</Explain>
        </div>
        <div className="ns-label">
          <Explain title="Saldo natural" content="Diferencia entre los nacimientos y los fallecimientos del periodo.">
            Saldo natural {formatInteger(births - deaths, true)}
          </Explain>
          {' · '}
          <Explain title="Saldo migratorio" content="Diferencia entre las llegadas del exterior y las salidas hacia otros países. Los traslados entre regiones se compensan en el total nacional.">
            Saldo migratorio {formatInteger(immigration - emigration, true)}
          </Explain>
        </div>
      </div>

      <svg className="ns-flow-arrow" viewBox="0 0 400 40" aria-hidden="true">
        <path d="M200 4L100 28V40M200 4L300 28V40" fill="none" stroke="#a28bb0" strokeWidth="2" />
        <path d="M94 33L100 40L106 33M294 33L300 40L306 33" fill="none" stroke="#a28bb0" strokeWidth="2" />
      </svg>

      <div className="ns-flow-grid">
        <div className="ns-flow-item out" title={formatPeopleExact(-deaths, 'fallecimientos', true)}>
          <div className="ns-label">Fallecimientos</div>
          <div className="ns-hero-small">{formatInteger(-deaths, true)}</div>
        </div>
        <div className="ns-flow-item out" title={formatPeopleExact(-emigration, 'emigrantes', true)}>
          <div className="ns-label">Emigración</div>
          <div className="ns-hero-small">{formatInteger(-emigration, true)}</div>
        </div>
      </div>
    </div>
  );
}

export interface HistoryPoint {
  date: string;
  label: string;
  origin?: string;
  values: Partial<Record<string, number>>;
}

export interface HistorySeriesSpec {
  id: string;
  label: string;
  color: string;
  format: (value: number) => string;
}

export function EmptyChartNotice({ message }: { message: string }) {
  return <p className="ns-chart-empty">{message}</p>;
}

export function HistoryChart({
  title,
  monthly,
  annual,
  series,
  emptyMessage = 'Podrá seguir la evolución cuando haya al menos dos observaciones.',
}: {
  title?: string;
  monthly: readonly HistoryPoint[];
  annual?: readonly HistoryPoint[];
  series: readonly HistorySeriesSpec[];
  emptyMessage?: string;
}) {
  const hasMonthly = monthly.length >= 2;
  const hasAnnual = Boolean(annual && annual.length >= 2);
  const [period, setPeriod] = useState<'monthly' | 'annual'>('monthly');
  const [hoverIndex, setHoverIndex] = useState<number | undefined>();

  const activePeriod = hasAnnual && (!hasMonthly || period === 'annual') ? 'annual' : 'monthly';
  const points = activePeriod === 'annual' && annual ? annual : monthly;
  const allValues = points.flatMap(point => series.flatMap(({ id }) => {
    const value = point.values[id];
    return value !== undefined && Number.isFinite(value) ? [value] : [];
  }));

  if (points.length < 2 || !allValues.length) {
    return (
      <div className="ns-chart-box">
        {title && <h3>{title}</h3>}
        <EmptyChartNotice message={emptyMessage} />
      </div>
    );
  }

  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const pad = rawMax === rawMin ? Math.max(Math.abs(rawMax) * 0.08, 1) : (rawMax - rawMin) * 0.12;
  const minVal = rawMin - pad;
  const maxVal = rawMax + pad;
  const span = maxVal - minVal || 1;

  const width = 460;
  const height = 152;
  const padX = 14;
  const padY = 14;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;
  const xFor = (index: number) => padX + (index / (points.length - 1)) * plotW;
  const yFor = (val: number) => padY + (1 - (val - minVal) / span) * plotH;
  const zeroY = minVal < 0 && maxVal > 0 ? yFor(0) : undefined;

  const activeIndex = hoverIndex === undefined ? undefined : Math.min(hoverIndex, points.length - 1);
  const inspected = activeIndex === undefined ? points.at(-1)! : points[activeIndex];
  const valueAt = (point: HistoryPoint, id: string) => {
    const value = point.values[id];
    return value !== undefined && Number.isFinite(value) ? value : undefined;
  };

  return (
    <div className="ns-chart-box">
      <div className="ns-chart-head">
        <div>
          {title && <h3 style={{ marginBottom: 2 }}>{title}</h3>}
          <span className="ns-note" style={{ marginTop: 0 }}>
            {inspected.label}{inspected.origin && ` · ${inspected.origin}`} · {series.map(s => {
              const value = valueAt(inspected, s.id);
              return `${s.label} ${value === undefined ? 'sin dato' : s.format(value)}`;
            }).join(' · ')}
          </span>
        </div>
        {hasAnnual && hasMonthly && (
          <div className="ns-chart-periods" role="group" aria-label="Periodicidad del histórico">
            <button type="button" aria-pressed={activePeriod === 'monthly'} onClick={() => { setPeriod('monthly'); setHoverIndex(undefined); }}>Mensual</button>
            <button type="button" aria-pressed={activePeriod === 'annual'} onClick={() => { setPeriod('annual'); setHoverIndex(undefined); }}>Anual</button>
          </div>
        )}
      </div>

      <svg
        className="ns-chart-svg"
        role="img"
        tabIndex={0}
        aria-label={`${title ?? 'Evolución'}. Use las flechas para consultar cada observación.`}
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        onMouseLeave={() => setHoverIndex(undefined)}
        onBlur={() => setHoverIndex(undefined)}
        onKeyDown={event => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          const index = activeIndex ?? points.length - 1;
          setHoverIndex(Math.max(0, Math.min(points.length - 1, index + (event.key === 'ArrowLeft' ? -1 : 1))));
        }}
        onMouseMove={event => {
          const rect = event.currentTarget.getBoundingClientRect();
          const relX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
          setHoverIndex(Math.round(relX * (points.length - 1)));
        }}
      >
        {[0.25, 0.5, 0.75].map(frac => (
          <line key={frac} x1={padX} x2={width - padX} y1={padY + frac * plotH} y2={padY + frac * plotH}
            stroke="rgba(167,175,185,0.12)" strokeWidth="1" />
        ))}
        {zeroY !== undefined && (
          <line x1={padX} x2={width - padX} y1={zeroY} y2={zeroY}
            stroke="rgba(182,164,134,0.38)" strokeDasharray="3 3" strokeWidth="1" />
        )}
        {series.map(s => {
          let previousPoint = false;
          const path = points.map((point, index) => {
            const value = valueAt(point, s.id);
            const command = previousPoint ? 'L' : 'M';
            previousPoint = value !== undefined;
            return value === undefined ? '' : `${command}${xFor(index).toFixed(1)},${yFor(value).toFixed(1)}`;
          }).join(' ');
          return (
            <path
              key={s.id}
              fill="none"
              stroke={s.color}
              strokeWidth="2.2"
              strokeLinejoin="round"
              strokeLinecap="round"
              d={path}
            />
          );
        })}
        {activeIndex !== undefined && (
          <>
            <line x1={xFor(activeIndex)} x2={xFor(activeIndex)} y1={padY} y2={height - padY}
              stroke="rgba(243,223,184,0.35)" strokeWidth="1" />
            {series.map(s => {
              const value = valueAt(inspected, s.id);
              return value === undefined ? null : <circle key={s.id} cx={xFor(activeIndex)} cy={yFor(value)}
                r="3.5" fill={s.color} stroke="#141d26" strokeWidth="1.2" />;
            })}
          </>
        )}
      </svg>

      <div className="ns-chart-axis">
        <span>{points[0].label}</span>
        {points.length > 2 && <span>{points[Math.floor(points.length / 2)].label}</span>}
        <span>{points.at(-1)!.label}</span>
      </div>

      <div className="ns-legend">
        {series.map(s => (
          <span key={s.id} className="ns-legend-item">
            <i className="ns-swatch" style={{ background: s.color }} aria-hidden="true" />
            <span>{s.label}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function DetailDisclosure({
  summary,
  children,
  defaultOpen = false,
}: {
  summary: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details className="ns-detail" open={defaultOpen}>
      <summary>{summary}</summary>
      {children}
    </details>
  );
}
