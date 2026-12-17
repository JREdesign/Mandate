import type { CivicIssue } from '../types';

// The share of the existing service envelope and the pool of shared staff are
// allocated once. The figures describe functional capacity, not new corps.
export const INTERIOR_AREAS = [
  ['presidencia', 'Seguridad del presidente', 2, 'seguridad'],
  ['publica', 'Seguridad pública', 20, 'seguridad'],
  ['carretera', 'Policía de carretera', 8, 'seguridad'],
  ['investigacion', 'Investigación criminal', 9, 'seguridad'],
  ['ciberseguridad', 'Policía de ciberseguridad', 4, 'digital'],
  ['estupefacientes', 'Escuadrón de estupefacientes', 4, 'sanidad'],
  ['asuntos-internos', 'Asuntos internos', 3, 'justicia'],
  ['local', 'Policías locales', 9, 'seguridad'],
  ['antivicio', 'Escuadrón antivicio', 2, 'seguridad'],
  ['institucional', 'Seguridad institucional', 3, 'libertades'],
  ['migratoria', 'Policía migratoria', 4, 'integracion'],
  ['fronteras', 'Vigilancia de fronteras y guardacostas', 6, 'inmigracion-controlada'],
  ['financiera', 'Policía económica y financiera', 5, 'fiscalidad'],
  ['violencia-sexual', 'Lucha contra la violencia sexual', 4, 'derechos-mujer'],
  ['menores', 'Protección de menores frente al abuso sexual', 3, 'infancia'],
  ['bomberos', 'Bomberos', 8, 'seguridad'],
  ['proteccion', 'Protección Civil', 3, 'seguridad'],
  ['112', 'Servicios de emergencias 112', 3, 'seguridad'],
] as const satisfies readonly (readonly [string, string, number, CivicIssue])[];

export type InteriorArea = typeof INTERIOR_AREAS[number][0];
export type InteriorLevels = Partial<Record<InteriorArea, number>>;
export const INTERIOR_BY_AREA = Object.fromEntries(INTERIOR_AREAS.map(row => [row[0], row])) as Record<InteriorArea, typeof INTERIOR_AREAS[number]>;
export const INTERIOR_AREA_WEIGHT = INTERIOR_AREAS.reduce((sum, [, , weight]) => sum + weight, 0);

export const INTERIOR_INFRASTRUCTURES = {
  comisarias: { name: 'Comisarías de policía', unit: 'unidades', cost: 5.2, work: 160, maintenance: .024, operation: .014 },
  parques: { name: 'Estaciones de bomberos', unit: 'unidades', cost: 8.4, work: 235, maintenance: .028, operation: .018 },
  centrales: { name: 'Centrales de emergencias', unit: 'unidades', cost: 17, work: 410, maintenance: .026, operation: .022 },
} as const;
export type InteriorInventoryId = keyof typeof INTERIOR_INFRASTRUCTURES;
export const interiorInventoryIds = Object.keys(INTERIOR_INFRASTRUCTURES) as InteriorInventoryId[];

export const CRIME_CATEGORIES = {
  violentos: 'Violentos', patrimonio: 'Contra la propiedad', sexuales: 'Sexuales',
  economicos: 'Económicos', digitales: 'Ciberdelitos', drogas: 'Estupefacientes',
} as const;
export type CrimeCategory = keyof typeof CRIME_CATEGORIES;
export const crimeCategories = Object.keys(CRIME_CATEGORIES) as CrimeCategory[];

export const DRUG_REGIMES = ['Prohibición', 'Despenalización del consumo', 'Mercado regulado'] as const;
export const SUBSTANCES = {
  cannabis: { name: 'Cannabis', prevalence: .126, risk: .11, retail: 19, illicitShare: .83 },
  cocaina: { name: 'Cocaína', prevalence: .025, risk: .22, retail: 49, illicitShare: .90 },
  heroina: { name: 'Heroína', prevalence: .001, risk: .51, retail: 64, illicitShare: .95 },
  mdma: { name: 'MDMA', prevalence: .010, risk: .075, retail: 14, illicitShare: .82 },
  lsd: { name: 'LSD', prevalence: .003, risk: .04, retail: 7, illicitShare: .78 },
  metanfetamina: { name: 'Metanfetamina', prevalence: .002, risk: .35, retail: 44, illicitShare: .91 },
  psilocibios: { name: 'Hongos psilocibios', prevalence: .004, risk: .025, retail: 8, illicitShare: .70 },
} as const;
export type SubstanceId = keyof typeof SUBSTANCES;
export const substanceIds = Object.keys(SUBSTANCES) as SubstanceId[];

const SPAIN = {
  openingLaws: {
    'plantilla-policia': 100, vigilancia: 0, 'controles-identidad': 1, 'camaras-publicas': 45_000,
    'seguridad-ciudadana': 1, 'armas-civiles': 1, manifestaciones: 1, prostitucion: 3,
    'acceso-internet': 0, 'juegos-azar': 1, extranjeria: 1, asilo: 1, regularizacion: 1, nacionalidad: 1,
  } as Record<string, number>,
  openingDrugRegimes: [1, 1, 1, 1, 1, 1, 1],
  officers: 185_000, monthlyPayUSD: 2850, academyMonthly: 2300, trainingMonths: 3,
  cameras: 45_000, cameraUnitUSD: 7000, cameraUpkeepUSD: 490, installationMonthly: 1400,
  infrastructure: { comisarias: 1700, parques: 820, centrales: 21 },
  foreignShare: .14, irregularStockShare: .073, irregularArrivalShare: .045,
  foreignArrivalShare: .888, foreignDepartureShare: .792, asylumShare: .115, feeUSD: 48, drugLicenseShare: .025,
  // Opening known cases per 100,000 per year, mutually exclusive model categories.
  recorded: { violentos: 420, patrimonio: 3440, sexuales: 43, economicos: 190, digitales: 900, drogas: 57 },
  registration: { violentos: .62, patrimonio: .58, sexuales: .26, economicos: .45, digitales: .59, drogas: .46 },
  regionalRate: {
    'ES-ISLAS_BALEARES': 1.36, 'ES-CATALUNA': 1.21, 'ES-COMUNIDAD_DE_MADRI': 1.09,
    'ES-COMUNIDAD_VALENCIA': 1.07, 'ES-NAVARRA': 1.04, 'ES-ISLAS_CANARIAS': .97,
    'ES-PAIS_VASCO': .97, 'ES-ANDALUCIA': .96, 'ES-REGION_DE_MURCIA': .93, 'ES-CANTABRIA': .86,
    'ES-ARAGON': .82, 'ES-CASTILLA_LA_MANCHA': .82, 'ES-CASTILLA_Y_LEON': .80, 'ES-LA_RIOJA': .73,
    'ES-PRINCIPADO_DE_ASTU': .71, 'ES-GALICIA': .70, 'ES-EXTREMADURA': .69, 'ES-CE': .85, 'ES-ML': .98,
  } as Record<string, number>,
  openingSafety: 68, openingTrust: 64,
};

const interiorProfiles: Partial<Record<string, typeof SPAIN>> = { '724': SPAIN };
export function interiorProfile(nationId?: string) {
  return nationId ? interiorProfiles[nationId] : undefined;
}

export const interiorOpening = (nationId: string | undefined, id: string) => interiorProfile(nationId)?.openingLaws[id];
