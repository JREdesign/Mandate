import { Handshake } from 'lucide-react';
import { relationPresentation } from '../game/diplomacy/relations';
import { formatCalendarDateShort } from '../game/calendar';
import type { GameState } from '../game/types';
import { Explain } from './Explain';

const signedPoints = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'always' });

export function DiplomaticAlly() {
  return <span className="foreign-score-ally"><Handshake size={15} aria-hidden="true" />País aliado</span>;
}

export function DiplomaticRelation({ state, nationId, prominent = false, showAlliance = true }: {
  state: GameState; nationId: string; prominent?: boolean; showAlliance?: boolean;
}) {
  const reading = relationPresentation(state, nationId);
  if (!reading) return <p className="civic-muted">Relación diplomática sin datos</p>;
  const recent = state.exchange?.relationChanges?.[nationId]?.slice(-3).reverse();
  return <Explain title="Relación diplomática" content={<>
    <span className="tooltip-copy">Mide la relación entre los dos Estados a fecha de {formatCalendarDateShort(state.currentDate)}. Un 50 indica un trato neutral. Esta relación influye en la cooperación y en el acceso al comercio.</span>
    {reading.alliance && <span className="tooltip-copy">{reading.alliance.reason}</span>}
    {!!recent?.length && <ul>{recent.map((change, index) => <li key={`${change.date}/${index}`}>
      {change.since ? `${formatCalendarDateShort(change.since)} a ` : ''}{formatCalendarDateShort(change.date)} · {change.reason} ({signedPoints.format(change.points)} puntos)
    </li>)}</ul>}
  </>}>
    <span data-testid="diplomatic-relation" className={prominent ? 'foreign-score foreign-score-prominent' : 'foreign-score'}>
      <span className="foreign-score-caption">Relación diplomática</span>
      <span className="foreign-score-number" style={{ color: reading.color }}><strong>{reading.value}</strong><small>/100</small></span>
      <span className="foreign-score-status">{reading.label}</span>
      {showAlliance && reading.alliance && <DiplomaticAlly />}
    </span>
  </Explain>;
}
