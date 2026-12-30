import { ArrowDown, ArrowRight, ArrowUp, Minus, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatPct } from '../game/nationState';
import { Explain } from './Explain';
import { TreasuryDialog } from './TreasuryDialog';
import './productionTrade.css';
import './economyReadings.css';

export function EconomyOverview({ title, icon: Icon, period, children }: {
  title: string; icon: LucideIcon; period: string; children: ReactNode;
}) {
  return <section className="economy-overview trade-overview" aria-label={title}>
    <header className="trade-heading"><Icon size={28} aria-hidden="true" /><div><h2>{title}</h2><p>{period}</p></div></header>
    {children}
  </section>;
}

export function EconomyDelta({ current, previous, period, format }: {
  current: number; previous?: number; period?: string; format?: (delta: number) => string;
}) {
  if (previous === undefined || !period || (!format && previous <= 0)) return null;
  const delta = current - previous;
  const Icon = delta > 0 ? ArrowUp : delta < 0 ? ArrowDown : Minus;
  return <small className="economy-delta">
    <Explain title="Cambio respecto al cierre anterior" content={`Compara esta misma cifra con el balance de ${period}. ${format
      ? 'El cambio se expresa en la unidad indicada.' : 'El porcentaje se calcula sobre el valor de aquel mes.'}`}>
      <Icon size={13} aria-hidden="true" /><b>{format ? format(delta) : formatPct(delta / previous * 100, 1, true)}</b> frente a {period}
    </Explain>
  </small>;
}

export function EconomyActions({ actions }: {
  actions: { label: string; icon: LucideIcon; open: () => void; dialog?: boolean }[];
}) {
  return <nav className="trade-overview-nav economy-actions" aria-label="Consultas económicas">
    {actions.map(({ label, icon: Icon, open, dialog }) => <button key={label} type="button" onClick={open} aria-haspopup={dialog ? 'dialog' : undefined}>
      <Icon size={19} aria-hidden="true" /><span>{label}</span><ArrowRight size={14} aria-hidden="true" />
    </button>)}
  </nav>;
}

export function EconomyDetail({ title, subtitle, icon, suspended, onClose, children }: {
  title: string; subtitle?: string; icon: LucideIcon; suspended?: boolean; onClose: () => void; children: ReactNode;
}) {
  return <TreasuryDialog title={title} subtitle={subtitle} icon={icon} className="economy-detail" closeLabel={`Cerrar ${title.toLocaleLowerCase('es')}`}
    suspended={suspended} deferOpen onClose={onClose} footer={<button type="button" className="treasury-action" onClick={onClose}>Volver</button>}>
    {children}
  </TreasuryDialog>;
}

export function EconomicFactor({ label, displayValue, ratio, help }: {
  label: string; displayValue: string; ratio: number; help: string;
}) {
  return <div className="economy-factor">
    <dt><Explain title={label} content={<span className="tooltip-copy">{help}</span>}>{label}</Explain></dt>
    <dd><meter aria-label={label} min={0} max={1} value={Math.max(0, Math.min(1, ratio))} /><strong>{displayValue}</strong></dd>
  </div>;
}

export function ReadingRows({ values }: { values: readonly { label: string; value: ReactNode; help?: ReactNode }[] }) {
  return <dl className="economic-reading-rows">
    {values.map(({ label, value, help }) => <div key={label}>
      <dt>{label}</dt>
      <dd>{help ? <Explain title={label} content={<span className="tooltip-copy">{help}</span>}>{value}</Explain> : value}</dd>
    </div>)}
  </dl>;
}
