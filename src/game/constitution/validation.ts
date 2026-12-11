import { GROUP_BY_ID } from '../organizations';
import type { PoliticalSystemState } from '../types';
import { ARTICLE_IDS, isAlternative, isArticle, type ArticleId, type Provisions } from './catalog';
import type { ConstitutionSetup, ReformChanges, ReformDraft } from './model';
import { institutionalRules } from './rules';

export interface CompatibilityIssue {
  articles: ArticleId[];
  message: string;
}

export function validateConstitution(setup: ConstitutionSetup, chamber: Pick<PoliticalSystemState, 'parties' | 'totalSeats'>) {
  const p = setup.provisions;
  const rules = institutionalRules(p);
  const errors: CompatibilityIssue[] = [];
  const add = (articles: ArticleId[], message: string) => errors.push({ articles, message });
  if (p['forma-estado'] === 'republica' && p['designacion-estado'] === 'hereditaria') {
    add(['forma-estado', 'designacion-estado'], 'Una república requiere una designación de la jefatura distinta de la sucesión hereditaria.');
  }
  if (rules.unified && p['poderes-estado'] === 'ceremonial') {
    add(['designacion-gobierno', 'poderes-estado'], 'Una jefatura exclusivamente ceremonial carece de las atribuciones ejecutivas necesarias para unificar ambos cargos.');
  }
  if ((!rules.popularElections && (p['designacion-estado'] === 'popular' || rules.designation === 'popular'))) {
    add(['designacion-estado', 'designacion-gobierno', 'regimen-electoral', 'sufragio'], 'La designación popular requiere que existan procesos electorales y sufragio popular.');
  } else if (p['regimen-electoral'] !== 'sin_elecciones' && p.sufragio === 'ausente') {
    add(['regimen-electoral', 'sufragio'], 'Las elecciones populares requieren una disposición de sufragio aplicable.');
  }
  if (!rules.legislatureYears && (p['regimen-electoral'] === 'libre' || p['regimen-electoral'] === 'restringido')) {
    add(['duracion-legislatura', 'regimen-electoral'], 'Las elecciones competitivas o restringidas requieren un plazo de renovación ordinaria de la legislatura.');
  }
  if (p['mandato-gobernante'] === 'parlamentario' && !rules.confidence) {
    add(['mandato-gobernante', 'designacion-gobierno', 'control-parlamentario'], 'Un mandato ligado a la confianza requiere designación parlamentaria y un mecanismo de confianza vigente.');
  }
  if (chamber.totalSeats <= 0) {
    if (rules.reformProcedure !== 'ejecutiva') add(['reforma'], 'El procedimiento exige un órgano constituyente con miembros.');
    if (rules.parliamentaryDesignation || p['designacion-estado'] === 'parlamentaria') {
      add(['designacion-gobierno', 'designacion-estado'], 'La designación parlamentaria exige un órgano con miembros para realizarla.');
    }
    if (rules.ordinaryPower === 'pleno' || rules.ordinaryPower === 'compartido') add(['poder-legislativo'], 'La potestad legislativa parlamentaria exige un órgano con miembros.');
  }
  if (p['propiedad-privada'] === 'colectiva' && p['libertad-empresa'] === 'garantizada') {
    add(['propiedad-privada', 'libertad-empresa'], 'La propiedad productiva exclusivamente pública o colectiva requiere delimitar la iniciativa empresarial privada.');
  }
  if (p['modelo-economico'] === 'libre' && p['libertad-empresa'] === 'prohibida') {
    add(['modelo-economico', 'libertad-empresa'], 'La economía libre se basa en la iniciativa privada y requiere una disposición que permita ejercerla.');
  }
  if (hasOfficialReligion(p) && GROUP_BY_ID[setup.officialReligionId ?? '']?.category !== 'religion') {
    add(['estado-religion'], 'Elige una confesión oficial entre las religiones registradas.');
  }
  if (hasRecognizedPartyList(p)) {
    const ids = setup.recognizedPartyIds ?? [];
    if (p['pluralidad-politica'] === 'unico' ? ids.length !== 1 : !ids.length) {
      add(['pluralidad-politica'], p['pluralidad-politica'] === 'unico' ? 'Elige el único partido reconocido.' : 'Elige al menos un partido autorizado.');
    } else if (ids.some(id => !chamber.parties.some(party => party.id === id)) || new Set(ids).size !== ids.length) {
      add(['pluralidad-politica'], 'La lista debe contener partidos distintos y existentes.');
    }
  }
  return errors;
}

export function hasOfficialReligion(p: Provisions) {
  return p['estado-religion'] === 'confesional' || p['estado-religion'] === 'teocratico';
}

export function hasRecognizedPartyList(p: Provisions) {
  return p['pluralidad-politica'] === 'unico' || p['pluralidad-politica'] === 'restringida';
}

function sameParties(a: string[] = [], b: string[] = []) {
  return a.length === b.length && a.every(id => b.includes(id));
}

export function evaluateConstitutionDraft(current: ConstitutionSetup, draft: ReformDraft, chamber: PoliticalSystemState) {
  const invalid = Object.entries(draft.alternatives).filter(([id, value]) => !isArticle(id) || typeof value !== 'string' || !isAlternative(id, value));
  const provisions = { ...current.provisions, ...Object.fromEntries(Object.entries(draft.alternatives)
    .filter(([id, value]) => isArticle(id) && typeof value === 'string' && isAlternative(id, value))) };
  const setup: ConstitutionSetup = {
    provisions,
    officialReligionId: hasOfficialReligion(provisions) ? draft.officialReligionId ?? current.officialReligionId : undefined,
    recognizedPartyIds: hasRecognizedPartyList(provisions) ? [...(draft.recognizedPartyIds ?? current.recognizedPartyIds ?? [])] : undefined,
  };
  const differences: ReformChanges = {
    changes: ARTICLE_IDS.filter(id => current.provisions[id] !== provisions[id]).map(articleId =>
      ({ articleId, before: current.provisions[articleId], after: provisions[articleId] })),
  };
  if (current.officialReligionId !== setup.officialReligionId) {
    differences.religion = { before: current.officialReligionId, after: setup.officialReligionId };
  }
  if (!sameParties(current.recognizedPartyIds, setup.recognizedPartyIds)) {
    differences.parties = { before: current.recognizedPartyIds ?? [], after: setup.recognizedPartyIds ?? [] };
  }
  const errors = [...invalid.map(([id]): CompatibilityIssue => ({
    articles: isArticle(id) ? [id] : [], message: 'La propuesta incluye un artículo o una alternativa que no está en el catálogo.',
  })), ...validateConstitution(setup, chamber)];
  return { setup, ...differences, errors };
}

export function affectedArticles(reform: ReformChanges): ArticleId[] {
  const ids = new Set(reform.changes.map(change => change.articleId));
  if (reform.religion) ids.add('estado-religion');
  if (reform.parties) ids.add('pluralidad-politica');
  return [...ids];
}

export function reviewProposedChanges(current: ConstitutionSetup, reform: ReformChanges, chamber: PoliticalSystemState) {
  const stale = reform.changes.some(change => current.provisions[change.articleId] !== change.before)
    || (reform.religion && current.officialReligionId !== reform.religion.before)
    || (reform.parties && !sameParties(current.recognizedPartyIds, reform.parties.before));
  const review = evaluateConstitutionDraft(current, {
    alternatives: Object.fromEntries(reform.changes.map(change => [change.articleId, change.after])),
    officialReligionId: reform.religion?.after,
    recognizedPartyIds: reform.parties?.after,
  }, chamber);
  if (stale) review.errors.unshift({ articles: affectedArticles(reform), message: 'Han cambiado las disposiciones de partida de esta propuesta. Prepara un texto actualizado.' });
  return review;
}
