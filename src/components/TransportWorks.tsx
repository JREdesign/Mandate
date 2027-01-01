import { useEffect, useMemo, useRef, useState } from 'react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { aggregateConstructionQuote } from '../game/construction';
import { TRANSPORT_INVENTORIES, transportInventories, type TransportInventoryId } from '../game/transport/catalog';
import { inventoryPosition, ordinaryInventory } from '../game/transport/inventory';
import type { GameState } from '../game/types';
import { AggregateWorkDecision } from './AggregateWorkDecision';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionProjects } from './ConstructionProjects';
import { ConstructionSections } from './ConstructionSections';
import { Explain } from './Explain';
import { TransportStrategicChoices } from './TransportConstruction';
import { TransportOperations } from './TransportOperations';
import { ordinaryIcons } from './transportWorksIcons';

export function TransportWorks({ state, controls, focus }: { state: GameState; controls: ConstructionControls; focus?: ConstructionFocus }) {
  const editable = canExerciseExecutive(state);
  const stock = useMemo(() => ordinaryInventory(state), [state.construction?.projects, state.territorialEconomy?.history.initial]);
  const aggregate = focus?.proposal && 'aggregate' in focus.proposal ? focus.proposal : undefined;
  const [objective, setObjective] = useState<{ aggregate: TransportInventoryId; target?: number; regionId?: string } | undefined>(
    aggregate && Object.hasOwn(TRANSPORT_INVENTORIES, aggregate.aggregate)
      ? { aggregate: aggregate.aggregate as TransportInventoryId, target: aggregate.target, regionId: aggregate.regionId } : undefined);
  const operations = useRef<HTMLElement>(null);
  const directory = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus?.tab === 'operaciones') {
      operations.current?.scrollIntoView({ block: 'center' });
      return;
    }
    if (!focus?.projectId) return;
    const row = Array.from(directory.current?.querySelectorAll<HTMLElement>('[data-project-id]') ?? [])
      .find(node => node.dataset.projectId === focus.projectId);
    row?.scrollIntoView({ block: 'center' });
  }, [focus?.projectId, focus?.tab]);

  return <div className="transport-works">
    <ConstructionSections strategic={<TransportStrategicChoices state={state} controls={controls} focus={focus} />} aggregate={
      <table className="civic-table transport-goals">
        <thead><tr><th>Infraestructura</th><th>En servicio</th><th>Objetivo</th><th>En cartera</th><th>Por encargar</th><th><span className="sr-only">Actuación</span></th></tr></thead>
        <tbody>{transportInventories.map(id => {
          const { existing, committed, projects, target } = inventoryPosition(state, id, stock);
          const definition = TRANSPORT_INVENTORIES[id], Icon = ordinaryIcons[id];
          const estimate = target > existing + committed ? aggregateConstructionQuote(state, id, target).project?.cost : undefined;
          const weighted = projects.reduce((sum, project) => sum + project.progress * project.cost, 0);
          const value = projects.reduce((sum, project) => sum + project.cost, 0);
          return <tr key={id}>
            <th scope="row"><Icon size={17} aria-hidden="true" /> {definition.name}</th>
            <td><Explain title="Inventario en servicio" content={<span className="tooltip-copy">Infraestructuras que ya están en servicio, incluidas las obras terminadas hasta {state.currentDate}. Coincide con las cifras de las fichas territoriales.</span>}>{quantity(existing)} {definition.unit}</Explain></td>
            <td><Explain title="Objetivo vigente" content={<span className="tooltip-copy">Último objetivo aprobado. Si ya hay más infraestructuras que las previstas por el objetivo, se conservan las que están en servicio.</span>}>{quantity(target)} {definition.unit}</Explain></td>
            <td><Explain title="Ampliaciones encargadas" content={<span className="tooltip-copy">Cantidad de infraestructura encargada en obras todavía abiertas. El porcentaje de avance da más peso a las obras de mayor coste.</span>}>
              {quantity(committed)}{value > 0 && <small>{quantity(100 * weighted / value)} % · {money(value)}</small>}
            </Explain></td>
            <td><Explain title="Pendiente de encargar" content={<span className="tooltip-copy">Lo que falta por encargar para alcanzar el objetivo, descontando lo que ya está construido y en obras. El coste estimado tiene en cuenta dónde se construiría.</span>}>
              {quantity(Math.max(0, target - existing - committed))}{estimate !== undefined && <small>{money(estimate)}</small>}
            </Explain></td>
            <td><button type="button" className="treasury-action" aria-label={(editable ? 'Fijar objetivo de ' : 'Consultar objetivo de ') + definition.name} aria-haspopup="dialog"
              onClick={() => setObjective({ aggregate: id })}>{editable ? 'Fijar objetivo' : 'Consultar objetivo'}</button></td>
          </tr>;
        })}</tbody>
      </table>
    } followUp={<>
      <div ref={directory}><ConstructionProjects state={state} update={controls.update} ministry="transporte" focusedId={focus?.projectId} /></div>
      <section className="transport-operations-section" ref={operations}>
        <h4>Operaciones de infraestructuras</h4>
        <TransportOperations state={state} controls={controls} focus={focus?.tab === 'operaciones' ? focus : undefined} />
      </section>
    </>} />
    {objective && <AggregateWorkDecision key={objective.aggregate} state={state} id={objective.aggregate} initialTarget={objective.target} initialRegionId={objective.regionId}
      controls={controls} close={() => setObjective(undefined)} />}
  </div>;
}
