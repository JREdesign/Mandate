import { useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { SPAIN_REGION_DATA_SOURCE, SPAIN_REGION_PROFILES } from '../game/regionProfiles';
import { formatRegionArea, getRegionControllerId, isCityVisibleOnMap, type LoadedWorldAtlas } from '../game/regions';
import { latestEconomy, unemploymentRate } from '../game/economy/accounts';
import type { GameState, MapRegionMeta, Nation } from '../game/types';
import { NationFlag } from './NationFlag';
import { useDraggableWindow } from './useDraggableWindow';
import { transportNetwork } from '../game/transportInfrastructure';
import { transportAccess } from '../game/transportNetwork';
import { projectRegionShares } from '../game/constructionWork';

interface RegionDetailsProps {
  region: MapRegionMeta;
  atlas: LoadedWorldAtlas;
  state: Pick<GameState, 'nations' | 'playerNationId' | 'regionControllers' | 'territorialEconomy' | 'construction'>;
  onOpenCountry: (id: string) => void;
  onOpenEconomy?: (id: string) => void;
  onOpenResources?: (id: string) => void;
  onClose: () => void;
}

const populationFormat = new Intl.NumberFormat('es-ES');

function TerritoryWindow({ title, kind, country, testId, children, onOpenCountry, onClose }: {
  title: string; kind: string; country?: Nation; testId: string; children: ReactNode;
  onOpenCountry?: (id: string) => void; onClose: () => void;
}) {
  const headingId = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  return <aside
    ref={windowRef}
    role="dialog"
    data-map-ui="true"
    data-testid={testId}
    aria-labelledby={headingId}
    className="atlas-scroll absolute top-[calc(var(--hud-bar-height)+2rem)] right-3 z-20 max-h-[calc(100dvh-12rem)] w-[min(22rem,calc(100%-1.5rem))] overflow-y-auto rounded-b border border-mandate-border/80 border-t-mandate-accent bg-mandate-panel text-mandate-text shadow-xl sm:right-5"
    onPointerDown={event => event.stopPropagation()}
    onDoubleClick={event => event.stopPropagation()}
    onWheel={event => event.stopPropagation()}
  >
    <header className="flex items-start gap-3 border-b border-mandate-border/60 px-4 py-3" {...dragHandle}>
      {country && <NationFlag nation={country} size="md" className="mt-1" />}
      <div className="min-w-0 flex-1">
        <p className="text-[11px] text-mandate-muted">{kind}{country && onOpenCountry && <> · <button type="button" className="entity-link"
          onClick={() => onOpenCountry(country.id)}>{country.name}</button></>}</p>
        <h2 id={headingId} className="font-display text-base font-semibold leading-snug">{title}</h2>
      </div>
      <button type="button" className="map-control grid size-7 shrink-0 place-items-center" aria-label="Cerrar ficha territorial" onClick={onClose}>
        <X className="size-4" aria-hidden="true" />
      </button>
    </header>
    <div className="px-4 py-3 text-xs">{children}</div>
  </aside>;
}

export function CountryDetails({ country, onOpenCountry, onClose }: {
  country: Nation; onOpenCountry: (id: string) => void; onClose: () => void;
}) {
  return <TerritoryWindow title={country.name} kind={country.region} country={country} testId="country-details" onClose={onClose}>
    <dl className="grid gap-2.5">
      <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Capital</dt><dd>{country.capital}</dd></div>
      <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Población</dt><dd>{populationFormat.format(Math.round(country.population * 1_000_000))}</dd></div>
      <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Bloque</dt><dd>{country.bloc}</dd></div>
    </dl>
    <button className="entity-link mt-3" type="button" onClick={() => onOpenCountry(country.id)}>Ver ficha del país</button>
  </TerritoryWindow>;
}

export function RegionDetails({ region, atlas, state, onOpenCountry, onOpenEconomy, onOpenResources, onClose }: RegionDetailsProps) {
  const { nations, regionControllers } = state;
  const country = nations[region.nationId];
  const children = atlas.provincesByRegionId[region.id] ?? [];
  const profile = SPAIN_REGION_PROFILES[region.id];
  const economy = state.territorialEconomy;
  const figures = economy ? latestEconomy(economy).regions[region.id] : undefined;
  const projects = state.construction?.projects.filter(project => project.status !== 'cancelado' && project.status !== 'finalizado'
    && projectRegionShares(project).some(item => item.regionId === region.id)) ?? [];
  const cities = atlas.cities.filter(city => city.regionId === region.id && isCityVisibleOnMap(city, atlas, state));
  const controllers = new Map<string, number>();
  for (const unit of children.length ? children : [region]) {
    const controllerId = getRegionControllerId(unit, regionControllers, nations);
    if (controllerId) controllers.set(controllerId, (controllers.get(controllerId) ?? 0) + 1);
  }
  const control = [...controllers].map(([id, count]) => {
    const name = nations[id]?.name ?? id;
    return controllers.size > 1 ? `${name} (${count})` : name;
  }).join(' · ');
  const kind = region.id === 'ES-CE' || region.id === 'ES-ML'
    ? 'Ciudad autónoma'
    : profile ? 'Comunidad autónoma' : 'Región';

  return (
    <TerritoryWindow title={region.name} kind={kind} country={country} testId="region-details" onOpenCountry={onOpenCountry} onClose={onClose}>
        <dl className="grid gap-2.5">
          <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Superficie</dt><dd className="font-mono-num text-right">{formatRegionArea(region.areaKm2)}</dd></div>
          {profile && <>
            <div className="flex justify-between gap-3"><dt className="shrink-0 text-mandate-muted">Capital o sede</dt><dd className="text-right">{profile.seat}</dd></div>
            {!figures && <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Población de referencia</dt><dd className="font-mono-num">{populationFormat.format(profile.population)}</dd></div>}
          </>}
          {figures && <>
            <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Población</dt><dd className="font-mono-num">{populationFormat.format(figures.population)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-mandate-muted">PIB regional</dt><dd className="font-mono-num">{figures.nominalGdp.toLocaleString('es-ES', { maximumFractionDigits: 2 })} mil M USD</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Desempleo</dt><dd className="font-mono-num">{unemploymentRate(figures).toLocaleString('es-ES', { maximumFractionDigits: 1 })} %</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Acceso a la red estratégica</dt><dd className="font-mono-num">{Math.round(transportAccess(transportNetwork(state.construction?.transport), region.id, economy && latestEconomy(economy).regions, economy?.resources?.current.facilities) * 100)} / 100</dd></div>
            {!!projects.length && <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Obras abiertas</dt><dd>{projects.length}</dd></div>}
          </>}
          {control && <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Control territorial</dt><dd className="text-right">{control}</dd></div>}
        </dl>
        {children.length > 0 ? (
          <p className="mt-3 text-mandate-muted">{children.length === 1 ? '1 provincia' : `${children.length} provincias`}</p>
        ) : <p className="mt-3 text-mandate-muted">Unidad territorial mínima</p>}
        {cities.length > 0 && <p className="mt-2 text-mandate-muted">Ciudades del mapa · {cities.map(city => city.name).join(', ')}</p>}
        {figures && onOpenEconomy && <button className="entity-link mt-3 block" type="button" onClick={() => onOpenEconomy(region.id)}>Ver economía y empleo</button>}
        {economy?.resources?.current.regions[region.id] && onOpenResources &&
          <button type="button" className="entity-link mt-2 block" onClick={() => onOpenResources(region.id)}>Ver energía e instalaciones</button>}
        {profile && !figures && (
          <a className="mt-3 inline-block text-[10px] text-mandate-muted hover:underline" href={SPAIN_REGION_DATA_SOURCE} target="_blank" rel="noreferrer">INE · 1 ene 2025</a>
        )}
        {!profile && (
          <a className="mt-3 inline-block text-[10px] text-mandate-muted hover:underline" href="/province-atlas-sources.json" target="_blank" rel="noreferrer">Fuentes cartográficas</a>
        )}
    </TerritoryWindow>
  );
}
