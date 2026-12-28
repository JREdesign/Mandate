import { activeAppointment, firstMeetingSlot, isAvailableInterlocutor, suggestedMeetingDuration } from './appointments';
import { MAX_LEVEL, requestedFundingLevel } from './budgetLevels';
import { addDays, daysBetween } from './calendar';
import { contactRole } from './characters';
import { LAW_BY_ID } from './civicData';
import { commitmentActionLabel } from './commitmentActions';
import { canOfferCommitment, commitmentOpen, commitmentOwner, commitmentSubject, contactCommitments, createCommitment,
  interlocutionLedger as ledger, recordCommitmentAcceptance, settleCommitments, type Commitment, type CommitmentCondition } from './commitments';
export { contactCommitments, minimumCommitmentPayment, type Commitment } from './commitments';
import { canActPublicly, canExerciseExecutive } from './constitution/rules';
import { foreignAreas } from './diplomacy/service';
import type { ForeignArea } from './diplomacy/types';
import { pendingCriticalNotice } from './interruptions';
import { interiorTopics } from './interior/interlocution';
import { interiorLevel } from './interior/budget';
import { INTERIOR_AREAS } from './interior/profile';
import { justiceCompetence, justiceTopics } from './justice/interlocution';
import { justiceLevel } from './justice/budget';
import { isJusticePost, JUSTICE_AREAS, type JusticeArea } from './justice/profile';
import { getMinistryTitle, type MinistryId } from './ministries';
import { addNews, nationalNews } from './news';
import { organizationById } from './organizations';
import { policyPreference, relationshipExplanation } from './opinions';
import { clamp } from './policies';
import { randomDraw } from './random';
import { scheduleRepercussion } from './repercussions';
import { relationshipOwner } from './relationships';
import { conversationProblem, recordSocialChange, socialInteraction } from './socialInteractions';
import { recordMeetingTurn } from './meetingSession';
import type { CivicIssue, GameState, NewsReference, PoliticalContact, PrivateMessage } from './types';
import { publishEndorsement } from './endorsements';
import { relationshipLeader } from './relationships';
export interface DialogueTopic {
  id: string;
  ministryId: MinistryId;
  title: string;
  issue: CivicIssue;
  summary: string;
  priority: number;
  references: NewsReference[];
  demand?: CommitmentCondition;
  billId?: string;
  justiceArea?: JusticeArea;
}
export type DialogueAction = 'explicacion' | 'explicar' | 'apoyo' | 'compromiso';
export type InitiativeChannel = 'declaracion' | 'reunion' | 'mensaje';
type ContactEvent = { date: string; topic: string; action: DialogueAction | 'iniciativa'; reply?: string;
  subject?: string; channel?: InitiativeChannel; meetingId?: string; socialChange?: number;
  position?: { voice: string; beneficiaryId: string; kind: 'respaldo' | 'retirada'; publicationId: string; agreementId: string; title: string } };
export interface InterlocutionState {
  commitments: Commitment[];
  contacts: Record<string, ContactEvent[]>;
  negotiations?: import('./proposals/model').Negotiation[];
}
const validActor = (s: GameState, p: PoliticalContact) => isAvailableInterlocutor(s, p) && !p.foreignOffice && canExerciseExecutive(s);
const organization = (s: GameState, p: PoliticalContact) => p.kind === 'social' ? organizationById(s.civic, p.affiliationId) : undefined;
function portfolioTopics(s: GameState): DialogueTopic[] {
  const otherBills = s.civic.bills.flatMap(bill => {
    const law = LAW_BY_ID[bill.lawId];
    if (!law || law.ministry === 'interior' || law.ministry === 'justicia') return [];
    return [{ id: 'medida-' + bill.id, title: law.title, issue: law.issue, summary: law.summary, billId: bill.id,
      priority: 58 + s.civic.attention[law.issue] * .33, ministryId: law.ministry,
      references: [{ kind: 'law', id: law.id }], demand: { kind: 'bill', lawId: law.id, billId: bill.id } } satisfies DialogueTopic];
  });
  return [...interiorTopics(s), ...justiceTopics(s), ...otherBills].map(topic => ({ ...topic, priority: clamp(topic.priority) }));
}

function visibleVoice(s: GameState, p: PoliticalContact) {
  const group = organization(s, p);
  return s.constitution.provisions.expresion !== 'controlada'
    && (group ? canActPublicly(s.constitution.provisions, group.category)
      : isJusticePost(p.postId) || p.kind === 'parlamentario' && s.politics.parties.some(party => party.id === p.affiliationId && party.seats > 0));
}

function stake(s: GameState, p: PoliticalContact, topic: DialogueTopic) {
  if (topic.ministryId === 'justicia' && isJusticePost(p.postId)) return justiceCompetence(p.postId, topic);
  if (s.civic.cabinet[topic.ministryId] === p.id || p.kind === 'director' && p.affiliationId === topic.ministryId) return .85;
  if (topic.billId && p.kind === 'parlamentario' && visibleVoice(s, p)) return .7;
  const group = organization(s, p);
  if (!group || !canActPublicly(s.constitution.provisions, group.category)) return 0;
  const law = s.civic.bills.find(bill => bill.id === topic.billId);
  return Math.max(Math.abs(group.interests[topic.issue] ?? 0), law ? Math.max(...[...LAW_BY_ID[law.lawId].relatedIssues ?? [], topic.issue]
    .map(id => Math.abs(group.interests[id] ?? 0) * .78)) : 0);
}

export function topicsForContact(s: GameState, p: PoliticalContact) {
  const context = activeAppointment(s, p.id)?.meeting?.extraordinary;
  return validActor(s, p) ? portfolioTopics(s).filter(topic => stake(s, p, topic) > .25 && (!context || context.topicId === topic.id))
    .sort((a, b) => b.priority - a.priority) : [];
}

/** A lawful and verifiable offer can be made even when it is a poor match for the recipient. */
export function negotiableTopics(state: GameState, person: PoliticalContact) {
  if (!validActor(state, person)) return [];
  const existing = portfolioTopics(state);
  const verified = new Set(existing.flatMap(topic => topic.demand?.kind === 'allocation' ? [commitmentSubject(topic.demand)] : []));
  const topics = [...existing];
  if (state.interior) for (const [area, title, , issue] of INTERIOR_AREAS) {
    const baseline = interiorLevel(state, area);
    if (baseline >= MAX_LEVEL || verified.has('interior/' + area)) continue;
    const priority = state.civic.attention[issue];
    topics.push({ id: 'presupuesto/interior/' + area, title, issue, priority, summary: title, ministryId: 'interior',
      references: [{ kind: 'ministry-budget', id: 'interior/' + area }, { kind: 'ministry', id: 'interior' }],
      demand: { kind: 'allocation', ministryId: 'interior', area, baseline, threshold: requestedFundingLevel(baseline, priority),
        label: 'Mantener la financiación acordada al menos hasta el siguiente mes efectivo.' } });
  }
  if (state.justice) for (const [area, title, , summary] of JUSTICE_AREAS) {
    const baseline = justiceLevel(state, area);
    if (baseline >= MAX_LEVEL || verified.has('justicia/' + area)) continue;
    const issue = area === 'religion' ? 'religion' : 'justicia';
    const priority = state.civic.attention[issue];
    topics.push({ id: 'presupuesto/justicia/' + area, title, issue, priority, summary, ministryId: 'justicia', justiceArea: area,
      references: [{ kind: 'ministry', id: 'justicia' }],
      demand: { kind: 'allocation', ministryId: 'justicia', area, baseline, threshold: requestedFundingLevel(baseline, priority),
        label: 'Mantener la financiación acordada hasta un cierre efectivo.' } });
  }
  if (state.exterior) for (const area of Object.keys(foreignAreas) as ForeignArea[]) {
    const baseline = state.exterior.levels[area];
    if (baseline >= MAX_LEVEL) continue;
    const { item: title, description: summary } = foreignAreas[area];
    const priority = state.civic.attention.exteriores;
    topics.push({ id: 'presupuesto/exteriores/' + area, title, issue: 'exteriores', priority, summary, ministryId: 'exteriores',
      references: [{ kind: 'ministry-budget', id: 'exteriores/' + area }],
      demand: { kind: 'allocation', ministryId: 'exteriores', area, baseline, threshold: requestedFundingLevel(baseline, priority),
        label: 'Mantener la financiación acordada hasta un cierre efectivo.' } });
  }
  return topics.sort((a, b) => b.priority - a.priority);
}

export const dialogueLog = (s: GameState, id: string) => ledger(s).contacts[id] ?? [];

function record(s: GameState, actorId: string, event?: ContactEvent, commitments = ledger(s).commitments): GameState {
  const previous = ledger(s);
  const older = previous.contacts[actorId] ?? [];
  const positions = older.filter(row => row.position && (!event?.position || row.subject !== event.subject
    || row.position.beneficiaryId !== event.position.beneficiaryId || row.position.voice !== event.position.voice));
  const contacts = event ? { ...previous.contacts, [actorId]: [...older.filter(row => row.action === 'iniciativa'), ...positions,
    ...older.filter(row => row.action !== 'iniciativa' && !row.position).slice(-11), event] } : previous.contacts;
  return { ...s, civic: { ...s.civic, interlocution: { ...previous, contacts, commitments } } };
}

function chance(s: GameState, p: PoliticalContact, t: DialogueTopic) {
  const relevant = stake(s, p, t);
  const relation = relationshipExplanation(s, p).value;
  const previous = contactCommitments(s, p.id);
  const reliability = clamp(previous.filter(row => row.status === 'cumplido').length * 5 - previous.filter(row => row.status === 'incumplido').length * 8, -24, 15);
  const matter = s.civic.bills.find(bill => bill.id === t.billId);
  const affinity = matter ? policyPreference(p, matter, s.civic, matter.originalValue).value : (s.civic.satisfaction[t.issue] - 50) * .55;
  return { relevant, relation, reliability, affinity, willingness: clamp(29 + relevant * 24 + (relation - 50) * .36
    + p.competence * .12 + reliability + affinity * .29 + p.ambition * .08 - p.integrity * (affinity < -15 ? .17 : .04), 5, 90) };
}

export const dialogueProposalScore = (state: GameState, person: PoliticalContact, topic: DialogueTopic) => chance(state, person, topic).willingness;

export const dialogueTopicInterest = (state: GameState, person: PoliticalContact, topic: DialogueTopic) => stake(state, person, topic);

function publicVoice(state: GameState, speaker: PoliticalContact) {
  const owner = relationshipOwner(state.civic, speaker);
  return owner.kind === 'organization' && relationshipLeader(state.civic, 'organization', owner.id)?.id === speaker.id
    ? `organizacion/${owner.id}` : `persona/${speaker.id}`;
}

function positionsFor(state: GameState, voice: string) {
  return Object.values(ledger(state).contacts).flat().filter(row => row.position?.voice === voice);
}

export function negotiatedStatementProblem(state: GameState, speaker: PoliticalContact, topic: DialogueTopic, beneficiaryId: string, withdraw = false,
  subject = initiativeSubject(topic)) {
  if (state.constitution.provisions.expresion === 'controlada' || speaker.deceased || speaker.retiredOn || speaker.custodyCaseId
    || speaker.foreignOffice || speaker.id === beneficiaryId) return 'Esta persona no puede hacer la declaración en las circunstancias actuales.';
  const group = organization(state, speaker);
  if (group && !canActPublicly(state.constitution.provisions, group.category)) return 'La organización no puede pronunciarse públicamente con las reglas vigentes.';
  if (group && !withdraw && stake(state, speaker, topic) < .20) return 'El asunto queda fuera de las prioridades que defiende su organización.';
  const latest = positionsFor(state, publicVoice(state, speaker)).filter(row => row.subject === subject && row.position?.beneficiaryId === beneficiaryId)
    .sort((a, b) => b.date.localeCompare(a.date) || Number(b.position?.kind === 'retirada') - Number(a.position?.kind === 'retirada'))[0];
  if (withdraw) return latest?.position?.kind === 'respaldo' && daysBetween(latest.date, state.currentDate) < 180
    ? undefined : 'No hay un respaldo reciente que pueda retirarse sobre este asunto.';
  if (latest && daysBetween(latest.date, state.currentDate) < 120) return 'Su posición sobre este asunto ya es pública. Repetirla ahora no aportaría un respaldo nuevo.';
  if (dialogueLog(state, speaker.id).some(row => row.action === 'iniciativa' && row.channel === 'declaracion'
    && (row.topic === topic.id || row.subject === subject) && daysBetween(row.date, state.currentDate) < 45))
    return 'Ya ha hablado públicamente de este mismo asunto en las últimas semanas.';
}

export function confirmNegotiatedStatement(state: GameState, speaker: PoliticalContact, topic: DialogueTopic, beneficiaryId: string,
  agreementId: string, withdraw = false, breach = false, subject = initiativeSubject(topic)) {
  if (negotiatedStatementProblem(state, speaker, topic, beneficiaryId, withdraw, subject)) return { state };
  const voice = publicVoice(state, speaker);
  const positions = positionsFor(state, voice);
  const previous = positions.filter(row => row.subject === subject && row.position?.beneficiaryId === beneficiaryId)
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.position;
  const recent = positions.filter(row => row.subject !== subject && daysBetween(row.date, state.currentDate) < 60).length;
  const count = Object.values(ledger(state).contacts).flat().filter(row => row.position?.agreementId === agreementId).length;
  const publicationId = `interlocucion-${agreementId}${count ? `/${count + 1}` : ''}`;
  const relevance = Math.max(stake(state, speaker, topic), speaker.publicProfile?.interests.includes(topic.issue) ? .75 : 0,
    speaker.id === state.constitution.playerPersonId ? .85 : .22);
  const next = publishEndorsement(state, speaker, beneficiaryId, topic, publicationId, relevance, recent,
    withdraw && previous ? { previousId: previous.publicationId, breach } : undefined);
  if (next === state) return { state };
  const reply = withdraw ? 'Haré pública mi retirada de apoyo sobre este asunto.' : 'Haré público mi respaldo sobre este asunto.';
  return { state: record(next, speaker.id, { date: state.currentDate, topic: topic.id, subject, action: 'apoyo', reply,
    position: { voice, beneficiaryId, kind: withdraw ? 'retirada' : 'respaldo', agreementId, publicationId, title: topic.title } }), reply };
}

export function withdrawEndorsementForBreach(state: GameState, row: Commitment) {
  const id = row.proposalId;
  if (!id || row.visibility !== 'publica' || row.condition.kind === 'payment' || row.officePostId) return state;
  const owner = commitmentOwner(row);
  const previous = Object.entries(ledger(state).contacts).flatMap(([personId, entries]) => entries.flatMap(entry => {
    const position = entry.position;
    return position?.agreementId === id && position.kind === 'respaldo' && position.beneficiaryId === row.presidentId ? [{ personId, entry, position }] : [];
  }));
  let next = state;
  for (const { personId, entry, position } of previous) {
    const speaker = (owner.kind === 'organization' && relationshipLeader(next.civic, 'organization', owner.id))
      || next.civic.contacts.find(person => person.id === personId);
    if (!speaker) continue;
    const demand = entry.subject === initiativeSubject(row.topic) ? row.condition : undefined;
    const topic = negotiableTopics(next, speaker).find(choice => choice.id === entry.topic) ?? {
      ...row.topic, id: entry.topic, demand, title: position.title, billId: demand?.kind === 'bill' ? demand.billId : undefined,
    };
    const subject = entry.subject;
    const current = positionsFor(next, position.voice).filter(reading => reading.subject === subject && reading.position?.beneficiaryId === row.presidentId)
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    if (current?.position?.publicationId !== position.publicationId) continue;
    next = confirmNegotiatedStatement(next, speaker, topic, row.presidentId, `acuerdo/${row.id}/retirada`, true, true, subject).state;
  }
  return next;
}

function statement(s: GameState, p: PoliticalContact, t: DialogueTopic, positive: boolean, sourceId: string, proposal = false) {
  if (!visibleVoice(s, p)) return s;
  const group = organization(s, p);
  const sign = positive ? 1 : -1;
  const relevant = stake(s, p, t);
  const credibility = clamp((p.integrity + p.competence) / 200, .22, .97);
  const reach = group?.reach ?? p.influence;
  const effect = sign * clamp(relevant * credibility * reach / 50 * t.priority / 65, .05, 2.4);
  const references = [{ kind: 'person' as const, id: p.id }, ...t.references,
    ...(group ? [{ kind: 'organization' as const, id: group.id }] : [])];
  const ministry = getMinistryTitle(t.ministryId);
  const headline = p.name + (positive ? ' respalda la actuación del ' : ' pide explicaciones al ') + ministry;
  const id = 'interlocucion-' + sourceId;
  const next = addNews(s, [nationalNews(s, { id, headline, summary: commitmentActionLabel(s, t) + '. ' + t.summary
    + (proposal ? ' El representante propone acordar una condición verificable.' : ''), category: 'sociedad', references,
    editorial: {
      headline: `${p.name} ${positive ? 'respalda la actuación en' : 'pide explicaciones sobre'} «${t.title}»`,
      lead: `${group ? `En nombre de ${group.name}, ` : ''}${p.name} se pronunció sobre la gestión de ${ministry} en este asunto.`,
      paragraphs: [t.summary, ...(proposal ? ['La intervención incluye una propuesta de acuerdo sobre la medida.'] : [])],
      context: t.billId ? [{ kind: 'legislative-file', id: t.billId }]
        : t.demand?.kind === 'allocation' ? [{ kind: 'ministry-budget', id: `${t.demand.ministryId}/${t.demand.area}` }] : undefined,
      protagonistId: p.id,
    },
  })]);
  return scheduleRepercussion(next, { id, title: headline, kind: 'declaracion', relatedNewsId: id, references,
    changes: [{ issue: t.issue, attention: Math.abs(effect), satisfaction: effect }],
    organizationReactions: group ? { id, days: 30, entries: [{ organizationId: group.id, value: effect, reason: 'Posición pública de su representante' }] } : undefined,
  });
}

function availableMeeting(s: GameState, p: PoliticalContact) {
  if (!validActor(s, p) || pendingCriticalNotice(s) || s.civic.plenary.queue.length || s.civic.plenary.result) return undefined;
  return activeAppointment(s, p.id);
}

export function dialogueAvailable(s: GameState, p: PoliticalContact, topic: DialogueTopic, action: DialogueAction) {
  const meeting = availableMeeting(s, p);
  if (!meeting || meeting.meeting!.custodyCaseId) return false;
  const extraordinary = meeting.meeting!.extraordinary;
  if (extraordinary ? action !== 'explicacion' || extraordinary.topicId !== topic.id : action === 'explicacion') return false;
  if (action === 'explicar') return !!topic.billId && !conversationProblem(s, p, meeting, 'explicar')
    && !dialogueLog(s, p.id).some(event => event.meetingId === meeting.id && event.topic === topic.id && event.action === 'explicar');
  if (action === 'apoyo' && !visibleVoice(s, p) || action === 'compromiso' && !canOfferCommitment(s, relationshipOwner(s.civic, p), topic.demand)) return false;
  const days = action === 'explicacion' ? 1 : 45;
  return !dialogueLog(s, p.id).some(event => event.topic === topic.id
    && (event.action === action || action === 'apoyo' && event.action === 'iniciativa')
    && daysBetween(event.date, s.currentDate) < days);
}

export function speakAbout(s: GameState, personId: string, topicId: string, action: 'explicacion' | 'explicar'): GameState {
  const p = s.civic.contacts.find(person => person.id === personId);
  const topic = p && topicsForContact(s, p).find(row => row.id === topicId);
  if (!p || !topic || !dialogueAvailable(s, p, topic, action)) return s;
  const meeting = availableMeeting(s, p)!;
  let next = s;
  let reply = topic.summary;
  let socialChange: number | undefined;
  if (action === 'explicar') {
    const social = socialInteraction(s, p, meeting, 'explicar', topic.issue, chance(s, p, topic).affinity, topic.title);
    reply = social.reply;
    socialChange = social.points;
    next = recordSocialChange(s, s, p, meeting, 'explicar', social, topic.references);
  } else {
    next = recordMeetingTurn(s, meeting.id, { action, cost: 0, opening: `Quiero escuchar su explicación sobre «${topic.title}».`,
      reply, tone: 'neutro', reception: 'La explicación queda recogida en la conversación.', references: topic.references });
  }
  const recorded = record(next, p.id, { date: s.currentDate, topic: topic.id, action, meetingId: meeting.id, socialChange, reply });
  return { ...recorded, civic: { ...recorded.civic, contacts: recorded.civic.contacts.map(contact => contact.id === p.id
    ? { ...contact, lastMeeting: { date: s.currentDate, meetingId: meeting.id, action, reply } } : contact) } };
}

function recordDialogueDecision(s: GameState, p: PoliticalContact, topic: DialogueTopic, action: 'apoyo' | 'compromiso',
  meeting: NonNullable<ReturnType<typeof activeAppointment>>, proposalId: string, original?: Commitment) {
  const commitments = [...ledger(s).commitments];
  let acquired: Commitment | undefined;
  if (action === 'compromiso') {
    const commitment = createCommitment(s, p, topic, original?.visibility ?? meeting.meeting!.visibility, 'aceptado');
    if (original) {
      commitment.id = original.id;
      commitment.date = original.date;
      commitment.deadline = original.deadline;
      commitment.actorId = original.actorId;
      commitments.splice(commitments.indexOf(original), 1);
    }
    commitment.proposalId = proposalId;
    commitment.responsible = { kind: 'person', id: s.constitution.playerPersonId };
    commitment.beneficiary = commitmentOwner(commitment);
    acquired = commitment;
    commitments.unshift(commitment);
  }
  const reply = action === 'compromiso' ? 'Acepto el compromiso. Lo revisaré cuando haya un resultado.'
    : 'Puedo explicar públicamente por qué considero útil esta actuación.';
  let next = record(s, p.id, { date: s.currentDate, topic: topic.id, action, meetingId: meeting.id, reply }, commitments);
  if (action === 'apoyo') next = statement(next, p, topic, true, proposalId);
  if (acquired) next = recordCommitmentAcceptance(next, acquired);
  return { state: next, reply, commitmentId: acquired?.id };
}

export function activeCommitmentOffer(s: GameState, p: PoliticalContact, id: string) {
  const row = contactCommitments(s, p.id).find(item => item.id === id && item.status === 'ofrecido' && item.deadline > s.currentDate);
  const meeting = row && availableMeeting(s, p);
  return meeting && !meeting.meeting?.extraordinary && !meeting.meeting?.custodyCaseId ? row : undefined;
}

/** Execute an agreed official statement or enroll the agreed condition in the ordinary commitment ledger. */
export function confirmDialogueProposal(s: GameState, p: PoliticalContact, topic: DialogueTopic, action: 'apoyo' | 'compromiso',
  proposalId: string, offerId?: string): { state: GameState; reply?: string; commitmentId?: string } {
  const meeting = availableMeeting(s, p);
  if (!meeting) return { state: s };
  const original = offerId ? activeCommitmentOffer(s, p, offerId) : undefined;
  if (offerId ? !original || action !== 'compromiso' || original.topic.id !== topic.id
      || !canOfferCommitment(s, relationshipOwner(s.civic, p), topic.demand, offerId)
    : !dialogueAvailable(s, p, topic, action)) return { state: s };
  return recordDialogueDecision(s, p, topic, action, meeting, proposalId, original);
}

export function rejectCommitmentOffer(s: GameState, p: PoliticalContact, id: string): GameState {
  const row = activeCommitmentOffer(s, p, id);
  const meeting = row && activeAppointment(s, p.id);
  if (!row || !meeting) return s;
  const changed: Commitment = { ...row, status: 'rechazado', resolvedOn: s.currentDate, result: 'La Presidencia rechazó la oferta.' };
  return record(s, p.id, { date: s.currentDate, topic: row.topic.id, action: 'compromiso', meetingId: meeting.id, reply: 'La oferta queda rechazada.' },
    ledger(s).commitments.map(candidate => candidate.id === row.id ? changed : candidate));
}

export function activeCommitmentExtension(s: GameState, p: PoliticalContact, id: string) {
  const meeting = availableMeeting(s, p);
  if (!meeting || meeting.meeting?.extraordinary || meeting.meeting?.custodyCaseId) return undefined;
  return contactCommitments(s, p.id).find(row => row.id === id && row.status === 'aceptado'
    && !row.renegotiationAttempted && row.deadline > s.currentDate);
}

export function resolveCommitmentExtension(s: GameState, p: PoliticalContact, id: string, accepted: boolean) {
  const row = activeCommitmentExtension(s, p, id);
  const meeting = row && activeAppointment(s, p.id);
  if (!row || !meeting) return { state: s };
  const changed = { ...row, renegotiationAttempted: true, ...(accepted && { amendedFrom: row.deadline, deadline: addDays(row.deadline, 30) }) };
  const reply = accepted ? 'Concedo 30 días adicionales.' : 'Mantengo el plazo que acordamos.';
  return { state: record(s, p.id, { date: s.currentDate, topic: row.topic.id, action: 'compromiso', meetingId: meeting.id, reply },
    ledger(s).commitments.map(candidate => candidate.id === row.id ? changed : candidate)), reply, ...(accepted && { commitmentId: id }) };
}

const ordinaryRules = { interval: 14, minimumPriority: 65, samePerson: 90, sameSubject: 180, sharedSubject: 60, offerChance: 25 } as const;
const initiativeSubject = (topic: DialogueTopic) => topic.demand ? commitmentSubject(topic.demand) : `${topic.ministryId}/${topic.id}`;

export function ordinaryInitiativeUnavailable(state: GameState, person: PoliticalContact, topic: DialogueTopic) {
  if (!validActor(state, person) || person.kind !== 'social' && !isJusticePost(person.postId)) return 'La personalidad no puede emitir esta iniciativa ordinaria.';
  if (topic.priority < ordinaryRules.minimumPriority || stake(state, person, topic) < .34) return 'El asunto carece de prioridad o relevancia suficiente.';
  const subject = initiativeSubject(topic);
  const due = state.currentDate;
  const log = ledger(state).contacts;
  if (Object.values(log).some(entries => entries.some(row => row.action === 'iniciativa' && row.date === due)))
    return 'Ya se emitió una iniciativa ordinaria en esta evaluación.';
  const personal = log[person.id]?.filter(row => row.action === 'iniciativa') ?? [];
  const matches = (entry: ContactEvent) => entry.subject === subject || entry.topic === topic.id;
  if (personal.some(row => matches(row) && daysBetween(row.date, due) < ordinaryRules.sameSubject)) return 'Esta personalidad ya trató la misma reivindicación.';
  if (personal.some(row => daysBetween(row.date, due) < ordinaryRules.samePerson)) return 'La personalidad se ha pronunciado hace poco.';
  if (Object.entries(log).some(([id, entries]) => id !== person.id && entries.some(row => row.action === 'iniciativa'
    && matches(row) && daysBetween(row.date, due) < ordinaryRules.sharedSubject))) return 'Ya hubo una iniciativa sobre la misma reivindicación.';
  if (contactCommitments(state, person.id).some(row => commitmentOpen(row) && commitmentSubject(row.condition) === subject)) return 'Existe un compromiso abierto sobre este asunto.';
}

export function retainInterlocutionHistory(state: GameState): InterlocutionState | undefined {
  const book = state.civic.interlocution;
  if (!book || !state.currentDate.endsWith('-01')) return book;
  const cutoff = addDays(state.currentDate, -ordinaryRules.sameSubject);
  return { ...book, contacts: Object.fromEntries(Object.entries(book.contacts).flatMap(([id, records]) => {
    const recent = records.filter(record => record.date >= cutoff);
    return recent.length ? [[id, recent]] : [];
  })) };
}

export function advanceInterlocution(input: GameState): GameState {
  const state = settleCommitments(input);
  if (state.dayCount % ordinaryRules.interval !== 0 || !canExerciseExecutive(state)) return state;
  const date = state.currentDate;
  const topics = portfolioTopics(state).filter(topic => topic.priority >= ordinaryRules.minimumPriority);
  const candidates = state.civic.contacts.flatMap(person => {
    if (person.kind !== 'social' && !isJusticePost(person.postId) || !validActor(state, person)) return [];
    return topics.flatMap(topic => {
      if (ordinaryInitiativeUnavailable(state, person, topic)) return [];
      const { relevant, affinity, relation, reliability } = chance(state, person, topic);
      const weight = clamp((topic.priority - 39) * relevant * .36 + person.influence * .09
        + Math.abs(affinity) * .10 + (person.ambition - 50) * .10 + (relation - 50) * .05 + reliability * .08, 1, 38);
      const key = ['iniciativa-' + topic.ministryId, person.id, topic.id, date].join('/');
      const draw = randomDraw(state.civic.seed, key);
      return draw < weight ? [{ person, topic, weight: weight - draw, key, affinity }] : [];
    });
  }).sort((a, b) => b.weight - a.weight);
  const chosen = candidates[0];
  if (!chosen) return state;
  const { person, topic, key, affinity } = chosen;
  const channel = randomDraw(state.civic.seed, key + '/canal');
  const mode: InitiativeChannel = channel < 60 ? 'declaracion' : channel < 85 ? 'reunion' : 'mensaje';
  return issueContactInitiative(state, person, topic, mode, randomDraw(state.civic.seed, key + '/oferta') < ordinaryRules.offerChance, affinity);
}

export function issueContactInitiative(state: GameState, person: PoliticalContact, topic: DialogueTopic,
  channel: InitiativeChannel, withOffer: boolean, affinity = chance(state, person, topic).affinity): GameState {
  const date = state.currentDate;
  const key = ['iniciativa-' + topic.ministryId, person.id, topic.id, date].join('/');
  if (ordinaryInitiativeUnavailable(state, person, topic) || channel === 'declaracion' && !visibleVoice(state, person)) return state;
  const commitments = [...ledger(state).commitments];
  const duration = channel === 'reunion' ? suggestedMeetingDuration(state, person, topic.priority) : undefined;
  const slot = channel === 'reunion' && !state.agenda.some(event => event.meeting?.personId === person.id && event.status === 'pending')
    ? firstMeetingSlot(state, addDays(date, 1), undefined, person, duration) : undefined;
  if (channel === 'reunion' && !slot) return state;
  const proposed = withOffer && canOfferCommitment(state, relationshipOwner(state.civic, person), topic.demand);
  const offer = proposed ? createCommitment(state, person, topic, channel === 'declaracion' ? 'publica' : 'discreta', 'ofrecido') : undefined;
  if (offer) commitments.unshift(offer);
  const next = record(state, person.id, { date, action: 'iniciativa', topic: topic.id, subject: initiativeSubject(topic), channel }, commitments);
  if (channel === 'declaracion') return statement(next, person, topic, affinity > 2, key, proposed);
  const group = organization(state, person);
  const memberPerspective = group?.category === 'sindicato' ? 'Me gustaría trasladarle la posición del sindicato sobre este asunto.'
      : group?.category === 'patronal' ? 'Quiero plantearle lo que supone esta decisión para las empresas que representamos.' : undefined;
  const references: NewsReference[] = [...topic.references];
  if (group) references.push({ kind: 'organization', id: group.id });
  if (topic.billId) references.unshift({ kind: 'legislative-file', id: topic.billId });
  if (topic.demand?.kind === 'allocation') {
    references.unshift({ kind: 'ministry-budget', id: `${topic.demand.ministryId}/${topic.demand.area}` });
  }
  if (offer) references.unshift({ kind: 'commitment', id: offer.id });
  const message: PrivateMessage = { id: key, topic: 'interlocucion-' + topic.id, senderId: person.id, senderPost: contactRole(state.civic, person),
    title: `${slot ? 'Petición de reunión' : 'Comunicación'} · ${commitmentActionLabel(state, topic)}`,
    body: [memberPerspective, topic.summary, offer && 'Le dejo los términos para que podamos tratarlos en audiencia.'].filter(Boolean).join('\n'),
    date, references, ...(slot && { invitation: { ...slot, visibility: 'discreta' as const, duration } }),
  };
  return { ...next, civic: { ...next.civic, messages: [message, ...next.civic.messages] } };
}
