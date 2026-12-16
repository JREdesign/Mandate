import { Anchor, Bike, Cable, Factory, Plane, PlugZap, Route, TrainFront, TramFront, type LucideIcon } from 'lucide-react';
import type { TransportInventoryId } from '../game/transport/catalog';
import type { TransportKind } from '../game/transportInfrastructure';

export const ordinaryIcons: Record<TransportInventoryId, LucideIcon> = {
  'red-secundaria': Route, 'tren-convencional': TrainFront, metro: TrainFront, tranvia: TramFront,
  'carril-bici': Bike, 'terminal-logistica': Factory, recarga: PlugZap,
};

export const strategicIcons: Record<TransportKind, LucideIcon> = {
  autovia: Route, 'alta-velocidad': TrainFront, aeropuerto: Plane, puerto: Anchor, 'puerto-petrolero': Cable,
};
