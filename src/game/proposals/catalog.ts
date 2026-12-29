import { partyMembership } from '../affiliations';
import { MAX_LEVEL, MIN_LEVEL } from '../budgetLevels';
import { formatCalendarDateShort } from '../calendar';
import { playerCharacter, personalPriority } from '../characters';
import { LAW_BY_ID } from '../civicData';
import { actionCategory, commitmentAction } from '../commitmentActions';
import { addNegotiatedCommitment, canOfferCommitment, commitmentOwner, contactCommitments, createCommitment, type Commitment, type CommitmentCondition } from '../commitments';
import { findReform, reformTitle } from '../constitution/model';
import { canTakeDirectExecutiveDecision, partyRecognized } from '../constitution/rules';
import { companyIdFromPost, companyPost, featuredCompanies, underPublicControl } from '../enterprises/queries';
import { activeCommitmentExtension, confirmDialogueProposal, confirmNegotiatedStatement, dialogueAvailable, dialogueProposalScore,
  dialogueTopicInterest, negotiatedStatementProblem, resolveCommitmentExtension, type DialogueTopic } from '../interlocution';
import { budgetChangeAvailable } from '../interior/budget';
import { justiceBudgetAvailable } from '../justice/budget';
import { meetingAssessment, meetingUnavailable, resolveMeetingProposal, type AgreedMeetingAction, type MeetingSubject } from '../meetings';
import type { PersonalTransfer } from '../estate/transfers';
import { MINISTRIES, type MinistryId } from '../ministries';
import { appointmentPost, appointmentPostTitle, CHIEF_OF_STAFF_POST, postHolder } from '../personnel';
import { retiredMinistryPost } from '../ministrySections';
import { isReformMatter, type ParliamentaryMatter } from '../parliament';
import { organizationById } from '../organizations';
import { billValue, clamp, valueLabel } from '../policies';
import { relationshipKey, relationshipOwner, sameRelationship, type RelationshipOwner } from '../relationships';
import type { GameState, NewsReference, PoliticalContact, ScheduledEvent } from '../types';
import type { ProposalElement, ProposalKind, ProposalSide } from './model';
import { asset, money } from './estateTerms';
import { initiative, secret } from './specialTerms';
import { international } from './internationalTerms';

export interface ProposalContext {
  state: GameState;
  person: PoliticalContact;
  meeting: ScheduledEvent;
  matters: ParliamentaryMatter[];
  topics: DialogueTopic[];
}

export interface ElementCard {
  title: string;
  category: string;
  ministryId?: MinistryId;
  scope?: string;
  condition?: CommitmentCondition;
  detail?: string;
  amount?: string;
  explanation?: string;
  replacement?: string;
}

export type Element<K extends ProposalKind> = Extract<ProposalElement, { kind: K }>;
type Resolution = { state: GameState; reply?: string; commitmentId?: string; reference?: NewsReference };
type Executable = Exclude<ProposalElement, Element<'ideology'>>;
export type OperatingFamily<K extends Executable['kind']> = {
  label: string;
  side: ProposalSide;
  bilateral?: true;
  options: (context: ProposalContext, source?: Commitment, side?: ProposalSide) => Element<K>[];
  card: (context: ProposalContext, item: Element<K>, source?: Commitment, side?: ProposalSide) => ElementCard;
  unavailable: (context: ProposalContext, item: Element<K>, source?: Commitment, side?: ProposalSide) => string | undefined;
  score: (context: ProposalContext, item: Element<K>, source?: Commitment, side?: ProposalSide) => number;
  alternatives?: (context: ProposalContext, item: Element<K>, source?: Commitment, side?: ProposalSide) => Element<K>[];
  scope: (context: ProposalContext, item: Element<K>) => RelationshipOwner;
  goal: (item: Element<K>) => string;
  transfer?: (context: ProposalContext, item: Element<K>, side: ProposalSide) => PersonalTransfer;
  execute: (context: ProposalContext, item: Element<K>, agreementId: string, source?: Commitment, side?: ProposalSide) => Resolution;
};

const appointmentSubject = (postId: string): MeetingSubject => postId.startsWith('ministro-')
  ? { portfolioId: postId.slice('ministro-'.length) } : { postId };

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
  return [...posts].filter(postId => !retiredMinistryPost(postId)).map(postId => appointmentElement(context, postId));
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
    const { state, person } = context;
    const ministerial = MINISTRIES.find(row => `ministro-${row.id}` === item.postId);
    const post = appointmentPost(state, item.postId) ?? postHolder(state, item.postId);
    const ministryId = ministerial?.id ?? MINISTRIES.find(row => row.id === post?.affiliationId)?.id;
    const circle = ministerial && (person.familyRole || person.kind === 'asesor' || person.formerAdvisor);
    const companyId = companyIdFromPost(person.postId);
    const company = companyId && state.enterprises?.companies[companyId];
    return { title: appointmentPostTitle(state, item.postId) ?? 'Cargo de personal', category: 'Nombramientos', ministryId,
      scope: item.postId === CHIEF_OF_STAFF_POST ? 'Presidencia' : companyIdFromPost(item.postId) ? 'Empresa pública' : undefined,
      detail: retiredMinistryPost(item.postId) ? 'Cargo suprimido' : former ? `Relevo de ${former.name}` : 'Puesto vacante',
      replacement: former ? former.name : undefined,
      explanation: company ? `Si acepta, deja la dirección de ${company.name} y conserva su identidad y trayectoria. ` +
        (underPublicControl(company) ? 'La dirección pública queda vacante.' : 'La empresa cubre su dirección en el siguiente cierre mensual.')
        : circle ? 'Nombrar a alguien del círculo personal puede elevar la corrupción percibida.'
          : 'El nombramiento se formaliza si acepta y conserva su identidad y trayectoria.' };
  },
  unavailable: (context, item) => {
    if (retiredMinistryPost(item.postId)) return 'Este cargo ministerial se ha suprimido.';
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

export function subjectTopic(context: ProposalContext, id: string, source?: Commitment) {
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
  if (demand.kind !== 'allocation') return demand.kind === 'bill' && item.threshold === undefined ? topic : undefined;
  const threshold = item.threshold;
  const baseline = demand.baseline ?? demand.threshold - 5;
  if (threshold === undefined || !Number.isInteger(threshold) || threshold <= baseline || threshold > Math.min(MAX_LEVEL, baseline + 15)) return undefined;
  return { ...topic, demand: { ...demand, threshold, baseline } };
}

function commitmentOptions(context: ProposalContext, source?: Commitment, side: ProposalSide = 'offered') {
  const topics = source ? [source.topic, ...context.topics.filter(topic => topic.id !== source.topic.id)] : context.topics;
  return topics.flatMap(topic => {
    if (!topic.demand) return [];
    if (side === 'requested' && (topic.demand.kind !== 'allocation' || context.state.civic.cabinet[topic.ministryId] !== context.person.id)) return [];
    const initial = commitmentElement(context, topic);
    if (topic.demand.kind !== 'allocation') return topic.demand.kind === 'bill' ? [initial] : [];
    const baseline = topic.demand.baseline ?? topic.demand.threshold - 5;
    const amounts = new Set([5, 10, 15].map(levels => Math.min(MAX_LEVEL, baseline + levels)));
    amounts.add(topic.demand.threshold);
    return [...amounts].sort((a, b) => a - b).map(threshold => ({ ...initial, threshold }));
  });
}

const commitment: OperatingFamily<'commitment'> = {
  label: 'Compromiso', side: 'offered', bilateral: true, options: commitmentOptions,
  card: (context, item, source, side) => {
    const topic = conditionTopic(context, item, source) ?? subjectTopic(context, item.topicId, source)
      ?? context.state.civic.interlocution?.commitments.find(row => row.topic.id === item.topicId)?.topic;
    const demand = topic?.demand;
    const condition = demand?.kind === 'allocation' && item.threshold !== undefined ? { ...demand, threshold: item.threshold } : demand;
    if (!condition) return item.threshold === undefined
      ? { title: 'Expediente legislativo', category: 'Leyes', detail: 'Expediente no disponible' }
      : { title: 'Partida presupuestaria', category: 'Presupuestos', amount: `Nivel ${item.threshold}` };
    const action = commitmentAction(context.state, condition);
    return { ...action, title: action.title ?? topic!.title, condition,
      detail: condition.kind === 'bill' ? 'Sacar adelante el expediente con el procedimiento vigente' : topic!.title !== action.title ? topic!.title : undefined,
      explanation: side === 'requested' ? 'El titular de la cartera se compromete a impulsar la asignación. El pago efectivo se comprueba al cierre del mes.' : undefined,
      amount: condition.kind === 'allocation' ? `Nivel ${condition.threshold}` : undefined };
  },
  unavailable: (context, item, source, side) => {
    const { state, person } = context;
    const owner = relationshipOwner(state.civic, person);
    if (!sameRelationship(item.counterpart, owner) || source && !sameRelationship(commitmentOwner(source), owner)) return 'Ya no representa a la contraparte de este compromiso.';
    const topic = conditionTopic(context, item, source);
    if (!topic) return 'La condición ya no corresponde a una actuación vigente.';
    if (side === 'requested' && (topic.demand?.kind !== 'allocation' || state.civic.cabinet[topic.ministryId] !== person.id))
      return 'La otra parte no tiene a su cargo esta actuación.';
    if (topic.demand?.kind === 'allocation') {
      const { ministryId, area, threshold } = topic.demand;
      if (!state.finance || !canTakeDirectExecutiveDecision(state)) return 'La Presidencia carece de competencias sobre la asignación de esta partida.';
      const valid = ministryId === 'interior' ? budgetChangeAvailable(state, area, threshold, true)
        : ministryId === 'justicia' ? justiceBudgetAvailable(state, area, threshold, true) : !!state.exterior
          && Object.hasOwn(state.exterior.levels, area) && Number.isInteger(threshold) && threshold >= MIN_LEVEL && threshold <= MAX_LEVEL;
      if (!valid) return 'El nivel de asignación no está disponible en esta partida.';
    }
    if (source?.topic.id === item.topicId ? !canOfferCommitment(state, owner, topic.demand, source.id) : !dialogueAvailable(state, person, topic, 'compromiso'))
      return 'La condición está satisfecha, tiene otro compromiso abierto o ya no se puede acordar.';
  },
  score: (context, item, source, side) => {
    const topic = conditionTopic(context, item, source)!;
    const demand = subjectTopic(context, item.topicId, source)?.demand;
    const fit = demand?.kind === 'allocation' && item.threshold !== undefined ? clamp((item.threshold - demand.threshold) * 2.4, -26, 18) : 0;
    return dialogueProposalScore(context.state, context.person, topic) + (side === 'requested' ? -Math.max(0, fit) - 13 : fit);
  },
  alternatives: (context, item, source) => commitmentOptions(context, source).filter(other => other.topicId === item.topicId
    && (other.threshold ?? 0) > (item.threshold ?? 0)).slice(0, 3),
  scope: (_context, item) => item.counterpart, goal: item => item.topicId,
  execute: (context, item, id, source, side) => {
    const topic = conditionTopic(context, item, source)!;
    if (side !== 'requested') return confirmDialogueProposal(context.state, context.person, topic, 'compromiso', id,
      source?.topic.id === topic.id ? source.id : undefined);
    const { state, person, meeting } = context;
    const base = createCommitment(state, person, topic, meeting.meeting!.visibility, 'aceptado');
    const commitmentId = `${id}/${item.topicId}`;
    return { commitmentId, state: addNegotiatedCommitment(state, { ...base, id: commitmentId, proposalId: id,
      responsible: { kind: 'person', id: person.id }, beneficiary: { kind: 'person', id: state.constitution.playerPersonId },
      officePostId: `ministro-${topic.ministryId}` }) };
  },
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
    const reform = matter && isReformMatter(matter) ? matter : findReform(context.state.constitution, item.matterId);
    const bill = matter && !isReformMatter(matter) ? matter : archived;
    const law = bill && LAW_BY_ID[bill.lawId];
    return { title: law?.title ?? (reform ? reformTitle(reform) : 'Expediente legislativo'), category: 'Leyes', ministryId: law?.ministry,
      scope: reform ? 'Constitución' : undefined,
      condition: bill && { kind: 'bill', lawId: bill.lawId, billId: bill.id },
      detail: item.mode === 'compromise' ? reform ? 'Dialogar sobre el texto' : 'Apoyo al texto moderado'
        : !reform && context.person.postId?.startsWith('diputado-') ? 'Comprometer su voto' : 'Defender la iniciativa',
      amount: bill && !bill.provisions ? bill.taxAction === 'suprimir' ? 'Supresión' : valueLabel(bill.lawId, billValue(bill)) : undefined,
      explanation: item.mode === 'compromise' && matter && !isReformMatter(matter)
        ? 'Si se acepta, el expediente se acerca al valor vigente y el interlocutor compromete su respaldo.'
        : !reform && context.person.postId?.startsWith('diputado-') ? 'El diputado compromete su propio voto mientras pueda ejercer el cargo. La aprobación depende del pleno.'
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
  label: 'Declaración pública', side: 'requested', bilateral: true,
  options: (context, _source, side = 'requested') => {
    const speaker = statementSpeaker(context, side);
    if (!speaker) return [];
    const actor = relationshipOwner(context.state.civic, speaker);
    return context.topics.flatMap(topic => [
      { kind: 'public-support', topicId: topic.id, actor }, { kind: 'public-support', topicId: topic.id, actor, withdraw: true },
    ] satisfies Element<'public-support'>[]);
  },
  card: (context, item) => {
    const topic = subjectTopic(context, item.topicId);
    const action = topic?.demand && commitmentAction(context.state, topic.demand);
    return { title: topic?.title ?? 'Actuación pública', ministryId: action?.ministryId ?? topic?.ministryId,
      category: 'Apoyo público', detail: item.withdraw ? 'Retirada pública del respaldo' : 'Declaración favorable',
      explanation: item.withdraw ? 'La retirada se hará pública y deshará el respaldo que siga vigente.'
        : 'La declaración será pública. Su repercusión depende de quién se pronuncie, del asunto y de si el respaldo aporta algo nuevo.' };
  },
  unavailable: (context, item, _source, side = 'requested') => {
    const { state } = context;
    const speaker = statementSpeaker(context, side);
    const topic = subjectTopic(context, item.topicId);
    if (!speaker || !topic || !sameRelationship(item.actor, relationshipOwner(state.civic, speaker))
      || item.actor.kind === 'party' && !partyRecognized(state.constitution, item.actor.id))
      return 'La representación o el asunto han cambiado desde que se preparó la declaración.';
    return negotiatedStatementProblem(state, speaker, topic, partiesFor(context, side).toId, item.withdraw);
  },
  score: (context, item, _source, side = 'requested') => {
    const topic = subjectTopic(context, item.topicId)!;
    const base = dialogueProposalScore(context.state, context.person, topic);
    const stake = dialogueTopicInterest(context.state, context.person, topic);
    return item.withdraw ? clamp(39 - stake * 20 + (50 - base) * .45, 5, 65)
      : side === 'offered' ? clamp(base + 13 + stake * 14, 5, 97) : base;
  },
  scope: (context, item) => item.actor.id === context.state.constitution.playerPersonId ? relationshipOwner(context.state.civic, context.person) : item.actor,
  goal: item => item.topicId,
  execute: (context, item, id, _source, side = 'requested') => {
    const speaker = statementSpeaker(context, side);
    return speaker ? confirmNegotiatedStatement(context.state, speaker, subjectTopic(context, item.topicId)!, partiesFor(context, side).toId, id, item.withdraw)
      : { state: context.state };
  },
};

function statementSpeaker(context: ProposalContext, side: ProposalSide) {
  return side === 'offered' ? playerCharacter(context.state) : context.person;
}

const affiliation: OperatingFamily<'affiliation'> = {
  label: 'Ofrecer afiliación', side: 'offered',
  options: ({ state }) => [{ kind: 'affiliation', partyId: state.politics.playerPartyId }],
  card: ({ state }, item) => ({ title: state.politics.parties.find(row => row.id === item.partyId)?.name ?? 'Partido de la Presidencia',
    category: 'Afiliación', detail: 'Afiliación política', explanation: 'Si acepta, se incorpora al partido mediante el procedimiento ordinario.' }),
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
    category: 'Movilizaciones', detail: 'Desconvocar movilización', explanation: 'La organización puede aceptar poner fin a la movilización vigente.' }),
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
    const action = row && commitmentAction(state, row.condition);
    return { title: action?.title ?? row?.topic.title ?? 'Compromiso', category: action?.category ?? 'Compromisos',
      ministryId: action?.ministryId, detail: 'Ampliación de plazo', amount: '+30 días',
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
  appointment, commitment, parliament, 'public-support': publicSupport, affiliation, mobilization, extension, money, asset, secret, initiative, international,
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
export const proposalCard = (context: ProposalContext, element: ProposalElement, source?: Commitment, side?: ProposalSide): ElementCard => {
  if (element.kind !== 'ideology') return familyFor(element.kind).card(context, element, source, side);
  const affinity = ideologicalArgument(context);
  return { title: 'Motivos ideológicos', category: 'Argumentos', detail: affinity ? `${affinity.from} · ${affinity.to}` : undefined,
    explanation: affinity && affinity.score > 0 ? 'La cercanía entre las posiciones de ambos partidos ayuda a defender estas condiciones.'
      : 'Las posiciones actuales dejan poco margen para un argumento ideológico.' };
};

export function proposalElementUnavailable(context: ProposalContext, item: ProposalElement, source?: Commitment, side?: ProposalSide) {
  if (item.kind === 'ideology') return side !== 'requested' && ideologicalArgument(context) ? undefined : 'Hace falta un partido identificado en ambas partes.';
  if (!Object.hasOwn(families, item.kind)) return 'Actuación desconocida.';
  const family = familyFor(item.kind);
  if (side && side !== family.side && !family.bilateral) return 'Esa actuación depende de la otra parte.';
  return family.unavailable(context, item, source, side ?? family.side);
}

export function availableProposalElements(context: ProposalContext, side: ProposalSide, source?: Commitment): ProposalElement[] {
  const options = Object.values(families).filter(family => family.side === side || family.bilateral)
    .flatMap<ProposalElement>(family => family.options(context, source, side))
    .filter(item => !proposalElementUnavailable(context, item, source, side));
  return side === 'offered' && ideologicalArgument(context) ? [...options, { kind: 'ideology' }] : options;
}

export function elementTermsKey(item: ProposalElement): string {
  switch (item.kind) {
    case 'appointment': return JSON.stringify([item.kind, item.postId, item.incumbentId]);
    case 'commitment': return JSON.stringify([item.kind, item.topicId, relationshipKey(item.counterpart), item.threshold]);
    case 'parliament': return JSON.stringify([item.kind, item.matterId, item.revision, item.mode, relationshipKey(item.actor)]);
    case 'public-support': return JSON.stringify([item.kind, item.topicId, relationshipKey(item.actor), item.withdraw]);
    case 'initiative': return JSON.stringify([item.kind, item.lawId, item.value]);
    case 'international': return JSON.stringify([item.kind, item.partner, item.act, item.act === 'suministro'
      ? [item.product, item.delivery.direction, item.delivery.quantity, item.delivery.months, item.delivery.startsIn ?? 1,
        item.delivery.price.mode, item.delivery.price.mode === 'fijo' ? item.delivery.price.usd : null, item.replaces ?? null]
      : item.act === 'terminacion' ? item.agreementId : item.act === 'declaracion' ? null : [item.months, item.replaces ?? null]]);
    case 'money': return JSON.stringify([item.kind, item.days ?? 0, item.amountUSD]);
    case 'asset': return JSON.stringify([item.kind, item.propertyId]);
    case 'secret': return JSON.stringify([item.kind, item.factId, item.use]);
    case 'affiliation': return JSON.stringify([item.kind, item.partyId]);
    case 'mobilization': return JSON.stringify([item.kind, item.organizationId, item.since]);
    case 'extension': return JSON.stringify([item.kind, item.commitmentId, item.deadline]);
    case 'ideology': return item.kind;
  }
}

export const counterpartyOf = (context: ProposalContext, item: Executable) => familyFor(item.kind).scope(context, item);
export const elementGoal = (item: Executable) => `${item.kind}/${familyFor(item.kind).goal(item)}`;
export const evaluateElement = (context: ProposalContext, item: Executable, source?: Commitment, side?: ProposalSide) => familyFor(item.kind).score(context, item, source, side);
export const alternativeElements = (context: ProposalContext, item: Executable, source?: Commitment, side?: ProposalSide): Executable[] =>
  familyFor(item.kind).alternatives?.(context, item, source, side) ?? [];
export const executeElement = (context: ProposalContext, item: Executable, id: string, source?: Commitment, side?: ProposalSide) =>
  familyFor(item.kind).execute(context, item, id, source, side);
export const personalTransferFor = (context: ProposalContext, item: Executable, side: ProposalSide) => familyFor(item.kind).transfer?.(context, item, side);

export function partiesFor(context: ProposalContext, side: ProposalSide) {
  const playerId = context.state.constitution.playerPersonId;
  return side === 'offered' ? { fromId: playerId, toId: context.person.id } : { fromId: context.person.id, toId: playerId };
}

export function recordProposalRefusal({ state, person }: ProposalContext, item: Executable) {
  switch (item.kind) {
    case 'appointment': return resolveMeetingProposal(state, person.id, 'nombrar', appointmentSubject(item.postId), false);
    case 'affiliation': return resolveMeetingProposal(state, person.id, 'afiliar', {}, false);
    case 'mobilization': return resolveMeetingProposal(state, person.id, 'calmar', {}, false);
    case 'extension': return resolveCommitmentExtension(state, person, item.commitmentId, false).state;
    default: return state;
  }
}

export function counterReason(context: ProposalContext, item: Executable, source?: Commitment, before?: Executable) {
  if (item.kind === 'appointment') return `Estaría en disposición de asumir ${appointmentPostTitle(context.state, item.postId) ?? 'ese cargo'}. Se ajusta mejor a mi trayectoria o a mis prioridades.`;
  if (item.kind === 'commitment') {
    const topic = conditionTopic(context, item, source);
    if (topic?.demand?.kind === 'allocation') return 'Podría aceptar si podemos contar con una asignación mayor.';
  }
  if (item.kind === 'parliament') return `Podría respaldar el texto si acordamos los cambios. ${proposalCard(context, item).title}.`;
  if (item.kind === 'international' && item.act === 'suministro' && before?.kind === 'international' && before.act === 'suministro'
    && elementGoal(before) === elementGoal(item)) {
    const old = before.delivery, next = item.delivery;
    const changes = [
      ...(old.quantity === next.quantity ? [] : ['la cantidad mensual']),
      ...(JSON.stringify(old.price) === JSON.stringify(next.price) ? [] : ['el precio']),
      ...(old.months === next.months ? [] : ['la duración']),
      ...((old.startsIn ?? 1) === (next.startsIn ?? 1) ? [] : ['el mes de inicio']),
    ];
    if (changes.length) return `Me interesa el contrato. ¿Podemos ajustar ${new Intl.ListFormat('es').format(changes)}?`;
  }
  return 'Me interesa llegar a un acuerdo. Le propongo estas condiciones.';
}

export function proposalCardContext(card: ElementCard) {
  return card.scope ? `${card.scope} · ${card.category}` : actionCategory(card.category, card.ministryId);
}
