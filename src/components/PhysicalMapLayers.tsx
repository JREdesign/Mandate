import { useEffect, useId, useMemo, useState } from 'react';
import {
  Briefcase,
  ChevronUp,
  Factory,
  Globe2,
  Grid2X2,
  Handshake,
  House,
  Landmark,
  Layers3,
  Scale,
  Search,
  Shield,
  TrendingUp,
  Truck,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  activeThematicCategory,
  areDefaultElementLayers,
  getAvailableCategories,
  getAvailableElementEntries,
  getElementGroupsForCategory,
  getThematicEntriesForCategory,
  isCategoryActive,
  normalizeLayerSearch,
  resetDefaultElementLayers,
  searchMapLayers,
  setElementLayers,
  type MapLayerTab,
} from '../game/mapLayers';
import type { MapLayer, MapLayerCategoryId, MapLayerGroupId, MapLayers, PhysicalCluster } from '../game/resources/mapLayers';
import type { PhysicalTarget } from '../game/resources/types';
import type { GameState } from '../game/types';
import { CityLayerSymbol } from './CityMarkers';
import { facilityIcon, PHYSICAL_LAYER_ICONS } from './facilityIcon';
import { TransportLayerSymbol } from './TransportMapLayers';
import { NO_THEME_DATA, thematicDefinitionById, thematicExplanation, thematicPeriodLabel, type ThematicLayerId, type ThematicMapView } from '../game/thematicLayers';
import { Explain } from './Explain';
import { useDraggableWindow } from './useDraggableWindow';
import './physicalMapLayers.css';

const CATEGORY_ICONS: Record<MapLayerCategoryId, LucideIcon> = {
  general: Globe2,
  sociedad: Users,
  economia: TrendingUp,
  exteriores: Handshake,
  interior: Shield,
  justicia: Scale,
  transporte: Truck,
  'energia-y-recursos': Factory,
  patrimonio: House,
};

function PhysicalGlyph({ icon: Icon, deposit }: { icon: LucideIcon; deposit: boolean }) {
  return <>
    {deposit && <svg viewBox="0 0 26 26" className="physical-deposit-outline" aria-hidden="true">
      <path d="M1.5 4H24.5L13 24Z" />
    </svg>}
    <Icon className="physical-marker-icon" aria-hidden="true" />
  </>;
}

function MapLayerSymbol({ layer, group }: { layer: MapLayer; group: MapLayerGroupId }) {
  switch (layer) {
    case 'borders': return <Grid2X2 size={16} className="text-mandate-light" />;
    case 'companies': return <span className="map-legend-physical business-marker"><Briefcase size={14} /></span>;
    case 'economicSites': return <span className="transport-terminal-key"><Landmark size={12} aria-hidden="true" /></span>;
    case 'properties': return <span className="map-legend-physical property-map-marker"><House size={14} /></span>;
    case 'capitals':
    case 'cities': return <CityLayerSymbol capital={layer === 'capitals'} />;
    case 'autovia':
    case 'alta-velocidad':
    case 'puerto':
    case 'aeropuerto':
    case 'works': return <TransportLayerSymbol mode={layer} />;
    default: {
      const deposit = layer === 'deposits';
      const category = deposit ? 'deposit' : group === 'energy' ? 'power' : 'industry';
      return <span className="map-legend-physical" data-marker-category={category}>
        <PhysicalGlyph icon={PHYSICAL_LAYER_ICONS[layer]} deposit={deposit} />
      </span>;
    }
  }
}

export function MapLayerSelector({ state, layers, hasPhysicalLayers, expanded, onToggle, onChange, thematic, onThematic }: {
  state: GameState;
  layers: MapLayers;
  hasPhysicalLayers: boolean;
  expanded: boolean;
  onToggle: () => void;
  onChange: (layers: MapLayers) => void;
  thematic?: ThematicLayerId;
  onThematic?: (id?: ThematicLayerId) => void;
}) {
  const menuId = useId();
  const [tab, setTab] = useState<MapLayerTab>('thematic');
  const [query, setQuery] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<Record<MapLayerTab, MapLayerCategoryId>>({
    thematic: activeThematicCategory(thematic),
    elements: 'general',
  });
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>(expanded);

  useEffect(() => {
    if (expanded) {
      setSelectedCategories(previous => ({
        ...previous,
        thematic: activeThematicCategory(thematic),
      }));
    }
  }, [expanded]);

  const context = useMemo(() => ({ state, hasPhysicalLayers }), [state, hasPhysicalLayers]);
  const categories = useMemo(() => getAvailableCategories(tab, context), [tab, context]);
  const activeCategory = categories.find(category => category.id === selectedCategories[tab]) ?? categories[0];

  const hasQuery = normalizeLayerSearch(query).length > 0;
  const thematicResults = useMemo(
    () => (hasQuery && tab === 'thematic' ? searchMapLayers('thematic', query, context) : []),
    [hasQuery, tab, query, context]
  );
  const elementResults = useMemo(
    () => (hasQuery && tab === 'elements' ? searchMapLayers('elements', query, context) : []),
    [hasQuery, tab, query, context]
  );

  const visibleElementIds = useMemo(
    () => getAvailableElementEntries(context).map(entry => entry.id),
    [context]
  );
  const activeElementCount = visibleElementIds.filter(id => layers[id]).length;
  const isDefaultElements = areDefaultElementLayers(layers, visibleElementIds);
  const activeThematicDefinition = thematicDefinitionById(thematic);

  const thematicEntries = useMemo(
    () => (tab === 'thematic' && activeCategory ? getThematicEntriesForCategory(activeCategory.id, context) : []),
    [tab, activeCategory, context]
  );
  const elementGroups = useMemo(
    () => (tab === 'elements' && activeCategory ? getElementGroupsForCategory(activeCategory.id, context) : []),
    [tab, activeCategory, context]
  );
  const categoryElementIds = elementGroups.flatMap(group => group.entries.map(entry => entry.id));
  const allInCategory = categoryElementIds.length > 0 && categoryElementIds.every(id => layers[id]);

  const selectCategory = (targetTab: MapLayerTab, categoryId: MapLayerCategoryId) => {
    setSelectedCategories(previous => ({ ...previous, [targetTab]: categoryId }));
  };

  return <>
    <button type="button" className="map-layer-trigger ministry-trigger ministry-button map-control group pointer-events-auto flex h-11 items-center gap-1.5 text-sm font-semibold"
      aria-label="Capas del mapa" aria-expanded={expanded} aria-controls={expanded ? menuId : undefined} onClick={onToggle}>
      <Layers3 className="size-4 shrink-0" aria-hidden="true" /> Capas
      <ChevronUp className="ministry-chevron size-3.5 shrink-0 transition-transform group-aria-expanded:rotate-180" aria-hidden="true" />
    </button>
    {expanded && <section
      ref={windowRef}
      id={menuId}
      data-map-ui="true"
      data-testid="map-layers-window"
      aria-label="Capas del mapa"
      className="layers-window pointer-events-auto"
      onPointerDown={event => event.stopPropagation()}
      onWheel={event => event.stopPropagation()}
    >
      <header className="layers-header" {...dragHandle}>
        <span className="layers-title">
          <Layers3 className="size-4 shrink-0 text-mandate-accent" aria-hidden="true" />
          <span>Capas del mapa</span>
        </span>
        <button type="button" className="layers-close" aria-label="Cerrar capas del mapa" onClick={onToggle}>
          <X className="size-4" aria-hidden="true" />
        </button>
      </header>

      <div className="layers-content">
        <div className="layers-tabs" role="tablist" aria-label="Tipo de capas">
          <button
            type="button"
            role="tab"
            id={menuId + '-tab-thematic'}
            aria-selected={tab === 'thematic'}
            aria-controls={menuId + '-panel'}
            className={`layers-tab${tab === 'thematic' ? ' selected' : ''}`}
            onClick={() => setTab('thematic')}
          >
            Mapas temáticos
          </button>
          <button
            type="button"
            role="tab"
            id={menuId + '-tab-elements'}
            aria-selected={tab === 'elements'}
            aria-controls={menuId + '-panel'}
            className={`layers-tab${tab === 'elements' ? ' selected' : ''}`}
            onClick={() => setTab('elements')}
          >
            Elementos
          </button>
        </div>

        <div className="layers-search-wrap">
          <Search className="layers-search-icon size-3.5" aria-hidden="true" />
          <input
            type="search"
            className="layers-search"
            placeholder="Buscar capas o categorías..."
            aria-label="Buscar capas"
            value={query}
            onChange={event => setQuery(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Escape') {
                event.stopPropagation();
                if (query) setQuery('');
                else onToggle();
              }
            }}
          />
          {query && <button type="button" className="layers-search-clear" aria-label="Limpiar búsqueda" onClick={() => setQuery('')}>
            <X className="size-3.5" aria-hidden="true" />
          </button>}
        </div>

        {hasQuery ? (
          <div id={menuId + '-panel'} role="tabpanel"
            aria-labelledby={tab === 'thematic' ? menuId + '-tab-thematic' : menuId + '-tab-elements'}
            className="layers-body layers-body-search">
            <section className="layers-options layers-search-results atlas-scroll" aria-label="Resultados de búsqueda">
              <div className="layers-options-header">
                <h3>Resultados ({tab === 'thematic' ? thematicResults.length : elementResults.length})</h3>
              </div>
              {tab === 'thematic' ? (
                thematicResults.length > 0 ? (
                  <div className="layers-list">
                    {thematicResults.map(({ entry, category }) => (
                      <label key={entry.id} className="layer-option layer-result-option">
                        <input
                          type="radio"
                          name={menuId + '-thematic-search'}
                          checked={entry.thematicId ? thematic === entry.thematicId : !thematic}
                          onChange={() => onThematic?.(entry.thematicId)}
                        />
                        <span className="layer-option-label">{entry.label}</span>
                        <span className="layer-result-category">{category.title}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="layers-empty">Sin capas coincidentes en Mapas temáticos.</p>
                )
              ) : (
                elementResults.length > 0 ? (
                  <div className="layers-list">
                    {elementResults.map(({ entry, category }) => (
                      <label key={entry.id} className="layer-option layer-option-element layer-result-option">
                        <input
                          type="checkbox"
                          checked={layers[entry.id]}
                          onChange={event => onChange({ ...layers, [entry.id]: event.target.checked })}
                        />
                        <span className="map-layer-symbol" aria-hidden="true">
                          <MapLayerSymbol layer={entry.id} group={entry.groupId} />
                        </span>
                        <span className="layer-option-label">{entry.label}</span>
                        <span className="layer-result-category">{category.title}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="layers-empty">Sin capas coincidentes en Elementos.</p>
                )
              )}
            </section>
          </div>
        ) : (
          <div className="layers-body">
            <nav className="layers-categories atlas-scroll" aria-label="Categorías de capas">
              {categories.map(category => {
                const Icon = CATEGORY_ICONS[category.id];
                const selected = activeCategory?.id === category.id;
                const active = isCategoryActive(tab, category.id, { thematic, layers, context });
                return (
                  <button
                    key={category.id}
                    type="button"
                    className={`layers-category${selected ? ' selected' : ''}`}
                    aria-current={selected ? 'true' : undefined}
                    onClick={() => selectCategory(tab, category.id)}
                  >
                    <Icon className="category-icon size-4 shrink-0" aria-hidden="true" />
                    <span className="layers-category-label">{category.title}</span>
                    {active && <span className="category-active" aria-hidden="true" />}
                  </button>
                );
              })}
            </nav>

            <section
              id={menuId + '-panel'}
              role="tabpanel"
              aria-labelledby={tab === 'thematic' ? menuId + '-tab-thematic' : menuId + '-tab-elements'}
              className="layers-options atlas-scroll"
            >
              {activeCategory && tab === 'thematic' && <>
                <div className="layers-options-header">
                  <h3>{activeCategory.title}</h3>
                </div>
                <div className="layers-list">
                  {thematicEntries.map(entry => (
                    <label key={entry.id} className="layer-option">
                      <input
                        type="radio"
                        name={menuId + '-thematic'}
                        checked={entry.thematicId ? thematic === entry.thematicId : !thematic}
                        onChange={() => onThematic?.(entry.thematicId)}
                      />
                      <span className="layer-option-label">{entry.label}</span>
                    </label>
                  ))}
                </div>
              </>}

              {activeCategory && tab === 'elements' && <>
                <div className="layers-options-header">
                  <h3>{activeCategory.title}</h3>
                  {categoryElementIds.length > 1 && (
                    <button
                      type="button"
                      className="layers-group-toggle"
                      onClick={() => onChange(setElementLayers(layers, categoryElementIds, !allInCategory))}
                    >
                      {allInCategory ? 'Desactivar grupo' : 'Activar grupo'}
                    </button>
                  )}
                </div>

                {elementGroups.length === 1 ? (
                  <div className="layers-list">
                    {elementGroups[0].entries.map(entry => (
                      <label key={entry.id} className="layer-option layer-option-element">
                        <input
                          type="checkbox"
                          checked={layers[entry.id]}
                          onChange={event => onChange({ ...layers, [entry.id]: event.target.checked })}
                        />
                        <span className="map-layer-symbol" aria-hidden="true">
                          <MapLayerSymbol layer={entry.id} group={entry.groupId} />
                        </span>
                        <span className="layer-option-label">{entry.label}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="layers-subgroups">
                    {elementGroups.map(group => {
                      const ids = group.entries.map(entry => entry.id);
                      const checked = ids.every(id => layers[id]);
                      const partial = ids.some(id => layers[id]) && !checked;
                      return (
                        <fieldset key={group.groupId} className="layers-subgroup">
                          <legend>
                            <label className="layers-subgroup-toggle">
                              <input
                                type="checkbox"
                                ref={element => { if (element) element.indeterminate = partial; }}
                                checked={checked}
                                onChange={event => onChange(setElementLayers(layers, ids, event.target.checked))}
                              />
                              <span>{group.title}</span>
                            </label>
                          </legend>
                          <div className="layers-list">
                            {group.entries.map(entry => (
                              <label key={entry.id} className="layer-option layer-option-element">
                                <input
                                  type="checkbox"
                                  checked={layers[entry.id]}
                                  onChange={event => onChange({ ...layers, [entry.id]: event.target.checked })}
                                />
                                <span className="map-layer-symbol" aria-hidden="true">
                                  <MapLayerSymbol layer={entry.id} group={entry.groupId} />
                                </span>
                                <span className="layer-option-label">{entry.label}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                      );
                    })}
                  </div>
                )}
              </>}
            </section>
          </div>
        )}

        <footer className="layers-footer">
          {tab === 'thematic' ? <>
            <span className="layers-footer-status">
              {activeThematicDefinition ? `Activo: ${activeThematicDefinition.title}` : 'Selección exclusiva'}
            </span>
            <button
              type="button"
              className="layers-action"
              disabled={!thematic}
              onClick={() => onThematic?.(undefined)}
            >
              Volver al político
            </button>
          </> : <>
            <span className="layers-footer-status">
              {activeElementCount} de {visibleElementIds.length} activos
            </span>
            <div className="layers-footer-actions">
              <button
                type="button"
                className="layers-action"
                onClick={() => onChange(setElementLayers(layers, visibleElementIds, activeElementCount === 0))}
              >
                {activeElementCount > 0 ? 'Ocultar todo' : 'Mostrar todo'}
              </button>
              <button
                type="button"
                className="layers-action"
                disabled={isDefaultElements}
                onClick={() => onChange(resetDefaultElementLayers())}
              >
                Restablecer
              </button>
            </div>
          </>}
        </footer>
      </div>
    </section>}
  </>;
}

const themeNumber = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

export function MapThemeLegend({ theme, nation }: { theme: ThematicMapView; nation: string }) {
  const { definition, nationalValue } = theme;
  const period = thematicPeriodLabel(theme);
  return <aside className="map-theme-legend" aria-label="Leyenda del mapa temático" data-map-ui="true">
    <h2>{definition.title}</h2>
    <div className="map-theme-summary">
      <span>{nation} · {period}</span>
      {nationalValue !== undefined && <Explain title={'Valor nacional · ' + definition.title} content={<span className="tooltip-copy">
        {thematicExplanation(theme)} La cifra de la leyenda corresponde al conjunto del país.
      </span>}><strong className="font-mono-num">{themeNumber.format(nationalValue)}</strong></Explain>}
    </div>
    <p>{definition.unit}</p>
    <ul>
      {definition.bands.map(({ until, color, legend }, index, bands) => {
        const from = bands[index - 1]?.until;
        const label = from === undefined ? `Menos de ${themeNumber.format(until)}` : Number.isFinite(until)
          ? `${themeNumber.format(from)} a menos de ${themeNumber.format(until)}` : `${themeNumber.format(from)} o más`;
        return <li key={until}><i style={{ backgroundColor: color }} aria-hidden="true" />{legend ?? label}</li>;
      })}
      {definition.specialBands?.map(band => <li key={band.label}><i style={{ backgroundColor: band.color }} aria-hidden="true" />{band.label}</li>)}
      <li><i style={{ backgroundColor: NO_THEME_DATA }} aria-hidden="true" />Sin datos</li>
    </ul>
    {definition.scope === 'regional' && <p>La escala se aplica a las regiones que controla por completo el país. El resto conserva los colores políticos.</p>}
  </aside>;
}

export function PhysicalMapMarkers({ clusters, selected, viewport, onSelect }: {
  clusters: PhysicalCluster[]; selected?: PhysicalTarget; viewport: { w: number; h: number }; onSelect: (target: PhysicalTarget) => void;
}) {
  const [opened, setOpened] = useState<string>();
  const cluster = clusters.find(item => item.id === opened && item.points.length > 1);
  return <div className="physical-map-markers" aria-label="Instalaciones y yacimientos del mapa">
    {clusters.map(group => {
      const { points } = group;
      const item = points[0];
      const Icon = item.facility ? facilityIcon(item.facility) : PHYSICAL_LAYER_ICONS.deposits;
      const name = points.length > 1 ? `${points.length} instalaciones o yacimientos` : item.name;
      const active = points.some(point => selected && (
        (point.target.id === selected.id && point.target.kind === selected.kind) ||
        (selected.kind === 'deposit' && point.facility?.kind === 'extraction' && point.facility.depositId === selected.id)
      ));
      const category = points.length > 1 ? 'cluster' : !item.facility ? 'deposit' : item.facility.kind === 'power' ? 'power' : 'industry';
      return <button type="button" className="physical-map-marker" data-map-ui="true" data-testid="physical-marker"
        data-layer={points.length > 1 ? 'cluster' : item.layer} data-marker-category={category} key={group.id} title={name} aria-label={name}
        aria-expanded={points.length > 1 ? opened === group.id : undefined} aria-current={active ? 'true' : undefined}
        style={{ left: group.x, top: group.y }}
        onPointerDown={event => event.stopPropagation()} onClick={event => {
          event.stopPropagation();
          if (points.length > 1) setOpened(opened === group.id ? undefined : group.id);
          else { setOpened(undefined); onSelect(item.target); }
        }}>
        {points.length > 1 ? points.length : <PhysicalGlyph icon={Icon} deposit={category === 'deposit'} />}
      </button>;
    })}
    {cluster && <div className="physical-marker-popover atlas-scroll" data-map-ui="true"
      style={{ left: Math.max(8, Math.min(viewport.w - 249, cluster.x + 14)), top: Math.max(55, Math.min(viewport.h - 235, cluster.y + 13)) }}
      onPointerDown={event => event.stopPropagation()}>
      <div className="mb-1 flex items-center justify-between gap-1 text-xs text-mandate-light">
        <strong>Instalaciones y yacimientos</strong>
        <button type="button" className="map-control p-1" aria-label="Cerrar agrupación" onClick={() => setOpened(undefined)}><X className="size-3" /></button>
      </div>
      {cluster.points.map(point => <button key={point.target.kind + point.target.id} type="button" className="civic-link block py-1 text-left"
        onClick={() => { setOpened(undefined); onSelect(point.target); }}>{point.name}</button>)}
    </div>}
  </div>;
}

export function CompanyMapMarkers({ points, onSelect }: {
  points: { id: string; name: string; locality: string; x: number; y: number }[];
  onSelect: (id: string) => void;
}) {
  return <div className="company-map-markers" aria-label="Sedes de empresas destacadas en el mapa">
    {points.map(point => <button key={point.id} type="button" className="physical-map-marker business-marker" data-map-ui="true" data-testid="company-marker"
      aria-label={point.name + ' · sede en ' + point.locality} title={point.name + ' · ' + point.locality}
      style={{ left: point.x, top: point.y }} onPointerDown={event => event.stopPropagation()}
      onClick={event => { event.stopPropagation(); onSelect(point.id); }}>
      <Briefcase size={14} aria-hidden="true" />
    </button>)}
  </div>;
}
