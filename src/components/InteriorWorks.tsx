import { useEffect, useRef, useState } from 'react';
import { HardHat } from 'lucide-react';
import { aggregateConstructionQuote } from '../game/construction';
import { interiorInventoryPosition, interiorInventory } from '../game/interior/inventory';
import { INTERIOR_INFRASTRUCTURES, interiorInventoryIds, type InteriorInventoryId } from '../game/interior/profile';
import type { GameState } from '../game/types';
import { AggregateWorkDecision } from './AggregateWorkDecision';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionProjects } from './ConstructionProjects';
import { Explain } from './Explain';
import { interiorWorkIcons } from './transportWorksIcons';

export function InteriorWorks({ state, controls, focus }: { state: GameState; controls: ConstructionControls; focus?: ConstructionFocus }) {
  const requested = focus?.proposal && 'aggregate' in focus.proposal && Object.hasOwn(INTERIOR_INFRASTRUCTURES, focus.proposal.aggregate)
    ? { id: focus.proposal.aggregate as InteriorInventoryId, target: focus.proposal.target } : undefined;
  const [objective, setObjective] = useState<{ id: InteriorInventoryId; target?: number } | undefined>(requested);
  const directory = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!focus?.projectId) return;
    Array.from(directory.current?.querySelectorAll<HTMLElement>('[data-project-id]') ?? [])
      .find(node => node.dataset.projectId === focus.projectId)?.scrollIntoView({ block: 'center' });
  }, [focus?.projectId]);
  const stock = interiorInventory(state);
  return <>
    <section className="transport-section">
      <h3>Construcción agregada</h3>
      <p className="transport-caption">Fija un objetivo nacional. Los frentes se distribuyen por población, inventario, cobertura y capacidad local de obra.</p>
      <ul className="transport-ledger-list interior-goals">{interiorInventoryIds.map(id => {
        const { existing, committed, target } = interiorInventoryPosition(state, id, stock, controls.geography);
        const def = INTERIOR_INFRASTRUCTURES[id], Icon = interiorWorkIcons[id];
        const waiting = Math.max(0, target - existing - committed);
        const estimate = waiting ? aggregateConstructionQuote(state, id, target, controls.geography).project?.cost : undefined;
        return <li key={id}>
          <div className="interior-work-label"><Icon size={20} aria-hidden="true" /><strong>{def.name}</strong></div>
          <dl className="interior-work-stocks">
            <div><dt>En servicio</dt><dd><Explain title="Inventario" content="Unidades de apertura más obras entregadas en territorio bajo control.">{quantity(existing)}</Explain></dd></div>
            <div><dt>En cartera</dt><dd><Explain title="En cartera" content="Unidades de obras abiertas. Se incorporan al completar todos los frentes.">{quantity(committed)}</Explain></dd></div>
            <div><dt>Objetivo</dt><dd><Explain title="Objetivo nacional" content={'Quedan ' + quantity(waiting) + ' unidades por encargar.' + (estimate === undefined ? '' : ' Coste estimado ' + money(estimate) + '.')}>{quantity(target)}</Explain></dd></div>
          </dl>
          <button type="button" className="treasury-action" aria-label={'Fijar objetivo de ' + def.name} aria-haspopup="dialog" onClick={() => setObjective({ id })}>Fijar objetivo</button>
        </li>;
      })}</ul>
    </section>
    <section className="transport-section" ref={directory}>
      <div className="treasury-section-head"><h3><HardHat size={17} aria-hidden="true" /> Obras de Interior</h3></div>
      <ConstructionProjects state={state} update={controls.update} ministry="interior" focusedId={focus?.projectId} />
    </section>
    {objective && <AggregateWorkDecision key={objective.id} state={state} id={objective.id} initialTarget={objective.target} controls={controls} close={() => setObjective(undefined)} />}
  </>;
}
