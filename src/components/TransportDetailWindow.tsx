import { MapPin } from 'lucide-react';
import { latestEconomy } from '../game/economy/accounts';
import { transportRegionLengths } from '../game/infrastructureQueries';
import type { LoadedWorldAtlas } from '../game/regions';
import { resolveResourceProfile } from '../game/resources/model';
import { MODERNIZATION, STATUS_LABELS, type ModernizationLevel } from '../game/resources/types';
import type { TransportGeography } from '../game/transportGeography';
import { isCorridor, routeKm, TRANSPORT_CATALOG, type TransportAsset } from '../game/transportInfrastructure';
import { networkTerminalUse } from '../game/transportNetwork';
import type { GameState } from '../game/types';
import { quantity } from './ConstructionEstimate';
import { MetricGrid } from './EconomyPanels';
import { EntityDetailWindow } from './EntityDetailWindow';
import { ResourceSection } from './ResourcePanels';
import { TRANSPORT_ICONS } from './TransportMapLayers';

export function TransportDetailWindow({ asset, network, state, atlas, geography, onRegion, onLocate, onOperations, onProject, onClose }: {
  asset: TransportAsset;
  network: readonly TransportAsset[];
  state: GameState;
  atlas: LoadedWorldAtlas | null;
  geography?: TransportGeography;
  onRegion: (id: string) => void;
  onLocate: () => void;
  onOperations: () => void;
  onProject: (id: string) => void;
  onClose: () => void;
}) {
  const Icon = TRANSPORT_ICONS[asset.kind === 'puerto-petrolero' ? 'puerto' : asset.kind];
  const corridor = isCorridor(asset.kind);
  const definition = TRANSPORT_CATALOG[asset.kind];
  const position = asset.points[0];
  const economy = state.territorialEconomy;
  const regions = transportRegionLengths(asset, geography);
  const regionName = (id: string) => atlas?.regionsById[id]?.name ?? economy?.regions[id]?.name ?? id;
  const region = position && economy && latestEconomy(economy).regions[position.regionId];
  const province = position && (position.provinceId ?? geography?.locate([position.lon, position.lat])?.id);
  const provinceName = province && province !== position.regionId ? atlas?.regionsById[province]?.name : undefined;
  const use = !corridor && region ? networkTerminalUse(network, asset, region.population, region.realGdp) : undefined;
  const resources = economy?.resources;
  const facilities = resources && resolveResourceProfile(resources)?.facilities;
  const projects = state.construction?.projects.filter(project => project.ministry === 'transporte' && project.asset?.id === asset.id) ?? [];
  const links = corridor ? asset.points.flatMap((point, index) => {
    const node = point.node;
    if (!node) return [];
    const names = { city: () => atlas?.cities.find(city => city.id === node.id)?.name,
      facility: () => facilities?.[node.id]?.name, terminal: () => network.find(item => item.id === node.id)?.name,
      link: () => network.find(item => item.id === node.id)?.name, junction: () => node.id.replace(/^./, letter => letter.toLocaleUpperCase('es')) };
    const title = names[node.kind]();
    return title ? [{ index, title, label: index === 0 ? 'Origen' : index === asset.points.length - 1 ? 'Destino' : 'Enlace' }] : [];
  }) : [];
  const flow = (value: number) => quantity(Math.round(value)) + ' ' + definition.unit;
  return <EntityDetailWindow title={asset.name}
    subtitle={[definition.name, !corridor && position && regionName(position.regionId), !corridor && provinceName].filter(Boolean).join(' · ')}
    icon={<span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded border border-[#85b7d6]/70 bg-[#102b49] text-[#e5f4ff]">
      <Icon size={17} aria-hidden="true" />
    </span>} closeLabel="Cerrar ficha de transporte" testId="transport-detail" onClose={onClose}>
    <div className="flex flex-wrap gap-3">
      {asset.status !== 'cerrada' && <button type="button" className="civic-link" onClick={onLocate}>
        <MapPin size={14} aria-hidden="true" /> Localizar en el mapa
      </button>}
      <button type="button" className="civic-link" onClick={onOperations}>Operaciones de Transporte</button>
    </div>
    <MetricGrid values={[
      { label: 'Estado', value: STATUS_LABELS[asset.status] },
      { label: 'Conservación', value: quantity(asset.condition * 100) + ' %' },
      { label: 'Modernización', value: asset.level + ' · ' + (MODERNIZATION[asset.level as ModernizationLevel] ?? '') },
    ]} />
    {corridor ? <>
      <ResourceSection title="Trazado estratégico">
        <p className="text-sm"><strong className="font-mono-num">{quantity(routeKm(asset.points))} km</strong> de recorrido representado en el mapa</p>
        {!!links.length && <ol className="space-y-1 text-xs text-mandate-muted">
          {links.map(({ index, title, label }) => <li key={index}><span className="text-mandate-light">{label}</span> · {title}</li>)}
        </ol>}
      </ResourceSection>
      <ResourceSection title="Regiones atravesadas">
        <ul className="divide-y divide-mandate-border/50">
          {regions.map(({ regionId, km }) => <li key={regionId} className="flex items-center justify-between gap-2 py-1 text-xs">
            <button type="button" className="civic-link" onClick={() => onRegion(regionId)}>{regionName(regionId)}</button>
            {km > 0 && <span className="font-mono-num text-mandate-muted">{quantity(km)} km</span>}
          </li>)}
        </ul>
      </ResourceSection>
    </> : <>
      <ResourceSection title={asset.kind === 'aeropuerto' ? 'Tráfico de pasajeros' : 'Tráfico de mercancías'}>
        <MetricGrid values={[
          { label: 'Capacidad nominal', value: flow(asset.capacity) },
          ...(use ? [
            { label: 'Capacidad operativa', value: flow(use.capacity) },
            { label: 'Demanda estimada', value: flow(use.demand) },
            { label: asset.kind === 'aeropuerto' ? 'Pasajeros atendidos' : 'Mercancía atendida', value: flow(use.served) },
            { label: 'Uso de la capacidad disponible', value: use.capacity > 0 ? quantity(use.served / use.capacity * 100) + ' %' : 'Sin servicio' },
          ] : []),
        ]} />
        <p className="civic-muted">Las cifras corresponden a estimaciones de un año.</p>
      </ResourceSection>
      {position && <ResourceSection title="Emplazamiento">
        <button type="button" className="civic-link" onClick={() => onRegion(position.regionId)}>Ficha regional · {regionName(position.regionId)}</button>
        <p className="font-mono-num text-xs text-mandate-muted">{position.lat.toFixed(3)}°, {position.lon.toFixed(3)}°</p>
      </ResourceSection>}
    </>}
    {!!projects.length && <ResourceSection title="Obras vinculadas">
      <ul className="space-y-1">
        {projects.map(project => <li key={project.id}><button type="button" className="civic-link" onClick={() => onProject(project.id)}>
          <span className="capitalize">{project.action}</span> · {project.status} · {quantity(project.progress * 100)} %
        </button></li>)}
      </ul>
    </ResourceSection>}
  </EntityDetailWindow>;
}
