import { partyMembership } from '../affiliations';
import { MAX_LEVEL, levelFactor } from '../budgetLevels';
import { formatCalendarDateShort } from '../calendar';
import { playerCharacter, personalPriority } from '../characters';
import { LAW_BY_ID } from '../civicData';
import { canOfferCommitment, commitmentOwner, contactCommitments, type Commitment } from '../commitments';
import { findReform, reformTitle } from '../constitution/model';
import { canTakeDirectExecutiveDecision, partyRecognized } from '../constitution/rules';
import { companyPost, featuredCompanies, underPublicControl } from '../enterprises/queries';
import { activeCommitmentExtension, confirmDialogueProposal, dialogueAvailable, dialogueProposalScore, resolveCommitmentExtension, type DialogueTopic } from '../interlocution';
import { budgetChangeAvailable } from '../interior/budget';
import { justiceBudgetAvailable } from '../justice/budget';
import { meetingAssessment, meetingUnavailable, resolveMeetingProposal, type AgreedMeetingAction, type MeetingSubject } from '../meetings';
import { getMinistryTitle, MINISTRIES } from '../ministries';
import { appointmentPost, CHIEF_OF_STAFF_POST, postHolder } from '../personnel';
import { isReformMatter, matterTitle, type ParliamentaryMatter } from '../parliament';
import { organizationById } from '../organizations';
import { billValue, clamp, lawTitle } from '../policies';
import { relationshipKey, relationshipOwner, sameRelationship, type RelationshipOwner } from '../relationships';
import type { GameState, PoliticalContact, ScheduledEvent } from '../types';
import type { ProposalElement, ProposalKind, ProposalSide } from './model';

export interface ProposalContext {
  state: GameState;
  person: PoliticalContact;
  meeting: ScheduledEvent;
  matters: ParliamentaryMatter[];
  topics: DialogueTopic[];
}

export interface ElementCard {
  title: string;
  detail?: string;
  amount?: string;
  explanation?: string;
  replacement?: string;
}

type Element<K extends ProposalKind> = Extract<ProposalElement, { kind: K }>;
type Resolution = { state: GameState; reply?: string; commitmentId?: string };
type Executable = Exclude<ProposalElement, Element<'ideology'>>;
type OperatingFamily<K extends Executable['kind']> = {
  label: string;
  side: ProposalSide;
  options: (context: ProposalContext, source?: Commitment) => Element<K>[];
  card: (context: ProposalContext, item: Element<K>, source?: Commitment) => ElementCard;
  unavailable: (context: ProposalContext, item: Element<K>, source?: Commitment) => string | undefined;
  score: (context: ProposalContext, item: Element<K>, source?: Commitment) => number;
  alternatives?: (context: ProposalContext, item: Element<K>, source?: Commitment) => Element<K>[];
  scope: (context: ProposalContext, item: Element<K>) => RelationshipOwner;
  goal: (item: Element<K>) => string;
  execute: (context: ProposalContext, item: Element<K>, agreementId: string, source?: Commitment) => Resolution;
};

const appointmentSubject = (postId: string): MeetingSubject => postId.startsWith('ministro-')
  ? { portfolioId: postId.slice('ministro-'.length) } : { postId };

function appointmentLabel(context: ProposalContext, postId: string): string {
  if (postId === CHIEF_OF_STAFF_POST) return 'Jefatura de Gabinete';
  const portfolio = MINISTRIES.find(item => `ministro-${item.id}` === postId);
  return portfolio ? getMinistryTitle(portfolio.id) : appointmentPost(context.state, postId)?.role ?? postHolder(context.state, postId)?.role ?? 'Cargo de personal';
}

export function appointmentElement(context: ProposalContext, postId: string): Element<'appointment'> {
  return { kind: 'appointment', postId, incumbentId: postHolder(context.state, postId)?.id ?? null };
}

function appointmentOptions(context: ProposalContext) {
  const { state, meeting } = context;
  const target = meeting.meeting?.target?.postId;
  const publicVacancies = featuredCompanies(state).filter(underPublicControl).flatMap(company => {
    const id = companyPost(company.id);
    return appointmentPost(state, id) ? [id] : [];
  });
  const posts = new Set([CHIEF_OF_STAFF_POST, ...MINISTRIES.map(row => `ministro-${row.id}`),
    ...Object.values(state.civic.vacantPosts).filter(post => post.kind !== 'ministro').map(post => post.postId), ...publicVacancies, ...(target ? [target] : [])]);
  return [...posts].map(postId => appointmentElement(context, postId));
}

function appointmentFit(context: ProposalContext, item: Element<'appointment'>) {
  const { state, person } = context;
  const ministry = appointmentSubject(item.postId).portfolioId;
  if (person.previousPost?.postId === item.postId) return 14;
  if (ministry === 'sanidad' && /médic|medicin|sanidad|salud/i.test(person.profession ?? '')) return 12;
  if (item.postId === CHIEF_OF_STAFF_POST) return person.kind === 'asesor' || person.formerAdvisor ? 9 : 0;
  const priority = personalPriority(state.civic, person);
  return ministry && Object.values(LAW_BY_ID).some(law => law.ministry === ministry && (law.issue === priority || law.relatedIssues?.includes(priority))) ? 7 : 0;
}

function meetingResult(context: ProposalContext, action: AgreedMeetingAction, subject: MeetingSubject = {}): Resolution {
  const { state, person } = context;
  const next = resolveMeetingProposal(state, person.id, action, subject, true);
  return { state: next, reply: next.civic.contacts.find(row => row.id === person.id)?.interactions.at(-1)?.reply };
}

const appointment: OperatingFamily<'appointment'> = {
  label: 'Ofrecer nombramiento', side: 'offered', options: appointmentOptions,
  card: (context, item) => {
    const former = item.incumbentId && context.state.civic.contacts.find(row => row.id === item.incumbentId);
    const { person } = context;
    const circle = item.postId.startsWith('ministro-') && (person.familyRole || person.kind === 'asesor' || person.formerAdvisor);
    return { title: appointmentLabel(context, item.postId), detail: former ? `Relevo de ${former.name}` : 'Puesto vacante',
      replacement: former ? former.name : undefined,
      explanation: circle ? 'Nombrar a alguien del círculo personal puede elevar la corrupción percibida.'
        : 'El nombramiento se formaliza si acepta y conserva su identidad y trayectoria.' };
  },
  unavailable: (context, item) => {
    if ((postHolder(context.state, item.postId)?.id ?? null) !== item.incumbentId) return 'Ha cambiado el titular. Revisa el nombramiento.';
    return meetingUnavailable(context.state, context.person, 'nombrar', appointmentSubject(item.postId));
  },
  score: (context, item) => {
    const { state, person } = context;
    return meetingAssessment(state, person, 'nombrar', appointmentSubject(item.postId)).value
      + appointmentFit(context, item) + (state.leader.popularity - 50) * .14 - (person.kind === 'ministro' ? 8 : 0);
  },
  alternatives: (context, item) => appointmentOptions(context).filter(other => other.postId !== item.postId && appointmentFit(context, other) > appointmentFit(context, item))
    .sort((a, b) => appointmentFit(context, b) - appointmentFit(context, a)).slice(0, 3),
  scope: context => ({ kind: 'person', id: context.person.id }),
  goal: () => 'cargo', execute: (context, item) => meetingResult(context, 'nombrar', appointmentSubject(item.postId)),
};

function subjectTopic(context: ProposalContext, id: string, source?: Commitment) {
  return (source?.topic.id === id ? source.topic : undefined) ?? context.topics.find(topic => topic.id === id);
}

export function commitmentElement(context: ProposalContext, topic: DialogueTopic): Element<'commitment'> {
  return { kind: 'commitment', topicId: topic.id, counterpart: relationshipOwner(context.state.civic, context.person),
    ...(topic.demand?.kind === 'allocation' && { threshold: topic.demand.threshold }) };
}

function conditionTopic(context: ProposalContext, item: Element<'commitment'>, source?: Commitment): DialogueTopic | undefined {
  const topic = subjectTopic(context, item.topicId, source);
  if (!topic?.demand) return undefined;
  const demand = topic.demand;
  if (demand.kind === 'bill') return item.threshold === undefined ? topic : undefined;
  const threshold = item.threshold;
  const baseline = demand.baseline ?? demand.threshold - 5;
  if (threshold === undefined || !Number.isInteger(threshold) || threshold <= baseline || threshold > Math.min(MAX_LEVEL, baseline + 15)) return undefined;
  return { ...topic, demand: { ...demand, threshold, baseline } };
}

function commitmentOptions(context: ProposalContext, source?: Commitment) {
  return (source ? [source.topic] : context.topics).flatMap(topic => {
    if (!topic.demand) return [];
    const initial = commitmentElement(context, topic);
    if (topic.demand.kind === 'bill') return [initial];
    const baseline = topic.demand.baseline ?? topic.demand.threshold - 5;
    const amounts = new Set([5, 10, 15].map(levels => Math.min(MAX_LEVEL, baseline + levels)));
    amounts.add(topic.demand.threshold);
    return [...amounts].sort((a, b) => a - b).map(threshold => ({ ...initial, threshold }));
  });
}

const commitment: OperatingFamily<'commitment'> = {
  label: 'Ofrecer compromiso', side: 'offered', options: commitmentOptions,
  card: (context, item, source) => {
    const topic = conditionTopic(context, item, source) ?? subjectTopic(context, item.topicId, source)
      ?? context.state.civic.interlocution?.commitments.find(row => row.topic.id === item.topicId)?.topic;
    if (item.threshold === undefined) return { title: topic?.title ?? 'Expediente legislativo', detail: 'Compromiso legislativo',
      explanation: 'La aprobación y la verificación siguen el procedimiento ordinario del expediente.' };
    const baseline = topic?.demand?.kind === 'allocation' ? topic.demand.baseline : undefined;
    return { title: topic?.title ?? 'Partida presupuestaria', detail: topic ? getMinistryTitle(topic.ministryId) : 'Compromiso presupuestario',
      amount: baseline === undefined ? `Nivel ${item.threshold}` : `+${item.threshold - baseline} niveles`,
      explanation: `La asignación acordada es el nivel ${item.threshold}, equivalente al ${Math.round(levelFactor(item.threshold) * 100)} % de la dotación ordinaria. Un cierre debe acreditar el pago.` };
  },
  unavailable: (context, item, source) => {
    const { state, person } = context;
    const owner = relationshipOwner(state.civic, person);
    if (!sameRelationship(item.counterpart, owner) || source && !sameRelationship(commitmentOwner(source), owner)) return 'Ya no representa a la contraparte de este compromiso.';
    if (source && source.topic.id !== item.topicId) return 'La oferta recibida trata otro asunto.';
    const topic = conditionTopic(context, item, source);
    if (!topic) return 'La condición ya no corresponde a una actuación vigente.';
    if (topic.demand?.kind === 'allocation') {
      const { ministryId, area, threshold } = topic.demand;
      if (!state.finance || !canTakeDirectExecutiveDecision(state)) return 'La Presidencia carece de competencias sobre la asignación de esta partida.';
      const valid = ministryId === 'interior' ? budgetChangeAvailable(state, area, threshold, true) : justiceBudgetAvailable(state, area, threshold, true);
      if (!valid) return 'El nivel de asignación no está disponible en esta partida.';
    }
    if (source ? !canOfferCommitment(state, owner, topic.demand, source.id) : !dialogueAvailable(state, person, topic, 'compromiso'))
      return 'La condición está satisfecha, tiene otro compromiso abierto o ya no se puede acordar.';
  },
  score: (context, item, source) => {
    const topic = conditionTopic(context, item, source)!;
    const demand = subjectTopic(context, item.topicId, source)?.demand;
    const fit = demand?.kind === 'allocation' && item.threshold !== undefined ? clamp((item.threshold - demand.threshold) * 2.4, -26, 18) : 0;
    return dialogueProposalScore(context.state, context.person, topic) + fit;
  },
  alternatives: (context, item, source) => commitmentOptions(context, source).filter(other => other.topicId === item.topicId
    && (other.threshold ?? 0) > (item.threshold ?? 0)).slice(0, 3),
  scope: (_context, item) => item.counterpart, goal: item => item.topicId,
  execute: (context, item, id, source) => confirmDialogueProposal(context.state, context.person, conditionTopic(context, item, source)!, 'compromiso', id, source?.id),
};

function revision(matter: ParliamentaryMatter) {
  return isReformMatter(matter) ? JSON.stringify([matter.procedure, Object.entries(matter.changes).sort()])
    : JSON.stringify([matter.lawId, matter.taxAction, billValue(matter), Object.entries(matter.provisions ?? {}).sort()]);
}

export function parliamentElement(context: ProposalContext, matter: ParliamentaryMatter, mode: Element<'parliament'>['mode']): Element<'parliament'> {
  return { kind: 'parliament', matterId: matter.id, revision: revision(matter), mode, actor: relationshipOwner(context.state.civic, context.person) };
}

const parliament: OperatingFamily<'parliament'> = {
  label: 'Solicitar respaldo legislativo', side: 'requested',
  options: context => context.matters.flatMap(matter => [parliamentElement(context, matter, 'support'), parliamentElement(context, matter, 'compromise')]),
  card: (context, item) => {
    const matter = context.matters.find(row => row.id === item.matterId);
    const archived = context.state.civic.history.find(row => row.id === item.matterId);
    const reform = findReform(context.state.constitution, item.matterId);
    return { title: matter ? matterTitle(matter) : archived ? lawTitle(archived) : reform ? reformTitle(reform) : 'Expediente legislativo',
      detail: item.mode === 'compromise' ? matter && isReformMatter(matter) ? 'Dialogar sobre el texto' : 'Apoyo al texto moderado' : 'Defender la iniciativa',
      explanation: item.mode === 'compromise' && matter && !isReformMatter(matter)
        ? 'Si se acepta, el expediente se acerca al valor vigente y el interlocutor compromete su respaldo.'
        : 'El respaldo queda registrado. Cada grupo conserva su voto y la decisión corresponde al pleno.' };
  },
  unavailable: (context, item) => {
    const { state, person } = context;
    const matter = context.matters.find(row => row.id === item.matterId);
    if (!matter || revision(matter) !== item.revision) return 'El expediente se ha cerrado o el texto ha cambiado.';
    if (!sameRelationship(item.actor, relationshipOwner(state.civic, person)) || item.actor.kind === 'party' && !partyRecognized(state.constitution, item.actor.id))
      return 'La personalidad ya no puede comprometer el respaldo de esa entidad.';
    return meetingUnavailable(state, person, item.mode === 'support' ? 'pedir' : 'negociar', { billId: item.matterId });
  },
  score: (context, item) => meetingAssessment(context.state, context.person, item.mode === 'support' ? 'pedir' : 'negociar', { billId: item.matterId }).value,
  alternatives: (_context, item) => item.mode === 'support' ? [{ ...item, mode: 'compromise' }] : [],
  scope: (_context, item) => item.actor, goal: item => item.matterId,
  execute: (context, item) => meetingResult(context, item.mode === 'support' ? 'pedir' : 'negociar', { billId: item.matterId }),
};

const publicSupport: OperatingFamily<'public-support'> = {
  label: 'Solicitar apoyo público', side: 'requested',
  options: context => context.topics.map(topic => ({ kind: 'public-support', topicId: topic.id, actor: relationshipOwner(context.state.civic, context.person) })),
  card: (context, item) => ({ title: subjectTopic(context, item.topicId)?.title ?? 'Actuación pública', detail: 'Declaración favorable',
    explanation: 'Su representante fijará una posición pública. La prensa y las repercusiones siguen sus canales ordinarios.' }),
  unavailable: (context, item) => {
    const { state, person } = context;
    const topic = subjectTopic(context, item.topicId);
    if (!topic || !sameRelationship(item.actor, relationshipOwner(state.civic, person))
      || item.actor.kind === 'party' && !partyRecognized(state.constitution, item.actor.id) || !dialogueAvailable(state, person, topic, 'apoyo'))
      return 'Este interlocutor no puede pronunciarse sobre el asunto en este momento.';
  },
  score: (context, item) => dialogueProposalScore(context.state, context.person, subjectTopic(context, item.topicId)!),
  scope: (_context, item) => item.actor, goal: item => item.topicId,
  execute: (context, item, id) => confirmDialogueProposal(context.state, context.person, subjectTopic(context, item.topicId)!, 'apoyo', id),
};

const affiliation: OperatingFamily<'affiliation'> = {
  label: 'Ofrecer afiliación', side: 'offered',
  options: ({ state }) => [{ kind: 'affiliation', partyId: state.politics.playerPartyId }],
  card: ({ state }, item) => ({ title: state.politics.parties.find(row => row.id === item.partyId)?.name ?? 'Partido de la Presidencia',
    detail: 'Afiliación política', explanation: 'Si acepta, se incorpora al partido mediante el procedimiento ordinario.' }),
  unavailable: ({ state, person }, item) => item.partyId !== state.politics.playerPartyId ? 'Ha cambiado tu partido.' : meetingUnavailable(state, person, 'afiliar'),
  score: ({ state, person }) => meetingAssessment(state, person, 'afiliar').value,
  scope: ({ person }) => ({ kind: 'person', id: person.id }),
  goal: item => item.partyId,
  execute: context => meetingResult(context, 'afiliar'),
};

const mobilization: OperatingFamily<'mobilization'> = {
  label: 'Desconvocar movilización', side: 'requested',
  options: ({ state, person }) => {
    const org = state.civic.organizations[person.affiliationId];
    return org && org.mobilization !== 'calma'
      ? [{ kind: 'mobilization', organizationId: person.affiliationId, since: org.lastActionDate }] : [];
  },
  card: ({ state }, item) => ({ title: organizationById(state.civic, item.organizationId)?.name ?? 'Organización',
    detail: 'Desconvocar movilización', explanation: 'La organización puede aceptar poner fin a la movilización vigente.' }),
  unavailable: ({ state, person }, item) => person.affiliationId !== item.organizationId
    || state.civic.organizations[item.organizationId]?.lastActionDate !== item.since
      ? 'La representación o la movilización ha cambiado.' : meetingUnavailable(state, person, 'calmar'),
  score: ({ state, person }) => meetingAssessment(state, person, 'calmar').value,
  scope: (_context, item) => ({ kind: 'organization', id: item.organizationId }),
  goal: item => item.since ?? item.organizationId,
  execute: context => meetingResult(context, 'calmar'),
};

const extension: OperatingFamily<'extension'> = {
  label: 'Ampliar un plazo', side: 'requested',
  options: ({ state, person }) => contactCommitments(state, person.id).flatMap(row => activeCommitmentExtension(state, person, row.id)
    ? [{ kind: 'extension', commitmentId: row.id, deadline: row.deadline }] : []),
  card: ({ state }, item) => {
    const row = state.civic.interlocution?.commitments.find(record => record.id === item.commitmentId);
    return { title: row?.topic.title ?? 'Compromiso', detail: 'Ampliación de plazo', amount: '+30 días',
      explanation: `La ampliación se solicita una sola vez. Vencimiento acordado al preparar la solicitud: ${formatCalendarDateShort(item.deadline)}.` };
  },
  unavailable: ({ state, person }, item) => activeCommitmentExtension(state, person, item.commitmentId)?.deadline === item.deadline
    ? undefined : 'El plazo ya no puede renegociarse.',
  score: ({ state, person }, item) => dialogueProposalScore(state, person, activeCommitmentExtension(state, person, item.commitmentId)!.topic),
  scope: ({ state, person }) => relationshipOwner(state.civic, person),
  goal: item => item.commitmentId,
  execute: ({ state, person }, item) => resolveCommitmentExtension(state, person, item.commitmentId, true),
};

const families: { [K in Executable['kind']]: OperatingFamily<K> } = {
  appointment, commitment, parliament, 'public-support': publicSupport, affiliation, mobilization, extension,
};
const familyFor = <K extends Executable['kind']>(kind: K): OperatingFamily<K> => families[kind];
export const isSubstantive = (item: ProposalElement): item is Executable => item.kind !== 'ideology';

export function ideologicalArgument(context: ProposalContext) {
  const { state, person } = context;
  const player = playerCharacter(state);
  const playerPartyId = (player && partyMembership(player)) ?? state.politics.playerPartyId;
  const otherId = partyMembership(person);
  const playerParty = state.politics.parties.find(row => row.id === playerPartyId);
  const otherParty = state.politics.parties.find(row => row.id === otherId);
  if (!playerParty || !otherParty) return undefined;
  const distance = Math.abs(playerParty.axis - otherParty.axis);
  return { from: playerParty.acronym, to: otherParty.acronym, score: 9 * clamp(1 - distance / 100, 0, 1) };
}

export const proposalFamily = (kind: ProposalKind) => kind === 'ideology' ? { label: 'Motivos ideológicos', side: 'offered' as const } : familyFor(kind);
export const proposalCard = (context: ProposalContext, element: ProposalElement, source?: Commitment): ElementCard => {
  if (element.kind !== 'ideology') return familyFor(element.kind).card(context, element, source);
  const affinity = ideologicalArgument(context);
  return { title: 'Motivos ideológicos', detail: affinity ? `${affinity.from} · ${affinity.to}` : undefined,
    explanation: affinity && affinity.score > 0 ? 'La cercanía entre las posiciones de ambos partidos ayuda a defender estas condiciones.'
      : 'Las posiciones actuales dejan poco margen para un argumento ideológico.' };
};

export function proposalElementUnavailable(context: ProposalContext, item: ProposalElement, source?: Commitment) {
  if (item.kind === 'ideology') return ideologicalArgument(context) ? undefined : 'Hace falta un partido identificado en ambas partes.';
  if (!Object.hasOwn(families, item.kind)) return 'Actuación desconocida.';
  return familyFor(item.kind).unavailable(context, item, source);
}

export function availableProposalElements(context: ProposalContext, side: ProposalSide, source?: Commitment): ProposalElement[] {
  const options = Object.values(families).filter(family => family.side === side && (!source || family === commitment))
    .flatMap<ProposalElement>(family => family.options(context, source))
    .filter(item => !proposalElementUnavailable(context, item, source));
  return side === 'offered' && ideologicalArgument(context) ? [...options, { kind: 'ideology' }] : options;
}

export function elementTermsKey(item: ProposalElement): string {
  switch (item.kind) {
    case 'appointment': return JSON.stringify([item.kind, item.postId, item.incumbentId]);
    case 'commitment': return JSON.stringify([item.kind, item.topicId, relationshipKey(item.counterpart), item.threshold]);
    case 'parliament': return JSON.stringify([item.kind, item.matterId, item.revision, item.mode, relationshipKey(item.actor)]);
    case 'public-support': return JSON.stringify([item.kind, item.topicId, relationshipKey(item.actor)]);
    case 'affiliation': return JSON.stringify([item.kind, item.partyId]);
    case 'mobilization': return JSON.stringify([item.kind, item.organizationId, item.since]);
    case 'extension': return JSON.stringify([item.kind, item.commitmentId, item.deadline]);
    case 'ideology': return item.kind;
  }
}

export const counterpartyOf = (context: ProposalContext, item: Executable) => familyFor(item.kind).scope(context, item);
export const elementGoal = (item: Executable) => `${item.kind}/${familyFor(item.kind).goal(item)}`;
export const evaluateElement = (context: ProposalContext, item: Executable, source?: Commitment) => familyFor(item.kind).score(context, item, source);
export const alternativeElements = (context: ProposalContext, item: Executable, source?: Commitment): Executable[] =>
  familyFor(item.kind).alternatives?.(context, item, source) ?? [];
export const executeElement = (context: ProposalContext, item: Executable, id: string, source?: Commitment) =>
  familyFor(item.kind).execute(context, item, id, source);

export function recordProposalRefusal({ state, person }: ProposalContext, item: Executable) {
  switch (item.kind) {
    case 'appointment': return resolveMeetingProposal(state, person.id, 'nombrar', appointmentSubject(item.postId), false);
    case 'affiliation': return resolveMeetingProposal(state, person.id, 'afiliar', {}, false);
    case 'mobilization': return resolveMeetingProposal(state, person.id, 'calmar', {}, false);
    case 'extension': return resolveCommitmentExtension(state, person, item.commitmentId, false).state;
    default: return state;
  }
}

export function counterReason(context: ProposalContext, item: Executable, source?: Commitment) {
  if (item.kind === 'appointment') return `Estaría en disposición de asumir ${appointmentLabel(context, item.postId)}. Se ajusta mejor a mi trayectoria o a mis prioridades.`;
  if (item.kind === 'commitment') return `Podría aceptar un refuerzo mayor en ${subjectTopic(context, item.topicId, source)?.title.toLocaleLowerCase('es') ?? 'esta partida'}.`;
  if (item.kind === 'parliament') return 'Podría comprometer mi respaldo si acordamos el alcance del texto.';
  return 'Necesito que ajustemos las condiciones.';
}
