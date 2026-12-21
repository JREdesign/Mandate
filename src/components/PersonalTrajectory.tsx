import { formatCalendarDateShort } from '../game/calendar';
import { governmentTermEnd } from '../game/constitution/rules';
import type { GameState } from '../game/types';
import { Explain } from './Explain';

export function PersonalTrajectory({ state }: { state: GameState }) {
  const constitution = state.constitution;
  const playerId = constitution.playerPersonId;
  const terms = constitution.governmentTerms.filter(row => row.personId === playerId);
  const heads = [...constitution.pastHeadsOfState, ...(constitution.headOfState ? [{ ...constitution.headOfState, endedOn: undefined }] : [])]
    .filter(row => row.personId === playerId);
  const expiry = governmentTermEnd(state);
  return <section className="appointment-form" aria-label="Mandatos">
    <h3>Mandatos y responsabilidades</h3>
    {terms.length + heads.length === 0 ? <p className="civic-muted">La partida todavía no registra mandatos para tu personaje.</p> :
      <ol className="personal-trajectory">{[
        ...terms.map(row => ({ ...row, label: row.interim ? 'Jefatura del Gobierno en funciones' : 'Jefatura del Gobierno',
          end: row.endedOn ?? (expiry && expiry <= state.currentDate ? expiry : undefined) })),
        ...heads.map(row => ({ ...row, label: 'Jefatura del Estado', end: row.endedOn })),
      ].sort((a, b) => b.since.localeCompare(a.since)).map(row => <li key={row.label + '/' + row.since}>
        <strong>{row.label}</strong><Explain title="Periodo de ejercicio" content={<span className="tooltip-copy">
          Fechas conservadas en el historial constitucional de mandatos de la partida.
        </span>}><span>{formatCalendarDateShort(row.since)} · {row.end ? formatCalendarDateShort(row.end) : 'En ejercicio'}</span></Explain>
      </li>)}</ol>}
  </section>;
}
