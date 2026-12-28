import { relationPresentation } from '../game/diplomacy/relations';
import { formatCalendarDateShort } from '../game/calendar';
import type { GameState } from '../game/types';
import { Explain } from './Explain';

const signedPoints = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'always' });

export function DiplomaticRelation({ state, nationId }: { state: GameState; nationId: string }) {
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
    <span data-testid="diplomatic-relation" className="inline-flex flex-wrap items-baseline gap-x-2 border-l-4 bg-white/5 px-2.5 py-1.5"
      style={{ borderColor: reading.color }}>
      <span className="civic-muted">Relación diplomática</span><strong>{reading.value}/100</strong>
      <span>{reading.label}{reading.alliance ? ' · Aliado' : ''}</span>
    </span>
  </Explain>;
}
