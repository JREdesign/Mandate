import { baselineAttention, personalPriority } from './characters';
import { GROUP_BY_ID, ISSUES, LAW_BY_ID, SOCIAL_GROUPS } from './civicData';
import { corruptionIndex } from './integrity';
import { billValue, clamp, currentValue, lawTitle, policyIntensity, round1, sum } from './policies';
import type { BillText, CivicIssue, CivicState, OpinionModifier, PoliticalContact, PoliticalSystemState } from './types';

export interface Explanation {
  value: number;
  modifiers: OpinionModifier[];
}
export type CivicContext = { civic: CivicState; politics: PoliticalSystemState; currentDate?: string };

export function explainTotal(modifiers: OpinionModifier[], min = 0, max = 100): Explanation {
  const result = modifiers.map(m => ({ ...m, value: round1(m.value) })).filter(m => m.value !== 0);
  const raw = round1(sum(result.map(m => m.value)));
  const value = round1(clamp(raw, min, max));
  if (raw !== value) result.push({ id: 'limite', label: 'Límite del indicador', value: round1(value - raw) });
  return { value, modifiers: result };
}

export function policyPreference(contact: PoliticalContact, text: BillText, civic: CivicState, fromValue?: number): Explanation {
  const law = LAW_BY_ID[text.lawId];
  const org = GROUP_BY_ID[contact.affiliationId];
  const direction = Math.sign(billValue(text) - (fromValue ?? law.control?.baseline ?? 0));
  const axis = law.axis * direction;
  const characterAxis = law.dimension === 'social' ? contact.socialAxis : contact.axis;
  const strength = policyIntensity(text, fromValue);
  const interest = org?.interests[law.issue] ?? 0;
  const economic = characterAxis * axis / 10000 * (contact.trait === 'conviccion' ? 23 : 15) * strength;
  const direct = law.groupEffects?.[contact.affiliationId];
  const material = (direct === undefined ? interest * Math.sign(axis) : direct * direction) * (32 + civic.attention[law.issue] * .23) * strength;
  const priority = personalPriority(civic, contact) === law.issue;
  return explainTotal([
    { id: 'ideologia', label: law.dimension === 'social' ? 'Valores y libertades' : 'Tendencia económica', value: round1(economic), detail: `Afinidad personal con la dirección de «${law.title}».` },
    { id: 'intereses', label: org ? 'Intereses de su organización' : 'Interés personal', value: round1(material), detail: `La atención pública sobre este asunto es ${Math.round(civic.attention[law.issue])}/100.` },
    { id: 'prioridad', label: `Prioridad personal · ${ISSUES[law.issue]}`, value: priority ? round1(characterAxis * axis / 10000 * 12 * strength) : 0, detail: 'Este asunto le importa especialmente y refuerza su postura individual.' },
  ], -100, 100);
}

export function relationshipExplanation(context: Pick<CivicContext, 'civic' | 'currentDate'>, contact: PoliticalContact): Explanation {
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
  modifiers.push(...contact.modifiers.filter(m => !m.expiresOn || !context.currentDate || m.expiresOn > context.currentDate));
  return explainTotal(modifiers);
}

export function groupExplanation(context: CivicContext, groupId: string): Explanation {
  const org = GROUP_BY_ID[groupId];
  const leader = context.civic.contacts.find(c => c.kind === 'social' && c.affiliationId === groupId)!;
  const personal = relationshipExplanation(context, leader).value;
  const rows: OpinionModifier[] = [
    { id: 'base', label: 'Posición inicial', value: 50 },
    { id: 'portavoz', label: `Influencia de ${leader.name}`, value: round1((personal - 50) * .45), detail: `Relación del representante con el Presidente ${personal}/100.` },
  ];
  for (const text of Object.values(context.civic.enacted)) {
    const preference = policyPreference(leader, text, context.civic).value;
    if (Math.abs(preference) >= 1) rows.push({ id: text.lawId, label: LAW_BY_ID[text.lawId].title, value: round1(preference * .26), detail: lawTitle(text) });
  }
  rows.push({ id: 'coste', label: 'Precios y actividad económica', value: round1(clamp((3 - context.civic.performance.inflation) * (org.category === 'patronal' ? .4 : 1.2) + (context.civic.performance.gdpGrowth - 2) * .9, -10, 10)) });
  return explainTotal(rows);
}

export function positionExplanation(contact: PoliticalContact, text: BillText, civic: CivicState, pledged = false): Explanation {
  const preference = policyPreference(contact, text, civic, currentValue(civic, text.lawId));
  const own = relationshipExplanation({ civic }, contact);
  const base = explainTotal([
    ...preference.modifiers.map(m => m.id === 'limite' ? { ...m, id: 'limite-intereses' } : m),
    { id: 'confianza', label: 'Relación con el Presidente', value: round1((own.value - 50) * .28), detail: `Su valoración personal es ${own.value}/100.` },
  ], -100, 100);
  if (!pledged) return base;
  return explainTotal([
    ...base.modifiers.map(m => m.id === 'limite' ? { ...m, id: 'limite-posicion' } : m),
    { id: 'compromiso', label: 'Respaldo comprometido en audiencia', value: Math.max(12, (100 - base.value) * contact.influence / 180) },
  ], -100, 100);
}

export function socialPosition(contact: PoliticalContact, text: BillText, civic: CivicState): number {
  return positionExplanation(contact, text, civic).value;
}

export function organizationOpinions(context: CivicContext): Record<string, number> {
  return Object.fromEntries(SOCIAL_GROUPS.map(g => [g.id, groupExplanation(context, g.id).value]));
}

export function concernDrivers(context: CivicContext, issue: CivicIssue, opinions: Record<string, number>): OpinionModifier[] {
  const baseline = baselineAttention(context.civic.performance)[issue];
  const debate = context.civic.bills.filter(b => LAW_BY_ID[b.lawId].issue === issue).length * 9;
  const unrest = SOCIAL_GROUPS.reduce((total, g) => total + Math.max(0, 40 - opinions[g.id]) * Math.abs(g.interests[issue] ?? 0) * .1, 0);
  return [
    { id: 'situacion', label: 'Situación social y económica', value: round1(baseline) },
    { id: 'debate', label: 'Debate parlamentario abierto', value: debate },
    { id: 'malestar', label: 'Malestar de los grupos afectados', value: round1(unrest) },
  ];
}

export function concernExplanation(context: CivicContext, issue: CivicIssue, opinions = organizationOpinions(context)): Explanation {
  const drivers = concernDrivers(context, issue, opinions);
  const difference = context.civic.attention[issue] - sum(drivers.map(d => d.value));
  return explainTotal([...drivers, { id: 'inercia', label: 'Noticias recientes y evolución acumulada', value: difference, detail: 'La atención se acerca al nivel que marcan estos factores un 8,5 % al día. Una noticia sobre el asunto añade seis puntos.' }]);
}

export function popularityExplanation(context: CivicContext): Explanation {
  const { performance, president } = context.civic;
  const citizen = clamp(51 + (performance.stability - 70) * .4 + (performance.gdpGrowth - 2) * 2.4 + (3.5 - performance.inflation) * 2.2);
  let total = 0;
  let weights = 0;
  for (const g of SOCIAL_GROUPS) {
    const weight = g.reach * (.6 + Math.sqrt(g.members) * .2);
    total += groupExplanation(context, g.id).value * weight;
    weights += weight;
  }
  return explainTotal([
    { id: 'ciudadanos', label: 'Opinión ciudadana · 50 %', value: round1(citizen / 2), detail: 'Responde a los precios, el crecimiento y la estabilidad.' },
    { id: 'organizaciones', label: 'Personalidades y organizaciones · 50 %', value: round1(total / weights / 2), detail: 'Cada organización pesa según su audiencia, implantación e influencia.' },
    { id: 'corrupcion', label: 'Corrupción percibida del Gobierno', value: -round1(Math.max(0, corruptionIndex(context.civic) - 25) * .32) },
    ...president.modifiers.filter(m => !m.expiresOn || !context.currentDate || m.expiresOn > context.currentDate),
  ]);
}

export function votePreference(context: CivicContext, contact: PoliticalContact, text: BillText): Explanation {
  const law = LAW_BY_ID[text.lawId];
  const opinion = policyPreference(contact, text, context.civic, currentValue(context.civic, law.id));
  return explainTotal([
    { id: 'afinidad-ley', label: 'Postura personal sobre la medida', value: round1(opinion.value * .3) },
    { id: 'relacion-presidente', label: 'Relación con el Presidente', value: round1((relationshipExplanation(context, contact).value - 50) * .45) },
  ], -100, 100);
}
