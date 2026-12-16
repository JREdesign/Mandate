import { LAW_BY_ID } from '../civicData';
import { billValue } from '../policies';
import type { BillText, GameState } from '../types';
import type { ArticleId, Provisions } from './catalog';
import type { CompatibilityIssue } from './validation';

type Rule = { articles: ArticleId[]; compatible: (p: Provisions, value: number) => boolean; message: string };

// Only map existing variants with a clear legal link. Parliamentary reservation also
// applies to tax and expenditure measures already identified as such in the catalog.
const CHECKS: Partial<Record<string, Rule>> = {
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
  'religion-escuela': {
    articles: ['religion'], compatible: (p, value) => p.religion !== 'prohibida' ? p.religion !== 'garantizada' || value !== 2 : value === 0,
    message: 'La enseñanza confesional propuesta es incompatible con la libertad religiosa vigente.',
  },
};

export function constitutionalLawConflict(state: GameState, text: BillText): CompatibilityIssue | undefined {
  const rule = CHECKS[text.lawId];
  if (rule && !rule.compatible(state.constitution.provisions, billValue(text))) return { articles: rule.articles, message: rule.message };
}

export function ordinaryLawRoute(state: GameState, lawId: string): 'parlamento' | 'ejecutiva' {
  const power = state.constitution.provisions['poder-legislativo'];
  const law = LAW_BY_ID[lawId];
  return power === 'pleno' || power === 'compartido' && (law?.budgetAdjustment || law?.affectsRevenue || law?.parliamentaryReservation || CHECKS[lawId])
    ? 'parlamento' : 'ejecutiva';
}
