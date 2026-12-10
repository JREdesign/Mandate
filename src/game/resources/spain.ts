import { SPAIN_ECONOMY_SEEDS } from '../economy/spain';
import { SPAIN_REGION_PROFILES } from '../regionProfiles';
import { clamp } from '../policies';
import { RESOURCES, type ResourceId } from './catalog';
import { ES, location, SPAIN_POWER_SITES } from './spainPower';
import type { Deposit, ExternalMarket, Facility, Location, ResourceProfile, ResourceTerritory } from './types';

const CORES = 'CORES, septiembre de 2026';
const MINING = 'Estadística Minera 2024. Capacidad y reservas de simulación';
const deposits: Deposit[] = [];
const industry: Facility[] = [];

type MineSeed = [
  id: string, name: string, regionId: string, resource: ResourceId, subtype: Extract<Facility, { kind: 'extraction' }>['subtype'],
  annualCapacity: number, reserve: number, jobs: number, source: string, position?: Location, openingYear?: number,
];
const mines: MineSeed[] = [
  ['riotinto', 'Mina de Riotinto', ES.andalucia, 'cobre', 'mina', 60_000, 600_000, 640, 'PRTR-España 10253 y Atalaya Mining, producción de 2025', location(-6.589,37.713,'21'), 2016],
  ['aguas-tenidas', 'Mina de Aguas Teñidas', ES.andalucia, 'cobre', 'mina', 31_000, 430_000, 610, 'PRTR-España 5865. Salida de cobre equivalente estimada', location(-6.783533,37.86728,'21')],
  ['barruecopardo', 'Mina de Barruecopardo', ES.leon, 'tungsteno', 'mina', 2_500, 35_000, 180, 'PRTR-España 10547 y Saloro', location(-6.66275,41.058422,'37'), 2019],
  ['cabanasses', 'Mina de Cabanasses', ES.cataluna, 'potasa', 'mina', 1_000_000, 24_000_000, 525, 'ICL Iberia, instalaciones y capacidad orientativa', location(1.75,41.83,'08','Súria')],
  ['los-yesares', 'Cantera Los Yesares', ES.andalucia, 'yeso', 'cantera', 4_200_000, 100_000_000, 95, 'PRTR-España 6585; volumen declarado de 4,08 Mt como referencia', location(-2.058506,37.129688,'04')],
  ['campo-real', 'Cantera de Campo Real', ES.madrid, 'aridos', 'cantera', 900_000, 25_000_000, 28, 'PRTR-España 5548. Áridos calizos', location(-3.383333,40.333333,'28')],
  ['viura', 'Explotación gasística de Viura', ES.rioja, 'gas', 'pozo', 480_000, 6_000_000, 75, CORES + ' y BOE 2017-8827', location(-2.60,42.40,'26','Sotés')],
  ['viura-condensado', 'Recuperación de condensado de Viura', ES.rioja, 'petroleo', 'pozo', 1_250, 16_000, 0, CORES + ' y BOE 2015-14199. Comparte personal con Viura', location(-2.60,42.40,'26','Sotés')],
  ['el-romeral', 'Explotación gasística de El Romeral', ES.andalucia, 'gas', 'pozo', 18_000, 210_000, 16, CORES + ' y BOE 2026-13413', location(-5.64,37.47,'41','Carmona')],
  ['faja-zinc', 'Explotación regional de zinc', ES.andalucia, 'zinc', 'mina', 90_000, 1_700_000, 390, MINING],
  ['faja-plomo', 'Explotación regional de plomo', ES.andalucia, 'plomo', 'mina', 27_000, 580_000, 115, MINING],
  ['faja-plata', 'Recuperación regional de plata', ES.andalucia, 'plata', 'mina', 100, 2_000, 40, MINING],
  ['oro-asturias', 'Explotación regional de oro', ES.asturias, 'oro', 'mina', 2, 35, 185, MINING],
  ['yeso-andalucia', 'Canteras de yeso sin individualizar', ES.andalucia, 'yeso', 'cantera', 9_000_000, 280_000_000, 510, MINING],
  ['sal-andalucia', 'Salinas regionales', ES.andalucia, 'sal', 'salina', 720_000, 42_000_000, 280, MINING],
  ['sal-cataluna', 'Explotación regional de sal gema', ES.cataluna, 'sal', 'mina', 750_000, 45_000_000, 145, MINING],
];

// Representative throughput envelopes in Mt/year. The Campo Real site is already subtracted from Madrid's aggregate.
const QUARRIES: [string, number, number][] = [
  [ES.andalucia, 18, 19], [ES.aragon, 5, 6], [ES.asturias, 5, 2], [ES.baleares, 1.8, 2], [ES.canarias, 1, 4],
  [ES.cantabria, 4, 1.5], [ES.leon, 7, 9], [ES.mancha, 8, 6], [ES.cataluna, 14, 14], [ES.extremadura, 3, 3],
  [ES.galicia, 4, 9.9], [ES.rioja, 1.5, 2], [ES.madrid, 5, 8.1], [ES.murcia, 5, 4], [ES.navarra, 2.5, 2],
  [ES.paisVasco, 5, 3], [ES.valencia, 11, 10],
];
for (const [region, limestone, aggregate] of QUARRIES) {
  for (const [resource, value, name] of [['caliza', limestone, 'caliza industrial'], ['aridos', aggregate, 'áridos de obra']] as const) {
    mines.push(['agregado-' + region.toLowerCase() + '-' + resource, 'Canteras regionales de ' + name, region, resource, 'cantera',
      value * 1_000_000, value * 47_000_000, Math.round(value * 55), MINING]);
  }
}

for (const [id, name, regionId, resource, subtype, capacity, reserve, jobs, source, position, openingYear] of mines) {
  const depositId = 'reserva-' + id;
  const naturallyRenewed = subtype === 'salina';
  deposits.push({
    id: depositId, name: 'Dotación de ' + RESOURCES[resource].name.toLowerCase() + ' · ' + name,
    regionId, resource, source, location: position, viability: .85,
    reserve: naturallyRenewed ? { kind: 'unknown', geologicalContext: 'Evaporación de agua salada; aprovechamiento estacional.' }
      : { kind: 'estimated', amount: reserve },
  });
  industry.push({ id, name, regionId, resource, subtype, kind: 'extraction', capacity, depositId, source, location: position, openingYear, jobs,
    ...(id === 'viura-condensado' ? { coproductOf: 'viura' } : {}),
    initial: { level: id === 'barruecopardo' || id === 'viura' ? 4 : 3, condition: .92, status: 'operativa' } });
}

deposits.push(
  { id: 'recurso-valdeflorez', name: 'San José–Valdeflórez', regionId: ES.extremadura, resource: 'litio',
    location: location(-6.36,39.47,'10','Cáceres; área oriental'), source: 'Junta de Extremadura, tramitación de San José–Valdeflórez',
    reserve: { kind: 'estimated', amount: 650_000, geologicalContext: 'Reserva de juego en carbonato equivalente. Mineralización identificada, sin producción de partida.' }, viability: .55 },
  { id: 'recurso-caliza-morata', name: 'Calizas de Morata de Tajuña', regionId: ES.madrid, resource: 'caliza',
    location: location(-3.43,40.23,'28','Morata de Tajuña; referencia municipal'), source: 'Comunidad de Madrid, memoria técnica de El Alto',
    reserve: { kind: 'estimated', amount: 4_000_000, geologicalContext: 'Dotación de juego sin explotación individualizada en el escenario.' }, viability: .84 },
  { id: 'recurso-retortillo', name: 'Yacimiento de Retortillo', regionId: ES.leon, resource: 'uranio',
    location: location(-6.36,40.80,'37','Retortillo'), source: 'CSN, expediente de la planta de Retortillo',
    reserve: { kind: 'unknown', geologicalContext: 'Presencia geológica; sin extracción ni suministro inicial.' }, viability: .35 },
);

type RefinerySeed = [id: string, name: string, region: string, millionTons: number, position: Location, source: string, year?: number];
const refineries: RefinerySeed[] = [
  ['rabida', 'Refinería de La Rábida', ES.andalucia, 9.5, location(-6.894507,37.184329,'21'), 'PRTR-España 1316', 1967],
  ['gibraltar-san-roque', 'Refinería Gibraltar-San Roque', ES.andalucia, 12, location(-5.39,36.18,'11','San Roque, bahía de Algeciras'), 'MITECO, inventario nacional 2026', 1967],
  ['petronor', 'Refinería de Petronor', ES.paisVasco, 11, location(-3.110944,43.325743,'48'), 'PRTR-España 3349', 1972],
  ['tarragona-refino', 'Refinería de Tarragona', ES.cataluna, 9.5, location(1.227106,41.173678,'43'), 'PRTR-España 1357', 1976],
  ['puertollano-refino', 'Refinería de Puertollano', ES.mancha, 7.5, location(-4.08,38.69,'13','complejo industrial de Puertollano'), 'PRTR-España 1358', 1966],
  ['a-coruna-refino', 'Refinería de A Coruña', ES.galicia, 6, location(-8.46,43.34,'15','entorno de Bens'), 'MITECO, inventario nacional 2026', 1964],
  ['castellon-refino', 'Refinería de Castellón', ES.valencia, 6, location(.02,39.96,'12','Grau de Castelló'), 'MITECO, inventario nacional 2026', 1967],
  ['cartagena-refino', 'Refinería de Cartagena', ES.murcia, 17.7, location(-.94,37.56,'30','valle de Escombreras'), 'MITECO, inventario nacional 2026', 1950],
];
for (const [id, name, regionId, millionTons, position, source, openingYear] of refineries) {
  industry.push({ id, name, regionId, capacity: millionTons * 1_000_000, openingYear, location: position, kind: 'refinery',
    source: source + '; reparto simulado de la capacidad nacional de CORES',
    initial: { level: id === 'cartagena-refino' ? 4 : 3, condition: .92, status: 'operativa' } });
}

const WET_REGIONS: ReadonlySet<string> = new Set([ES.asturias, ES.cantabria, ES.galicia, ES.paisVasco, ES.navarra]);
const DRY_REGIONS: ReadonlySet<string> = new Set([ES.murcia, ES.canarias, ES.ceuta, ES.melilla, ES.valencia, ES.baleares]);
const territories = Object.fromEntries(SPAIN_ECONOMY_SEEDS.map(({ id, potentials, population }) => {
  const area = SPAIN_REGION_PROFILES[id]!.areaKm2;
  const residents = population.adults + population.seniors + population.children;
  const wet = WET_REGIONS.has(id);
  const dry = DRY_REGIONS.has(id);
  const wood = area * (wet ? 168 : 48) * (potentials.bosque ?? .72);
  const fish = (potentials.mar ?? 0) * (id === ES.galicia ? 158_000 : 25_000);
  return [id, {
    agriculturalLandHa: area * (wet ? 24 : 36) * clamp(potentials.secano ?? .55, .35, 1.35),
    waterM3: area * (wet ? 89_000 : dry ? 39_000 : 59_000) + residents * 115,
    potentials: {
      solar: dry ? 1.13 : wet ? .84 : 1.06, eolico: clamp(.85 + (potentials.eolica ?? .80) * .14, .9, 1.11),
      hidraulico: wet ? 1.12 : dry ? .85 : 1, geotermico: id === ES.canarias ? 1.35 : .7, biomasa: wet ? 1.1 : .98,
    },
    renewables: {
      madera: { stock: wood * 28, annualCapacity: wood, regeneration: wood * 1.02 },
      pesca: { stock: fish * 7, annualCapacity: fish, regeneration: fish * .88 },
      'residuo-renovable': { stock: residents * .075, annualCapacity: residents * .105, regeneration: residents * .105 },
      'residuo-no-renovable': { stock: residents * .075, annualCapacity: residents * .09, regeneration: residents * .09 },
    },
  } satisfies ResourceTerritory];
}));

const market: ResourceProfile['market'] = {
  electricidad: { annualImports: 28_000_000, annualExports: 16_000_000, price: 76 },
  petroleo: { annualImports: 88_000_000, annualExports: 50_000 },
  derivados: { annualImports: 33_000_000, annualExports: 17_000_000 },
  gas: { annualImports: 540_000_000, annualExports: 18_000_000 },
  carbon: { annualImports: 23_000_000, annualExports: 60_000 },
  uranio: { annualImports: 3_800, annualExports: 0 },
  hierro: { annualImports: 12_500_000, annualExports: 120_000 },
  cobre: { annualImports: 1_200_000, annualExports: 110_000 },
  bauxita: { annualImports: 4_800_000, annualExports: 0 },
  zinc: { annualImports: 480_000, annualExports: 60_000 },
  niquel: { annualImports: 150_000, annualExports: 2_000 },
  estano: { annualImports: 18_000, annualExports: 1_000 },
  plomo: { annualImports: 160_000, annualExports: 20_000 },
  manganeso: { annualImports: 620_000, annualExports: 0 },
  litio: { annualImports: 70_000, annualExports: 0 },
  cobalto: { annualImports: 10_000, annualExports: 0 },
  'tierras-raras': { annualImports: 8_000, annualExports: 0 },
  grafito: { annualImports: 240_000, annualExports: 0 },
  tungsteno: { annualImports: 7_000, annualExports: 2_500 },
  oro: { annualImports: 40, annualExports: 3 },
  plata: { annualImports: 450, annualExports: 90 },
  platino: { annualImports: 15, annualExports: 0 },
  caliza: { annualImports: 3_000_000, annualExports: 8_000_000 },
  yeso: { annualImports: 2_000_000, annualExports: 9_000_000 },
  fosfatos: { annualImports: 2_100_000, annualExports: 0 },
  potasa: { annualImports: 950_000, annualExports: 880_000 },
  sal: { annualImports: 450_000, annualExports: 1_600_000 },
  aridos: { annualImports: 10_000_000, annualExports: 4_500_000 },
  madera: { annualImports: 12_000_000, annualExports: 2_100_000 },
  pesca: { annualImports: 1_800_000, annualExports: 430_000 },
} satisfies Partial<Record<ResourceId | 'electricidad', ExternalMarket>>;

export const SPAIN_RESOURCES: ResourceProfile = {
  id: 'espana-fisica-1', nationId: '724', territories, market,
  deposits: Object.fromEntries(deposits.map(deposit => [deposit.id, deposit])),
  facilities: Object.fromEntries([...SPAIN_POWER_SITES, ...industry].map(site => [site.id, site])),
};
