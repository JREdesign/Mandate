import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { corridorQuote, evaluateConstruction, proposeConstruction, setTransportOperation } from '../game/construction';
import { isCorridor, routeKm, TRANSPORT_CATALOG, type TransportKind, type TransportPoint } from '../game/transportInfrastructure';
import { effectiveNetwork } from '../game/transport/services';
import { canExerciseExecutive } from '../game/constitution/rules';
import { MAX_ROUTE_POINTS, routeOptions, sampleRouteSegment } from '../game/transportGeography';
import { networkTerminalUse, transportAccess } from '../game/transportNetwork';
import { latestEconomy } from '../game/economy/accounts';
import type { GameState } from '../game/types';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionEstimate, ConstructionProjects, constructionButton as button, money, quantity } from './ConstructionEstimate';
import type { RouteCursor } from './routeEditing';

export function TransportConstruction({ state, controls, operations, focus, start, showProjects = true }: {
  state: GameState; controls: ConstructionControls; operations: boolean; focus?: ConstructionFocus; start?: TransportKind; showProjects?: boolean;
}) {
  const suggested = focus?.proposal;
  const newSite = suggested && 'transportKind' in suggested ? suggested : undefined;
  const operation = suggested && 'transportId' in suggested ? suggested : undefined;
  const network = useMemo(() => effectiveNetwork(state), [state.construction?.transport, state.transport?.condition]);
  const initialTarget = focus?.assetId ?? operation?.transportId ?? '';
  const [kind, setKind] = useState<TransportKind>(start ?? newSite?.transportKind ?? network.find(item => item.id === initialTarget)?.kind ?? 'autovia');
  const [points, setPoints] = useState<TransportPoint[]>(newSite?.points ?? []);
  const [capacityIndex, setCapacityIndex] = useState(() => Math.max(0, TRANSPORT_CATALOG[kind].sizes.indexOf(newSite?.capacity ?? 0)));
  const [target, setTarget] = useState(initialTarget);
  const [notice, setNotice] = useState('');
  const [drawing, setDrawing] = useState(!!start && isCorridor(start) && !!controls.geography);
  const [replace, setReplace] = useState<number>();
  const [hover, setHover] = useState<RouteCursor>();
  const { selectPoint, showDraft, editRoute, update, geography } = controls;
  const definition = TRANSPORT_CATALOG[kind];
  const corridor = isCorridor(kind) ? kind : undefined;
  const physical = state.territorialEconomy?.resources;
  const stateEconomy = state.territorialEconomy;
  const options = useMemo(() => corridor && geography ? routeOptions(state, geography, corridor) : undefined,
    [corridor, geography, state.regionControllers, network, physical]);
  const proposal = useMemo(() => ({ transportKind: kind, points, capacity: definition.sizes[capacityIndex] ?? 0 }),
    [kind, points, capacityIndex, definition]);
  const assessment = useMemo(() => !operations && points.length && (!drawing || points.at(-1)?.node)
    ? evaluateConstruction(state, proposal, geography) : undefined,
    [operations, drawing, proposal, geography, state.construction, stateEconomy, state.regionControllers, state.civic.cabinet, state.nations, state.currentDate]);
  const project = assessment?.project;
  const asset = network.find(item => item.id === target);
  const accounts = stateEconomy && latestEconomy(stateEconomy).regions;
  const statistics = asset && !definition.line ? accounts?.[asset.points[0].regionId] : undefined;
  const terminal = asset && statistics ? networkTerminalUse(network, asset, statistics.population, statistics.realGdp) : undefined;

  const nameOf = (point: TransportPoint | undefined) => !point ? 'Por elegir'
    : options?.anchors.find(anchor => anchor.point.node?.id === point.node?.id)?.name
      ?? options?.corridors.find(route => route.id === point.node?.id)?.name
      ?? stateEconomy?.regions[point.regionId]?.name ?? 'Punto geométrico';

  useEffect(() => () => { selectPoint(); showDraft([]); editRoute(); }, [selectPoint, showDraft, editRoute]);
  const pickSite = useCallback(() => selectPoint(point => {
    if (point) setPoints([{ ...point.location, regionId: point.regionId }]);
    setNotice(point ? '' : 'Elige un punto bajo control del país.');
  }), [selectPoint]);
  useEffect(() => {
    if (start && !isCorridor(start)) pickSite();
  }, [pickSite, start]);
  useEffect(() => showDraft(!operations && corridor ? points : []), [showDraft, operations, corridor, points]);
  function cancelDraft() {
    setDrawing(false);
    setReplace(undefined);
    setHover(undefined);
    setPoints([]);
    setNotice('');
    selectPoint();
  }

  useEffect(() => {
    if (!drawing || !corridor || !geography) return;
    const preview = (cursor: RouteCursor) => {
      const index = replace ?? points.length;
      const before = points[index - 1];
      const after = replace === undefined ? undefined : points[index + 1];
      const point = cursor.point;
      let error = !point ? 'Elige un punto terrestre bajo control español.' : undefined;
      if (point && (index === 0 || replace === points.length - 1) && !point.node) error = 'Selecciona un nodo funcional para este extremo.';
      if (!error && point && before) error = sampleRouteSegment(state, geography, before, point).error;
      if (!error && point && after) error = sampleRouteSegment(state, geography, point, after).error;
      return { from: before ?? after, to: point, next: before ? after : undefined, error };
    };
    editRoute({
      kind: corridor,
      onHover: setHover,
      onCancel: cancelDraft,
      preview,
      onPick: cursor => {
        const { error } = preview(cursor);
        if (error || !cursor.point) { setNotice(error ?? 'Punto no disponible.'); return; }
        if (replace === undefined && points.length >= MAX_ROUTE_POINTS) {
          setNotice('El trazado ha alcanzado el máximo de puntos.'); return;
        }
        const point = cursor.point;
        setPoints(previous => replace === undefined ? [...previous, point] : previous.map((saved, index) => index === replace ? point : saved));
        setReplace(undefined);
        setHover(undefined);
        setNotice('');
      },
    });
    return () => editRoute();
  }, [drawing, corridor, geography, points, replace, editRoute, selectPoint, state.regionControllers, state.nations, state.territorialEconomy]);

  const toolbar = drawing && corridor ? document.getElementById('construction-route-toolbar') : null;
  const hoverPoints = hover?.point ? replace === undefined ? [...points, hover.point] : points.map((point, index) => index === replace ? hover.point! : point) : points;
  const quote = corridor && toolbar ? corridorQuote(corridor, hoverPoints) : undefined;
  return <div className="space-y-3">
    {toolbar && quote && createPortal(<div role="region" aria-label="Edición de trazado"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded border border-mandate-accent bg-mandate-panel px-3 py-2 text-sm shadow-lg">
      <strong>{definition.name}</strong>
      <span>{quantity(quote.km)} km · {points.length} puntos{hoverPoints.length > 1 && ` · ${money(quote.cost)} · ${quote.months} meses base`}</span>
      <span>{points.length ? nameOf(points[0]) : 'Selecciona el origen'}{points.length > 1 && points.at(-1)?.node ? ' → ' + nameOf(points.at(-1)) : ''}</span>
      <span role="status">{notice || hover?.error || (hover?.name ? 'Enlace: ' + hover.name : replace !== undefined ? 'Selecciona el nuevo vértice' :
        project ? 'Trazado válido' : assessment?.error ?? (points.length ? 'Añade vértices o elige el destino' : 'Ajuste a ciudades, vías e instalaciones'))}</span>
      <button type="button" className={button} disabled={!points.length} onClick={() => {
        setPoints(current => current.slice(0, -1)); setReplace(undefined); setNotice('');
      }}>Deshacer</button>
      <button type="button" className={button} onClick={cancelDraft}>Cancelar</button>
      <button type="button" className={button} disabled={!project || replace !== undefined} onClick={() => {
        setDrawing(false); setHover(undefined); setNotice('Trazado listo para confirmar.');
      }}>Revisar trazado</button>
    </div>, toolbar)}
    <label className="block text-sm">Tipo de infraestructura <select aria-label="Tipo de infraestructura" className="bg-mandate-canvas" value={kind} onChange={event => {
      setKind(event.target.value as TransportKind); setCapacityIndex(0); setTarget(''); cancelDraft();
    }}>
      {Object.entries(TRANSPORT_CATALOG).map(([id, item]) => <option value={id} key={id}>{item.name}</option>)}
    </select></label>
    {operations ? <>
      <label className="block text-sm">Infraestructura <select aria-label="Infraestructura existente" className="bg-mandate-canvas" value={target} onChange={event => setTarget(event.target.value)}>
        <option value="">Selecciona un tramo o emplazamiento</option>
        {network.filter(item => item.kind === kind).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>
      {asset && <>
        <p>{quantity(corridor ? routeKm(asset.points) : asset.capacity)} {definition.unit} · Nivel {asset.level} · Conservación {quantity(asset.condition * 100)} % · {asset.status}</p>
        <p>Acceso regional {quantity(100 * transportAccess(network, asset.points[0].regionId, accounts, physical?.current.facilities))} %</p>
        {terminal && <p>Utilización simulada {quantity(terminal.served)} de {quantity(terminal.capacity)} {definition.unit} · Demanda {quantity(terminal.demand)}</p>}
        {controls.openTransport && <button type="button" className="civic-link" onClick={() => controls.openTransport?.(asset.id)}>Ver ficha de la infraestructura</button>}
        {operation?.transportId === asset.id && <ConstructionEstimate state={state} assessment={evaluateConstruction(state, operation, geography)} />}
        <div className="flex flex-wrap gap-2">
          {(['ampliar', 'modernizar', 'rehabilitar', 'desmantelar'] as const).map(action => <button key={action} type="button" className={button}
            disabled={!evaluateConstruction(state, { action, transportId: asset.id }, geography).project}
            onClick={() => update(current => proposeConstruction(current, { action, transportId: asset.id }, geography))}>{action}</button>)}
          {asset.status !== 'cerrada' && <>
            <button type="button" className={button} onClick={() => update(current => setTransportOperation(current, asset.id, asset.status === 'operativa' ? 'inactiva' : 'operativa'))}>
              {asset.status === 'operativa' ? 'Suspender actividad' : 'Reactivar'}</button>
            <button type="button" className={button} onClick={() => update(current => setTransportOperation(current, asset.id, 'cerrada'))}>Clausurar</button>
          </>}
        </div>
      </>}
    </> : <>
      {!corridor && <label className="block text-sm">Capacidad <select className="bg-mandate-canvas" value={capacityIndex}
        onChange={event => setCapacityIndex(Number(event.target.value))}>
        {definition.sizes.map((value, index) => <option key={value} value={index}>{quantity(value)} {definition.unit}</option>)}
      </select></label>}
      <div className="flex flex-wrap gap-2">
        {corridor ? <button type="button" className={button} disabled={!geography} onClick={() => { setNotice(''); setDrawing(true); }}>
          {points.length ? 'Editar trazado' : 'Trazar en el mapa'}</button>
          : <button type="button" className={button} onClick={pickSite}>Elegir emplazamiento</button>}
        {!!points.length && <button type="button" className={button} onClick={cancelDraft}>Descartar borrador</button>}
      </div>
      {corridor && !!points.length && <ol className="space-y-1">
        {points.map((point, index) => <li key={index} className="flex flex-wrap items-center gap-2">
          <span>{index === 0 ? 'Origen' : index === points.length - 1 ? 'Destino' : point.node ? 'Enlace' : 'Vértice'} · {nameOf(point)}</span>
          <button type="button" className={button} aria-label={'Mover punto ' + (index + 1)} onClick={() => {
            setReplace(index); setDrawing(true); setNotice('');
          }}>Mover</button>
          <button type="button" className={button} aria-label={'Quitar punto ' + (index + 1)} onClick={() => setPoints(current => current.filter((_, n) => n !== index))}>Quitar</button>
        </li>)}
      </ol>}
      {assessment?.error && <p className="text-sm text-mandate-muted">{assessment.error}</p>}
      {project && assessment && <>
        <ConstructionEstimate state={state} assessment={assessment} />
        <button type="button" className={button} disabled={!canExerciseExecutive(state)} onClick={() => {
          update(current => proposeConstruction(current, proposal, geography));
          setPoints([]); setNotice('Proyecto aprobado.');
        }}>Aprobar proyecto</button>
      </>}
      {notice && <p role="status">{notice}</p>}
    </>}
    {showProjects && <ConstructionProjects state={state} update={update} ministry="transporte" focusedId={focus?.projectId} />}
  </div>;
}
