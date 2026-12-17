import { useId, useMemo, useState } from 'react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { evaluateConstruction, proposeConstruction, type AggregateInventoryId } from '../game/construction';
import { interiorInventoryPosition } from '../game/interior/inventory';
import { INTERIOR_INFRASTRUCTURES, type InteriorInventoryId } from '../game/interior/profile';
import { justiceInventoryPosition } from '../game/justice/inventory';
import { JUSTICE_FACILITIES, justiceProfile, type JusticeFacilityId } from '../game/justice/profile';
import { TRANSPORT_INVENTORIES, type TransportInventoryId } from '../game/transport/catalog';
import { inventoryPosition } from '../game/transport/inventory';
import type { GameState } from '../game/types';
import { ConstructionAssessment, ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls } from './ConstructionPanel';
import { Explain } from './Explain';
import { ordinaryIcons, interiorWorkIcons, justiceWorkIcons } from './transportWorksIcons';
import { TreasuryDialog } from './TreasuryDialog';

export function AggregateWorkDecision({ state, id, initialTarget, controls, close }: {
  state: GameState; id: AggregateInventoryId; initialTarget?: number; controls: ConstructionControls; close: () => void;
}) {
  const interiorId = Object.hasOwn(INTERIOR_INFRASTRUCTURES, id) ? id as InteriorInventoryId : undefined;
  const justiceId = Object.hasOwn(JUSTICE_FACILITIES, id) ? id as JusticeFacilityId : undefined;
  const transportId = id as TransportInventoryId;
  const definition = interiorId ? INTERIOR_INFRASTRUCTURES[interiorId] : justiceId ? JUSTICE_FACILITIES[justiceId] : TRANSPORT_INVENTORIES[transportId];
  const position = interiorId ? interiorInventoryPosition(state, interiorId, undefined, controls.geography)
    : justiceId ? justiceInventoryPosition(state, justiceId, undefined, controls.geography) : inventoryPosition(state, transportId);
  const [target, setTarget] = useState(initialTarget ?? position.target);
  const input = useId();
  const draft = useMemo(() => evaluateConstruction(state, { aggregate: id, target }, controls.geography),
    [id, target, controls.geography, state.currentDate, state.construction, state.finance, state.territorialEconomy, state.regionControllers,
      state.civic.cabinet, state.civic.contacts, state.nations, state.playerNationId, state.enterprises, state.interior, state.justice]);
  const quantityToBuild = draft.project && draft.project.ministry !== 'industria'
    ? draft.project.aggregate?.allocations.reduce((sum, row) => sum + row.amount, 0) : undefined;
  const canSave = canExerciseExecutive(state) && !draft.error && (target !== position.target || !!draft.project);
  const places = id === 'prisiones' && justiceProfile(state.playerNationId)?.placesPerPrison;
  return <TreasuryDialog title={definition.name} subtitle="Construcción agregada" icon={interiorId ? interiorWorkIcons[interiorId] : justiceId ? justiceWorkIcons[justiceId] : ordinaryIcons[transportId]}
    closeLabel="Cerrar objetivo de construcción" onClose={close} className="construction-dialog" footer={<>
      <button type="button" className="treasury-action treasury-action-quiet" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!canSave} onClick={() => {
        controls.update(previous => proposeConstruction(previous, { aggregate: id, target }, controls.geography));
        close();
      }}>{draft.project ? 'Aprobar ampliación' : 'Guardar objetivo'}</button>
    </>}>
    <dl className="construction-objective-totals">
      <ConstructionMetric label="En servicio" explanation="Referencia de apertura más las ampliaciones públicas completamente entregadas.">
        {quantity(position.existing)} {definition.unit}
      </ConstructionMetric>
      <ConstructionMetric label="En cartera" explanation="Volumen encargado en obras abiertas, incluidas las suspendidas. Se incorpora al inventario tras la entrega.">
        {quantity(position.committed)} {definition.unit}
      </ConstructionMetric>
      <ConstructionMetric label="Ampliación nueva" explanation="Del objetivo se resta lo que está en servicio y el volumen ya comprometido. El expediente incorpora el reparto territorial de la evaluación.">
        {draft.error ? '—' : quantity(quantityToBuild ?? 0) + ' ' + definition.unit}
      </ConstructionMetric>
    </dl>
    <div className="construction-objective-control">
      <label htmlFor={input}>Objetivo nacional ({definition.unit})</label>
      <input id={input} type="number" step={1} min={position.existing} max={interiorId || justiceId ? 10_000 : undefined}
        aria-invalid={!!draft.error} value={Number.isFinite(target) ? target : ''} onChange={event => setTarget(event.currentTarget.valueAsNumber)} />
    </div>
    {!!places && !!quantityToBuild && <p className="construction-note"><Explain title="Plazas físicas previstas"
      content={quantity(places) + ' plazas de referencia por centro, disponibles tras la entrega. La operación depende de pagos y conservación.'}>
      {quantity(places * quantityToBuild)} plazas físicas nuevas
    </Explain></p>}
    {draft.error && <p className="construction-note" role="status" data-tone="risk">{draft.error}</p>}
    {draft.project && <ConstructionAssessment state={state} assessment={draft} investmentBasis={
      money(definition.cost / 1000) + ' por ' + (definition.unit === 'km' ? 'kilómetro' : 'unidad') + ' de referencia, multiplicado por el volumen pendiente de encargar.'
    } />}
    {!draft.project && !draft.error && <p className="construction-note">El inventario y las obras en cartera cubren el objetivo.</p>}
  </TreasuryDialog>;
}
