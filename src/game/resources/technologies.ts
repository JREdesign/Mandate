import { clamp } from '../policies';
import type { Counts } from '../economy/types';
import { RESOURCES, type NaturalPotential, type ResourceId } from './catalog';
import type { Facility, ModernizationLevel, PowerSource } from './types';

interface OperatingProfile {
  modernization: 'thermal' | 'nuclear' | 'renewable' | 'extractive' | 'process';
  skills: Readonly<Counts>;
  availability: number;
  life: number;
  variableCost: number;
  water: number;
  pressure: number;
}

interface Generator extends OperatingProfile {
  name: string;
  activity: string;
  renewable: boolean;
  natural?: NaturalPotential;
  efficiency: number;
  fuel?: ResourceId;
  /** Tranche typically used before flexible plants. Fraction of maximum monthly output. */
  committed: number;
  order: number;
  jobsPerMW: number;
  biogenic?: number;
}

const renewableProfile = { modernization: 'renewable', skills: [.13, .57, .30], life: 32 } as const;
const thermalProfile = { modernization: 'thermal', skills: [.12, .55, .33], life: 40 } as const;

export const GENERATORS: Record<PowerSource, Generator> = {
  nuclear: { name: 'Nuclear', activity: 'nuclear', renewable: false, modernization: 'nuclear', skills: [.04, .40, .56],
    life: 55, availability: .90, efficiency: .34, fuel: 'uranio', committed: 1, order: 2, jobsPerMW: .43, variableCost: 17, water: 2.3, pressure: .036 },
  carbon: { ...thermalProfile, name: 'Carbón', activity: 'termica-carbon', renewable: false, availability: .83,
    efficiency: .37, fuel: 'carbon', committed: .13, order: 7, jobsPerMW: .31, variableCost: 27, water: 1.65, pressure: .80 },
  fuel: { ...thermalProfile, name: 'Fuel y diésel', activity: 'termica-petroleo', renewable: false, availability: .83,
    efficiency: .38, fuel: 'derivados', committed: .32, order: 6, jobsPerMW: .24, variableCost: 24, water: .42, pressure: .48 },
  ciclo: { ...thermalProfile, name: 'Ciclo combinado', activity: 'termica-gas', renewable: false, availability: .86,
    efficiency: .54, fuel: 'gas', committed: 0, order: 5, jobsPerMW: .10, variableCost: 10, water: .58, pressure: .12 },
  eolica: { ...renewableProfile, name: 'Eólica', activity: 'eolica', renewable: true, natural: 'eolico', availability: .23,
    efficiency: 1, committed: 1, order: 0, jobsPerMW: .15, variableCost: 13, water: .009, pressure: .018 },
  fotovoltaica: { ...renewableProfile, name: 'Solar fotovoltaica', activity: 'solar', renewable: true, natural: 'solar', availability: .172,
    efficiency: 1, committed: 1, order: 0, jobsPerMW: .075, variableCost: 9, water: .022, pressure: .015 },
  termosolar: { ...renewableProfile, name: 'Solar termoeléctrica', activity: 'solar', renewable: true, natural: 'solar', availability: .23,
    efficiency: 1, committed: 1, order: 0, jobsPerMW: .36, variableCost: 32, water: 1.65, pressure: .024 },
  hidraulica: { ...renewableProfile, name: 'Hidroeléctrica', activity: 'hidroelectrica', renewable: true, natural: 'hidraulico', availability: .24,
    efficiency: 1, committed: 1, order: 1, jobsPerMW: .14, variableCost: 14, water: .045, pressure: .032, life: 85 },
  biomasa: { ...thermalProfile, name: 'Biomasa, biogás y otras renovables', activity: 'biomasa', renewable: true, natural: 'biomasa',
    availability: .53, efficiency: .31, fuel: 'madera', committed: 1, order: 3, jobsPerMW: .9, variableCost: 29, water: 1.2, pressure: .31, biogenic: 1.3 },
  geotermica: { ...renewableProfile, name: 'Geotérmica', activity: 'geotermica', renewable: true, natural: 'geotermico',
    availability: .74, efficiency: 1, committed: 1, order: 1, jobsPerMW: .42, variableCost: 20, water: .77, pressure: .06 },
  cogeneracion: { ...thermalProfile, name: 'Cogeneración', activity: 'termica-gas', renewable: false, availability: .47,
    efficiency: .45, fuel: 'gas', committed: .89, order: 4, jobsPerMW: .22, variableCost: 17, water: .32, pressure: .14 },
  vapor: { ...thermalProfile, name: 'Vapor y gases de proceso', activity: 'termica-gas', renewable: false, availability: .55,
    efficiency: .38, fuel: 'gas', committed: .85, order: 4, jobsPerMW: .22, variableCost: 20, water: .8, pressure: .24 },
  'residuo-renovable': { ...thermalProfile, name: 'Residuos renovables', activity: 'biomasa', renewable: true, availability: .51,
    efficiency: .29, fuel: 'residuo-renovable', committed: 1, order: 3, jobsPerMW: .81, variableCost: 28, water: .8, pressure: .33, biogenic: 1 },
  'residuo-no-renovable': { ...thermalProfile, name: 'Residuos no renovables', activity: 'termica-gas', renewable: false, availability: .40,
    efficiency: .28, fuel: 'residuo-no-renovable', committed: 1, order: 3, jobsPerMW: .81, variableCost: 29, water: .8, pressure: .36 },
};

const EXTRACTIVE: Record<string, OperatingProfile> = {
  mina: { modernization: 'extractive', skills: [.31, .49, .20], availability: .94, life: 50, variableCost: 18, water: 1.4, pressure: .27 },
  cantera: { modernization: 'extractive', skills: [.51, .42, .07], availability: .94, life: 45, variableCost: 5, water: .12, pressure: .07 },
  salina: { modernization: 'extractive', skills: [.47, .44, .09], availability: .89, life: 50, variableCost: 10, water: .05, pressure: .02 },
  pozo: { modernization: 'extractive', skills: [.09, .53, .38], availability: .93, life: 32, variableCost: 4, water: .15, pressure: .058 },
};
const REFINERY: OperatingProfile = { modernization: 'process', skills: [.13, .52, .35], availability: .86, life: 55, variableCost: 24, water: .9, pressure: .27 };
const siteProfile = (site: Facility): OperatingProfile => site.kind === 'power' ? GENERATORS[site.technology]
  : site.kind === 'refinery' ? REFINERY : EXTRACTIVE[site.subtype];

export function activityForSite(site: Facility): string {
  if (site.kind === 'power') return GENERATORS[site.technology].activity;
  if (site.kind === 'refinery') return 'refino';
  if (site.resource === 'petroleo') return 'petroleo';
  if (site.resource === 'gas') return 'gas-natural';
  if (site.resource === 'carbon') return 'extraccion-carbon';
  return RESOURCES[site.resource].category === 'noMetalico' ? 'minerales-no-metalicos' : 'minerales-metalicos';
}

export const SITE_ACTIVITIES = new Set([
  ...Object.values(GENERATORS).map(source => source.activity),
  'refino', 'petroleo', 'gas-natural', 'extraccion-carbon', 'minerales-no-metalicos', 'minerales-metalicos',
]);

// Per-level sensitivities. Combustion efficiency, ore handling and wind availability are distinct.
const SENSITIVITIES = {
  thermal: { production: .047, efficiency: .071, costs: .067, reliability: .028, safety: .072, pollution: .11, jobs: .082, skills: .033 },
  nuclear: { production: .018, efficiency: .017, costs: .032, reliability: .039, safety: .041, pollution: .042, jobs: .028, skills: .028 },
  renewable: { production: .058, efficiency: .022, costs: .048, reliability: .025, safety: .062, pollution: .065, jobs: .070, skills: .047 },
  extractive: { production: .070, efficiency: .073, costs: .058, reliability: .040, safety: .098, pollution: .125, jobs: .105, skills: .044 },
  process: { production: .042, efficiency: .043, costs: .072, reliability: .028, safety: .085, pollution: .099, jobs: .088, skills: .047 },
} as const;

export function facilityParameters(site: Facility, level: ModernizationLevel) {
  const profile = siteProfile(site);
  const tuning = SENSITIVITIES[profile.modernization];
  const delta = level - 3;
  const expertise = delta * tuning.skills;
  const skills: Counts = [Math.max(.01, profile.skills[0] - expertise * .60), profile.skills[1] - expertise * .40, profile.skills[2] + expertise];
  return {
    skills, life: profile.life, productivity: 1 + delta * tuning.production,
    efficiency: 1 + delta * tuning.efficiency, reliability: 1 + delta * tuning.reliability,
    baseAvailability: profile.availability, safety: clamp(.85 + delta * tuning.safety, 0, 1),
    workforce: 1 - delta * tuning.jobs, cost: profile.variableCost * (1 - delta * tuning.costs),
    water: profile.water / (1 + delta * tuning.efficiency),
    pressure: profile.pressure * (1 - delta * tuning.pollution),
  };
}

export function technologyReadiness(technology: number, level: ModernizationLevel): number {
  return level > 3 ? clamp(1 - Math.max(0, 55 + (level - 3) * 11 - technology) * .009, .65, 1) : 1;
}
