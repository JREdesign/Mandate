import { useEffect, useMemo, useRef, useState } from 'react';
import { HardHat } from 'lucide-react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { aggregateConstructionQuote, evaluateConstruction, proposeConstruction } from '../game/construction';
import { TRANSPORT_INVENTORIES, transportInventories, type TransportInventoryId } from '../game/transport/catalog';
import { inventoryPosition, ordinaryInventory } from '../game/transport/inventory';
import type { GameState } from '../game/types';
import { ConstructionAssessment, ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionProjects } from './ConstructionProjects';
import { Explain } from './Explain';
import { TransportStrategicChoices } from './TransportConstruction';
import { TransportOperations } from './TransportOperations';
import { ordinaryIcons } from './transportWorksIcons';
import { TreasuryDialog } from './TreasuryDialog';

function AggregateDecision({ state, id, initialTarget, update, close }: {
  state: GameState; id: TransportInventoryId; initialTarget?: number; update: ConstructionControls['update']; close: () => void;
}) {
  const definition = TRANSPORT_INVENTORIES[id];
  const position = inventoryPosition(state, id);
  const [target, setTarget] = useState(initialTarget ?? position.target);
  const draft = useMemo(() => evaluateConstruction(state, { aggregate: id, target }),
    [id, target, state.currentDate, state.construction, state.finance, state.territorialEconomy, state.regionControllers,
      state.civic.cabinet, state.civic.contacts, state.nations, state.playerNationId, state.enterprises]);
  const quantityToBuild = draft.project?.ministry === 'transporte'
    ? draft.project.aggregate?.allocations.reduce((sum, row) => sum + row.amount, 0) : undefined;
  const canSave = canExerciseExecutive(state) && !draft.error && (target !== position.target || !!draft.project);
  return <TreasuryDialog title={definition.name} subtitle="Construcción agregada" icon={ordinaryIcons[id]} closeLabel="Cerrar objetivo de construcción"
    onClose={close} className="construction-dialog" footer={<>
      <button type="button" className="treasury-action treasury-action-quiet" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!canSave} onClick={() => {
        update(previous => proposeConstruction(previous, { aggregate: id, target }));
        close();
      }}>{draft.project ? 'Aprobar ampliación' : 'Guardar objetivo'}</button>
    </>}>
    <dl className="construction-objective-totals">
      <ConstructionMetric label="En servicio" explanation="Referencia de apertura más las ampliaciones públicas completamente entregadas.">
        {quantity(position.existing)} {definition.unit}
      </ConstructionMetric>
      <ConstructionMetric label="En cartera" explanation="Volumen completo encargado en obras abiertas, incluidas las suspendidas. Se incorpora al inventario tras la entrega.">
        {quantity(position.committed)} {definition.unit}
      </ConstructionMetric>
      <ConstructionMetric label="Ampliación nueva" explanation="Del objetivo se resta lo que está en servicio y el volumen ya comprometido. El expediente incorpora el reparto territorial que resulta de la evaluación.">
        {draft.error ? '—' : `${quantity(quantityToBuild ?? 0)} ${definition.unit}`}
      </ConstructionMetric>
    </dl>
    <div className="construction-objective-control">
      <label htmlFor="construction-national-target">Objetivo nacional ({definition.unit})</label>
      <input id="construction-national-target" type="number" step={1} min={position.existing}
        aria-invalid={!!draft.error} value={Number.isFinite(target) ? target : ''} onChange={event => setTarget(event.currentTarget.valueAsNumber)} />
    </div>
    {draft.error && <p className="construction-note" role="status" data-tone="risk">{draft.error}</p>}
    {draft.project && <ConstructionAssessment state={state} assessment={draft} investmentBasis={
      `${money(definition.cost / 1000)} por ${definition.unit === 'km' ? 'kilómetro' : 'unidad'} de referencia, multiplicado por el volumen pendiente de encargar.`
    } />}
    {!draft.project && !draft.error && <p className="construction-note">El inventario y las obras en cartera cubren el objetivo.</p>}
  </TreasuryDialog>;
}

export function TransportWorks({ state, controls, focus }: { state: GameState; controls: ConstructionControls; focus?: ConstructionFocus }) {
  const stock = useMemo(() => ordinaryInventory(state), [state.construction?.projects, state.territorialEconomy?.history.initial]);
  const aggregate = focus?.proposal && 'aggregate' in focus.proposal ? focus.proposal : undefined;
  const [objective, setObjective] = useState<{ aggregate: TransportInventoryId; target?: number } | undefined>(aggregate);
  const operations = useRef<HTMLElement>(null);
  const directory = useRef<HTMLElement>(null);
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
    <section className="transport-section">
      <h3>Construcción estratégica</h3>
      <TransportStrategicChoices state={state} controls={controls} focus={focus} />
    </section>
    <section className="transport-section transport-operations-section" ref={operations}>
      <h3>Operaciones de infraestructuras</h3>
      <TransportOperations state={state} controls={controls} focus={focus?.tab === 'operaciones' ? focus : undefined} />
    </section>
    <section className="transport-section">
      <h3>Construcción agregada</h3>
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
            <td><Explain title="Inventario en servicio" content={<span className="tooltip-copy">Cantidades iniciales y obras entregadas hasta {state.currentDate}. El inventario coincide con el de las fichas territoriales.</span>}>{quantity(existing)} {definition.unit}</Explain></td>
            <td><Explain title="Objetivo vigente" content={<span className="tooltip-copy">Último objetivo aprobado. Si el inventario supera el objetivo, se conserva lo ya entregado.</span>}>{quantity(target)} {definition.unit}</Explain></td>
            <td><Explain title="Ampliaciones encargadas" content={<span className="tooltip-copy">Suma de las cantidades correspondientes a obras abiertas. Avance medio ponderado por su coste.</span>}>
              {quantity(committed)}{value > 0 && <small>{quantity(100 * weighted / value)} % · {money(value)}</small>}
            </Explain></td>
            <td><Explain title="Pendiente de encargar" content={<span className="tooltip-copy">Diferencia entre objetivo, inventario y obras comprometidas. Coste calculado con el reparto y el catálogo de construcción.</span>}>
              {quantity(Math.max(0, target - existing - committed))}{estimate !== undefined && <small>{money(estimate)}</small>}
            </Explain></td>
            <td><button type="button" className="treasury-action" aria-label={'Fijar objetivo de ' + definition.name} aria-haspopup="dialog"
              onClick={() => setObjective({ aggregate: id })}>Fijar objetivo</button></td>
          </tr>;
        })}</tbody>
      </table>
    </section>
    <section className="transport-section" ref={directory}>
      <div className="treasury-section-head"><h3><HardHat size={17} aria-hidden="true" /> Obras de Transporte</h3></div>
      <ConstructionProjects state={state} update={controls.update} ministry="transporte" focusedId={focus?.projectId} />
    </section>
    {objective && <AggregateDecision key={objective.aggregate} state={state} id={objective.aggregate} initialTarget={objective.target}
      update={controls.update} close={() => setObjective(undefined)} />}
  </div>;
}
