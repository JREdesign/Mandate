import type { CivicState } from './types';

type Performance = CivicState['performance'];
type Metric = keyof Performance;
type IssueProfile = readonly [name: string, concern: number, signals?: Partial<Record<Metric, number>>];

// Scenario values and sensitivities are simulation parameters. Signals use existing national indicators.
const PROFILES = {
  'pena-de-muerte': ['Abolición de la pena de muerte', 12],
  aborto: ['Aborto', 34],
  'adopcion-homoparental': ['Adopción homoparental', 25],
  aeronautica: ['Aeronáutica', 14],
  agricultura: ['Agricultura (política)', 31, { inflation: 1.6 }],
  alcohol: ['Alcohol', 19],
  animales: ['Animales', 26],
  antiterrorismo: ['Antiterrorismo (política)', 28, { stability: -.35 }],
  'armas-de-fuego': ['Armas de fuego', 19],
  arquitectura: ['Arquitectura', 16],
  automovilismo: ['Automovilismo', 13],
  cine: ['Cine', 20],
  cannabis: ['Consumo de cannabis', 23],
  cultura: ['Cultura', 28],
  danza: ['Danza', 10],
  defensa: ['Defensa nacional', 31, { stability: -.25 }],
  deporte: ['Deporte', 24],
  'derechos-mujer': ['Derechos de la mujer', 38],
  libertades: ['Derechos Humanos', 35],
  'derechos-lgtb': ['Derechos LGTB', 29],
  digital: ['Digital', 30],
  discapacidad: ['Discapacitados', 27],
  educacion: ['Educación', 43],
  empleo: ['Empleo', 57, { gdpGrowth: -6, unemployment: 1.9 }],
  empresas: ['Empresas', 35, { gdpGrowth: -3 }],
  energia: ['Energía (política)', 43, { inflation: 4.5, supplyDifficulty: 1.05 }],
  eutanasia: ['Eutanasia', 20],
  familia: ['Familia', 33],
  'fisica-quimica': ['Física/Química', 13],
  futbol: ['Fútbol', 24],
  genetica: ['Genética', 14],
  humanitario: ['Humanitario', 27],
  'ia-etica': ['IA Ética', 28],
  'independencia-energetica': ['Independencia energética', 30, { inflation: 1.3, energyDependencyShift: .65 }],
  industria: ['Industria (política)', 32, { gdpGrowth: -3.2, supplyDifficulty: .48 }],
  'inmigracion-controlada': ['Inmigración controlada', 39],
  integracion: ['Integración/antirracismo', 31],
  investigacion: ['Investigación', 29],
  'investigacion-espacial': ['Investigación espacial', 14],
  justicia: ['Justicia', 37, { stability: -.4 }],
  jovenes: ['Jóvenes', 36],
  laicismo: ['Laicismo', 20],
  religion: ['Libertad religiosa', 24],
  literatura: ['Literatura', 14],
  cancer: ['Lucha contra el cáncer', 35],
  sida: ['Lucha contra el SIDA', 22],
  tabaco: ['Lucha contra el tabaco', 23],
  'lucha-sectas': ['Lucha contra las sectas', 15],
  medioambiente: ['Medioambiente (política)', 40, { environmentalShift: .86 }],
  medios: ['Medios de comunicación', 32],
  meteorologia: ['Meteorología', 15],
  'musica-clasica': ['Música clásica', 11],
  'musica-variada': ['Música variada', 17],
  'personas-ancianas': ['Personas ancianas', 32],
  pesca: ['Pesca (política)', 22],
  pintura: ['Pintura', 11],
  'poder-adquisitivo': ['Poder adquisitivo', 53, { inflation: 5, gdpGrowth: -2 }],
  exteriores: ['Política extranjera', 32],
  infancia: ['Protección de la infancia', 35],
  'renta-universal': ['Renta universal', 25, { gdpGrowth: -1.5 }],
  privacidad: ['Respeto de la vida privada', 31],
  'restriccion-armas': ['Restricción de las armas', 19],
  'retirada-tropas': ['Retirada de tropas extranjeras', 17],
  'robotizacion-etica': ['Robotización ética', 21],
  rock: ['Rock', 14],
  sanidad: ['Salud', 56],
  'sector-publico': ['Sector público', 34, { debtRatio: .18 }],
  seguridad: ['Seguridad', 45, { stability: -.8 }],
  'servicio-nacional': ['Servicio nacional', 18],
  social: ['Social', 37],
  teatro: ['Teatro', 13],
  tenis: ['Tenis', 12],
  transporte: ['Transporte (política)', 36],
  'transporte-aereo': ['Transporte aéreo', 20],
  'transporte-ferroviario': ['Transporte ferroviario', 29],
  'transporte-terrestre': ['Transporte terrestre', 26],
  turismo: ['Turismo', 29, { gdpGrowth: -1.6 }],
  'union-europea': ['Unión Europea', 30],
  'valores-conservadores': ['Valores conservadores', 27],
  videojuegos: ['Videojuegos', 17],
  vivienda: ['Vivienda (política)', 61, { inflation: 2.4 }],
  fiscalidad: ['Impuestos', 45, { debtRatio: .22 }],
  pensiones: ['Pensiones', 49, { inflation: 2.5, debtRatio: .1 }],
} satisfies Record<string, IssueProfile>;

export type CivicIssue = keyof typeof PROFILES;
export const CIVIC_ISSUES = Object.keys(PROFILES) as CivicIssue[];
export const ISSUES = Object.fromEntries(CIVIC_ISSUES.map(issue => [issue, PROFILES[issue][0]])) as Record<CivicIssue, string>;

const REFERENCE = { inflation: 2.5, gdpGrowth: 2.6, stability: 75, debtRatio: 90, unemployment: 10,
  supplyDifficulty: 0, energyDependencyShift: 0, environmentalShift: 0 } satisfies Required<Performance>;

export function issueContextPressure(issue: CivicIssue, performance: Performance): number {
  const [, , signals] = PROFILES[issue] as IssueProfile;
  return Object.entries(signals ?? {}).reduce((total, [metric, sensitivity]) =>
    total + ((performance[metric as Metric] ?? REFERENCE[metric as Metric]) - REFERENCE[metric as Metric]) * sensitivity, 0);
}

export function issueBaseline(issue: CivicIssue, performance: Performance): number {
  return PROFILES[issue][1] + issueContextPressure(issue, performance);
}
