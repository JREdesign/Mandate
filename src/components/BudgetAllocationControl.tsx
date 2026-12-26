import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import { budgetLevelLabel, levelFactor, levelLabels, MAX_LEVEL, MIN_LEVEL } from '../game/budgetLevels';
import { Explain } from './Explain';
import './budgetAllocation.css';

const fundingReference = (level: number) => Math.round(levelFactor(level) * 100) + ' % de la financiación ordinaria';
const levelText = (level: number) => `Nivel ${level}/${MAX_LEVEL}`;

export function BudgetAllocationRow({ focused, children }: { focused?: boolean; children: ReactNode }) {
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (!focused) return;
    const frame = requestAnimationFrame(() => {
      row.current?.scrollIntoView({ block: 'center', inline: 'nearest' });
      row.current?.querySelector('button')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [focused]);
  return <li ref={row} data-budget-focus={focused || undefined}>{children}</li>;
}

export function BudgetFundingScale({ value, current, min = MIN_LEVEL, max = MAX_LEVEL, compact = false }: {
  value: number; current?: number; min?: number; max?: number; compact?: boolean;
}) {
  const position = (level: number) => `${(level - min) * 100 / (max - min)}%`;
  return <span className="budget-funding-scale" data-compact={compact || undefined} aria-hidden="true">
    {compact && <Minus size={10} />}
    <span className="budget-funding-track">
      {current !== undefined && <span className="budget-funding-marker" data-funding="current" style={{ left: position(current) }} />}
      <span className="budget-funding-marker" data-funding="level" style={{ left: position(value) }} />
    </span>
    {compact && <Plus size={10} />}
  </span>;
}

export function BudgetAllocationAmount({ level, annual, explanation }: { level: number; annual: string; explanation: ReactNode }) {
  return <Explain title="Asignación anual de gestión" content={<>
    <span className="tooltip-copy">{explanation}</span>
    <span className="tooltip-copy">El marcador señala el {fundingReference(level)} de esta partida.</span>
  </>}>
    <b>{annual}</b><small>{budgetLevelLabel(level)} · {levelText(level)}</small>
    <BudgetFundingScale value={level} compact />
  </Explain>;
}

export function BudgetAllocationEntry({ name, editable, onOpen }: { name: string; editable: boolean; onOpen: () => void }) {
  return <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={onOpen}
    aria-label={editable ? 'Ajustar ' + name : 'Consultar asignación de ' + name}>
    {editable ? 'Ajustar' : 'Consultar'}
  </button>;
}

export function BudgetAllocationReadout({ level, annual, reason }: { level: number; annual: string; reason?: string }) {
  return <>
    <dl className="transport-budget-costs budget-allocation-readout">
      <div><dt>Coste anual vigente</dt><dd><BudgetAllocationAmount level={level} annual={annual}
        explanation="Doce mensualidades a precios y necesidades actuales." /></dd></div>
    </dl>
    {reason && <p className="transport-caption" role="status">{reason}</p>}
  </>;
}

export function BudgetAllocationControl({ current, level, annual, onChange }: {
  current: number; level: number; annual: string; onChange: (level: number) => void;
}) {
  const control = useId();
  const reference = fundingReference(level);
  const step = (direction: number) => onChange(Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, level + direction)));
  return <>
    <div className="budget-allocation-labels">
      <span>Vigente <Explain title="Asignación vigente" content={<span className="tooltip-copy">{fundingReference(current)} de esta partida.</span>}>
        <b>{budgetLevelLabel(current)} · {levelText(current)}</b>
      </Explain></span>
      <label htmlFor={control}>Propuesta <Explain title="Asignación propuesta" content={<span className="tooltip-copy">{reference} de esta partida.</span>}>
        <b>{budgetLevelLabel(level)} · {levelText(level)}</b>
      </Explain></label>
    </div>
    <div className="budget-allocation-control">
      <button type="button" className="treasury-action" aria-label="Reducir financiación" onClick={() => step(-1)} disabled={level === MIN_LEVEL}><Minus size={19} /></button>
      <div className="budget-allocation-rail">
        <BudgetFundingScale value={level} current={current} />
        <input id={control} type="range" min={MIN_LEVEL} max={MAX_LEVEL} step={1} value={level}
          aria-label="Nivel de financiación propuesto" aria-valuetext={`${levelText(level)} · ${budgetLevelLabel(level)} · ${reference} · ${annual} al año`}
          onChange={event => onChange(event.currentTarget.valueAsNumber)} />
      </div>
      <button type="button" className="treasury-action" aria-label="Aumentar financiación" onClick={() => step(1)} disabled={level === MAX_LEVEL}><Plus size={19} /></button>
      <div className="budget-allocation-scale-labels" aria-hidden="true">{levelLabels.map(label => <span key={label}>{label}</span>)}</div>
    </div>
    <p className="transport-caption"><Explain title="Referencia vigente" content={<span className="tooltip-copy">La marca clara indica la asignación vigente de esta partida.</span>}>
      │ Financiación vigente
    </Explain></p>
  </>;
}
