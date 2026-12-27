import { useId, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { addMonths } from '../game/calendar';
import { formatSpanishMonthLong } from '../game/concepts';
import { NATION_DATA_GUIDE } from '../game/nationState';
import { SPAIN_REGION_PROFILES } from '../game/regionProfiles';
import { formatRegionArea, regionControllersFor, isCityVisibleOnMap, type LoadedWorldAtlas } from '../game/regions';
import { latestEconomy, unemploymentRate } from '../game/economy/accounts';
import type { GameState, MapRegionMeta, Nation } from '../game/types';
import { NationFlag, RegionFlag } from './NationFlag';
import { useDraggableWindow } from './useDraggableWindow';
import { transportNetwork } from '../game/transportInfrastructure';
import { transportAccess } from '../game/transportNetwork';
import { territorialDecisionAvailable } from '../game/territory/orders';
import type { PhysicalTarget } from '../game/resources/types';
import type { InfrastructureNavigation } from './PublicWorksPanel';
import { RegionInfrastructure } from './RegionInfrastructure';
import { RegionalSecurity } from './InteriorIndicators';
import { Explain } from './Explain';

interface RegionDetailsProps {
  region: MapRegionMeta;
  atlas: LoadedWorldAtlas;
  state: GameState;
  onOpenCountry: (id: string) => void;
  onOpenRegion: (id: string) => void;
  infrastructureNavigation: InfrastructureNavigation;
  onOpenPhysical: (target: PhysicalTarget) => void;
  onTerritorial?: () => void;
  onClose: () => void;
}

const populationFormat = new Intl.NumberFormat('es-ES');

function TerritoryWindow({ title, kind, country, region, testId, children, onOpenCountry, onClose }: {
  title: string; kind: string; country?: Nation; region?: MapRegionMeta; testId: string; children: ReactNode;
  onOpenCountry: (id: string) => void; onClose: () => void;
}) {
  const headingId = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const countryFlag = country && <NationFlag nation={country} size="md" showInfo={false} />;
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
      <div className="min-w-0 flex-1">
        {region && country && <button type="button" className="entity-link inline-flex max-w-full cursor-pointer items-center gap-2 text-left text-xs"
          aria-label={`Ver país · ${country.name}`} onClick={() => onOpenCountry(country.id)}>
          {countryFlag}<span className="truncate">{country.name}</span>
        </button>}
        <div className={`flex items-center gap-2.5 ${region && country ? 'ml-3 mt-2 border-l border-mandate-border/70 pl-3' : ''}`}>
          {region ? <RegionFlag region={region} size="md" /> : country && (
            <button type="button" className="shrink-0 cursor-pointer" aria-label={`Abrir ficha de ${country.name}`}
              onClick={() => onOpenCountry(country.id)}>{countryFlag}</button>
          )}
          <div className="min-w-0">
            <p className="text-[11px] text-mandate-muted">{kind}</p>
            <h2 id={headingId} className="font-display text-base font-semibold leading-snug">{title}</h2>
          </div>
        </div>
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
  return <TerritoryWindow title={country.name} kind={country.region} country={country} testId="country-details"
    onOpenCountry={onOpenCountry} onClose={onClose}>
    <dl className="grid gap-2.5">
      <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Capital</dt><dd>{country.capital}</dd></div>
      <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Población</dt><dd>{populationFormat.format(Math.round(country.population * 1_000_000))}</dd></div>
      <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Bloque</dt><dd>{country.bloc}</dd></div>
    </dl>
    <button className="entity-link mt-3" type="button" onClick={() => onOpenCountry(country.id)}>Ver país · {country.name}</button>
  </TerritoryWindow>;
}

export function RegionDetails({ region, atlas, state, onOpenCountry, onOpenRegion, infrastructureNavigation, onOpenPhysical, onTerritorial, onClose }: RegionDetailsProps) {
  const { nations } = state;
  const country = nations[region.nationId];
  const children = atlas.provincesByRegionId[region.id] ?? [];
  const profile = SPAIN_REGION_PROFILES[region.id];
  const economy = state.territorialEconomy;
  const snapshot = economy && latestEconomy(economy);
  const figures = snapshot?.regions[region.id];
  const period = economy?.history.monthly.length && snapshot
    ? `Balance de ${formatSpanishMonthLong(addMonths(snapshot.date, -1))}` : 'Datos al inicio de la campaña';
  const cities = atlas.cities.filter(city => city.regionId === region.id && isCityVisibleOnMap(city, atlas, state));
  const controllers = regionControllersFor(region, atlas, state);
  const control = [...controllers].map(([id, count]) => {
    const name = nations[id]?.name ?? id;
    return controllers.size > 1 ? `${name} (${count})` : name;
  }).join(' · ');
  const kind = region.id === 'ES-CE' || region.id === 'ES-ML'
    ? 'Ciudad autónoma'
    : profile ? 'Comunidad autónoma' : 'Región';

  return (
    <TerritoryWindow title={region.name} kind={kind} country={country} region={region} testId="region-details" onOpenCountry={onOpenCountry} onClose={onClose}>
        {figures && <p className="mb-2.5 text-mandate-muted">{period}</p>}
        <dl className="grid gap-2.5">
          <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Superficie</dt><dd className="font-mono-num text-right">{formatRegionArea(region.areaKm2)}</dd></div>
          {profile && <>
            <div className="flex justify-between gap-3"><dt className="shrink-0 text-mandate-muted">Capital o sede</dt><dd className="text-right">{profile.seat}</dd></div>
            {!figures && <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Población de referencia</dt><dd className="font-mono-num">{populationFormat.format(profile.population)}</dd></div>}
          </>}
          {figures && <>
            <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Población</dt><dd className="font-mono-num">{populationFormat.format(figures.population)}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-mandate-muted">PIB nominal</dt><dd className="font-mono-num"><Explain title="PIB nominal de la región" content={`${period}. Valor de lo producido en la región a los precios del periodo, expresado a ritmo anual.`}>
              {figures.nominalGdp.toLocaleString('es-ES', { maximumFractionDigits: 2 })} mil M USD
            </Explain></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Desempleo</dt><dd className="font-mono-num"><Explain title="Tasa de desempleo regional" content={`${period}. ${NATION_DATA_GUIDE.unemployment}`}>
              {unemploymentRate(figures).toLocaleString('es-ES', { maximumFractionDigits: 2 })} %
            </Explain></dd></div>
            <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Acceso a la red estratégica</dt><dd className="font-mono-num">{Math.round(transportAccess(transportNetwork(state.construction?.transport), region.id, snapshot?.regions, economy?.resources?.current.facilities) * 100)} / 100</dd></div>
          </>}
          {control && <div className="flex justify-between gap-3"><dt className="text-mandate-muted">Control territorial</dt><dd className="text-right">{control}</dd></div>}
        </dl>
        {children.length > 0 ? (
          <p className="mt-3 text-mandate-muted">{children.length === 1 ? '1 provincia' : `${children.length} provincias`}</p>
        ) : <p className="mt-3 text-mandate-muted">Unidad territorial mínima</p>}
        {cities.length > 0 && <p className="mt-2 text-mandate-muted">Ciudades del mapa · {cities.map(city => city.name).join(', ')}</p>}
        {country && [...controllers.keys()].filter(id => id !== country.id).map(id => (
          <button key={id} type="button" className="entity-link mt-2 block" onClick={() => onOpenCountry(id)}>Ver país controlador · {nations[id]?.name ?? id}</button>
        ))}
        {figures && <button className="entity-link mt-3 block" type="button" onClick={() => onOpenRegion(region.id)}>Ver ficha completa de la región</button>}
        {onTerritorial && <button className="entity-link mt-2 block" type="button" aria-haspopup="dialog" onClick={onTerritorial}>
          {territorialDecisionAvailable(state, region.parentRegionId ?? region.id, infrastructureNavigation.geography)
            ? 'Actuación territorial' : 'Consultar servicios y dotación'}
        </button>}
        <RegionalSecurity state={state} region={region} atlas={atlas} compact />
        <RegionInfrastructure key={region.id} state={state} regionId={region.id} navigation={infrastructureNavigation} onPhysical={onOpenPhysical} compact />
    </TerritoryWindow>
  );
}
