import { Atom, Building2, CarFront, Cpu, Factory, Fish, Hammer, Plane, Sprout, Wheat, Zap } from 'lucide-react';
import type { ActivityDefinition } from '../game/economy/activities';

const sectorIcons = { agricultura: Wheat, industria: Factory, tecnologia: Cpu, servicios: Building2, energia: Zap, construccion: Hammer };
const specialtyIcons = {
  motor: CarFront, mar: Fish, olivar: Sprout, aeronaves: Plane, aeroespacial: Plane, nuclear: Atom,
};

export function ActivityIcon({ definition, size = 23 }: { definition: ActivityDefinition; size?: number }) {
  const Icon = specialtyIcons[definition.specialty as keyof typeof specialtyIcons] ?? sectorIcons[definition.sector];
  return <Icon size={size} aria-hidden="true" />;
}
