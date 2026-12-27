import { activeAppointment, isAvailableInterlocutor } from './appointments';
import { addDays, daysBetween } from './calendar';
import { commitmentImportance, contactCommitments, type Commitment } from './commitments';
import { familiarVoice } from './conversationCatalog';
import { pendingCriticalNotice } from './interruptions';
import { activeCommitmentOffer, negotiableTopics, rejectCommitmentOffer } from './interlocution';
import { meetingCostProblem, meetingTone, recordMeetingTurn, relationshipReading } from './meetingSession';
import { relationshipExplanation } from './opinions';
import { isReformMatter, parliamentaryMatters } from './parliament';
import { clamp, round1 } from './policies';
import { randomDraw } from './random';
import { relationshipKey, relationshipLeader, relationshipOwner, setRelationshipModifier } from './relationships';
import { personalRelationship } from './socialInteractions';
import { playerWellbeing } from './wellbeing/model';
import { alternativeElements, appointmentElement, availableProposalElements, commitmentElement, counterpartyOf, counterReason,
  elementGoal, elementTermsKey, evaluateElement, executeElement, ideologicalArgument, isSubstantive, proposalElementUnavailable,
  proposalCard, proposalFamily, recordProposalRefusal, type ProposalContext } from './proposals/catalog';
import { EMPTY_TERMS, NEGOTIATION_RECOVERY_DAYS, storeNegotiation, type Negotiation, type ProposalAgreement,
  type ProposalElement, type ProposalSide, type ProposalTerms } from './proposals/model';
import type { GameState, NewsReference } from './types';

export const PROPOSAL_COST = { send: 18, accept: 8, refuse: 5 } as const;

export const negotiationRules = {
  base: 61, relation: .32, credibility: 3, stress: .12,
  minimum: 25, maximum: 96,
  cost: { good: 10, mixed: 16, poor: 25, overreach: 30 },
  minimumImprovement: 5, counterMargin: 8, counterReach: 30,
} as const;

function opening(state: GameState, person: ProposalContext['person']) {
  const entries = contactCommitments(state, person.id);
  const completed = entries.filter(row => row.status === 'cumplido').length;
  const missed = entries.filter(row => row.status === 'incumplido').length;
  const credibility = clamp((completed - missed * 2) * negotiationRules.credibility, -12, 9);
  const profile = person.trait === 'dialogo' || person.trait === 'pragmatismo' ? 8 : person.trait === 'orgullo' ? -7 : 0;
  const fatigue = Math.max(0, (playerWellbeing(state)?.stress ?? 24) - 30) * negotiationRules.stress;
  return Math.round(clamp(negotiationRules.base + (relationshipExplanation(state, person).value - 50) * negotiationRules.relation
    + credibility + profile - fatigue, negotiationRules.minimum, negotiationRules.maximum));
}

export function proposalContext(state: GameState, personId: string): ProposalContext | undefined {
  if (state.phase !== 'playing' || state.campaignEnd || pendingCriticalNotice(state) || state.civic.plenary.queue.length || state.civic.plenary.result) return undefined;
  const person = state.civic.contacts.find(row => row.id === personId);
  if (!isAvailableInterlocutor(state, person)) return undefined;
  const meeting = activeAppointment(state, personId);
  if (!meeting?.meeting || meeting.meeting.custodyCaseId || meeting.meeting.extraordinary) return undefined;
  return { state, person, meeting, topics: negotiableTopics(state, person), matters: parliamentaryMatters(state) };
}

function initialNegotiation(context: ProposalContext): Negotiation {
  const { state, person, meeting } = context;
  const disposition = opening(state, person);
  const target = meeting.meeting!.target;
  const postId = target?.postId ?? (target?.portfolioId ? `ministro-${target.portfolioId}` : undefined);
  const offered = postId ? appointmentElement(context, postId) : undefined;
  const terms = offered && !proposalElementUnavailable(context, offered) ? { offered: [offered], requested: [] } : EMPTY_TERMS;
  const roundLimit = disposition < 42 ? 3 : disposition < 65 ? 5 : disposition < 83 ? 7 : 9;
  return { meetingId: meeting.id, playerId: state.constitution.playerPersonId, personId: person.id, date: state.currentDate,
    visibility: meeting.meeting!.visibility, terms, openingDisposition: disposition, disposition, roundLimit, round: 0, attempts: [], agreements: [] };
}

export function negotiationFor(context: ProposalContext): Negotiation {
  return context.state.civic.interlocution?.negotiations?.find(row => row.meetingId === context.meeting.id
    && row.playerId === context.state.constitution.playerPersonId && row.personId === context.person.id) ?? initialNegotiation(context);
}

export function remainingTalk(row: Negotiation): string | undefined {
  if (row.closedOn) return 'La reunión ya está cerrada.';
  if (row.disposition <= 0 || row.round >= row.roundLimit) return 'Tu interlocutor ya no quiere seguir negociando en esta cita.';
}

export function receivedCommitmentOffers(context: ProposalContext): Commitment[] {
  return contactCommitments(context.state, context.person.id).filter(row => row.status === 'ofrecido' && row.deadline > context.state.currentDate);
}

export function proposalSource(context: ProposalContext, row: Negotiation): Commitment | undefined {
  return row.sourceCommitmentId ? activeCommitmentOffer(context.state, context.person, row.sourceCommitmentId) : undefined;
}

const sides: ProposalSide[] = ['offered', 'requested'];
const items = (terms: ProposalTerms) => [...terms.offered, ...terms.requested];
const termsKey = (terms: ProposalTerms) => JSON.stringify(sides.map(side => terms[side].map(elementTermsKey).sort()));
export const hasExactCounter = (row: Negotiation) => !!row.counter && termsKey(row.terms) === termsKey(row.counter.terms);
export const isOriginalIncomingOffer = (row: Negotiation) => !!row.sourceCommitmentId && !!row.counter && termsKey(row.counter.terms) === termsKey(row.counter.previous);

function validateTerms(context: ProposalContext, terms: ProposalTerms, source?: Commitment, draft = false): string | undefined {
  const all = items(terms);
  const substantive = all.filter(isSubstantive);
  if (substantive.length > 1) return 'Esta etapa admite una actuación verificable por propuesta.';
  if (all.filter(item => item.kind === 'ideology').length > 1) return 'Solo puedes añadir una vez los motivos ideológicos.';
  if (!draft && !substantive.length) return 'Añade una actuación que se pueda ejecutar o verificar.';
  if (sides.some(side => terms[side].some(item => proposalFamily(item.kind)?.side !== side))) return 'La actuación está en el lado incorrecto.';
  if (source && substantive.some(item => item.kind !== 'commitment' || item.topicId !== source.topic.id)) return 'Solo puedes ajustar la condición de la oferta recibida.';
  for (const item of all) {
    const reason = proposalElementUnavailable(context, item, source);
    if (reason) return reason;
  }
}

function mainElement(terms: ProposalTerms) {
  return items(terms).find(isSubstantive);
}

function negotiationKey(context: ProposalContext, item: NonNullable<ReturnType<typeof mainElement>>) {
  return `${context.state.constitution.playerPersonId}/${relationshipKey(counterpartyOf(context, item))}/${elementGoal(item)}`;
}

function attemptKey(context: ProposalContext, item: NonNullable<ReturnType<typeof mainElement>>) {
  return `${negotiationKey(context, item)}/${elementTermsKey(item)}`;
}

function attemptedRecently(context: ProposalContext, key: string) {
  return context.state.civic.interlocution?.negotiations?.some(row => row.attempts.some(attempt => attempt.key === key
    && daysBetween(attempt.date, context.state.currentDate) < NEGOTIATION_RECOVERY_DAYS));
}

function score(context: ProposalContext, terms: ProposalTerms, source?: Commitment) {
  const argument = terms.offered.some(item => item.kind === 'ideology') ? ideologicalArgument(context)?.score ?? 0 : 0;
  const { state, person } = context;
  const item = mainElement(terms)!;
  const owner = relationshipOwner(state.civic, person);
  const isLeader = (owner.kind === 'organization' || owner.kind === 'party')
    && relationshipLeader(state.civic, owner.kind, owner.id)?.id === person.id;
  // The evaluator already sees the leader's bond through the entity, or the candidate's personal opinion for an appointment.
  const personal = owner.kind !== 'person' && !isLeader && item.kind !== 'appointment'
    ? clamp((personalRelationship(state, person).value - 50) * .10, -5, 5) : 0;
  return clamp(evaluateElement(context, item, source) + argument + personal, 2, 98);
}

export function proposalChoices(context: ProposalContext, row: Negotiation, side: ProposalSide, replacing?: ProposalElement) {
  const source = proposalSource(context, row);
  if (row.sourceCommitmentId && !source) return [];
  return availableProposalElements(context, side, source).filter(item => {
    if (replacing && (item.kind !== replacing.kind || elementTermsKey(item) === elementTermsKey(replacing))) return false;
    const incoming = row.terms[side].filter(current => current !== replacing);
    return !validateTerms(context, { ...row.terms, [side]: [...incoming, item] }, source, true);
  });
}

export function editProposal(state: GameState, personId: string, terms: ProposalTerms): GameState {
  const context = proposalContext(state, personId);
  if (!context) return state;
  const row = negotiationFor(context);
  if (row.closedOn || row.response && row.response.status !== 'contraoferta') return state;
  const source = proposalSource(context, row);
  const removingOnly = sides.every(side => {
    const previous = row.terms[side].map(elementTermsKey);
    return terms[side].every(item => {
      const index = previous.indexOf(elementTermsKey(item));
      if (index < 0) return false;
      previous.splice(index, 1);
      return true;
    });
  });
  if (!removingOnly && (row.sourceCommitmentId && !source || validateTerms(context, terms, source, true))) return state;
  return storeNegotiation(state, { ...row, terms });
}

export function changeProposalElement(state: GameState, personId: string, side: ProposalSide, item?: ProposalElement, replaceKey?: string) {
  const context = proposalContext(state, personId);
  if (!context) return state;
  const row = negotiationFor(context);
  const current = row.terms[side];
  if (replaceKey && !current.some(element => elementTermsKey(element) === replaceKey)) return state;
  const elements = current.filter(element => elementTermsKey(element) !== replaceKey);
  return editProposal(state, personId, { ...row.terms, [side]: item ? [...elements, item] : elements });
}

export function openCommitmentProposal(state: GameState, personId: string, offerId: string): GameState {
  const context = proposalContext(state, personId);
  if (!context) return state;
  const source = activeCommitmentOffer(state, context.person, offerId);
  const row = negotiationFor(context);
  if (!source || row.closedOn || row.counter || !row.response && items(row.terms).length) return state;
  const terms: ProposalTerms = { offered: [commitmentElement(context, { ...source.topic, demand: source.condition })], requested: [] };
  if (validateTerms(context, terms, source)) return state;
  return storeNegotiation(state, { ...row, terms, sourceCommitmentId: source.id, counter: { terms, previous: terms },
    response: { status: 'contraoferta', reply: 'Estas son las condiciones que propongo.' } });
}

export function openCommitmentExtension(state: GameState, personId: string, id: string): GameState {
  const context = proposalContext(state, personId);
  if (!context) return state;
  const row = negotiationFor(context);
  if (row.closedOn || row.counter || !row.response && items(row.terms).length) return state;
  const commitment = contactCommitments(state, personId).find(record => record.id === id);
  if (!commitment) return state;
  const terms: ProposalTerms = { offered: [], requested: [{ kind: 'extension', commitmentId: id, deadline: commitment.deadline }] };
  return validateTerms(context, terms) ? state : storeNegotiation(state, { ...row, terms, response: undefined, sourceCommitmentId: undefined });
}

export function newProposal(state: GameState, personId: string): GameState {
  const context = proposalContext(state, personId);
  if (!context) return state;
  const row = negotiationFor(context);
  if (remainingTalk(row) || !row.response || row.counter) return state;
  return storeNegotiation(state, { ...row, terms: EMPTY_TERMS, response: undefined, sourceCommitmentId: undefined });
}

export function leaveProposal(state: GameState, personId: string, reject = false): GameState {
  const context = proposalContext(state, personId);
  if (!context) return state;
  const row = negotiationFor(context);
  if (row.response && !row.counter || !items(row.terms).length && !row.counter) return state;
  if (row.counter && meetingCostProblem(context.meeting, PROPOSAL_COST.refuse)) return state;
  const source = proposalSource(context, row);
  const next = reject && source ? rejectCommitmentOffer(state, context.person, source.id) : state;
  const reply = row.counter ? 'Entendido. Dejemos aquí la propuesta.' : 'Has descartado el borrador.';
  const saved = storeNegotiation(next, { ...row, terms: EMPTY_TERMS, counter: undefined, sourceCommitmentId: undefined,
    response: { status: reject ? 'rechazada' : 'abandonada', reply } });
  return row.counter ? recordMeetingTurn(saved, context.meeting.id, { action: 'refuse', cost: PROPOSAL_COST.refuse,
    opening: `Agradezco la oferta, pero prefiero dejar aquí la conversación sobre ${termsInConversation(context, row.counter.terms, source)}.`,
    reply, decision: reject ? 'rechazo' : 'retirada', tone: 'neutro', reception: 'La propuesta queda cerrada. La relación apenas cambia.' }) : saved;
}

export function proposalActionUnavailable(context: ProposalContext, row: Negotiation, action: 'send' | 'accept'): string | undefined {
  if (action === 'accept' && !hasExactCounter(row)) return 'Solo se pueden aceptar los términos exactos de la contrapropuesta.';
  if (action === 'send' && hasExactCounter(row)) return 'Puedes aceptar esta oferta o cambiar sus condiciones.';
  if (row.response && row.response.status !== 'contraoferta') return 'Esta propuesta ya tiene una resolución.';
  const remaining = remainingTalk(row) ?? meetingCostProblem(context.meeting, PROPOSAL_COST[action]);
  if (remaining) return remaining;
  const source = proposalSource(context, row);
  if (row.sourceCommitmentId && !source) return 'La oferta original ha vencido o ya no está disponible.';
  const issue = validateTerms(context, row.terms, source);
  if (issue) return issue;
  if (action === 'send' && attemptedRecently(context, attemptKey(context, mainElement(row.terms)!))) return 'Estas condiciones ya se han tratado recientemente.';
}

export function replacementFor(row: Negotiation) {
  const item = mainElement(row.terms);
  return item?.kind === 'appointment' ? item.incumbentId : null;
}

function finalize(context: ProposalContext, row: Negotiation, terms: ProposalTerms, source?: Commitment): GameState {
  const item = mainElement(terms)!;
  const id = `acuerdo/${row.meetingId}/${row.agreements.length + 1}`;
  const result = executeElement(context, item, id, source);
  if (result.state === context.state) return storeNegotiation(context.state, { ...row, terms, counter: undefined, sourceCommitmentId: undefined,
    response: { status: 'cerrada', reply: 'Han cambiado las circunstancias. El acuerdo no se ha formalizado.' } });
  const player = { kind: 'person' as const, id: row.playerId };
  const counterparty = counterpartyOf(context, item);
  const offered = proposalFamily(item.kind).side === 'offered';
  const agreement: ProposalAgreement = { id, date: context.state.currentDate, terms, responsible: offered ? player : counterparty,
    beneficiary: offered ? counterparty : player, ...(result.commitmentId && { commitmentId: result.commitmentId }) };
  return storeNegotiation(result.state, { ...row, terms, agreements: [...row.agreements, agreement], counter: undefined, sourceCommitmentId: undefined,
    response: { status: 'aceptada', reply: result.reply ?? 'Hemos alcanzado un acuerdo.' } });
}

function proposeAlternative(context: ProposalContext, row: Negotiation, draw: number, value: number, source?: Commitment) {
  const current = mainElement(row.terms)!;
  const side = proposalFamily(current.kind).side;
  const candidates = alternativeElements(context, current, source).flatMap(item => {
    const terms = { ...row.terms, [side]: row.terms[side].map(previous => previous === current ? item : previous) };
    if (validateTerms(context, terms, source) || attemptedRecently(context, attemptKey(context, item))) return [];
    const next = score(context, terms, source);
    return next >= value + negotiationRules.minimumImprovement && next >= draw - negotiationRules.counterMargin ? [{ item, terms, next }] : [];
  });
  return candidates.sort((a, b) => a.next - b.next)[0];
}

function termsInConversation(context: ProposalContext, terms: ProposalTerms, source?: Commitment) {
  const item = mainElement(terms);
  if (!item) return 'estas condiciones';
  const card = proposalCard(context, item, source);
  if (card.condition?.kind === 'allocation') return `la asignación de ${card.title} al nivel ${card.condition.threshold}`;
  return `«${card.title}»${card.amount ? ` (${card.amount})` : ''}`;
}

function recordProposalResult(context: ProposalContext, row: Negotiation, action: 'send' | 'accept', next: GameState, source?: Commitment) {
  const updated = negotiationFor({ ...context, state: next });
  const response = updated.response!;
  const item = mainElement(row.terms)!;
  const commitmentId = response.status === 'aceptada' ? updated.agreements.at(-1)?.commitmentId : undefined;
  const current = context.person;
  const personal = personalRelationship(context.state, current).value;
  const representative = relationshipOwner(context.state.civic, current);
  const commitment = commitmentId && next.civic.interlocution?.commitments.find(entry => entry.id === commitmentId);
  let state = next;
  let remark = '';
  if (commitment && item.kind === 'commitment' && action === 'send' && !source && representative.kind !== 'person') {
    const important = commitmentImportance(state, commitment);
    const draw = randomDraw(state.civic.seed, `gesto/${row.meetingId}/${commitment.id}`);
    const trust = clamp(28 + personal * .42 + (important === 'estrategico' ? 18 : important === 'importante' ? 8 : 0)
      + (current.trait === 'conviccion' ? -7 : 0), 15, 80);
    if (draw < trust) {
      const id = `ofrecimiento/${commitment.id}`;
      state = setRelationshipModifier(state, { kind: 'person', id: current.id }, id, { id,
        label: 'Buena impresión por un ofrecimiento', value: important === 'estrategico' ? 2 : 1,
        expiresOn: addDays(state.currentDate, 60), fadesFrom: state.currentDate, relationshipPlayerId: row.playerId,
        detail: 'Tu interlocutor valoró que ofrecieras asumir ese compromiso por iniciativa propia.' });
      remark = ' Agradezco que la iniciativa haya partido de su lado.';
    }
  }
  const after = state.civic.contacts.find(person => person.id === current.id) ?? current;
  const change = round1(personalRelationship(state, after).value - personal);
  const terms = termsInConversation(context, row.terms, source);
  const argument = row.terms.offered.some(element => element.kind === 'ideology') ? ' Creo que nuestras prioridades políticas tienen algo en común.' : '';
  const familiar = familiarVoice(current, personal);
  const opening = action === 'accept' ? `Acepto estas condiciones sobre ${terms}.`
    : item.kind === 'commitment' && !source ? `Puedo comprometerme con ${terms}. No pido nada a cambio.${argument}`
      : item.kind === 'commitment' ? `Le propongo cambiar las condiciones sobre ${terms}.${argument}`
        : proposalFamily(item.kind).side === 'offered' ? `${familiar ? 'Quiero ofrecerte' : 'Quiero ofrecerle'} un acuerdo sobre ${terms}.${argument}`
          : `${familiar ? 'Quería pedirte' : 'Quería pedirle'} que lleguemos a un acuerdo sobre ${terms}.${argument}`;
  const references: NewsReference[] = [];
  if (commitmentId) references.push({ kind: 'commitment', id: commitmentId });
  else if (item.kind === 'extension') references.push({ kind: 'commitment', id: item.commitmentId });
  if (item.kind === 'parliament') {
    const matter = context.matters.find(entry => entry.id === item.matterId);
    if (matter) references.push({ kind: isReformMatter(matter) ? 'constitutional-reform' : 'legislative-file', id: matter.id });
  }
  const alternative = response.status === 'contraoferta' && updated.counter
    ? ` La alternativa que le propongo es ${termsInConversation(context, updated.counter.terms, source)}.` : '';
  const decision = response.status === 'aceptada' ? 'acuerdo' : response.status === 'contraoferta' ? 'contraoferta' : 'rechazo';
  return recordMeetingTurn(state, context.meeting.id, { action, cost: PROPOSAL_COST[action], opening, reply: response.reply + remark + alternative,
    ...(action === 'send' && row.counter && { actionLabel: 'Enviar contraoferta' }),
    decision, tone: meetingTone(change), reception: relationshipReading(change), personalChange: change, references });
}

/** Use one stable reservation draw per actor and subject. A better offer changes the terms, not the draw. */
export function answerProposal(state: GameState, personId: string, action: 'send' | 'accept', confirmedIncumbent?: string): GameState {
  const context = proposalContext(state, personId);
  if (!context) return state;
  const row = negotiationFor(context);
  if (proposalActionUnavailable(context, row, action)) return state;
  const incumbent = replacementFor(row);
  if (incumbent && incumbent !== confirmedIncumbent) return state;
  const source = proposalSource(context, row);
  if (action === 'accept') {
    const key = attemptKey(context, mainElement(row.terms)!);
    const accepted = { ...row, attempts: [...row.attempts, { key, date: state.currentDate }] };
    return recordProposalResult(context, row, action, finalize(context, accepted, row.counter!.terms, source), source);
  }
  const item = mainElement(row.terms)!;
  const draw = randomDraw(state.civic.seed, item.kind === 'extension' ? 'renegociar/' + item.commitmentId : `propuestas/${negotiationKey(context, item)}`);
  const value = score(context, row.terms, source);
  const margin = value - draw;
  const { cost } = negotiationRules;
  const spent = margin >= 0 ? cost.good : margin >= -12 ? cost.mixed : margin >= -negotiationRules.counterReach ? cost.poor : cost.overreach;
  const next: Negotiation = { ...row, disposition: Math.max(0, row.disposition - spent), round: row.round + 1,
    attempts: [...row.attempts, { key: attemptKey(context, item), date: state.currentDate }] };
  if (margin >= 0) return recordProposalResult(context, row, action, finalize(context, next, row.terms, source), source);
  const exhausted = next.disposition <= 0 || next.round >= next.roundLimit;
  const alternative = !exhausted && margin >= -negotiationRules.counterReach ? proposeAlternative(context, row, draw, value, source) : undefined;
  if (alternative) return recordProposalResult(context, row, action,
    storeNegotiation(state, { ...next, terms: alternative.terms, counter: { terms: alternative.terms, previous: row.terms },
      response: { status: 'contraoferta', reply: counterReason(context, alternative.item, source) } }), source);
  const rejected = source ? state : recordProposalRefusal(context, item);
  return recordProposalResult(context, row, action, storeNegotiation(rejected, { ...next, counter: undefined, sourceCommitmentId: undefined,
    response: { status: exhausted ? 'agotada' : 'rechazada', reply: exhausted ? 'Por hoy prefiero dejar aquí la negociación.' : 'No puedo aceptar esas condiciones.' } }), source);
}
