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
const judges = justiceLaw(JUDGE_GOAL, 'Objetivo nacional de jueces', 'Establece cuántos jueces debe haber en activo una vez se hayan formado e incorporado las nuevas promociones y cubierto las bajas.',
  'justicia', { baseline: 5650, proposal: 5650, min: 500, max: 18_000, step: 25, effectUnit: 500, unit: 'jueces' }, -12, { publica: .6, derechos: .3 });

export const JUSTICE_ADMINISTRATION = [
  { ...judges, administrative: true as const, parliamentaryReservation: undefined },
  justiceLaw('asistencia-juridica', 'Asistencia jurídica gratuita', 'Regula quién puede recibir asistencia jurídica gratuita y hasta dónde llega el apoyo público.', 'justicia',
    options(['Acceso restringido', 'Cobertura ordinaria', 'Cobertura ampliada']), -44, { derechos: .8, familias: .55 }),
  justiceLaw('regimen-indultos', 'Régimen de indultos', 'Establece cómo se conceden los indultos y se revisan las penas.', 'justicia',
    options(['Excepcional', 'Revisión reglada', 'Acceso ampliado']), -16, { derechos: .55, 'victimas-seguridad': -.6 }),
];

export const JUSTICE_PENAL = [
  justiceLaw('severidad-penal', 'Severidad general de las penas', 'Determina la severidad de las penas, lo que influye en la duración de las condenas y la ocupación de los centros penitenciarios.', 'seguridad',
    options(['Muy leves', 'Leves', 'Moderadas', 'Severas', 'Muy severas'], 2), 50, { derechos: -.8, 'victimas-seguridad': .65 }),
  justiceLaw('pena-capital', 'Pena de muerte', 'Establece si la pena de muerte está prevista por la ley, dentro de los límites de la Constitución.', 'justicia',
    options(['Excluida del Código Penal', 'Prevista por la ley'], 0), 75, { derechos: -1, 'victimas-seguridad': .2 }),
  justiceLaw('cadena-perpetua', 'Cadena perpetua', 'Regula las penas de duración indefinida y sus revisiones.', 'justicia',
    options(['Penas de plazo definido', 'Pena indefinida revisable', 'Pena indefinida sin revisión']), 45, { derechos: -.75, 'victimas-seguridad': .55 }),
  justiceLaw('edad-penal', 'Edad mínima de responsabilidad penal', 'Determina desde qué edad se aplica el régimen penal de menores.', 'infancia',
    { baseline: 14, proposal: 16, min: 12, max: 18, step: 1, effectUnit: 2, unit: 'años' }, -28, { familias: .45, derechos: .5 }),
  justiceLaw('libertad-condicional', 'Libertad condicional', 'Establece cuándo pueden acceder a la libertad condicional las personas condenadas y cómo se las supervisa después.', 'justicia',
    options(['Requisitos estrictos', 'Revisión ordinaria', 'Acceso ampliado con seguimiento']), -32, { derechos: .65, 'victimas-seguridad': -.4 }),
  justiceLaw('reinsercion-penal', 'Orientación a la reinserción', 'Fija la prioridad de los programas de reinserción penitenciaria.', 'justicia',
    options(['Intervención básica', 'Programas ordinarios', 'Reinserción reforzada']), -33, { derechos: .8, publica: .35 }),
];

export const JUSTICE_TRANSPARENCY = [
  justiceLaw('ley-anticorrupcion', 'Legislación anticorrupción', 'Establece los controles contra la corrupción y qué autoridades tienen competencias para actuar.', 'justicia',
    options(['Control limitado', 'Control ordinario', 'Control reforzado']), -28, { derechos: .55, publica: .4 }),
  justiceLaw('transparencia-patrimonial', 'Transparencia patrimonial de cargos públicos', 'Determina qué información sobre su patrimonio deben declarar los cargos públicos y cómo se controla.', 'justicia',
    options(['Declaración reservada', 'Declaración con control', 'Publicidad reforzada']), -36, { derechos: .75, publica: .2 }),
  justiceLaw('proteccion-denunciantes', 'Protección de denunciantes', 'Establece garantías para quienes comuniquen indicios de irregularidades.', 'justicia',
    options(['Protección básica', 'Protección reglada', 'Garantías reforzadas']), -42, { derechos: .8, trabajo: .45 }),
];

export const JUSTICE_CIVIL = [
  justiceLaw('divorcio', 'Divorcio', 'Regula el procedimiento de divorcio civil y cómo se tramitan los acuerdos entre las partes.', 'familia',
    options(['Disolución restrictiva', 'Disolución por vía civil', 'Acuerdo simplificado']), -37, { derechos: .55, catolica: -.45 }),
  justiceLaw('adopcion', 'Adopción', 'Regula el acceso al proceso de adopción conforme al interés del menor.', 'adopcion-homoparental',
    options(['Acceso restringido', 'Evaluación general', 'Igualdad de acceso'], 2), -55, { familias: .55, derechos: .65 }),
];

export const ORGANIZATION_REGULATION = justiceLaw('regulacion-organizaciones', 'Régimen jurídico de las organizaciones',
  'Determina quién podrá actuar sobre una organización concreta y qué garantías deberá respetar.', 'libertades',
  options(['Procedimiento judicial', 'Iniciativa ejecutiva con control judicial', 'Resolución ejecutiva excepcional'], 0), 57, { derechos: -.9, trabajo: -.6, publica: -.4 });

export const JUSTICE_FRAMEWORKS: Partial<Record<string, string>> = {
  'pena-capital': 'El texto establece si la pena capital está prevista por la ley. En cada caso también deben respetarse la Constitución, la gravedad acreditada y las peticiones de clemencia.',
  'ley-anticorrupcion': 'El texto establece los controles y competencias. Justicia puede tramitar indicios de casos individuales; por el momento, esta reforma no habilita otras actuaciones generales contra la corrupción.',
  'transparencia-patrimonial': 'Esta reforma establece la regulación de las declaraciones patrimoniales. Por el momento no se pueden tramitar declaraciones concretas.',
  'proteccion-denunciantes': 'El texto fija las garantías legales. Actualmente no hay trámites individuales de protección para denunciantes.',
  'regulacion-organizaciones': 'Actualmente no se pueden abrir expedientes sobre organizaciones concretas. El régimen general de pluralidad sigue rigiéndose por el artículo 12.',
};

export const JUSTICE_LAWS = [...JUSTICE_ADMINISTRATION, ...JUSTICE_PENAL, ...JUSTICE_TRANSPARENCY, ...JUSTICE_CIVIL, ORGANIZATION_REGULATION];
