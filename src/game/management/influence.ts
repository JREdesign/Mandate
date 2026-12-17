import { organizationMemberships } from '../affiliations';
import { formatCalendarDateShort } from '../calendar';
import { personalPriority } from '../characters';
import { currentGovernment } from '../constitution/rules';
import { organizationById } from '../organizations';
import { round1 } from '../policies';
import type { CivicIssue, CivicState, GameState, OpinionModifier, PoliticalContact } from '../types';
import { MANAGEMENT_AREAS, MANAGEMENT_PROFILES, type ManagementArea } from './catalog';
import type { IssueAdjustment, ManagementSituation } from './model';

type ExecutiveContext = Pick<GameState, 'civic'> & Partial<Pick<GameState, 'constitution'>>;
const ZERO: IssueAdjustment = { attention: 0, satisfaction: 0 };

function playerManagement({ civic, constitution }: ExecutiveContext) {
  const management = civic.management;
  return management && constitution && management.incumbentId === constitution.playerPersonId
    && currentGovernment({ constitution })?.personId === management.incumbentId ? management : undefined;
}

function combinedModifiers(context: ExecutiveContext, valueFor: (id: ManagementArea, score: number) => number) {
  const management = playerManagement(context);
  if (!management) return [];
  const candidates = MANAGEMENT_AREAS.flatMap(id => {
    const situation = management.areas[id];
    if (!situation?.responsibility) return [];
    const value = valueFor(id, situation.responsibility);
    return value ? [{ id, value, situation }] : [];
  });
  const used = [false, true].flatMap(positive => candidates.filter(entry => (entry.value > 0) === positive)
    .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
    .map((entry, index) => ({ ...entry, weight: index === 0 ? 1 : .45 })));
  return used.map(({ id, value, weight, situation }): OpinionModifier => ({
    id: 'gestion-sostenida-' + id,
    label: (value > 0 ? situation.favorableLabel : situation.adverseLabel) ?? 'Resultados sostenidos',
    value: round1(value * weight),
    detail: `${situationEvidence(situation)} Valoración acumulada desde el ${formatCalendarDateShort(management.since)}.${weight < 1
      ? ' Pesa un 45 % por coincidir con otra evolución económica del mismo signo.' : ''}`,
  })).filter(item => item.value !== 0);
}

export function managementPopularity(context: ExecutiveContext) {
  return combinedModifiers(context, (id, score) => {
    const scale = MANAGEMENT_PROFILES[id].popularity;
    return score * (score < 0 ? scale.loss : scale.gain);
  });
}

export function managementRelationship(context: ExecutiveContext, person: PoliticalContact) {
  const { civic, constitution } = context;
  if (person.kind === 'familia' || person.familyRole || person.foreignOffice || person.deceased || person.retiredOn
    || person.id === constitution?.playerPersonId || person.nationId && person.nationId !== civic.management?.nationId) return [];
  if (!playerManagement(context)) return [];
  const organizations = organizationMemberships(person, civic).map(id => organizationById(civic, id)!);
  const priority = personalPriority(civic, person);
  return combinedModifiers(context, (id, score) => {
    const profile = MANAGEMENT_PROFILES[id];
    const topics = Object.keys(profile.issues) as CivicIssue[];
    const responsibility = civic.cabinet[profile.ministry] === person.id || person.kind === 'director' && person.affiliationId === profile.ministry;
    const interest = Math.max(0, ...organizations.flatMap(org => topics.map(topic => Math.abs(org.interests[topic] ?? 0))));
    const preference = topics.includes(priority) ? .20 : person.publicProfile?.interests.some(topic => topics.includes(topic)) ? .10 : 0;
    const sensitivity = Math.min(1, .10 + (responsibility ? .65 : 0) + interest * .56 + preference
      + (person.trait === 'pragmatismo' ? .10 : 0));
    return score * (score < 0 ? 10 : 8) * sensitivity;
  }).map(item => ({ ...item, detail: item.detail + ' La reacción depende de sus responsabilidades e intereses en el asunto.' }));
}

const issueAreas = new Map<CivicIssue, ManagementArea>(MANAGEMENT_AREAS.flatMap(id =>
  (Object.keys(MANAGEMENT_PROFILES[id].issues) as CivicIssue[]).map(issue => [issue, id])));

export function managementIssueGoal(civic: CivicState, issue: CivicIssue): IssueAdjustment {
  const id = issueAreas.get(issue);
  const level = id && civic.management?.areas[id]?.level;
  if (!id || !level) return ZERO;
  const weight = MANAGEMENT_PROFILES[id].issues[issue]!;
  return { attention: round1(-level * 8 * weight), satisfaction: round1(level * (level < 0 ? 11 : 9) * weight) };
}

export const appliedManagementIssue = (civic: CivicState, issue: CivicIssue) => civic.management?.issueAdjustments?.[issue] ?? ZERO;

export function managementIssueExplanation(civic: CivicState, issue: CivicIssue, metric: keyof IssueAdjustment): OpinionModifier {
  const id = issueAreas.get(issue);
  const situation = id && civic.management?.areas[id];
  return {
    id: 'gestion-sostenida', label: 'Resultados sostenidos de la gestión',
    value: appliedManagementIssue(civic, issue)[metric],
    ...(situation && { detail: situationEvidence(situation) }),
  };
}

export function situationEvidence(situation: ManagementSituation) {
  return situation.observation?.detail ?? 'La valoración de los cierres anteriores pierde fuerza mientras faltan datos comparables.';
}
