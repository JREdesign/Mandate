import { useState } from 'react';
import { Building2, HardHat, Landmark } from 'lucide-react';
import { canRequestAppointmentWith } from '../game/appointments';
import { formatCalendarDateShort } from '../game/calendar';
import { evaluateConstruction, proposeConstruction } from '../game/construction';
import { foreignMaintenancePerUnit } from '../game/diplomacy/budget';
import { bilateralRelation } from '../game/diplomacy/relations';
import { operationalPosts } from '../game/diplomacy/service';
import { FOREIGN_WORK_RELATION, foreignRepresentationPermit, foreignWorkInProgress, type ForeignWorkProposal } from '../game/diplomacy/works';
import { foreignExecutive } from '../game/foreignLeaders';
import type { GameState, Nation, NewsReference } from '../game/types';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionProjects, constructionStatusLabel } from './ConstructionProjects';
import { ConstructionSections } from './ConstructionSections';
import { CountryChoice } from './CountryChoice';
import { DiplomaticRelation } from './DiplomaticRelation';
import { EntityLinkedText } from './EntityLinkedText';
import { Explain } from './Explain';
import { foreignCapacityLabel } from './ForeignRepresentation';
import { NationReference } from './NationReference';
import { TreasuryDialog } from './TreasuryDialog';

type Work = Pick<ForeignWorkProposal, 'facility' | 'action'>;

function workTitle({ facility, action }: Work) {
  if (facility === 'embajada') return action === 'ampliar' ? 'Ampliar embajada' : 'Construir embajada';
  return action === 'ampliar' ? 'Ampliar capacidad consular' : 'Construir consulados';
}

function ForeignWorkDialog({ state, nation, work, controls, close, requestPermit, onReference, suspended }: {
  state: GameState; nation: Nation; work: Work; controls?: ConstructionControls; close: () => void; requestPermit?: () => void;
  onReference?: (reference: NewsReference) => void; suspended?: boolean;
}) {
  const [units, setUnits] = useState(1);
  const { facility, action } = work;
  const newSites = facility === 'consulado' && action === 'construir';
  const proposal = { foreignCountry: nation.id, ...work, units };
  const assessment = evaluateConstruction(state, proposal);
  const quote = assessment.project ?? assessment.estimate;
  const relation = bilateralRelation(state, nation.id);
  const maintenance = units * foreignMaintenancePerUnit(facility) * (state.territorialEconomy?.priceIndex ?? 1) * 12;

  return <TreasuryDialog title={workTitle(work)} subtitle={<NationReference nation={nation} onReference={onReference} />} icon={HardHat}
    className="foreign-context-window" suspended={suspended}
    closeLabel="Cerrar preparación de obra" onClose={close} footer={<>
      <button type="button" className="treasury-action" onClick={close}>Volver</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!assessment.project || !controls} onClick={() => {
        controls?.update(current => proposeConstruction(current, proposal));
        close();
      }}>Aprobar y comprometer fondos</button>
    </>}>
    <div className="foreign-work-quote">
      <label className="foreign-field justify-self-start">{newSites ? 'Nuevos consulados' : 'Capacidad que se añade'}
        <select value={units} onChange={event => setUnits(Number(event.currentTarget.value))}>
          {[1, 2, 3].map(n => <option key={n} value={n}>{newSites ? `${n} ${n === 1 ? 'sede' : 'sedes'}` : foreignCapacityLabel(n)}</option>)}
        </select>
      </label>
      {quote?.ministry === 'exteriores' && assessment.work && <>
        <dl className="construction-objective-totals">
          <ConstructionMetric label="Coste estimado" explanation="Precio de la obra según su tamaño y los precios del país receptor. Hacienda registra el compromiso al aprobarla.">{money(quote.cost)}</ConstructionMetric>
          <ConstructionMetric label="Plazo de ejecución" explanation="Meses de obra a partir del inicio. Depende de la mano de obra del contratista, la gestión ministerial y la tesorería disponible.">
            {assessment.work.months ? `${assessment.work.months} meses desde el inicio` : 'Sin plazo fiable con los medios actuales'}
          </ConstructionMetric>
          <ConstructionMetric label="Capacidad adicional" explanation="Capacidad que se incorpora al terminar. Las ampliaciones conservan el número de sedes.">
            {foreignCapacityLabel(units)}{newSites && ` en ${units} ${units === 1 ? 'sede nueva' : 'sedes nuevas'}`}
          </ConstructionMetric>
          <ConstructionMetric label="Mantenimiento de referencia" explanation="Coste anual adicional para operar la nueva capacidad a precios actuales, antes de aplicar la asignación del ministerio.">
            {money(maintenance)} al año
          </ConstructionMetric>
        </dl>
        {assessment.estimate && <p className="civic-muted">El plazo estimado empieza a contar cuando la obra puede ponerse en marcha.</p>}
      </>}
      {assessment.error && <p role="status">{assessment.error}{relation !== undefined && relation < FOREIGN_WORK_RELATION
        && ` La relación actual es de ${quantity(relation, 2)} sobre 100.`}</p>}
      {requestPermit && <button type="button" className="civic-link justify-self-start" onClick={requestPermit}>Solicitar reunión para negociar la autorización</button>}
    </div>
  </TreasuryDialog>;
}

export function ForeignWorks({ state, countries, country, setCountry, controls, focus, onSchedule, onReference, visible }: {
  state: GameState; countries: Nation[]; country: string; setCountry: (id: string) => void; controls?: ConstructionControls;
  focus?: ConstructionFocus; onSchedule: (id: string) => void; visible: boolean;
  onReference?: (reference: NewsReference) => void;
}) {
  const [prepared, prepare] = useState<{ country: string; work: Work }>();
  const nation = state.nations[country];
  const post = state.exterior?.posts[country];
  const embassy = post?.embassy ?? 0;
  const consulates = post?.consulates ?? 0;
  const permit = foreignRepresentationPermit(state, country);
  const underway = foreignWorkInProgress(state, country);
  const hasProjects = state.construction?.projects.some(project => project.ministry === 'exteriores');
  const leader = foreignExecutive(state.civic, country)?.person;
  const condition = post?.recall === 'retirada' ? 'Fuera de servicio' : post?.recall === 'consultas' ? 'En consultas'
    : operationalPosts(state, country) > 0 ? 'En servicio' : 'Sin actividad';
  const requestPermit = !permit && canRequestAppointmentWith(state, leader) ? () => { prepare(undefined); onSchedule(leader.id); } : undefined;

  const prepareButton = (work: Work) => <button type="button" className="treasury-action" aria-haspopup="dialog"
    onClick={() => prepare({ country, work })}>{workTitle(work)}</button>;

  return <>
    <ConstructionSections aggregate={<section className="foreign-section" aria-label="Representación en el extranjero">
      <h4>Representación en el extranjero</h4>
      <CountryChoice countries={countries} value={country} onChange={id => { prepare(undefined); setCountry(id); }} />
      {nation && <>
        <div className="foreign-country-title">
          <strong><NationReference nation={nation} size="lg" onReference={onReference} /></strong>
          <DiplomaticRelation state={state} nationId={country} />
        </div>
        <div className="foreign-posts-grid">
          <section aria-label="Embajada">
            <h4><Landmark size={18} aria-hidden="true" /> Embajada</h4>
            <strong className="foreign-post-count">{embassy > 0 ? 1 : 0}</strong>
            <p>{embassy ? condition : 'Sin embajada'}</p>
            <p><Explain title="Capacidad de la embajada" content="Capacidad instalada en la sede. Una ampliación aumenta su tamaño y conserva una sola embajada.">{foreignCapacityLabel(embassy)}</Explain></p>
            <div className="foreign-links">{prepareButton({ facility: 'embajada', action: embassy ? 'ampliar' : 'construir' })}</div>
          </section>
          <section aria-label="Consulados">
            <h4><Building2 size={18} aria-hidden="true" /> Consulados</h4>
            <strong className="foreign-post-count">{quantity(consulates, 0)}</strong>
            <p>{consulates ? condition : 'Sin consulados'}</p>
            <p><Explain title="Capacidad consular" content="Suma la capacidad instalada de los consulados. Una ampliación aumenta la capacidad de las sedes existentes.">{foreignCapacityLabel(post?.consularCapacity ?? 0)}</Explain></p>
            <div className="foreign-links">
              {prepareButton({ facility: 'consulado', action: 'construir' })}
              {consulates > 0 && prepareButton({ facility: 'consulado', action: 'ampliar' })}
            </div>
          </section>
        </div>
        <div className="foreign-links foreign-permit">
          <Explain title="Permiso del país receptor" content={`El país receptor debe autorizar las obras y la relación bilateral debe alcanzar ${FOREIGN_WORK_RELATION} puntos. Puedes estimar coste y plazo antes de pedir la autorización.`}>
            {permit ? `Autorizado hasta el ${formatCalendarDateShort(permit.end)}` : 'El país aún debe autorizar las obras.'}
          </Explain>
          {requestPermit && <button type="button" className="civic-link" onClick={requestPermit}>Solicitar reunión para negociar la autorización</button>}
        </div>
      </>}
    </section>} followUp={(underway.length > 0 || controls && hasProjects) && <>
      {nation && underway.length > 0 && <div className="foreign-work-underway">
        <h4>Obras en este país</h4>
        <ul>{underway.map(project => <li key={project.id}>
          <strong>{onReference ? <EntityLinkedText state={state} value={project.name} references={[{ kind: 'nation', id: nation.id }]}
            onReference={onReference} /> : project.name}</strong> · {constructionStatusLabel(project.status)} · <Explain title="Avance de la obra"
            content="Porcentaje de trabajo ya ejecutado sobre el total aprobado. La nueva capacidad pasa al inventario al terminar la obra.">{quantity(project.progress * 100, 1)} % ejecutado</Explain>
        </li>)}</ul>
      </div>}
      {controls && hasProjects && <details className="construction-disclosure" open={focus?.projectId ? true : undefined}>
        <summary>Expedientes de obras diplomáticas</summary>
        <ConstructionProjects state={state} ministry="exteriores" update={controls.update} focusedId={focus?.projectId} onReference={onReference} />
      </details>}
    </>} />
    {nation && prepared?.country === country && <ForeignWorkDialog state={state} nation={nation} work={prepared.work}
      controls={controls} close={() => prepare(undefined)} requestPermit={requestPermit} onReference={onReference} suspended={!visible} />}
  </>;
}
