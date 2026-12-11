import { GROUP_BY_ID, SOCIAL_GROUPS } from '../organizations';
import { randomDraw } from '../characters';
import { explainTotal, relationshipExplanation } from '../opinions';
import { partyMembership } from '../affiliations';
import { countPartyVotes, splitPartyVote } from '../parliament';
import { clamp, round1 } from '../policies';
import type { CivicIssue, GameState, OpinionModifier, OrganizationReaction } from '../types';
import { ARTICLES, type ArticleId } from './catalog';
import type { ReformChanges } from './model';
import type { PartyProhibitionImpact } from './partyProhibitions';
import { partyRecognized } from './rules';

type Dimension = 'economic' | 'social' | 'territorial' | 'checks' | 'state';
type PreferenceScale = { dimension: Dimension; issue: CivicIssue; positions: Record<string, number> };

// Provisional preferences for the simulation. These are not measurements of real parties.
const SCALES: Partial<Record<ArticleId, PreferenceScale>> = {
  'forma-estado': { dimension: 'state', issue: 'justicia', positions: { monarquia: 1, republica: -1 } },
  'designacion-estado': { dimension: 'state', issue: 'justicia', positions: { hereditaria: 1, popular: -.6, parlamentaria: -.4, institucional: .35 } },
  'poderes-estado': { dimension: 'checks', issue: 'justicia', positions: { ceremonial: .8, compartidos: .25, direccion: -.45, plenos: -1 } },
  'designacion-gobierno': { dimension: 'checks', issue: 'justicia', positions: { parlamento: .8, popular: .35, estado: -.45, unificada: -.5 } },
  'organizacion-territorial': { dimension: 'territorial', issue: 'sector-publico', positions: { centralizado: -1, descentralizado: -.05, federal: .65, confederal: 1 } },
  'estado-religion': { dimension: 'social', issue: 'religion', positions: { laico: -.85, aconfesional: -.15, confesional: .65, teocratico: 1 } },
  'poder-legislativo': { dimension: 'checks', issue: 'justicia', positions: { pleno: .85, compartido: .3, consultivo: -.65, ejecutivo: -1 } },
  'control-parlamentario': { dimension: 'checks', issue: 'justicia', positions: { pleno: 1, limitado: .2, independiente: -.75 } },
  'independencia-judicial': { dimension: 'checks', issue: 'justicia', positions: { independiente: 1, parcial: .1, subordinado: -1 } },
  'control-constitucional': { dimension: 'checks', issue: 'justicia', positions: { independiente: 1, gobierno: -.35, ausente: -1 } },
  'poderes-extraordinarios': { dimension: 'checks', issue: 'seguridad', positions: { controlados: 1, amplios: -.2, sin_control: -1 } },
  'pluralidad-politica': { dimension: 'checks', issue: 'libertades', positions: { libre: 1, restringida: .1, unico: -.7, prohibida: -1 } },
  'regimen-electoral': { dimension: 'checks', issue: 'libertades', positions: { libre: 1, restringido: .15, no_competitivo: -.7, sin_elecciones: -1 } },
  sufragio: { dimension: 'checks', issue: 'libertades', positions: { universal: 1, restringido: 0, ausente: -1 } },
  'duracion-legislatura': { dimension: 'checks', issue: 'justicia', positions: { dos: .85, tres: .7, cuatro: .55, cinco: .35, seis: .05, siete: -.25, diez: -.65, indefinida: -1 } },
  'mandato-gobernante': { dimension: 'checks', issue: 'justicia', positions: { parlamentario: .8, cuatro: .65, cinco: .45, seis: .15, siete: -.15, diez: -.5, indefinido: -.8, vitalicio: -1 } },
  'limite-mandatos': { dimension: 'checks', issue: 'justicia', positions: { uno: 1, dos: .7, tres: .35, sin_limite: -.1 } },
  expresion: { dimension: 'checks', issue: 'libertades', positions: { garantizada: 1, restringida: 0, controlada: -1 } },
  prensa: { dimension: 'checks', issue: 'medios', positions: { garantizada: 1, restringida: 0, estatal: -1 } },
  reunion: { dimension: 'checks', issue: 'libertades', positions: { garantizado: 1, autorizada: 0, prohibida: -1 } },
  asociacion: { dimension: 'checks', issue: 'libertades', positions: { garantizada: 1, autorizada: .3, controlada: -.45, prohibida: -1 } },
  sindical: { dimension: 'economic', issue: 'empleo', positions: { garantizada: -1, restringida: -.35, estatal: .35, prohibida: 1 } },
  religion: { dimension: 'checks', issue: 'religion', positions: { garantizada: 1, restringida: .3, estatal: -.45, prohibida: -1 } },
  circulacion: { dimension: 'social', issue: 'inmigracion-controlada', positions: { garantizada: -.85, exterior: .4, autorizada: 1 } },
  igualdad: { dimension: 'checks', issue: 'libertades', positions: { universal: 1, excepciones: .3, diferenciada: -.8 } },
  'garantias-judiciales': { dimension: 'checks', issue: 'justicia', positions: { plenas: 1, limitadas: 0, suspendidas: -1 } },
  privacidad: { dimension: 'checks', issue: 'privacidad', positions: { protegida: 1, limitada: .2, vigilancia: -1 } },
  'pena-muerte': { dimension: 'social', issue: 'pena-de-muerte', positions: { abolida: -.8, excepcional: .15, permitida: .9 } },
  'modelo-economico': { dimension: 'economic', issue: 'empresas', positions: { libre: 1, mixta: .15, dirigida: -.25, socialista_mercado: -.65, planificada: -1 } },
  'propiedad-privada': { dimension: 'economic', issue: 'empresas', positions: { garantizada: 1, subordinada: .35, limitada: -.3, colectiva: -1 } },
  'libertad-empresa': { dimension: 'economic', issue: 'empresas', positions: { garantizada: 1, autorizada: .35, limitada: -.25, prohibida: -1 } },
  'sectores-estrategicos': { dimension: 'economic', issue: 'sector-publico', positions: { abierta: 1, mixta: .1, estatal: -1 } },
  'derechos-sociales': { dimension: 'economic', issue: 'social', positions: { limitada: 1, garantizada: -.15, universal: -1 } },
  reforma: { dimension: 'checks', issue: 'justicia', positions: { ejecutiva: -1, absoluta: .25, dos_tercios: .8 } },
};

const STATE_PREFERENCES: Record<string, number> = {
  psoe: .15, pp: .8, vox: .85, sumar: -.8, podemos: -.85, erc: -.85, junts: -.65, bildu: -.85, pnv: -.2,
};

type Profile = Record<Dimension, number>;

function affinity(reform: ReformChanges, profile: Profile) {
  let total = 0;
  for (const change of reform.changes) {
    const scale = SCALES[change.articleId];
    if (!scale) continue;
    const preference = profile[scale.dimension];
    total += Math.abs(scale.positions[change.before] - preference) - Math.abs(scale.positions[change.after] - preference);
  }
  return total / Math.sqrt(Math.max(1, reform.changes.length));
}

export function reformIssue(reform: ReformChanges): CivicIssue {
  return reform.changes.length ? SCALES[reform.changes[0].articleId]?.issue ?? 'justicia' : reform.religion ? 'religion' : 'libertades';
}

export function reformTopics(reform: ReformChanges): CivicIssue[] {
  return [...new Set([reformIssue(reform), ...reform.changes.map(change => SCALES[change.articleId]?.issue ?? 'justicia')])];
}

function partyMandateInterest(state: GameState, reform: ReformChanges, partyId: string) {
  const { constitution } = state;
  const plurality = (reform.changes.find(change => change.articleId === 'pluralidad-politica')?.after
    ?? constitution.provisions['pluralidad-politica']) as typeof constitution.provisions['pluralidad-politica'];
  const recognized = partyRecognized(constitution, partyId);
  const recognizedAfter = partyRecognized({ provisions: { ...constitution.provisions, 'pluralidad-politica': plurality },
    recognizedPartyIds: reform.parties?.after ?? constitution.recognizedPartyIds }, partyId);
  if (recognized && !recognizedAfter) return plurality === 'prohibida' ? -32 : -28;
  if (!recognized && recognizedAfter) return 18;
  if (plurality === 'unico' && recognizedAfter && constitution.provisions['pluralidad-politica'] !== 'unico') return 18;
  const grantsDirectReform = reform.changes.some(change => change.articleId === 'reforma' && change.after === 'ejecutiva');
  return grantsDirectReform ? (partyId === state.politics.rulingPartyId ? 13 : -13) : 0;
}

export function reformPersonalPreference(state: GameState, personId: string, reform: ReformChanges) {
  const person = state.civic.contacts.find(candidate => candidate.id === personId);
  if (!person) return 0;
  const party = state.politics.parties.find(item => item.id === partyMembership(person));
  const group = GROUP_BY_ID[person.affiliationId];
  return clamp(affinity(reform, {
    economic: person.axis / 100, social: person.socialAxis / 100,
    territorial: (party?.territorialAxis ?? 0) / 100, state: STATE_PREFERENCES[party?.id ?? ''] ?? 0,
    checks: group ? .35 + (group.interests.libertades ?? 0) * .55 : .4,
  }) * 16 + (party ? partyMandateInterest(state, reform, party.id) : 0), -42, 42);
}

export function reformOutlook(state: GameState, reform: ReformChanges & { id?: string; pledges?: string[] }, count = false) {
  const { politics, civic } = state;
  const explanations: Record<string, OpinionModifier[]> = {};
  const pledged = new Set(reform.pledges ?? []);
  const groups = politics.parties.filter(party => party.seats > 0).map(party => {
    const delegates = civic.contacts.filter(person => person.kind === 'parlamentario' && person.affiliationId === party.id
      && !person.retiredOn && !person.deceased);
    const weights = delegates.map(person => person.influence * (person.postId?.startsWith('parlamentario-') ? 5 : 1));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    const relationship = total ? delegates.reduce((sum, person, i) => sum + (relationshipExplanation(state, person).value - 50) * weights[i], 0) / total : 0;
    const social = delegates.length ? delegates.reduce((sum, person) => sum + person.socialAxis, 0) / delegates.length : 0;
    const position = affinity(reform, {
      economic: party.axis / 100, social: social / 100, territorial: party.territorialAxis / 100,
      state: STATE_PREFERENCES[party.id] ?? 0, checks: .5,
    });
    const concern = civic.attention[reformIssue(reform)] - civic.satisfaction[reformIssue(reform)];
    const rows: OpinionModifier[] = [
      { id: 'base', label: 'Disposición a negociar', value: 65 },
      { id: 'afinidad', label: 'Afinidad con los cambios de artículos', value: round1(clamp(position * 20, -32, 24)) },
      { id: 'competencias', label: 'Intereses institucionales del grupo', value: partyMandateInterest(state, reform, party.id) },
      { id: 'pactos', label: 'Pactos y relaciones de legislatura', value: politics.brokenPactIds.includes(party.id) ? -11 : politics.coalitionPartyIds.includes(party.id) ? 8 : 0 },
      { id: 'relaciones', label: 'Relación de sus representantes con el Gobierno', value: round1(clamp(relationship * .23 + (party.relationWithPlayer - 50) * .12, -16, 16)) },
      { id: 'contexto', label: 'Preocupación por el asunto reformado', value: round1(clamp(concern * position * .1, -8, 8)) },
    ];
    const committed = delegates.reduce((sum, person, i) => sum + (pledged.has(person.id) ? weights[i] : 0), 0);
    const prior = explainTotal(rows, 1, 98).value;
    rows.push({ id: 'compromisos', label: 'Apoyos negociados en audiencia', value: total ? round1((100 - prior) * committed / total * .88) : 0 });
    if (count) rows.push({ id: 'disciplina', label: 'Cierre de la disciplina de voto', value: randomDraw(civic.seed, `pleno/${reform.id}/${party.id}`, 7) - 3 });
    const support = explainTotal(rows, 1, 98);
    explanations[party.id] = support.modifiers;
    return [party.id, splitPartyVote(party.seats, support.value)] as const;
  });
  return { result: countPartyVotes(Object.fromEntries(groups)), explanations };
}

export function reformReactions(state: GameState, reform: ReformChanges, prohibition?: PartyProhibitionImpact): { entries: OrganizationReaction[]; signal: number } {
  const priorityIssue = prohibition ? 'libertades' : reformIssue(reform);
  const otherChanges = prohibition ? reform.changes.filter(change => change.articleId !== 'pluralidad-politica') : reform.changes;
  const maximum = prohibition ? 6 : 4;
  const weighted = SOCIAL_GROUPS.flatMap(group => {
    const stake = Math.max(Math.abs(group.interests[priorityIssue] ?? 0), ...reform.changes.map(change =>
      Math.abs(group.interests[SCALES[change.articleId]?.issue ?? priorityIssue] ?? 0)));
    if (stake < .3) return [];
    const preference = affinity({ ...reform, changes: otherChanges }, {
      economic: group.axis / 100, social: group.socialAxis / 100, territorial: 0, state: 0,
      checks: .4 + (group.interests.libertades ?? 0) * .6,
    });
    const proximity = prohibition && prohibition.parties.reduce((sum, party) =>
      sum + (1 - Math.abs(party.axis - group.axis) / 200) * party.pollingShare, 0) / Math.max(1, prohibition.support);
    const positionOnBan = prohibition && proximity !== undefined
      ? ((group.interests.libertades ?? 0) * .85 + (.58 - proximity) * 1.25 - prohibition.context)
        * (2 + 5 * prohibition.reach) * stake : 0;
    const value = round1(clamp(preference * stake * (1 + state.civic.attention[priorityIssue] / 100) + positionOnBan, -maximum, maximum));
    if (Math.abs(value) < .3) return [];
    const reason = prohibition
      ? 'Valora la prohibición según su postura sobre las libertades y su cercanía política a los partidos afectados.'
      : `Valora el cambio de ${reform.changes.map(change => ARTICLES[change.articleId].name.toLowerCase()).slice(0, 2).join(' y ') || 'la configuración asociada'} según las prioridades que representa.`;
    return [{ organizationId: group.id, value, reason, weight: group.reach * stake }];
  });
  const total = weighted.reduce((sum, reaction) => sum + reaction.weight, 0);
  const groupSignal = total ? weighted.reduce((sum, reaction) => sum + reaction.value * reaction.weight, 0) / total : 0;
  const signal = prohibition ? groupSignal * (1 - prohibition.reach) - 4 * prohibition.reach : groupSignal;
  const top = (sign: number) => weighted.filter(reaction => Math.sign(reaction.value) === sign)
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 2)
    .map(({ organizationId, value, reason }) => ({ organizationId, value, reason }));
  return { entries: [...top(1), ...top(-1)], signal };
}
