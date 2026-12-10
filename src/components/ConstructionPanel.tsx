import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { CONSTRUCTION_CATALOG, proposeConstruction, setConstructionStatus, setFacilityOperation, type ConstructionProposal, type SiteKind } from '../game/construction';
import { resolveResourceProfile } from '../game/resources/model';
import type { Location } from '../game/resources/types';
import type { GameState } from '../game/types';
import { formatCalendarDateShort } from '../game/calendar';
import { RESOURCES } from '../game/resources/catalog';
import type { TransportPoint } from '../game/transportInfrastructure';

type Point = { regionId: string; location: Location & { coastal?: boolean } } | null;
export interface ConstructionControls {
  update: Dispatch<SetStateAction<GameState>>;
  selectPoint: (callback?: (point: Point) => void) => void;
  showDraft: (points: TransportPoint[]) => void;
}

const money = (usd: number) => (usd * 1_000).toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' M USD';
const button = 'map-control border border-mandate-border px-2 py-1 text-xs';

export function ConstructionPanel({ state, controls, operations }: { state: GameState; controls: ConstructionControls; operations: boolean }) {
  const [kind, setKind] = useState<SiteKind>('eolica');
  const [size, setSize] = useState(0);
  const [point, setPoint] = useState<Point>(null);
  const [depositId, setDepositId] = useState('');
  const [targetId, setTargetId] = useState('');
  const [status, setStatus] = useState('');
  const { selectPoint, showDraft, update } = controls;
  useEffect(() => () => { selectPoint(); showDraft([]); }, [selectPoint, showDraft]);
  const physical = state.territorialEconomy?.resources;
  const profile = physical && resolveResourceProfile(physical);
  if (!profile || !physical) return null;
  const extractive = kind === 'mina' || kind === 'cantera';
  const definition = CONSTRUCTION_CATALOG[kind];
  const deposits = Object.values(profile.deposits).filter(deposit => deposit.location && physical.reserves[deposit.id] > 0
    && RESOURCES[deposit.resource].unit === 't' && RESOURCES[deposit.resource].category !== 'energetico'
    && (kind === 'cantera') === (RESOURCES[deposit.resource].category === 'noMetalico')
    && !Object.values(profile.facilities).some(site => site.kind === 'extraction' && site.depositId === deposit.id));
  const deposit = deposits.find(item => item.id === depositId);
  const placement = extractive ? deposit?.location && { regionId: deposit.regionId, location: deposit.location } : point;
  const proposal = placement && { ...placement, kind, capacity: definition.sizes[size], depositId };
  const preview = proposal ? proposeConstruction(state, proposal) : state;
  const project = preview !== state ? preview.construction?.projects.at(-1) : undefined;
  const sites = Object.values(profile.facilities).filter(site => site.location).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const operating = physical.facilities[targetId];
  const request = (proposal: ConstructionProposal) => {
    if (proposeConstruction(state, proposal) === state) {
      setStatus('El emplazamiento o la actuación no cumplen los requisitos.');
      return;
    }
    update(previous => proposeConstruction(previous, proposal));
    setPoint(null);
    setStatus('Proyecto aprobado.');
  };
  return <div className="space-y-3">
    {operations ? <>
      <label className="block text-sm">Instalación
        <select className="ml-2 bg-mandate-canvas" value={targetId} onChange={event => setTargetId(event.target.value)}>
          <option value="">Selecciona una instalación</option>
          {sites.map(site => <option key={site.id} value={site.id}>{site.name}</option>)}
        </select>
      </label>
      {operating && <div className="flex flex-wrap gap-2">
        {(['ampliar', 'modernizar', 'rehabilitar', 'desmantelar'] as const).map(action => <button key={action} type="button" className={button}
          disabled={proposeConstruction(state, { action, targetId }) === state} onClick={() => request({ action, targetId })}>{action}</button>)}
        {operating.status !== 'cerrada' && operating.status !== 'agotada' && <>
          <button type="button" className={button} onClick={() => update(current => setFacilityOperation(current, targetId, operating.status === 'inactiva' ? 'operativa' : 'inactiva'))}>
            {operating.status === 'inactiva' ? 'Reactivar' : 'Suspender actividad'}</button>
          <button type="button" className={button} onClick={() => update(current => setFacilityOperation(current, targetId, 'cerrada'))}>Clausurar</button>
        </>}
      </div>}
    </> : <>
      <div className="flex flex-wrap gap-3">
        <label className="text-sm">Infraestructura <select className="bg-mandate-canvas" value={kind}
          onChange={event => { setKind(event.target.value as SiteKind); setSize(0); setPoint(null); selectPoint(); }}>
          {Object.entries(CONSTRUCTION_CATALOG).map(([id, item]) => <option value={id} key={id}>{item.name}</option>)}
        </select></label>
        <label className="text-sm">Capacidad <select className="bg-mandate-canvas" value={size} onChange={event => setSize(Number(event.target.value))}>
          {definition.sizes.map((capacity, index) => <option key={index} value={index}>{capacity.toLocaleString('es-ES')} {definition.unit}</option>)}
        </select></label>
      </div>
      {extractive ? <label className="text-sm">Yacimiento <select className="bg-mandate-canvas" value={depositId} onChange={event => setDepositId(event.target.value)}>
        <option value="">Selecciona un yacimiento</option>
        {deposits.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label> : <button type="button" className={button} onClick={() => {
        setStatus('Pulsa sobre una región española en el mapa.');
        selectPoint(point => { setPoint(point); setStatus(point ? '' : 'Selecciona un punto terrestre bajo control español.'); });
      }}>Elegir emplazamiento en el mapa</button>}
      {placement && <p className="text-sm">{state.territorialEconomy?.regions[placement.regionId]?.name} · {placement.location.lat.toFixed(3)}, {placement.location.lon.toFixed(3)}</p>}
      {project && proposal && <div className="space-y-1">
        <p className="text-sm">Coste estimado {money(project.cost)} · {project.months} meses de referencia</p>
        <button type="button" className={button} onClick={() => request(proposal)}>Aprobar proyecto</button>
      </div>}
      {proposal && !project && <p className="text-sm text-mandate-muted">Emplazamiento o capacidad incompatibles.</p>}
    </>}
    {status && <p role="status" className="text-sm">{status}</p>}
    {!!state.construction?.projects.length && <ul className="portfolio-activity">
      {state.construction.projects.filter(project => project.ministry === 'industria').map(project => <li key={project.id}>
        <h4>{project.name} · {project.action}</h4>
        <p>{project.status} · {Math.round(project.progress * 100)} % · {money(project.spent)} de {money(project.cost)}</p>
        {project.status !== 'cancelado' && <p>Fin previsto {formatCalendarDateShort(project.due)}</p>}
        {!!project.delays.length && <p>{project.delays.join(' · ')}</p>}
        {project.status !== 'finalizado' && project.status !== 'cancelado' && <div className="flex gap-2">
          <button type="button" className={button} onClick={() => update(current => setConstructionStatus(current, project.id,
            project.status === 'suspendido' ? 'planificado' : 'suspendido'))}>{project.status === 'suspendido' ? 'Reanudar obra' : 'Suspender obra'}</button>
          <button type="button" className={button} onClick={() => update(current => setConstructionStatus(current, project.id, 'cancelado'))}>Cancelar obra</button>
        </div>}
      </li>)}
    </ul>}
  </div>;
}
