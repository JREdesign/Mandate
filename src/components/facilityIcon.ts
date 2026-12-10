import { Atom, Droplets, Factory, Flame, Pickaxe, Sun, Trees, Waves, Wind } from 'lucide-react';
import type { Facility } from '../game/resources/types';

export function facilityIcon(site: Facility) {
  if (site.kind === 'extraction') return site.subtype === 'pozo' ? Flame : Pickaxe;
  if (site.kind === 'refinery') return Factory;
  switch (site.technology) {
    case 'nuclear': return Atom;
    case 'eolica': return Wind;
    case 'fotovoltaica':
    case 'termosolar': return Sun;
    case 'hidraulica': return Waves;
    case 'biomasa': return Trees;
    case 'geotermica': return Droplets;
    default: return Flame;
  }
}
