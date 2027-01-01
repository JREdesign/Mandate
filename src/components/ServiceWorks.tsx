import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { aggregateConstructionPosition, aggregateConstructionQuote, type AggregateInventoryId } from '../game/construction';
import type { MinistryId } from '../game/ministries';
import type { GameState } from '../game/types';
import { AggregateWorkDecision } from './AggregateWorkDecision';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionProjects } from './ConstructionProjects';
import { ConstructionSections } from './ConstructionSections';
import { Explain } from './Explain';
import './constructionPresentation.css';

export function ServiceWorks({ ministry, state, facilities, controls, focus, strategic, onReference }: {
  ministry: MinistryId; state: GameState; controls: ConstructionControls; focus?: ConstructionFocus;
  facilities: readonly { id: AggregateInventoryId; name: string; Icon: LucideIcon }[];
  strategic?: ReactNode;
  onReference?: (reference: import('../game/types').NewsReference) => void;
}) {
  const proposal = focus?.proposal;
  const requested = proposal && 'aggregate' in proposal && facilities.some(item => item.id === proposal.aggregate)
    ? { id: proposal.aggregate, target: proposal.target, regionId: proposal.regionId } : undefined;
  const [objective, setObjective] = useState<{ id: AggregateInventoryId; target?: number; regionId?: string } | undefined>(requested);
  const directory = useRef<HTMLDivElement>(null);
  const facilityList = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!focus?.projectId) return;
    Array.from(directory.current?.querySelectorAll<HTMLElement>('[data-project-id]') ?? [])
      .find(node => node.dataset.projectId === focus.projectId)?.scrollIntoView({ block: 'center' });
  }, [focus?.projectId]);
  useEffect(() => {
    if (!focus?.facilityId) return;
    const row = Array.from(facilityList.current?.children ?? []).find(node => node.getAttribute('data-facility-id') === focus.facilityId);
    row?.scrollIntoView({ block: 'center' });
    row?.querySelector('button')?.focus({ preventScroll: true });
  }, [focus?.facilityId]);
  const editable = canExerciseExecutive(state);
  return <>
    <ConstructionSections strategic={strategic} aggregate={facilities.length > 0 && <>
      <p className="transport-caption">El Ministerio distribuye las obras del plan nacional según las necesidades de cada región. Si lo desea, también puede estudiar una ampliación en un territorio concreto. Cada instalación estará disponible cuando terminen todos sus trabajos.</p>
      <ul className="service-work-list" ref={facilityList}>{facilities.map(({ id, name, Icon }) => {
        const { existing, committed, target } = aggregateConstructionPosition(state, id, controls.geography);
        const waiting = Math.max(0, target - existing - committed);
        const estimate = waiting ? aggregateConstructionQuote(state, id, target, controls.geography).project?.cost : undefined;
        return <li key={id} data-facility-id={id} data-focused={focus?.facilityId === id || undefined}>
          <div className="service-work-label"><Icon size={20} aria-hidden="true" /><strong>{name}</strong></div>
          <dl className="service-work-stocks">
            <div><dt>Inventario</dt><dd><Explain title="Instalaciones entregadas" content="Instalaciones existentes al inicio de la campaña y las que se han terminado en las regiones bajo control del Gobierno. Su capacidad de funcionamiento también depende de los servicios que las utilizan.">{quantity(existing)}</Explain></dd></div>
            <div><dt>Obras aprobadas</dt><dd><Explain title="Obras aprobadas" content="Instalaciones ya encargadas y aún pendientes de entrega, incluidas las obras suspendidas.">{quantity(committed)}</Explain></dd></div>
            <div><dt>Objetivo</dt><dd><Explain title="Objetivo nacional" content={waiting ? 'Quedan ' + quantity(waiting) + ' unidades por encargar.' + (estimate === undefined ? '' : ' Coste estimado: ' + money(estimate) + '.') : 'Las instalaciones en servicio y las que ya se han encargado bastan para alcanzar el objetivo vigente.'}>{quantity(target)}</Explain></dd></div>
          </dl>
          <button type="button" className="treasury-action" aria-label={(editable ? 'Fijar objetivo de ' : 'Consultar objetivo de ') + name}
            aria-haspopup="dialog" onClick={() => setObjective({ id })}>{editable ? 'Fijar objetivo' : 'Consultar objetivo'}</button>
        </li>;
      })}</ul>
    </>} followUp={<div ref={directory}>
      <ConstructionProjects state={state} update={controls.update} ministry={ministry} focusedId={focus?.projectId} onReference={onReference} />
    </div>} />
    {objective && <AggregateWorkDecision key={objective.id} state={state} id={objective.id} initialTarget={objective.target} initialRegionId={objective.regionId} controls={controls} close={() => setObjective(undefined)} />}
  </>;
}
