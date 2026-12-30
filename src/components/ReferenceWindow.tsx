import { RegionalFinance } from './PublicFinance';
import { AreaMarket } from './ExchangePanels';
import { RegionalSecurity } from './InteriorIndicators';
import { RegionalJustice } from './JusticeIndicators';
import { useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { newsHeadline, newsLead } from '../game/news';
import { GAME_MENUS, SOCIETY_SECTIONS, type ReferenceWindowTarget } from '../game/navigation';
import { SPAIN_REGION_PROFILES } from '../game/regionProfiles';
import { formatRegionArea, getCityControllerId, normalizeSearchText, regionControllersFor, type LoadedWorldAtlas } from '../game/regions';
import { thematicDefinitionById, type ThematicLayerId } from '../game/thematicLayers';
import type { GameState, MapCity, MapRegionMeta, Nation } from '../game/types';
import { renderGameSectionIcon } from './MinistryDock';
import { NationFlag, RegionFlag } from './NationFlag';
import { PersonalityDirectory, type PersonalitySelectionMode } from './PersonalityDirectory';
import { CountryProfile } from './CountryProfile';
import { useDraggableWindow } from './useDraggableWindow';
import { RegionEconomyPanel, persons } from './EconomyPanels';
import { RegionalResourcesPanel, ResourceInventory, type PhysicalNavigation } from './ResourcePanels';
import { PublicWorksPanel, type InfrastructureNavigation } from './PublicWorksPanel';
import { RegionInfrastructure } from './RegionInfrastructure';
import { controlsServiceRegion, territorialDecisionAvailable } from '../game/territory/orders';
import { BusinessOverview, CompanyDirectory, type BusinessNavigation } from './EnterprisePanels';

interface ReferenceWindowProps {
  target: ReferenceWindowTarget;
  focusId?: string;
  state: GameState;
  atlas: LoadedWorldAtlas | null;
  selection?: PersonalitySelectionMode;
  onMeet: (contactId: string) => void;
  onProfile?: (contactId: string) => void;
  onSchedule?: (contactId: string) => void;
  onShowRegion: (region: MapRegionMeta) => void;
  onShowCity: (city: MapCity) => void;
  onOpenThematicLayer?: (layer: ThematicLayerId, region: MapRegionMeta) => void;
  physicalNavigation?: PhysicalNavigation;
  infrastructureNavigation?: InfrastructureNavigation;
  businessNavigation?: BusinessNavigation;
  initialRegionSection?: 'physical' | 'infrastructure' | 'empleo' | 'servicios';
  onTerritorial?: (regionId: string) => void;
  onClose: () => void;
}

interface DirectoryEntry {
  id: string;
  name: string;
  detail: string;
  nation?: Nation;
  onLocate?: () => void;
  onOpen?: () => void;
}

function ReferenceDirectory({ entries, searchLabel, initialQuery = '' }: { entries: DirectoryEntry[]; searchLabel: string; initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const term = normalizeSearchText(query);
  const results = entries.filter(entry => normalizeSearchText(`${entry.name} ${entry.detail}`).includes(term));

  return (
    <>
      <label className="directory-search mb-3">
        <Search className="size-4 shrink-0" aria-hidden="true" />
        <input type="search" aria-label={searchLabel} placeholder={searchLabel} value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      {results.length ? (
        <ul className="divide-y divide-mandate-border/60 border-y border-mandate-border/60">
          {results.map(({ id, name, detail, nation, onLocate, onOpen }) => (
            <li key={id} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                {nation && <NationFlag nation={nation} />}
                <div>
                  {onOpen ? <button className="civic-link block text-sm" type="button" onClick={onOpen}>{name}</button>
                    : <strong className="block text-sm font-medium">{name}</strong>}
                  <span className="text-xs text-mandate-muted">{detail}</span>
                </div>
              </div>
              {onLocate && (
                <button type="button" className="civic-link shrink-0" aria-label={`Ver ${name} en el mapa`} onClick={onLocate}>
                  <MapPin className="size-3.5" aria-hidden="true" /> Ver en el mapa
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : <p className="civic-muted">No hay resultados.</p>}
    </>
  );
}

function RegionDirectory({ state, atlas, focusId, onShowRegion, onOpenThematicLayer, physicalNavigation, infrastructureNavigation, businessNavigation, initialRegionSection, onTerritorial }: {
  state: GameState;
  atlas: LoadedWorldAtlas;
  focusId?: string;
  onShowRegion: (region: MapRegionMeta) => void;
  onOpenThematicLayer?: ReferenceWindowProps['onOpenThematicLayer'];
  physicalNavigation?: PhysicalNavigation;
  infrastructureNavigation?: InfrastructureNavigation;
  businessNavigation?: BusinessNavigation;
  initialRegionSection?: ReferenceWindowProps['initialRegionSection'];
  onTerritorial?: ReferenceWindowProps['onTerritorial'];
}) {
  const [nationId, setNationId] = useState(state.playerNationId);
  const [query, setQuery] = useState('');
  const [detailId, setDetailId] = useState(focusId);
  const directoryScroll = useRef<{ container: HTMLElement; regionId: string; top: number }>(undefined);
  useLayoutEffect(() => {
    const saved = directoryScroll.current;
    if (!saved) return;
    saved.container.scrollTop = detailId ? 0 : saved.top;
    if (!detailId) {
      saved.container.querySelector<HTMLButtonElement>(`[data-region-open="${saved.regionId}"]`)?.focus({ preventScroll: true });
      directoryScroll.current = undefined;
    }
  }, [detailId]);
  const economy = state.territorialEconomy;
  const countries = useMemo(() => Object.keys(atlas.regionsByOriginalNation)
    .map(id => state.nations[id])
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name, 'es')), [atlas, state.nations]);
  const term = normalizeSearchText(query);
  const rows = (atlas.regionsByOriginalNation[nationId] ?? []).flatMap(region => {
    const provinces = atlas.provincesByRegionId[region.id] ?? [];
    const matchesRegion = normalizeSearchText(region.name).includes(term);
    const matches = matchesRegion ? provinces : provinces.filter(province => normalizeSearchText(province.name).includes(term));
    return matchesRegion || matches.length ? [{ region, provinces: matches, total: provinces.length }] : [];
  });

  const detail = detailId ? atlas.regionsById[detailId] : undefined;
  if (economy && detail && economy.regions[detail.id]) {
    const profile = SPAIN_REGION_PROFILES[detail.id];
    const geography = [{ label: 'Superficie', value: formatRegionArea(detail.areaKm2) }];
    if (profile) geography.push({ label: 'Capital o sede', value: profile.seat });
    const provinces = atlas.provincesByRegionId[detail.id] ?? [];
    if (provinces.length) geography.push({ label: 'Provincias', value: persons(provinces.length) });
    const controllers = regionControllersFor(detail, atlas, state);
    const regionalLayers = (['criminalidad', 'cobertura-policial', 'eficacia-judicial', 'ocupacion-penitenciaria'] as const)
      .filter(id => controllers.size === 1 && controllers.has(state.playerNationId) && thematicDefinitionById(id)?.value(state, detail.id) !== undefined);
    const canManage = territorialDecisionAvailable(state, detail.id, infrastructureNavigation?.geography);
    return <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" className="civic-link" onClick={() => setDetailId(undefined)}>Volver a regiones</button>
        <button type="button" className="civic-link" onClick={() => onShowRegion(detail)}>
          <MapPin className="size-3.5" aria-hidden="true" /> Ver en el mapa
        </button>
        {onTerritorial && controlsServiceRegion(state, detail.id, { regions: atlas.regionsById }) &&
          <button type="button" className="civic-link" aria-haspopup="dialog" onClick={() => onTerritorial(detail.id)}>
            {canManage ? 'Actuación territorial' : 'Consultar servicios y dotación'}
          </button>}
      </div>
      <h3 className="flex items-center gap-2 font-display text-lg"><RegionFlag region={detail} size="md" /> {detail.name}</h3>
      <RegionEconomyPanel key={detail.id} economy={economy} regionId={detail.id} geography={geography}
        onActivity={businessNavigation && (id => businessNavigation.reference({ kind: 'economic-activity', id: `${detail.id}/${id}` }))}
        onDevelopment={businessNavigation && (() => businessNavigation.reference({ kind: 'nation-subject', id: `economia:factores-desarrollo:${detail.id}` }))}
        market={<AreaMarket state={state} id={detail.id}/>}
        services={<>
          {state.finance && <RegionalFinance state={state} region={detail.id} />}
          <RegionalSecurity state={state} region={detail} atlas={atlas} />
          <RegionalJustice state={state} region={detail} atlas={atlas} />
          {onOpenThematicLayer && regionalLayers.length > 0 && <section className="civic-panel">
            <h3>Comparar en el mapa</h3>
            <p className="civic-muted">El mapa usa las mismas cifras regionales que esta ficha.</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
              {regionalLayers.map(id => <button key={id} type="button" className="civic-link" onClick={() => onOpenThematicLayer(id, detail)}>
                <MapPin size={14} aria-hidden="true" /> {thematicDefinitionById(id)?.title}
              </button>)}
            </div>
          </section>}
        </>}
        businesses={businessNavigation && <BusinessOverview state={state} regionId={detail.id} navigation={businessNavigation} />}
        initialSection={detail.id === focusId ? initialRegionSection : undefined} physical={physicalNavigation && economy.resources
          ? <RegionalResourcesPanel regionId={detail.id} territorial={economy} navigation={physicalNavigation} /> : undefined}
        infrastructure={infrastructureNavigation && <RegionInfrastructure state={state} regionId={detail.id} navigation={infrastructureNavigation}
          onPhysical={physicalNavigation?.open} />} />
    </div>;
  }

  return (
    <>
      <p className="civic-muted mb-3">Las necesidades y los recursos cambian de una región a otra. Puede recorrer el mapa o abrir las fichas que cuentan con datos de economía, empleo y servicios.</p>
      <div className="directory-filters">
        <label className="flex items-center gap-2 text-mandate-muted">
          País
          <select className="civic-select" value={nationId} onChange={event => {
            setNationId(event.target.value);
            setQuery('');
          }}>
            {countries.map(country => <option key={country.id} value={country.id}>{country.name}</option>)}
          </select>
        </label>
        <label className="directory-search">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <input type="search" aria-label="Buscar región o provincia" placeholder="Buscar región o provincia" value={query} onChange={event => setQuery(event.target.value)} />
        </label>
      </div>
      {!rows.length && <p className="civic-muted">No se ha encontrado ninguna región o provincia con ese nombre en el país seleccionado.</p>}
      <ul className="divide-y divide-mandate-border/60 border-y border-mandate-border/60">
        {rows.map(({ region, provinces, total }) => (
          <li key={region.id} className="py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <strong className="flex items-center gap-2 text-sm font-medium"><RegionFlag region={region} /> {region.name}</strong>
                <span className="font-mono-num text-xs text-mandate-muted">{formatRegionArea(region.areaKm2)}</span>
              </div>
              <div className="flex flex-wrap justify-end gap-x-3 gap-y-1">
                {economy?.regions[region.id] && <button type="button" className="civic-link"
                  aria-label={`Consultar economía de ${region.name}`} data-region-open={region.id} onClick={event => {
                    const container = event.currentTarget.closest<HTMLElement>('.reference-content');
                    if (container) directoryScroll.current = { container, regionId: region.id, top: container.scrollTop };
                    setDetailId(region.id);
                  }}>Abrir ficha regional</button>}
                <button type="button" className="civic-link shrink-0" aria-label={`Ver ${region.name} en el mapa`} onClick={() => onShowRegion(region)}>
                  <MapPin className="size-3.5" aria-hidden="true" /> Ver en el mapa
                </button>
              </div>
            </div>
            {provinces.length > 0 && (
              <details key={term} open={term ? true : undefined} className="mt-2 pl-3">
                <summary className="cursor-pointer text-xs text-mandate-light">{total === 1 ? '1 provincia' : `${total} provincias`}</summary>
                <ul className="mt-1 divide-y divide-mandate-border/40 border-l border-mandate-border/60 pl-2.5">
                  {provinces.map(province => (
                    <li key={province.id} className="flex flex-wrap justify-between gap-x-3 py-1.5 text-xs">
                      <span>{province.name}</span>
                      <span className="font-mono-num text-mandate-muted">{formatRegionArea(province.areaKm2)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

function Territory({ id, state, atlas, focusId, onShowRegion, onShowCity, onOpenThematicLayer, physicalNavigation, infrastructureNavigation, businessNavigation, initialRegionSection, onTerritorial }:
  Pick<ReferenceWindowProps, 'state' | 'atlas' | 'focusId' | 'onShowRegion' | 'onShowCity' | 'physicalNavigation' |
    'infrastructureNavigation' | 'businessNavigation' | 'initialRegionSection' | 'onTerritorial' | 'onOpenThematicLayer'> & {
  id: Extract<ReferenceWindowTarget, { menu: 'territorio' }>['id'];
}) {
  if (id === 'obras-publicas') {
    return infrastructureNavigation
      ? <PublicWorksPanel state={state} navigation={infrastructureNavigation} />
      : <p className="civic-muted">El registro nacional de obras públicas no está disponible.</p>;
  }
  if (id === 'recursos-naturales') {
    const territorial = state.territorialEconomy;
    return territorial?.resources && physicalNavigation ? <ResourceInventory territorial={territorial} navigation={physicalNavigation} focusId={focusId} />
      : <p className="civic-muted">No hay un inventario detallado de recursos para este país.</p>;
  }
  if (!atlas) return <p className="civic-muted">El atlas aún no está disponible.</p>;

  if (id === 'regiones') {
    return <RegionDirectory state={state} atlas={atlas} focusId={focusId} onShowRegion={onShowRegion}
      onOpenThematicLayer={onOpenThematicLayer} physicalNavigation={physicalNavigation} infrastructureNavigation={infrastructureNavigation}
      businessNavigation={businessNavigation} initialRegionSection={initialRegionSection} onTerritorial={onTerritorial} />;
  }

  const entries = atlas.cities.filter(city =>
    getCityControllerId(city, atlas, state.regionControllers, state.nations) === state.playerNationId,
  ).map(city => ({
    id: city.id,
    name: city.name,
    detail: atlas.regionsById[city.regionId].name,
    onLocate: () => onShowCity(city),
  })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return <>
    <p className="civic-muted mb-3">Las ciudades de este directorio están localizadas en el atlas. Abra una en el mapa para situarla en su región.</p>
    <ReferenceDirectory entries={entries} searchLabel="Buscar ciudad" initialQuery={entries.find(entry => entry.id === focusId)?.name} />
  </>;
}

function International({ id, state, focusId, atlas, onMeet, onSchedule, onShowRegion, openNews, onReference }:
  Pick<ReferenceWindowProps, 'state' | 'focusId' | 'atlas' | 'onMeet' | 'onSchedule' | 'onShowRegion'> & {
  id: Extract<ReferenceWindowTarget, { menu: 'internacional' }>['id']; openNews?: (id: string) => void; onReference?: BusinessNavigation['reference'];
}) {
  const nations = useMemo(() => Object.values(state.nations).sort((a, b) => a.name.localeCompare(b.name, 'es')), [state.nations]);
  const [focusNation, ...agreementParts] = focusId?.split('/') ?? [];
  const focusAgreement = agreementParts.length ? agreementParts.join('/') : undefined;
  const [selectedNationId, setSelectedNationId] = useState<string | undefined>(focusNation);

  if (id === 'paises') {
    const selected = selectedNationId ? state.nations[selectedNationId] : undefined;
    if (selected) return <>
      <button className="civic-link mb-3" type="button" onClick={() => setSelectedNationId(undefined)}>Ver todos los países</button>
      <CountryProfile key={selected.id} state={state} nation={selected} atlas={atlas}
        onMeet={onMeet} onSchedule={onSchedule} onRegion={onShowRegion} onReference={onReference} focusAgreement={selected.id === focusNation ? focusAgreement : undefined} />
    </>;
    const entries = nations.map(nation => ({
      id: nation.id,
      name: nation.name,
      detail: `${nation.capital} · ${nation.region} · ${nation.bloc}`,
      nation,
      onOpen: () => setSelectedNationId(nation.id),
    }));
    return <ReferenceDirectory entries={entries} searchLabel="Buscar país, capital o bloque" />;
  }

  if (id === 'organizaciones-internacionales') {
    const groups = new Map<string, number>();
    for (const { bloc } of nations) {
      if (bloc !== 'No Alineados') groups.set(bloc, (groups.get(bloc) ?? 0) + 1);
    }
    return (
      <section className="civic-panel">
        <h3>Bloques del escenario</h3>
        <dl className="divide-y divide-mandate-border/60">
          {[...groups].sort(([a], [b]) => a.localeCompare(b, 'es')).map(([bloc, count]) => (
            <div key={bloc} className="flex justify-between gap-3 py-2.5">
              <dt className="text-sm">{bloc}</dt>
              <dd className="text-xs text-mandate-muted">{count} {count === 1 ? 'país o territorio' : 'países o territorios'}</dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }

  const securityNews = state.newsFeed.filter(event => event.scope === 'mundial' && event.category === 'seguridad');
  return (
    <section className="civic-panel">
      <h3>Noticias de seguridad internacional</h3>
      {!securityNews.length && <p className="civic-muted">Todavía no hay noticias de seguridad internacional.</p>}
      <ul className="divide-y divide-mandate-border/60">
        {securityNews.map(event => (
          <li key={event.id} className="py-3">
            <time className="text-xs text-mandate-muted" dateTime={event.date}>{formatCalendarDateShort(event.date)} · {event.nationName}</time>
            <h4 className="mt-1">{openNews ? <button type="button" className="civic-link" onClick={() => openNews(event.id)}>{newsHeadline(event)}</button>
              : newsHeadline(event)}</h4>
            <p className="civic-muted">{newsLead(event)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ReferenceWindow({ target, focusId, state, atlas, selection, onMeet, onProfile, onSchedule, onShowRegion, onShowCity,
  onOpenThematicLayer, physicalNavigation, infrastructureNavigation, businessNavigation, initialRegionSection, onTerritorial, onClose }: ReferenceWindowProps) {
  const headingId = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const menu = GAME_MENUS.find(menu => menu.id === target.menu)!;
  const { label } = menu.sections.find(({ target: section }) => section.id === target.id)!;
  const nation = state.nations[state.playerNationId];

  return (
    <div data-map-ui="true" className={selection
      ? 'fixed inset-0 z-[45] flex items-center justify-center bg-[#020913ab] px-3 py-3 sm:px-6'
      : 'ministry-window-layer pointer-events-none fixed inset-x-0 top-[var(--hud-bar-height)] z-30 flex items-center justify-center px-3 py-3 sm:px-6'}>
      <section
        ref={windowRef}
        role="dialog"
        aria-modal={selection ? true : undefined}
        aria-labelledby={headingId}
        data-testid="reference-window"
        onPointerDown={event => event.stopPropagation()}
        onWheel={event => event.stopPropagation()}
        className="pointer-events-auto flex h-[640px] max-h-full w-full max-w-[920px] flex-col overflow-hidden border-t border-mandate-accent/70 bg-mandate-panel shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
      >
        <header {...dragHandle} className="flex items-center justify-between gap-3 border-b border-mandate-border/70 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="shrink-0 text-mandate-light">{renderGameSectionIcon(target, 'size-5')}</span>
            <div>
              <h2 id={headingId} className="font-display text-base font-semibold leading-tight text-mandate-text">{label}</h2>
              <p className="text-[11px] text-mandate-muted">
                {selection?.label ?? (target.menu === 'internacional' ? menu.label : `${menu.label} · ${nation.name}`)}
              </p>
            </div>
          </div>
          <button type="button" aria-label={`Cerrar ${label}`} className="map-control grid size-8 shrink-0 place-items-center" onClick={onClose}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        <div className="reference-content civic atlas-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {target.menu === 'sociedad' && target.id === 'empresas' && businessNavigation && <CompanyDirectory state={state} focusId={focusId} navigation={businessNavigation} />}
          {target.menu === 'sociedad' && target.id !== 'empresas' && <PersonalityDirectory
            state={state}
            organizationCategory={SOCIETY_SECTIONS.find(section => section.id === target.id)?.category}
            organizationId={focusId}
            onMeet={onMeet}
            onSchedule={onSchedule}
            onProfile={onProfile}
            onReference={businessNavigation?.reference}
            selection={selection}
          />}
          {target.menu === 'territorio' && <Territory id={target.id} state={state} atlas={atlas} focusId={focusId} onShowRegion={onShowRegion} onOpenThematicLayer={onOpenThematicLayer}
            onShowCity={onShowCity} physicalNavigation={physicalNavigation} infrastructureNavigation={infrastructureNavigation} businessNavigation={businessNavigation} initialRegionSection={initialRegionSection} onTerritorial={onTerritorial} />}
          {target.menu === 'internacional' && <International id={target.id} state={state} focusId={focusId} atlas={atlas} openNews={infrastructureNavigation?.openNews}
            onMeet={onMeet} onSchedule={onSchedule} onShowRegion={onShowRegion} onReference={businessNavigation?.reference} />}
        </div>
      </section>
    </div>
  );
}
