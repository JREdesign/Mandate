import { Anchor, HardHat, Landmark, Plane, Route, TrainFront, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { TRANSPORT_CATALOG } from '../game/transportInfrastructure';
import type { MapInfrastructureTarget, ProjectedRoute } from './transportMapGeometry';
import type { placeInfrastructureMarkers, ProjectedInfrastructureMarker } from './transportMapGeometry';

export const TRANSPORT_ICONS = { autovia: Route, 'alta-velocidad': TrainFront, aeropuerto: Plane, puerto: Anchor } as const;
const modeName = (mode: ProjectedRoute['mode']) => mode === 'works' ? 'Obra pública' : TRANSPORT_CATALOG[mode].name;

function RouteSymbol({ points, mode }: { points: string; mode: ProjectedRoute['mode'] }) {
  const stroke = (color: string, width: number, dash?: string, cap: 'round' | 'butt' = 'round') =>
    <polyline points={points} fill="none" stroke={color} strokeWidth={width} strokeDasharray={dash}
      strokeLinecap={cap} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
  if (mode === 'works') return <>{stroke('#2a2221', 4.6, '7 5')}{stroke('#ffda93', 2.4, '7 5')}</>;
  if (mode === 'autovia') return <>
    {stroke('#251e23', 8.5)}
    {stroke('#e7b580', 6.5)}
    {stroke('#614539', 4)}
    {stroke('#ffe2b6', .8, '3 5', 'butt')}
  </>;
  return <>
    {stroke('#132c40', 5.6)}
    {stroke('#b5e3fc', 7.4, '1.3 5.6', 'butt')}
    {stroke('#a5d6ef', 3.8)}
    {stroke('#18364e', 1.65)}
  </>;
}

export function TransportLayerSymbol({ mode }: { mode: ProjectedRoute['mode'] | 'aeropuerto' | 'puerto' }) {
  if (mode === 'aeropuerto' || mode === 'puerto') {
    const Icon = TRANSPORT_ICONS[mode];
    return <span aria-hidden="true" className="transport-terminal-key"><Icon size={11} /></span>;
  }
  return <svg aria-hidden="true" width="23" height="13" viewBox="0 0 23 13">
    <RouteSymbol points="2,6.5 21,6.5" mode={mode} />
  </svg>;
}

export function TransportRoutes({ routes, selected, placing, onSelect }: {
  routes: readonly ProjectedRoute[];
  selected?: MapInfrastructureTarget;
  placing: boolean;
  onSelect: (target: MapInfrastructureTarget) => void;
}) {
  return <g aria-label="Corredores y obras del mapa">
    {routes.map(({ key, target, name, mode, line, inactive }) => {
      const active = selected?.id === target.id && selected.kind === target.kind;
      const points = line.map(point => point.join(',')).join(' ');
      return <g key={key} className="transport-corridor" data-route-mode={mode}
        tabIndex={placing ? undefined : 0} role="button" aria-label={modeName(mode) + ' · ' + name} aria-pressed={active}
        onKeyDown={event => {
          if (placing || (event.key !== 'Enter' && event.key !== ' ')) return;
          event.preventDefault();
          event.stopPropagation();
          onSelect(target);
        }}>
        <polyline className="transport-route-focus" points={points} fill="none" stroke="#fff1d2" strokeWidth={12}
          strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <g opacity={inactive ? .55 : 1}><RouteSymbol mode={mode} points={points} /></g>
      </g>;
    })}
  </g>;
}

export function TransportMarkers({ markers, selected, onSelect }: {
  markers: ReturnType<typeof placeInfrastructureMarkers<ProjectedInfrastructureMarker>>;
  selected?: MapInfrastructureTarget;
  onSelect: (target: MapInfrastructureTarget) => void;
}) {
  return <div className="transport-map-markers" aria-label="Terminales y obras puntuales">
    <svg aria-hidden="true" className="absolute inset-0 h-full w-full">
      {markers.filter(({ x, y, display }) => Math.hypot(x - display.x, y - display.y) > 3).map(({ key, x, y, display }) =>
        <line key={key} x1={x} y1={y} x2={display.x} y2={display.y} stroke="#b1cce0" strokeWidth="1" strokeOpacity=".7" />)}
    </svg>
    {markers.map(({ key, target, mode, name, inactive, display }) => {
      const Icon = mode === 'works' ? HardHat : mode === 'economicSites' ? Landmark : TRANSPORT_ICONS[mode];
      const label = mode === 'economicSites' ? name : (mode === 'works' ? 'Obra pública' : TRANSPORT_CATALOG[mode].name) + ' · ' + name;
      return <button key={key} type="button" data-map-ui="true" className="transport-terminal-marker" data-transport-marker={mode}
        data-inactive={inactive || undefined} aria-label={label} title={label}
        aria-pressed={selected?.kind === target.kind && selected.id === target.id} style={{ left: display.x, top: display.y }}
        onClick={() => onSelect(target)}>
        <Icon size={14} aria-hidden="true" />
      </button>;
    })}
  </div>;
}

export function TransportRouteChoices({ routes, x, y, viewport, onSelect, onClose }: {
  routes: readonly ProjectedRoute[];
  x: number;
  y: number;
  viewport: { w: number; h: number };
  onSelect: (target: MapInfrastructureTarget) => void;
  onClose: () => void;
}) {
  const firstOption = useRef<HTMLButtonElement>(null);
  useEffect(() => firstOption.current?.focus({ preventScroll: true }), []);
  return <section data-map-ui="true" aria-label="Vías en este punto"
    className="atlas-scroll physical-marker-popover transport-route-choices"
    onKeyDown={event => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }}
    style={{ left: Math.max(8, Math.min(viewport.w - 249, x + 12)), top: Math.max(55, Math.min(viewport.h - 220, y + 12)) }}>
    <div className="flex items-center justify-between gap-2 text-xs">
      <strong>Vías en este punto</strong>
      <button type="button" className="map-control p-1" aria-label="Cerrar selección de vías" onClick={onClose}><X size={14} /></button>
    </div>
    <ul className="divide-y divide-mandate-border/60">
      {routes.map((route, index) => <li key={route.key}><button ref={index === 0 ? firstOption : undefined}
        className="flex w-full items-center gap-2 py-2 text-left text-xs hover:text-mandate-accent"
        type="button" onClick={() => onSelect(route.target)}>
        <span className="shrink-0"><TransportLayerSymbol mode={route.mode} /></span>
        <span><strong className="block font-medium">{route.name}</strong><span className="text-mandate-muted">{modeName(route.mode)}</span></span>
      </button></li>)}
    </ul>
  </section>;
}
