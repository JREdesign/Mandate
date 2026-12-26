import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { MapPin, Pencil, Route, Trash2, Undo2 } from 'lucide-react';
import { canExerciseExecutive } from '../game/constitution/rules';
import { corridorQuote, evaluateConstruction, proposeConstruction } from '../game/construction';
import { MAX_ROUTE_POINTS, routeOptions, sampleRouteSegment } from '../game/transportGeography';
import { isCorridor, routeKm, TRANSPORT_CATALOG, type TransportKind, type TransportPoint } from '../game/transportInfrastructure';
import { strategicInventory } from '../game/transport/inventory';
import type { GameState } from '../game/types';
import { ConstructionAssessment, ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { Explain } from './Explain';
import type { RouteCursor } from './routeEditing';
import { strategicIcons } from './transportWorksIcons';
import { TreasuryDialog } from './TreasuryDialog';

const strategicKinds = ['autovia', 'alta-velocidad', 'aeropuerto', 'puerto', 'puerto-petrolero'] as const;
const strategicLabel = (kind: TransportKind) => kind === 'autovia' ? 'Autovía principal' : TRANSPORT_CATALOG[kind].name;
type NewTransport = { transportKind: TransportKind; points: TransportPoint[]; capacity: number };

export function TransportStrategicChoices({ state, controls, focus }: { state: GameState; controls: ConstructionControls; focus?: ConstructionFocus }) {
  const proposal = focus?.proposal && 'transportKind' in focus.proposal ? focus.proposal : undefined;
  const [selection, setSelection] = useState<{ kind: TransportKind; initial?: NewTransport } | undefined>(() =>
    proposal && { kind: proposal.transportKind, initial: proposal });
  const stock = useMemo(() => strategicInventory(state), [state.construction?.transport, state.territorialEconomy?.nationId, state.playerNationId]);
  return <>
    <ul className="construction-strategic-choices">
      {strategicKinds.map(kind => {
        const label = strategicLabel(kind);
        const Icon = strategicIcons[kind];
        const entry = stock.find(row => row.kind === kind);
        const unit = isCorridor(kind) ? 'km' : 'unidades';
        return <li key={kind}>
          <button type="button" aria-haspopup="dialog" onClick={() => setSelection({ kind })}>
            <Icon size={20} aria-hidden="true" /><span>{label}</span>
          </button>
          <span className="construction-strategic-stock">
            {entry ? <Explain title={label + ' · inventario'} content={<span className="tooltip-copy">
              Infraestructura que existe actualmente en todo el país, incluida la que se haya incorporado o retirado desde el inicio de la campaña.
              El mapa representa {quantity(entry.modelled)} {unit}.
            </span>}>{quantity(entry.national)} {unit}</Explain> : '—'}
          </span>
        </li>;
      })}
    </ul>
    {selection && <TransportConstruction key={selection.kind} state={state} controls={controls} start={selection.kind}
      initial={selection.initial} close={() => setSelection(undefined)} />}
  </>;
}

type RouteEdit = { original: TransportPoint[]; replace?: number };

function TransportConstruction({ state, controls, start, initial, close }: {
  state: GameState; controls: ConstructionControls; start: TransportKind; initial?: NewTransport; close: () => void;
}) {
  const [kind, setKind] = useState(start);
  const [points, setPoints] = useState<TransportPoint[]>(initial?.points ?? []);
  const [capacityIndex, setCapacityIndex] = useState(() => Math.max(0, TRANSPORT_CATALOG[start].sizes.indexOf(initial?.capacity ?? 0)));
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<RouteEdit>();
  const [hover, setHover] = useState<RouteCursor>();
  const { selectPoint, selectingPoint, showDraft, editRoute, update, geography } = controls;
  const definition = TRANSPORT_CATALOG[kind];
  const corridor = isCorridor(kind) ? kind : undefined;
  const Icon = strategicIcons[kind];
  const options = useMemo(() => corridor && geography ? routeOptions(state, geography, corridor) : undefined,
    [corridor, geography, state.playerNationId, state.regionControllers, state.nations, state.construction?.transport, state.territorialEconomy?.resources]);
  const proposal = useMemo(() => ({ transportKind: kind, points, capacity: definition.sizes[capacityIndex] ?? 0 }),
    [kind, points, capacityIndex, definition]);
  const assessment = useMemo(() => points.length && (!editing || points.at(-1)?.node)
    ? evaluateConstruction(state, proposal, geography) : undefined,
    [editing, proposal, geography, state.construction, state.finance, state.territorialEconomy, state.regionControllers,
      state.civic.cabinet, state.civic.contacts, state.nations, state.playerNationId, state.currentDate, state.enterprises]);
  const project = assessment?.project;

  const regionName = (id: string) => state.territorialEconomy?.regions[id]?.name ?? id;
  const nameOf = (point: TransportPoint) => options?.anchors.find(anchor => anchor.point.node?.id === point.node?.id)?.name
    ?? options?.corridors.find(route => route.id === point.node?.id)?.name ?? regionName(point.regionId);

  useEffect(() => () => { selectPoint(); showDraft([]); }, [selectPoint, showDraft]);
  useEffect(() => showDraft(corridor ? points : []), [showDraft, corridor, points]);

  function pickSite() {
    setNotice('');
    selectPoint(point => {
      if (point) setPoints([{ ...point.location, regionId: point.regionId }]);
      setNotice(point ? '' : 'Elige un punto terrestre bajo control del país.');
    });
  }

  function beginRoute(replace?: number) {
    setNotice('');
    setEditing({ original: points, replace });
  }

  function discardDraft() {
    setPoints([]);
    setNotice('');
  }

  const cancelEditing = useCallback(() => {
    if (!editing) return;
    setPoints(editing.original);
    setEditing(undefined);
    setHover(undefined);
    setNotice('');
  }, [editing]);

  useEffect(() => {
    if (!editing || !corridor || !geography) return;
    const { replace, original } = editing;
    const preview = (cursor: RouteCursor) => {
      const index = replace ?? points.length;
      const before = points[index - 1];
      const after = replace === undefined ? undefined : points[index + 1];
      const point = cursor.point;
      let error = !point ? 'Elige un punto terrestre bajo control español.' : undefined;
      if (point && (index === 0 || replace === points.length - 1) && !point.node) error = 'Selecciona un enlace válido de la red para este extremo del trazado.';
      if (!error && point && before) error = sampleRouteSegment(state, geography, before, point).error;
      if (!error && point && after) error = sampleRouteSegment(state, geography, point, after).error;
      return { from: before ?? after, to: point, next: before ? after : undefined, error };
    };
    editRoute({
      kind: corridor,
      onHover: setHover,
      onCancel: cancelEditing,
      preview,
      onPick: cursor => {
        const { error } = preview(cursor);
        if (error || !cursor.point) { setNotice(error ?? 'Punto no disponible.'); return; }
        if (replace === undefined && points.length >= MAX_ROUTE_POINTS) {
          setNotice('El trazado ha alcanzado el máximo de puntos.'); return;
        }
        const point = cursor.point;
        setPoints(previous => replace === undefined ? [...previous, point] : previous.map((saved, index) => index === replace ? point : saved));
        if (replace !== undefined) setEditing({ original });
        setHover(undefined);
        setNotice('');
      },
    });
    return () => editRoute();
  }, [editing, corridor, geography, points, editRoute, cancelEditing, state.regionControllers, state.nations, state.territorialEconomy]);

  const toolbar = editing && corridor ? document.getElementById('construction-route-toolbar') : null;
  const hoverPoint = hover?.point;
  const hoverPoints = !hoverPoint ? points : editing?.replace === undefined
    ? [...points, hoverPoint] : points.map((point, index) => index === editing.replace ? hoverPoint : point);
  const quote = corridor && toolbar ? corridorQuote(corridor, hoverPoints) : undefined;
  const site = !corridor ? points[0] : undefined;
  const label = strategicLabel(kind);

  return <>
    {toolbar && quote && editing && createPortal(<div role="region" aria-label="Edición de trazado" data-map-ui="true"
      className="treasury-surface construction-route-toolbar">
      <div className="construction-route-caption">
        <Route size={20} aria-hidden="true" />
        <div>
          <strong>{label}</strong>
          <p>
            <Explain title="Avance del trazado" content={<span className="tooltip-copy">Los puntos son los que ya has marcado en el mapa. La longitud y el coste estimado también pueden incluir la posición que estás señalando ahora.</span>}>
              {quantity(quote.km)} km · {points.length} {points.length === 1 ? 'punto' : 'puntos'}
              {hoverPoints.length > 1 && ` · ${money(quote.cost)} · ${quote.months} meses estimados`}
            </Explain>
          </p>
          {points.length > 0 && <p>{nameOf(points[0])}{points.length > 1 && points.at(-1)?.node ? ' → ' + nameOf(points[points.length - 1]) : ''}</p>}
        </div>
      </div>
      <p className="construction-route-status" role="status">{notice || hover?.error || (hover?.name ? 'Enlace · ' + hover.name
        : editing.replace !== undefined ? 'Selecciona el nuevo punto del trazado'
          : project ? 'Trazado válido' : assessment?.error ?? (points.length ? 'Añade puntos intermedios o elige el destino' : 'Selecciona el punto de origen'))}</p>
      <div className="treasury-actions">
        <button type="button" className="treasury-action" disabled={!points.length || editing.replace !== undefined} onClick={() => {
          setPoints(current => current.slice(0, -1)); setNotice('');
        }}><Undo2 size={15} aria-hidden="true" /> Deshacer</button>
        <button type="button" className="treasury-action" onClick={cancelEditing}>Cancelar edición</button>
        <button type="button" className="treasury-action treasury-primary" disabled={!project || editing.replace !== undefined} onClick={() => {
          setEditing(undefined); setHover(undefined); setNotice('');
        }}>Revisar trazado</button>
      </div>
    </div>, toolbar)}

    <TreasuryDialog title={label} subtitle="Construcción estratégica" icon={Icon} closeLabel="Cerrar evaluación estratégica"
      onClose={close} suspended={!!editing || selectingPoint} className="construction-dialog"
      footer={<>
        <button type="button" className="treasury-action treasury-action-quiet" onClick={close}>Cerrar</button>
        <button type="button" className="treasury-action treasury-primary" disabled={!project || !canExerciseExecutive(state)} onClick={() => {
          update(current => proposeConstruction(current, proposal, geography));
          close();
        }}>Aprobar proyecto</button>
      </>}>
      <div className="construction-controls">
        <label>Tipo de infraestructura <select value={kind} onChange={event => {
          setKind(event.target.value as TransportKind); setCapacityIndex(0); discardDraft();
        }}>
          {strategicKinds.map(id => <option value={id} key={id}>{strategicLabel(id)}</option>)}
        </select></label>
        {!corridor && <label>Capacidad propuesta <select value={capacityIndex} onChange={event => setCapacityIndex(Number(event.target.value))}>
          {definition.sizes.map((value, index) => <option key={value} value={index}>{quantity(value)} {definition.unit}</option>)}
        </select></label>}
      </div>
      <section className="construction-location">
        <div className="construction-location-heading">
          <h3>{corridor ? <Route size={17} aria-hidden="true" /> : <MapPin size={17} aria-hidden="true" />}{corridor ? 'Trazado' : 'Emplazamiento'}</h3>
          {points.length > 0 && <button type="button" className="treasury-link construction-action-danger" onClick={discardDraft}>
            <Trash2 size={14} aria-hidden="true" /> Descartar borrador
          </button>}
        </div>
        {site && <dl className="construction-detail-values">
          <ConstructionMetric label="Punto elegido" explanation="Región y coordenadas del lugar elegido. La ubicación debe cumplir los requisitos de la infraestructura propuesta.">
            {regionName(site.regionId)} · {site.lat.toFixed(3)}, {site.lon.toFixed(3)}
          </ConstructionMetric>
        </dl>}
        {corridor && points.length > 0 && <>
          <p className="construction-note"><Explain title="Longitud del trazado" content={<span className="tooltip-copy">Longitud total de la ruta que has marcado, sumando la distancia entre sus puntos consecutivos.</span>}>
            {quantity(routeKm(points))} km · {points.length} {points.length === 1 ? 'punto' : 'puntos'}
          </Explain></p>
          <ol className="construction-route-points">
            {points.map((point, index) => <li key={index}>
              <span><small>{index === 0 ? 'Origen' : index === points.length - 1 ? 'Destino' : point.node ? 'Enlace' : 'Vértice'}</small>{nameOf(point)}</span>
              <button type="button" className="treasury-action" aria-label={'Mover punto ' + (index + 1)} onClick={() => beginRoute(index)} disabled={!geography}>Mover</button>
              <button type="button" className="treasury-action construction-action-danger" aria-label={'Quitar punto ' + (index + 1)}
                onClick={() => setPoints(current => current.filter((_, n) => n !== index))}>Quitar</button>
            </li>)}
          </ol>
        </>}
        <button type="button" className="treasury-action" disabled={!!corridor && !geography} onClick={() => corridor ? beginRoute() : pickSite()}>
          {corridor ? <Pencil size={15} aria-hidden="true" /> : <MapPin size={15} aria-hidden="true" />}
          {corridor ? points.length ? 'Editar trazado' : 'Trazar en el mapa' : site ? 'Cambiar emplazamiento' : 'Elegir emplazamiento'}
        </button>
        {(notice || assessment?.error) && <p className="construction-note" data-tone="risk" role="status">{notice || assessment?.error}</p>}
      </section>
      {project && assessment && <ConstructionAssessment state={state} assessment={assessment}
        investmentBasis={corridor ? 'La estimación del coste tiene en cuenta la longitud de la ruta, el coste por kilómetro y la dificultad del trazado.'
          : 'La estimación del coste se basa en la capacidad que tendrá la infraestructura y el coste de referencia por unidad.'} />}
    </TreasuryDialog>
  </>;
}
