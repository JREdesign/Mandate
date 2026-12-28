import type { CivicIssue, ContactTrait } from './types';
import { MEASURES, type LawDefinition } from './measures';
import { TRANSPORT_LAWS } from './transport/laws';
import { INTERIOR_LAWS } from './interior/laws';
import { JUSTICE_LAWS } from './justice/laws';
import { FOREIGN_LAWS } from './diplomacy/laws';
import { PRESIDENTIAL_REMUNERATION_LAW } from './finance/remunerationLaw';
export { GROUP_BY_ID, SOCIAL_GROUPS, ORGANIZATION_CATEGORIES } from './organizations';
export type { SocialGroup } from './organizations';
export type { LawDefinition } from './measures';

export { CIVIC_ISSUES, ISSUES } from './issues';

interface LegacyLaw {
  id: string;
  issue: CivicIssue;
  relatedIssues?: readonly CivicIssue[];
  title: string;
  summary: string;
  debate: [inFavor: string, against: string];
  axis: number;
  /** Net public revenue per month, in billions. Other effects are changes in percentage points. */
  budget: number;
  affectsRevenue?: true;
  growth: number;
  inflation: number;
  stability: number;
}

const LEGACY_LAWS: LegacyLaw[] = [
  { id: 'alquiler-publico', issue: 'vivienda', relatedIssues: ['jovenes', 'poder-adquisitivo'], title: 'Parque público de alquiler',
    summary: 'Comprar viviendas y rehabilitarlas para ofrecer alquileres según la renta del hogar.',
    debate: ['Respalda que el alquiler se ajuste a los ingresos.', 'Prefiere incentivos para incorporar vivienda privada.'],
    axis: -58, budget: -0.8, growth: 0.1, inflation: -0.2, stability: 2 },
  { id: 'alquiler-privado', issue: 'vivienda', relatedIssues: ['poder-adquisitivo'], affectsRevenue: true, title: 'Incentivos al alquiler privado',
    summary: 'Deducir parte del impuesto a los propietarios que incorporen viviendas vacías al mercado.',
    debate: ['Espera que la deducción saque pisos vacíos al mercado.', 'Reclama alquileres asequibles a cambio de la deducción.'],
    axis: 38, budget: -0.4, growth: 0.2, inflation: -0.1, stability: 0 },
  { id: 'convenios', issue: 'empleo', relatedIssues: ['poder-adquisitivo'], title: 'Garantía salarial por convenio',
    summary: 'Extender los salarios pactados por sector a las empresas subcontratadas.',
    debate: ['Defiende el mismo salario por el mismo trabajo.', 'Teme que suban los costes de contratación.'],
    axis: -64, budget: -0.2, growth: -0.1, inflation: 0.2, stability: 2 },
  { id: 'cotizaciones', issue: 'empleo', relatedIssues: ['empresas', 'social'], affectsRevenue: true, title: 'Rebaja de cotizaciones empresariales',
    summary: 'Reducir las cotizaciones a cargo de las empresas en las nuevas contrataciones.',
    debate: ['Espera que cueste menos crear empleo.', 'Le preocupa la financiación de la Seguridad Social.'],
    axis: 48, budget: -0.6, growth: 0.3, inflation: 0, stability: -1 },
  { id: 'rentas-altas', issue: 'fiscalidad', relatedIssues: ['poder-adquisitivo'], affectsRevenue: true, title: 'Recargo sobre las rentas altas',
    summary: 'Introducir un tramo adicional de IRPF para financiar los servicios públicos.',
    debate: ['Prioriza los ingresos para servicios públicos.', 'Considera excesivo el nuevo tramo impositivo.'],
    axis: -72, budget: 1.1, growth: -0.2, inflation: -0.1, stability: 1 },
  { id: 'rebaja-sociedades', issue: 'fiscalidad', relatedIssues: ['empresas'], affectsRevenue: true, title: 'Rebaja del impuesto de sociedades',
    summary: 'Bajar el tipo general para que las empresas retengan más beneficios y puedan reinvertirlos.',
    debate: ['Quiere más margen para reinvertir beneficios.', 'Cuestiona el coste de la rebaja para el Tesoro.'],
    axis: 66, budget: -1.0, growth: 0.4, inflation: 0.1, stability: -1 },
  { id: 'comunidades-solares', issue: 'energia', relatedIssues: ['medioambiente', 'independencia-energetica'], title: 'Comunidades solares de barrio',
    summary: 'Cofinanciar instalaciones de autoconsumo compartido en tejados de viviendas y comercios.',
    debate: ['Valora el ahorro del autoconsumo compartido.', 'Preferiría dedicar las ayudas al suministro industrial.'],
    axis: -37, budget: -0.5, growth: 0.1, inflation: -0.2, stability: 1 },
  { id: 'licencias-gas', issue: 'energia', relatedIssues: ['medioambiente'], affectsRevenue: true, title: 'Ampliación de licencias de gas',
    summary: 'Ampliar las concesiones de generación con gas y cobrar un canon por su explotación.',
    debate: ['Da prioridad a la continuidad del suministro.', 'Rechaza prolongar la dependencia de combustibles fósiles.'],
    axis: 56, budget: 0.4, growth: 0.2, inflation: -0.1, stability: -1 },
  { id: 'escuela-laica', issue: 'educacion', relatedIssues: ['laicismo', 'religion'], title: 'Escuela pública laica',
    summary: 'Sustituir la enseñanza confesional del horario lectivo público por una asignatura común de ética.',
    debate: ['Defiende una enseñanza común al margen del credo.', 'Quiere conservar la enseñanza confesional en horario lectivo.'],
    axis: -53, budget: -0.1, growth: 0, inflation: 0, stability: 1 },
  { id: 'conciertos', issue: 'educacion', relatedIssues: ['familia'], title: 'Ampliación de conciertos educativos',
    summary: 'Financiar nuevas plazas concertadas en centros de iniciativa social y confesional.',
    debate: ['Valora que las familias puedan elegir centro.', 'Pide que el dinero se destine a plazas públicas.'],
    axis: 49, budget: -0.3, growth: 0, inflation: 0, stability: 1 },
  { id: 'pension-ipc', issue: 'pensiones', relatedIssues: ['personas-ancianas', 'poder-adquisitivo'], title: 'Pensiones ligadas al coste de vida',
    summary: 'Actualizar las pensiones mínimas según la subida de los precios de consumo.',
    debate: ['Defiende el poder adquisitivo de los pensionistas.', 'Le preocupa comprometer gasto con cada subida de precios.'],
    axis: -41, budget: -0.7, growth: 0.1, inflation: 0.1, stability: 2 },
  { id: 'planes-ahorro', issue: 'pensiones', relatedIssues: ['personas-ancianas'], affectsRevenue: true, title: 'Incentivos al ahorro para la jubilación',
    summary: 'Ampliar la deducción por aportaciones a planes de pensiones complementarios.',
    debate: ['Defiende el ahorro complementario con ventajas fiscales.', 'Señala que muchos hogares apenas pueden ahorrar.'],
    axis: 43, budget: -0.3, growth: 0.1, inflation: 0, stability: 0 },
];

const LEGACY_MINISTRIES: Partial<Record<CivicIssue, LawDefinition['ministry']>> = {
  vivienda: 'vivienda', empleo: 'trabajo', fiscalidad: 'hacienda',
  energia: 'medio-ambiente', educacion: 'educacion', pensiones: 'asuntos-sociales',
};

export const LAWS: LawDefinition[] = [...MEASURES, PRESIDENTIAL_REMUNERATION_LAW, ...TRANSPORT_LAWS, ...INTERIOR_LAWS, ...JUSTICE_LAWS, ...FOREIGN_LAWS, ...LEGACY_LAWS.map(law => {
  const ministry = LEGACY_MINISTRIES[law.issue]!;
  return { ...law, ministry, policyId: law.issue, dimension: 'economica' as const, legacy: true };
})];
export const LAW_BY_ID: Record<string, LawDefinition> = Object.fromEntries(LAWS.map(law => [law.id, law]));

export function lawIssueWeights(law: LawDefinition): Array<[issue: CivicIssue, weight: number]> {
  const related = [...new Set(law.relatedIssues)].filter(issue => issue !== law.issue);
  if (!related.length) return [[law.issue, 1]];
  return [[law.issue, .7], ...related.map((issue): [CivicIssue, number] => [issue, .3 / related.length])];
}

export const TRAITS: Record<ContactTrait, string> = {
  pragmatismo: 'Busca acuerdos concretos',
  conviccion: 'Defiende sus principios',
  orgullo: 'Valora el reconocimiento',
  dialogo: 'Prefiere el diálogo',
};

export function axisLabel(axis: number): string {
  if (axis <= -50) return 'Izquierda';
  if (axis < -15) return 'Centroizquierda';
  if (axis >= 50) return 'Derecha';
  return axis > 15 ? 'Centroderecha' : 'Centro';
}

export function stanceLabel(score: number): string {
  if (score >= 18) return 'A favor';
  return score <= -18 ? 'En contra' : 'Sin decidir';
}
