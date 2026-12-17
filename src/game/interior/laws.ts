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
  { ...ordinary('controles-identidad', 'Controles de identidad', 'Determina la intensidad operativa de las identificaciones y su supervisión.',
    'seguridad', 46, options(modes), { derechos: -.85, 'victimas-seguridad': .36 }, ['privacidad', 'justicia']), administrative: true },
  { ...ordinary('camaras-publicas', 'Objetivo de cámaras', 'Fija el objetivo nacional de cámaras en espacios públicos. Su instalación y operación requieren recursos.',
    'seguridad', 38, { min: 0, max: 180_000, step: 100, baseline: 45_000, proposal: 50_000, unit: 'cámaras', effectUnit: 5000 },
    { derechos: -.7, 'victimas-seguridad': .35 }, ['privacidad']), administrative: true },
  ordinary('seguridad-ciudadana', 'Ley de seguridad ciudadana', 'Regula la prioridad preventiva, las potestades de intervención y sus garantías.',
    'seguridad', 65, options(['Prevención y mediación', 'Intervención proporcionada', 'Facultades reforzadas']), { derechos: -.7, 'victimas-seguridad': .45 }, ['libertades']),
  ordinary('armas-civiles', 'Regulación de armas de uso civil', 'Determina el marco de las licencias y las restricciones para la posesión civil.',
    'restriccion-armas', -47, options(['Licencia amplia', 'Licencia condicionada', 'Acceso restringido']), { derechos: .24, veteranos: -.55, 'victimas-seguridad': .55 }, ['seguridad']),
  ordinary('manifestaciones', 'Regulación de manifestaciones', 'Establece el procedimiento administrativo aplicable a las reuniones públicas.',
    'libertades', 73, options(['Comunicación voluntaria', 'Comunicación previa', 'Autorización previa']), { derechos: -1, funcionarios: -.35 }, ['seguridad']),
];

const drugLaw = ordinary('estupefacientes', 'Ley de estupefacientes',
  'Fija por sustancia el régimen de consumo y comercialización. Despenalizar el consumo mantiene prohibida la venta. El mercado regulado queda sujeto a licencia.',
  'sanidad', -32, options([...DRUG_REGIMES]), { sanitarios: .35, derechos: .5, familias: -.6, 'fuerzas-seguridad': -.35 }, ['seguridad', 'libertades']);
export const DRUG_LAW: LawDefinition = {
  ...drugLaw, control: undefined,
  provisions: substanceIds.map((id, i) => ({
    id, label: SUBSTANCES[id].name, options: DRUG_REGIMES, baseline: interiorProfile('724')!.openingDrugRegimes[i],
    weight: Math.sqrt(SUBSTANCES[id].prevalence) * (1 + SUBSTANCES[id].risk),
  })),
};

export const INTERIOR_SOCIAL_LAWS = [
  ordinary('prostitucion', 'Regulación de la prostitución', 'Regula el ejercicio voluntario. La explotación y la trata se persiguen en todos los regímenes.',
    'derechos-mujer', -23, options(['Prohibición', 'Modelo abolicionista', 'Mercado regulado', 'Despenalización del ejercicio voluntario'], 2),
    { igualdad: -.42, derechos: .64, familias: -.62 }, ['seguridad', 'libertades']),
  ordinary('acceso-internet', 'Regulación del acceso a Internet', 'Establece el grado de acceso y los límites a las restricciones del servicio.',
    'digital', 70, options(['Acceso abierto', 'Restricciones individualizadas', 'Bloqueo generalizado'], 1), { digital: -1, derechos: -.85, empresas: -.5 }, ['privacidad', 'libertades']),
  DRUG_LAW,
  ordinary('juegos-azar', 'Juego y apuestas', 'Regula la disponibilidad de juegos de azar y la protección de los usuarios.',
    'sanidad', 16, options(['Acceso amplio', 'Licencias y límites', 'Restricciones severas']), { familias: .65, sanitarios: .40, pymes: -.34 }, ['seguridad']),
];

export const INTERIOR_MIGRATION_LAWS = [
  ordinary('extranjeria', 'Ley de extranjería', 'Define las condiciones de entrada y residencia, dentro de la libertad de circulación aplicable.',
    'inmigracion-controlada', 58, options(['Facilitación de entrada y residencia', 'Permisos con requisitos', 'Criterios restrictivos']), { migrantes: -.9, empresas: -.3, derechos: -.44 }, ['integracion']),
  ordinary('asilo', 'Derecho de asilo', 'Define los criterios de admisión y protección. La tramitación depende de la capacidad administrativa.',
    'humanitario', -50, options(['Acceso restringido', 'Protección ordinaria', 'Protección ampliada']), { migrantes: .8, derechos: .7 }, ['integracion']),
  ordinary('regularizacion', 'Regularización administrativa', 'Define cómo pueden cambiar de situación las personas que ya residen en el país.',
    'integracion', -49, options(['Casos excepcionales', 'Vías individuales', 'Programa extraordinario']), { migrantes: 1, trabajo: .38, derechos: .7 }, ['inmigracion-controlada']),
  ordinary('nacionalidad', 'Adquisición de nacionalidad', 'Define los requisitos de residencia y acceso a la ciudadanía.',
    'integracion', 49, options(['Requisitos abreviados', 'Residencia y vinculación', 'Requisitos reforzados'], 0), { migrantes: -.9, derechos: -.5 }, ['libertades']),
];

export const EMERGENCY_EXTENSION = 'prorroga-emergencia';
export const INTERIOR_LAWS = [...INTERIOR_PUBLIC_ORDER, ...INTERIOR_SOCIAL_LAWS, ...INTERIOR_MIGRATION_LAWS,
  ordinary(EMERGENCY_EXTENSION, 'Prórroga del estado de emergencia', 'Pide autorización temporal para mantener la coordinación extraordinaria.',
    'seguridad', 41, { min: 0, max: 1, baseline: 0, proposal: 1, step: 1, unit: '', effectUnit: 1, variants: ['Sin prórroga', 'Prórroga de 15 días'] },
    { derechos: -.75, 'bomberos-emergencias': .44 }, ['libertades'])];
