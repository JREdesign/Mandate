import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { evaluateConstruction, proposeConstruction, setTransportOperation } from '../game/construction';
import { latestEconomy } from '../game/economy/accounts';
import { effectiveNetwork } from '../game/transport/services';
import { isCorridor, routeKm, TRANSPORT_CATALOG, type TransportKind } from '../game/transportInfrastructure';
import { networkTerminalUse, transportAccess } from '../game/transportNetwork';
import type { GameState } from '../game/types';
import { ConstructionAssessment, ConstructionMetric } from './ConstructionAssessment';
import { quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';

const operations = [
  ['ampliar', 'Ampliar'], ['modernizar', 'Modernizar'], ['rehabilitar', 'Rehabilitar'], ['desmantelar', 'Desmantelar'],
] as const;

export function TransportOperations({ state, controls, focus }: { state: GameState; controls: ConstructionControls; focus?: ConstructionFocus }) {
  const proposal = focus?.proposal && 'transportId' in focus.proposal ? focus.proposal : undefined;
  const network = useMemo(() => effectiveNetwork(state), [state.construction?.transport, state.transport?.condition]);
  const [target, setTarget] = useState(focus?.assetId ?? proposal?.transportId ?? '');
  const [kind, setKind] = useState<TransportKind>(() => network.find(item => item.id === target)?.kind ?? 'autovia');
  const { geography, update, openTransport } = controls;
  const asset = network.find(item => item.id === target);
  const definition = TRANSPORT_CATALOG[kind];
  const economy = state.territorialEconomy;
  const accounts = economy && latestEconomy(economy).regions;
  const physical = economy?.resources?.current.facilities;
  const statistics = asset && !definition.line ? accounts?.[asset.points[0].regionId] : undefined;
  const terminal = asset && statistics ? networkTerminalUse(network, asset, statistics.population, statistics.realGdp) : undefined;
  const recommended = proposal && asset?.id === proposal.transportId ? evaluateConstruction(state, proposal, geography) : undefined;
  const editable = canExerciseExecutive(state);
  const available = useMemo(() => asset && editable ? operations.map(([action, label]) => ({
    action, label, enabled: !!evaluateConstruction(state, { action, transportId: asset.id }, geography).project,
  })) : [], [asset, state, geography, editable]);

  return <div className="construction-operations">
    <div className="construction-controls">
      <label>Tipo de infraestructura <select value={kind} onChange={event => {
        setKind(event.target.value as TransportKind); setTarget('');
      }}>
        {Object.entries(TRANSPORT_CATALOG).map(([id, item]) => <option value={id} key={id}>{item.name}</option>)}
      </select></label>
      <label>Infraestructura existente <select value={target} onChange={event => setTarget(event.target.value)}>
        <option value="">Selecciona un tramo o emplazamiento</option>
        {network.filter(item => item.kind === kind).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
    </div>
    {asset && <>
      <dl className="construction-factor-values">
        <ConstructionMetric label={isCorridor(kind) ? 'Longitud' : 'Capacidad'} explanation="Longitud de la vía o capacidad de la instalación que está consultando, según el estado actual de la red.">
          {quantity(isCorridor(kind) ? routeKm(asset.points) : asset.capacity)} {definition.unit}
        </ConstructionMetric>
        <ConstructionMetric label="Nivel" explanation="Grado de desarrollo de la infraestructura. Puede aumentar tras realizar las ampliaciones o modernizaciones correspondientes.">
          {asset.level}
        </ConstructionMetric>
        <ConstructionMetric label="Conservación" explanation="Estado de conservación de la infraestructura. Depende de su mantenimiento, la financiación recibida y las obras de rehabilitación realizadas.">
          {quantity(asset.condition * 100)} %
        </ConstructionMetric>
        <ConstructionMetric label="Estado" explanation="Estado operativo de la instalación o vía en la red actual.">
          {asset.status}
        </ConstructionMetric>
        <ConstructionMetric label="Acceso regional" explanation="Facilidad de acceso al transporte en la región del primer punto de la infraestructura. Tiene en cuenta cómo está conectada y qué otras opciones de transporte existen.">
          {quantity(100 * transportAccess(network, asset.points[0].regionId, accounts, physical))} %
        </ConstructionMetric>
        {terminal && <>
          <ConstructionMetric label="Uso estimado" explanation="Estimación del volumen que atiende la terminal y de cuánto podría atender en un año. Tiene en cuenta su estado, conservación y demanda regional.">
            {quantity(terminal.served)} de {quantity(terminal.capacity)} {definition.unit}
          </ConstructionMetric>
          <ConstructionMetric label="Demanda de la terminal" explanation="Estimación de cuánto transporte se demanda al año según la actividad económica y la población de su entorno.">
            {quantity(terminal.demand)} {definition.unit}
          </ConstructionMetric>
        </>}
      </dl>
      {openTransport && <button type="button" className="treasury-link" onClick={() => openTransport(asset.id)}>
        Ver ficha de la infraestructura <ArrowUpRight size={14} aria-hidden="true" />
      </button>}
      {recommended && <ConstructionAssessment state={state} assessment={recommended} />}
      <div className="treasury-actions construction-operations-actions">
        {available.map(({ action, label, enabled }) => <button key={action} type="button"
          className={action === 'desmantelar' ? 'treasury-action construction-action-danger' : 'treasury-action'}
          disabled={!enabled} onClick={() => update(current => proposeConstruction(current, { action, transportId: asset.id }, geography))}>
          {label}
        </button>)}
        {editable && asset.status !== 'cerrada' && <>
          <button type="button" className={asset.status === 'operativa' ? 'treasury-action construction-action-caution' : 'treasury-action'}
            onClick={() => update(current => setTransportOperation(current, asset.id, asset.status === 'operativa' ? 'inactiva' : 'operativa'))}>
            {asset.status === 'operativa' ? 'Suspender actividad' : 'Reactivar'}
          </button>
          <button type="button" className="treasury-action construction-action-danger"
            onClick={() => update(current => setTransportOperation(current, asset.id, 'cerrada'))}>Clausurar</button>
        </>}
      </div>
      {!editable && <p className="transport-caption">Puede consultar la infraestructura. Solo el Gobierno en ejercicio puede autorizar obras o cambiar su funcionamiento.</p>}
    </>}
  </div>;
}
