import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';
import { activeAppointment, beginAppointment, finishAppointment, nextAppointment, requestAppointment } from './appointments';
import { endCampaign } from './campaignEnd';
import { addDays, daysBetween, MEETING_SLOTS, MINUTES_PER_DAY } from './calendar';
import { migrateCivicState } from './civicMigration';
import { createCommitment, presidentialCommitments, settleCommitments } from './commitments';
import { commitmentAction, commitmentActionLabel, commitmentDestination } from './commitmentActions';
import { quoteCommitmentBudget } from './commitmentBudget';
import { LAW_BY_ID } from './civicData';
import { companyDirector, companyPost } from './enterprises/queries';
import { dialogueAvailable, speakAbout, topicsForContact } from './interlocution';
import { quoteInteriorBudget, setInteriorBudget } from './interior/portfolio';
import { quoteJusticeBudget } from './justice/portfolio';
import { proposeBill, withdrawParliamentaryMatter } from './legislation';
import { meetingActionOffered, resolveMeetingProposal } from './meetings';
import { appointmentPost, appointmentPostTitle, CHIEF_OF_STAFF_POST, dismissContact, postHolder } from './personnel';
import { personalityCategories, personalityDirectoryContext } from './personalities';
import { advancePrivateMessages } from './privateMessages';
import { answerProposal, changeProposalElement, editProposal, hasExactCounter, isOriginalIncomingOffer, leaveProposal, negotiationFor, newProposal,
  openCommitmentProposal, proposalActionUnavailable, proposalChoices, proposalContext } from './proposals';
import { appointmentElement, availableProposalElements, ideologicalArgument, parliamentElement, proposalCard } from './proposals/catalog';
import { EMPTY_TERMS, retainNegotiations, storeNegotiation } from './proposals/model';
import { advanceFastForwardTick, advanceRealTimeMinutes } from './simulation';
import type { GameState, ScheduledEvent } from './types';
import { personalDoctor } from './wellbeing/model';
import { createInitialGameState } from './worldData';

const start = (seed = 42) => createInitialGameState('playing', seed);
const DOCTOR = 'asesor-medico';
const INTERIOR = 'ministro-interior';
const context = (state: GameState, id: string) => {
  const found = proposalContext(state, id);
  assert.ok(found);
  return found;
};
const row = (state: GameState, id: string) => negotiationFor(context(state, id));

function meeting(state: GameState, personId: string, id = `prueba/${personId}`): GameState {
  const event: ScheduledEvent = { id, date: state.currentDate, title: 'Reunión de prueba', kind: 'reunion', status: 'active', pauseOnReach: true,
    meeting: { personId, slot: 'manana', visibility: 'publica' } };
  return { ...state, agenda: [...state.agenda, event], minutesOfDay: MEETING_SLOTS.manana.minute };
}

function appointment(state: GameState, postId: string, personId = DOCTOR) {
  const item = appointmentElement(context(state, personId), postId);
  return editProposal(state, personId, { offered: [item], requested: [] });
}

function budgetOffer(state: GameState, threshold: number, personId = INTERIOR) {
  const item = availableProposalElements(context(state, personId), 'offered').find(element =>
    element.kind === 'commitment' && element.topicId === 'cobertura' && element.threshold === threshold);
  assert.ok(item);
  return editProposal(state, personId, { offered: [item], requested: [] });
}

test('ordinary meetings share their clock, survive a save, and still block both clocks until they are ended', () => {
  const initial = start();
  const available = [0, 1, 2, 3].map(offset => requestAppointment(initial, DOCTOR, {
    date: addDays(initial.currentDate, offset), slot: 'tarde', visibility: 'discreta', target: { portfolioId: 'sanidad' },
  })).find(result => result.status === 'accepted');
  assert.ok(available?.event?.meeting);
  const elapsed = daysBetween(initial.currentDate, available.event.date) * MINUTES_PER_DAY + MEETING_SLOTS.tarde.minute - initial.minutesOfDay;
  const ready = advanceRealTimeMinutes(available.state, elapsed).nextState;
  assert.equal(nextAppointment(ready)?.id, available.event.id);
  const active = beginAppointment(ready, available.event.id);
  assert.equal(active.dueEventsToday.find(event => event.id === available.event!.id)?.status, 'active');
  assert.equal(row(active, DOCTOR).terms.offered[0].kind, 'appointment');
  const draft = appointment(active, 'ministro-sanidad');
  const reloaded = deserializeCampaign(serializeCampaign(draft));
  assert.deepEqual(row(reloaded, DOCTOR), row(draft, DOCTOR));
  for (const tick of [advanceRealTimeMinutes(reloaded, MINUTES_PER_DAY), advanceFastForwardTick(reloaded, addDays(reloaded.currentDate, 7), 'week')]) {
    assert.ok(tick.shouldPause);
    assert.equal(tick.nextState.currentDate, reloaded.currentDate);
    assert.equal(activeAppointment(tick.nextState, DOCTOR)?.id, available.event.id);
    assert.deepEqual(row(tick.nextState, DOCTOR), row(draft, DOCTOR));
  }
  const closed = finishAppointment(reloaded, available.event.id);
  assert.equal(proposalContext(closed, DOCTOR), undefined);
  assert.equal(closed.civic.interlocution?.negotiations?.[0].closedOn, closed.currentDate);
  assert.equal(answerProposal(closed, DOCTOR, 'send'), closed);
  assert.equal(advanceFastForwardTick(closed, addDays(closed.currentDate, 1), 'week').nextState.currentDate, addDays(closed.currentDate, 1));
});

test('offers and requests are unilateral, refer to real stages, and respect capacity, scope and empty terms', () => {
  const base = meeting(start(), DOCTOR);
  const ctx = context(base, DOCTOR);
  const offered = appointmentElement(ctx, 'ministro-sanidad');
  const invented = appointmentElement(ctx, 'ministro-inexistente');
  assert.equal(answerProposal(base, DOCTOR, 'send'), base);
  assert.equal(editProposal(base, DOCTOR, { offered: [invented], requested: [] }), base);
  assert.equal(editProposal(base, DOCTOR, { offered: [], requested: [offered] }), base);
  assert.equal(editProposal(base, DOCTOR, { offered: [offered, offered], requested: [] }), base);
  assert.equal(editProposal(base, DOCTOR, { offered: [{ kind: 'ideology' }, { kind: 'ideology' }], requested: [] }), base);
  const draft = changeProposalElement(base, DOCTOR, 'offered', offered);
  assert.equal(proposalActionUnavailable(context(draft, DOCTOR), row(draft, DOCTOR), 'send'), undefined);
  assert.equal(editProposal(draft, DOCTOR, EMPTY_TERMS).civic.interlocution?.negotiations?.[0].terms.offered.length, 0);
  const altered = changeProposalElement(base, DOCTOR, 'offered', invented);
  assert.equal(altered, base);
  const opposition = { ...draft, politics: { ...draft.politics, playerRole: 'oposicion' as const } };
  assert.equal(answerProposal(opposition, DOCTOR, 'send', offered.incumbentId!), opposition);
  const withoutMeeting = { ...draft, agenda: [] };
  assert.equal(answerProposal(withoutMeeting, DOCTOR, 'send', offered.incumbentId!), withoutMeeting);
  const ended = endCampaign(draft, 'agotamiento-fisico', draft.constitution.playerPersonId);
  assert.equal(answerProposal(ended, DOCTOR, 'send', offered.incumbentId!), ended);

  const funding = budgetOffer(meeting(start(), INTERIOR), 30);
  const constrained: GameState = { ...funding, constitution: { ...funding.constitution,
    provisions: { ...funding.constitution.provisions, 'poderes-estado': 'direccion' } } };
  assert.match(proposalActionUnavailable(context(constrained, INTERIOR), row(constrained, INTERIOR), 'send')!, /competencias/);
  assert.equal(answerProposal(constrained, INTERIOR, 'send'), constrained);

  const filed = proposeBill(start(), 'iva', 18);
  const representative = filed.civic.contacts.find(person => person.postId === 'parlamentario-psoe')!;
  const withBill = meeting(filed, representative.id);
  const parliament = context(withBill, representative.id);
  const request = parliamentElement(parliament, parliament.matters[0], 'support');
  const submitted = editProposal(withBill, representative.id, { offered: [], requested: [request] });
  assert.notEqual(submitted, withBill);
  const invalid = { ...submitted, civic: { ...submitted.civic, bills: [] } };
  assert.equal(answerProposal(invalid, representative.id, 'send'), invalid);
  const amended = { ...submitted, civic: { ...submitted.civic, bills: submitted.civic.bills.map(bill => ({ ...bill, value: 22 })) } };
  assert.equal(answerProposal(amended, representative.id, 'send'), amended);
  const overreach = { ...withBill, civic: { ...withBill.civic, contacts: withBill.civic.contacts.map(person => person.id === representative.id
    ? { ...person, postId: null, kind: 'reserva' as const } : person) } };
  assert.equal(editProposal(overreach, representative.id, { offered: [], requested: [request] }), overreach);
  const negotiation = answerProposal(submitted, representative.id, 'send');
  assert.equal(row(negotiation, representative.id).response?.status, 'contraoferta');
  assert.equal(negotiation.civic.bills[0].value, 18);
  assert.equal(negotiation.civic.bills[0].pledges.length, 0);
  const resolved = answerProposal(negotiation, representative.id, 'accept');
  assert.equal(row(resolved, representative.id).response?.status, 'aceptada');
  assert.ok(resolved.civic.bills[0].pledges.includes(representative.id));
  assert.equal(resolved.civic.bills[0].value, 19);
  assert.equal(resolved.civic.history.length, 0);
});

test('one response is drawn for unchanged terms and ordinary dialogue preserves the record after loading', () => {
  const draft = budgetOffer(meeting(proposeBill(start(25), 'seguridad-ciudadana', 0), INTERIOR), 30);
  const sent = answerProposal(draft, INTERIOR, 'send');
  const saved = deserializeCampaign(serializeCampaign(sent));
  assert.deepEqual(row(sent, INTERIOR), row(saved, INTERIOR));
  assert.deepEqual(row(answerProposal(deserializeCampaign(serializeCampaign(draft)), INTERIOR, 'send'), INTERIOR), row(sent, INTERIOR));
  const current = context(saved, INTERIOR);
  const topic = topicsForContact(saved, current.person).find(topic => dialogueAvailable(saved, current.person, topic, 'explicar'))!;
  assert.ok(topic);
  const talked = speakAbout(saved, INTERIOR, topic.id, 'explicar');
  assert.notEqual(talked, saved);
  assert.deepEqual(row(talked, INTERIOR), row(sent, INTERIOR));

  const abandoned = leaveProposal(talked, INTERIOR);
  const restarted = newProposal(abandoned, INTERIOR);
  const repeated = budgetOffer(restarted, 30);
  assert.match(proposalActionUnavailable(context(repeated, INTERIOR), row(repeated, INTERIOR), 'send')!, /ya se han tratado/);
  assert.equal(answerProposal(repeated, INTERIOR, 'send'), repeated);
  assert.equal(row(repeated, INTERIOR).disposition, row(sent, INTERIOR).disposition);
  const closed = finishAppointment(repeated, row(repeated, INTERIOR).meetingId);
  const reopened = budgetOffer(meeting(closed, INTERIOR, 'cita-distinta'), 30);
  assert.equal(answerProposal(reopened, INTERIOR, 'send'), reopened);
  assert.equal(retainNegotiations({ ...closed, currentDate: '2027-03-01' }), undefined);
});

test('counteroffers change actual terms and an unmodified agreement waits for paid budget', () => {
  const draft = budgetOffer(meeting(start(25), INTERIOR), 30);
  const sent = answerProposal(draft, INTERIOR, 'send');
  const offer = row(sent, INTERIOR);
  assert.equal(offer.response?.status, 'contraoferta');
  assert.equal(offer.counter?.previous.offered[0].kind, 'commitment');
  assert.equal(offer.counter?.terms.offered[0].kind === 'commitment' && offer.counter.terms.offered[0].threshold, 40);
  assert.ok(hasExactCounter(offer));
  assert.equal(presidentialCommitments(sent).length, 0);

  const edited = budgetOffer(sent, 35);
  assert.equal(hasExactCounter(row(edited, INTERIOR)), false);
  assert.equal(answerProposal(edited, INTERIOR, 'accept'), edited);
  assert.equal(row(answerProposal(edited, INTERIOR, 'send'), INTERIOR).round, 2);

  const agreed = answerProposal(deserializeCampaign(serializeCampaign(sent)), INTERIOR, 'accept');
  const record = row(agreed, INTERIOR);
  const [commitment] = presidentialCommitments(agreed);
  assert.equal(record.agreements[0].id, commitment.proposalId);
  assert.equal(record.agreements[0].commitmentId, commitment.id);
  assert.equal(commitment.status, 'aceptado');
  assert.equal(commitment.condition.kind === 'allocation' && commitment.condition.threshold, 40);
  assert.equal(commitment.visibility, 'publica');
  assert.equal(answerProposal(agreed, INTERIOR, 'accept'), agreed);
  assert.deepEqual(commitmentDestination(agreed, commitment.condition), { kind: 'allocation', ministryId: 'interior', area: 'publica' });

  let state = setInteriorBudget(finishAppointment(agreed, record.meetingId), 'publica', 40);
  assert.equal(presidentialCommitments(settleCommitments(state))[0].status, 'aceptado');
  while (state.currentDate < '2027-02-01') {
    const tick = advanceFastForwardTick(state, '2027-02-01', 'week');
    assert.notEqual(tick.nextState.currentDate, state.currentDate);
    state = tick.nextState;
  }
  assert.equal(presidentialCommitments(state)[0].status, 'cumplido');
  assert.equal(presidentialCommitments(state)[0].resolvedOn, '2027-02-01');
  assert.equal(settleCommitments(state), state);
});

test('budget cards and public labels resolve the real line even when the subject has a thematic name', () => {
  const initial = start();
  const interior = initial.interior!;
  const state = meeting({ ...initial, interior: { ...interior, opening: {
    ...interior.opening, security: { ...interior.opening.security, trust: 58 },
  } } }, INTERIOR);
  const ctx = context(state, INTERIOR);
  const supervision = availableProposalElements(ctx, 'offered').find(item =>
    item.kind === 'commitment' && item.topicId === 'supervision' && item.threshold === 35)!;
  const card = proposalCard(ctx, supervision);
  assert.equal(card.title, 'Asuntos internos');
  assert.equal(card.ministryId, 'interior');
  assert.equal(card.detail, 'Supervisión de actuaciones policiales');
  assert.ok(card.condition?.kind === 'allocation' && card.condition.ministryId === 'interior');
  assert.equal(card.condition.area, 'asuntos-internos');
  assert.equal(commitmentActionLabel(state, ctx.topics.find(topic => topic.id === 'supervision')!), 'Interior · Presupuestos · Asuntos internos');
  const quote = quoteCommitmentBudget(state, card.condition)!;
  assert.deepEqual([quote.before.level, quote.after.level], [25, 35]);
  assert.equal(quote.annualChange, quoteInteriorBudget(state, 'asuntos-internos', 35)!.difference);
  const justiceLine = ctx.topics.find(topic => topic.demand?.kind === 'allocation' && topic.demand.ministryId === 'justicia' && topic.demand.area === 'religion')!.demand!;
  assert.ok(justiceLine.kind === 'allocation' && justiceLine.ministryId === 'justicia');
  assert.equal(commitmentAction(state, justiceLine).title, 'Asuntos religiosos');
  assert.equal(quoteCommitmentBudget(state, justiceLine)!.annualChange, quoteJusticeBudget(state, justiceLine.area, justiceLine.threshold)!.change);
  assert.deepEqual(commitmentDestination(state, justiceLine), { kind: 'allocation', ministryId: 'justicia', area: 'religion' });
  assert.equal(commitmentDestination({ ...state, justice: undefined }, justiceLine), undefined);
});

test('legislative terms keep the official law name and link to the exact active or resolved bill', () => {
  const state = meeting(proposeBill(start(), 'iva', 18), INTERIOR);
  const ctx = context(state, INTERIOR);
  const item = availableProposalElements(ctx, 'offered').find(item => item.kind === 'commitment' && item.threshold === undefined)!;
  const card = proposalCard(ctx, item);
  const condition = card.condition!;
  assert.equal(card.title, LAW_BY_ID.iva.title);
  assert.equal(card.ministryId, 'hacienda');
  assert.ok(condition.kind === 'bill');
  assert.deepEqual(commitmentDestination(state, condition), { ...condition, archived: false });
  assert.equal(commitmentDestination(state, { ...condition, billId: 'otro-expediente' }), undefined);
  const withdrawn = withdrawParliamentaryMatter(state, condition.billId);
  assert.deepEqual(commitmentDestination(withdrawn, condition), { ...condition, archived: true });
  for (const appointment of availableProposalElements(ctx, 'offered').filter(item => item.kind === 'appointment'))
    assert.equal(proposalCard(ctx, appointment).title, appointmentPostTitle(state, appointment.postId));
});

test('company directors can receive appointments and only a private company covers its own vacancy', () => {
  const base = start();
  for (const id of ['repsol', 'navantia']) {
    const company = base.enterprises!.companies[id];
    const director = companyDirector(base, company)!;
    const state = meeting(base, director.id);
    const ctx = context(state, director.id);
    const office = 'ministro-industria';
    const subject = { portfolioId: 'industria' };
    assert.ok(availableProposalElements(ctx, 'offered').some(item => item.kind === 'appointment' && item.postId === office));
    const refused = resolveMeetingProposal(state, director.id, 'nombrar', subject, false);
    assert.equal(companyDirector(refused, company)?.id, director.id);
    assert.equal(refused.civic.cabinet.industria, state.civic.cabinet.industria);
    const accepted = resolveMeetingProposal(state, director.id, 'nombrar', subject, true);
    const appointed = postHolder(accepted, office)!;
    assert.equal(appointed.id, director.id);
    assert.equal(appointed.competence, director.competence);
    assert.equal(appointed.previousPost?.postId, companyPost(id));
    assert.equal(accepted.personalFinances, state.personalFinances);
    assert.equal(accepted.judicialCases, state.judicialCases);
    assert.equal(companyDirector(accepted, company), undefined);
    assert.ok(!personalityCategories(appointed, personalityDirectoryContext(accepted)).includes('directores-generales'));
    assert.equal(!!appointmentPost(accepted, companyPost(id)), id === 'navantia');
    assert.equal(companyDirector(dismissContact(accepted, director.id), company), undefined);

    const atClose = { ...finishAppointment(accepted, ctx.meeting.id), currentDate: '2027-01-31', dayCount: 30, minutesOfDay: MINUTES_PER_DAY - 1 };
    const normal = advanceRealTimeMinutes(atClose, 1).nextState;
    const fast = advanceFastForwardTick(atClose, '2027-02-01', 'week').nextState;
    assert.equal(normal.currentDate, '2027-02-01');
    const successor = companyDirector(normal, company);
    assert.equal(companyDirector(fast, company)?.id, successor?.id);
    assert.equal(!!successor, id === 'repsol');
    assert.equal(normal.civic.contacts.filter(person => person.postId === companyPost(id)).length, successor ? 1 : 0);
    assert.equal(postHolder(normal, office)?.id, director.id);
  }
  const foreign = base.civic.contacts.find(person => person.foreignOffice)!;
  const visiting = meeting(base, foreign.id);
  assert.ok(!availableProposalElements(context(visiting, foreign.id), 'offered').some(item => item.kind === 'appointment'));
  assert.equal(resolveMeetingProposal(visiting, foreign.id, 'nombrar', { portfolioId: 'industria' }, true), visiting);
});

test('the doctor keeps an identity and medical skills when appointed, and the previous minister and medical post both persist', () => {
  const initial = meeting(start(), DOCTOR);
  const doctor = personalDoctor(initial)!;
  const initialBalance = initial.personalFinances;
  assert.ok((['escuchar', 'cafe', 'adular'] as const).every(action => meetingActionOffered(initial, doctor, action)));
  const draft = appointment(initial, 'ministro-sanidad');
  assert.equal(initial.civic.cabinet.sanidad, 'ministro-sanidad');
  assert.equal(answerProposal(draft, DOCTOR, 'send'), draft);
  const changedIncumbent = dismissContact(draft, 'ministro-sanidad');
  assert.equal(answerProposal(changedIncumbent, DOCTOR, 'send', 'ministro-sanidad'), changedIncumbent);
  const appointed = answerProposal(draft, DOCTOR, 'send', 'ministro-sanidad');
  const minister = postHolder(appointed, 'ministro-sanidad')!;
  assert.equal(row(appointed, DOCTOR).response?.status, 'aceptada');
  assert.equal(appointed.civic.cabinet.sanidad, doctor.id);
  assert.deepEqual([minister.id, minister.name, minister.age, minister.competence, minister.profession, minister.wellbeing],
    [doctor.id, doctor.name, doctor.age, doctor.competence, doctor.profession, doctor.wellbeing]);
  assert.equal(appointed.personalFinances, initialBalance);
  assert.ok(appointed.civic.contacts.some(person => person.id === 'ministro-sanidad' && !person.portfolioId));
  assert.notEqual(personalDoctor(appointed)?.id, doctor.id);
  assert.ok(personalDoctor(appointed));
  assert.equal(appointed.newsFeed.filter(item => item.headline.includes(`nombra a ${doctor.name}`)).length, 1);
});

test('a chief of staff counteroffer changes no post, while acceptance keeps both personalities and the official inbox', () => {
  const unfavorable = appointment(meeting(start(22), DOCTOR), CHIEF_OF_STAFF_POST);
  const declined = answerProposal(unfavorable, DOCTOR, 'send', CHIEF_OF_STAFF_POST);
  assert.equal(row(declined, DOCTOR).response?.status, 'contraoferta');
  assert.equal(postHolder(declined, CHIEF_OF_STAFF_POST)?.id, CHIEF_OF_STAFF_POST);
  assert.equal(personalDoctor(declined)?.id, DOCTOR);

  const favorable = appointment(meeting(start(), DOCTOR), CHIEF_OF_STAFF_POST);
  const accepted = answerProposal(favorable, DOCTOR, 'send', CHIEF_OF_STAFF_POST);
  assert.equal(postHolder(accepted, CHIEF_OF_STAFF_POST)?.id, DOCTOR);
  const prior = accepted.civic.contacts.find(person => person.id === CHIEF_OF_STAFF_POST)!;
  assert.notEqual(prior.postId, CHIEF_OF_STAFF_POST);
  assert.equal(prior.name, postHolder(favorable, CHIEF_OF_STAFF_POST)?.name);
  const message = (state: GameState) => advancePrivateMessages({ ...state, dayCount: 3 }).civic.messages.find(row => row.topic === 'gabinete');
  assert.equal(message(accepted)?.senderId, DOCTOR);
  assert.equal(message(dismissContact(favorable, CHIEF_OF_STAFF_POST))?.senderId, 'presidencia');
});

test('an incoming offer uses its original commitment id and remains attributable after acceptance', () => {
  const base = meeting(start(), INTERIOR);
  const ctx = context(base, INTERIOR);
  const topic = ctx.topics.find(row => row.id === 'cobertura')!;
  const original = createCommitment(base, ctx.person, topic, 'discreta', 'ofrecido');
  const withOffer = { ...base, civic: { ...base.civic, interlocution: { contacts: {}, commitments: [original] } } };
  const earlier = row(withOffer, INTERIOR);
  const input = storeNegotiation(withOffer, { ...earlier, round: 1, disposition: earlier.disposition - 10,
    response: { status: 'rechazada', reply: 'Ya hemos tratado un asunto anterior.' } });
  const opened = openCommitmentProposal(input, INTERIOR, original.id);
  assert.ok(hasExactCounter(row(opened, INTERIOR)));
  assert.ok(isOriginalIncomingOffer(row(opened, INTERIOR)));
  const accepted = answerProposal(opened, INTERIOR, 'accept');
  const agreed = presidentialCommitments(accepted);
  assert.equal(agreed.length, 1);
  assert.equal(agreed[0].id, original.id);
  assert.equal(agreed[0].visibility, original.visibility);
  assert.equal(agreed[0].status, 'aceptado');
  assert.equal(agreed[0].proposalId, row(accepted, INTERIOR).agreements[0].id);
  assert.equal(presidentialCommitments(leaveProposal(opened, INTERIOR, true))[0].status, 'rechazado');
});

test('a unilateral public support request publishes the ordinary declaration once', () => {
  const base = proposeBill(start(), 'iva', 18);
  const person = base.civic.contacts.find(contact => contact.postId === 'parlamentario-psoe')!;
  const state = meeting(base, person.id);
  const ctx = context(state, person.id);
  const support = availableProposalElements(ctx, 'requested').find(item => item.kind === 'public-support')!;
  const draft = editProposal(state, person.id, { offered: [], requested: [support] });
  const accepted = answerProposal(draft, person.id, 'send');
  const agreement = row(accepted, person.id).agreements[0];
  const newsId = 'interlocucion-' + agreement.id;
  assert.equal(agreement.responsible?.id, 'psoe');
  assert.equal(accepted.newsFeed.filter(article => article.id === newsId).length, 1);
  assert.equal(accepted.civic.recentRepercussions.filter(reaction => reaction.id === newsId).length, 1);
  assert.deepEqual(accepted.civic.bills[0].pledges, []);
  assert.equal(answerProposal(accepted, person.id, 'send'), accepted);
});

test('ideological reasons use the player party, a continuous distance and one argument per proposal', () => {
  const base = start();
  const a = base.politics.parties.find(party => party.id === 'psoe')!;
  const b = base.politics.parties.find(party => party.id === 'pp')!;
  const representative = base.civic.contacts.find(person => person.postId === 'parlamentario-pp')!.id;
  const prepared = meeting(base, representative);
  const position = (left: number, right: number) => ({ ...prepared, politics: { ...prepared.politics, rulingPartyId: b.id,
    parties: base.politics.parties.map(party => party.id === a.id ? { ...party, axis: left } : party.id === b.id ? { ...party, axis: right } : party) } });
  const near = ideologicalArgument(context(position(-40, -30), representative))!;
  const far = ideologicalArgument(context(position(-40, 65), representative))!;
  assert.equal(near.from, a.acronym);
  assert.equal(near.to, b.acronym);
  assert.ok(near.score > far.score);
  assert.equal(ideologicalArgument(context(position(0, -40), representative))!.score, ideologicalArgument(context(position(0, 40), representative))!.score);
  const argued = editProposal(prepared, representative, { offered: [{ kind: 'ideology' }], requested: [] });
  assert.match(proposalActionUnavailable(context(argued, representative), row(argued, representative), 'send')!, /una actuación/);
  assert.ok(proposalChoices(context(argued, representative), row(argued, representative), 'offered').every(choice => choice.kind !== 'ideology'));
});

test('older saves do not invent negotiations or promote prototype rows into agreements', () => {
  const base = start();
  const legacy = { ...base, civic: { ...base.civic, interlocution: { contacts: {}, commitments: [], proposals: [{ status: 'aceptada' }] } } };
  const migrated = migrateCivicState(legacy);
  assert.equal(migrated.interlocution?.negotiations, undefined);
  assert.equal(migrated.interlocution?.commitments.length, 0);
  assert.ok(migrated.interlocution && !('proposals' in migrated.interlocution));
});

test('the last available round cannot re-open, and sends neither acceptance nor a provisional appointment', () => {
  const draft = budgetOffer(meeting(start(25), INTERIOR), 30);
  const initial = row(draft, INTERIOR);
  const scarce = storeNegotiation(draft, { ...initial, disposition: 12, round: initial.roundLimit - 1 });
  const exhausted = answerProposal(scarce, INTERIOR, 'send');
  assert.equal(row(exhausted, INTERIOR).response?.status, 'agotada');
  assert.equal(row(exhausted, INTERIOR).disposition, 0);
  assert.equal(row(exhausted, INTERIOR).round, initial.roundLimit);
  assert.equal(newProposal(exhausted, INTERIOR), exhausted);
  assert.equal(presidentialCommitments(exhausted).length, 0);
});
