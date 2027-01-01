import { closestFraction } from '../game/transportGeography';

type Coord = [number, number];
export interface MapInfrastructureTarget { kind: 'transport' | 'project'; id: string }
export interface ProjectedRoute {
  key: string;
  target: MapInfrastructureTarget;
  name: string;
  mode: 'autovia' | 'alta-velocidad' | 'works';
  line: Coord[];
  inactive?: boolean;
}

export function routesAtPoint(routes: readonly ProjectedRoute[], point: Coord, scale: number) {
  const candidates = routes.flatMap(route => {
    let distance = 7 / scale;
    let hit = false;
    for (let i = 1; i < route.line.length; i++) {
      const a = route.line[i - 1], b = route.line[i];
      if (point[0] < Math.min(a[0], b[0]) - distance || point[0] > Math.max(a[0], b[0]) + distance
        || point[1] < Math.min(a[1], b[1]) - distance || point[1] > Math.max(a[1], b[1]) + distance) continue;
      const t = closestFraction(a, b, point);
      const offset = Math.hypot(point[0] - a[0] - (b[0] - a[0]) * t, point[1] - a[1] - (b[1] - a[1]) * t);
      if (offset > distance) continue;
      distance = offset;
      hit = true;
    }
    return hit ? [{ route, distance }] : [];
  }).sort((a, b) => a.distance - b.distance || a.route.name.localeCompare(b.route.name, 'es'));
  return candidates.filter(item => (item.distance - candidates[0].distance) * scale <= 3).map(item => item.route);
}

export interface ProjectedInfrastructureMarker {
  key: string;
  target: MapInfrastructureTarget;
  name: string;
  mode: 'aeropuerto' | 'puerto' | 'works' | 'economicSites';
  x: number;
  y: number;
  inactive?: boolean;
}
type ScreenPoint = { x: number; y: number };
const MARKER_RADIUS = 12;

export function placeInfrastructureMarkers<T extends ScreenPoint>(points: T[], occupied: (ScreenPoint & { radius: number })[],
  viewport: { w: number; h: number }, markerRadius = MARKER_RADIUS, rings = [34, 48, 62]) {
  const reserved = [...occupied];
  return points.filter(({ x, y }) => x >= 0 && y >= 0 && x <= viewport.w && y <= viewport.h).map(point => {
    const fit = (coordinate: number, extent: number) => Math.min(extent - markerRadius, Math.max(markerRadius, coordinate));
    const angles = [0, Math.PI, Math.PI / 2, -Math.PI / 2, Math.PI / 4, 3 * Math.PI / 4, -Math.PI / 4, -3 * Math.PI / 4];
    const nearby = [point, ...rings.flatMap(distance => angles.map(angle => ({
      x: point.x + distance * Math.cos(angle), y: point.y + distance * Math.sin(angle),
    })))];
    const options = nearby.map(({ x, y }) => ({ x: fit(x, viewport.w), y: fit(y, viewport.h) }));
    const display = options.find(option => reserved.every(other =>
      Math.hypot(option.x - other.x, option.y - other.y) >= other.radius + markerRadius + 3)) ?? options[0];
    reserved.push({ ...display, radius: markerRadius });
    return { ...point, display };
  });
}
