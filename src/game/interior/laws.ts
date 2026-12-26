import type { LawDefinition, MeasureControl } from '../measures';
import type { CivicIssue } from '../types';
import { DRUG_REGIMES, interiorOpening, interiorProfile, SUBSTANCES, substanceIds } from './profile';

function options(variants: string[], proposal = 2): MeasureControl {
  return { variants, baseline: 1, min: 0, max: variants.length - 1, step: 1, proposal, unit: '', effectUnit: 1 };
}
const modes = ['Limitados a indicios', 'Selectivos con supervisión', 'Intensivos y generalizados'];
function ordinary(id: string, title: string, summary: string, issue: CivicIssue, axis: number,
  control: MeasureControl, groupEffects: Record<string, number>, relatedIssues: CivicIssue[] = []): LawDefinition {
  return {
    id, policyId: id, ministry: 'interior', title, summary, issue, axis, control: { ...control, baseline: interiorOpening('724', id) ?? control.baseline },
    relatedIssues, dimension: 'social', groupEffects, parliamentaryReservation: true,
    debate: ['Valora el alcance de la medida.', 'Cuestiona sus consecuencias.'], budget: 0, growth: 0, inflation: 0, stability: 0,
  };
}

export const INTERIOR_PUBLIC_ORDER: LawDefinition[] = [
  { ...ordinary('controles-identidad', 'Controles de identidad', 'Fija la intensidad de las identificaciones en la vía pública. Controles más intensivos aumentan la detección pero pueden reducir la confianza ciudadana.',
    'seguridad', 46, options(modes), { derechos: -.85, 'victimas-seguridad': .36 }, ['privacidad', 'justicia']), administrative: true },
  { ...ordinary('camaras-publicas', 'Objetivo de cámaras', 'Fija el objetivo nacional de cámaras policiales en espacios públicos. Su instalación, mantenimiento y soporte técnico dependen del presupuesto.',
    'seguridad', 38, { min: 0, max: 180_000, step: 100, baseline: 45_000, proposal: 50_000, unit: 'cámaras', effectUnit: 5000 },
    { derechos: -.7, 'victimas-seguridad': .35 }, ['privacidad']), administrative: true },
  ordinary('seguridad-ciudadana', 'Ley de seguridad ciudadana', 'Determina en qué medida debe priorizar la policía la prevención y la mediación, qué facultades puede ejercer al intervenir y qué garantías tienen los ciudadanos.',
    'seguridad', 65, options(['Prevención y mediación', 'Intervención proporcionada', 'Facultades reforzadas']), { derechos: -.7, 'victimas-seguridad': .45 }, ['libertades']),
  ordinary('armas-civiles', 'Regulación de armas de uso civil', 'Establece los requisitos y restricciones para la posesión civil de armas de fuego.',
    'restriccion-armas', -47, options(['Licencia amplia', 'Licencia condicionada', 'Acceso restringido']), { derechos: .24, veteranos: -.55, 'victimas-seguridad': .55 }, ['seguridad']),
  ordinary('manifestaciones', 'Regulación de manifestaciones', 'Define el trámite administrativo para convocar concentraciones y reuniones públicas.',
    'libertades', 73, options(['Comunicación voluntaria', 'Comunicación previa', 'Autorización previa']), { derechos: -1, funcionarios: -.35 }, ['seguridad']),
];

const drugLaw = ordinary('estupefacientes', 'Ley de estupefacientes',
  'Regula cada sustancia por separado. Despenalizar el consumo mantiene prohibida la venta; el mercado regulado queda sujeto a licencia y recauda tasas.',
  'sanidad', -32, options([...DRUG_REGIMES]), { sanitarios: .35, derechos: .5, familias: -.6, 'fuerzas-seguridad': -.35 }, ['seguridad', 'libertades']);
export const DRUG_LAW: LawDefinition = {
  ...drugLaw, control: undefined,
  provisions: substanceIds.map((id, i) => ({
    id, label: SUBSTANCES[id].name, options: DRUG_REGIMES, baseline: interiorProfile('724')!.openingDrugRegimes[i],
    weight: Math.sqrt(SUBSTANCES[id].prevalence) * (1 + SUBSTANCES[id].risk),
  })),
};

export const INTERIOR_SOCIAL_LAWS = [
  ordinary('prostitucion', 'Regulación de la prostitución', 'Regula el marco legal del ejercicio voluntario. La explotación y la trata se persiguen bajo cualquier opción.',
    'derechos-mujer', -23, options(['Prohibición', 'Modelo abolicionista', 'Mercado regulado', 'Despenalización del ejercicio voluntario'], 2),
    { igualdad: -.42, derechos: .64, familias: -.62 }, ['seguridad', 'libertades']),
  ordinary('acceso-internet', 'Regulación del acceso a Internet', 'Fija el grado de apertura de la red y los límites para imponer bloqueos o restricciones de acceso.',
    'digital', 70, options(['Acceso abierto', 'Restricciones individualizadas', 'Bloqueo generalizado'], 1), { digital: -1, derechos: -.85, empresas: -.5 }, ['privacidad', 'libertades']),
  DRUG_LAW,
  ordinary('juegos-azar', 'Juego y apuestas', 'Regula la oferta de juegos de azar, licencias y límites de protección al jugador.',
    'sanidad', 16, options(['Acceso amplio', 'Licencias y límites', 'Restricciones severas']), { familias: .65, sanitarios: .40, pymes: -.34 }, ['seguridad']),
];

export const INTERIOR_MIGRATION_LAWS = [
  ordinary('extranjeria', 'Ley de extranjería', 'Define las condiciones legales de entrada y residencia regular, dentro de la libertad de circulación vigente.',
    'inmigracion-controlada', 58, options(['Facilitación de entrada y residencia', 'Permisos con requisitos', 'Criterios restrictivos']), { migrantes: -.9, empresas: -.3, derechos: -.44 }, ['integracion']),
  ordinary('asilo', 'Derecho de asilo', 'Determina qué solicitudes de asilo pueden admitirse y recibir protección. El tiempo que se tarda en resolverlas depende de los recursos disponibles en Policía migratoria, dentro de Presupuestos.',
    'humanitario', -50, options(['Acceso restringido', 'Protección ordinaria', 'Protección ampliada']), { migrantes: .8, derechos: .7 }, ['integracion']),
  ordinary('regularizacion', 'Regularización administrativa', 'Determina qué vías permiten regularizar su situación a personas extranjeras que ya residen en el país.',
    'integracion', -49, options(['Casos excepcionales', 'Vías individuales', 'Programa extraordinario']), { migrantes: 1, trabajo: .38, derechos: .7 }, ['inmigracion-controlada']),
  ordinary('nacionalidad', 'Adquisición de nacionalidad', 'Fija los requisitos de residencia y vinculación para acceder a la nacionalidad.',
    'integracion', 49, options(['Requisitos abreviados', 'Residencia y vinculación', 'Requisitos reforzados'], 0), { migrantes: -.9, derechos: -.5 }, ['libertades']),
];

export const EMERGENCY_EXTENSION = 'prorroga-emergencia';
export const INTERIOR_LAWS = [...INTERIOR_PUBLIC_ORDER, ...INTERIOR_SOCIAL_LAWS, ...INTERIOR_MIGRATION_LAWS,
  ordinary(EMERGENCY_EXTENSION, 'Prórroga del estado de emergencia', 'Solicita autorización para mantener durante otros 15 días las medidas especiales de coordinación por una emergencia grave que sigue activa.',
    'seguridad', 41, { min: 0, max: 1, baseline: 0, proposal: 1, step: 1, unit: '', effectUnit: 1, variants: ['Sin prórroga', 'Prórroga de 15 días'] },
    { derechos: -.75, 'bomberos-emergencias': .44 }, ['libertades'])];
