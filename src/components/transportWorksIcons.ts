import { Anchor, Bike, Building2, Cable, Factory, Flame, Landmark, LockKeyhole, Plane, PlugZap, Radio, Route, TrainFront, TramFront, type LucideIcon } from 'lucide-react';
import type { InteriorInventoryId } from '../game/interior/profile';
import type { JusticeFacilityId } from '../game/justice/profile';
import type { TransportInventoryId } from '../game/transport/catalog';
import type { TransportKind } from '../game/transportInfrastructure';

export const ordinaryIcons: Record<TransportInventoryId, LucideIcon> = {
  'red-secundaria': Route, 'tren-convencional': TrainFront, metro: TrainFront, tranvia: TramFront,
  'carril-bici': Bike, 'terminal-logistica': Factory, recarga: PlugZap,
};

export const strategicIcons: Record<TransportKind, LucideIcon> = {
  autovia: Route, 'alta-velocidad': TrainFront, aeropuerto: Plane, puerto: Anchor, 'puerto-petrolero': Cable,
};
export const interiorWorkIcons: Record<InteriorInventoryId, LucideIcon> = { comisarias: Building2, parques: Flame, centrales: Radio };
export const justiceWorkIcons: Record<JusticeFacilityId, LucideIcon> = { juzgados: Landmark, prisiones: LockKeyhole };
