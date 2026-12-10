import { coordinates, distanceKm, type CorridorKind, type TransportPoint } from '../game/transportInfrastructure';
import { geoInterpolate } from 'd3-geo';
import { closestFraction, linkAnchor, type RouteOptions, type TransportGeography } from '../game/transportGeography';
import type { GameState } from '../game/types';

type Coord = [number, number];
export interface RouteCursor {
  position: Coord;
  point?: TransportPoint;
  name?: string;
  error?: string;
}
export interface RouteEditor {
  kind: CorridorKind;
  onPick(cursor: RouteCursor): void;
  onHover(cursor?: RouteCursor): void;
  onCancel(): void;
  preview(cursor: RouteCursor): { from?: TransportPoint; to?: TransportPoint; next?: TransportPoint; error?: string };
}

export function snapRouteCursor(
  state: Pick<GameState, 'territorialEconomy' | 'playerNationId' | 'regionControllers' | 'nations'>,
  geography: TransportGeography, options: RouteOptions, target: Coord, raw: Coord,
  project: (coordinates: Coord) => Coord | null, scale: number,
) {
  const radius = 13 / scale;
  const rawPoint = { lon: raw[0], lat: raw[1] };
  let closest = radius;
  let snap: { name: string; point: TransportPoint } | undefined;
  for (const anchor of options.anchors) {
    const xy = project([anchor.point.lon, anchor.point.lat]);
    if (!xy) continue;
    const distance = Math.hypot(xy[0] - target[0], xy[1] - target[1]);
    if (distance < closest && distanceKm(rawPoint, anchor.point) <= 23) {
      snap = anchor;
      closest = distance;
    }
  }
  if (snap) return snap;
  for (const asset of options.corridors) {
    for (let segment = 0; segment + 1 < asset.points.length; segment++) {
      const start = asset.points[segment], end = asset.points[segment + 1];
      const interpolate = geoInterpolate(coordinates(start), coordinates(end));
      const steps = Math.ceil(distanceKm(start, end) / 12);
      let a = project(coordinates(start));
      for (let i = 0; i < steps; i++) {
        const b = project(interpolate((i + 1) / steps));
        if (a && b) {
          const local = closestFraction(a, b, target);
          const distance = Math.hypot(a[0] + (b[0] - a[0]) * local - target[0], a[1] + (b[1] - a[1]) * local - target[1]);
          if (distance < closest) {
            const anchor = linkAnchor(state, geography, asset, segment, (i + local) / steps);
            if (anchor && distanceKm(rawPoint, anchor.point) <= 23) {
              snap = anchor;
              closest = distance;
            }
          }
        }
        a = b;
      }
    }
  }
  return snap;
}
