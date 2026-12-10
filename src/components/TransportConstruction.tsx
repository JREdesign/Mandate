import { useEffect, useState } from 'react';
import { proposeConstruction, setConstructionStatus, setTransportOperation } from '../game/construction';
import { routeKm, terminalUse, TRANSPORT_CATALOG, transportAccess, transportNetwork, type TransportKind, type TransportPoint } from '../game/transportInfrastructure';
import { latestEconomy } from '../game/economy/accounts';
import type { GameState } from '../game/types';
import type { ConstructionControls } from './ConstructionPanel';

const button = 'map-control border border-mandate-border px-2 py-1 text-xs';
const quantity = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });

export function TransportConstruction({ state, controls, operations }: { state: GameState; controls: ConstructionControls; operations: boolean }) {
  const [kind, setKind] = useState<TransportKind>('autovia');
  const [points, setPoints] = useState<TransportPoint[]>([]);
  const [capacityIndex, setCapacityIndex] = useState(0);
  const [target, setTarget] = useState('');
  const [notice, setNotice] = useState('');
  const { selectPoint, showDraft, update } = controls;
  useEffect(() => () => { selectPoint(); showDraft([]); }, [selectPoint, showDraft]);
  useEffect(() => showDraft(operations ? [] : points), [operations, points, showDraft]);
  const definition = TRANSPORT_CATALOG[kind];
  const proposal = { transportKind: kind, points, capacity: definition.sizes[capacityIndex] ?? 0 };
  const preview = proposeConstruction(state, proposal);
  const project = preview !== state ? preview.construction?.projects.at(-1) : undefined;
  const network = transportNetwork(state.construction?.transport);
  const asset = network.find(item => item.id === target);
  const statistics = asset && !definition.line && state.territorialEconomy
    ? latestEconomy(state.territorialEconomy).regions[asset.points[0].regionId] : undefined;
  const terminal = asset && statistics ? terminalUse(asset, statistics.population, statistics.realGdp) : undefined;
  return <div className="space-y-3">
    <label className="block text-sm">Tipo de infraestructura <select className="bg-mandate-canvas" value={kind} onChange={event => {
      setKind(event.target.value as TransportKind); setPoints([]); setCapacityIndex(0); setTarget(''); selectPoint();
    }}>
      {Object.entries(TRANSPORT_CATALOG).map(([id, item]) => <option value={id} key={id}>{item.name}</option>)}
    </select></label>
    {operations ? <>
      <label className="block text-sm">Infraestructura <select className="bg-mandate-canvas" value={target} onChange={event => setTarget(event.target.value)}>
        <option value="">Selecciona un tramo o emplazamiento</option>
        {network.filter(item => item.kind === kind).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      {asset && <>
        <p>{quantity(asset.capacity)} {definition.unit} · Nivel {asset.level} · Conservación {quantity(asset.condition * 100)} % · {asset.status}</p>
        <p>Acceso regional {quantity(100 * transportAccess(network, asset.points[0].regionId))} %</p>
        {terminal && <p>Utilización simulada {quantity(terminal.served)} de {quantity(terminal.capacity)} {definition.unit} · Demanda {quantity(terminal.demand)}</p>}
        <div className="flex flex-wrap gap-2">
          {(['ampliar', 'modernizar', 'rehabilitar', 'desmantelar'] as const).map(action => <button key={action} type="button" className={button}
            disabled={proposeConstruction(state, { action, transportId: asset.id }) === state}
            onClick={() => update(current => proposeConstruction(current, { action, transportId: asset.id }))}>{action}</button>)}
          {asset.status !== 'cerrada' && <>
            <button type="button" className={button} onClick={() => update(current => setTransportOperation(current, asset.id, asset.status === 'operativa' ? 'inactiva' : 'operativa'))}>
              {asset.status === 'operativa' ? 'Suspender actividad' : 'Reactivar'}</button>
            <button type="button" className={button} onClick={() => update(current => setTransportOperation(current, asset.id, 'cerrada'))}>Clausurar</button>
          </>}
        </div>
      </>}
    </> : <>
      {!definition.line && <label className="block text-sm">Capacidad <select className="bg-mandate-canvas" value={capacityIndex}
        onChange={event => setCapacityIndex(Number(event.target.value))}>
        {definition.sizes.map((value, index) => <option key={value} value={index}>{quantity(value)} {definition.unit}</option>)}
      </select></label>}
      <div className="flex gap-2">
        <button type="button" className={button} onClick={() => {
          setNotice('Selecciona el punto sobre el mapa.');
          selectPoint(point => {
            if (point) setPoints(current => [...(definition.line ? current : []), { ...point.location, regionId: point.regionId }]);
            setNotice(point ? '' : 'El punto debe estar bajo control español.');
          });
        }}>{definition.line ? 'Añadir punto al trazado' : 'Elegir emplazamiento'}</button>
        {!!points.length && <button type="button" className={button} onClick={() => setPoints(current => current.slice(0, -1))}>Quitar último punto</button>}
      </div>
      {!!points.length && <p>{points.map(point => state.territorialEconomy?.regions[point.regionId]?.name).join(' → ')}
        {definition.line && ' · ' + quantity(routeKm(points)) + ' km'}</p>}
      {!!points.length && !project && <p className="text-sm text-mandate-muted">
        {definition.line ? 'El trazado necesita al menos dos puntos y una longitud de 2 a 850 km.'
          : kind === 'puerto' ? 'El puerto necesita un emplazamiento próximo al litoral.' : 'El emplazamiento no cumple los requisitos.'}
      </p>}
      {project && <div>
        <p>{quantity(project.cost * 1000)} M USD · {project.months} meses de referencia</p>
        <button type="button" className={button} onClick={() => { update(current => proposeConstruction(current, proposal)); setPoints([]); setNotice('Proyecto aprobado.'); }}>
          Aprobar proyecto
        </button>
      </div>}
      {notice && <p role="status">{notice}</p>}
    </>}
    <ul className="portfolio-activity">
      {state.construction?.projects.filter(item => item.ministry === 'transporte').map(item => <li key={item.id}>
        <h4>{item.name} · {item.action}</h4>
        <p>{item.status} · {quantity(item.progress * 100)} % · {quantity(item.spent * 1000)} de {quantity(item.cost * 1000)} M USD</p>
        {!!item.delays.length && <p>{item.delays.join(' · ')}</p>}
        {item.status !== 'finalizado' && item.status !== 'cancelado' && <>
          <button type="button" className={button} onClick={() => update(current => setConstructionStatus(current, item.id, item.status === 'suspendido' ? 'planificado' : 'suspendido'))}>
            {item.status === 'suspendido' ? 'Reanudar obra' : 'Suspender obra'}
          </button>
          <button type="button" className={button} onClick={() => update(current => setConstructionStatus(current, item.id, 'cancelado'))}>Cancelar obra</button>
        </>}
      </li>)}
    </ul>
  </div>;
}
