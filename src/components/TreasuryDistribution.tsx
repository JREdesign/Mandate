import { useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { TAX_BASES } from '../game/finance/catalog';
import { MINISTRIES } from '../game/ministries';
import { Explain, ExplanationTooltip } from './Explain';
import { quantity, usd } from './IndicatorCharts';
import { activateChartMark, exactUsd, fiscalScope, fiscalShare, incomeName, ministryName, useChartInspection } from './treasuryFigures';

const colors = ['var(--treasury-chart-gold)', 'var(--treasury-chart-blue)', 'var(--treasury-chart-green)',
  'var(--treasury-chart-clay)', 'var(--treasury-chart-slate)', '#afa1cc', '#be8868', '#7ba4a4', '#b6ba77',
  '#9c8b70', '#9d83aa', '#c19c88', '#8aa773', '#a6aebf', '#9ebddb', '#a46e77', '#aabfa5'];
const taxIds = Object.keys(TAX_BASES);

export type TreasuryDistributionKind = 'income' | 'expense';
interface Row {
  id: string;
  label: string;
  amount: number;
  parts?: [string, number][];
}

export function distributionRows(amounts: Record<string, number>, kind: TreasuryDistributionKind): Row[] {
  const name = kind === 'income' ? incomeName : ministryName;
  return Object.entries(amounts).map(([id, amount]) => ({ id, label: name(id), amount }))
    .sort((a, b) => b.amount - a.amount);
}

const radius = 53;
const center = 68;

function onRing(percent: number) {
  const angle = percent * Math.PI / 50 - Math.PI / 2;
  return `${center + radius * Math.cos(angle)} ${center + radius * Math.sin(angle)}`;
}

function ringArc(start: number, share: number) {
  const gap = Math.min(.25, share / 8);
  return `M ${onRing(start + gap)} A ${radius} ${radius} 0 ${share - gap * 2 > 50 ? 1 : 0} 1 ${onRing(start + share - gap)}`;
}

export function TreasuryDistribution({ title, rows, total, kind, scope, interactive = false, totalOrigin, initialSelection, empty }: {
  title: string; rows: Row[]; total: number; kind: TreasuryDistributionKind;
  scope: ReturnType<typeof fiscalScope>; interactive?: boolean; totalOrigin?: string; initialSelection?: string; empty?: ReactNode;
}) {
  const titleId = useId();
  const [selectedId, setSelectedId] = useState(initialSelection);
  const { detail, tooltipId, pointer } = useChartInspection();
  let end = 0;
  const slices = rows.map((row, i) => {
    const start = end;
    const share = fiscalShare(row.amount, total);
    end += share;
    const colorIndex = !interactive ? i : kind === 'expense' ? MINISTRIES.findIndex(ministry => ministry.id === row.id) : taxIds.indexOf(row.id);
    return { ...row, start, share, roundedShare: (Math.round(end * 10) - Math.round(start * 10)) / 10,
      color: colors[(colorIndex < 0 ? taxIds.length + i : colorIndex) % colors.length] };
  }).filter(row => row.amount > 0);
  const selected = interactive && slices.some(row => row.id === selectedId) ? selectedId : undefined;
  const inspected = slices.find(row => row.id === detail?.id);
  const select = (id: string) => setSelectedId(current => current === id ? undefined : id);
  const name = kind === 'income' ? incomeName : ministryName;
  const significantParts = inspected?.parts?.slice().sort((a, b) => b[1] - a[1]);
  const tax = inspected && (inspected.parts?.length === 1 ? inspected.parts[0][0] : inspected.id);
  const breakdown = significantParts && significantParts.length > 1 ? significantParts.slice(0, 3) : [];
  const rest = significantParts?.slice(3).reduce((sum, [, value]) => sum + value, 0) ?? 0;
  return <figure className={`treasury-distribution${interactive ? ' treasury-distribution-detail' : ''}`} aria-labelledby={titleId}
    data-selection={!!selected}>
    <figcaption id={titleId}>{title}</figcaption>
    {slices.length ? <>
      <div className="treasury-ring">
        <svg viewBox={`0 0 ${center * 2} ${center * 2}`} role={interactive ? 'group' : 'img'}
          aria-label={`${title} · ${usd(total)}`}>
          <circle className="treasury-ring-track" cx={center} cy={center} r={radius} />
          {slices.map(row => {
            const events = pointer(row.id);
            const mark = {
              ...events, role: interactive ? 'button' : undefined, tabIndex: interactive ? -1 : undefined,
              'aria-label': `${row.label} · ${usd(row.amount)} · ${quantity(row.roundedShare)} %`,
              'aria-pressed': interactive ? row.id === selected : undefined,
              className: 'treasury-ring-slice', stroke: row.color, fill: 'none',
              'data-slice': row.id, 'data-inspected': row.id === inspected?.id,
              onClick: interactive ? () => select(row.id) : undefined,
              onKeyDown: interactive ? (event: KeyboardEvent<SVGElement>) => {
                events.onKeyDown(event);
                activateChartMark(event, () => select(row.id));
              } : undefined,
            };
            return slices.length === 1
              ? <circle key={row.id} {...mark} cx={center} cy={center} r={radius} />
              : <path key={row.id} {...mark} d={ringArc(row.start, row.share)} />;
          })}
        </svg>
        <div className="treasury-ring-amount"><Explain title={`Total de ${kind === 'income' ? 'ingresos' : 'gastos'}`} content={<>
          <span className="tooltip-copy"><b>{exactUsd(total)}</b> · {scope.label}.</span>
          <span className="tooltip-copy">{scope.origin} {totalOrigin ?? (kind === 'income' ? 'Suma de las fuentes de ingresos.' : 'Suma del gasto de todas las carteras.')}</span>
        </>}><strong>{quantity(total * 1000, 0)}</strong><small>M USD</small></Explain></div>
      </div>
      <ul className="treasury-ring-legend">
        {slices.map(row => {
          const contents = <><i style={{ backgroundColor: row.color }} aria-hidden="true" /><span>{row.label}</span>
            <strong>{usd(row.amount)}</strong><b>{quantity(row.roundedShare)} %</b></>;
          return <li key={row.id}>{interactive
            ? <button type="button" className="treasury-ring-row" data-legend={row.id} data-inspected={row.id === inspected?.id}
              aria-pressed={row.id === selected} {...pointer(row.id)} onClick={() => select(row.id)}>{contents}</button>
            : <span className="treasury-ring-row" tabIndex={0} {...pointer(row.id)}>{contents}</span>}
          </li>;
        })}
      </ul>
      {detail && inspected && <ExplanationTooltip chart id={tooltipId} title={inspected.label} anchor={detail.anchor} content={<>
        <span className="tooltip-copy"><b>{exactUsd(inspected.amount)}</b> · {quantity(inspected.share, 2)} % del total {kind === 'income' ? 'de ingresos' : 'de gastos'} ({exactUsd(total)}).</span>
        <span className="tooltip-copy">{scope.label}. {scope.origin}</span>
        {!scope.inherited && tax && TAX_BASES[tax] && <span className="tooltip-copy">{TAX_BASES[tax]}</span>}
        {breakdown.length > 0 && <span className="tooltip-copy">{breakdown.map(([id, amount]) => <span className="treasury-tooltip-row" key={id}>
          {name(id)} <b>{exactUsd(amount)}</b>
        </span>)}{rest > 0 && <span className="treasury-tooltip-row">Resto <b>{exactUsd(rest)}</b></span>}</span>}
      </>} />}
    </> : <p className="treasury-quiet">{empty ?? <>No se han registrado {kind === 'income' ? 'ingresos' : 'gastos'} en este periodo.</>}</p>}
  </figure>;
}
