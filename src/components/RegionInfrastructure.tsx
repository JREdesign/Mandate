import { Building2, ChevronDown, Factory, HardHat, Route, Shield, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { isOpenProject } from '../game/constructionWork';
import { publicWorkRegions, transportRegionLengths } from '../game/infrastructureQueries';
import { resolveResourceProfile } from '../game/resources/model';
import { facilitiesFor, facilityType } from '../game/resources/queries';
import { STATUS_LABELS, type PhysicalTarget } from '../game/resources/types';
import { TRANSPORT_CATALOG, transportNetwork } from '../game/transportInfrastructure';
import type { GameState } from '../game/types';
import { quantity } from './ConstructionEstimate';
import { facilityIcon } from './facilityIcon';
import type { InfrastructureNavigation } from './PublicWorksPanel';
import { TRANSPORT_ICONS } from './TransportMapLayers';
import { TransportInventory } from './TransportInventory';
import { interiorControl, interiorInventory } from '../game/interior/inventory';
import { INTERIOR_INFRASTRUCTURES, interiorInventoryIds } from '../game/interior/profile';
import { Explain } from './Explain';

function InventoryDisclosure({ title, icon: Icon, children }: {
  title: string; icon: LucideIcon; children: React.ReactNode;
}) {
  return <details className="regional-inventory-group border-t border-mandate-border/55 py-1.5">
    <summary className="cursor-pointer text-xs font-medium text-mandate-light">
      <Icon size={14} aria-hidden="true" /><span>{title}</span><ChevronDown size={14} aria-hidden="true" />
    </summary>
    {children}
  </details>;
}

export function RegionInfrastructure({ state, regionId, navigation, onPhysical, compact }: {
  state: Pick<GameState, 'construction' | 'territorialEconomy' | 'transport' | 'playerNationId' | 'interior' | 'regionControllers' | 'nations'>;
  regionId: string;
  navigation: InfrastructureNavigation;
  onPhysical?: (target: PhysicalTarget) => void;
  compact?: boolean;
}) {
  const knownRegion = !!state.territorialEconomy?.regions[regionId];
  const resources = state.territorialEconomy?.resources;
  const profile = resources && resolveResourceProfile(resources);
  const assets = useMemo(() => knownRegion ? transportNetwork(state.construction?.transport).flatMap(asset => {
    const length = transportRegionLengths(asset, navigation.geography).find(region => region.regionId === regionId);
    return length ? [{ asset, km: length.km }] : [];
  }) : [], [knownRegion, state.construction?.transport, navigation.geography, regionId]);
  const projects = useMemo(() => (state.construction?.projects ?? []).filter(project =>
    isOpenProject(project) && publicWorkRegions(project, navigation.geography).includes(regionId)),
  [state.construction?.projects, navigation.geography, regionId]);
  const facilities = profile && onPhysical ? facilitiesFor(profile, regionId).filter(site => site.location)
    .sort((a, b) => a.name.localeCompare(b.name, 'es')) : [];
  const kinds = ['aeropuerto', 'puerto', 'puerto-petrolero', 'autovia', 'alta-velocidad'] as const;
  const labels = { aeropuerto: 'Aeropuertos', puerto: 'Puertos comerciales', 'puerto-petrolero': 'Puertos petroleros', autovia: 'Autovías', 'alta-velocidad': 'Alta velocidad' };
  const ordinary = knownRegion && state.playerNationId === '724';
  const localInterior = state.interior && interiorControl(state, regionId, navigation.geography) ? interiorInventory(state)[regionId] : undefined;
  if (!assets.length && !facilities.length && !projects.length && !ordinary && !localInterior) {
    return compact ? null : <p className="civic-muted">No hay infraestructuras localizadas ni obras abiertas en esta región.</p>;
  }
  return <section aria-label="Inventario regional de infraestructuras" className={compact ? 'mt-3' : ''}>
    {compact && <h3 className="region-inventory-title"><Building2 size={15} aria-hidden="true" />Infraestructuras</h3>}
    {kinds.map(kind => {
      const rows = assets.filter(({ asset }) => asset.kind === kind);
      if (!rows.length) return null;
      const Icon = TRANSPORT_ICONS[kind === 'puerto-petrolero' ? 'puerto' : kind];
      return <InventoryDisclosure key={kind} title={`${labels[kind]} (${rows.length})`} icon={Icon}>
        <ul className="mt-1 divide-y divide-mandate-border/40">{rows.map(({ asset, km }) => <li key={asset.id} className="py-1">
          <button type="button" className="entity-link inline-flex items-center gap-1.5 text-left" onClick={() => navigation.openTransport(asset.id)}>
            <Icon size={13} className="shrink-0" aria-hidden="true" /> {asset.name}
          </button>
          <p className="pl-5 text-xs text-mandate-muted">{STATUS_LABELS[asset.status]}
            {km > 0 ? ` · ${quantity(km)} km en la región`
              : !TRANSPORT_CATALOG[kind].line ? ` · ${quantity(asset.capacity)} ${TRANSPORT_CATALOG[kind].unit}` : ''}</p>
        </li>)}</ul>
      </InventoryDisclosure>;
    })}
    {ordinary && <InventoryDisclosure title="Redes ordinarias" icon={Route}>
      <TransportInventory key={regionId} state={state} regionId={regionId} />
    </InventoryDisclosure>}
    {localInterior && <InventoryDisclosure title="Instalaciones de Interior" icon={Shield}>
      <ul className="mt-1 divide-y divide-mandate-border/40">{interiorInventoryIds.map(id => <li key={id} className="flex items-center justify-between gap-2 py-1">
        <span>{INTERIOR_INFRASTRUCTURES[id].name}</span>
        <Explain title="Inventario regional" content={<span className="tooltip-copy">Instalaciones que ya existían al comenzar la campaña más las entregadas desde entonces. La capacidad de prestar servicio depende también del personal, el equipamiento y la financiación.</span>}>
          {quantity(localInterior[id] ?? 0)}
        </Explain>
      </li>)}</ul>
    </InventoryDisclosure>}
    {!!projects.length && <InventoryDisclosure title={`Obras abiertas (${projects.length})`} icon={HardHat}>
      <ul className="mt-1 divide-y divide-mandate-border/40">{projects.map(project => <li key={project.id} className="py-1">
        <button type="button" className="entity-link inline-flex items-center gap-1.5 text-left" onClick={() => navigation.openProject(project.id)}>
          <HardHat size={13} className="shrink-0" aria-hidden="true" /> {project.name}
        </button>
        <p className="pl-5 text-xs text-mandate-muted"><span className="capitalize">{project.status}</span> · {quantity(project.progress * 100)} %</p>
      </li>)}</ul>
    </InventoryDisclosure>}
    {!!facilities.length && <InventoryDisclosure title={`Energía y gran industria (${facilities.length})`} icon={Factory}>
      <ul className="mt-1 divide-y divide-mandate-border/40">{facilities.map(site => {
        const Icon = facilityIcon(site);
        const status = resources?.facilities[site.id]?.status ?? site.initial.status;
        return <li key={site.id} className="py-1">
          <button type="button" className="entity-link inline-flex items-center gap-1.5 text-left" onClick={() => onPhysical?.({ kind: 'facility', id: site.id })}>
            <Icon size={13} className="shrink-0" aria-hidden="true" /> {site.name}
          </button>
          <p className="pl-5 text-xs text-mandate-muted">{facilityType(site)} · {STATUS_LABELS[status]}</p>
        </li>;
      })}</ul>
    </InventoryDisclosure>}
  </section>;
}
