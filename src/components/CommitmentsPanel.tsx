import { useState, type ReactNode } from 'react';
import { ArrowUpRight, CalendarClock, CircleCheck, CircleMinus, CircleX, FileText, Handshake } from 'lucide-react';
import { levelFactor } from '../game/budgetLevels';
import { daysBetween, formatCalendarDateShort } from '../game/calendar';
import { LAW_BY_ID } from '../game/civicData';
import { COMMITMENT_IMPACTS, commitmentImportance, commitmentOwner, minimumCommitmentPayment, presidentialCommitments,
  type Commitment, type CommitmentStatus } from '../game/commitments';
import { getMinistryTitle } from '../game/ministries';
import { newsReferenceLabel } from '../game/news';
import type { GameState, NewsReference } from '../game/types';
import { Explain } from './Explain';

const importanceLabels = { menor: 'Menor', importante: 'Importante', estrategico: 'Estratégico' } as const;
const statusLabels: Record<CommitmentStatus, string> = {
  aceptado: 'Pendiente', ofrecido: 'Propuesta', cumplido: 'Cumplido', incumplido: 'Incumplido', rechazado: 'Rechazado', 'sin efecto': 'Sin efecto',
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

export function CompactCommitments({ state, rows, onReference, actions }: {
  state: GameState; rows: Commitment[]; onReference?: (reference: NewsReference) => void; actions?: (row: Commitment) => ReactNode;
}) {
  if (!rows.length) return <div className="personality-empty"><Handshake size={24} aria-hidden="true" />Sin compromisos registrados</div>;
  return <ul className="personality-records" aria-label="Compromisos con la Presidencia">{[...rows].sort(sortAgreements).map(row => {
    const Icon = commitmentIcons[row.status];
    const date = row.resolvedOn ?? row.deadline;
    const reference = row.topic.references.find(ref => newsReferenceLabel(state, ref));
    const condition = row.condition;
    const impact = COMMITMENT_IMPACTS[commitmentImportance(state, row)];
    const tone = row.status === 'cumplido' ? 'opinion-good' : row.status === 'incumplido' ? 'opinion-bad' : '';
    return <li key={row.id} className={`personality-agreement ${tone}`}>
      <Icon aria-hidden="true" size={19} /><div>
        <strong>{row.topic.title}</strong>
        <small>{row.status === 'ofrecido' ? 'Oferta a Presidencia' : 'Tu compromiso'} · {row.resolvedOn ? '' : 'Vence '}{formatCalendarDateShort(date)}</small>
      </div>
      <Explain title={statusLabels[row.status]} content={<>
        <span className="tooltip-copy">{row.result ?? (condition.kind === 'allocation'
          ? `Nivel acordado ${condition.threshold}. Un cierre debe acreditar el pago mínimo del ${Math.round(minimumCommitmentPayment(condition.threshold) * 100)} % de la dotación ordinaria.`
          : 'El expediente debe aprobarse antes del plazo registrado.')}</span>
        {(row.status === 'aceptado' || row.status === 'ofrecido') && <span className="tooltip-copy">
          Cumplir aporta +{impact.fulfilled} pp a la relación. Incumplir resta {Math.abs(impact.missed)} pp.
        </span>}
      </>}><span className="personality-agreement-status">{statusLabels[row.status]}</span></Explain>
      <div className="personality-agreement-actions">
        {actions?.(row)}
        {reference && onReference && <button className="civic-action" type="button" onClick={() => onReference(reference)} title="Abrir la actuación del compromiso">
          Actuación <ArrowUpRight size={14} aria-hidden="true" />
        </button>}
      </div>
    </li>;
  })}</ul>;
}

export function CommitmentDetails({ state, row, onReference }: {
  state: GameState; row: Commitment; onReference?: (reference: NewsReference) => void;
}) {
  const owner = commitmentOwner(row);
  const target: NewsReference = owner.kind === 'creditor' ? { kind: 'person', id: row.actorId } : { kind: owner.kind, id: owner.id };
  const label = newsReferenceLabel(state, target) ?? state.civic.contacts.find(person => person.id === row.actorId)?.name ?? 'Contraparte del acuerdo';
  const importance = commitmentImportance(state, row);
  const effect = COMMITMENT_IMPACTS[importance];
  const remaining = daysBetween(state.currentDate, row.deadline);
  const urgent = row.status === 'aceptado' && remaining >= 0 && remaining <= 2;
  const condition = row.condition;
  const levels = condition.kind === 'allocation' ? condition.threshold - (condition.baseline ?? condition.threshold - 5) : undefined;
  const tone = row.status === 'cumplido' ? 'opinion-good' : row.status === 'incumplido' ? 'opinion-bad' : urgent ? 'text-mandate-accent' : 'text-mandate-muted';
  return <>
    <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
      <strong className="text-mandate-text">{row.topic.title}</strong>
      <span className={`text-xs font-semibold ${tone}`}>
        {urgent ? <><CalendarClock size={14} className="mr-1 inline" aria-hidden="true" />{remaining === 0 ? 'Vence hoy' : remaining === 1 ? 'Vence mañana' : 'Vence en 2 días'}</> : statusLabels[row.status]}
      </span>
    </div>
    <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-mandate-muted">
      {onReference && newsReferenceLabel(state, target) ? <button className="civic-link" type="button" onClick={() => onReference(target)}>{label}</button> : <span>{label}</span>}
      <span>· {getMinistryTitle(row.topic.ministryId)}</span>
      <span>· {row.visibility === 'publica' ? 'Público' : 'Reservado'}</span>
      <span>· <Explain title={`Compromiso ${importanceLabels[importance].toLowerCase()}`} content={<span className="tooltip-copy">
        {levels === undefined ? 'La importancia depende del expediente, la prioridad y los intereses de la contraparte.' : `La asignación acordada aumenta ${levels} niveles internos.`}
        {' '}Cumplir aporta +{effect.fulfilled} pp e incumplir resta {Math.abs(effect.missed)} pp a la relación. El efecto se atenúa a lo largo de {effect.days} días.
      </span>}>{importanceLabels[importance]}</Explain></span>
    </div>
    <p className="mt-1 text-xs text-mandate-light">{condition.kind === 'allocation'
      ? <Explain title="Condición presupuestaria" content={<span className="tooltip-copy">
        El cierre debe acreditar el nivel {condition.threshold} de asignación ({Math.round(levelFactor(condition.threshold) * 100)} % de la referencia ordinaria)
        y un pago de al menos el {Math.round(minimumCommitmentPayment(condition.threshold) * 100)} % de esa referencia.
      </span>}>{condition.label}</Explain> : `Aprobar el expediente de ${LAW_BY_ID[condition.lawId]?.title ?? row.topic.title}.`}</p>
    <p className="mt-1 text-xs text-mandate-muted">
      {row.acceptedOn ? `Adquirido el ${formatCalendarDateShort(row.acceptedOn)}` : `Registrado el ${formatCalendarDateShort(row.date)}`}
      {' · '}Fecha límite {formatCalendarDateShort(row.deadline)}
      {row.resolvedOn && ` · Resuelto el ${formatCalendarDateShort(row.resolvedOn)}`}
    </p>
    {row.result && <p className="mt-1 text-xs text-mandate-light">{row.result}</p>}
  </>;
}

export function RelatedCommitments({ state, rows, onReference, actions }: {
  state: GameState; rows: Commitment[]; onReference?: (reference: NewsReference) => void; actions?: (row: Commitment) => ReactNode;
}) {
  if (!rows.length) return null;
  const listed = [...rows].sort(sortAgreements);
  const active = listed.filter(row => rank(row) < 2);
  const resolved = listed.filter(row => rank(row) === 2);
  const list = (items: Commitment[]) => <ul className="divide-y divide-mandate-border/60">{items.map(row => <li key={row.id} className="py-2">
    <CommitmentDetails state={state} row={row} onReference={onReference} />
    {rank(row) < 2 && actions?.(row)}
  </li>)}</ul>;
  return <section className="civic-panel my-2" aria-label="Compromisos con la Presidencia">
    <h3 className="flex items-center gap-2"><Handshake size={16} aria-hidden="true" /> Compromisos con la Presidencia</h3>
    {list(active)}
    {!!resolved.length && <details className="mt-1"><summary className="cursor-pointer text-xs text-mandate-light">Compromisos resueltos ({resolved.length})</summary>{list(resolved)}</details>}
  </section>;
}

export function CommitmentsPanel({ state, onReference }: { state: GameState; onReference?: (reference: NewsReference) => void }) {
  const [filter, setFilter] = useState<(typeof filters)[number][0]>('aceptado');
  const rows = presidentialCommitments(state).filter(row => filter === 'todos' || row.status === filter).sort(sortAgreements);
  return <section className="civic-panel space-y-3" aria-label="Registro de compromisos" data-testid="presidential-commitments">
    <h3 className="flex items-center gap-2"><Handshake size={17} aria-hidden="true" /> Compromisos</h3>
    <nav className="audience-topics" aria-label="Filtrar compromisos">{filters.map(([id, name]) =>
      <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{name}</button>)}</nav>
    {rows.length ? <ul className="divide-y divide-mandate-border/60">{rows.map(row => <li key={row.id} className="py-3">
      <CommitmentDetails state={state} row={row} onReference={onReference} />
    </li>)}</ul> : <p className="civic-muted">{filter === 'aceptado' ? 'No tienes compromisos pendientes.' : 'No hay registros en esta vista.'}</p>}
  </section>;
}
