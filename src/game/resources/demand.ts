import { ACTIVITY_BY_ID } from '../economy/activities';
import { populationSize } from '../economy/demography';
import { unconstrainedValueAdded } from '../economy/production';
import type { EconomicSector, RegionEconomy } from '../economy/types';
import { RESOURCES, type ResourceId } from './catalog';
import { SITE_ACTIVITIES } from './technologies';
import type { EnergyUse, Environment } from './types';

type Requirements = Partial<Record<ResourceId, number>>;
export interface Demand {
  regionId: string;
  projectId?: string;
  activity?: string;
  sector: keyof Environment['bySector'];
  use: EnergyUse;
  electricity: number;
  inputs: Requirements;
}

// Annual physical input per billion USD of real value added. These are scenario coefficients.
const ELECTRICITY: Record<EconomicSector, number> = {
  agricultura: 155_000, industria: 515_000, tecnologia: 138_000, servicios: 53_000, energia: 92_000, construccion: 45_000,
};
const ELECTRICITY_BY_ACTIVITY: Record<string, number> = {
  siderurgia: 1_420_000, 'metales-no-ferrosos': 960_000, quimica: 900_000, cemento: 780_000, vidrio: 750_000,
  ceramica: 615_000, ia: 900_000, software: 205_000, semiconductores: 650_000, 'transporte-ferroviario': 455_000,
  'administracion-publica': 70_000, 'servicios-educativos': 70_000, 'servicios-sanitarios': 90_000,
};
const INPUTS: Record<EconomicSector, Requirements> = {
  agricultura: { derivados: 78_000, gas: 24_000, agua: 140_000_000 },
  industria: { gas: 410_000, derivados: 44_000, agua: 4_500_000 },
  tecnologia: { gas: 33_000, derivados: 8_000, agua: 340_000 },
  servicios: { gas: 23_000, derivados: 10_000, agua: 820_000 },
  energia: { gas: 6_000, derivados: 3_000 },
  construccion: { aridos: 1_030_000, derivados: 39_000, gas: 11_000 },
};
const INPUTS_BY_ACTIVITY: Record<string, Requirements> = {
  siderurgia: { hierro: 710_000, carbon: 360_000, niquel: 1_800, manganeso: 13_000, grafito: 3_200 },
  'metales-no-ferrosos': { bauxita: 270_000, cobre: 75_000, zinc: 28_000 },
  electronica: { cobre: 8_500, estano: 640, oro: .7, plata: 12, 'tierras-raras': 220 },
  'equipos-telecom': { cobre: 12_000, oro: .5, estano: 460 },
  semiconductores: { cobre: 3_400, oro: .7, estano: 220 },
  electrodomesticos: { cobre: 9_000, plata: 3, 'tierras-raras': 320 },
  automocion: { zinc: 4_200, platino: .09 },
  baterias: { litio: 7_000, niquel: 9_000, grafito: 15_000, cobalto: 950, plomo: 8_000 },
  'aeronaves-avanzadas': { cobalto: 130, niquel: 590 },
  'robotica-automatizacion': { 'tierras-raras': 610, cobre: 8_500 },
  maquinaria: { tungsteno: 130, cobre: 3200 },
  'materiales-avanzados': { tungsteno: 260, 'tierras-raras': 160 },
  quimica: { petroleo: 425_000, gas: 950_000, sal: 85_000, platino: .15 },
  fertilizantes: { gas: 1_600_000, fosfatos: 160_000, potasa: 140_000 },
  madera: { madera: 1_400_000 },
  papel: { madera: 840_000 },
  cemento: { caliza: 6_600_000, yeso: 510_000, gas: 760_000 },
  ceramica: { gas: 1_440_000 },
  vidrio: { aridos: 1_270_000, gas: 840_000 },
  alimentacion: { pesca: 17_000, sal: 15_000 },
  'construccion-residencial': { yeso: 210_000 },
  'transporte-carretera': { derivados: 525_000, gas: 25_000 },
  'transporte-maritimo': { derivados: 500_000, gas: 15_000 },
  'transporte-aereo': { derivados: 730_000, gas: 0 },
  'transporte-ferroviario': { derivados: 63_000, gas: 0 },
};

export function ordinaryActivityInputs(id: string) {
  const { sector } = ACTIVITY_BY_ID[id];
  return { electricity: ELECTRICITY_BY_ACTIVITY[id] ?? ELECTRICITY[sector],
    materials: { ...INPUTS[sector], ...INPUTS_BY_ACTIVITY[id] } };
}

function activityUse(activityId: string, sector: EconomicSector): EnergyUse {
  if (activityId.startsWith('transporte-') || activityId === 'logistica') return 'transport';
  if (['administracion-publica', 'servicios-sanitarios', 'servicios-educativos'].includes(activityId)) return 'public';
  if (sector === 'agricultura') return 'agriculture';
  if (sector === 'energia') return 'energy';
  return sector === 'servicios' ? 'services' : 'industry';
}

export function forecastDemand(regions: Record<string, RegionEconomy>, yearFraction: number, season: number, roadFuel?: Record<string, number>): Demand[] {
  const entries: Demand[] = [];
  for (const region of Object.values(regions)) {
    const population = populationSize(region.population);
    const fuel = roadFuel?.[region.id] ?? 1;
    entries.push({ regionId: region.id, sector: 'hogares', use: 'residential',
      electricity: population * 1.49 * (1 + .11 * Math.abs(season)) * yearFraction,
      inputs: { gas: population * 1.15 * (1 - season * .53) * yearFraction,
        derivados: population * .132 * yearFraction * (.35 + .65 * fuel), agua: population * 39 * yearFraction } });
    for (const [id, activity] of Object.entries(region.activities)) {
      if (SITE_ACTIVITIES.has(id)) continue;
      const { sector } = ACTIVITY_BY_ID[id];
      const activityScale = unconstrainedValueAdded(activity) * yearFraction
        / (1 + Math.max(0, activity.productivity - 1) * .32);
      if (activityScale <= 0) continue;
      const use = activityUse(id, sector);
      const inputs: Requirements = {};
      const requirements = ordinaryActivityInputs(id);
      for (const [resource, quantity] of Object.entries(requirements.materials)) {
        if (quantity > 0) inputs[resource as ResourceId] = quantity * activityScale;
      }
      if (id === 'transporte-carretera' && inputs.derivados) inputs.derivados *= fuel;
      entries.push({ regionId: region.id, activity: id, sector: use === 'transport' ? 'transporte' : sector, use,
        electricity: requirements.electricity * activityScale, inputs });
    }
  }
  return entries;
}

export function totalRequirements(entries: readonly Demand[]): Requirements {
  const result: Requirements = {};
  for (const entry of entries) {
    for (const [key, quantity] of Object.entries(entry.inputs) as [ResourceId, number][]) {
      result[key] = (result[key] ?? 0) + quantity;
    }
  }
  return result;
}

/** Some uses are indispensable. The rest can be shifted, self-supplied or deferred in the short run. */
export function outputCoverage(entry: Demand, electricityShare: number, fulfilled: Requirements): number {
  const electricityExposure = entry.use === 'industry' ? .92 : entry.use === 'energy' ? .94 : .62;
  let ratio = 1 - (1 - electricityShare) * electricityExposure;
  for (const [id, required] of Object.entries(entry.inputs) as [ResourceId, number][]) {
    const coverage = fulfilled[id] ?? 1;
    if (!required) continue;
    const waterExposure = entry.use === 'agriculture' ? .65 : entry.use === 'industry' ? .42 : .18;
    const gasExposure = entry.use === 'industry' ? .68 : entry.use === 'public' ? .25 : .16;
    const oilExposure = entry.use === 'transport' ? .92 : entry.use === 'agriculture' ? .61
      : entry.use === 'industry' || entry.sector === 'construccion' ? .39 : .19;
    const exposure = id === 'agua' ? waterExposure : id === 'gas' ? gasExposure : id === 'derivados' ? oilExposure : .88;
    ratio = Math.min(ratio, 1 - (1 - coverage) * exposure);
  }
  return ratio;
}

export function endUseImpacts(entry: Demand, fulfilled: Requirements, productionRatio: number) {
  let co2 = 0;
  let finalMWh = 0;
  let pressure = 0;
  for (const [id, requested] of Object.entries(entry.inputs) as [ResourceId, number][]) {
    const definition = RESOURCES[id];
    if (!definition.mwhPerUnit || id === 'petroleo' || id === 'madera') continue;
    const quantity = requested * (fulfilled[id] ?? 1);
    const combustion = entry.activity === 'quimica' && id === 'gas' ? .73 : 1;
    co2 += quantity * combustion * (definition.co2PerUnit ?? 0);
    finalMWh += quantity * combustion * definition.mwhPerUnit;
    if (id === 'derivados' || id === 'carbon') pressure += quantity * (id === 'carbon' ? .22 : .07);
  }
  // Calcination is a process emission separate from the fuels fired in cement kilns.
  if (entry.activity === 'cemento') {
    const feed = (entry.inputs.caliza ?? 0) * Math.min(fulfilled.caliza ?? 1, productionRatio);
    co2 += feed * .31;
    pressure += feed * .063;
  }
  return { co2, finalMWh, pressure, water: (entry.inputs.agua ?? 0) * (fulfilled.agua ?? 1) };
}
