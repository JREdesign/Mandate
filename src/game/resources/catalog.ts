export const RESOURCE_CATEGORIES = {
  energetico: 'Recursos energéticos',
  industrial: 'Minerales industriales',
  estrategico: 'Materiales estratégicos',
  precioso: 'Metales preciosos',
  noMetalico: 'Minerales no metálicos',
  renovable: 'Recursos renovables y dotaciones',
} as const;

export type ResourceCategory = keyof typeof RESOURCE_CATEGORIES;
type ResourceUnit = 't' | 'MWh' | 'm³' | 'ha';
type ResourceMode = 'agotable' | 'regenerable' | 'dotación' | 'transformado';

interface ResourceDefinition {
  name: string;
  category: ResourceCategory;
  unit: ResourceUnit;
  mode: ResourceMode;
  strategic: boolean;
  applications: string;
  activities: readonly string[];
  /** Market price in EUR per unit. Energy conversions use the lower heating value. */
  price: number;
  mwhPerUnit?: number;
  co2PerUnit?: number;
}

function mineral(name: string, category: ResourceCategory, price: number, applications: string, activities: string[], strategic = false): ResourceDefinition {
  return { name, category, price, applications, activities, strategic, mode: 'agotable', unit: 't' };
}

function fuel(name: string, unit: ResourceUnit, price: number, mwhPerUnit: number, co2PerUnit: number,
  applications: string, activities: string[], mode: ResourceMode = 'agotable'): ResourceDefinition {
  return { name, unit, category: 'energetico', mode, price, mwhPerUnit, co2PerUnit, applications, activities, strategic: true };
}

function renewable(name: string, unit: ResourceUnit, price: number, applications: string, activities: string[],
  mode: ResourceMode = 'regenerable'): ResourceDefinition {
  return { name, unit, category: 'renovable', mode, price, applications, activities, strategic: unit === 'm³' || unit === 'ha' };
}

export const RESOURCES = {
  petroleo: fuel('Petróleo crudo', 't', 530, 11.63, 3.11, 'Refino y materias primas petroquímicas', ['petroleo', 'refino', 'quimica']),
  gas: fuel('Gas natural', 'MWh', 32, 1, .202, 'Generación, calor y química', ['gas-natural', 'termica-gas', 'quimica', 'fertilizantes']),
  carbon: fuel('Carbón', 't', 105, 6.7, 2.28, 'Generación térmica y siderurgia', ['extraccion-carbon', 'termica-carbon', 'siderurgia']),
  uranio: fuel('Uranio (equivalente natural)', 't', 150_000, 120_000, 0, 'Combustible para generación nuclear', ['nuclear']),
  hierro: mineral('Hierro', 'industrial', 105, 'Siderurgia', ['siderurgia']),
  cobre: mineral('Cobre', 'industrial', 8_000, 'Metalurgia y equipamiento eléctrico', ['metales-no-ferrosos', 'electronica', 'equipos-telecom'], true),
  bauxita: mineral('Bauxita', 'industrial', 62, 'Aluminio', ['metales-no-ferrosos']),
  zinc: mineral('Zinc', 'industrial', 2_500, 'Galvanizado y aleaciones', ['metales-no-ferrosos', 'automocion']),
  niquel: mineral('Níquel', 'industrial', 15_000, 'Aleaciones y baterías', ['siderurgia', 'baterias'], true),
  estano: mineral('Estaño', 'industrial', 27_000, 'Soldadura y aleaciones', ['electronica']),
  plomo: mineral('Plomo', 'industrial', 1_900, 'Baterías y aleaciones', ['baterias']),
  manganeso: mineral('Manganeso', 'industrial', 440, 'Aleaciones de acero', ['siderurgia']),
  litio: mineral('Litio (carbonato equivalente)', 'estrategico', 12_000, 'Baterías', ['baterias'], true),
  cobalto: mineral('Cobalto', 'estrategico', 27_000, 'Baterías y superaleaciones', ['baterias', 'aeronaves-avanzadas'], true),
  'tierras-raras': mineral('Tierras raras', 'estrategico', 22_000, 'Imanes y electrónica', ['electronica', 'robotica-automatizacion'], true),
  grafito: mineral('Grafito', 'estrategico', 1_200, 'Ánodos y refractarios', ['baterias', 'siderurgia'], true),
  tungsteno: mineral('Wolframio', 'estrategico', 25_000, 'Herramientas y materiales resistentes', ['maquinaria', 'materiales-avanzados'], true),
  oro: mineral('Oro', 'precioso', 80_000_000, 'Electrónica y joyería', ['electronica']),
  plata: mineral('Plata', 'precioso', 900_000, 'Electrónica y equipos solares', ['electronica', 'electrodomesticos']),
  platino: mineral('Metales del grupo del platino', 'precioso', 31_000_000, 'Catalizadores y aplicaciones químicas', ['quimica', 'automocion']),
  caliza: mineral('Caliza', 'noMetalico', 12, 'Cemento y construcción', ['cemento']),
  yeso: mineral('Yeso', 'noMetalico', 17, 'Construcción', ['cemento', 'construccion-residencial']),
  fosfatos: mineral('Fosfatos', 'noMetalico', 135, 'Fertilizantes', ['fertilizantes']),
  potasa: mineral('Potasa', 'noMetalico', 310, 'Fertilizantes', ['fertilizantes']),
  sal: mineral('Sal', 'noMetalico', 45, 'Química y alimentación', ['quimica', 'alimentacion']),
  aridos: mineral('Arena y áridos', 'noMetalico', 9, 'Hormigón, vidrio y obra civil', ['construccion-residencial', 'obras-viarias', 'vidrio']),
  agua: renewable('Agua dulce', 'm³', .45, 'Refrigeración, agricultura y otros usos', ['hidroelectrica', 'nuclear', 'hortalizas']),
  madera: { ...renewable('Recursos forestales (madera)', 't', 74, 'Madera, papel y biomasa', ['forestal', 'madera', 'papel', 'biomasa']), mwhPerUnit: 3.5 } as ResourceDefinition,
  'tierra-agricola': renewable('Tierras agrícolas', 'ha', 0, 'Superficie cultivable', ['trigo', 'maiz', 'hortalizas'], 'dotación'),
  pesca: renewable('Recursos pesqueros', 't', 1_200, 'Alimentación', ['pesca', 'alimentacion']),
  derivados: fuel('Combustibles derivados del petróleo', 't', 680, 11.5, 3.15, 'Transporte, calor y generación térmica', ['refino', 'transporte-carretera', 'termica-petroleo'], 'transformado'),
  'residuo-renovable': fuel('Residuos biogénicos aprovechables', 't', 18, 2.9, 0, 'Valorización energética', ['biomasa'], 'regenerable'),
  'residuo-no-renovable': fuel('Residuos no renovables aprovechables', 't', 20, 3.6, .33, 'Valorización energética', ['termica-gas'], 'regenerable'),
} satisfies Record<string, ResourceDefinition>;

export type ResourceId = keyof typeof RESOURCES;
export const RESOURCE_IDS = Object.keys(RESOURCES) as ResourceId[];
export const PRIMARY_FUELS = ['petroleo', 'gas', 'carbon', 'uranio'] as const;
export const POTENTIALS = {
  solar: 'Solar', eolico: 'Eólico', hidraulico: 'Hidroeléctrico', geotermico: 'Geotérmico', biomasa: 'Biomasa',
} as const;
export type NaturalPotential = keyof typeof POTENTIALS;
export function energyEquivalent(id: ResourceId, units: number): number {
  return (RESOURCES[id].mwhPerUnit ?? 0) * units;
}
