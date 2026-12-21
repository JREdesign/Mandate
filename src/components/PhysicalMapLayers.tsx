import { useId, useState } from 'react';
import { Briefcase, ChevronUp, Grid2X2, House, Layers3, X, type LucideIcon } from 'lucide-react';
import { MAP_LAYER_GROUPS, type MapLayer, type MapLayers, type PhysicalCluster } from '../game/resources/mapLayers';
import type { PhysicalTarget } from '../game/resources/types';
import { CityLayerSymbol } from './CityMarkers';
import { facilityIcon, PHYSICAL_LAYER_ICONS } from './facilityIcon';
import { TransportLayerSymbol } from './TransportMapLayers';
import { formatCalendarDateShort } from '../game/calendar';
import { NO_THEME_DATA, thematicLayerGroups, type ThematicLayerId, type ThematicMapView } from '../game/thematicLayers';
import { Explain } from './Explain';
import './physicalMapLayers.css';

function PhysicalGlyph({ icon: Icon, deposit }: { icon: LucideIcon; deposit: boolean }) {
  return <>
    {deposit && <svg viewBox="0 0 26 26" className="physical-deposit-outline" aria-hidden="true">
      <path d="M1.5 4H24.5L13 24Z" />
    </svg>}
    <Icon className="physical-marker-icon" aria-hidden="true" />
  </>;
}

function MapLayerSymbol({ layer, group }: { layer: MapLayer; group: (typeof MAP_LAYER_GROUPS)[number]['id'] }) {
  switch (layer) {
    case 'borders': return <Grid2X2 size={16} className="text-mandate-light" />;
    case 'companies': return <span className="map-legend-physical business-marker"><Briefcase size={14} /></span>;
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

export function MapLayerSelector({ layers, hasPhysicalLayers, expanded, onToggle, onChange, thematic, onThematic }: {
  layers: MapLayers;
  hasPhysicalLayers: boolean;
  expanded: boolean;
  onToggle: () => void;
  onChange: (layers: MapLayers) => void;
  thematic?: ThematicLayerId;
  onThematic?: (id?: ThematicLayerId) => void;
}) {
  const menuId = useId();
  const groups = hasPhysicalLayers ? MAP_LAYER_GROUPS : MAP_LAYER_GROUPS.slice(0, 1);
  const visibleLayers = groups.flatMap(group => group.entries.map(entry => entry.id));
  const allSelected = visibleLayers.every(id => layers[id]);
  const setLayers = (ids: readonly MapLayer[], enabled: boolean) => {
    const next = { ...layers };
    for (const id of ids) next[id] = enabled;
    onChange(next);
  };
  return <>
    <button type="button" className="map-layer-trigger ministry-trigger ministry-button map-control group pointer-events-auto flex h-11 items-center gap-1.5 text-sm font-semibold"
      aria-label="Capas del mapa" aria-expanded={expanded} aria-controls={expanded ? menuId : undefined} onClick={onToggle}>
      <Layers3 className="size-4 shrink-0" aria-hidden="true" /> Capas
      <ChevronUp className="ministry-chevron size-3.5 shrink-0 transition-transform group-aria-expanded:rotate-180" aria-hidden="true" />
    </button>
    {expanded && <div id={menuId} role="group" aria-label="Capas del mapa"
      className="map-layer-options ministry-subdock atlas-scroll pointer-events-auto grid gap-2">
      {onThematic && <section className="map-layer-section" aria-labelledby={menuId + '-themes'}>
        <h2 id={menuId + '-themes'}>Mapa temático</h2>
        <label className="map-theme-option">
          <input type="radio" name={menuId + '-theme'} checked={!thematic} onChange={() => onThematic()} />
          <span>Mapa político</span>
        </label>
        {thematicLayerGroups.map(group => <fieldset key={group.id}>
          <legend>{group.title}</legend>
          {group.layers.map(layer => <label key={layer.id} className="map-theme-option">
            <input type="radio" name={menuId + '-theme'} checked={thematic === layer.id} onChange={() => onThematic(layer.id)} />
            <span>{layer.title}</span>
          </label>)}
        </fieldset>)}
      </section>}
      <section className="map-layer-section" aria-labelledby={menuId + '-features'}>
        <header className="map-layer-heading">
          <h2 id={menuId + '-features'}>Elementos del mapa</h2>
          <button type="button" className="ministry-button map-control text-xs font-medium"
            onClick={() => { setLayers(visibleLayers, !allSelected); if (allSelected) onThematic?.(); }}>
            {allSelected ? 'Deseleccionar todo' : 'Seleccionar todo'}
          </button>
        </header>
        {groups.map(group => {
          const checked = group.entries.every(entry => layers[entry.id]);
          const partial = group.entries.some(entry => layers[entry.id]) && !checked;
          return <fieldset key={group.id}>
            <legend>
              <label className="flex items-center gap-2">
                <input type="checkbox" ref={element => { if (element) element.indeterminate = partial; }} checked={checked}
                  onChange={event => setLayers(group.entries.map(entry => entry.id), event.target.checked)} />
                {group.title}
              </label>
            </legend>
            <div className="map-layer-entries ml-1 grid gap-1">
              {group.entries.map(({ id, label }) => <label key={id} className="map-layer-entry text-xs text-mandate-text">
                <input type="checkbox" checked={layers[id]} onChange={event => onChange({ ...layers, [id]: event.target.checked })} />
                <span className="map-layer-symbol" aria-hidden="true"><MapLayerSymbol layer={id} group={group.id} /></span>
                <span>{label}</span>
              </label>)}
            </div>
          </fieldset>;
        })}
      </section>
    </div>}
  </>;
}

const themeNumber = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

export function MapThemeLegend({ theme, nation }: { theme: ThematicMapView; nation: string }) {
  const { definition, date, nationalValue } = theme;
  const period = theme.opening ? 'Apertura' : date ? 'Cierre · ' + formatCalendarDateShort(date) : 'Sin cierre';
  return <aside className="map-theme-legend" aria-label="Leyenda del mapa temático" data-map-ui="true">
    <h2>{definition.title}</h2>
    <div className="map-theme-summary">
      <span>{nation} · {period}</span>
      {nationalValue !== undefined && <Explain title={'Valor nacional · ' + definition.title} content={<span className="tooltip-copy">
        {definition.explanation} Dato nacional del mismo periodo que el mapa.
      </span>}><strong className="font-mono-num">{themeNumber.format(nationalValue)}</strong></Explain>}
    </div>
    <p>{definition.unit}</p>
    <ul>
      {definition.bands.map(({ until, color }, index, bands) => {
        const from = bands[index - 1]?.until;
        const label = from === undefined ? `< ${themeNumber.format(until)}` : Number.isFinite(until)
          ? `${themeNumber.format(from)} a < ${themeNumber.format(until)}` : `≥ ${themeNumber.format(from)}`;
        return <li key={until}><i style={{ backgroundColor: color }} aria-hidden="true" />{label}</li>;
      })}
      <li><i style={{ backgroundColor: NO_THEME_DATA }} aria-hidden="true" />Sin datos</li>
    </ul>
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
