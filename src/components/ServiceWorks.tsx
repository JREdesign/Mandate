import { useEffect, useRef, useState } from 'react';
import { HardHat } from 'lucide-react';
import { aggregateConstructionQuote } from '../game/construction';
import { interiorInventoryPosition, interiorInventory } from '../game/interior/inventory';
import { INTERIOR_INFRASTRUCTURES, interiorInventoryIds, type InteriorInventoryId } from '../game/interior/profile';
import { justiceInventory, justiceInventoryPosition } from '../game/justice/inventory';
import { JUSTICE_FACILITIES, justiceFacilityIds, type JusticeFacilityId } from '../game/justice/profile';
import type { GameState } from '../game/types';
import { AggregateWorkDecision } from './AggregateWorkDecision';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionProjects } from './ConstructionProjects';
import { Explain } from './Explain';
import { interiorWorkIcons, justiceWorkIcons } from './transportWorksIcons';

export function ServiceWorks({ ministry, state, controls, focus }: {
  ministry: 'interior' | 'justicia'; state: GameState; controls: ConstructionControls; focus?: ConstructionFocus;
}) {
  const justice = ministry === 'justicia';
  const ids = justice ? justiceFacilityIds : interiorInventoryIds;
  const definitions = { ...INTERIOR_INFRASTRUCTURES, ...JUSTICE_FACILITIES };
  const icons = { ...interiorWorkIcons, ...justiceWorkIcons };
  type Facility = InteriorInventoryId | JusticeFacilityId;
  const requested = focus?.proposal && 'aggregate' in focus.proposal && (ids as readonly string[]).includes(focus.proposal.aggregate)
    ? { id: focus.proposal.aggregate as Facility, target: focus.proposal.target, regionId: focus.proposal.regionId } : undefined;
  const [objective, setObjective] = useState<{ id: Facility; target?: number; regionId?: string } | undefined>(requested);
  const directory = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!focus?.projectId) return;
    Array.from(directory.current?.querySelectorAll<HTMLElement>('[data-project-id]') ?? [])
      .find(node => node.dataset.projectId === focus.projectId)?.scrollIntoView({ block: 'center' });
  }, [focus?.projectId]);
  const interiorStock = justice ? undefined : interiorInventory(state);
  const justiceStock = justice ? justiceInventory(state) : undefined;
  return <>
    <section className="transport-section">
      <h3>Construcción agregada</h3>
      <p className="transport-caption">Fija un objetivo nacional con reparto por necesidades o encarga una ampliación en una región. Se evalúan con el mismo motor de obras.</p>
      <ul className="transport-ledger-list interior-goals">{ids.map(id => {
        const { existing, committed, target } = id === 'juzgados' || id === 'prisiones'
          ? justiceInventoryPosition(state, id, justiceStock, controls.geography) : interiorInventoryPosition(state, id, interiorStock, controls.geography);
        const def = definitions[id], Icon = icons[id];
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
      <div className="treasury-section-head"><h3><HardHat size={17} aria-hidden="true" /> Obras de {justice ? 'Justicia' : 'Interior'}</h3></div>
      <ConstructionProjects state={state} update={controls.update} ministry={ministry} focusedId={focus?.projectId} />
    </section>
    {objective && <AggregateWorkDecision key={objective.id} state={state} id={objective.id} initialTarget={objective.target} initialRegionId={objective.regionId} controls={controls} close={() => setObjective(undefined)} />}
  </>;
}
