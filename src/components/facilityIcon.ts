import { Atom, Droplets, Factory, Flame, Gem, Pickaxe, Sun, Trees, Waves, Wind } from 'lucide-react';
import type { Facility } from '../game/resources/types';

export const PHYSICAL_LAYER_ICONS = {
  nuclear: Atom, thermal: Flame, wind: Wind, solar: Sun, hydro: Waves, otherPower: Trees,
  mines: Pickaxe, refineries: Factory, quarries: Pickaxe, wells: Flame, deposits: Gem,
} as const;

export function facilityIcon(site: Facility) {
  const glyphs = PHYSICAL_LAYER_ICONS;
  if (site.kind === 'extraction') return site.subtype === 'pozo' ? glyphs.wells : glyphs.mines;
  if (site.kind === 'refinery') return glyphs.refineries;
  switch (site.technology) {
    case 'nuclear': return glyphs.nuclear;
    case 'eolica': return glyphs.wind;
    case 'fotovoltaica':
    case 'termosolar': return glyphs.solar;
    case 'hidraulica': return glyphs.hydro;
    case 'biomasa': return glyphs.otherPower;
    case 'geotermica': return Droplets;
    default: return glyphs.thermal;
  }
}
