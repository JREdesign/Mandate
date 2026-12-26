import type { CivicIssue } from '../types';
import type { LawDefinition, MeasureControl } from '../measures';
import { transportOpening, type TransportLawId } from './profiles';

type Entry = {
  id: TransportLawId;
  title: string;
  summary: string;
  control: Omit<MeasureControl, 'baseline' | 'proposal'> & { proposal: number };
  issue: CivicIssue;
  related: CivicIssue[];
  axis: number;
  groupEffects: Record<string, number>;
  dimension?: LawDefinition['dimension'];
  receipt?: true;
  obligation?: true;
};
const amount = (proposal: number, min: number, max: number, step: number, unit: string, effectUnit: number) =>
  ({ proposal, min, max, step, unit, effectUnit });
const options = (proposal: number, variants: string[]) => ({ ...amount(proposal, 0, variants.length - 1, 1, '', 1), variants });

const entries: Entry[] = [
  { id: 'radares', title: 'Dotación de radares', summary: 'Determina cuántos radares de velocidad debe tener el país, con sus costes de instalación y mantenimiento.',
    control: amount(2_250, 0, 6_000, 250, 'radares', 750), issue: 'seguridad', related: ['transporte-terrestre', 'fiscalidad'], axis: -18,
    groupEffects: { consumidores: -.4, transporte: -.45, verde: .3 }, obligation: true },
  { id: 'velocidad-ciudad', title: 'Límites de velocidad en ciudad', summary: 'Fija el límite de velocidad de referencia para las calles de un carril por sentido dentro de las ciudades.',
    control: amount(40, 20, 60, 5, 'km/h', 10), issue: 'seguridad', related: ['transporte-terrestre', 'medioambiente'], axis: 30,
    groupEffects: { verde: -.8, transporte: .4 }, dimension: 'social' },
  { id: 'velocidad-carretera', title: 'Límites de velocidad en carreteras', summary: 'Fija el límite de referencia de las carreteras convencionales.',
    control: amount(100, 60, 120, 5, 'km/h', 15), issue: 'transporte-terrestre', related: ['seguridad', 'medioambiente'], axis: 30,
    groupEffects: { verde: -.7, transporte: .65 }, dimension: 'social' },
  { id: 'velocidad-autovia', title: 'Límites de velocidad en autovías', summary: 'Establece el límite de velocidad de autovías y otras vías de alta capacidad. Si elige cero, no habrá un límite general.',
    control: { ...amount(110, 0, 150, 5, 'km/h', 20), minimumActive: 60, zeroEquivalent: 155 }, issue: 'transporte-terrestre', related: ['seguridad', 'medioambiente'], axis: 28,
    groupEffects: { verde: -.75, transporte: .60 }, dimension: 'social' },
  { id: 'edad-conduccion', title: 'Edad mínima de conducción', summary: 'Fija la edad mínima del permiso general. Modifica el acceso a la movilidad y el riesgo vial estimado.',
    control: amount(17, 16, 23, 1, 'años', 2), issue: 'jovenes', related: ['seguridad', 'transporte-terrestre'], axis: 28,
    groupEffects: { consumidores: -.5, familias: .35 }, dimension: 'social' },
  { id: 'alcoholemia', title: 'Límite de alcoholemia', summary: 'Fija la tasa general de alcohol en sangre. La eficacia depende de la supervisión vial.',
    control: amount(.3, 0, .8, .05, 'g/L', .2), issue: 'seguridad', related: ['alcohol', 'sanidad'], axis: 26,
    groupEffects: { transporte: -.5, consumidores: -.25 }, dimension: 'social' },
  { id: 'itv', title: 'Periodicidad de la ITV', summary: 'Determina el intervalo entre inspecciones técnicas periódicas de los vehículos. Si elige cero, deja de existir la obligación general.',
    control: { ...amount(12, 0, 60, 6, 'meses', 12), zeroEquivalent: 72 }, issue: 'seguridad', related: ['medioambiente', 'poder-adquisitivo'], axis: 28,
    groupEffects: { consumidores: .45, transporte: .35, verde: -.6 } },
  { id: 'autonomos', title: 'Vehículos autónomos', summary: 'Autoriza pruebas o explotación bajo supervisión. El uso depende de la tecnología y la capacidad de modernización.',
    control: options(2, ['Sin autorización', 'Pruebas supervisadas', 'Explotación regulada']), issue: 'robotizacion-etica', related: ['transporte', 'seguridad'],
    axis: 42, groupEffects: { empresas: .7, trabajo: -.5, transporte: -.25 } },
  { id: 'circulacion-ambiental', title: 'Restricciones ambientales a la circulación', summary: 'Delimita el acceso de vehículos más contaminantes y afecta al combustible empleado y a la distribución.',
    control: options(2, ['Sin régimen específico', 'Zonas de bajas emisiones', 'Zonas y restricciones reforzadas']), issue: 'medioambiente', related: ['transporte', 'industria'],
    axis: -56, groupEffects: { verde: 1, transporte: -.62, pymes: -.45 } },
  { id: 'transporte-mercancias', title: 'Condiciones del transporte de mercancías', summary: 'Determina qué grado de exigencia tendrán los requisitos de acceso y circulación para el transporte de mercancías.',
    control: options(2, ['Requisitos básicos', 'Acceso regulado', 'Restricciones reforzadas']), issue: 'transporte-terrestre', related: ['industria', 'seguridad'],
    axis: -35, groupEffects: { transporte: -.7, empresas: -.5, verde: .4 } },
  { id: 'operadores-transporte', title: 'Acceso de operadores privados', summary: 'Establece el grado de apertura a operadores privados y su contribución a la oferta de transporte.',
    control: options(2, ['Reserva pública', 'Concesiones reguladas', 'Acceso abierto']), issue: 'transporte', related: ['empresas', 'sector-publico'],
    axis: 64, groupEffects: { empresas: 1, pymes: .55, trabajo: -.65 } },
  { id: 'peajes', title: 'Cuota por kilómetro de los peajes', summary: 'Establece cuánto se cobra por kilómetro en los tramos de peaje público. Si elige cero, deja de cobrarse el peaje.',
    control: amount(.03, 0, .30, .01, '€/km', .05), issue: 'fiscalidad', related: ['transporte-terrestre', 'poder-adquisitivo'],
    axis: 38, groupEffects: { transporte: -1, consumidores: -.85, verde: .35 }, receipt: true },
  { id: 'matriculacion', title: 'Impuesto de matriculación', summary: 'Determina qué porcentaje del valor de los vehículos nuevos sujetos a este impuesto se debe pagar al matricularlos.',
    control: amount(5, 0, 20, 1, '%', 4), issue: 'fiscalidad', related: ['automovilismo', 'poder-adquisitivo'],
    axis: -30, groupEffects: { consumidores: -.8, empresas: -.5, verde: .42 }, receipt: true },
  { id: 'circulacion', title: 'Impuesto de circulación', summary: 'Fija la cuota anual efectiva por vehículo sujeto al impuesto.',
    control: amount(125, 0, 500, 5, '€/año', 75), issue: 'fiscalidad', related: ['transporte-terrestre', 'poder-adquisitivo'],
    axis: -30, groupEffects: { consumidores: -.75, transporte: -.6, verde: .35 }, receipt: true },
  { id: 'tarifa-transporte', title: 'Régimen de tarifas del transporte público', summary: 'Establece el régimen tarifario del transporte público y la compensación que debe pagar el Estado. La capacidad del servicio depende de los recursos presupuestarios que reciba.',
    control: options(0, ['Gratuidad', 'Tarifa subvencionada', 'Tarifa ordinaria']), issue: 'transporte', related: ['poder-adquisitivo', 'fiscalidad'],
    axis: 57, groupEffects: { consumidores: -.95, trabajo: -.8, transporte: .35 }, obligation: true },
];

export const TRANSPORT_LAWS: LawDefinition[] = entries.map(({ id, title, summary, control, issue, related, axis, groupEffects,
  dimension = 'economica', receipt, obligation }) => ({
  id, policyId: id, ministry: 'transporte', title, summary, issue, relatedIssues: related, axis, dimension, groupEffects,
  debate: ['Respalda la regulación propuesta.', 'Cuestiona el coste o los efectos de la propuesta.'],
  control: { ...control, baseline: transportOpening('724', id) },
  affectsRevenue: receipt, parliamentaryReservation: obligation, budget: 0, growth: 0, inflation: 0, stability: 0,
}));
