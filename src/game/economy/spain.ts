import { SPAIN_REGION_PROFILES } from '../regionProfiles';
import { clamp } from '../policies';
import { allocatePeople, count } from './labor';
import type { RegionEconomySeed } from './types';

// EPA 2026 T3, CRE avance 2025, MNP y EMCR 2025 (INE) y VAB 2024 (Eurostat).
// Conservar el dato publicado separado de las estimaciones del juego. Véase docs/economia-territorial.md.
type ReferenceRow = [
  id: string, name: string, nuts: string, population16Plus: number, employed: number, unemployed: number,
  gdpEuroMillions: number, births: number, deaths: number, externalNet: number, internalNet: number,
  valueAdded: [total: number, primary: number, industryAndEnergy: number, manufacturing: number,
    construction: number, information: number, professional: number],
];

const REFERENCES: ReferenceRow[] = [
  ['ES-ANDALUCIA', 'Andalucía', 'ES61', 7480000, 3656300, 640500, 227356, 60109, 75447, 93273, 3533, [193223.5, 13498.3, 22564.6, 14415.1, 12384, 4222.8, 12580]],
  ['ES-ARAGON', 'Aragón', 'ES24', 1192000, 638900, 65000, 52237, 8708, 13841, 21925, 1823, [45162.3, 3377.9, 10526.1, 8055.7, 2511.9, 1026.2, 2629.7]],
  ['ES-PRINCIPADO_DE_ASTU', 'Asturias', 'ES12', 913900, 432700, 48300, 31247, 4582, 13082, 10539, 5425, [27307.9, 447.9, 5621.4, 4005.9, 1855.4, 703.5, 1830.8]],
  ['ES-ISLAS_BALEARES', 'Islas Baleares', 'ES53', 1085100, 708700, 34400, 48334, 9007, 9025, 14214, -644, [40665.6, 190.4, 2101.3, 996.8, 3265.5, 761.5, 3541.9]],
  ['ES-ISLAS_CANARIAS', 'Canarias', 'ES70', 1997300, 1073600, 131600, 61656, 11875, 18577, 26764, 1227, [54613.6, 912.8, 3335.8, 1572.6, 3140.3, 1088.4, 4378]],
  ['ES-CANTABRIA', 'Cantabria', 'ES13', 521600, 272300, 22300, 18615, 2969, 6154, 5658, 1308, [16105.2, 292, 3373.1, 2808.9, 1045, 298, 950.3]],
  ['ES-CASTILLA_Y_LEON', 'Castilla y León', 'ES41', 2130000, 1065500, 89500, 77757, 12606, 28877, 27858, 7640, [67325.2, 3640.7, 14413.5, 10918, 4042.4, 1022.9, 3665.4]],
  ['ES-CASTILLA_LA_MANCHA', 'Castilla-La Mancha', 'ES42', 1847100, 980900, 125700, 58460, 14636, 20033, 27437, 10523, [50553.4, 4207.5, 11458.4, 7676.2, 3352.3, 704.1, 2123.2]],
  ['ES-CATALUNA', 'Cataluña', 'ES51', 7013400, 3999900, 361800, 319985, 54267, 68419, 109061, -14061, [275063.3, 2940.8, 51390.8, 42894.3, 13429.4, 11026.9, 28109.5]],
  ['ES-COMUNIDAD_VALENCIA', 'Comunidad Valenciana', 'ES52', 4783000, 2504200, 335600, 157055, 35883, 47737, 108409, 9903, [134921.7, 3095.8, 23431.9, 19165.5, 8474.6, 3103.7, 9770.6]],
  ['ES-EXTREMADURA', 'Extremadura', 'ES43', 914700, 431800, 64600, 28193, 6474, 11512, 7034, 876, [24188, 2175.7, 4310.9, 1736.8, 1704.4, 330.8, 1156.6]],
  ['ES-GALICIA', 'Galicia', 'ES11', 2408300, 1193400, 120500, 86588, 13605, 33443, 30500, 4745, [74465.1, 4284.4, 14168.4, 11109.9, 4685.7, 1671.4, 4958.7]],
  ['ES-COMUNIDAD_DE_MADRI', 'Comunidad de Madrid', 'ES30', 6163900, 3582100, 319000, 337216, 52449, 50478, 78386, -32329, [287701.2, 234.9, 23459, 15877, 13486.5, 29394.8, 44399.4]],
  ['ES-REGION_DE_MURCIA', 'Región de Murcia', 'ES62', 1346800, 749300, 90800, 44840, 12620, 12183, 18457, -118, [38659.4, 2534.9, 7725.6, 5971.2, 2244.5, 595.6, 2410.5]],
  ['ES-NAVARRA', 'Navarra', 'ES22', 588000, 322300, 32500, 27767, 4542, 5988, 7729, -76, [24220.6, 961.5, 7103.7, 6221.6, 1341.2, 366.6, 1549.6]],
  ['ES-PAIS_VASCO', 'País Vasco', 'ES21', 1945400, 1020300, 78800, 95508, 13354, 23379, 21416, 211, [83357.5, 552.4, 19583.9, 17261.9, 5144.2, 2328.9, 6854.3]],
  ['ES-LA_RIOJA', 'La Rioja', 'ES23', 285000, 151900, 14300, 11679, 2059, 3174, 3056, 1162, [10110.6, 540.7, 2592.7, 2160.1, 557.6, 152.3, 576.1]],
  ['ES-CE', 'Ceuta', 'ES63', 69000, 37600, 8500, 2065, 669, 553, 539, -42, [1851.5, 2, 94.6, 30.6, 90.3, 19.2, 90.3]],
  ['ES-ML', 'Melilla', 'ES64', 67300, 31000, 7200, 1940, 752, 501, 515, -1106, [1768.8, 1.4, 58.4, 18, 87.9, 12.7, 118.8]],
];

// Potenciales relativos calibrados para la simulación. No son reservas ni estadísticas de producción.
const SPECIALIZATION: Record<string, Record<string, number>> = {
  'ES-ANDALUCIA': { regadio: 1.55, olivar: 1.8, secano: 1.1, frutas: 1.3, ganaderia: .7, mar: .9, turismo: 1.45, logistica: 1.2, aeroespacial: 1.25, quimica: .95, ceramica: .70, mineria: 1.28, metal: .6, refino: 1.25, solar: 1.6, eolica: 1.12, termica: .95, laboratorio: .7, digital: .86, defensa: .85, naval: 1.1, hidraulica: .8 },
  'ES-ARAGON': { secano: 1.38, regadio: 1.16, ganaderia: .9, porcino: 1.7, motor: 1.6, metal: 1.08, maquinaria: 1.17, logistica: 1.35, digital: .95, solar: 1.28, eolica: 1.65, hidraulica: 1.2, quimica: .77, investigacion: .70, turismo: .65 },
  'ES-PRINCIPADO_DE_ASTU': { ganaderia: 1.12, leche: 1.65, bosque: 1.12, mar: .93, mineria: 1.3, carbon: 1.3, metal: 1.82, naval: .93, maquinaria: 1.24, quimica: .83, termica: 1.06, eolica: .85, hidraulica: 1.02, logistica: .75, turismo: .85 },
  'ES-ISLAS_BALEARES': { turismo: 2.45, isla: 1.6, mar: .65, logistica: .85, regadio: .50, ganaderia: .58, vinedo: .55, digital: .65, finanzas: .66, solar: 1.05, termica: 1.11 },
  'ES-ISLAS_CANARIAS': { turismo: 2.35, isla: 1.75, mar: 1.10, regadio: 1.32, citricos: .45, ganaderia: .47, logistica: 1.02, digital: .67, aeroespacial: .62, refino: .40, termica: 1.17, solar: 1.38, eolica: 1.18, geotermica: .55 },
  'ES-CANTABRIA': { ganaderia: 1.05, leche: 1.55, mar: 1.02, bosque: .87, metal: 1.35, maquinaria: 1.02, quimica: 1.05, turismo: .96, logistica: .78, hidraulica: .9, eolica: .65 },
  'ES-CASTILLA_Y_LEON': { secano: 1.75, regadio: 1.08, ganaderia: 1.35, porcino: 1.35, leche: 1.35, bosque: 1.26, vinedo: 1.24, motor: 1.41, maquinaria: 1.13, metal: .85, mineria: .85, turismo: .75, logistica: .9, eolica: 1.7, solar: 1.33, hidraulica: 1.25, laboratorio: .8 },
  'ES-CASTILLA_LA_MANCHA': { secano: 1.47, regadio: 1.03, vinedo: 1.85, olivar: 1.19, ganaderia: 1.1, porcino: 1.08, ceramica: 1.16, logistica: 1.13, aeroespacial: .87, quimica: .95, refino: 1.04, nuclear: 1.1, solar: 1.6, eolica: 1.37, hidraulica: .78 },
  'ES-CATALUNA': { regadio: 1.14, vinedo: 1.16, porcino: 1.57, mar: .76, motor: 1.55, metal: 1.12, maquinaria: 1.55, quimica: 1.65, ceramica: .85, textil: 1.42, electronica: 1.24, logistica: 1.49, turismo: 1.42, digital: 1.63, finanzas: 1.12, investigacion: 1.39, laboratorio: 1.72, nuclear: 1.50, refino: 1.46, termica: 1.16, hidraulica: 1.02, solar: .87, eolica: .87 },
  'ES-COMUNIDAD_VALENCIA': { regadio: 1.43, citricos: 1.98, mar: .83, textil: 1.5, ceramica: 1.8, motor: 1.15, maquinaria: .98, quimica: .95, turismo: 1.35, logistica: 1.45, digital: 1.15, laboratorio: .98, nuclear: 1.02, solar: 1.25, refino: 1.02, eolica: .88 },
  'ES-EXTREMADURA': { secano: 1.26, regadio: 1.47, olivar: 1.2, ganaderia: 1.55, porcino: 1.1, bosque: .67, vinedo: .8, maquinaria: .50, turismo: .68, logistica: .48, solar: 1.75, nuclear: 1.35, hidraulica: 1.13 },
  'ES-GALICIA': { ganaderia: 1.15, leche: 1.92, bosque: 1.59, mar: 2.05, vinedo: 1.02, motor: 1.36, naval: 1.70, metal: .96, maquinaria: 1.02, textil: 1.42, logistica: .99, turismo: .9, digital: .95, laboratorio: .83, eolica: 1.60, hidraulica: 1.43, refino: 1.13, termica: .81 },
  'ES-COMUNIDAD_DE_MADRI': { secano: .5, regadio: .48, vinedo: .48, metal: .7, maquinaria: .93, quimica: .86, aeroespacial: 1.65, electronica: 1.56, defensa: 1.45, digital: 1.95, finanzas: 2.4, logistica: 1.66, turismo: 1.22, laboratorio: 1.47, investigacion: 1.82, solar: .76, termica: .48 },
  'ES-REGION_DE_MURCIA': { regadio: 1.67, citricos: 1.7, porcino: 1.49, mar: .86, vinedo: .78, naval: 1.15, refino: 1.47, quimica: 1.23, metal: .78, maquinaria: .82, logistica: 1.12, turismo: .93, solar: 1.55, termica: .93 },
  'ES-NAVARRA': { secano: 1.02, regadio: 1.33, porcino: .99, vinedo: .91, ganaderia: .76, motor: 1.55, metal: 1.17, maquinaria: 1.42, laboratorio: 1.21, investigacion: .98, logistica: .8, eolica: 1.6, hidraulica: .83, solar: 1.05 },
  'ES-PAIS_VASCO': { mar: .95, leche: .72, vinedo: .78, metal: 1.80, maquinaria: 1.94, motor: 1.15, aeroespacial: 1.25, naval: 1.16, electronica: 1.42, digital: 1.25, laboratorio: 1.02, investigacion: 1.29, logistica: 1.26, refino: 1.25, termica: .95, eolica: .74, finanzas: 1.05 },
  'ES-LA_RIOJA': { secano: 1.07, regadio: 1.45, vinedo: 2.1, ganaderia: .78, metal: .94, maquinaria: .77, textil: 1.05, turismo: .73, eolica: 1.10, solar: .93, logistica: .73 },
  'ES-CE': { mar: .56, turismo: .70, logistica: .89, isla: .72, solar: .65, termica: .75, digital: .48 },
  'ES-ML': { mar: .44, turismo: .53, logistica: .74, isla: .72, solar: .75, termica: .68, digital: .46 },
};

const CENSUS_2026_TOTAL = 49_618_622;
const CENSUS_2026_CHILDREN = 6_768_886;
const CENSUS_2026_SENIORS = 10_438_474;
const EPA_POPULATION_FACTOR = CENSUS_2026_TOTAL / 49_935_642;
const EXTERNAL_EMIGRATION_2025 = 705_816;
export const SPAIN_PRODUCT_TAX_RATE = 158_331 / (1_690_012 - 158_331);

function sectorWeights(reference: ReferenceRow): RegionEconomySeed['sectorWeights'] {
  const [total, agriculture, industryAndEnergy, manufacturing, construction, information, professional] = reference[11];
  const energy = (industryAndEnergy - manufacturing) * .72;
  const advancedManufacturing = manufacturing * .055;
  const advancedServices = information * .54 + professional * .06;
  return { agricultura: agriculture, industria: industryAndEnergy - energy - advancedManufacturing,
    tecnologia: advancedManufacturing + advancedServices, servicios: total - agriculture - industryAndEnergy - construction - advancedServices,
    energia: energy, construccion: construction };
}

const estimatedPopulation = allocatePeople(CENSUS_2026_TOTAL, REFERENCES.map(([id,,,,,,, births, deaths, external, internal]) =>
  SPAIN_REGION_PROFILES[id]!.population + births - deaths + external + internal));
const children = allocatePeople(CENSUS_2026_CHILDREN, REFERENCES.map((row, i) =>
  Math.max(estimatedPopulation[i] * .08, estimatedPopulation[i] - row[3] * EPA_POPULATION_FACTOR)));
const deathRate = count(REFERENCES.map(row => row[8])) / CENSUS_2026_TOTAL;
const seniors = allocatePeople(CENSUS_2026_SENIORS, REFERENCES.map((row, i) => {
  const population = estimatedPopulation[i];
  return population * clamp(.21 + (row[8] / population - deathRate) * 24, .12, .33);
}));
const emigration = allocatePeople(EXTERNAL_EMIGRATION_2025, estimatedPopulation);

const REFERENCE_ACTIVITIES: Partial<Record<string, readonly string[]>> = {
  'ES-ANDALUCIA': ['ceramica'], 'ES-CATALUNA': ['operadores-telecom'],
  'ES-COMUNIDAD_DE_MADRI': ['operadores-telecom', 'tecnologia-defensa'],
};

export const SPAIN_ECONOMY_SEEDS: readonly RegionEconomySeed[] = REFERENCES.map((reference, i) => {
  const [id, name, , population16Plus, employed, unemployed, gdpWeight, births, deaths, externalNet] = reference;
  const census16Plus = estimatedPopulation[i] - children[i];
  const coverage = census16Plus / population16Plus;
  return {
    id, name, population: { children: children[i], adults: census16Plus - seniors[i], seniors: seniors[i] },
    active: Math.round((employed + unemployed) * coverage), employed: Math.round(employed * coverage), gdpWeight,
    sectorWeights: sectorWeights(reference), potentials: SPECIALIZATION[id], referenceActivities: REFERENCE_ACTIVITIES[id], births, deaths,
    immigration: emigration[i] + externalNet, emigration: emigration[i],
  };
});
