import { useEffect, useRef, useState } from 'react';
import { HardHat, type LucideIcon } from 'lucide-react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { aggregateConstructionPosition, aggregateConstructionQuote, type AggregateInventoryId } from '../game/construction';
import { getMinistryById, type MinistryId } from '../game/ministries';
import type { GameState } from '../game/types';
import { AggregateWorkDecision } from './AggregateWorkDecision';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionProjects } from './ConstructionProjects';
import { Explain } from './Explain';
import './constructionPresentation.css';

export function ServiceWorks({ ministry, state, facilities, controls, focus }: {
  ministry: MinistryId; state: GameState; controls: ConstructionControls; focus?: ConstructionFocus;
  facilities: readonly { id: AggregateInventoryId; name: string; Icon: LucideIcon }[];
}) {
  const proposal = focus?.proposal;
  const requested = proposal && 'aggregate' in proposal && facilities.some(item => item.id === proposal.aggregate)
    ? { id: proposal.aggregate, target: proposal.target, regionId: proposal.regionId } : undefined;
  const [objective, setObjective] = useState<{ id: AggregateInventoryId; target?: number; regionId?: string } | undefined>(requested);
  const directory = useRef<HTMLElement>(null);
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
    <section className="transport-section">
      <h3>Planificación de instalaciones</h3>
      <p className="transport-caption">El ministerio reparte las obras del objetivo nacional según las necesidades de cada región. También puedes estudiar una ampliación en una región concreta. Las instalaciones se incorporan al inventario al terminar todos los trabajos.</p>
      <ul className="service-work-list" ref={facilityList}>{facilities.map(({ id, name, Icon }) => {
        const { existing, committed, target } = aggregateConstructionPosition(state, id, controls.geography);
        const waiting = Math.max(0, target - existing - committed);
        const estimate = waiting ? aggregateConstructionQuote(state, id, target, controls.geography).project?.cost : undefined;
        return <li key={id} data-facility-id={id} data-focused={focus?.facilityId === id || undefined}>
          <div className="service-work-label"><Icon size={20} aria-hidden="true" /><strong>{name}</strong></div>
          <dl className="service-work-stocks">
            <div><dt>Inventario</dt><dd><Explain title="Instalaciones entregadas" content="Instalaciones iniciales y obras completadas en regiones bajo control del Gobierno. Su capacidad operativa depende de los servicios que las usan.">{quantity(existing)}</Explain></dd></div>
            <div><dt>Obras aprobadas</dt><dd><Explain title="Obras aprobadas" content="Unidades encargadas que todavía no se han entregado. Incluye las obras suspendidas.">{quantity(committed)}</Explain></dd></div>
            <div><dt>Objetivo</dt><dd><Explain title="Objetivo nacional" content={waiting ? 'Quedan ' + quantity(waiting) + ' unidades por encargar.' + (estimate === undefined ? '' : ' Coste estimado: ' + money(estimate) + '.') : 'El objetivo vigente ya está cubierto entre unidades en servicio y obras en curso.'}>{quantity(target)}</Explain></dd></div>
          </dl>
          <button type="button" className="treasury-action" aria-label={(editable ? 'Fijar objetivo de ' : 'Consultar objetivo de ') + name}
            aria-haspopup="dialog" onClick={() => setObjective({ id })}>{editable ? 'Fijar objetivo' : 'Consultar objetivo'}</button>
        </li>;
      })}</ul>
    </section>
    <section className="transport-section" ref={directory}>
      <div className="treasury-section-head"><h3><HardHat size={17} aria-hidden="true" /> Obras de {getMinistryById(ministry).name}</h3></div>
      <ConstructionProjects state={state} update={controls.update} ministry={ministry} focusedId={focus?.projectId} />
    </section>
    {objective && <AggregateWorkDecision key={objective.id} state={state} id={objective.id} initialTarget={objective.target} initialRegionId={objective.regionId} controls={controls} close={() => setObjective(undefined)} />}
  </>;
}
