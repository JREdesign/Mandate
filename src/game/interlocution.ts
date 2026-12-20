import { activeAppointment, firstMeetingSlot, isAvailableInterlocutor } from './appointments';
import { levelFactor } from './budgetLevels';
import { addDays, daysBetween } from './calendar';
import { contactRole } from './characters';
import { LAW_BY_ID } from './civicData';
import { canActPublicly, canExerciseExecutive } from './constitution/rules';
import { interiorTopics } from './interior/interlocution';
import type { InteriorArea } from './interior/profile';
import { justiceCompetence, justiceTopics } from './justice/interlocution';
import { isJusticePost, type JusticeArea } from './justice/profile';
import { getMinistryTitle, type MinistryId } from './ministries';
import { addNews, nationalNews } from './news';
import { organizationById } from './organizations';
import { policyPreference, relationshipExplanation } from './opinions';
import { clamp } from './policies';
import { randomDraw } from './random';
import { scheduleRepercussion } from './repercussions';
import type { CivicIssue, GameState, MeetingVisibility, NewsReference, PoliticalContact, PrivateMessage } from './types';

type Condition =
  | { kind: 'allocation'; ministryId: 'interior'; area: InteriorArea; threshold: number; label: string }
  | { kind: 'allocation'; ministryId: 'justicia'; area: JusticeArea; threshold: number; label: string }
  | { kind: 'bill'; billId: string; lawId: string };
export interface DialogueTopic {
  id: string;
  ministryId: MinistryId;
  title: string;
  issue: CivicIssue;
  summary: string;
  priority: number;
  references: NewsReference[];
  demand?: Condition;
  billId?: string;
  justiceArea?: JusticeArea;
}
type Status = 'ofrecido' | 'aceptado' | 'rechazado' | 'cumplido' | 'incumplido' | 'sin efecto';
export interface Commitment {
  id: string;
  actorId: string;
  presidentId: string;
  organizationId?: string;
  topic: DialogueTopic;
  condition: Condition;
  date: string;
  deadline: string;
  visibility: MeetingVisibility;
  status: Status;
  acceptedOn?: string;
  result?: string;
  resolvedOn?: string;
  amendedFrom?: string;
  renegotiationAttempted?: boolean;
}
export type DialogueAction = 'explicacion' | 'apoyo' | 'compromiso';
export type CommitmentAction = 'aceptar' | 'rechazar' | 'renegociar';
export const minimumCommitmentPayment = (level: number) => Math.min(1, levelFactor(level));
type ContactEvent = { date: string; topic: string; action: DialogueAction | 'iniciativa'; reply?: string };
export interface InterlocutionState {
  commitments: Commitment[];
  contacts: Record<string, ContactEvent[]>;
}
const ledger = (s: GameState): InterlocutionState => s.civic.interlocution ?? { commitments: [], contacts: {} };
const open = (record: Commitment) => record.status === 'ofrecido' || record.status === 'aceptado';
const validActor = (s: GameState, p: PoliticalContact) => isAvailableInterlocutor(s, p) && !p.foreignOffice && canExerciseExecutive(s);
const organization = (s: GameState, p: PoliticalContact) => p.kind === 'social' ? organizationById(s.civic, p.affiliationId) : undefined;
const portfolioTopics = (s: GameState) => [...interiorTopics(s), ...justiceTopics(s)];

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
  return validActor(s, p) ? portfolioTopics(s).filter(topic => stake(s, p, topic) > .25).sort((a, b) => b.priority - a.priority) : [];
}

export const contactCommitments = (s: GameState, id: string) =>
  ledger(s).commitments.filter(row => row.actorId === id && row.presidentId === s.constitution.playerPersonId);
export const dialogueLog = (s: GameState, id: string) => ledger(s).contacts[id] ?? [];
export const dialogueActionsToday = (s: GameState, id: string) => dialogueLog(s, id).filter(event => event.date === s.currentDate && event.action !== 'iniciativa').length;

function record(s: GameState, actorId: string, event?: ContactEvent, commitments = ledger(s).commitments): GameState {
  const previous = ledger(s);
  const contacts = event ? { ...previous.contacts, [actorId]: [...(previous.contacts[actorId] ?? []).slice(-11), event] } : previous.contacts;
  return { ...s, civic: { ...s.civic, interlocution: { contacts, commitments } } };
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

function statement(s: GameState, p: PoliticalContact, t: DialogueTopic, positive: boolean, sourceId: string) {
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
  const next = addNews(s, [nationalNews(s, { id, headline, summary: t.title + '. ' + t.summary, category: 'sociedad', references })]);
  return scheduleRepercussion(next, { id, title: headline, kind: 'declaracion', relatedNewsId: id, references,
    changes: [{ issue: t.issue, attention: Math.abs(effect), satisfaction: effect }],
    organizationReactions: group ? { id, days: 30, entries: [{ organizationId: group.id, value: effect, reason: 'Posición pública de su representante' }] } : undefined,
  });
}

function makeOffer(s: GameState, p: PoliticalContact, topic: DialogueTopic, visibility: MeetingVisibility, status: Commitment['status']) {
  const condition = topic.demand!;
  const deadline = addDays(s.currentDate, condition.kind === 'bill' ? 45 : 85);
  return { id: [p.id, topic.id, s.currentDate].join('/'), actorId: p.id, presidentId: s.constitution.playerPersonId,
    organizationId: organization(s, p)?.id, topic, condition, date: s.currentDate, deadline, visibility, status,
    acceptedOn: status === 'aceptado' ? s.currentDate : undefined,
  } satisfies Commitment;
}

function availableMeeting(s: GameState, p: PoliticalContact) {
  if (!validActor(s, p) || s.civic.plenary.queue.length || s.civic.plenary.result) return undefined;
  if (p.interactions.filter(row => row.date === s.currentDate).length + dialogueActionsToday(s, p.id) >= 6) return undefined;
  return activeAppointment(s, p.id);
}

export function dialogueAvailable(s: GameState, p: PoliticalContact, topic: DialogueTopic, action: DialogueAction) {
  if (!availableMeeting(s, p)) return false;
  if (action === 'apoyo' && !visibleVoice(s, p) || action === 'compromiso' && (!topic.demand
    || contactCommitments(s, p.id).some(row => row.topic.id === topic.id && open(row)))) return false;
  const days = action === 'explicacion' ? 1 : 45;
  return !dialogueLog(s, p.id).some(event => event.topic === topic.id
    && (event.action === action || action === 'apoyo' && event.action === 'iniciativa')
    && daysBetween(event.date, s.currentDate) < days);
}

export function speakAbout(s: GameState, personId: string, topicId: string, action: DialogueAction): GameState {
  const p = s.civic.contacts.find(person => person.id === personId);
  const topic = p && topicsForContact(s, p).find(row => row.id === topicId);
  if (!p || !topic || !dialogueAvailable(s, p, topic, action)) return s;
  const gate = chance(s, p, topic);
  const key = [p.id, topic.id, action, s.currentDate].join('/');
  const accepted = randomDraw(s.civic.seed, key) < gate.willingness;
  const ask = action === 'explicacion', offer = action === 'compromiso';
  const commitments = [...ledger(s).commitments];
  if (offer) {
    const commitment = makeOffer(s, p, topic, availableMeeting(s, p)!.meeting!.visibility, accepted ? 'aceptado' : 'rechazado');
    commitments.unshift(accepted ? commitment : { ...commitment, resolvedOn: s.currentDate, result: 'El interlocutor rechazó la condición propuesta.' });
  }
  let next = record(s, p.id, { date: s.currentDate, topic: topic.id, action,
    reply: ask ? topic.summary : offer ? accepted ? 'Acepto el compromiso. Lo revisaré cuando haya un resultado.' : 'La condición no me parece suficiente.'
      : accepted ? 'Puedo explicar públicamente por qué considero útil esta actuación.' : 'Por el momento prefiero mantener mi posición pública.' }, commitments);
  if (action === 'apoyo' && accepted) next = statement(next, p, topic, true, key);
  return next;
}

export function answerCommitment(s: GameState, id: string, action: CommitmentAction): GameState {
  const row = ledger(s).commitments.find(record => record.id === id);
  const p = row && s.civic.contacts.find(person => person.id === row.actorId);
  if (!row || !p || row.presidentId !== s.constitution.playerPersonId || !availableMeeting(s, p) || !open(row) || row.deadline < s.currentDate) return s;
  if (action === 'aceptar' && row.status !== 'ofrecido' || action === 'rechazar' && row.status !== 'ofrecido') return s;
  if (action === 'renegociar' && (row.status !== 'aceptado' || row.renegotiationAttempted)) return s;
  if (action === 'renegociar' && randomDraw(s.civic.seed, 'renegociar/' + row.id) >= chance(s, p, row.topic).willingness)
    return record(s, p.id, { date: s.currentDate, topic: row.topic.id, action: 'compromiso', reply: 'Mantiene las condiciones acordadas.' },
      ledger(s).commitments.map(candidate => candidate.id === id ? { ...candidate, renegotiationAttempted: true } : candidate));
  const changed: Commitment = action === 'aceptar' ? { ...row, status: 'aceptado', acceptedOn: s.currentDate }
    : action === 'rechazar' ? { ...row, status: 'rechazado', resolvedOn: s.currentDate, result: 'La Presidencia rechazó la oferta.' }
      : { ...row, amendedFrom: row.deadline, deadline: addDays(row.deadline, 30), renegotiationAttempted: true };
  return record(s, p.id, { date: s.currentDate, topic: row.topic.id, action: 'compromiso',
    reply: action === 'renegociar' ? 'El interlocutor concede 30 días adicionales.' : action === 'aceptar' ? 'El compromiso queda aceptado.' : 'La oferta queda rechazada.' },
    ledger(s).commitments.map(candidate => candidate.id === id ? changed : candidate));
}

function resolve(s: GameState, c: Commitment): { status: Status; result: string } | undefined {
  if (c.presidentId !== s.constitution.playerPersonId || !canExerciseExecutive(s)
    || !s.civic.contacts.some(p => p.id === c.actorId && isAvailableInterlocutor(s, p))) return { status: 'sin efecto', result: 'Cambió la titularidad o la disponibilidad de las partes.' };
  if (c.status === 'ofrecido') return c.deadline <= s.currentDate ? { status: 'sin efecto', result: 'Venció sin respuesta.' } : undefined;
  const condition = c.condition;
  if (condition.kind === 'bill') {
    const bill = s.civic.history.find(row => row.id === condition.billId && row.date >= c.acceptedOn! && row.date <= c.deadline);
    if (bill?.status === 'aprobada') return { status: 'cumplido', result: 'El expediente fue aprobado por su procedimiento ordinario.' };
    if (bill?.status === 'rechazada' || bill?.status === 'retirada') return { status: 'incumplido', result: 'El expediente se cerró sin aprobación.' };
  } else {
    const paid = condition.ministryId === 'justicia'
      ? { date: s.justice?.monthly.at(-1)?.date, level: s.justice?.paidLevels?.[condition.area], ratio: s.justice?.paidAreas?.[condition.area] }
      : { date: s.interior?.monthly.at(-1)?.date, level: s.interior?.monthly.at(-1)?.levels?.[condition.area], ratio: s.interior?.monthly.at(-1)?.paidAreas?.[condition.area] };
    if (paid.date && paid.date > c.acceptedOn! && paid.date <= c.deadline && (paid.level ?? 25) >= condition.threshold
      && (paid.ratio ?? 0) >= minimumCommitmentPayment(condition.threshold) - .001)
      return { status: 'cumplido', result: 'La asignación consta en un cierre mensual ejecutado.' };
  }
  if (c.deadline <= s.currentDate) return { status: 'incumplido', result: 'Venció el plazo sin que se cumpliera la condición registrada.' };
}

function settleCommitments(input: GameState): GameState {
  const original = input.civic.interlocution;
  if (!original) return input;
  let state = input;
  let changed = false;
  const commitments = original.commitments.flatMap(row => {
    const final = open(row) ? resolve(state, row) : undefined;
    if (!final) return row.resolvedOn && daysBetween(row.resolvedOn, state.currentDate) > 720 ? [] : [row];
    changed = true;
    if (final.status === 'incumplido' || final.status === 'cumplido') {
      state = scheduleRepercussion(state, { id: 'acuerdo-' + row.id, kind: 'reunion', title: row.topic.title + ' · ' + final.status,
        references: row.topic.references, relationships: [{ personId: row.actorId, value: final.status === 'cumplido' ? 3 : -6, days: 120, detail: final.result }],
      });
    }
    if (row.visibility === 'publica') state = addNews(state, [nationalNews(state, {
      id: 'acuerdo-publico-' + row.id, headline: 'Se resuelve un compromiso sobre ' + row.topic.title.toLocaleLowerCase('es'),
      summary: final.result, category: 'politica', references: row.topic.references,
    })]);
    return [{ ...row, ...final, resolvedOn: state.currentDate }];
  });
  return changed || commitments.length !== original.commitments.length ? record(state, '', undefined, commitments) : state;
}

export function advanceInterlocution(input: GameState): GameState {
  const state = settleCommitments(input);
  if ((!state.interior && !state.justice) || state.dayCount % 7 !== 0 || !canExerciseExecutive(state)) return state;
  const date = state.currentDate;
  const topics = portfolioTopics(state).filter(topic => topic.priority >= 46);
  const candidates = state.civic.contacts.flatMap(person => {
    if (person.kind !== 'social' && !isJusticePost(person.postId) || !validActor(state, person)) return [];
    const recent = dialogueLog(state, person.id);
    if (recent.some(row => row.action === 'iniciativa' && daysBetween(row.date, date) < 30)) return [];
    return topics.flatMap(topic => {
      if (recent.some(row => row.topic === topic.id && daysBetween(row.date, date) < 85)
        || contactCommitments(state, person.id).some(row => row.topic.id === topic.id && open(row))) return [];
      const { relevant, affinity, relation, reliability } = chance(state, person, topic);
      if (relevant < .34) return [];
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
  const mode = channel < 20 && visibleVoice(state, person) ? 'declaracion' : channel < 68 ? 'reunion' : 'mensaje';
  return issueContactInitiative(state, person, topic, mode, channel < 48, affinity);
}

export function issueContactInitiative(state: GameState, person: PoliticalContact, topic: DialogueTopic,
  channel: 'declaracion' | 'reunion' | 'mensaje', withOffer: boolean, affinity = chance(state, person, topic).affinity): GameState {
  const date = state.currentDate;
  const key = ['iniciativa-' + topic.ministryId, person.id, topic.id, date].join('/');
  if (!validActor(state, person) || state.civic.messages.some(message => message.id === key)
    || dialogueLog(state, person.id).some(event => event.date === date && event.topic === topic.id && event.action === 'iniciativa')
    || channel === 'declaracion' && !visibleVoice(state, person)) return state;
  const commitments = [...ledger(state).commitments];
  if (channel === 'declaracion')
    return statement(record(state, person.id, { date, action: 'iniciativa', topic: topic.id }), person, topic, affinity > 2, key);
  const slot = channel === 'reunion' && !state.agenda.some(event => event.meeting?.personId === person.id && event.status === 'pending')
    ? firstMeetingSlot(state, addDays(date, 1)) : undefined;
  if (withOffer && topic.demand && !contactCommitments(state, person.id).some(row => row.topic.id === topic.id && open(row)))
    commitments.unshift(makeOffer(state, person, topic, 'discreta', 'ofrecido'));
  const next = record(state, person.id, { date, action: 'iniciativa', topic: topic.id }, commitments);
  const message: PrivateMessage = { id: key, topic: 'interlocucion-' + topic.id, senderId: person.id, senderPost: contactRole(state.civic, person),
    title: slot ? 'Petición de reunión · ' + topic.title : 'Comunicación · ' + topic.title,
    body: topic.summary + (commitments.length > ledger(state).commitments.length ? ' Propone un compromiso verificable para tratar en audiencia.' : ''),
    date, references: topic.references, ...(slot && { invitation: { ...slot, visibility: 'discreta' as const } }),
  };
  return { ...next, civic: { ...next.civic, messages: [message, ...next.civic.messages] } };
}
