import { useId, type ReactNode } from 'react';
import { ArrowUpRight, BriefcaseBusiness, ChartLine, Flag, MapPin, Route, Ruler, SlidersHorizontal, UsersRound, X, type LucideIcon } from 'lucide-react';
import { ECONOMY_CONCEPTS, economyBalancePeriod } from '../game/concepts';
import { SPAIN_REGION_PROFILES } from '../game/regionProfiles';
import { formatRegionArea, regionControllersFor, isCityVisibleOnMap, type LoadedWorldAtlas } from '../game/regions';
import { latestEconomy } from '../game/economy/accounts';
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
import { regionalUnemployment } from './RegionOverview';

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
    className={`atlas-scroll absolute top-[calc(var(--hud-bar-height)+2rem)] right-3 z-20 max-h-[calc(100dvh-12rem)] w-[min(22rem,calc(100%-1.5rem))] overflow-y-auto rounded-b border border-mandate-border/80 border-t-mandate-accent bg-mandate-panel text-mandate-text shadow-xl sm:right-5${region ? ' region-map-card' : ''}`}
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

function CompactRegionFact({ label, icon: Icon, children }: { label: string; icon: LucideIcon; children: ReactNode }) {
  return <div><dt><Icon size={13} aria-hidden="true" />{label}</dt><dd>{children}</dd></div>;
}

export function RegionDetails({ region, atlas, state, onOpenCountry, onOpenRegion, infrastructureNavigation, onOpenPhysical, onTerritorial, onClose }: RegionDetailsProps) {
  const { nations } = state;
  const country = nations[region.nationId];
  const children = atlas.provincesByRegionId[region.id] ?? [];
  const profile = SPAIN_REGION_PROFILES[region.id];
  const economy = state.territorialEconomy;
  const snapshot = economy && latestEconomy(economy);
  const figures = snapshot?.regions[region.id];
  const period = economyBalancePeriod(economy?.history.monthly.at(-1)?.date);
  const unemployment = figures && snapshot && regionalUnemployment(figures, snapshot.national, period);
  const access = figures && Math.round(transportAccess(transportNetwork(state.construction?.transport), region.id,
    snapshot?.regions, economy?.resources?.current.facilities) * 100);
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
        {figures && <p className="region-compact-period">{period}</p>}
        <dl className="region-compact-facts">
          <CompactRegionFact label="Superficie" icon={Ruler}>{formatRegionArea(region.areaKm2)}</CompactRegionFact>
          {profile && <>
            <CompactRegionFact label="Capital o sede" icon={MapPin}>{profile.seat}</CompactRegionFact>
            {!figures && <CompactRegionFact label="Población de referencia" icon={UsersRound}>{populationFormat.format(profile.population)}</CompactRegionFact>}
          </>}
          {figures && <>
            <CompactRegionFact label="Población" icon={UsersRound}><Explain title="Población de la región" content={`${period}. Número de habitantes de la región en el balance, sumados todos los grupos de edad.`}>{populationFormat.format(figures.population)}</Explain></CompactRegionFact>
            <CompactRegionFact label="PIB" icon={ChartLine}><Explain title="PIB de la región" content={`${period}. ${ECONOMY_CONCEPTS.gdp} Esta cifra se expresa en dólares corrientes al ritmo de un año.`}>
              {figures.nominalGdp.toLocaleString('es-ES', { maximumFractionDigits: 2 })} mil M USD
            </Explain></CompactRegionFact>
            {unemployment && <CompactRegionFact label="Desempleo" icon={BriefcaseBusiness}><Explain title="Tasa de desempleo regional" content={unemployment.help}>
              {unemployment.local.toLocaleString('es-ES', { maximumFractionDigits: 2 })} %
            </Explain></CompactRegionFact>}
            {access !== undefined && <CompactRegionFact label="Acceso a la red estratégica" icon={Route}>
              <Explain title="Acceso a la red estratégica" content="Puntuación de 0 a 100 calculada con la red operativa. El acceso de viajeros pesa un 55 % y el de mercancías un 45 %. Intervienen las conexiones disponibles y cuánto facilitan los desplazamientos.">
                <span className="region-compact-access"><meter min={0} max={100} value={access} aria-hidden="true" />{access} / 100</span>
              </Explain>
            </CompactRegionFact>}
          </>}
          {control && <CompactRegionFact label="Control territorial" icon={Flag}>{control}</CompactRegionFact>}
        </dl>
        {children.length > 0 ? (
          <p className="mt-3 text-mandate-muted">{children.length === 1 ? '1 provincia' : `${children.length} provincias`}</p>
        ) : <p className="mt-3 text-mandate-muted">Unidad territorial mínima</p>}
        {cities.length > 0 && <p className="mt-2 text-mandate-muted">Ciudades del mapa · {cities.map(city => city.name).join(', ')}</p>}
        {country && [...controllers.keys()].filter(id => id !== country.id).map(id => (
          <button key={id} type="button" className="entity-link mt-2 block" onClick={() => onOpenCountry(id)}>Ver país controlador · {nations[id]?.name ?? id}</button>
        ))}
        {(figures || onTerritorial) && <div className="region-compact-actions">
          {figures && <button className="entity-link inline-flex items-center gap-1" type="button" onClick={() => onOpenRegion(region.id)}>
            <ArrowUpRight size={13} aria-hidden="true" />Ver ficha completa de la región</button>}
          {onTerritorial && <button className="entity-link inline-flex items-center gap-1" type="button" aria-haspopup="dialog" onClick={onTerritorial}>
            <SlidersHorizontal size={13} aria-hidden="true" />{territorialDecisionAvailable(state, region.parentRegionId ?? region.id, infrastructureNavigation.geography)
              ? 'Actuación territorial' : 'Consultar servicios y dotación'}
          </button>}
        </div>}
        <RegionalSecurity state={state} region={region} atlas={atlas} compact />
        <RegionInfrastructure key={region.id} state={state} regionId={region.id} navigation={infrastructureNavigation} onPhysical={onOpenPhysical} compact />
    </TerritoryWindow>
  );
}
