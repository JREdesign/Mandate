import { useId, useMemo, useState } from 'react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { aggregateConstructionPosition, aggregateConstructionRegions, evaluateConstruction, proposeConstruction, type AggregateInventoryId } from '../game/construction';
import { INTERIOR_INFRASTRUCTURES, type InteriorInventoryId } from '../game/interior/profile';
import { JUSTICE_FACILITIES, justiceProfile, type JusticeFacilityId } from '../game/justice/profile';
import { TRANSPORT_INVENTORIES, type TransportInventoryId } from '../game/transport/catalog';
import { ECONOMY_INVENTORIES, type EconomyInventoryId } from '../game/economy/portfolioCatalog';
import { economicWorkIcons } from './economicIcons';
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
  const economyId = Object.hasOwn(ECONOMY_INVENTORIES, id) ? id as EconomyInventoryId : undefined;
  const transportId = id as TransportInventoryId;
  const definition = interiorId ? INTERIOR_INFRASTRUCTURES[interiorId] : justiceId ? JUSTICE_FACILITIES[justiceId]
    : economyId ? { ...ECONOMY_INVENTORIES[economyId], unit: 'unidades' } : TRANSPORT_INVENTORIES[transportId];
  const singularUnit: Record<string, string> = { unidades: 'unidad', centros: 'centro' };
  const sizeLabel = (size: number) => `${quantity(size)} ${size === 1 ? singularUnit[definition.unit] ?? definition.unit : definition.unit}`;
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
  return <TreasuryDialog title={definition.name} subtitle="Ampliación de instalaciones" icon={interiorId ? interiorWorkIcons[interiorId] : justiceId ? justiceWorkIcons[justiceId]
    : economyId ? economicWorkIcons[economyId] : ordinaryIcons[transportId]}
    closeLabel="Cerrar objetivo de construcción" onClose={close} className="construction-dialog" footer={<>
      <button type="button" className="treasury-action treasury-action-quiet" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!canSave} onClick={() => {
        controls.update(previous => proposeConstruction(previous, proposal, geography));
        close();
      }}>{draft.project ? 'Aprobar ampliación' : 'Guardar objetivo'}</button>
    </>}>
    <dl className="construction-objective-totals">
      <ConstructionMetric label="Inventario entregado" explanation="Total de instalaciones que ya existían al inicio de la campaña y las que se han terminado desde entonces. Su capacidad también depende de los recursos de funcionamiento.">
        {sizeLabel(position.existing)}
      </ConstructionMetric>
      <ConstructionMetric label="Obras aprobadas" explanation="Instalaciones ya encargadas que todavía no se han entregado, incluidas aquellas cuya construcción se ha suspendido.">
        {sizeLabel(position.committed)}
      </ConstructionMetric>
      <ConstructionMetric label="Ampliación nueva" explanation="Instalaciones adicionales que hay que encargar para lograr el objetivo, descontando las que existen y las que ya se están construyendo.">
        {draft.error ? '—' : sizeLabel(quantityToBuild ?? 0)}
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
      <input id={input} type="number" step={1} min={position.existing} max={interiorId || justiceId || economyId ? 10_000 : undefined}
        aria-invalid={!!draft.error} value={Number.isFinite(target) ? target : ''} onChange={event => setTarget(event.currentTarget.valueAsNumber)} />
    </div>
    {regionId && <p className="construction-note">Todas las instalaciones adicionales se construirán en la región elegida. Las entregadas y las ya encargadas cuentan también para alcanzar el objetivo nacional.</p>}
    {!!places && !!quantityToBuild && <p className="construction-note"><Explain title="Plazas físicas previstas"
      content={quantity(places) + ' plazas físicas previstas por centro una vez terminado. Las plazas que puedan utilizarse dependerán de la financiación y el mantenimiento.'}>
      {quantity(places * quantityToBuild)} plazas físicas nuevas
    </Explain></p>}
    {draft.error && <p className="construction-note" role="status" data-tone="risk">{draft.error}</p>}
    {!authorized && <p className="construction-note" role="status">{regionId
      ? 'Puede consultar la estimación. Para aprobar la obra necesita ejercer el Gobierno y tener control efectivo de la región.'
      : 'Puede consultar la estimación, pero solo el Gobierno en ejercicio puede aprobar el objetivo y encargar las obras.'}</p>}
    {draft.project && <ConstructionAssessment state={state} assessment={draft} investmentBasis={
      money(definition.cost / 1000) + ' por ' + (definition.unit === 'km' ? 'kilómetro' : 'unidad') + ' de referencia, multiplicado por el número de unidades que aún quedan por encargar.'
    } />}
    {!draft.project && !draft.error && <p className="construction-note">Las instalaciones existentes y las obras ya encargadas bastan para alcanzar el objetivo.</p>}
  </TreasuryDialog>;
}
