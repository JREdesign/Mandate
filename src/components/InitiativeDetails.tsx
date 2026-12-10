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
  const { action } = entry;
  const actionLabel = action.kind === 'reference' ? 'Consultar expediente' : action.kind === 'power-balance' ? 'Abrir balance eléctrico'
    : action.kind === 'site-planning' ? 'Planificar emplazamiento' : 'Evaluar actuación';
  return <section className="initiative-summary" aria-label="Seguimiento de la iniciativa">
    {full && <>
      <h3>{entry.title}</h3>
      <p>{entry.actor.name} · {entry.actor.post} · {formatCalendarDateShort(entry.date)}</p>
      <p>{entry.summary}</p>
    </>}
    <p className="civic-muted">Estado: {entry.status}{entry.priority >= 74 ? ' · Prioridad alta' : ''}{full ? ' · Tono ' + entry.tone : ''}</p>
    {!!entry.facts.length && <dl className="initiative-facts">{entry.facts.map(fact => <div key={fact.label}>
      <dt>{fact.label}</dt><dd>{number.format(fact.value)} {fact.unit}</dd>
    </div>)}</dl>}
    {entry.reason && <p>{entry.reason}</p>}
    {full && <div className="private-references">
      {entry.references.map(ref => {
        const label = newsReferenceLabel(state, ref);
        return label && <button type="button" className="civic-link" key={ref.kind + ':' + ref.id}
          onClick={() => onReference(ref)}>{label}</button>;
      })}
    </div>}
    {active && <div className="private-references">
      {(action.kind !== 'reference' || newsReferenceLabel(state, action.reference)) &&
        <button type="button" className="civic-primary" onClick={() => onInitiativeAction(entry)}>{actionLabel}</button>}
      {entry.objective.kind === 'power' && action.kind !== 'power-balance' &&
        <button type="button" className="civic-link" onClick={() => onInitiativeAction({ ...entry, action: { kind: 'power-balance' } })}>Balance eléctrico</button>}
      <button type="button" className="civic-link" onClick={() => onRejectInitiative(entry.id)}>Rechazar iniciativa</button>
    </div>}
    {full && entry.history.length > 1 && <details>
      <summary>Historial de seguimiento</summary>
      <ul>{entry.history.map(({ date, status }, index) => <li key={date + index}>{formatCalendarDateShort(date)} · {status}</li>)}</ul>
    </details>}
  </section>;
}
