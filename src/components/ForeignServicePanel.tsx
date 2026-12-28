import { useState } from 'react';
import { CalendarDays, Globe2, UserRound } from 'lucide-react';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { foreignActionProblem, foreignActions, performForeignAction, type ForeignAction } from '../game/diplomacy/actions';
import { bilateralRelation } from '../game/diplomacy/relations';
import { activeForeignEnvoys, assignForeignMission, authorizedEnvoys, authorizedForeignStaff, cancelForeignMission, foreignDirectives,
  foreignMissions, foreignRecruitmentProblem, missionCountries, recruitForeignEnvoy, releaseForeignEnvoy, setForeignDirective } from '../game/diplomacy/service';
import type { ForeignDirective, ForeignMissionKind, ForeignMissionTarget } from '../game/diplomacy/types';
import { foreignExecutive } from '../game/foreignLeaders';
import { CONTINENTS } from '../game/geography';
import type { GameState, Nation, NewsReference } from '../game/types';
import { ContactCard } from './ContactCard';
import { ForeignRepresentation, MissionReading } from './CountryDiplomacy';
import { DiplomaticRelation } from './DiplomaticRelation';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { NationFlag } from './NationFlag';
import type { FinanceUpdate } from './PublicFinance';

type Props = {
  state: GameState; countries: Nation[]; country: string; setCountry: (id: string) => void; update?: FinanceUpdate;
  onMeet: (id: string) => void; onSchedule: (id: string) => void; onReference?: (reference: NewsReference) => void;
  onWorks: () => void; onAgreements: () => void; onRestrictions?: () => void;
};

export function CountryChoice({ countries, value, onChange, label = 'País de destino' }: {
  countries: Nation[]; value: string; onChange: (id: string) => void; label?: string;
}) {
  return <label className="foreign-field">{label}<select value={value} onChange={event => onChange(event.currentTarget.value)}>
    {countries.map(nation => <option key={nation.id} value={nation.id}>{nation.name}</option>)}
  </select></label>;
}

function ForeignActions({ state, country, update }: { state: GameState; country: string; update?: FinanceUpdate }) {
  const [action, setAction] = useState<ForeignAction>('felicitar');
  const [confirm, setConfirm] = useState(false);
  const problem = foreignActionProblem(state, country, action);
  return <details className="foreign-action-picker"><summary>Ordenar una actuación diplomática</summary>
    <div className="foreign-fields mt-2">
      <label className="foreign-field">Actuación<select value={action} onChange={event => {
        setAction(event.currentTarget.value as ForeignAction);
        setConfirm(false);
      }}>
        {(Object.keys(foreignActions) as ForeignAction[]).map(id => <option key={id} value={id}>{foreignActions[id]}</option>)}
      </select></label>
      <button type="button" className="treasury-action" disabled={!update || !!problem || confirm} onClick={() => setConfirm(true)}>Preparar orden</button>
    </div>
    {problem && <p className="civic-muted mt-2">{problem}</p>}
    {confirm && !problem && <div className="foreign-confirmation">
      <p>La orden se aplicará a {state.nations[country].name} y afectará a la relación bilateral.</p>
      <button type="button" className="treasury-action" onClick={() => setConfirm(false)}>Cancelar</button>
      <button type="button" className="treasury-action" onClick={() => {
        update?.(current => performForeignAction(current, country, action));
        setConfirm(false);
      }}>Confirmar orden</button>
    </div>}
  </details>;
}

function ForeignEnvoys({ state, country, countries, onMeet, onSchedule, update }: Pick<Props, 'state' | 'country' | 'countries' | 'onMeet' | 'onSchedule' | 'update'>) {
  const office = state.exterior!;
  const envoys = activeForeignEnvoys(state);
  const candidates = state.civic.contacts.filter(person => office.candidates.includes(person.id) && !person.retiredOn && !person.deceased && !person.custodyCaseId);
  const trained = office.workforce.trained;
  const training = office.workforce.training.reduce((sum, cohort) => sum + cohort.people, 0);
  const editable = !!update && canTakeDirectExecutiveDecision(state);
  const [draftEnvoy, setDraftEnvoy] = useState('');
  const [release, setRelease] = useState('');
  const [targetValue, setTargetValue] = useState('');
  const [purpose, setPurpose] = useState<ForeignMissionKind>('acercamiento');
  const [months, setMonths] = useState(6);
  const selected = envoys.find(person => person.id === draftEnvoy && !person.custodyCaseId) ?? envoys.find(person => !person.custodyCaseId);
  const currentMission = office.missions.find(mission => mission.personId === selected?.id && !mission.closed);
  const target: ForeignMissionTarget = targetValue === 'neighbors' ? { neighbors: true } : targetValue.startsWith('continente/')
    ? { continent: targetValue.slice('continente/'.length) } : { country: targetValue || country };
  const targetCount = missionCountries(state, target).length;
  const staffingProblem = foreignRecruitmentProblem(state);
  const canRecruit = editable && !staffingProblem;
  return <section className="transport-section foreign-section" aria-label="Servicio exterior">
    <h3>Servicio exterior</h3>
    <p><Explain title="Personal del servicio exterior" content="Cuenta a quienes han completado la formación y ocupan un puesto, incluidos los enviados especiales. Las plazas disponibles se cubren por promociones, según los fondos que se paguen y el plan de formación.">
      <strong>{quantity(trained, 0)} profesionales en servicio</strong> de {quantity(authorizedForeignStaff(state), 0)} plazas autorizadas
    </Explain>{training > 0 && <span> · {quantity(training, 0)} personas en formación</span>}</p>
    <div className="foreign-envoys">
      {envoys.map(person => {
        const mission = office.missions.find(row => row.personId === person.id && !row.closed);
        return <article key={person.id}>
          <ContactCard state={state} contact={person} onMeet={onMeet} />
          {mission ? <MissionReading state={state} mission={mission} /> : <p>{person.custodyCaseId ? 'No disponible para encargos' : 'Disponible para una misión'}</p>}
          <div className="foreign-links">
            <button type="button" className="civic-link" onClick={() => onSchedule(person.id)}>Solicitar reunión</button>
            {editable && mission && <button type="button" className="civic-link" onClick={() => update(current => cancelForeignMission(current, mission.id))}>Cancelar misión</button>}
            {editable && <button type="button" className="civic-link" onClick={() => setRelease(person.id)}>Relevar</button>}
          </div>
          {release === person.id && <div className="foreign-confirmation">
            <p>El relevo libera la plaza. Si hay una misión en curso, se dará por interrumpida.</p>
            <button type="button" className="treasury-action" onClick={() => setRelease('')}>Cancelar</button>
            <button type="button" className="treasury-action" onClick={() => {
              update?.(current => releaseForeignEnvoy(current, person.id));
              setRelease('');
            }}>Confirmar relevo</button>
          </div>}
        </article>;
      })}
    </div>
    {selected && <div className="foreign-mission-order">
      <h4>Encargar una misión</h4>
      <div className="foreign-fields">
        <label className="foreign-field">Enviado especial<select value={selected.id} onChange={event => setDraftEnvoy(event.currentTarget.value)}>
          {envoys.filter(person => !person.custodyCaseId).map(person => <option key={person.id} value={person.id}>{person.name}</option>)}
        </select></label>
        <label className="foreign-field">Objetivo<select value={purpose} onChange={event => setPurpose(event.currentTarget.value as ForeignMissionKind)}>
          {(Object.keys(foreignMissions) as ForeignMissionKind[]).map(kind => <option key={kind} value={kind}>{foreignMissions[kind].label}</option>)}
        </select></label>
        <label className="foreign-field">Destino de la misión<select value={targetValue || country} onChange={event => setTargetValue(event.currentTarget.value)}>
          <optgroup label="Grupos"><option value="neighbors">Países vecinos</option>
            {CONTINENTS.filter(continent => countries.some(nation => nation.continentId === continent.id)).map(continent =>
              <option key={continent.id} value={`continente/${continent.id}`}>{continent.name}</option>)}
          </optgroup>
          <optgroup label="Países">{countries.map(nation => <option key={nation.id} value={nation.id}>{nation.name}</option>)}</optgroup>
        </select></label>
        <label className="foreign-field">Plazo previsto<select value={months} onChange={event => setMonths(Number(event.currentTarget.value))}>
          {[3, 6, 12].map(value => <option key={value} value={value}>{value} meses</option>)}
        </select></label>
      </div>
      <p className="civic-muted">{foreignMissions[purpose].detail}{targetCount > 1 && ` Dispondrá de los mismos medios, repartidos entre ${targetCount} países.`}</p>
      {currentMission && <p className="civic-muted">El nuevo encargo interrumpirá la misión en curso de esta persona.</p>}
      <button type="button" className="treasury-action treasury-primary" disabled={!editable || !targetCount}
        onClick={() => update?.(current => assignForeignMission(current, selected.id, purpose, target, months))}>
        {currentMission ? 'Sustituir misión' : 'Asignar misión'}
      </button>
    </div>}
    <details className="foreign-candidates"><summary>Profesionales candidatos · {envoys.length} de {authorizedEnvoys(state)} plazas ocupadas</summary>
      {staffingProblem && <p className="civic-muted">{staffingProblem}</p>}
      {candidates.length ? <div className="foreign-envoys">{candidates.map(person => <article key={person.id}>
        <ContactCard state={state} contact={person} onMeet={onMeet} />
        <button type="button" className="treasury-action" disabled={!canRecruit} onClick={() => update?.(current => recruitForeignEnvoy(current, person.id))}>Incorporar como enviado especial</button>
      </article>)}</div> : <p className="civic-muted">No hay candidatos disponibles en este momento.</p>}
    </details>
    {office.missions.some(row => row.closed) && <details className="foreign-recent"><summary>Informes de misiones cerradas</summary>
      <ul>{office.missions.filter(row => row.closed).slice().reverse().map(mission =>
        <li key={mission.id}><MissionReading state={state} mission={mission} /></li>)}</ul>
    </details>}
  </section>;
}

export function ForeignServicePanel({ state, countries, country, setCountry, update, onMeet, onSchedule, onReference, onWorks, onAgreements, onRestrictions }: Props) {
  const office = state.exterior!;
  const nation = state.nations[country];
  const leader = nation && foreignExecutive(state.civic, country)?.person;
  const active = office.missions.filter(mission => !mission.closed && missionCountries(state, mission.target).includes(country));
  const [directive, setDirective] = useState(office.directive);
  const writable = update && canTakeDirectExecutiveDecision(state);
  return <>
    <section className="transport-section foreign-section">
      <h3>Política exterior ordinaria</h3>
      <div className="foreign-fields">
        <label className="foreign-field">Directriz ministerial<select value={directive}
          onChange={event => setDirective(event.currentTarget.value as ForeignDirective)}>
          {(Object.keys(foreignDirectives) as ForeignDirective[]).map(id => <option key={id} value={id}>{foreignDirectives[id].label}</option>)}
        </select></label>
        <button type="button" className="treasury-action treasury-primary" disabled={!writable || directive === office.directive}
          onClick={() => update?.(current => setForeignDirective(current, directive))}>Aplicar directriz</button>
      </div>
      <p>{foreignDirectives[directive].detail}</p>
      <p className="civic-muted">{directive === office.directive ? 'Esta directriz se aplica cada mes.' : `Sigue vigente «${foreignDirectives[office.directive].label.toLocaleLowerCase('es')}».`}</p>
    </section>
    <section className="transport-section foreign-section">
      <h3>Relaciones bilaterales</h3>
      <CountryChoice label="Consultar un país" countries={countries} value={country} onChange={setCountry} />
      {nation && bilateralRelation(state, country) !== undefined && <>
        <div className="foreign-country-title">
          <NationFlag nation={nation} size="lg" showInfo={false} /><strong>{nation.name}</strong>
          <DiplomaticRelation state={state} nationId={country} />
        </div>
        <ForeignRepresentation state={state} nationId={country} />
        {active.map(mission => <MissionReading key={mission.id} state={state} mission={mission} />)}
        <div className="foreign-links">
          {onReference && <button type="button" className="civic-link" onClick={() => onReference({ kind: 'nation', id: country })}><Globe2 size={15} /> Ficha del país</button>}
          {leader && <button type="button" className="civic-link" onClick={() => onMeet(leader.id)}><UserRound size={15} /> {leader.name}</button>}
          {leader && <button type="button" className="civic-link" onClick={() => onSchedule(leader.id)}><CalendarDays size={15} /> Solicitar reunión</button>}
          <button type="button" className="civic-link" onClick={onAgreements}>Acuerdos con {nation.name}</button>
          <button type="button" className="civic-link" onClick={onWorks}>Obras en {nation.name}</button>
          {onRestrictions && <button type="button" className="civic-link" onClick={onRestrictions}>Consultar restricciones comerciales</button>}
        </div>
        <ForeignActions key={country} state={state} country={country} update={update} />
      </>}
    </section>
    <ForeignEnvoys state={state} country={country} countries={countries} update={update} onMeet={onMeet} onSchedule={onSchedule} />
  </>;
}
