import { useEffect, useRef, useState, type ReactNode } from 'react';
import { CalendarClock, CircleCheck, CircleMinus, CircleX, FileText, Handshake } from 'lucide-react';
import { daysBetween, formatCalendarDateShort } from '../game/calendar';
import { COMMITMENT_IMPACTS, commitmentImportance, commitmentOwner, presidentialCommitments,
  type Commitment, type CommitmentStatus } from '../game/commitments';
import { newsReferenceLabel } from '../game/news';
import type { GameState, NewsReference } from '../game/types';
import { CommitmentHeading, CommitmentLink, CommitmentTerms } from './CommitmentTerms';
import { Explain } from './Explain';

const importanceLabels = { menor: 'Menor', importante: 'Importante', estrategico: 'Estratégico' } as const;
const statusLabels: Record<CommitmentStatus, string> = {
  aceptado: 'Aceptado, pendiente de cumplir', ofrecido: 'Propuesta por aceptar', cumplido: 'Cumplido', incumplido: 'Incumplido', rechazado: 'Rechazado', 'sin efecto': 'Sin efecto',
};
const filters = [
  ['aceptado', 'Pendientes'], ['cumplido', 'Cumplidos'], ['incumplido', 'Incumplidos'], ['ofrecido', 'Propuestas'], ['todos', 'Todos'],
] as const;

function rank(row: Commitment) {
  return row.status === 'aceptado' ? 0 : row.status === 'ofrecido' ? 1 : 2;
}

function sortAgreements(a: Commitment, b: Commitment) {
  return rank(a) - rank(b) || (rank(a) === 2 ? (b.resolvedOn ?? b.date).localeCompare(a.resolvedOn ?? a.date) : a.deadline.localeCompare(b.deadline))
    || a.id.localeCompare(b.id);
}

const commitmentIcons = { aceptado: CalendarClock, ofrecido: FileText, cumplido: CircleCheck, incumplido: CircleX, rechazado: CircleX, 'sin efecto': CircleMinus };

function counterpart(state: GameState, row: Commitment) {
  const owner = commitmentOwner(row);
  const target: NewsReference = owner.kind === 'creditor' ? { kind: 'treasury-creditor', id: owner.id } : { kind: owner.kind, id: owner.id };
  const referenceLabel = newsReferenceLabel(state, target);
  const label = referenceLabel ?? state.civic.contacts.find(person => person.id === row.actorId)?.name ?? 'Contraparte del acuerdo';
  return { target, label, referenceLabel };
}

function deadlineText(row: Commitment) {
  const deadline = formatCalendarDateShort(row.deadline);
  return row.status === 'ofrecido' ? `Plazo propuesto hasta el ${deadline}` : `Fecha límite ${deadline}`;
}

function Terms({ state, row }: { state: GameState; row: Commitment }) {
  return <CommitmentTerms state={state} condition={row.condition} agreed={!!row.acceptedOn} topic={row.topic.summary} />;
}

export function AgreementCommitment({ state, row, onContinue }: { state: GameState; row: Commitment; onContinue: () => void }) {
  return <div className="proposal-agreement">
    <span className="commitment-note">{counterpart(state, row).label}</span>
    <CommitmentHeading state={state} condition={row.condition} fallback={row.topic.title} />
    <Terms state={state} row={row} />
    <small className="commitment-note">{deadlineText(row)}</small>
    <div className="proposal-agreement-actions">
      <button type="button" className="civic-action" onClick={onContinue}>Ver compromiso</button>
      <CommitmentLink state={state} condition={row.condition} confirmation />
    </div>
  </div>;
}

export function CompactCommitments({ state, rows, actions }: {
  state: GameState; rows: Commitment[]; actions?: (row: Commitment) => ReactNode;
}) {
  if (!rows.length) return <div className="personality-empty"><Handshake size={24} aria-hidden="true" />Sin compromisos registrados</div>;
  return <ul className="personality-records" aria-label="Compromisos con la Presidencia">{[...rows].sort(sortAgreements).map(row => {
    const Icon = commitmentIcons[row.status];
    const impact = COMMITMENT_IMPACTS[commitmentImportance(state, row)];
    const tone = row.status === 'cumplido' ? 'opinion-good' : row.status === 'incumplido' ? 'opinion-bad' : '';
    return <li key={row.id} className={`personality-agreement ${tone}`}>
      <Icon aria-hidden="true" size={19} />
      <div className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <div><CommitmentHeading state={state} condition={row.condition} fallback={row.topic.title} />
            <small>{counterpart(state, row).label}</small>
          </div>
          <Explain title={statusLabels[row.status]} content={<>
            {row.result && <span className="tooltip-copy">{row.result}</span>}
            <span className="tooltip-copy">{row.status === 'ofrecido' && 'El compromiso empieza al aceptar la propuesta. '}
              Cumplirlo mejora la relación en {impact.fulfilled} puntos sobre 100. Incumplirlo la reduce en {Math.abs(impact.missed)} puntos.
            </span>
          </>}><span className="personality-agreement-status">{statusLabels[row.status]}</span></Explain>
        </div>
        <Terms state={state} row={row} />
        <small>{row.resolvedOn ? `Resuelto el ${formatCalendarDateShort(row.resolvedOn)}` : deadlineText(row)}</small>
        <div className="personality-agreement-actions">
          {actions?.(row)}
          <CommitmentLink state={state} condition={row.condition} />
        </div>
      </div>
    </li>;
  })}</ul>;
}

export function CommitmentDetails({ state, row, onReference }: {
  state: GameState; row: Commitment; onReference?: (reference: NewsReference) => void;
}) {
  const { target, label, referenceLabel } = counterpart(state, row);
  const importance = commitmentImportance(state, row);
  const effect = COMMITMENT_IMPACTS[importance];
  const remaining = daysBetween(state.currentDate, row.deadline);
  const urgent = row.status === 'aceptado' && remaining >= 0 && remaining <= 2;
  const levels = row.condition.kind === 'allocation' && row.condition.baseline !== undefined ? row.condition.threshold - row.condition.baseline : undefined;
  const tone = row.status === 'cumplido' ? 'opinion-good' : row.status === 'incumplido' ? 'opinion-bad' : urgent ? 'text-mandate-accent' : 'text-mandate-muted';
  return <>
    <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <div className="grid"><CommitmentHeading state={state} condition={row.condition} fallback={row.topic.title} /></div>
      <span className={`text-xs font-semibold ${tone}`}>
        {urgent ? <><CalendarClock size={14} className="mr-1 inline" aria-hidden="true" />{remaining === 0 ? 'Vence hoy' : remaining === 1 ? 'Vence mañana' : 'Vence en 2 días'}</> : statusLabels[row.status]}
      </span>
    </div>
    <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-mandate-muted">
      {onReference && referenceLabel ? <button className="civic-link" type="button" onClick={() => onReference(target)}>{label}</button> : <span>{label}</span>}
      <span>· {row.visibility === 'publica' ? 'Público' : 'Reservado'}</span>
      <span>· <Explain title={`Compromiso ${importanceLabels[importance].toLowerCase()}`} content={<span className="tooltip-copy">
        {levels === undefined ? 'La importancia se determina al acordar la actuación.' : `El aumento acordado es de ${levels} niveles.`}
        {' '}El cumplimiento mejora la relación en {effect.fulfilled} puntos y el incumplimiento la reduce en {Math.abs(effect.missed)}. El efecto se atenúa a lo largo de {effect.days} días.
      </span>}>{importanceLabels[importance]}</Explain></span>
    </div>
    <div className="mt-2"><Terms state={state} row={row} /></div>
    <p className="mt-1 text-xs text-mandate-muted">
      {row.acceptedOn ? `Aceptado el ${formatCalendarDateShort(row.acceptedOn)}` : `Propuesto el ${formatCalendarDateShort(row.date)}`}
      {' · '}{deadlineText(row)}
      {row.resolvedOn && ` · Resuelto el ${formatCalendarDateShort(row.resolvedOn)}`}
    </p>
    {row.result && <p className="mt-1 text-xs text-mandate-light">{row.result}</p>}
    <div className="mt-1 flex justify-end"><CommitmentLink state={state} condition={row.condition} /></div>
  </>;
}

export function RelatedCommitments({ state, rows, onReference, actions, showEmpty = false }: {
  state: GameState; rows: Commitment[]; onReference?: (reference: NewsReference) => void; actions?: (row: Commitment) => ReactNode; showEmpty?: boolean;
}) {
  if (!rows.length && !showEmpty) return null;
  const listed = [...rows].sort(sortAgreements);
  const active = listed.filter(row => rank(row) < 2);
  const resolved = listed.filter(row => rank(row) === 2);
  const list = (items: Commitment[]) => <ul className="divide-y divide-mandate-border/60">{items.map(row => <li key={row.id} className="py-2">
    <CommitmentDetails state={state} row={row} onReference={onReference} />
    {rank(row) < 2 && actions?.(row)}
  </li>)}</ul>;
  return <section className="civic-panel my-2" aria-label="Compromisos con la Presidencia">
    <h3 className="flex items-center gap-2"><Handshake size={16} aria-hidden="true" /> Compromisos</h3>
    {!rows.length && <p className="civic-muted">Sin compromisos registrados.</p>}
    {list(active)}
    {!!resolved.length && <details className="mt-1"><summary className="cursor-pointer text-xs text-mandate-light">Compromisos resueltos ({resolved.length})</summary>{list(resolved)}</details>}
  </section>;
}

export function CommitmentsPanel({ state, onReference, focusId }: {
  state: GameState; onReference?: (reference: NewsReference) => void; focusId?: string;
}) {
  const agreements = presidentialCommitments(state);
  const focused = agreements.find(row => row.id === focusId);
  const status = focused?.status;
  const [filter, setFilter] = useState<(typeof filters)[number][0]>(() =>
    status && filters.some(([id]) => id === status) ? status as (typeof filters)[number][0] : focusId ? 'todos' : 'aceptado');
  const rowRef = useRef<HTMLLIElement>(null);
  useEffect(() => {
    rowRef.current?.scrollIntoView?.({ block: 'center' });
    rowRef.current?.focus({ preventScroll: true });
  }, [focusId]);
  // El compromiso puede resolverse mientras la ventana está abierta.
  const rows = agreements.filter(row => row.id === focusId || filter === 'todos' || row.status === filter).sort(sortAgreements);
  return <section className="civic-panel space-y-3" aria-label="Registro de compromisos" data-testid="presidential-commitments">
    <h3 className="flex items-center gap-2"><Handshake size={17} aria-hidden="true" /> Compromisos</h3>
    <nav className="audience-topics" aria-label="Filtrar compromisos">{filters.map(([id, name]) =>
      <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{name}</button>)}</nav>
    {rows.length ? <ul className="divide-y divide-mandate-border/60">{rows.map(row => <li key={row.id}
      ref={row.id === focusId ? rowRef : undefined} tabIndex={row.id === focusId ? -1 : undefined}
      className={row.id === focusId ? 'py-3 px-2 bg-mandate-accent/10 border-l-2 border-mandate-accent' : 'py-3'}>
      <CommitmentDetails state={state} row={row} onReference={onReference} />
    </li>)}</ul> : <p className="civic-muted">{filter === 'aceptado' ? 'No tienes compromisos pendientes.' : 'No hay registros en esta vista.'}</p>}
  </section>;
}
