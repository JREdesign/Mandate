import { Building, Building2, House, X } from 'lucide-react';
import type { MapCity, MapRegionMeta, Nation } from '../game/types';
import { useDraggableWindow } from './useDraggableWindow';
import './cityMarkers.css';

const CITY_MARKER = {
  grande: { Icon: Building2, diameter: 38, iconSize: 24 },
  mediana: { Icon: Building, diameter: 32, iconSize: 19 },
  pequeña: { Icon: House, diameter: 27, iconSize: 16 },
};
const CAPITAL_MARKER = { Icon: Building2, diameter: 24, iconSize: 17 };

export function CityLayerSymbol({ capital }: { capital: boolean }) {
  const { Icon } = capital ? CAPITAL_MARKER : CITY_MARKER.mediana;
  return <Icon size={16} strokeWidth={1.75} className="city-layer-symbol" aria-hidden="true" />;
}

function getMarker(city: MapCity) {
  return city.size ? CITY_MARKER[city.size] : city.capitalOfNationId ? CAPITAL_MARKER : CITY_MARKER.mediana;
}

export interface CityPoint {
  city: MapCity;
  x: number;
  y: number;
}

interface CityMarker extends CityPoint {
  diameter: number;
  count: number;
}

export function placeCityMarkers(points: CityPoint[], viewport: { w: number; h: number }, selectedCityId: string | null): CityMarker[] {
  const visible = points.filter(({ x, y }) => x >= 0 && x <= viewport.w && y >= 0 && y <= viewport.h);
  visible.sort((a, b) => Number(b.city.id === selectedCityId) - Number(a.city.id === selectedCityId) ||
    Number(!!b.city.capitalOfNationId) - Number(!!a.city.capitalOfNationId));
  const markers: CityMarker[] = [];
  for (const point of visible) {
    const { diameter } = getMarker(point.city);
    const nearby = markers.find(marker => {
      const gap = (marker.diameter + diameter) / 2 + 5;
      return Math.hypot(marker.x - point.x, marker.y - point.y) < gap;
    });
    if (nearby) {
      nearby.count++;
    } else {
      markers.push({ ...point, diameter, count: 1 });
    }
  }
  return markers;
}

interface CityMarkerProps {
  markers: CityMarker[];
  regionsById: Record<string, MapRegionMeta>;
  nations: Record<string, Nation>;
  viewport: { w: number; h: number };
  selectedCityId: string | null;
  onSelect: (city: MapCity | null) => void;
  onExpand: (city: MapCity) => void;
}

export function CityMarkers({ markers, regionsById, nations, viewport, selectedCityId, onSelect, onExpand }: CityMarkerProps) {
  const selected = markers.find(marker => marker.city.id === selectedCityId);
  const region = selected ? regionsById[selected.city.regionId] : undefined;
  const province = selected?.city.provinceId ? regionsById[selected.city.provinceId] : undefined;
  const country = region ? nations[region.nationId] : undefined;
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>(!!selected && !!region);
  const panelWidth = Math.min(256, viewport.w - 24);
  const above = selected && selected.y > viewport.h - 122;

  return (
    <div role="group" aria-label="Ciudades del mapa" data-map-ui="true"
      className="pointer-events-none absolute inset-0 z-10"
      onPointerDown={event => event.stopPropagation()}
      onDoubleClick={event => event.stopPropagation()}
    >
      {markers.map(({ city, x, y, diameter, count }) => {
        const isSelected = city.id === selectedCityId;
        const cluster = count > 1 && !isSelected;
        const label = cluster ? `Acercar a ${count} ciudades cerca de ${city.name}`
          : `Seleccionar ${city.capitalOfNationId ? 'capital' : 'ciudad'}: ${city.name}`;
        const { Icon, iconSize } = getMarker(city);
        return (
          <button key={city.id} type="button"
            aria-label={label}
            aria-pressed={cluster ? undefined : isSelected}
            data-city-capital={city.capitalOfNationId || undefined}
            data-city-size={city.size}
            className="city-marker pointer-events-auto absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center"
            style={{ left: x, top: y, width: diameter, height: diameter }}
            onClick={() => {
              if (cluster) {
                onExpand(city);
              } else {
                onSelect(isSelected ? null : city);
              }
            }}
          >
            <Icon size={iconSize} strokeWidth={1.75} aria-hidden="true" className="city-marker-icon" />
            {cluster && <span aria-hidden="true" className="city-marker-count font-mono-num">
              {count}
            </span>}
            {!isSelected && <span aria-hidden="true" className="city-marker-label" data-above={y > viewport.h - 84}>
              {cluster ? `Acercar a ${count} ciudades` : city.name}
            </span>}
          </button>
        );
      })}

      {selected && region && (
        <section
          ref={windowRef}
          role="dialog"
          aria-labelledby="selected-map-city"
          className={`pointer-events-auto absolute z-10 border-t border-mandate-accent/75 bg-mandate-canvas/96 px-3 py-2.5 text-mandate-text shadow-lg ${above ? '-translate-y-full' : ''}`}
          style={{
            width: panelWidth,
            left: Math.max(12, Math.min(viewport.w - panelWidth - 12, selected.x - panelWidth / 2)),
            top: selected.y + (above ? -26 : 26),
          }}
          onWheel={event => event.stopPropagation()}
        >
          <header className="flex items-start justify-between gap-2" {...dragHandle}>
            <h2 id="selected-map-city" className="text-sm font-semibold">{selected.city.name}</h2>
            <button type="button" aria-label="Cerrar ficha de ciudad" onClick={() => onSelect(null)}
              className="grid h-6 w-6 shrink-0 place-items-center rounded text-mandate-muted hover:bg-mandate-hover hover:text-mandate-text">
              <X size={15} />
            </button>
          </header>
          <p className="text-xs text-mandate-muted">
            {selected.city.capitalOfNationId ? 'Capital del país'
              : selected.city.provincialCapital && province ? `Capital provincial · ${province.name}`
                : region.name === selected.city.name ? 'Ciudad autónoma' : region.name}
            {country && ` · ${country.name}`}
          </p>
          {selected.city.referencePopulation !== undefined && <p className="text-xs text-mandate-muted">
            {selected.city.referencePopulation.toLocaleString('es-ES')} habitantes · Referencia de 2025
          </p>}
        </section>
      )}
    </div>
  );
}
