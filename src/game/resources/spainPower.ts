import { GENERATORS } from './technologies';
import type { Facility, Location, ModernizationLevel, PowerSource } from './types';

export const ES = {
  andalucia: 'ES-ANDALUCIA', aragon: 'ES-ARAGON', asturias: 'ES-PRINCIPADO_DE_ASTU', baleares: 'ES-ISLAS_BALEARES',
  canarias: 'ES-ISLAS_CANARIAS', cantabria: 'ES-CANTABRIA', leon: 'ES-CASTILLA_Y_LEON', mancha: 'ES-CASTILLA_LA_MANCHA',
  cataluna: 'ES-CATALUNA', ceuta: 'ES-CE', extremadura: 'ES-EXTREMADURA', galicia: 'ES-GALICIA', rioja: 'ES-LA_RIOJA',
  madrid: 'ES-COMUNIDAD_DE_MADRI', melilla: 'ES-ML', murcia: 'ES-REGION_DE_MURCIA', navarra: 'ES-NAVARRA',
  paisVasco: 'ES-PAIS_VASCO', valencia: 'ES-COMUNIDAD_VALENCIA',
} as const;
export const REE_SOURCE = 'Red Eléctrica, potencia autonómica 2025 y boletín peninsular de octubre de 2026';
const NUCLEAR_SOURCE = 'CSN, MITECO, Protección Civil y Red Eléctrica';
export const location = (lon: number, lat: number, province: string, locality?: string): Location => ({
  lon, lat, provinceId: 'ES-P-' + province, ...(locality ? { locality } : {}),
});

type GeneratorSeed = [
  id: string, name: string, regionId: string, technology: PowerSource, capacity: number, position: Location,
  openingYear: number, level: ModernizationLevel, condition: number, source: string,
];

const POWER_SITES: GeneratorSeed[] = [
  ['almaraz', 'Central nuclear de Almaraz', ES.extremadura, 'nuclear', 2017, location(-5.6941, 39.8030, '10'), 1983, 4, .94, NUCLEAR_SOURCE],
  ['asco', 'Central nuclear de Ascó', ES.cataluna, 'nuclear', 1988, location(.5694, 41.2000, '43'), 1984, 3, .95, NUCLEAR_SOURCE],
  ['cofrentes', 'Central nuclear de Cofrentes', ES.valencia, 'nuclear', 1064, location(-1.0500, 39.2167, '46'), 1985, 3, .93, NUCLEAR_SOURCE],
  ['trillo', 'Central nuclear de Trillo', ES.mancha, 'nuclear', 1003, location(-2.6231, 40.7013, '19'), 1988, 4, .95, NUCLEAR_SOURCE],
  ['vandellos-ii', 'Central nuclear de Vandellós II', ES.cataluna, 'nuclear', 1045, location(.8664, 40.9514, '43'), 1988, 4, .95, NUCLEAR_SOURCE],
  ['es-murterar', 'Central térmica de Alcúdia · grupos 3 y 4', ES.baleares, 'carbon', 241, location(3.12, 39.83, '07', 'entorno de Es Murterar'), 1984, 2, .82, 'Endesa y Red Eléctrica'],
  ['granadilla-fuel', 'Central térmica de Granadilla · vapor', ES.canarias, 'fuel', 160, location(-16.573048, 28.122180, '38'), 1995, 3, .87, 'PRTR-España 1793 y BOE. Potencia del bloque estimada'],
  ['bahia-algeciras', 'Ciclo combinado Bahía de Algeciras', ES.andalucia, 'ciclo', 800, location(-5.39, 36.18, '11'), 2011, 4, .94, 'PRTR-España 7419. Potencia neta redondeada'],
  ['arcos', 'Central de ciclo combinado de Arcos', ES.andalucia, 'ciclo', 1612, location(-5.81, 36.75, '11', 'Arcos de la Frontera'), 2005, 3, .93, 'Iberdrola, Factbook'],
  ['castellon-cc', 'Ciclos combinados de Castellón', ES.valencia, 'ciclo', 1647, location(.02, 39.97, '12', 'Grau de Castelló'), 2002, 3, .91, 'Iberdrola, Factbook'],
  ['escombreras-cc', 'Ciclo combinado de Escombreras', ES.murcia, 'ciclo', 831, location(-.96, 37.56, '30', 'valle de Escombreras'), 2006, 4, .92, 'Iberdrola, Factbook y declaración ambiental'],
  ['castejon-cc', 'Ciclo combinado de Castejón · Iberdrola', ES.navarra, 'ciclo', 386, location(-1.69, 42.17, '31', 'Castejón'), 2003, 3, .92, 'Iberdrola, Factbook'],
  ['aldeadavila-i', 'Hidroeléctrica de Aldeadávila I', ES.leon, 'hidraulica', 821, location(-6.62, 41.22, '37', 'Aldeadávila de la Ribera'), 1964, 4, .92, 'Iberdrola. Complejo menos la potencia de turbinación de Aldea II'],
  ['alcantara', 'Hidroeléctrica José María de Oriol', ES.extremadura, 'hidraulica', 957, location(-6.88, 39.72, '10', 'Alcántara'), 1969, 3, .91, 'Iberdrola, central de Alcántara'],
  ['maranchon', 'Complejo eólico de Maranchón', ES.mancha, 'eolica', 208, location(-2.20, 41.05, '19', 'Maranchón'), 2006, 3, .88, 'Iberdrola, complejo eólico'],
  ['el-perdon', 'Parque eólico de El Perdón', ES.navarra, 'eolica', 20, location(-1.75, 42.73, '31', 'sierra de El Perdón'), 1994, 2, .83, 'ACCIONA Energía, Pioneros del viento'],
  ['nunez-balboa', 'Fotovoltaica Núñez de Balboa', ES.extremadura, 'fotovoltaica', 391, location(-6.16, 38.35, '06', 'Usagre'), 2020, 4, .96, 'Iberdrola. 500 MWp, conexión 391 MW'],
  ['francisco-pizarro', 'Fotovoltaica Francisco Pizarro', ES.extremadura, 'fotovoltaica', 490, location(-5.98, 39.56, '10', 'Torrecillas de la Tiesta'), 2022, 4, .97, 'Iberdrola. 590 MWp; 490 MW de red estimados'],
  ['puertollano-fv', 'Fotovoltaica de Puertollano', ES.mancha, 'fotovoltaica', 83, location(-4.11, 38.69, '13', 'Puertollano'), 2022, 5, .96, 'Iberdrola. 100 MWp; 83 MW de red estimados'],
  ['palma-rio-ii', 'Termosolar Palma del Río II', ES.andalucia, 'termosolar', 50, location(-5.29, 37.70, '14', 'Palma del Río'), 2010, 3, .87, 'ACCIONA, ficha Palma del Río II'],
  ['sanguesa', 'Central de biomasa de Sangüesa', ES.navarra, 'biomasa', 30.2, location(-1.28, 42.57, '31', 'Sangüesa'), 2002, 4, .90, 'ACCIONA Energía, ficha de biomasa'],
  ['miajadas', 'Central de biomasa de Miajadas', ES.extremadura, 'biomasa', 15, location(-5.91, 39.15, '10', 'Miajadas'), 2010, 3, .93, 'ACCIONA Energía, ficha de biomasa'],
];

// Published 31 December 2025 regional MW, rounded as in the REE table. Storage is separate.
const COLUMNS = ['hidraulica', 'eolica', 'fotovoltaica', 'termosolar', 'biomasa', 'residuo-renovable',
  'nuclear', 'carbon', 'fuel', 'ciclo', 'cogeneracion', 'residuo-no-renovable'] as const;
export const REE_REGIONAL_2025: Record<string, readonly number[]> = {
  [ES.andalucia]: [618,3707,10663,1000,456,0,0,570,0,5952,627,51],
  [ES.aragon]: [1331,6061,3695,0,16,0,0,0,0,1870,490,50],
  [ES.asturias]: [806,702,1,0,91,0,0,688,562,854,61,54],
  [ES.cantabria]: [99,35,5,0,13,5,0,0,0,0,273,5],
  [ES.mancha]: [649,4983,8618,349,98,0,1003,0,0,759,344,0],
  [ES.leon]: [4397,7751,5338,0,103,0,0,0,0,0,513,0],
  [ES.cataluna]: [1915,1418,459,23,59,27,3033,0,0,3788,910,37],
  [ES.ceuta]: [0,0,0,0,0,0,0,0,91,0,0,0],
  [ES.madrid]: [109,0,193,0,46,15,0,0,0,0,193,15],
  [ES.valencia]: [642,1243,620,50,10,0,1064,0,8,2854,400,54],
  [ES.extremadura]: [2277,99,8512,849,94,0,2017,0,0,0,8,0],
  [ES.galicia]: [3731,4029,23,0,63,25,0,0,0,1247,491,41],
  [ES.baleares]: [0,4,376,0,8,37,0,241,731,823,11,37],
  [ES.canarias]: [1,689,332,0,9,0,0,0,1491,865,38,0],
  [ES.rioja]: [52,512,197,0,2,0,0,0,0,785,14,0],
  [ES.melilla]: [0,0,0,0,0,1,0,0,76,0,0,1],
  [ES.murcia]: [35,264,2170,30,8,0,0,0,0,3264,300,0],
  [ES.navarra]: [236,1635,396,0,43,0,0,0,0,1222,148,0],
  [ES.paisVasco]: [178,155,60,0,27,60,0,0,0,1968,429,72],
};

// Dat_01 L7:M20, rounded in MW. The two peninsular gas/fuel steam units use different technologies.
export const REE_PENINSULAR_OCT_2026: Partial<Record<PowerSource, number>> = {
  carbon: 1258, ciclo: 24562, cogeneracion: 5094, eolica: 33024, fuel: 8, hidraulica: 17080,
  nuclear: 7117, biomasa: 1125, 'residuo-no-renovable': 361, 'residuo-renovable': 132,
  fotovoltaica: 46863, termosolar: 2301, vapor: 562,
};
const NON_PENINSULAR = new Set<string>([ES.ceuta, ES.melilla, ES.baleares, ES.canarias]);

export const SPAIN_GENERATION_MW: Record<string, Partial<Record<PowerSource, number>>> = {};
const namedPower: Facility[] = POWER_SITES.map(([id, name, regionId, technology, capacity, position, openingYear, level, condition, source]) => ({
  id, name, regionId, technology, capacity, location: position, openingYear, source, kind: 'power',
  initial: { level, condition, status: id === 'es-murterar' ? 'parcial' : 'operativa' },
  ...(id === 'es-murterar' ? { maxFactor: 1500 / 8760 } : {}),
}));
const regionalPower: Facility[] = [];

for (const [regionId, reference] of Object.entries(REE_REGIONAL_2025)) {
  const totals: Partial<Record<PowerSource, number>> = {};
  SPAIN_GENERATION_MW[regionId] = totals;
  for (const [i, source] of COLUMNS.entries()) {
    const technology = regionId === ES.asturias && source === 'fuel' ? 'vapor' : source;
    const isPeninsular = !NON_PENINSULAR.has(regionId);
    const baseP = Object.entries(REE_REGIONAL_2025)
      .filter(([id]) => !NON_PENINSULAR.has(id) && (source !== 'fuel' || (id === ES.asturias) === (technology === 'vapor')))
      .reduce((sum, [, row]) => sum + row[i], 0);
    const factor = isPeninsular && baseP ? (REE_PENINSULAR_OCT_2026[technology] ?? baseP) / baseP : 1;
    const visible = namedPower.filter(site => site.regionId === regionId && site.kind === 'power' && site.technology === technology)
      .reduce((sum, site) => sum + site.capacity, 0);
    const total = Math.max(visible, reference[i] * factor);
    if (!total) continue;
    totals[technology] = total;
    const remaining = total - visible;
    if (remaining < .01) continue;
    regionalPower.push({
      id: 'red-' + regionId.toLowerCase() + '-' + technology, name: GENERATORS[technology].name + ' · resto regional',
      kind: 'power', technology, regionId, capacity: remaining, source: REE_SOURCE,
      initial: { level: 3, condition: .92, status: technology === 'carbon' ? 'parcial' : 'operativa' },
      ...(technology === 'carbon' ? { maxFactor: .13 } : {}),
    });
  }
}

export const SPAIN_POWER_SITES = [...namedPower, ...regionalPower];
