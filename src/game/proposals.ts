import { activeAppointment, isAvailableInterlocutor } from './appointments';
import { addDays, daysBetween } from './calendar';
import { commitmentImportance, commitmentSubject, contactCommitments, type Commitment } from './commitments';
import { isNegotiationOffence } from './confidentialFacts';
import { executePersonalExchange, personalExchangeProblem } from './estate/transfers';
import { productName } from './exchange/policy';
import { familiarVoice } from './conversationCatalog';
import { pendingCriticalNotice } from './interruptions';
import { activeCommitmentOffer, dialogueTopicInterest, negotiableTopics, rejectCommitmentOffer } from './interlocution';
import { meetingCostProblem, meetingTone, meetingTurns, recordMeetingTurn, relationshipReading } from './meetingSession';
import { relationshipExplanation } from './opinions';
import { isReformMatter, parliamentaryMatters } from './parliament';
import { clamp, round1 } from './policies';
import { randomDraw } from './random';
import { relationshipKey, relationshipLeader, relationshipOwner, setRelationshipModifier } from './relationships';
import { personalRelationship } from './socialInteractions';
import { personalGreed, playerWellbeing } from './wellbeing/model';
import { alternativeElements, appointmentElement, availableProposalElements, commitmentElement, counterpartyOf, counterReason,
  elementGoal, elementTermsKey, evaluateElement, executeElement, ideologicalArgument, isSubstantive, proposalElementUnavailable,
  personalTransferFor, proposalCard, proposalFamily, recordProposalRefusal, subjectTopic, type ProposalContext } from './proposals/catalog';
import { recordNegotiationConduct, reportNegotiationConduct, shouldReportOffer } from './proposals/conduct';
import { evaluateProposalLaw, lawForParticipant, pressureWithoutDemand } from './proposals/law';
import { EMPTY_TERMS, NEGOTIATION_RECOVERY_DAYS, storeNegotiation, type Negotiation, type ProposalAgreement,
  type ProposalElement, type ProposalSide, type ProposalTerms } from './proposals/model';
import type { GameState, NewsReference } from './types';

export const PROPOSAL_COST = 18;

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
  const incoming = meeting.meeting!.foreignOffer;
  const side = incoming?.act === 'suministro' && incoming.delivery.direction === 'exportacion' ? 'offered' : 'requested';
  const available = incoming && !proposalElementUnavailable(context, incoming, undefined, side);
  const terms = available ? { ...EMPTY_TERMS, [side]: [incoming] }
    : offered && !proposalElementUnavailable(context, offered) ? { offered: [offered], requested: [] } : EMPTY_TERMS;
  const roundLimit = disposition < 42 ? 3 : disposition < 65 ? 5 : disposition < 83 ? 7 : 9;
  return { meetingId: meeting.id, playerId: state.constitution.playerPersonId, personId: person.id, date: state.currentDate,
    visibility: meeting.meeting!.visibility, terms, openingDisposition: disposition, disposition, roundLimit, round: 0, timeCharged: false, attempts: [], agreements: [],
    ...(available && { institutionalOffer: true as const, counter: { terms, previous: terms },
      response: { status: 'contraoferta' as const, reply: 'Le propongo estas condiciones. Si quiere, podemos revisarlas antes de firmar.' } }) };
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
const workingTerms = (terms: ProposalTerms) => sides.flatMap(side => terms[side].filter(isSubstantive).map(item => ({ item, side })));
const effectiveTerms = (terms: ProposalTerms) => ({ offered: terms.offered.filter(isSubstantive), requested: terms.requested.filter(isSubstantive) });
type Term = ReturnType<typeof workingTerms>[number];

export const hasExactCounter = (row: Negotiation) => !!row.counter && termsKey(row.terms) === termsKey(row.counter.terms);
export const isOriginalIncomingOffer = (row: Negotiation) => !!(row.sourceCommitmentId || row.institutionalOffer)
  && !!row.counter && termsKey(row.counter.terms) === termsKey(row.counter.previous);
export const proposalConfirmationKey = (row: Negotiation) => JSON.stringify([row.meetingId, row.round, termsKey(row.terms)]);

export function proposalMinutes(context: ProposalContext, row: Negotiation) {
  // An old counteroffer was already charged under D-217. Do not retroactively alter prior turns.
  const charged = row.timeCharged ?? (row.round > 0 && meetingTurns(context.meeting).some(turn => turn.action === 'send'));
  return charged ? 0 : PROPOSAL_COST;
}

function termSubject(context: ProposalContext, item: Term['item'], side: ProposalSide, source?: Commitment) {
  if (item.kind === 'commitment') {
    const condition = proposalCard(context, item, source, side).condition;
    if (condition) return commitmentSubject(condition);
  }
  return elementGoal(item);
}

function validateTerms(context: ProposalContext, terms: ProposalTerms, source?: Commitment, draft = false, privateReview = !draft): string | undefined {
  const real = workingTerms(terms);
  if (items(terms).filter(item => item.kind === 'ideology').length > 1) return 'Solo puedes añadir una vez los motivos ideológicos.';
  if (!draft && !real.length) return 'Añade una actuación que se pueda ejecutar o verificar.';
  if (!draft && pressureWithoutDemand(terms)) return 'La presión solo puede plantearse si se solicita una actuación concreta a cambio.';
  for (const side of sides) {
    for (const item of terms[side]) {
      const reason = proposalElementUnavailable(context, item, source, side);
      if (reason) return reason;
    }
  }
  const keys = real.map(({ side, item }) => `${item.kind === 'money' || item.kind === 'public-support' ? side : ''}/${termSubject(context, item, side, source)}`);
  if (new Set(keys).size !== keys.length) return 'Ya hay una condición sobre esa misma actuación. Modifica la que figura en la propuesta.';
  if (real.filter(({ item }) => item.kind === 'secret' && item.use === 'pressure').length > 1)
    return 'Plantea una sola amenaza por propuesta.';
  const transfers = real.flatMap(({ item, side }) => !privateReview && side === 'requested' && item.kind === 'money'
    ? [] : personalTransferFor(context, item, side) ?? []);
  return personalExchangeProblem(context.state, transfers);
}

function mainElement(terms: ProposalTerms) {
  const real = workingTerms(terms);
  return real.find(({ item }) => item.kind !== 'money' && item.kind !== 'asset' && item.kind !== 'secret') ?? real[0];
}

function negotiationKey(context: ProposalContext, item: Term['item']) {
  return `${context.state.constitution.playerPersonId}/${relationshipKey(counterpartyOf(context, item))}/${elementGoal(item)}`;
}

function attemptKey(context: ProposalContext, terms: ProposalTerms) {
  const real = workingTerms(terms);
  const item = real[0].item;
  if (real.length === 1 && proposalFamily(item.kind).side === real[0].side) return `${negotiationKey(context, item)}/${elementTermsKey(item)}`;
  return `${context.state.constitution.playerPersonId}/${context.person.id}/${termsKey(effectiveTerms(terms))}`;
}

function attemptedRecently(context: ProposalContext, key: string) {
  return context.state.civic.interlocution?.negotiations?.some(row => row.attempts.some(attempt => attempt.key === key
    && daysBetween(attempt.date, context.state.currentDate) < NEGOTIATION_RECOVERY_DAYS));
}

function score(context: ProposalContext, terms: ProposalTerms, source?: Commitment) {
  const argument = terms.offered.some(item => item.kind === 'ideology') ? ideologicalArgument(context)?.score ?? 0 : 0;
  const { state, person } = context;
  const { item } = mainElement(terms)!;
  const owner = relationshipOwner(state.civic, person);
  const isLeader = (owner.kind === 'organization' || owner.kind === 'party')
    && relationshipLeader(state.civic, owner.kind, owner.id)?.id === person.id;
  // The evaluator already sees the leader's bond through the entity, or the candidate's personal opinion for an appointment.
  const personal = owner.kind !== 'person' && !isLeader && item.kind !== 'appointment'
    ? clamp((personalRelationship(state, person).value - 50) * .10, -5, 5) : 0;
  const real = workingTerms(terms);
  const start = real.length === 1 ? evaluateElement(context, item, source, real[0].side) : 52;
  const consideration = real.length === 1 ? 0 : real.reduce((sum, term) => {
    const assessment = evaluateElement(context, term.item, source, term.side);
    if (term.item.kind === 'secret' && term.item.use === 'pressure') return sum + (term.side === 'offered' ? 8 + (assessment - 50) * .55 : 0);
    const neutral = term.side === 'requested' ? 73 : term.item.kind === 'money' || term.item.kind === 'asset' ? 63 : 46;
    return sum + (assessment - neutral) * (term.side === 'requested' ? .61 : .71);
  }, 0);
  const law = evaluateProposalLaw(terms);
  // The participant weighs the benefit and the risk together; friendship cannot remove an integrity objection.
  const penalty = law ? 8 + (person.integrity / 100) ** 2 * 51 + (law.severity === 'grave' ? 9 : 0)
    + (person.trait === 'conviccion' ? 5 : 0) : 0;
  const evaluation = start + clamp(consideration, -68, 61) + argument + personal - penalty;
  return clamp(evaluation, law ? 0 : 2, law ? Math.max(2, 97 - person.integrity * .82) : 98);
}

export function proposalChoices(context: ProposalContext, row: Negotiation, side: ProposalSide, replacing?: ProposalElement) {
  const source = proposalSource(context, row);
  if (row.sourceCommitmentId && !source) return [];
  return availableProposalElements(context, side, source).filter(item => {
    // A counterparty can volunteer a reserved document. A picker must not disclose what they know.
    if (item.kind === 'secret' && side === 'requested') return false;
    if (replacing && (item.kind !== replacing.kind || elementTermsKey(item) === elementTermsKey(replacing))) return false;
    const incoming = row.terms[side].filter(current => current !== replacing);
    return !validateTerms(context, { ...row.terms, [side]: [...incoming, item] }, source, true);
  });
}

export function proposalChoiceIssue(context: ProposalContext, row: Negotiation, side: ProposalSide, item: ProposalElement, replacing?: ProposalElement) {
  return validateTerms(context, { ...row.terms, [side]: [...row.terms[side].filter(previous => previous !== replacing), item] }, proposalSource(context, row), true);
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
  const newDiscussion = row.response.status !== 'rechazada';
  return storeNegotiation(state, { ...row, terms: EMPTY_TERMS, response: undefined, sourceCommitmentId: undefined,
    ...(newDiscussion && { timeCharged: false, reservationKey: undefined, playerOffenceId: undefined }) });
}

export function leaveProposal(state: GameState, personId: string, reject = false, reportId?: string): GameState {
  const context = proposalContext(state, personId);
  if (!context) return state;
  const row = negotiationFor(context);
  if (row.response && !row.counter || !items(row.terms).length && !row.counter) return state;
  const source = proposalSource(context, row);
  let next = reject && source ? rejectCommitmentOffer(state, context.person, source.id) : state;
  const reported = reportId && row.counter?.offenceId === reportId ? reportNegotiationConduct(next, reportId) : next;
  const reply = row.counter ? reported !== next ? 'Has rechazado la oferta y remitido lo ocurrido a la Fiscalía.'
    : reportId ? 'Has rechazado la oferta. La denuncia se puede volver a intentar desde la ficha de esta persona.'
      : 'Dejamos aquí la propuesta.' : 'Has descartado el borrador.';
  const saved = storeNegotiation(reported, { ...row, terms: EMPTY_TERMS, counter: undefined, sourceCommitmentId: undefined,
    timeCharged: false, reservationKey: undefined, playerOffenceId: undefined,
    response: { status: reject ? 'rechazada' : 'abandonada', reply } });
  return row.counter ? recordMeetingTurn(saved, context.meeting.id, { action: 'refuse', cost: 0,
    opening: 'Prefiero dejar aquí la negociación.',
    reply, decision: reject ? 'rechazo' : 'retirada', tone: 'neutro', reception: 'La propuesta queda cerrada. La relación apenas cambia.' }) : saved;
}

export function proposalActionUnavailable(context: ProposalContext, row: Negotiation, action: 'send' | 'accept'): string | undefined {
  if (action === 'accept' && !hasExactCounter(row)) return 'Solo se pueden aceptar los términos exactos de la contrapropuesta.';
  if (action === 'send' && hasExactCounter(row)) return 'Puedes aceptar esta oferta o cambiar sus condiciones.';
  if (row.response && row.response.status !== 'contraoferta') return 'Esta propuesta ya tiene una resolución.';
  const remaining = remainingTalk(row) ?? meetingCostProblem(context.meeting, proposalMinutes(context, row));
  if (remaining) return remaining;
  const source = proposalSource(context, row);
  if (row.sourceCommitmentId && !source) return 'La oferta original ha vencido o ya no está disponible.';
  const issue = validateTerms(context, row.terms, source, false, action === 'accept');
  if (issue) return issue;
  if (action === 'send' && attemptedRecently(context, attemptKey(context, row.terms))) return 'Estas condiciones ya se han tratado recientemente.';
}

export function replacementFor(row: Negotiation) {
  const item = row.terms.offered.find(element => element.kind === 'appointment');
  return item?.kind === 'appointment' ? item.incumbentId : null;
}

function finalize(context: ProposalContext, row: Negotiation, terms: ProposalTerms, source?: Commitment): GameState {
  const id = `acuerdo/${row.meetingId}/${row.agreements.length + 1}`;
  const failure = () => storeNegotiation(context.state, { ...row, terms, counter: undefined, sourceCommitmentId: undefined,
    response: { status: 'cerrada', reply: 'Una de las condiciones ya no se puede cumplir. El acuerdo no se ha formalizado.' } });
  if (validateTerms(context, terms, source)) return failure();
  const real = workingTerms(terms);
  const immediate = (term: Term) => term.item.kind === 'asset' || term.item.kind === 'money' && !term.item.days;
  const transfers = real.filter(immediate).flatMap(({ item, side }) => personalTransferFor(context, item, side) ?? []);
  let state = context.state;
  if (transfers.length) {
    state = executePersonalExchange(state, transfers, id);
    if (state === context.state) return failure();
  }
  const commitmentIds: string[] = [];
  const references: NewsReference[] = [];
  const replies: string[] = [];
  // Sign and act in the current capacity before a negotiated appointment changes the interlocutor's office.
  const other = real.filter(term => !immediate(term) && !(term.item.kind === 'secret' && term.item.use === 'pressure'))
    .sort((a, b) => Number(a.item.kind === 'appointment') - Number(b.item.kind === 'appointment'));
  for (const { item, side } of other) {
    const current = proposalContext(state, context.person.id);
    if (!current) return failure();
    // Transfer capacity was checked before the package. Deferred payments may leave the donor with less cash today.
    if (item.kind !== 'money' && proposalElementUnavailable(current, item, source, side)) return failure();
    const result = executeElement(current, item, id, source, side);
    if (result.state === state) return failure();
    state = result.state;
    if (result.commitmentId) commitmentIds.push(result.commitmentId);
    if (result.reference) references.push(result.reference);
    if (result.reply) replies.push(result.reply);
  }
  if (source && !commitmentIds.includes(source.id)) state = rejectCommitmentOffer(state, context.person, source.id);
  const offenceIds = [row.playerOffenceId, row.counter?.offenceId].filter((value): value is string => !!value);
  if (offenceIds.length && state.confidentialFacts) {
    const facts = { ...state.confidentialFacts };
    for (const offenceId of offenceIds) {
      const fact = facts[offenceId];
      if (fact && isNegotiationOffence(fact)) facts[offenceId] = { ...fact, agreementId: id };
    }
    state = { ...state, confidentialFacts: facts };
  }
  const solo = real.length === 1 && real[0].item.kind !== 'international' ? real[0] : undefined;
  const player = { kind: 'person' as const, id: row.playerId };
  const singleCounterparty = solo && counterpartyOf(context, solo.item);
  const agreement: ProposalAgreement = { id, date: context.state.currentDate, terms,
    ...(solo && { responsible: solo.side === 'offered' ? player : singleCounterparty, beneficiary: solo.side === 'offered' ? singleCounterparty : player }),
    ...(commitmentIds.length && { commitmentId: commitmentIds[0], commitmentIds }), ...(offenceIds.length && { offenceIds }),
    ...(references.length && { references }) };
  const reply = real.length === 1 && replies.length ? replies[0] : references.length
    ? 'El acuerdo queda firmado. Podremos comprobar en el expediente cuándo entra en vigor y cómo se cumple.' : commitmentIds.length
    ? 'De acuerdo. Dejemos por escrito quién hará cada cosa y en qué plazo.' : 'Tenemos un acuerdo. Podemos dar por hecho lo que acabamos de pactar.';
  return storeNegotiation(state, { ...row, terms, agreements: [...row.agreements, agreement], counter: undefined, sourceCommitmentId: undefined,
    response: { status: 'aceptada', reply } });
}

function proposeAlternative(context: ProposalContext, row: Negotiation, draw: number, value: number, source?: Commitment) {
  const { terms } = row;
  const { state, person } = context;
  const hasPrivateExchange = items(terms).some(item => item.kind === 'money' || item.kind === 'asset');
  const publicDuty = (side: ProposalSide) => terms[side].some(item => item.kind === 'parliament' || item.kind === 'public-support'
    || item.kind === 'appointment' || item.kind === 'commitment' || item.kind === 'initiative' || item.kind === 'mobilization' || item.kind === 'international');
  const opportunist = person.integrity < 52 && (person.trait === 'pragmatismo' || person.ambition > 66);
  const candidates: { terms: ProposalTerms; change: Term; removed?: boolean; replaces?: boolean; next: number }[] = [];
  const screened = new Set([termsKey(terms)]);
  const consider = (updated: ProposalTerms, change: Term, removed = false, replaces = false) => {
    const key = termsKey(updated);
    if (screened.has(key)) return;
    screened.add(key);
    if (validateTerms(context, updated, source) || attemptedRecently(context, attemptKey(context, updated))) return;
    const next = score(context, updated, source);
    // A counteroffer is a concrete offer that the other party will honor if no circumstances change.
    if (next >= value + negotiationRules.minimumImprovement && next >= draw - negotiationRules.counterMargin)
      candidates.push({ terms: updated, change, next, removed, replaces });
  };

  for (const side of sides) {
    const present = workingTerms(terms).filter(term => term.side === side);
    for (const { item } of present.slice(0, 5)) {
      const alternatives = alternativeElements(context, item, source, side);
      const count = candidates.length;
      const replace = (next: Term['item']) =>
        consider({ ...terms, [side]: terms[side].map(previous => previous === item ? next : previous) }, { item: next, side }, false, true);
      for (const next of alternatives.slice(0, 3)) replace(next);
      // Try the combined supply terms only if none of the individual adjustments was viable.
      if (candidates.length === count && item.kind === 'international' && item.act === 'suministro' && alternatives[3])
        replace(alternatives[3]);
      const reduced = terms[side].filter(previous => previous !== item);
      if (terms[side === 'offered' ? 'requested' : 'offered'].some(isSubstantive) || reduced.some(isSubstantive))
        consider({ ...terms, [side]: reduced }, { item, side }, true);
    }
    const seen = new Set<string>();
    const ranked = availableProposalElements(context, side, source).filter(isSubstantive)
      .filter(item => item.kind !== 'secret' || side === 'requested')
      .filter(item => {
        if (item.kind === 'money' || item.kind === 'asset') return hasPrivateExchange || opportunist && publicDuty(side === 'offered' ? 'requested' : 'offered');
        if (item.kind !== 'commitment' && item.kind !== 'public-support') return true;
        const topic = subjectTopic(context, item.topicId, source);
        return !!topic && (dialogueTopicInterest(context.state, context.person, topic) >= .27 || context.person.publicProfile?.interests.includes(topic.issue));
      })
      .map(item => ({ item, assessment: evaluateElement(context, item, source, side) }))
      .sort((a, b) => b.assessment - a.assessment)
      .filter(({ item }) => {
        const key = item.kind === 'commitment' ? `${item.kind}/${item.threshold === undefined ? 'ley' : 'presupuesto'}` : item.kind;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, 5);
    for (const { item } of ranked) {
      consider({ ...terms, [side]: [...terms[side], item] }, { item, side });
      for (const previous of present.slice(0, 2)) {
        consider({ ...terms, [side]: terms[side].map(term => term === previous.item ? item : term) }, { item, side }, false, true);
      }
    }
  }
  const original = mainElement(terms);
  const narrowChange = (candidate: typeof candidates[number]) => !!candidate.replaces && !!original && candidate.change.side === original.side
    && elementGoal(candidate.change.item) === elementGoal(original.item);
  const ranked = candidates.sort((a, b) => Number(!!evaluateProposalLaw(a.terms)) - Number(!!evaluateProposalLaw(b.terms))
    || Number(narrowChange(b)) - Number(narrowChange(a)) || Math.abs(a.next - draw) - Math.abs(b.next - draw))[0];
  if (!opportunist || hasPrivateExchange || !publicDuty('requested')) return ranked;
  const discretion = row.visibility === 'discreta' ? 1 : .35;
  const appetite = (52 - person.integrity) * (.12 + personalGreed(state, person) * .004) * discretion;
  const willingToAsk = randomDraw(state.civic.seed, `contrapartida/${row.meetingId}/${person.id}`) < appetite;
  if (!willingToAsk) return ranked;
  return candidates.find(({ terms, change, removed }) => !removed && change.side === 'offered'
    && (change.item.kind === 'money' || change.item.kind === 'asset') && evaluateProposalLaw(terms)?.bribe) ?? ranked;
}

function termsInConversation(context: ProposalContext, terms: ProposalTerms, source?: Commitment) {
  const describe = ({ item, side }: Term) => {
    const card = proposalCard(context, item, source, side);
    if (card.condition?.kind === 'allocation') return `llevar ${card.title} al nivel ${card.condition.threshold}`;
    if (item.kind === 'money') return `pagar ${card.amount}${item.days ? ` en un plazo de ${item.days} días` : ''}`;
    if (item.kind === 'asset') return `entregar ${card.title}`;
    if (item.kind === 'secret') return item.use === 'share' ? 'compartir un documento reservado' : 'usar información reservada como presión';
    if (item.kind === 'appointment') return `formalizar el nombramiento para ${card.title}`;
    if (item.kind === 'parliament') return `respaldar «${card.title}»`;
    if (item.kind === 'public-support') return `${item.withdraw ? 'retirar el apoyo a' : 'pronunciarse a favor de'} «${card.title}»`;
    if (item.kind === 'initiative') return `presentar «${card.title}»`;
    if (item.kind === 'international') {
      if (item.act === 'suministro') return item.replaces ? 'renegociar el contrato en las condiciones indicadas'
        : `realizar las entregas de ${productName(item.product)?.toLocaleLowerCase('es')} en las condiciones indicadas`;
      if (item.act === 'declaracion') return 'pronunciarse públicamente a favor de la cooperación';
      if (item.act === 'terminacion') return 'dar por terminado el acuerdo';
      return `firmar ${item.act === 'alianza' ? 'el tratado de alianza' : 'el acuerdo propuesto'}`;
    }
    return `acordar una actuación sobre «${card.title}»`;
  };
  const real = workingTerms(terms);
  const list = (side: ProposalSide) => {
    const selected = real.filter(term => term.side === side);
    return new Intl.ListFormat('es').format([...selected.slice(0, 3).map(describe), ...(selected.length > 3 ? ['atender el resto de las condiciones escritas'] : [])]);
  };
  return { offered: list('offered'), requested: list('requested'), describe };
}

function recordProposalResult(context: ProposalContext, row: Negotiation, action: 'send' | 'accept', next: GameState, source?: Commitment) {
  const updated = negotiationFor({ ...context, state: next });
  const response = updated.response!;
  const agreement = response.status === 'aceptada' ? updated.agreements.at(-1) : undefined;
  const current = context.person;
  const personal = personalRelationship(context.state, current).value;
  const real = workingTerms(row.terms);
  const commitmentId = agreement?.commitmentIds?.[0];
  const commitment = commitmentId && next.civic.interlocution?.commitments.find(entry => entry.id === commitmentId);
  let state = next;
  let remark = '';
  if (commitment && action === 'send' && !source && real.length === 1 && real[0].side === 'offered' && real[0].item.kind === 'commitment'
    && relationshipOwner(context.state.civic, current).kind !== 'person') {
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
  const opening = action === 'accept' ? 'Acepto las condiciones que acabamos de revisar.'
    : `${terms.offered ? `Puedo ${terms.offered}. ` : ''}${terms.requested ? `${familiar ? 'Por tu parte, ¿podrías' : 'Por su parte, ¿podría'} ${terms.requested}?` : ''}${argument}`.trim();
  const references: NewsReference[] = [...(agreement?.commitmentIds ?? []).map(id => ({ kind: 'commitment' as const, id })), ...agreement?.references ?? []];
  for (const { item } of workingTerms(row.terms)) {
    if (item.kind === 'extension' && !references.length) references.push({ kind: 'commitment', id: item.commitmentId });
    if (item.kind === 'parliament') {
      const matter = context.matters.find(entry => entry.id === item.matterId);
      if (matter) references.push({ kind: isReformMatter(matter) ? 'constitutional-reform' : 'legislative-file', id: matter.id });
    }
  }
  const decision = response.status === 'aceptada' ? 'acuerdo' : response.status === 'contraoferta' ? 'contraoferta' : 'rechazo';
  const cost = proposalMinutes(context, row);
  return recordMeetingTurn(state, context.meeting.id, { action, cost, opening, reply: response.reply + remark,
    actionLabel: cost ? 'Negociación' : action === 'accept' ? 'Aceptar acuerdo' : row.counter ? 'Enviar contraoferta' : 'Presentar condiciones',
    decision, tone: meetingTone(change), reception: relationshipReading(change), personalChange: change, references });
}

/** Use one stable reservation draw per actor and subject. A better offer changes the terms, not the draw. */
export function answerProposal(state: GameState, personId: string, action: 'send' | 'accept', confirmedIncumbent?: string, confirmedLegal?: string): GameState {
  const context = proposalContext(state, personId);
  if (!context) return state;
  const row = negotiationFor(context);
  if (proposalActionUnavailable(context, row, action)) return state;
  const incumbent = replacementFor(row);
  if (incumbent && incumbent !== confirmedIncumbent) return state;
  const source = proposalSource(context, row);
  const law = evaluateProposalLaw(row.terms);
  const playerLaw = lawForParticipant(law, 'offered');
  if (law && confirmedLegal !== proposalConfirmationKey(row)) return state;
  const real = workingTerms(row.terms);
  const { item } = mainElement(row.terms)!;
  const defaultKey = item.kind === 'extension' ? 'renegociar/' + item.commitmentId : `propuestas/${negotiationKey(context, item)}`;
  const key = row.reservationKey ?? defaultKey;
  const attempt = { key: attemptKey(context, row.terms), date: state.currentDate };
  const playerId = state.constitution.playerPersonId;
  const offenceId = `hecho/${row.meetingId}/${row.round + 1}/${playerId}`;
  const unavailable = validateTerms(context, row.terms, source);
  if (unavailable) {
    const disposition = Math.max(0, row.disposition - negotiationRules.cost.mixed);
    const round = row.round + 1;
    const refused = storeNegotiation(state, { ...row, timeCharged: true, reservationKey: key, round, disposition, attempts: [...row.attempts, attempt],
      counter: undefined, sourceCommitmentId: undefined, response: { status: disposition && round < row.roundLimit ? 'rechazada' : 'agotada', reply: unavailable } });
    return recordProposalResult(context, row, action, refused, source);
  }
  const conductText = (terms: ProposalTerms) => {
    const { offered, requested } = termsInConversation(context, terms, source);
    const playerName = context.state.civic.contacts.find(person => person.id === playerId)?.name ?? 'La Presidencia';
    return `${offered ? `Las condiciones preveían que ${playerName} debía ${offered}. ` : ''}${requested ? `${context.person.name} debía ${requested}.` : ''}`.trim();
  };
  const recorded = playerLaw && (action === 'send' || !row.playerOffenceId) ? recordNegotiationConduct(context, playerLaw, offenceId, playerId,
    action === 'send' ? 'oferta' : 'aceptacion', `${action === 'send' ? 'La propuesta se comunicó durante la reunión.' : 'El jugador confirmó estas condiciones durante la reunión.'} ${conductText(row.terms)}`) : state;
  const actualOffenceId = recorded.confidentialFacts?.[offenceId] ? offenceId : row.playerOffenceId;
  const updatedContext = { ...context, state: recorded };
  const ongoing: Negotiation = { ...row, timeCharged: true, reservationKey: key, playerOffenceId: actualOffenceId,
    attempts: [...row.attempts, attempt] };
  if (action === 'accept') {
    return recordProposalResult(context, row, action, finalize(updatedContext, ongoing, row.counter!.terms, source), source);
  }
  const draw = randomDraw(state.civic.seed, key);
  const value = score(context, row.terms, source);
  const margin = value - draw;
  const { cost } = negotiationRules;
  const spent = margin >= 0 ? cost.good : margin >= -12 ? cost.mixed : margin >= -negotiationRules.counterReach ? cost.poor : cost.overreach;
  const next: Negotiation = { ...ongoing, disposition: Math.max(0, row.disposition - spent), round: row.round + 1 };
  if (margin >= 0) return recordProposalResult(context, row, action, finalize(updatedContext, next, row.terms, source), source);
  const exhausted = next.disposition <= 0 || next.round >= next.roundLimit;
  const canDenounce = recorded.confidentialFacts?.[offenceId] && shouldReportOffer(recorded, context.person, offenceId, relationshipExplanation(state, context.person).value);
  const afterReport = canDenounce ? reportNegotiationConduct(recorded, offenceId, personId) : recorded;
  const denounced = afterReport !== recorded;
  const alternative = !exhausted && !denounced && margin >= -negotiationRules.counterReach ? proposeAlternative(updatedContext, row, draw, value, source) : undefined;
  if (alternative) {
    const counterLaw = lawForParticipant(evaluateProposalLaw(alternative.terms), 'requested');
    const counterId = `hecho/${row.meetingId}/${next.round}/${personId}`;
    const change = alternative.change;
    const phrase = termsInConversation(context, alternative.terms, source).describe(change);
    const reply = alternative.removed ? 'Podríamos entendernos si quitamos una de las condiciones. La he señalado en la propuesta.'
      : alternative.replaces && change.item.kind === item.kind && real.length === 1
        ? counterReason(context, change.item, source, item) : change.side === 'offered' ? `Podríamos llegar a un acuerdo si puede ${phrase}.`
          : `Por mi parte, puedo ${phrase}.`;
    const withCounter = counterLaw ? recordNegotiationConduct(updatedContext, counterLaw, counterId, personId, 'oferta',
      `La contraparte presentó estas condiciones durante la reunión. ${conductText(alternative.terms)}`) : recorded;
    return recordProposalResult(context, row, action, storeNegotiation(withCounter, { ...next, terms: alternative.terms,
      counter: { terms: alternative.terms, previous: row.terms, ...(withCounter.confidentialFacts?.[counterId] && { offenceId: counterId }) },
      response: { status: 'contraoferta', reply } }), source);
  }
  const rejected = source || law || real.length !== 1 ? afterReport : recordProposalRefusal({ ...context, state: afterReport }, item);
  const status = exhausted || denounced ? 'agotada' : 'rechazada';
  const { requested } = termsInConversation(context, row.terms, source);
  const reply = denounced ? 'No voy a aceptar esa propuesta. Voy a poner lo ocurrido en conocimiento de la Fiscalía.'
    : exhausted ? 'Ya le he explicado mi posición. Por hoy prefiero dejar aquí la negociación.'
      : law ? 'No voy a aceptar una propuesta en esos términos.'
        : requested && real.length === 1 ? `No estoy en disposición de ${requested} en estas condiciones.`
          : 'Entiendo lo que me propone, pero estas condiciones no me permiten aceptar el acuerdo.';
  return recordProposalResult(context, row, action, storeNegotiation(rejected, { ...next, counter: undefined, sourceCommitmentId: undefined,
    ...(denounced && { disposition: 0 }), response: { status, reply } }), source);
}
