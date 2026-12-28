import { CalendarDays, Landmark } from 'lucide-react';
import { addMonths, formatCalendarDateShort } from '../game/calendar';
import { agreementsWith } from '../game/diplomacy/agreements';
import { bilateralRelation } from '../game/diplomacy/relations';
import { foreignMissions, missionCountries, operationalPosts } from '../game/diplomacy/service';
import type { ForeignMission } from '../game/diplomacy/types';
import { foreignExecutive } from '../game/foreignLeaders';
import { CONTINENTS } from '../game/geography';
import type { GameState, NewsReference } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { InternationalAgreement } from './InternationalAgreement';
import './foreignAffairs.css';

const missionStatus = { completada: 'Completada', interrumpida: 'Interrumpida', cancelada: 'Cancelada' };

export function foreignMissionDestination(state: GameState, target: ForeignMission['target']) {
  if ('neighbors' in target) return 'Países vecinos';
  return 'country' in target ? state.nations[target.country]?.name ?? 'País de destino'
    : CONTINENTS.find(continent => continent.id === target.continent)?.name ?? 'Países del destino';
}

export function MissionReading({ state, mission }: { state: GameState; mission: ForeignMission }) {
  const { label, detail } = foreignMissions[mission.kind];
  const person = state.civic.contacts.find(row => row.id === mission.personId);
  return <div>
    <strong>{label} · {foreignMissionDestination(state, mission.target)}</strong>
    <p>{person?.name} · {mission.closed ? missionStatus[mission.closed.reason] : 'En curso'}</p>
    <Explain title="Avance del encargo" content={`${detail} El encargo se inició el ${formatCalendarDateShort(mission.assignedOn)} con una previsión de ${mission.months} meses. El ritmo depende de los fondos, la representación, la labor del enviado y la receptividad de cada destino. Se reparte el trabajo entre todos los países incluidos.`}>
      <span>{quantity(mission.progress * 100, 0)} % del encargo</span>
    </Explain>{' · '}
    <Explain title="Efecto sobre la relación" content="Suma los puntos que esta misión ha añadido o restado a la relación bilateral durante el encargo. En un destino regional, suma los cambios de todos los países incluidos.">
      <span>{mission.impact > 0 ? '+' : ''}{quantity(mission.impact, 2)} puntos de relación</span>
    </Explain>
  </div>;
}

export function ForeignRepresentation({ state, nationId }: { state: GameState; nationId: string }) {
  const post = state.exterior?.posts[nationId];
  if (!post) return <p className="civic-muted">No hay embajada ni consulados propios en este país.</p>;
  const status = post.recall === 'retirada' ? 'Representación retirada' : post.recall === 'consultas' ? 'Representación en consultas' : 'Representación en servicio';
  const actual = operationalPosts(state, nationId);
  return <div className="foreign-representation">
    <Landmark size={20} aria-hidden="true" />
    <div><strong>{status}</strong>
      <p>{post.embassy ? 'Una embajada' : 'Sin embajada'} · {post.consulates === 1 ? 'Un consulado' : `${post.consulates} consulados`}</p>
      <Explain title="Capacidad de la representación" content={`La embajada dispone de ${post.embassy} unidades de capacidad instalada y los consulados suman ${post.consularCapacity}. Las ampliaciones aportan cada vez menos. La dotación de personal, el estado de las instalaciones y los fondos de mantenimiento determinan cuánto puede funcionar. Una retirada suspende su actividad y las consultas la reducen.`}>
        <span>{quantity(actual * 100, 1)} % de capacidad operativa respecto al máximo de referencia</span>
      </Explain>
    </div>
  </div>;
}

export function CountryDiplomacy({ state, nationId, focusAgreement, onSchedule, onReference }: {
  state: GameState; nationId: string; focusAgreement?: string;
  onSchedule?: (id: string) => void; onReference?: (reference: NewsReference) => void;
}) {
  if (bilateralRelation(state, nationId) === undefined) return null;
  const leader = foreignExecutive(state.civic, nationId)?.person;
  const visible = agreementsWith(state, nationId).filter(deal => deal.id === focusAgreement || deal.accepted && !deal.cancelled && deal.end > state.currentDate);
  const recent = state.exchange?.relationChanges?.[nationId]?.filter(change => change.date >= addMonths(state.currentDate, -6)) ?? [];
  const missions = state.exterior?.missions.filter(mission => !mission.closed && missionCountries(state, mission.target).includes(nationId)) ?? [];
  return <section className="civic-panel foreign-country">
    <h3>Diplomacia y acuerdos</h3>
    <ForeignRepresentation state={state} nationId={nationId} />
    {!!recent.length && <details className="foreign-recent">
      <summary>Qué ha cambiado en la relación</summary>
      <ul>{recent.slice().reverse().map((change, index) => <li key={index}>
        {change.since ? `${formatCalendarDateShort(change.since)} a ` : ''}{formatCalendarDateShort(change.date)} · {change.reason} ({change.points > 0 ? '+' : ''}{quantity(change.points, 2)} puntos)
      </li>)}</ul>
    </details>}
    {missions.map(mission => <MissionReading key={mission.id} state={state} mission={mission} />)}
    {visible.length ? visible.map(deal => <InternationalAgreement key={deal.id} state={state} deal={deal} focused={focusAgreement === deal.id}
      onSchedule={onSchedule} onReference={onReference} />) : <p className="civic-muted">No hay acuerdos vigentes ni pendientes de entrar en vigor.</p>}
    <div className="foreign-links">
      {onReference && <button className="civic-link" type="button" onClick={() =>
        onReference({ kind: 'ministry-tab', id: `exteriores/diplomacia/${nationId}` })}>Ver las actuaciones disponibles para este país</button>}
      {leader && onSchedule && <button className="civic-link" type="button" onClick={() => onSchedule(leader.id)}>
        <CalendarDays size={15} /> Solicitar reunión con {leader.name}
      </button>}
    </div>
  </section>;
}
