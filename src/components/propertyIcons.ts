import { CarFront, House, Plane, Sailboat, type LucideIcon } from 'lucide-react';
import type { PropertyCategory } from '../game/estate/catalog';

export const PROPERTY_ICONS: Record<PropertyCategory, LucideIcon> = {
  inmuebles: House,
  automoviles: CarFront,
  embarcaciones: Sailboat,
  aeronaves: Plane,
};
