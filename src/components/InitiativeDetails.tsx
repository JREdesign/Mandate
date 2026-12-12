import { formatCalendarDateShort } from '../game/calendar';
import { activeInitiative } from '../game/initiatives';
import type { Initiative } from '../game/initiativeTypes';
import { newsReferenceLabel } from '../game/news';
import type { GameState, NewsReference } from '../game/types';

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
export interface InitiativeActions {
  onInitiativeAction(entry: Initiative): void;
  onRejectInitiative(id: string): void;
}

export function InitiativeDetails({ state, entry, full = false, onReference, onInitiativeAction, onRejectInitiative }: InitiativeActions & {
  state: GameState; entry: Initiative; full?: boolean; onReference(reference: NewsReference): void;
}) {
  const active = activeInitiative(entry);
  const latest = entry.current ?? entry;
  const { action } = latest;
  const recommendation = active && !entry.unavailable;
  const showOriginal = full && (entry.current || entry.unavailable || !active);
  const actionLabel = action.kind === 'reference' ? 'Consultar expediente' : action.kind === 'power-balance' ? 'Abrir balance eléctrico'
    : action.kind === 'site-planning' ? 'Planificar emplazamiento' : 'Evaluar actuación';
  return <section className="initiative-summary" aria-label="Seguimiento de la iniciativa">
    <p className="civic-muted">{entry.status} · Revisión del {formatCalendarDateShort(entry.lastReviewed)}{recommendation && latest.priority >= 74 ? ' · Prioridad alta' : ''}</p>
    {recommendation && <>
      <h3>Recomendación vigente · {latest.title}</h3>
      <p>{latest.actor.name} · {latest.actor.post}</p>
      <p>{latest.summary}</p>
    </>}
    {active && entry.unavailable && <p>En seguimiento sin nueva propuesta del responsable. La recomendación anterior queda en suspenso.</p>}
    {showOriginal && <details>
      <summary>Propuesta original · {formatCalendarDateShort(entry.date)}</summary>
      <p>{entry.actor.name} · {entry.actor.post} · {entry.tone} · Prioridad {number.format(entry.priority)}</p>
      <strong>{entry.title}</strong><p>{entry.summary}</p>
      {entry.facts.map(f => <p key={f.label}>{f.label} · {number.format(f.value)} {f.unit}</p>)}
    </details>}
    {!!entry.changes?.length && <details>
      <summary>Evolución de la evaluación</summary>
      {entry.changes.slice().reverse().map(c => <p key={c.date}><strong>{formatCalendarDateShort(c.date)} · {c.actor.name} · {c.title}</strong> {c.summary} {c.facts.map(f => f.label + ' ' + number.format(f.value) + ' ' + f.unit).join(' · ')}</p>)}
    </details>}
    {recommendation && !!latest.facts.length && <dl className="initiative-facts">{latest.facts.map(fact => <div key={fact.label}>
      <dt>{fact.label}</dt><dd>{number.format(fact.value)} {fact.unit}</dd>
    </div>)}</dl>}
    {entry.reason && <p>{entry.reason}</p>}
    {full && <div className="private-references">
      {latest.references.map(ref => {
        const label = newsReferenceLabel(state, ref);
        return label && <button type="button" className="civic-link" key={ref.kind + ':' + ref.id}
          onClick={() => onReference(ref)}>{label}</button>;
      })}
    </div>}
    {active && <div className="private-references">
      {recommendation && (action.kind !== 'reference' || newsReferenceLabel(state, action.reference)) &&
        <button type="button" className="civic-primary" onClick={() => onInitiativeAction({ ...entry, action })}>{actionLabel}</button>}
      {recommendation && entry.objective.kind === 'power' && action.kind !== 'power-balance' &&
        <button type="button" className="civic-link" onClick={() => onInitiativeAction({ ...entry, action: { kind: 'power-balance' } })}>Balance eléctrico</button>}
      <button type="button" className="civic-link" onClick={() => onRejectInitiative(entry.id)}>Rechazar iniciativa</button>
    </div>}
    {full && entry.history.length > 1 && <details>
      <summary>Historial de seguimiento</summary>
      <ul>{entry.history.map(({ date, status }, index) => <li key={date + index}>{formatCalendarDateShort(date)} · {status}</li>)}</ul>
    </details>}
  </section>;
}
