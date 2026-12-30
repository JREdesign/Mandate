import type { MinistryId } from '../ministries';
import type { Counts, EconomicSector } from './types';

export interface ActivityDefinition {
  id: string;
  name: string;
  sector: EconomicSector;
  ministry: MinistryId;
  workforce: Readonly<Counts>;
  workersPerUnit: number;
  valueAddedShare: number;
  specialty: string;
  minTechnology: number;
  weight: number;
}

export const SECTOR_LABELS: Record<EconomicSector, string> = {
  agricultura: 'Agricultura, ganadería y pesca',
  industria: 'Industria convencional',
  tecnologia: 'Alta tecnología',
  servicios: 'Comercio y servicios',
  energia: 'Energía',
  construccion: 'Construcción',
};

const PROFILES = {
  field: { mix: [.68, .25, .07], workers: 18_000 },
  livestock: { mix: [.57, .33, .10], workers: 16_000 },
  marine: { mix: [.44, .45, .11], workers: 11_000 },
  manual: { mix: [.47, .44, .09], workers: 14_000 },
  plant: { mix: [.28, .52, .20], workers: 9_000 },
  specialist: { mix: [.12, .44, .44], workers: 7_000 },
  engineering: { mix: [.06, .33, .61], workers: 6_000 },
  research: { mix: [.02, .18, .80], workers: 8_000 },
  retail: { mix: [.51, .38, .11], workers: 19_000 },
  transport: { mix: [.28, .57, .15], workers: 12_500 },
  professional: { mix: [.1, .34, .56], workers: 10_000 },
  public: { mix: [.18, .39, .43], workers: 17_000 },
  building: { mix: [.43, .43, .14], workers: 16_000 },
} as const;

const VALUE_ADDED: Record<EconomicSector, number> = {
  agricultura: .49, industria: .40, tecnologia: .58, servicios: .64, energia: .43, construccion: .47,
};

type Entry = [
  id: string, name: string, profile: keyof typeof PROFILES, specialty: string,
  weight?: number, ministry?: MinistryId, minTechnology?: number,
];

function sector(sector: EconomicSector, ministry: MinistryId, entries: Entry[]): ActivityDefinition[] {
  return entries.map(([id, name, profile, specialty, weight = 1, responsible = ministry, minTechnology = 0]) => ({
    id, name, sector, ministry: responsible, specialty, weight, minTechnology,
    workforce: PROFILES[profile].mix, workersPerUnit: PROFILES[profile].workers, valueAddedShare: VALUE_ADDED[sector],
  }));
}

export const ACTIVITIES = [
  ...sector('agricultura', 'agricultura', [
    ['trigo', 'Trigo', 'field', 'secano', 2],
    ['maiz', 'Maíz', 'field', 'regadio'],
    ['arroz', 'Arroz', 'field', 'regadio', .55],
    ['otros-cereales', 'Otros cereales', 'field', 'secano', 1.15],
    ['tuberculos', 'Patatas y tubérculos', 'field', 'regadio'],
    ['legumbres', 'Legumbres', 'field', 'secano', .75],
    ['hortalizas', 'Hortalizas', 'field', 'regadio', 3],
    ['frutas', 'Frutas distintas de cítricos', 'field', 'regadio', 2],
    ['citricos', 'Cítricos', 'field', 'citricos', 2],
    ['aceitunas', 'Aceitunas', 'field', 'olivar', 2.8],
    ['uvas', 'Uvas', 'field', 'vinedo', 1.55],
    ['cultivos-industriales', 'Cultivos industriales y textiles', 'field', 'regadio', .8],
    ['vacuno-carne', 'Ganadería bovina de carne', 'livestock', 'ganaderia', 1.5],
    ['porcino', 'Ganadería porcina', 'livestock', 'porcino', 2.6],
    ['ovino-caprino', 'Ganadería ovina y caprina', 'livestock', 'ganaderia', .9],
    ['avicultura', 'Avicultura', 'livestock', 'general', 1.2],
    ['leche', 'Producción primaria de leche', 'livestock', 'leche', 2],
    ['pesca', 'Pesca extractiva', 'marine', 'mar', 2],
    ['acuicultura', 'Acuicultura', 'marine', 'mar', .65],
    ['forestal', 'Explotación forestal', 'manual', 'bosque', 1.3],
    ['otros-primarios', 'Otras actividades primarias', 'field', 'general', 1],
  ]),
  ...sector('industria', 'industria', [
    ['minerales-metalicos', 'Minería metálica', 'plant', 'mineria', 1.1],
    ['minerales-no-metalicos', 'Minería no metálica', 'plant', 'mineria'],
    ['extraccion-carbon', 'Extracción de carbón', 'plant', 'carbon', .25],
    ['siderurgia', 'Siderurgia', 'plant', 'metal', 2],
    ['metales-no-ferrosos', 'Metalurgia no ferrosa y aluminio', 'plant', 'metal', 1.25],
    ['automocion', 'Automoción', 'plant', 'motor', 3.6],
    ['equipo-ferroviario', 'Industria ferroviaria', 'specialist', 'maquinaria', .65],
    ['naval', 'Construcción naval', 'specialist', 'naval', 2],
    ['maquinaria', 'Maquinaria industrial', 'specialist', 'maquinaria', 2.8],
    ['maquinaria-agricola', 'Equipamiento agrícola', 'plant', 'maquinaria', .7],
    ['textil', 'Industria textil', 'manual', 'textil', 1.2],
    ['calzado', 'Calzado', 'manual', 'textil', .75],
    ['alimentacion', 'Industria alimentaria', 'manual', 'general', 4],
    ['bebidas', 'Bebidas elaboradas', 'plant', 'vinedo', 1.15],
    ['madera', 'Industria maderera', 'manual', 'bosque'],
    ['papel', 'Papel y cartón', 'plant', 'bosque', .9],
    ['muebles', 'Muebles', 'manual', 'general', .85],
    ['quimica', 'Industria química', 'specialist', 'quimica', 2],
    ['fertilizantes', 'Fertilizantes', 'plant', 'quimica', .45],
    ['plasticos', 'Plásticos y caucho', 'plant', 'quimica', 1.5],
    ['cemento', 'Cemento', 'plant', 'general', .8],
    ['ceramica', 'Cerámica', 'plant', 'ceramica', 1.35],
    ['vidrio', 'Vidrio', 'plant', 'ceramica', .65],
    ['electrodomesticos', 'Electrodomésticos', 'plant', 'maquinaria', .65],
    ['electronica', 'Electrónica convencional', 'specialist', 'electronica', 1.25],
    ['industria-defensa', 'Industria de defensa convencional', 'specialist', 'defensa', .75, 'defensa'],
    ['otros-manufacturados', 'Otras manufacturas y bienes de consumo', 'manual', 'general', 2.3],
  ]),
  ...sector('tecnologia', 'ciencia', [
    ['ia', 'Inteligencia artificial', 'research', 'digital', 1.2, 'ciencia', 65],
    ['robotica-automatizacion', 'Robótica y automatización industrial', 'engineering', 'maquinaria', 1.2, 'ciencia', 57],
    ['semiconductores', 'Semiconductores', 'research', 'electronica', .65, 'ciencia', 80],
    ['computacion-cuantica', 'Computación cuántica', 'research', 'investigacion', .4, 'ciencia', 85],
    ['aeronaves-avanzadas', 'Aeronáutica avanzada', 'engineering', 'aeroespacial', 1.5, 'ciencia', 60],
    ['espacio-satelites', 'Industria espacial y satélites', 'research', 'aeroespacial', .95, 'ciencia', 69],
    ['biotecnologia', 'Biotecnología', 'research', 'laboratorio', .9, 'ciencia', 62],
    ['farmacia-avanzada', 'Farmacéutica avanzada', 'research', 'laboratorio', 1.5, 'ciencia', 64],
    ['tecnologia-medica', 'Tecnología médica', 'engineering', 'laboratorio', 1.15, 'ciencia', 56],
    ['equipos-telecom', 'Equipos de telecomunicaciones avanzadas', 'engineering', 'electronica', 1, 'ciencia', 67],
    ['ciberseguridad', 'Ciberseguridad', 'engineering', 'digital', 1.35, 'ciencia', 54],
    ['software', 'Software y servicios informáticos', 'engineering', 'digital', 4, 'ciencia', 40],
    ['baterias', 'Baterías y almacenamiento', 'engineering', 'motor', .9, 'ciencia', 65],
    ['materiales-avanzados', 'Materiales avanzados y nanotecnología', 'research', 'investigacion', .9, 'ciencia', 73],
    ['tecnologia-defensa', 'Tecnología de defensa avanzada', 'engineering', 'defensa', .65, 'ciencia', 70],
    ['investigacion-cientifica', 'Investigación y desarrollo científico', 'research', 'general', 2, 'ciencia', 30],
  ]),
  ...sector('servicios', 'economia', [
    ['minorista', 'Comercio minorista presencial', 'retail', 'general', 9],
    ['mayorista', 'Comercio mayorista presencial', 'retail', 'general', 5],
    ['comercio-digital', 'Comercio exclusivamente digital', 'retail', 'digital', 2],
    ['servicios-turisticos', 'Agencias, guías y servicios turísticos', 'retail', 'turismo', 2.5],
    ['alojamiento', 'Alojamiento y hostelería', 'retail', 'turismo', 5.5],
    ['restauracion', 'Restauración', 'retail', 'general', 5.5],
    ['banca', 'Banca', 'professional', 'finanzas', 3],
    ['seguros', 'Seguros', 'professional', 'finanzas', 2.2],
    ['finanzas', 'Otros servicios financieros', 'professional', 'finanzas', 1],
    ['inmobiliarias', 'Servicios inmobiliarios', 'professional', 'general', 8],
    ['juridicos', 'Servicios jurídicos y contables', 'professional', 'general', 3.5],
    ['consultoria', 'Consultoría y servicios técnicos', 'professional', 'digital', 4],
    ['apoyo-administrativo', 'Apoyo administrativo y otros servicios a empresas', 'retail', 'general', 4.5],
    ['transporte-carretera', 'Transporte terrestre por carretera', 'transport', 'general', 4, 'transporte'],
    ['transporte-ferroviario', 'Transporte ferroviario', 'transport', 'logistica', 1.1, 'transporte'],
    ['transporte-aereo', 'Transporte aéreo', 'specialist', 'turismo', 2, 'transporte'],
    ['transporte-maritimo', 'Transporte marítimo', 'transport', 'mar', 1.6, 'transporte'],
    ['logistica', 'Logística, almacenamiento y servicios postales', 'transport', 'logistica', 4, 'transporte'],
    ['operadores-telecom', 'Operadores y servicios de telecomunicaciones', 'specialist', 'general', 2.8],
    ['medios-publicidad', 'Medios de comunicación y publicidad', 'professional', 'digital', 1.75, 'cultura'],
    ['cine-musica', 'Cine, audiovisual y música', 'professional', 'digital', 1.35, 'cultura'],
    ['videojuegos', 'Videojuegos y publicación interactiva', 'engineering', 'digital', .8, 'cultura'],
    ['ocio-deporte', 'Entretenimiento y deporte', 'retail', 'general', 2, 'cultura'],
    ['servicios-sanitarios', 'Servicios sanitarios y asistenciales', 'public', 'general', 8, 'sanidad'],
    ['servicios-educativos', 'Servicios educativos', 'public', 'general', 6.5, 'educacion'],
    ['administracion-publica', 'Administración pública', 'public', 'general', 8, 'hacienda'],
    ['otros-servicios', 'Otros servicios personales y colectivos', 'retail', 'general', 5],
  ]),
  ...sector('energia', 'industria', [
    ['petroleo', 'Extracción de petróleo', 'plant', 'hidrocarburos', .25],
    ['gas-natural', 'Extracción de gas natural', 'plant', 'hidrocarburos', .25],
    ['refino', 'Refino de petróleo', 'plant', 'refino', 2.7],
    ['termica-carbon', 'Generación térmica de carbón', 'plant', 'carbon', .45],
    ['termica-gas', 'Generación térmica de gas', 'plant', 'termica', 1.6],
    ['termica-petroleo', 'Generación térmica de petróleo', 'plant', 'isla', 1.1],
    ['nuclear', 'Generación nuclear', 'specialist', 'nuclear', 1.6],
    ['solar', 'Generación solar', 'specialist', 'solar', 1.4],
    ['eolica', 'Generación eólica', 'specialist', 'eolica', 1.5],
    ['hidroelectrica', 'Generación hidroeléctrica', 'specialist', 'hidraulica', 1],
    ['geotermica', 'Generación geotérmica', 'specialist', 'geotermica', .3],
    ['biomasa', 'Generación con biomasa', 'plant', 'bosque', .6],
    ['hidrogeno', 'Hidrógeno para usos energéticos', 'engineering', 'hidrogeno', .5, 'industria', 73],
    ['distribucion-energia', 'Suministro y otros servicios energéticos', 'plant', 'general', 3],
  ]),
  ...sector('construccion', 'transporte', [
    ['construccion-residencial', 'Construcción residencial', 'building', 'general', 4, 'vivienda'],
    ['construccion-comercial', 'Construcción comercial', 'building', 'general', 1.9],
    ['construccion-industrial', 'Construcción industrial', 'building', 'maquinaria', 1.8],
    ['obras-viarias', 'Obras viarias', 'building', 'general', 1.7],
    ['obras-ferroviarias', 'Obras ferroviarias', 'building', 'logistica'],
    ['obras-hidraulicas', 'Obras hidráulicas', 'building', 'hidraulica'],
    ['otras-obras', 'Otras obras públicas', 'building', 'general', 1.4],
  ]),
];

export const ACTIVITY_BY_ID: Readonly<Record<string, ActivityDefinition>> =
  Object.fromEntries(ACTIVITIES.map(activity => [activity.id, activity]));

export function activityReferenceParts(id: string) {
  const [first, second, extra] = id.split('/');
  if (extra !== undefined || !Object.hasOwn(ACTIVITY_BY_ID, second ?? first)) return;
  return { activityId: second ?? first, regionId: second ? first : undefined };
}

export function activityPotential(activity: ActivityDefinition, potentials: Record<string, number>): number {
  return activity.specialty === 'general' ? 1 : potentials[activity.specialty] ?? 0;
}
