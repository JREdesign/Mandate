import { useState } from 'react';
import { canRequestAppointmentWith } from '../game/appointments';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { missionReadingPlan } from '../game/diplomacy/planning';
import { activeForeignEnvoys, assignForeignMission, cancelForeignMission, foreignMissionProblem, foreignMissions, missionCountries,
  releaseForeignEnvoy, selectableForeignCandidate } from '../game/diplomacy/service';
import type { ForeignMission, ForeignMissionKind, ForeignMissionTarget } from '../game/diplomacy/types';
import { CONTINENTS } from '../game/geography';
import { knownPersonalityStats } from '../game/personality';
import type { GameState, Nation, PoliticalContact } from '../game/types';
import { ContactCard } from './ContactCard';
import { CountryChoice } from './CountryChoice';
import { ForeignCandidates, ProfessionalCompetence } from './ForeignCandidates';
import { MissionOutlook, MissionReading } from './ForeignMissionReading';
import type { FinanceUpdate } from './PublicFinance';

type Props = {
  state: GameState; country: string; countries: Nation[]; update?: FinanceUpdate;
  onMeet: (id: string) => void; onSchedule: (id: string) => void;
};

function missionTarget(value: string): ForeignMissionTarget {
  if (value === 'neighbors') return { neighbors: true };
  if (value.startsWith('continente/')) return { continent: value.slice('continente/'.length) };
  return { country: value };
}

function targetId(target: ForeignMissionTarget) {
  if ('neighbors' in target) return 'neighbors';
  return 'country' in target ? target.country : `continente/${target.continent}`;
}

function MissionOrder({ state, person, mission, country, countries, update, close }: Pick<Props, 'state' | 'country' | 'countries' | 'update'> & {
  person: PoliticalContact; mission?: ForeignMission; close: () => void;
}) {
  const [destination, setDestination] = useState(mission ? targetId(mission.target) : country);
  const [kind, setKind] = useState<ForeignMissionKind>(mission?.kind ?? 'acercamiento');
  const [months, setMonths] = useState(mission?.months ?? 6);
  const target = missionTarget(destination);
  const problem = foreignMissionProblem(state, person.id, kind, target, months);
  const concurrent = state.exterior!.missions.filter(row => !row.closed).length + Number(!mission);
  const forecast = missionReadingPlan(state, kind, target, concurrent, months, knownPersonalityStats(state, person).competence);
  const groupOptions = [{ id: 'neighbors', label: 'Países vecinos', group: 'Grupos de destinos' },
    ...CONTINENTS.map(continent => ({ id: `continente/${continent.id}`, label: continent.name, group: 'Grupos de destinos' }))]
    .filter(option => missionCountries(state, missionTarget(option.id)).length > 0);
  return <div className="foreign-mission-order" aria-label={`Encargo para ${person.name}`}>
    <h5>{mission ? 'Sustituir el encargo de' : 'Preparar un encargo para'} {person.name}</h5>
    <div className="foreign-fields">
      <label className="foreign-field">Objetivo<select value={kind} onChange={event => setKind(event.currentTarget.value as ForeignMissionKind)}>
        {(Object.keys(foreignMissions) as ForeignMissionKind[]).map(id => <option key={id} value={id}>{foreignMissions[id].label}</option>)}
      </select></label>
      <CountryChoice label="Destino de la misión" countries={countries} value={destination} onChange={setDestination} extra={groupOptions} />
      <label className="foreign-field">Plazo previsto<select value={months} onChange={event => setMonths(Number(event.currentTarget.value))}>
        {[3, 6, 12].map(value => <option key={value} value={value}>{value} meses</option>)}
      </select></label>
    </div>
    <p>{foreignMissions[kind].detail}</p>
    <MissionOutlook plan={forecast} maxMonths={months * 2} />
    {mission && <p>Al confirmar, la misión actual quedará interrumpida. Su trabajo pasará al historial de {person.name}.</p>}
    {problem && <p className="civic-muted">{problem}</p>}
    <div className="foreign-links">
      <button type="button" className="treasury-action" onClick={close}>Descartar borrador</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!update || !!problem}
        onClick={() => { update?.(current => assignForeignMission(current, person.id, kind, target, months)); close(); }}>
        {mission ? 'Sustituir misión' : 'Asignar misión'}
      </button>
    </div>
  </div>;
}

function DiplomatDetail({ state, person, country, countries, update, onMeet, onSchedule }: Props & { person: PoliticalContact }) {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<'cancel' | 'release'>();
  const own = state.exterior!.missions.filter(row => row.personId === person.id);
  const current = own.find(row => !row.closed);
  const past = own.filter(row => row.closed).reverse();
  const writable = !!update && canTakeDirectExecutiveDecision(state);
  const available = selectableForeignCandidate(person);
  return <section className="foreign-diplomat-detail" aria-label={`Encargos de ${person.name}`}>
    <h4>{person.name}</h4>
    <p>{!available ? 'No está disponible para dirigir encargos.' : current ? 'Está dirigiendo una misión.' : 'Puede recibir un nuevo encargo.'}</p>
    <ProfessionalCompetence state={state} person={person} />
    {current && <MissionReading state={state} mission={current} />}
    <div className="foreign-links">
      <button type="button" className="civic-link" onClick={() => onMeet(person.id)}>Abrir su ficha personal</button>
      {canRequestAppointmentWith(state, person) && <button type="button" className="civic-link" onClick={() => onSchedule(person.id)}>Solicitar reunión</button>}
      {writable && available && !editing && <button type="button" className="treasury-action" onClick={() => { setEditing(true); setConfirm(undefined); }}>
        {current ? 'Preparar una sustitución de misión' : 'Preparar misión'}
      </button>}
      {writable && current && <button type="button" className="civic-link" onClick={() => { setConfirm('cancel'); setEditing(false); }}>Cancelar misión</button>}
      {writable && <button type="button" className="civic-link" onClick={() => { setConfirm('release'); setEditing(false); }}>Relevar</button>}
    </div>
    {editing && <MissionOrder state={state} person={person} mission={current} country={country} countries={countries} update={update} close={() => setEditing(false)} />}
    {confirm && <div className="foreign-confirmation">
      <p>{confirm === 'cancel' ? `Se cancelará el encargo de ${person.name}. Su trabajo constará en el historial.`
        : `${person.name} dejará libre su plaza.${current ? ' Su misión quedará interrumpida y se conservarán sus resultados.' : ''}`}</p>
      <button type="button" className="treasury-action" onClick={() => setConfirm(undefined)}>Volver</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!writable || confirm === 'cancel' && !current} onClick={() => {
        update?.(currentState => confirm === 'release' ? releaseForeignEnvoy(currentState, person.id)
          : current ? cancelForeignMission(currentState, current.id) : currentState);
        setConfirm(undefined);
      }}>{confirm === 'release' ? 'Confirmar relevo' : 'Confirmar cancelación'}</button>
    </div>}
    {!!past.length && <details className="foreign-recent"><summary>Historial de encargos de {person.name}</summary>
      <ul>{past.map(mission => <li key={mission.id}><MissionReading state={state} mission={mission} /></li>)}</ul>
    </details>}
  </section>;
}

export function ForeignDiplomats(props: Props) {
  const { state, onMeet, update } = props;
  const [personId, select] = useState<string>();
  const people = activeForeignEnvoys(state);
  const selected = people.find(person => person.id === personId);
  const past = state.exterior!.missions.filter(row => row.closed && !people.some(person => person.id === row.personId));
  return <section className="transport-section foreign-section" aria-label="Diplomáticos del Servicio Exterior">
    <h3>Diplomáticos del Servicio Exterior</h3>
    <p>Elige a una persona para examinar sus encargos y darle instrucciones.</p>
    <div className="foreign-envoys">{people.map(person => {
      const active = state.exterior!.missions.some(row => row.personId === person.id && !row.closed);
      return <article key={person.id} data-selected={person.id === selected?.id}>
        <ContactCard state={state} contact={person} onMeet={select} onProfile={onMeet}
          selecting selected={person.id === selected?.id}
          note={!selectableForeignCandidate(person) ? 'No disponible' : active ? 'Con una misión en curso' : 'Disponible'} />
      </article>;
    })}</div>
    {selected && <DiplomatDetail key={selected.id} {...props} person={selected} />}
    {!people.length && <p>No hay diplomáticos disponibles para recibir encargos. Puedes consultar las candidaturas del servicio.</p>}
    <ForeignCandidates state={state} update={update} onMeet={onMeet} />
    {!!past.length && <details className="foreign-recent"><summary>Informes de anteriores diplomáticos</summary>
      <ul>{past.slice().reverse().map(mission => <li key={mission.id}><MissionReading state={state} mission={mission} /></li>)}</ul>
    </details>}
  </section>;
}
