import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Minus, Plus, Wallet } from 'lucide-react';
import { budgetLevelLabel, levelFactor, levelLabels, MAX_LEVEL, MIN_LEVEL } from '../game/budgetLevels';
import { money } from './ConstructionEstimate';
import { Explain } from './Explain';
import { TreasuryDialog } from './TreasuryDialog';
import './budgetAllocation.css';

const fundingReference = (level: number) => Math.round(levelFactor(level) * 100) + ' % de la financiación ordinaria';
const levelText = (level: number) => `Nivel ${level}/${MAX_LEVEL}`;

function BudgetAllocationRow({ focused, children }: { focused?: boolean; children: ReactNode }) {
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

function BudgetAllocationAmount({ level, annual, explanation }: { level: number; annual: string; explanation: ReactNode }) {
  return <Explain title="Asignación anual de gestión" content={<>
    <span className="tooltip-copy">{explanation}</span>
    <span className="tooltip-copy">El marcador indica que esta partida tiene asignado el {fundingReference(level)}.</span>
  </>}>
    <b>{annual}</b><small>{budgetLevelLabel(level)} · {levelText(level)}</small>
    <BudgetFundingScale value={level} compact />
  </Explain>;
}

function BudgetAllocationEntry({ name, editable, onOpen }: { name: string; editable: boolean; onOpen: () => void }) {
  return <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={onOpen}
    aria-label={editable ? 'Ajustar ' + name : 'Consultar asignación de ' + name}>
    {editable ? 'Ajustar' : 'Consultar'}
  </button>;
}

function BudgetAllocationControl({ current, level, annual, onChange }: {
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

type PlannedAllocation = { planned: number; executable: number };

export function BudgetAllocations<Line extends PlannedAllocation & { id: string; level: number }>({
  lines, focusedArea, describe, canEdit, onOpen,
}: {
  lines: readonly Line[];
  focusedArea?: Line['id'];
  describe: (line: Line) => { name: string; scope: string; facts?: ReactNode };
  canEdit: (line: Line) => boolean;
  onOpen: (id: Line['id']) => void;
}) {
  return <ul className="budget-allocation-list">{lines.map(line => {
    const { name, scope, facts } = describe(line);
    return <BudgetAllocationRow key={line.id} focused={line.id === focusedArea}>
      <div><strong>{name}</strong><small>{scope}</small></div>
      <BudgetAllocationAmount level={line.level} annual={money(line.planned * 12)} explanation={<>
        <span className="tooltip-copy">Está previsto asignar {money(line.planned)} al mes a los precios actuales. Con los medios disponibles se estima que pueden utilizarse {money(line.executable)} al mes.</span>
        {facts && <span className="tooltip-copy">{facts}</span>}
      </>} />
      <BudgetAllocationEntry name={name} editable={canEdit(line)} onOpen={() => onOpen(line.id)} />
    </BudgetAllocationRow>;
  })}</ul>;
}

type AllocationQuote = { before: PlannedAllocation; after: PlannedAllocation; change: number };

export function BudgetAssignmentDialog<Quote extends AllocationQuote>({
  name, ministry, scope, current, editable, reason, getQuote, canConfirm, onConfirm, onClose, context, consequences,
}: {
  name: string; ministry: string; scope: string; current: number; editable: boolean; reason?: string;
  getQuote: (level: number) => Quote | undefined;
  canConfirm: (level: number) => boolean;
  onConfirm: (level: number) => void;
  onClose: () => void;
  context?: ReactNode;
  consequences?: (quote: Quote, level: number) => ReactNode;
}) {
  const [level, setLevel] = useState(current);
  const quote = getQuote(editable ? level : current);
  if (!quote) return null;
  const { before, after, change } = quote;
  const allowed = editable && canConfirm(level);
  return <TreasuryDialog title={name} subtitle={`Presupuestos · ${ministry}`} icon={Wallet} className="budget-assignment-dialog"
    closeLabel="Cerrar asignación" onClose={onClose} footer={editable && <>
      <button type="button" className="treasury-action treasury-action-quiet" onClick={onClose}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!allowed} onClick={() => {
        if (!allowed) return;
        onConfirm(level);
        onClose();
      }}>Confirmar financiación</button>
    </>}>
    <p>{scope}</p>
    {context}
    {editable && <BudgetAllocationControl current={current} level={level} annual={money(after.planned * 12)} onChange={setLevel} />}
    <dl className="budget-costs" data-readonly={!editable || undefined}>
      <div><dt>Coste anual vigente</dt><dd><BudgetAllocationAmount level={current} annual={money(before.planned * 12)}
        explanation={`Suma doce asignaciones mensuales de ${money(before.planned)} previstas por Hacienda. Con los medios actuales se estima que pueden utilizarse ${money(before.executable)} al mes.`} /></dd></div>
      {editable && <>
        <div><dt>Coste anual propuesto</dt><dd><Explain title="Coste anual propuesto" content={`Suma doce asignaciones mensuales de ${money(after.planned)}. Con los medios actuales podrían utilizarse ${money(after.executable)} al mes. El gasto real dependerá del dinero que Hacienda pueda pagar.`}>
          {money(after.planned * 12)}
        </Explain></dd></div>
        <div><dt>Variación anual</dt><dd><Explain title="Variación anual" content="Cuánto cambiaría el gasto anual previsto si se aprueba esta nueva asignación, sin contar las limitaciones de recursos ni de tesorería.">
          {change > 0 ? '+' : ''}{money(change)}
        </Explain></dd></div>
      </>}
    </dl>
    {!editable && <p className="budget-allocation-note" role="status">{reason ?? 'Puede consultar la asignación y su coste vigente, pero no tiene autorización para modificarla.'}</p>}
    {consequences?.(quote, editable ? level : current)}
  </TreasuryDialog>;
}
