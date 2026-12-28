import { personalPriority } from './characters';
import { CIVIC_ISSUES, ISSUES, LAW_BY_ID, lawIssueWeights } from './civicData';
import { organizationById, organizationsWithVoice } from './organizations';
import { corruptionIndex } from './integrity';
import { ideologyMean } from './ideology';
import { sustainedRemuneration } from './finance/remunerationOpinion';
import { issueBaseline, issueContextPressure } from './issues';
import { appliedManagementIssue, managementIssueExplanation, managementIssueGoal, managementPopularity, managementRelationship } from './management/influence';
import { activeOpinionModifiers, explainTotal, fadingModifierValue, type Explanation } from './opinionModifiers';
import { clamp, currentValue, lawTitle, policyDirection, policyIntensity, round1, sum } from './policies';
import { leadershipRelationshipModifier, partyPoliticalAlignment, partyRelationship, relationshipModifiers, relationshipOwner } from './relationships';
import type { BillText, CivicIssue, CivicState, GameState, IssueChange, OpinionModifier, PoliticalContact, PoliticalSystemState } from './types';
import type { SocialGroup } from './organizations';

export { explainTotal, fadingModifierValue, type Explanation } from './opinionModifiers';
export type CivicContext = { civic: CivicState; politics: PoliticalSystemState; currentDate?: string;
  constitution?: GameState['constitution']; territorialEconomy?: GameState['territorialEconomy'] };
type PersonalContext = Pick<CivicContext, 'civic' | 'currentDate' | 'constitution'> & Partial<Pick<CivicContext, 'politics'>>;

function preferenceFor(profile: Pick<PoliticalContact, 'axis' | 'socialAxis'>, text: BillText, civic: CivicState,
  org: SocialGroup | undefined, affiliation: string, priority: CivicIssue, convinced: boolean, fromValue?: number): Explanation {
  const law = LAW_BY_ID[text.lawId];
  const direction = policyDirection(text, fromValue);
  const axis = law.axis * direction;
  const characterAxis = law.dimension === 'social' ? profile.socialAxis : profile.axis;
  const strength = policyIntensity(text, fromValue);
  const interest = org?.interests[law.issue] ?? 0;
  const economic = characterAxis * axis / 10000 * (convinced ? 23 : 15) * strength;
  const direct = law.groupEffects?.[affiliation];
  const material = (direct === undefined ? interest * Math.sign(axis) : direct * direction) * (32 + civic.attention[law.issue] * .23) * strength;
  return explainTotal([
    { id: 'ideologia', label: law.dimension === 'social' ? 'Valores y libertades' : 'Tendencia económica', value: round1(economic), detail: `Afinidad con la dirección de «${law.title}».` },
    { id: 'intereses', label: org ? 'Intereses de su organización' : 'Interés personal', value: round1(material), detail: `La atención pública sobre este asunto es ${Math.round(civic.attention[law.issue])}/100.` },
    { id: 'prioridad', label: `Prioridad · ${ISSUES[law.issue]}`, value: priority === law.issue ? round1(characterAxis * axis / 10000 * 12 * strength) : 0 },
  ], -100, 100);
}

export function policyPreference(contact: PoliticalContact, text: BillText, civic: CivicState, fromValue?: number): Explanation {
  const org = contact.kind === 'social' ? organizationById(civic, contact.affiliationId) : undefined;
  return preferenceFor(contact, text, civic, org, contact.affiliationId, personalPriority(civic, contact), contact.trait === 'conviccion', fromValue);
}

function relationshipDrivers(context: PersonalContext, contact: PoliticalContact): OpinionModifier[] {
  const { civic } = context;
  const perf = civic.performance;
  const modifiers: OpinionModifier[] = [
    { id: 'personal', label: 'Afinidad personal de partida', value: contact.trust },
    { id: 'eje', label: 'Distancia política con el Presidente', value: -round1(Math.abs(contact.axis - civic.president.axis) * .075) },
    { id: 'valores', label: 'Diferencias en valores sociales', value: -round1(Math.abs(contact.socialAxis - civic.president.socialAxis) * .055) },
  ];
  if (contact.kind !== 'familia') modifiers.push({
    id: 'gestion', label: 'Resultados del Gobierno',
    value: round1(clamp((3 - perf.inflation) * .55 + (perf.gdpGrowth - 2) * .8 + (perf.stability - 70) * .12, -9, 9)),
    detail: 'Precios, crecimiento y estabilidad se valoran cada día.',
  });
  if (contact.familyRole) modifiers.push({ id: 'parentesco', label: contact.familyRole, value: 8 });
  modifiers.push({ id: 'corrupcion', label: 'Desconfianza por corrupción', value: -round1(Math.max(0, corruptionIndex(civic, contact) - 25) * .35), detail: 'La percepción personal depende de los incidentes públicos, sus valores y su distancia con el Gobierno.' });
  if (Object.values(civic.cabinet).includes(contact.id)) modifiers.push({ id: 'cargo', label: 'Responsabilidad en el Gobierno', value: 6 });
  for (const text of Object.values(civic.enacted)) {
    const opinion = policyPreference(contact, text, civic).value;
    if (Math.abs(opinion) >= 1) modifiers.push({ id: `ley-${LAW_BY_ID[text.lawId].policyId}`, label: LAW_BY_ID[text.lawId].title, value: round1(opinion * .17), detail: lawTitle(text) });
  }
  const personalModifiers = contact.modifiers.filter(row => !row.relationshipPlayerId
    || !context.constitution || row.relationshipPlayerId === context.constitution.playerPersonId);
  modifiers.push(...activeOpinionModifiers(personalModifiers, context.currentDate));
  return modifiers;
}

export function relationshipExplanation(context: PersonalContext, contact: PoliticalContact, owner = relationshipOwner(context.civic, contact)): Explanation {
  if (owner.kind === 'person') return explainTotal([...relationshipDrivers(context, contact), ...managementRelationship(context, contact)]);
  if (owner.kind === 'organization') return groupExplanation(context, owner.id);
  const party = owner.kind === 'party' && context.politics?.parties.find(row => row.id === owner.id);
  if (party) return partyRelationship(context, party);
  return explainTotal([{ id: 'base', label: 'Posición institucional de partida', value: 50 },
    ...activeOpinionModifiers(relationshipModifiers(context, owner), context.currentDate)]);
}

export function groupExplanation(context: PersonalContext, groupId: string): Explanation {
  const org = organizationById(context.civic, groupId);
  if (!org) return explainTotal([{ id: 'base', label: 'Posición de referencia', value: 50 }]);
  const { civic } = context;
  const publicAffinity = 1 - (Math.abs(org.axis - ideologyMean(civic.ideology.economic))
    + Math.abs(org.socialAxis - ideologyMean(civic.ideology.social))) / 200;
  const rows: OpinionModifier[] = [
    { id: 'base', label: 'Posición inicial', value: 50 },
    { id: 'eje', label: 'Distancia política con la Presidencia', value: -round1(Math.abs(org.axis - civic.president.axis) * .034
      + Math.abs(org.socialAxis - civic.president.socialAxis) * .025) },
    { id: 'afinidad-social', label: 'Afinidad ideológica con la población', value: round1((publicAffinity - .5) * org.reach * .035) },
    { id: 'corrupcion', label: 'Corrupción percibida', value: -round1(Math.max(0, corruptionIndex(civic) - 25) * .158) },
  ];
  const priority = CIVIC_ISSUES.reduce((top, issue) => Math.abs(org.interests[issue] ?? 0) > Math.abs(org.interests[top] ?? 0) ? issue : top);
  for (const text of Object.values(civic.enacted)) {
    const preference = preferenceFor(org, text, civic, org, org.id, priority, false).value;
    if (Math.abs(preference) >= 1) rows.push({ id: text.lawId, label: LAW_BY_ID[text.lawId].title, value: round1(preference * .26), detail: lawTitle(text) });
  }
  rows.push({ id: 'coste', label: 'Precios y actividad económica', value: round1(clamp((3 - context.civic.performance.inflation) * (org.category === 'patronal' ? .4 : 1.2) + (context.civic.performance.gdpGrowth - 2) * .9, -10, 10)) });
  const active = activeOpinionModifiers(civic.organizations[groupId]?.modifiers ?? [], context.currentDate);
  const recent = active.filter(modifier => !modifier.relationship);
  if (recent.length) {
    rows.push({ id: 'reacciones-publicas', label: 'Reacciones de la organización',
      value: clamp(sum(recent.map(modifier => modifier.value)), -15, 15),
      detail: recent.slice(-3).map(modifier => [modifier.label, modifier.detail].filter(Boolean).join('. ')).join('. ') });
  }
  const personal = leadershipRelationshipModifier(context, 'organization', groupId);
  if (personal) rows.push(personal);
  rows.push(...active.filter(modifier => modifier.relationship));
  return explainTotal(rows);
}

export function positionExplanation(contact: PoliticalContact, text: BillText, context: PersonalContext, pledged = false): Explanation {
  const { civic } = context;
  const preference = policyPreference(contact, text, civic, currentValue(civic, text.lawId));
  const own = relationshipExplanation(context, contact);
  const base = explainTotal([
    ...preference.modifiers.map(m => m.id === 'limite' ? { ...m, id: 'limite-intereses' } : m),
    { id: 'confianza', label: 'Valoración de la Presidencia', value: round1((own.value - 50) * .28), detail: `La valoración vigente es ${own.value} %. ` },
  ], -100, 100);
  if (!pledged) return base;
  return explainTotal([
    ...base.modifiers.map(m => m.id === 'limite' ? { ...m, id: 'limite-posicion' } : m),
    { id: 'compromiso', label: 'Respaldo comprometido en audiencia', value: Math.max(12, (100 - base.value) * contact.influence / 180) },
  ], -100, 100);
}

export function socialPosition(contact: PoliticalContact, text: BillText, civic: CivicState): number {
  return positionExplanation(contact, text, { civic }).value;
}

export function organizationOpinions(context: CivicContext): Record<string, number> {
  return Object.fromEntries(organizationsWithVoice(context.civic, context.constitution?.provisions).map(g => [g.id, groupExplanation(context, g.id).value]));
}

export interface OrganizationUnrestContribution {
  group: SocialGroup;
  interestWeight: number;
  mobilization: 'calma' | 'protesta' | 'huelga';
  opinion: number;
  rawContribution: number;
  contribution: number;
}

export interface IssueUnrestBreakdown {
  contributions: OrganizationUnrestContribution[];
  rawTotal: number;
  total: number;
}

/**
 * Single source of truth for per-organization and aggregate unrest contributions on a civic issue.
 * Evaluates every organization with voice without any presentation filter.
 */
export function issueOrganizationUnrest(
  context: CivicContext,
  issue: CivicIssue,
  opinions = organizationOpinions(context),
): IssueUnrestBreakdown {
  let rawTotal = 0;
  const contributions = organizationsWithVoice(context.civic, context.constitution?.provisions).map(group => {
    const interestWeight = Math.abs(group.interests[issue] ?? 0);
    const mobilization = context.civic.organizations[group.id]?.mobilization ?? 'calma';
    const opinion = opinions[group.id] ?? 50;
    const pressure = mobilization === 'huelga' ? 3 : mobilization === 'protesta' ? 2 : 0;
    const rawContribution = interestWeight * (Math.max(0, 40 - opinion) * .1 + pressure);
    rawTotal += rawContribution;
    return {
      group,
      interestWeight,
      mobilization,
      opinion,
      rawContribution,
      contribution: round1(rawContribution),
    };
  });
  return { contributions, rawTotal, total: round1(rawTotal) };
}

export function concernDrivers(context: CivicContext, issue: CivicIssue, opinions: Record<string, number>): OpinionModifier[] {
  const baseline = issueBaseline(issue, context.civic.performance);
  const debate = context.civic.bills.reduce((total, bill) => total +
    9 * (lawIssueWeights(LAW_BY_ID[bill.lawId]).find(([id]) => id === issue)?.[1] ?? 0), 0);
  const unrest = issueOrganizationUnrest(context, issue, opinions).total;
  return [
    { id: 'situacion', label: 'Situación social y económica', value: round1(baseline) },
    { id: 'debate', label: 'Debate parlamentario abierto', value: debate },
    { id: 'malestar', label: 'Malestar de los grupos afectados', value: unrest },
  ];
}

export function concernExplanation(context: CivicContext, issue: CivicIssue, opinions = organizationOpinions(context)): Explanation {
  const drivers = [...concernDrivers(context, issue, opinions), managementIssueExplanation(context.civic, issue, 'attention')];
  const difference = context.civic.attention[issue] - sum(drivers.map(d => d.value));
  return explainTotal([...drivers, { id: 'inercia', label: 'Evolución y acontecimientos recientes', value: difference, detail: 'La atención cambia progresivamente. Los acontecimientos relevantes y las reacciones públicas pueden moverla de inmediato.' }]);
}

/**
 * The electorate's ideological distribution is independent of parliamentary discipline and polls.
 */
export function electoratePolicySignal(context: CivicContext, text: BillText, fromValue?: number): number {
  const law = LAW_BY_ID[text.lawId];
  const direction = policyDirection(text, fromValue) * law.axis;
  const intensity = Math.min(1.6, policyIntensity(text, fromValue));
  const values = law.dimension === 'social' ? context.civic.ideology.social : context.civic.ideology.economic;
  return clamp(ideologyMean(values) * direction / 100 * intensity, -100, 100);
}

export function enactedIssueSupport(context: CivicContext): Partial<Record<CivicIssue, number>> {
  const pending = new Set(context.civic.pendingRepercussions.map(item => item.policyId));
  const support: Partial<Record<CivicIssue, number>> = {};
  for (const text of Object.values(context.civic.enacted)) {
    const law = LAW_BY_ID[text.lawId];
    if (pending.has(law.policyId)) continue;
    const signal = electoratePolicySignal(context, text);
    for (const [issue, weight] of lawIssueWeights(law)) {
      support[issue] = (support[issue] ?? 0) + signal * weight * (context.civic.policyExecution[law.policyId]?.progress ?? 1);
    }
  }
  return support;
}

function satisfactionDrivers(context: CivicContext, issue: CivicIssue, support: Partial<Record<CivicIssue, number>>): OpinionModifier[] {
  const conditions = clamp(-issueContextPressure(issue, context.civic.performance) * .65, -24, 24);
  const alignment = clamp((support[issue] ?? 0) * .42, -20, 20);
  const ordinaryAttention = context.civic.attention[issue] - appliedManagementIssue(context.civic, issue).attention;
  const unattended = clamp(Math.max(0, ordinaryAttention - 53) * .55 - Math.max(0, alignment) * .55, 0, 19);
  const salary = issue === 'fiscalidad' ? sustainedRemuneration(context) : undefined;
  return [
    { id: 'partida', label: 'Valoración de referencia', value: 50 },
    { id: 'indicadores', label: 'Indicadores nacionales relacionados', value: round1(conditions), detail: 'Precios, actividad, estabilidad y deuda se usan donde aportan contexto al asunto.' },
    { id: 'preferencias', label: 'Afinidad con las medidas vigentes', value: round1(alignment), detail: 'Se estima a partir de las preferencias del electorado y de las medidas sobre este asunto.' },
    { id: 'preocupacion', label: 'Presión de una preocupación persistente', value: -round1(unattended) },
    ...(salary?.value ? [{ id: 'remuneracion-vigente', label: 'Remuneración presidencial vigente', value: salary.value, detail: salary.detail }] : []),
  ];
}

export function satisfactionExplanation(context: CivicContext, issue: CivicIssue, support = enactedIssueSupport(context)): Explanation {
  const drivers = [...satisfactionDrivers(context, issue, support), managementIssueExplanation(context.civic, issue, 'satisfaction')];
  return explainTotal([...drivers, {
    id: 'evolucion', label: 'Reacciones recientes y evolución acumulada',
    value: context.civic.satisfaction[issue] - sum(drivers.map(row => row.value)),
  }]);
}

/** Applies a set of issue effects once and returns the actual, clamped changes. */
export function applyIssueChanges(civic: CivicState, changes: readonly IssueChange[]) {
  const combined = new Map<CivicIssue, IssueChange>();
  for (const change of changes) {
    const previous = combined.get(change.issue);
    combined.set(change.issue, previous ? {
      issue: change.issue, attention: previous.attention + change.attention, satisfaction: previous.satisfaction + change.satisfaction,
    } : change);
  }
  if (!combined.size) return { civic, changes: [] as IssueChange[] };
  const attention = { ...civic.attention };
  const satisfaction = { ...civic.satisfaction };
  const attentionTrend = { ...civic.attentionTrend };
  const issueAdjustments = { ...civic.management?.issueAdjustments };
  const actual: IssueChange[] = [];
  for (const { issue, attention: concern, satisfaction: approval } of combined.values()) {
    attention[issue] = round1(clamp(attention[issue] + concern));
    satisfaction[issue] = round1(clamp(satisfaction[issue] + approval));
    const attentionChange = round1(attention[issue] - civic.attention[issue]);
    const satisfactionChange = round1(satisfaction[issue] - civic.satisfaction[issue]);
    attentionTrend[issue] = attentionChange;
    if (attentionChange || satisfactionChange) actual.push({ issue, attention: attentionChange, satisfaction: satisfactionChange });
    const adjustment = issueAdjustments[issue];
    if (adjustment) {
      // An immediate reaction can reach the limit of the indicator and clip the sustained share.
      const baseConcern = round1(clamp(civic.attention[issue] - adjustment.attention + concern));
      const baseApproval = round1(clamp(civic.satisfaction[issue] - adjustment.satisfaction + approval));
      const next = { attention: round1(attention[issue] - baseConcern), satisfaction: round1(satisfaction[issue] - baseApproval) };
      if (next.attention || next.satisfaction) issueAdjustments[issue] = next;
      else delete issueAdjustments[issue];
    }
  }
  const management = civic.management && { ...civic.management, issueAdjustments };
  return { civic: { ...civic, attention, satisfaction, attentionTrend, ...(management && { management }) }, changes: actual };
}

function easeAdjustment(from: number, to: number, rate: number) {
  const delta = to - from;
  return round1(from + Math.sign(delta) * Math.min(Math.abs(delta), Math.max(.1, Math.abs(delta) * rate)));
}

export function evolvePublicOpinion(context: CivicContext, opinions: Record<string, number>) {
  const { civic } = context;
  const support = enactedIssueSupport(context);
  const issueAdjustments: NonNullable<CivicState['management']>['issueAdjustments'] = {};
  const changes = CIVIC_ISSUES.map(issue => {
    const before = appliedManagementIssue(civic, issue);
    const goal = managementIssueGoal(civic, issue);
    const concern = civic.attention[issue] - before.attention;
    const approval = civic.satisfaction[issue] - before.satisfaction;
    const concernTarget = clamp(sum(concernDrivers(context, issue, opinions).map(row => row.value)));
    const approvalTarget = clamp(sum(satisfactionDrivers(context, issue, support).map(row => row.value)));
    const ordinaryConcern = round1(clamp(concern + (concernTarget - concern) * .085));
    const ordinaryApproval = round1(clamp(approval + (approvalTarget - approval) * .075));
    const attention = round1(clamp(ordinaryConcern + easeAdjustment(before.attention, goal.attention, .085)));
    const satisfaction = round1(clamp(ordinaryApproval + easeAdjustment(before.satisfaction, goal.satisfaction, .075)));
    const extra = { attention: round1(attention - ordinaryConcern), satisfaction: round1(satisfaction - ordinaryApproval) };
    if (extra.attention || extra.satisfaction) issueAdjustments[issue] = extra;
    return { issue, attention: attention - civic.attention[issue], satisfaction: satisfaction - civic.satisfaction[issue] };
  });
  const result = applyIssueChanges(civic, changes);
  if (civic.management) result.civic.management = { ...civic.management, issueAdjustments };
  return result;
}

export function issueManagementScore(civic: CivicState): number {
  let total = 0;
  let weights = 0;
  for (const issue of CIVIC_ISSUES) {
    const applied = appliedManagementIssue(civic, issue);
    const weight = Math.pow(Math.max(0, civic.attention[issue] - applied.attention - 12) / 88, 2);
    total += (civic.satisfaction[issue] - applied.satisfaction) * weight;
    weights += weight;
  }
  return weights ? total / weights : 50;
}

export function fadingPopularity(civic: CivicState, date: string) {
  return round1(sum(civic.president.modifiers.filter(row => row.fadesFrom).map(row => round1(fadingModifierValue(row, date)))));
}

export function organizationAudienceSupport(context: CivicContext) {
  let total = 0;
  let weights = 0;
  let voterTotal = 0;
  let voterWeights = 0;
  for (const g of organizationsWithVoice(context.civic, context.constitution?.provisions)) {
    const membership = Math.sqrt(g.members);
    const weight = g.reach * (.6 + membership * .2);
    const opinion = groupExplanation(context, g.id).value;
    total += opinion * weight;
    weights += weight;
    if (g.category !== 'medio') {
      const voterWeight = membership * (.5 + g.reach / 100);
      voterTotal += opinion * voterWeight;
      voterWeights += voterWeight;
    }
  }
  return { public: weights ? total / weights : 50, electoral: voterWeights ? voterTotal / voterWeights : 50 };
}

export function popularityExplanation(context: CivicContext, includeFading = true, organizedSupport = organizationAudienceSupport(context).public): Explanation {
  const { performance, president } = context.civic;
  const citizen = clamp(51 + (performance.stability - 70) * .4 + (performance.gdpGrowth - 2) * 2.4 + (3.5 - performance.inflation) * 2.2);
  const base = explainTotal([
    { id: 'ciudadanos', label: 'Situación económica y estabilidad · 40 %', value: round1(citizen * .4), detail: 'Responde a los precios, el crecimiento y la estabilidad.' },
    { id: 'organizaciones', label: 'Organizaciones · 35 %', value: round1(organizedSupport * .35),
      detail: 'Cada organización pesa según su alcance, implantación e influencia. Cuentan sus intereses, la relación con su dirección y cómo hayas atendido los acuerdos.' },
    { id: 'inquietudes', label: 'Gestión de las inquietudes sociales · 25 %', value: round1(issueManagementScore(context.civic) * .25), detail: 'La satisfacción en los asuntos de mayor preocupación pesa más. La gestión sostenida tiene su propio desglose.' },
    { id: 'corrupcion', label: 'Corrupción percibida del Gobierno', value: -round1(Math.max(0, corruptionIndex(context.civic) - 25) * .32) },
    ...managementPopularity(context),
    ...president.modifiers.filter(m => !m.fadesFrom && (!m.expiresOn || !context.currentDate || m.expiresOn > context.currentDate)),
  ]);
  if (!includeFading) return base;
  const fading = activeOpinionModifiers(president.modifiers.filter(m => m.fadesFrom), context.currentDate);
  if (!fading.length) return base;
  return explainTotal([...base.modifiers.map(row => row.id === 'limite' ? { ...row, id: 'limite-base', label: 'Límite antes del efecto temporal' } : row), ...fading]);
}

export function votePreference(context: CivicContext, contact: PoliticalContact, text: BillText): Explanation {
  const law = LAW_BY_ID[text.lawId];
  const opinion = policyPreference(contact, text, context.civic, currentValue(context.civic, law.id));
  const owner = relationshipOwner(context.civic, contact);
  const party = owner.kind === 'party' && context.politics.parties.find(row => row.id === owner.id);
  const relation = party ? partyPoliticalAlignment(party, context.currentDate) : relationshipExplanation(context, contact, owner);
  return explainTotal([
    { id: 'afinidad-ley', label: 'Postura personal sobre la medida', value: round1(opinion.value * .3) },
    { id: 'relacion-presidente', label: party ? 'Relación política con la Presidencia' : 'Relación con el Presidente', value: round1((relation.value - 50) * .45) },
  ], -100, 100);
}
