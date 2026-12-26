import { useId, useMemo, useState } from 'react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { aggregateConstructionPosition, aggregateConstructionRegions, evaluateConstruction, proposeConstruction, type AggregateInventoryId } from '../game/construction';
import { INTERIOR_INFRASTRUCTURES, type InteriorInventoryId } from '../game/interior/profile';
import { JUSTICE_FACILITIES, justiceProfile, type JusticeFacilityId } from '../game/justice/profile';
import { TRANSPORT_INVENTORIES, type TransportInventoryId } from '../game/transport/catalog';
import { territorialDecisionAvailable } from '../game/territory/orders';
import type { GameState } from '../game/types';
import { ConstructionAssessment, ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls } from './ConstructionPanel';
import { Explain } from './Explain';
import { ordinaryIcons, interiorWorkIcons, justiceWorkIcons } from './transportWorksIcons';
import { TreasuryDialog } from './TreasuryDialog';
import './territorialDecision.css';

export function AggregateWorkDecision({ state, id, initialTarget, initialRegionId, controls, close }: {
  state: GameState; id: AggregateInventoryId; initialTarget?: number; initialRegionId?: string;
  controls: Pick<ConstructionControls, 'update' | 'geography'>; close: () => void;
}) {
  const interiorId = Object.hasOwn(INTERIOR_INFRASTRUCTURES, id) ? id as InteriorInventoryId : undefined;
  const justiceId = Object.hasOwn(JUSTICE_FACILITIES, id) ? id as JusticeFacilityId : undefined;
  const transportId = id as TransportInventoryId;
  const definition = interiorId ? INTERIOR_INFRASTRUCTURES[interiorId] : justiceId ? JUSTICE_FACILITIES[justiceId] : TRANSPORT_INVENTORIES[transportId];
  const { geography } = controls;
  const [regionId, setRegionId] = useState(initialRegionId ?? '');
  const position = aggregateConstructionPosition(state, id, geography, regionId || undefined);
  const [target, setTarget] = useState(initialTarget ?? position.target);
  const input = useId();
  const regions = aggregateConstructionRegions(state, id, geography);
  const proposal = { aggregate: id, target, regionId: regionId || undefined };
  const draft = useMemo(() => evaluateConstruction(state, proposal, geography),
    [id, target, regionId, geography, state.currentDate, state.construction, state.finance, state.territorialEconomy, state.regionControllers,
      state.civic.cabinet, state.civic.contacts, state.nations, state.playerNationId, state.enterprises, state.interior, state.justice,
      state.transport, state.territorialManagement]);
  const quantityToBuild = draft.project && draft.project.ministry !== 'industria'
    ? draft.project.aggregate?.allocations.reduce((sum, row) => sum + row.amount, 0) : undefined;
  const authorized = canExerciseExecutive(state) && (!regionId || territorialDecisionAvailable(state, regionId, geography));
  const canSave = authorized && !draft.error && (regionId ? !!draft.project : target !== position.target || !!draft.project);
  const places = id === 'prisiones' && justiceProfile(state.playerNationId)?.placesPerPrison;
  return <TreasuryDialog title={definition.name} subtitle="Construcción agregada" icon={interiorId ? interiorWorkIcons[interiorId] : justiceId ? justiceWorkIcons[justiceId] : ordinaryIcons[transportId]}
    closeLabel="Cerrar objetivo de construcción" onClose={close} className="construction-dialog" footer={<>
      <button type="button" className="treasury-action treasury-action-quiet" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!canSave} onClick={() => {
        controls.update(previous => proposeConstruction(previous, proposal, geography));
        close();
      }}>{draft.project ? 'Aprobar ampliación' : 'Guardar objetivo'}</button>
    </>}>
    <dl className="construction-objective-totals">
      <ConstructionMetric label="Inventario entregado" explanation="Instalaciones del inicio de la campaña y ampliaciones ya terminadas. La capacidad del servicio depende también de sus recursos de funcionamiento.">
        {quantity(position.existing)} {definition.unit}
      </ConstructionMetric>
      <ConstructionMetric label="Obras aprobadas" explanation="Unidades encargadas pendientes de entrega, incluidas las obras suspendidas.">
        {quantity(position.committed)} {definition.unit}
      </ConstructionMetric>
      <ConstructionMetric label="Ampliación nueva" explanation="Unidades que faltan para alcanzar el objetivo tras contar el inventario existente y las obras ya encargadas.">
        {draft.error ? '—' : quantity(quantityToBuild ?? 0) + ' ' + definition.unit}
      </ConstructionMetric>
    </dl>
    <div className="construction-controls territory-work-scope">
      <label>Ámbito de la obra
        <select aria-label="Ámbito de la obra" value={regionId} onChange={event => {
          const selected = event.currentTarget.value;
          setRegionId(selected);
          setTarget(aggregateConstructionPosition(state, id, geography, selected || undefined).target);
        }}>
          <option value="">Nacional · reparto automático</option>
          {regionId && !regions.some(region => region.id === regionId) && <option value={regionId}>Región no disponible</option>}
          {regions.map(region => <option value={region.id} key={region.id}>{region.name}</option>)}
        </select>
      </label>
    </div>
    <div className="construction-objective-control">
      <label htmlFor={input}>{regionId ? 'Inventario regional tras la ampliación' : 'Objetivo nacional'} ({definition.unit})</label>
      <input id={input} type="number" step={1} min={position.existing} max={interiorId || justiceId ? 10_000 : undefined}
        aria-invalid={!!draft.error} value={Number.isFinite(target) ? target : ''} onChange={event => setTarget(event.currentTarget.valueAsNumber)} />
    </div>
    {regionId && <p className="construction-note">Toda la ampliación se ejecutará en la región elegida. Lo entregado y lo comprometido cuentan también para el inventario y los objetivos nacionales.</p>}
    {!!places && !!quantityToBuild && <p className="construction-note"><Explain title="Plazas físicas previstas"
      content={quantity(places) + ' plazas de referencia por centro, disponibles tras la entrega. La operación depende de pagos y conservación.'}>
      {quantity(places * quantityToBuild)} plazas físicas nuevas
    </Explain></p>}
    {draft.error && <p className="construction-note" role="status" data-tone="risk">{draft.error}</p>}
    {!authorized && <p className="construction-note" role="status">{regionId
      ? 'Puedes consultar la estimación. Para aprobar esta obra hacen falta competencias ejecutivas y control de la región.'
      : 'Puedes consultar la estimación. Solo el Gobierno en ejercicio puede aprobar el objetivo y encargar las obras.'}</p>}
    {draft.project && <ConstructionAssessment state={state} assessment={draft} investmentBasis={
      money(definition.cost / 1000) + ' por ' + (definition.unit === 'km' ? 'kilómetro' : 'unidad') + ' de referencia, multiplicado por el volumen pendiente de encargar.'
    } />}
    {!draft.project && !draft.error && <p className="construction-note">El inventario y las obras en cartera cubren el objetivo.</p>}
  </TreasuryDialog>;
}
