import { useId } from 'react';
import { X } from 'lucide-react';
import { SPAIN_REGION_DATA_SOURCE, SPAIN_REGION_PROFILES } from '../game/regionProfiles';
import { formatRegionArea, getRegionControllerId, isCityVisibleOnMap, type LoadedWorldAtlas } from '../game/regions';
import type { GameState, MapRegionMeta } from '../game/types';
import { NationFlag } from './NationFlag';

interface RegionDetailsProps {
  region: MapRegionMeta;
  atlas: LoadedWorldAtlas;
  state: Pick<GameState, 'nations' | 'playerNationId' | 'regionControllers'>;
  onClose: () => void;
}

const populationFormat = new Intl.NumberFormat('es-ES');

export function RegionDetails({ region, atlas, state, onClose }: RegionDetailsProps) {
  const headingId = useId();
  const { nations, regionControllers } = state;
  const country = nations[region.nationId];
  const children = atlas.provincesByRegionId[region.id] ?? [];
  const profile = SPAIN_REGION_PROFILES[region.id];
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
    <aside
      data-map-ui="true"
      data-testid="region-details"
      aria-labelledby={headingId}
      className="atlas-scroll absolute top-[calc(var(--hud-bar-height)+2rem)] right-3 z-20 max-h-[calc(100dvh-12rem)] w-[min(22rem,calc(100%-1.5rem))] overflow-y-auto rounded-b border border-mandate-border/80 border-t-mandate-accent bg-mandate-panel text-mandate-text shadow-xl sm:right-5"
      onPointerDown={event => event.stopPropagation()}
      onDoubleClick={event => event.stopPropagation()}
      onWheel={event => event.stopPropagation()}
    >
      <header className="flex items-start gap-3 border-b border-mandate-border/60 px-4 py-3">
        {country && <NationFlag nation={country} size="md" className="mt-1" />}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-mandate-muted">{kind}{country && ` · ${country.name}`}</p>
          <h2 id={headingId} className="font-display text-base font-semibold leading-snug">{region.name}</h2>
        </div>
        <button type="button" className="map-control grid size-7 shrink-0 place-items-center" aria-label="Cerrar ficha territorial" onClick={onClose}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </header>
      <div className="px-4 py-3 text-xs">
        <dl className="grid gap-2.5">
          <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Superficie</dt><dd className="font-mono-num text-right">{formatRegionArea(region.areaKm2)}</dd></div>
          {profile && <>
            <div className="flex justify-between gap-3"><dt className="shrink-0 text-mandate-muted">Capital o sede</dt><dd className="text-right">{profile.seat}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Población de referencia</dt><dd className="font-mono-num">{populationFormat.format(profile.population)}</dd></div>
          </>}
          {control && <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Control territorial</dt><dd className="text-right">{control}</dd></div>}
        </dl>
        {children.length > 0 ? (
          <p className="mt-3 text-mandate-muted">{children.length === 1 ? '1 provincia' : `${children.length} provincias`}</p>
        ) : <p className="mt-3 text-mandate-muted">Unidad territorial mínima</p>}
        {cities.length > 0 && <p className="mt-2 text-mandate-muted">Ciudades del mapa · {cities.map(city => city.name).join(', ')}</p>}
        {profile ? (
          <a className="mt-3 inline-block text-[10px] text-mandate-muted hover:underline" href={SPAIN_REGION_DATA_SOURCE} target="_blank" rel="noreferrer">INE · 1 ene 2025</a>
        ) : (
          <a className="mt-3 inline-block text-[10px] text-mandate-muted hover:underline" href="/province-atlas-sources.json" target="_blank" rel="noreferrer">Fuentes cartográficas</a>
        )}
      </div>
    </aside>
  );
}
