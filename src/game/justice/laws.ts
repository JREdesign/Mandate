import type { CivicIssue } from '../types';
import type { LawDefinition, MeasureControl } from '../measures';

const options = (variants: string[], baseline = 1): MeasureControl =>
  ({ baseline, proposal: Math.min(baseline + 1, variants.length - 1), min: 0, max: variants.length - 1, step: 1, effectUnit: 1, unit: '', variants });

function justiceLaw(id: string, title: string, summary: string, issue: CivicIssue, control: MeasureControl,
  axis: number, groupEffects: Record<string, number>): LawDefinition {
  return { id, policyId: id, ministry: 'justicia', title, summary, issue, control, axis, dimension: 'social', groupEffects,
    budget: 0, growth: 0, inflation: 0, stability: 0, parliamentaryReservation: true,
    debate: ['Defiende la reforma propuesta.', 'Cuestiona el alcance de la reforma.'] };
}

export const JUDGE_GOAL = 'dotacion-jueces';
const judges = justiceLaw(JUDGE_GOAL, 'Objetivo nacional de jueces', 'Fija la dotación a alcanzar mediante formación, incorporaciones y relevo de personal.',
  'justicia', { baseline: 5650, proposal: 5650, min: 500, max: 18_000, step: 25, effectUnit: 500, unit: 'jueces' }, -12, { publica: .6, derechos: .3 });

export const JUSTICE_ADMINISTRATION = [
  { ...judges, administrative: true as const, parliamentaryReservation: undefined },
  justiceLaw('asistencia-juridica', 'Asistencia jurídica gratuita', 'Define el acceso a la asistencia jurídica y el alcance de la cobertura pública.', 'justicia',
    options(['Acceso restringido', 'Cobertura ordinaria', 'Cobertura ampliada']), -44, { derechos: .8, familias: .55 }),
  justiceLaw('regimen-indultos', 'Régimen de indultos', 'Fija el marco de clemencia y revisión de penas.', 'justicia',
    options(['Excepcional', 'Revisión reglada', 'Acceso ampliado']), -16, { derechos: .55, 'victimas-seguridad': -.6 }),
];

export const JUSTICE_PENAL = [
  justiceLaw('severidad-penal', 'Severidad general de las penas', 'Orienta la duración de las penas y la presión penitenciaria.', 'seguridad',
    options(['Muy leves', 'Leves', 'Moderadas', 'Severas', 'Muy severas'], 2), 50, { derechos: -.8, 'victimas-seguridad': .65 }),
  justiceLaw('pena-capital', 'Pena de muerte', 'Determina la habilitación legal de la pena capital dentro del marco constitucional.', 'justicia',
    options(['Excluida del Código Penal', 'Prevista por la ley'], 0), 75, { derechos: -1, 'victimas-seguridad': .2 }),
  justiceLaw('cadena-perpetua', 'Cadena perpetua', 'Regula las penas de duración indefinida y sus revisiones.', 'justicia',
    options(['Penas de plazo definido', 'Pena indefinida revisable', 'Pena indefinida sin revisión']), 45, { derechos: -.75, 'victimas-seguridad': .55 }),
  justiceLaw('edad-penal', 'Edad mínima de responsabilidad penal', 'Determina desde qué edad se aplica el régimen penal de menores.', 'infancia',
    { baseline: 14, proposal: 16, min: 12, max: 18, step: 1, effectUnit: 2, unit: 'años' }, -28, { familias: .45, derechos: .5 }),
  justiceLaw('libertad-condicional', 'Libertad condicional', 'Fija los requisitos de acceso y supervisión tras la salida.', 'justicia',
    options(['Requisitos estrictos', 'Revisión ordinaria', 'Acceso ampliado con seguimiento']), -32, { derechos: .65, 'victimas-seguridad': -.4 }),
  justiceLaw('reinsercion-penal', 'Orientación a la reinserción', 'Fija la prioridad de los programas de reinserción penitenciaria.', 'justicia',
    options(['Intervención básica', 'Programas ordinarios', 'Reinserción reforzada']), -33, { derechos: .8, publica: .35 }),
];

export const JUSTICE_TRANSPARENCY = [
  justiceLaw('ley-anticorrupcion', 'Legislación anticorrupción', 'Regula los controles y la competencia institucional frente a irregularidades.', 'justicia',
    options(['Control limitado', 'Control ordinario', 'Control reforzado']), -28, { derechos: .55, publica: .4 }),
  justiceLaw('transparencia-patrimonial', 'Transparencia patrimonial de cargos públicos', 'Establece el alcance jurídico de las declaraciones patrimoniales.', 'justicia',
    options(['Declaración reservada', 'Declaración con control', 'Publicidad reforzada']), -36, { derechos: .75, publica: .2 }),
  justiceLaw('proteccion-denunciantes', 'Protección de denunciantes', 'Establece garantías para quienes comuniquen indicios de irregularidades.', 'justicia',
    options(['Protección básica', 'Protección reglada', 'Garantías reforzadas']), -42, { derechos: .8, trabajo: .45 }),
];

export const JUSTICE_CIVIL = [
  justiceLaw('divorcio', 'Divorcio', 'Define la vía para disolver el matrimonio civil y tramitar sus acuerdos.', 'familia',
    options(['Disolución restrictiva', 'Disolución por vía civil', 'Acuerdo simplificado']), -37, { derechos: .55, catolica: -.45 }),
  justiceLaw('adopcion', 'Adopción', 'Regula el acceso al proceso de adopción conforme al interés del menor.', 'adopcion-homoparental',
    options(['Acceso restringido', 'Evaluación general', 'Igualdad de acceso'], 2), -55, { familias: .55, derechos: .65 }),
];

export const ORGANIZATION_REGULATION = justiceLaw('regulacion-organizaciones', 'Régimen jurídico de las organizaciones',
  'Establece la autoridad competente y las garantías de una futura actuación sobre una organización concreta.', 'libertades',
  options(['Procedimiento judicial', 'Iniciativa ejecutiva con control judicial', 'Resolución ejecutiva excepcional'], 0), 57, { derechos: -.9, trabajo: -.6, publica: -.4 });

export const JUSTICE_FRAMEWORKS: Partial<Record<string, string>> = {
  'pena-capital': 'El texto regula la habilitación legal. Los expedientes individuales comprueban también la Constitución, la gravedad acreditada y las peticiones de clemencia.',
  'ley-anticorrupcion': 'El texto fija los controles y competencias. Justicia puede tramitar indicios individuales. El sistema completo de corrupción conserva su propia fase.',
  'transparencia-patrimonial': 'El texto fija el régimen de declaración. Las declaraciones de patrimonio están pendientes.',
  'proteccion-denunciantes': 'El texto fija las garantías. La protección efectiva del denunciante queda vinculada al futuro sistema de denuncias y corrupción.',
  'regulacion-organizaciones': 'Los expedientes sobre organizaciones concretas están pendientes. El artículo 12 conserva el régimen general de pluralidad.',
};

export const JUSTICE_LAWS = [...JUSTICE_ADMINISTRATION, ...JUSTICE_PENAL, ...JUSTICE_TRANSPARENCY, ...JUSTICE_CIVIL, ORGANIZATION_REGULATION];
