import { LAW_BY_ID } from '../civicData';
import { billValue, currentValue } from '../policies';
import { organizationById } from '../organizations';
import type { BillText, GameState } from '../types';
import type { ArticleId, Provisions } from './catalog';
import type { CompatibilityIssue } from './validation';
import { EMERGENCY_EXTENSION } from '../interior/laws';
import { organizationStatus, partyRecognized } from './rules';

type Rule = { articles: ArticleId[]; compatible: (p: Provisions, value: number) => boolean; message: string };

// Only map existing variants with a clear legal link. Parliamentary reservation also
// applies to tax and expenditure measures already identified as such in the catalog.
const CHECKS: Partial<Record<string, Rule>> = {
  'proteccion-actividad-estrategica': {
    articles: ['sectores-estrategicos'],
    compatible: (p, value) => (value < 4 || p['sectores-estrategicos'] === 'estatal')
      && (value > 0 || p['sectores-estrategicos'] === 'abierta'),
    message: 'La reserva pública y la apertura plena requieren que la Constitución autorice ese régimen de titularidad.',
  },
  'libertad-prensa': {
    articles: ['prensa'], compatible: (p, value) => (p.prensa !== 'garantizada' || value === 2) && (p.prensa !== 'estatal' || value === 0),
    message: 'El grado de control editorial de la propuesta contradice la disposición vigente sobre libertad de prensa.',
  },
  'derecho-huelga': {
    articles: ['sindical'], compatible: (p, value) => (p.sindical !== 'garantizada' || value > 0) && (p.sindical !== 'prohibida' || value === 0),
    message: 'La variante contradice el marco constitucional del derecho de huelga.',
  },
  vigilancia: {
    articles: ['privacidad'], compatible: (p, value) => p.privacidad === 'vigilancia' || value < (p.privacidad === 'limitada' ? 2 : 1),
    message: 'El alcance que autoriza esta medida excede la protección constitucional de las comunicaciones.',
  },
  'regimen-cultos': {
    articles: ['estado-religion', 'religion'],
    compatible: (p, value) => value === 2 ? ['confesional', 'teocratico'].includes(p['estado-religion']) && p.religion !== 'prohibida'
      : p.religion !== 'prohibida' && (value !== 0 || !['confesional', 'teocratico'].includes(p['estado-religion'])),
    message: 'El régimen de culto propuesto contradice la posición religiosa del Estado o la disposición sobre libertad religiosa.',
  },
  'independencia-judicial': {
    articles: ['independencia-judicial'], compatible: (p, value) => p['independencia-judicial'] !== 'independiente' || value > 0,
    message: 'El nombramiento directo por el Ejecutivo es incompatible con la independencia judicial vigente.',
  },
  'pena-capital': {
    articles: ['pena-muerte'], compatible: (p, value) => value === 0 || p['pena-muerte'] !== 'abolida',
    message: 'La Constitución debe habilitar expresamente esta pena para poder incorporarla al Código Penal.',
  },
  'cadena-perpetua': {
    articles: ['garantias-judiciales'], compatible: (p, value) => p['garantias-judiciales'] !== 'plenas' || value < 2,
    message: 'Las garantías judiciales plenas exigen que la pena indefinida pueda revisarse.',
  },
  matrimonio: {
    articles: ['igualdad'], compatible: (p, value) => p.igualdad !== 'universal' || value === 2,
    message: 'La propuesta de matrimonio civil contradice la igualdad jurídica universal.',
  },
  adopcion: {
    articles: ['igualdad'], compatible: (p, value) => p.igualdad !== 'universal' || value > 0,
    message: 'La restricción de acceso propuesta contradice la igualdad jurídica universal.',
  },
  'regulacion-cultos': {
    articles: ['religion', 'asociacion'], compatible: (p, value) => value < 2 || (p.religion !== 'garantizada' && p.asociacion !== 'garantizada'),
    message: 'La inspección administrativa reforzada excede las libertades religiosa y de asociación vigentes.',
  },
  'regulacion-organizaciones': {
    articles: ['pluralidad-politica', 'asociacion', 'garantias-judiciales', 'independencia-judicial', 'control-constitucional'],
    compatible: (p, value) => value < 2 || p['pluralidad-politica'] !== 'libre' && p.asociacion !== 'garantizada'
      && p['garantias-judiciales'] !== 'plenas' && p['independencia-judicial'] !== 'independiente' && p['control-constitucional'] !== 'independiente',
    message: 'La resolución ejecutiva excepcional requiere que las disposiciones constitucionales la permitan.',
  },
  'religion-escuela': {
    articles: ['religion'], compatible: (p, value) => p.religion !== 'prohibida' ? p.religion !== 'garantizada' || value !== 2 : value === 0,
    message: 'La enseñanza confesional propuesta es incompatible con la libertad religiosa vigente.',
  },
  'controles-identidad': {
    articles: ['garantias-judiciales'], compatible: (p, value) => p['garantias-judiciales'] !== 'plenas' || value < 2,
    message: 'Los controles generalizados requieren un marco judicial que los permita.',
  },
  'camaras-publicas': {
    articles: ['privacidad'], compatible: (p, value) => p.privacidad !== 'protegida' || value <= 90_000,
    message: 'El objetivo supera el límite de vigilancia en espacios públicos con la protección de privacidad vigente.',
  },
  'seguridad-ciudadana': {
    articles: ['garantias-judiciales'], compatible: (p, value) => p['garantias-judiciales'] !== 'plenas' || value < 2,
    message: 'Las facultades reforzadas propuestas exceden las garantías judiciales vigentes.',
  },
  manifestaciones: {
    articles: ['expresion', 'asociacion'], compatible: (p, value) => (p.expresion !== 'garantizada' && p.asociacion !== 'garantizada') || value < 2,
    message: 'La autorización previa contradice la protección constitucional de la expresión y la asociación.',
  },
  'acceso-internet': {
    articles: ['expresion', 'privacidad'], compatible: (p, value) => p.expresion !== 'garantizada' || value < 2,
    message: 'El bloqueo generalizado contradice la libertad de expresión vigente.',
  },
  extranjeria: {
    articles: ['circulacion'], compatible: (p, value) => p.circulacion !== 'garantizada' || value < 2,
    message: 'La variante restringe también la movilidad protegida por la Constitución.',
  },
};

export function constitutionalLawConflict(state: GameState, text: BillText): CompatibilityIssue | undefined {
  if (text.lawId === 'estupefacientes' && Object.values(text.provisions ?? {}).includes(2)
    && state.constitution.provisions['libertad-empresa'] === 'prohibida') {
    return { articles: ['libertad-empresa'], message: 'El mercado privado regulado requiere un marco constitucional que permita la actividad empresarial.' };
  }
  const rule = CHECKS[text.lawId];
  if (rule && !rule.compatible(state.constitution.provisions, billValue(text))) return { articles: rule.articles, message: rule.message };
}

export function ordinaryLawRoute(state: GameState, lawId: string): 'parlamento' | 'ejecutiva' {
  const power = state.constitution.provisions['poder-legislativo'];
  const law = LAW_BY_ID[lawId];
  if (law?.administrative) return 'ejecutiva';
  if (lawId === EMERGENCY_EXTENSION && state.constitution.provisions['poderes-extraordinarios'] === 'controlados') return 'parlamento';
  return power === 'pleno' || power === 'compartido' && (law?.budgetAdjustment || law?.affectsRevenue || law?.parliamentaryReservation || CHECKS[lawId])
    ? 'parlamento' : 'ejecutiva';
}

export function organizationRegulation(state: GameState, id?: string) {
  const lawId = 'regulacion-organizaciones';
  const value = currentValue(state.civic, lawId);
  const compatible = !constitutionalLawConflict(state, { lawId, value, amended: false });
  const authority = !compatible || value === 0 ? 'judicial' : value === 1 ? 'ejecutiva-con-control-judicial' : 'ejecutiva-excepcional';
  const organization = id && organizationById(state.civic, id);
  const generalStatus = organization ? organizationStatus(state.constitution.provisions, organization.category)
    : id && state.politics.parties.some(party => party.id === id)
      ? partyRecognized(state.constitution, id) ? 'libre' : 'prohibida' : undefined;
  return { authority, generalStatus, compatible } as const;
}
