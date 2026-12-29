import { useState } from 'react';
import { Briefcase, UsersRound } from 'lucide-react';
import { canRequestAppointmentWith } from '../game/appointments';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { missionReadingPlan } from '../game/diplomacy/planning';
import { activeForeignEnvoys, assignForeignMission, authorizedEnvoys, cancelForeignMission, foreignMissionProblem, foreignMissions, missionCountries,
  releaseForeignEnvoy, selectableForeignCandidate } from '../game/diplomacy/service';
import type { ForeignMission, ForeignMissionKind, ForeignMissionTarget } from '../game/diplomacy/types';
import { CONTINENTS } from '../game/geography';
import { knownPersonalityStats } from '../game/personality';
import type { GameState, Nation, NewsReference, PoliticalContact } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { CountryChoice } from './CountryChoice';
import { ForeignCandidates, ProfessionalCompetence, StaffRelationship } from './ForeignCandidates';
import { Explain } from './Explain';
import { MissionDestination, MissionOutlook, MissionReading } from './ForeignMissionReading';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';

type Props = {
  state: GameState; country: string; countries: Nation[]; update?: FinanceUpdate;
  onMeet: (id: string) => void; onSchedule: (id: string) => void; onReference?: (reference: NewsReference) => void;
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
    <h3>{mission ? 'Sustituir la misión' : 'Nuevo encargo'}</h3>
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

function DiplomatDetail({ state, person, country, countries, update, onMeet, onSchedule, onReference, onClose, suspended }: Props & {
  person: PoliticalContact; onClose: () => void; suspended: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState<'cancel' | 'release'>();
  const own = state.exterior!.missions.filter(row => row.personId === person.id);
  const current = own.find(row => !row.closed);
  const past = own.filter(row => row.closed).reverse();
  const writable = !!update && canTakeDirectExecutiveDecision(state);
  const available = selectableForeignCandidate(person);
  return <TreasuryDialog title={person.name} subtitle="Diplomáticos del Servicio Exterior" icon={Briefcase} className="foreign-context-window"
    closeLabel="Cerrar gestión del diplomático" onClose={onClose} suspended={suspended}>
    <div className="foreign-diplomat-detail">
      <div className="foreign-diplomat-identity">
        <PersonalityPortraitButton className="foreign-staff-portrait" state={state} person={person} onOpen={onMeet} />
        <div>
          <strong>{!available ? 'No disponible para nuevos encargos' : current ? 'Misión en curso' : 'Disponible para una misión'}</strong>
          <StaffRelationship state={state} person={person} />
          <ProfessionalCompetence state={state} person={person} />
          {canRequestAppointmentWith(state, person) && <button type="button" className="civic-link" onClick={() => {
            onClose();
            onSchedule(person.id);
          }}>Solicitar reunión</button>}
        </div>
      </div>
    {current && <MissionReading state={state} mission={current} showPerson={false} onReference={onReference} />}
    <div className="foreign-links">
      {writable && available && !editing && <button type="button" className="treasury-action treasury-primary" onClick={() => { setEditing(true); setConfirm(undefined); }}>
        {current ? 'Cambiar misión' : 'Preparar misión'}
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
        if (confirm === 'release') onClose();
      }}>{confirm === 'release' ? 'Confirmar relevo' : 'Confirmar cancelación'}</button>
    </div>}
    {!!past.length && <details className="foreign-recent"><summary>Historial de encargos</summary>
      <ul>{past.map(mission => <li key={mission.id}><MissionReading state={state} mission={mission} showPerson={false} onReference={onReference} /></li>)}</ul>
    </details>}
    </div>
  </TreasuryDialog>;
}

export function ForeignDiplomats({ visible, ...props }: Props & { visible: boolean }) {
  const { state, onMeet, onReference, update } = props;
  const [personId, select] = useState<string>();
  const [viewCandidates, setViewCandidates] = useState(false);
  const people = activeForeignEnvoys(state);
  const limit = authorizedEnvoys(state);
  const free = Math.max(0, limit - people.length);
  const selected = people.find(person => person.id === personId);
  const past = state.exterior!.missions.filter(row => row.closed && !people.some(person => person.id === row.personId));
  return <section className="transport-section foreign-section" aria-label="Diplomáticos del Servicio Exterior">
    <header className="foreign-staff-heading">
      <h3>Diplomáticos del Servicio Exterior</h3>
      <Explain title="Plazas para encargos individuales" content="La ley fija las plazas de diplomáticos que pueden recibir encargos. Todos cuentan dentro de la plantilla del servicio exterior.">
        <span>{people.length} de {limit} plazas</span>
      </Explain>
    </header>
    <div className="foreign-staff-grid">{people.map(person => {
      const current = state.exterior!.missions.find(row => row.personId === person.id && !row.closed);
      return <article className="foreign-staff-card" key={person.id} aria-label={person.name}>
        <PersonalityPortraitButton className="foreign-staff-portrait" state={state} person={person} onOpen={onMeet} />
        <strong className="foreign-staff-name">{person.name}</strong>
        <StaffRelationship state={state} person={person} />
        <div className="foreign-staff-assignment">
          {current ? <>
            <strong><MissionDestination state={state} target={current.target} onReference={onReference} /></strong>
            <small>{foreignMissions[current.kind].label}</small>
          </> : selectableForeignCandidate(person) ? <strong className="foreign-positive">Disponible</strong> : <strong>No disponible</strong>}
        </div>
        <button type="button" className="treasury-action foreign-staff-command" aria-haspopup="dialog"
          aria-label={`Gestionar a ${person.name}`} onClick={() => select(person.id)}>Gestionar</button>
      </article>;
    })}</div>
    {!people.length && <p className="civic-muted">El servicio exterior aún no tiene diplomáticos asignados a estas plazas.</p>}
    <button type="button" className="treasury-action foreign-staff-candidates justify-self-start" aria-haspopup="dialog" onClick={() => setViewCandidates(true)}>
      <UsersRound size={17} aria-hidden="true" /> Consultar candidatos{free > 0 && <small>{free} {free === 1 ? 'plaza libre' : 'plazas libres'}</small>}
    </button>
    {selected && <DiplomatDetail key={selected.id} {...props} person={selected} onClose={() => select(undefined)} suspended={!visible} />}
    {visible && viewCandidates && <ForeignCandidates state={state} update={update} onMeet={onMeet} onClose={() => setViewCandidates(false)} />}
    {!!past.length && <details className="foreign-recent"><summary>Informes de anteriores diplomáticos</summary>
      <ul>{past.slice().reverse().map(mission => <li key={mission.id}><MissionReading state={state} mission={mission} onReference={onReference} /></li>)}</ul>
    </details>}
  </section>;
}
