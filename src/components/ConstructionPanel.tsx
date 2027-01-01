import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { CONSTRUCTION_CATALOG, evaluateConstruction, proposeConstruction, setFacilityOperation, type AggregateInventoryId, type ConstructionProposal, type SiteKind } from '../game/construction';
import { resolveResourceProfile } from '../game/resources/model';
import type { Location } from '../game/resources/types';
import type { GameState } from '../game/types';
import { RESOURCES } from '../game/resources/catalog';
import type { TransportPoint } from '../game/transportInfrastructure';
import type { TransportGeography } from '../game/transportGeography';
import type { RouteEditor } from './routeEditing';
import type { OpenTerritorial } from './TerritorialDecision';
import { ConstructionEstimate, constructionButton as button } from './ConstructionEstimate';
import { ConstructionProjects } from './ConstructionProjects';
import { ConstructionSections } from './ConstructionSections';

type Point = { regionId: string; location: Location & { coastal?: boolean } } | null;
export interface ConstructionControls {
  update: Dispatch<SetStateAction<GameState>>;
  selectPoint: (callback?: (point: Point) => void) => void;
  selectingPoint: boolean;
  showDraft: (points: TransportPoint[]) => void;
  editRoute: (editor?: RouteEditor) => void;
  geography?: TransportGeography;
  openTransport?: (id: string) => void;
  openTerritorial?: OpenTerritorial;
}

export interface ConstructionFocus {
  tab: 'construccion' | 'operaciones' | 'physical';
  projectId?: string;
  facilityId?: AggregateInventoryId;
  proposal?: ConstructionProposal;
  assetId?: string;
  companyId?: string;
  planning?: { technology: SiteKind; regionId: string; capacity: number };
}

export function ConstructionPanel({ state, controls, operations, focus }: { state: GameState; controls: ConstructionControls; operations: boolean; focus?: ConstructionFocus }) {
  const initial = focus?.proposal;
  const siteProposal = initial && 'kind' in initial ? initial : undefined;
  const [kind, setKind] = useState<SiteKind>(siteProposal?.kind ?? focus?.planning?.technology ?? 'eolica');
  const [size, setSize] = useState(() => Math.max(0, CONSTRUCTION_CATALOG[kind].sizes.indexOf(siteProposal?.capacity ?? focus?.planning?.capacity ?? 0)));
  const [point, setPoint] = useState<Point>(siteProposal ?? null);
  const [depositId, setDepositId] = useState(siteProposal?.depositId ?? '');
  const [targetId, setTargetId] = useState(focus?.assetId ?? (initial && 'targetId' in initial ? initial.targetId : ''));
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
  const preview = proposal ? evaluateConstruction(state, proposal, undefined, focus?.companyId) : undefined;
  const project = preview?.project;
  const sites = Object.values(profile.facilities).filter(site => site.location).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const operating = physical.facilities[targetId];
  const request = (proposal: ConstructionProposal) => {
    if (!evaluateConstruction(state, proposal, undefined, focus?.companyId).project) {
      setStatus('El emplazamiento o la actuación no cumplen los requisitos.');
      return;
    }
    update(previous => proposeConstruction(previous, proposal, undefined, focus?.companyId));
    setPoint(null);
    setStatus('Proyecto aprobado.');
  };
  const notice = status && <p role="status" className="treasury-quiet">{status}</p>;
  const projects = <ConstructionProjects state={state} update={update} ministry="industria" focusedId={focus?.projectId} />;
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
          disabled={!evaluateConstruction(state, { action, targetId }, undefined, focus?.companyId).project} onClick={() => request({ action, targetId })}>{action}</button>)}
        {operating.status !== 'cerrada' && operating.status !== 'agotada' && <>
          <button type="button" className={button} onClick={() => update(current => setFacilityOperation(current, targetId, operating.status === 'inactiva' ? 'operativa' : 'inactiva'))}>
            {operating.status === 'inactiva' ? 'Reactivar' : 'Suspender actividad'}</button>
          <button type="button" className={button} onClick={() => update(current => setFacilityOperation(current, targetId, 'cerrada'))}>Clausurar</button>
        </>}
      </div>}
      {initial && 'targetId' in initial && initial.targetId === targetId && <ConstructionEstimate state={state} assessment={evaluateConstruction(state, initial)} />}
      {notice}
      {projects}
    </> : <ConstructionSections strategic={<div className="space-y-3">
      {focus?.planning && !point && <p>Emplazamiento recomendado en {state.territorialEconomy?.regions[focus.planning.regionId]?.name}. Elige el punto concreto en el mapa.</p>}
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
        <ConstructionEstimate state={state} assessment={preview} />
        <button type="button" className={button} onClick={() => request(proposal)}>Aprobar proyecto</button>
      </div>}
      {proposal && !project && <p className="text-sm text-mandate-muted">Emplazamiento o capacidad incompatibles.</p>}
      {notice}
    </div>} followUp={projects} />}
  </div>;
}
