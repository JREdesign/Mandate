import { useState } from 'react';
import { canRequestAppointmentWith } from '../game/appointments';
import { formatCalendarDateShort } from '../game/calendar';
import { evaluateConstruction, proposeConstruction } from '../game/construction';
import { foreignMaintenancePerUnit } from '../game/diplomacy/budget';
import { bilateralRelation } from '../game/diplomacy/relations';
import type { ForeignFacility } from '../game/diplomacy/types';
import { FOREIGN_WORK_RELATION, foreignRepresentationPermit, foreignWorkInProgress } from '../game/diplomacy/works';
import { foreignExecutive } from '../game/foreignLeaders';
import type { GameState, Nation } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionProjects } from './ConstructionProjects';
import { CountryChoice } from './CountryChoice';
import { ForeignRepresentation } from './CountryDiplomacy';
import { DiplomaticRelation } from './DiplomaticRelation';
import { Explain } from './Explain';
import { NationFlag } from './NationFlag';

export function ForeignWorks({ state, countries, country, setCountry, controls, focus, onSchedule }: {
  state: GameState; countries: Nation[]; country: string; setCountry: (id: string) => void; controls?: ConstructionControls;
  focus?: ConstructionFocus; onSchedule: (id: string) => void;
}) {
  const [facility, setFacility] = useState<ForeignFacility>('embajada');
  const [consularAction, setConsularAction] = useState<'construir' | 'ampliar'>('construir');
  const [units, setUnits] = useState(1);
  const nation = state.nations[country];
  const post = state.exterior?.posts[country];
  const relation = bilateralRelation(state, country);
  const action = facility === 'embajada' ? post?.embassy ? 'ampliar' : 'construir'
    : post?.consulates ? consularAction : 'construir';
  const newConsulates = facility === 'consulado' && action === 'construir';
  const proposal = { foreignCountry: country, facility, action, units } as const;
  const assessment = evaluateConstruction(state, proposal);
  const quote = assessment.project ?? assessment.estimate;
  const permit = foreignRepresentationPermit(state, country);
  const underway = foreignWorkInProgress(state, country);
  const leader = foreignExecutive(state.civic, country)?.person;
  const maintenance = units * foreignMaintenancePerUnit(facility) * (state.territorialEconomy?.priceIndex ?? 1) * 12;

  return <>
    <section className="transport-section foreign-section" aria-label="Representación en el extranjero">
      <h3>Representación en el extranjero</h3>
      <CountryChoice countries={countries} value={country} onChange={setCountry} />
      {nation && <div className="foreign-country-title">
        <NationFlag nation={nation} size="lg" showInfo={false} /><strong>{nation.name}</strong>
        <DiplomaticRelation state={state} nationId={country} />
      </div>}
      <ForeignRepresentation state={state} nationId={country} />
      <dl className="foreign-facts foreign-inventory">
        <ConstructionMetric label="Capacidad de embajada" explanation="Unidades instaladas en la sede. Una ampliación aumenta su capacidad y mantiene una sola embajada.">
          {quantity(post?.embassy ?? 0, 0)} unidades
        </ConstructionMetric>
        <ConstructionMetric label="Capacidad consular" explanation="Suma de la capacidad instalada de los consulados. Una ampliación puede aumentar esta cifra sin abrir otra sede.">
          {quantity(post?.consularCapacity ?? 0, 0)} unidades
        </ConstructionMetric>
        <ConstructionMetric label="Permiso de representación" explanation="La autorización debe estar vigente mientras se ejecutan las obras. La relación bilateral también debe alcanzar el mínimo exigido.">
          {permit ? `Vigente hasta el ${formatCalendarDateShort(permit.end)}` : 'Sin autorización vigente'}
        </ConstructionMetric>
      </dl>
      {underway.length ? <ul className="foreign-work-underway">{underway.map(project => <li key={project.id}>
        <Explain title={project.name} content="Porcentaje de trabajo ya ejecutado sobre el total aprobado. La obra se incorpora a la red cuando se completa.">
          {project.name} · {quantity(project.progress * 100, 1)} % ejecutado
        </Explain>
      </li>)}</ul> : <p className="civic-muted">No hay obras diplomáticas en curso en este país.</p>}
    </section>
    <section className="transport-section foreign-section" aria-label="Evaluación de obra diplomática">
      <h3>Estudiar una inversión</h3>
      <div className="foreign-fields">
        <label className="foreign-field">Instalación<select value={facility} onChange={event => setFacility(event.currentTarget.value as ForeignFacility)}>
          <option value="embajada">Embajada</option><option value="consulado">Consulado</option>
        </select></label>
        {facility === 'consulado' && !!post?.consulates
          ? <label className="foreign-field">Actuación<select value={action} onChange={event => setConsularAction(event.currentTarget.value as typeof consularAction)}>
            <option value="construir">Abrir consulados</option><option value="ampliar">Ampliar la red consular</option>
          </select></label>
          : <p><strong>{facility === 'embajada' ? post?.embassy ? 'Ampliar la embajada' : 'Construir una embajada' : 'Abrir consulados'}</strong></p>}
        <label className="foreign-field">{newConsulates ? 'Nuevos consulados' : 'Capacidad que se añade'}<select value={units}
          onChange={event => setUnits(Number(event.currentTarget.value))}>
          {[1, 2, 3].map(n => <option key={n} value={n}>{n} {newConsulates ? n === 1 ? 'sede' : 'sedes' : n === 1 ? 'unidad' : 'unidades'}</option>)}
        </select></label>
      </div>
      <p className="civic-muted">{facility === 'embajada'
        ? 'La embajada sostiene el contacto regular con el Gobierno receptor y facilita la actividad del servicio exterior.'
        : 'Los consulados refuerzan la presencia del servicio exterior. Su funcionamiento depende de la dotación y de los pagos de mantenimiento.'}</p>
      {quote?.ministry === 'exteriores' && assessment.work && <div className="foreign-work-quote">
        <h4>Estimación con los medios actuales</h4>
        {assessment.estimate && <p>La previsión supone que se cumplen los requisitos para iniciar la obra.</p>}
        <dl className="construction-objective-totals">
          <ConstructionMetric label="Coste estimado" explanation="Precio de la obra según su tamaño y los precios del país receptor. Hacienda solo registra un compromiso al aprobarla.">{money(quote.cost)}</ConstructionMetric>
          <ConstructionMetric label="Plazo de ejecución" explanation="Meses de obra una vez iniciada. Depende de la mano de obra del contratista, la gestión ministerial y la tesorería disponible.">
            {assessment.work.months ? `${assessment.work.months} meses desde el inicio` : 'Sin plazo fiable con los medios actuales'}
          </ConstructionMetric>
          <ConstructionMetric label="Capacidad adicional" explanation="Capacidad que se incorpora al terminar. Las ampliaciones conservan el número de sedes.">
            {units} {units === 1 ? 'unidad' : 'unidades'}{newConsulates ? ` en ${units} ${units === 1 ? 'sede nueva' : 'sedes nuevas'}` : ''}
          </ConstructionMetric>
          <ConstructionMetric label="Mantenimiento de referencia" explanation="Coste anual adicional para operar la nueva capacidad a precios actuales, antes de aplicar la asignación del ministerio.">
            {money(maintenance)} al año
          </ConstructionMetric>
        </dl>
      </div>}
      {assessment.error && <p role="status">{assessment.error}{relation !== undefined && relation < FOREIGN_WORK_RELATION
        && ` La relación actual es de ${quantity(relation, 2)} sobre 100.`}</p>}
      {!permit && canRequestAppointmentWith(state, leader) && <button type="button" className="civic-link justify-self-start"
        onClick={() => onSchedule(leader.id)}>Solicitar reunión para negociar la autorización</button>}
      <button type="button" className="treasury-action treasury-primary justify-self-start" disabled={!assessment.project || !controls} onClick={() =>
        controls?.update(current => proposeConstruction(current, proposal))}>Aprobar y comprometer fondos</button>
    </section>
    {controls && <ConstructionProjects state={state} ministry="exteriores" update={controls.update} focusedId={focus?.projectId} />}
  </>;
}
