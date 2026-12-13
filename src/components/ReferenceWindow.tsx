import { PublicFinance, RegionalFinance } from './PublicFinance';
import { AreaMarket, CountryMarket, MarketPanel } from './ExchangePanels';
import { IndicatorTrends } from './IndicatorCharts';
import { useId, useMemo, useState } from 'react';
import { MapPin, Search, X } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { countryLeaders } from '../game/foreignLeaders';
import { currentGovernment, governmentFormLabel } from '../game/constitution/rules';
import { LAW_BY_ID } from '../game/civicData';
import { corruptionFactors, corruptionIndex } from '../game/integrity';
import { GAME_MENUS, SOCIETY_SECTIONS, type ReferenceWindowTarget } from '../game/navigation';
import { explainTotal } from '../game/opinions';
import { currentValue, valueLabel } from '../game/policies';
import { SPAIN_REGION_PROFILES } from '../game/regionProfiles';
import { formatRegionArea, getCityControllerId, normalizeSearchText, type LoadedWorldAtlas } from '../game/regions';
import type { GameState, MapCity, MapRegionMeta, Nation } from '../game/types';
import { PublicOpinion } from './CivicWorkspace';
import { ModifierRows } from './Explain';
import { renderGameSectionIcon } from './MinistryDock';
import { NationFlag } from './NationFlag';
import { PersonalityDirectory, type PersonalitySelectionMode } from './PersonalityDirectory';
import { ContactCard } from './ContactCard';
import { useDraggableWindow } from './useDraggableWindow';
import { MetricGrid as Metrics, NationalEconomyPanel, RegionEconomyPanel, persons } from './EconomyPanels';
import { RegionalResourcesPanel, ResourceInventory, type PhysicalNavigation } from './ResourcePanels';
import { PublicWorksPanel, type InfrastructureNavigation } from './PublicWorksPanel';
import { RegionInfrastructure } from './RegionInfrastructure';
import { BusinessOverview, CompanyDirectory, type BusinessNavigation } from './EnterprisePanels';

interface ReferenceWindowProps {
  target: ReferenceWindowTarget;
  focusId?: string;
  state: GameState;
  atlas: LoadedWorldAtlas | null;
  selection?: PersonalitySelectionMode;
  onMeet: (contactId: string) => void;
  onShowRegion: (region: MapRegionMeta) => void;
  onShowCity: (city: MapCity) => void;
  onOpenRegionEconomy?: (id: string) => void;
  physicalNavigation?: PhysicalNavigation;
  infrastructureNavigation?: InfrastructureNavigation;
  businessNavigation?: BusinessNavigation;
  initialRegionSection?: 'physical' | 'infrastructure';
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

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const formatNumber = (value: number) => number.format(value);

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

function RegionDirectory({ state, atlas, focusId, onShowRegion, physicalNavigation, infrastructureNavigation, businessNavigation, initialRegionSection }: {
  state: GameState;
  atlas: LoadedWorldAtlas;
  focusId?: string;
  onShowRegion: (region: MapRegionMeta) => void;
  physicalNavigation?: PhysicalNavigation;
  infrastructureNavigation?: InfrastructureNavigation;
  businessNavigation?: BusinessNavigation;
  initialRegionSection?: ReferenceWindowProps['initialRegionSection'];
}) {
  const [nationId, setNationId] = useState(state.playerNationId);
  const [query, setQuery] = useState('');
  const [detailId, setDetailId] = useState(focusId);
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
    return <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" className="civic-link" onClick={() => setDetailId(undefined)}>Volver a regiones</button>
        <button type="button" className="civic-link" onClick={() => onShowRegion(detail)}>
          <MapPin className="size-3.5" aria-hidden="true" /> Ver en el mapa
        </button>
      </div>
      <h3 className="font-display text-lg">{detail.name}</h3>
      {state.finance && <RegionalFinance state={state} region={detail.id}/>}
      <RegionEconomyPanel key={detail.id} economy={economy} regionId={detail.id} geography={geography}
        market={<AreaMarket state={state} id={detail.id}/>}
        businesses={businessNavigation && <BusinessOverview state={state} regionId={detail.id} navigation={businessNavigation} />}
        initialSection={initialRegionSection} physical={physicalNavigation && economy.resources
          ? <RegionalResourcesPanel regionId={detail.id} territorial={economy} navigation={physicalNavigation} /> : undefined}
        infrastructure={infrastructureNavigation && <RegionInfrastructure state={state} regionId={detail.id} navigation={infrastructureNavigation}
          onPhysical={physicalNavigation?.open} />} />
    </div>;
  }

  return (
    <>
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
      {!rows.length && <p className="civic-muted">No hay resultados.</p>}
      <ul className="divide-y divide-mandate-border/60 border-y border-mandate-border/60">
        {rows.map(({ region, provinces, total }) => (
          <li key={region.id} className="py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <strong className="block text-sm font-medium">{region.name}</strong>
                <span className="font-mono-num text-xs text-mandate-muted">{formatRegionArea(region.areaKm2)}</span>
              </div>
              <div className="flex flex-wrap justify-end gap-x-3 gap-y-1">
                {economy?.regions[region.id] && <button type="button" className="civic-link"
                  aria-label={`Consultar economía de ${region.name}`} onClick={() => setDetailId(region.id)}>Economía y empleo</button>}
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

function Territory({ id, state, atlas, focusId, onShowRegion, onShowCity, physicalNavigation, infrastructureNavigation, businessNavigation, initialRegionSection }:
  Pick<ReferenceWindowProps, 'state' | 'atlas' | 'focusId' | 'onShowRegion' | 'onShowCity' | 'physicalNavigation' |
    'infrastructureNavigation' | 'businessNavigation' | 'initialRegionSection'> & {
  id: Extract<ReferenceWindowTarget, { menu: 'territorio' }>['id'];
}) {
  if (id === 'recursos-naturales') {
    const territorial = state.territorialEconomy;
    return territorial?.resources && physicalNavigation ? <ResourceInventory territorial={territorial} navigation={physicalNavigation} focusId={focusId} />
      : <p className="civic-muted">Este país no dispone de un inventario territorial detallado.</p>;
  }
  if (!atlas) return <p className="civic-muted">El atlas aún no está disponible.</p>;

  if (id === 'regiones') {
    return <RegionDirectory state={state} atlas={atlas} focusId={focusId} onShowRegion={onShowRegion}
      physicalNavigation={physicalNavigation} infrastructureNavigation={infrastructureNavigation} businessNavigation={businessNavigation} initialRegionSection={initialRegionSection} />;
  }

  const entries = atlas.cities.filter(city =>
    getCityControllerId(city, atlas, state.regionControllers, state.nations) === state.playerNationId,
  ).map(city => ({
    id: city.id,
    name: city.name,
    detail: atlas.regionsById[city.regionId].name,
    onLocate: () => onShowCity(city),
  })).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  return <ReferenceDirectory entries={entries} searchLabel="Buscar ciudad" initialQuery={entries.find(entry => entry.id === focusId)?.name} />;
}

function International({ id, state, focusId, onMeet }: Pick<ReferenceWindowProps, 'state' | 'focusId' | 'onMeet'> & {
  id: Extract<ReferenceWindowTarget, { menu: 'internacional' }>['id'];
}) {
  const nations = useMemo(() => Object.values(state.nations).sort((a, b) => a.name.localeCompare(b.name, 'es')), [state.nations]);
  const [selectedNationId, setSelectedNationId] = useState(focusId);

  if (id === 'paises') {
    const selected = selectedNationId ? state.nations[selectedNationId] : undefined;
    if (selected) {
      const domestic = selected.id === state.playerNationId;
      const offices = domestic ? [] : countryLeaders(state.civic, selected.id);
      const domesticIds = new Set([state.constitution.headOfState?.personId, currentGovernment(state)?.personId]);
      const holders = domestic ? state.civic.contacts.filter(person => domesticIds.has(person.id)) : [];
      return <>
        <button className="civic-link mb-3" type="button" onClick={() => setSelectedNationId(undefined)}>Ver todos los países</button>
        <section className="civic-panel">
          <div className="flex items-center gap-2"><NationFlag nation={selected} focusable /><h3>{selected.name}</h3></div>
          <p className="civic-muted">{selected.capital} · {selected.region} · {selected.bloc}{domestic && ` · ${governmentFormLabel(state.constitution.provisions)}`}</p>
        </section>
        {!domestic&&<CountryMarket state={state} id={selected.id}/>}
        <section className="civic-panel mt-3">
          <h3>Jefaturas del Estado y del Gobierno</h3>
          {domestic ? <>
            <div className="directory-grid">{holders.map(person => <ContactCard key={person.id} state={state} contact={person} onMeet={onMeet} />)}</div>
            {!state.constitution.headOfState && <p className="civic-muted">Jefatura del Estado vacante.</p>}
          </> : offices.length ? <div className="directory-grid">
            {offices.map(({ person, office }) => <ContactCard key={person.id} state={state} contact={person} onMeet={onMeet}
              note={office.headOfState && office.headOfGovernment ? 'Jefatura del Estado y del Gobierno' : office.headOfState ?? office.headOfGovernment} />)}
          </div> : <p className="civic-muted">Titulares sin registrar para este escenario.</p>}
        </section>
      </>;
    }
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
            <h4 className="mt-1">{event.headline}</h4>
            <p className="civic-muted">{event.summary}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Indicators({ id, state, onMeet, focusId, onOpenRegionEconomy, infrastructureNavigation, businessNavigation }:
  Pick<ReferenceWindowProps, 'state' | 'onMeet' | 'focusId' | 'onOpenRegionEconomy' | 'infrastructureNavigation' | 'businessNavigation'> & {
  id: Extract<ReferenceWindowTarget, { menu: 'indicadores' }>['id'];
}) {
  const nation = state.nations[state.playerNationId];
  if(id==='finanzas') return <PublicFinance state={state} tab="indicadores"/>;
  if(id==='comercio'||id==='turismo'||id==='inversion') return businessNavigation && <MarketPanel key={id} state={state} id={id} navigation={businessNavigation}/>;
  const laborLaws = [
    { label: 'Atención pública al empleo', value: `${formatNumber(state.civic.attention.empleo)}/100` },
    ...['smi', 'jornada', 'prestacion-paro'].map(lawId => ({
      label: LAW_BY_ID[lawId].title, value: valueLabel(lawId, currentValue(state.civic, lawId)),
    })),
  ];
  if (state.territorialEconomy && (id === 'economia' || id === 'demografia' || id === 'empleo' || id === 'desarrollo')) {
    return <div className="space-y-4">
      <NationalEconomyPanel id={id} economy={state.territorialEconomy} nation={nation} onOpenRegion={onOpenRegionEconomy} />
      {id === 'economia' && businessNavigation && <BusinessOverview state={state} navigation={businessNavigation} />}
      {id === 'empleo' && <section className="civic-panel"><h3>Políticas laborales vigentes</h3><Metrics values={laborLaws} /></section>}
    </div>;
  }

  switch (id) {
    case 'economia':
      return <Metrics values={[
        { label: 'PIB', value: `${formatNumber(nation.gdp)} mil millones USD` },
        { label: 'Crecimiento anualizado', value: `${formatNumber(nation.gdpGrowth)} %` },
        { label: 'Inflación anual', value: `${formatNumber(nation.inflation)} %` },
        { label: 'Tesoro', value: `${formatNumber(nation.treasury)} mil millones USD` },
        { label: 'Deuda pública', value: `${formatNumber(nation.debtRatio)} % del PIB` },
      ]} />;
    case 'demografia':
      return <Metrics values={[{ label: 'Población total', value: `${formatNumber(nation.population)} millones` }]} />;
    case 'empleo':
      return <Metrics values={laborLaws} />;
    case 'desarrollo':
      return <Metrics values={[
        { label: 'Tecnología', value: `${formatNumber(nation.technology)}/100` },
        { label: 'PIB por habitante', value: nation.population > 0 ? `${formatNumber(nation.gdp * 1000 / nation.population)} USD` : 'Sin datos' },
      ]} />;
    case 'corrupcion':
      return (
        <div className="space-y-4">
          <Metrics values={[{ label: 'Corrupción percibida', value: `${formatNumber(corruptionIndex(state.civic))}/100` }]} />
          <section className="civic-panel">
            <h3>Factores del indicador</h3>
            <ModifierRows modifiers={explainTotal(corruptionFactors(state.civic)).modifiers} />
          </section>
        </div>
      );
    case 'opinion-publica':
      return <PublicOpinion state={state} onMeet={onMeet} focusId={focusId} />;
    case 'obras-publicas':
      return infrastructureNavigation && <PublicWorksPanel state={state} navigation={infrastructureNavigation} />;
  }
}

export function ReferenceWindow({ target, focusId, state, atlas, selection, onMeet, onShowRegion, onShowCity, onOpenRegionEconomy,
  physicalNavigation, infrastructureNavigation, businessNavigation, initialRegionSection, onClose }: ReferenceWindowProps) {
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
        <div className="civic atlas-scroll min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {target.menu === 'sociedad' && target.id === 'empresas' && businessNavigation && <CompanyDirectory state={state} focusId={focusId} navigation={businessNavigation} />}
          {target.menu === 'sociedad' && target.id !== 'empresas' && <PersonalityDirectory
            state={state}
            organizationCategory={SOCIETY_SECTIONS.find(section => section.id === target.id)?.category}
            organizationId={focusId}
            onMeet={onMeet}
            onReference={businessNavigation?.reference}
            selection={selection}
          />}
          {target.menu === 'territorio' && <Territory id={target.id} state={state} atlas={atlas} focusId={focusId} onShowRegion={onShowRegion}
            onShowCity={onShowCity} physicalNavigation={physicalNavigation} infrastructureNavigation={infrastructureNavigation} businessNavigation={businessNavigation} initialRegionSection={initialRegionSection} />}
          {target.menu === 'internacional' && <International id={target.id} state={state} focusId={focusId} onMeet={onMeet} />}
          {target.menu === 'indicadores' && !['comercio','turismo','inversion'].includes(target.id)&&<IndicatorTrends key={target.id} id={target.id} state={state}/>}
          {target.menu === 'indicadores' && <Indicators id={target.id} state={state} onMeet={onMeet} focusId={focusId}
            onOpenRegionEconomy={onOpenRegionEconomy} infrastructureNavigation={infrastructureNavigation} businessNavigation={businessNavigation} />}
        </div>
      </section>
    </div>
  );
}
