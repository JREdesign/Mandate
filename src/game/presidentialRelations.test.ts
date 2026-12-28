import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptCounterOffer, acceptMessageInvitation, appointmentAvailableOn, beginAppointment, finishAppointment, normalizeMeetingAgenda,
  firstMeetingSlot, nextAppointment, requestAppointment } from './appointments';
import { addDays, daysBetween } from './calendar';
import { commitmentActionLabel } from './commitmentActions';
import { canOfferCommitment, createCommitment, presidentialCommitments, settleCommitments, type Commitment } from './commitments';
import { acknowledgeCriticalNotice, pendingCriticalNotice } from './interruptions';
import { advanceInterlocution, dialogueLog, issueContactInitiative, ordinaryInitiativeUnavailable,
  speakAbout, topicsForContact } from './interlocution';
import { setInteriorBudget } from './interior/portfolio';
import { registerInteriorIncident } from './interior/emergency';
import { registerJudicialLead } from './justice/cases/model';
import { judicialRegion } from './justice/cases/origins';
import { castPlenaryVote, proposeBill } from './legislation';
import { holdMeeting } from './meetings';
import { meetingTurns } from './meetingSession';
import { groupExplanation, relationshipExplanation } from './opinions';
import { leaveOffice } from './personnel';
import { advancePrivateMessages } from './privateMessages';
import { answerProposal, openCommitmentExtension, openCommitmentProposal } from './proposals';
import { resolveRepercussions, scheduleRepercussion } from './repercussions';
import { partyRelationship, relationshipModifiers, relationshipOwner, setRelationshipModifier } from './relationships';
import { advanceEconomyAndConstruction } from './construction';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep } from './simulation';
import type { GameState, PoliticalContact, ScheduledEvent } from './types';
import { createInitialGameState } from './worldData';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';

const start = () => createInitialGameState('playing', 42);
const securityRep = (s: GameState) => s.civic.contacts.find(p => p.postId === 'social-fuerzas-seguridad')!;
const atDay = (s: GameState, days: number) => ({ ...s, currentDate: addDays(s.currentDate, days), dayCount: s.dayCount + days });
const withBook = (s: GameState, commitments: Commitment[]): GameState => ({ ...s, civic: { ...s.civic,
  interlocution: { commitments, contacts: s.civic.interlocution?.contacts ?? {} } } });
const acceptOffer = (s: GameState, person: PoliticalContact, offer: Commitment) =>
  answerProposal(openCommitmentProposal(withBook(s, [offer]), person.id, offer.id), person.id, 'accept');

function audience(state: GameState, person: PoliticalContact) {
  const event: ScheduledEvent = { id: 'audiencia-prueba', kind: 'reunion', title: 'Reunión', date: state.currentDate,
    status: 'active', pauseOnReach: true, meeting: { personId: person.id, owner: relationshipOwner(state.civic, person), slot: 'manana', visibility: 'discreta' } };
  return normalizeMeetingAgenda({ ...state, minutesOfDay: 540, agenda: [...state.agenda, event] });
}

test('organization and representative share one explanation that survives an ordinary succession', () => {
  const initial = start();
  const actor = securityRep(initial);
  const owner = relationshipOwner(initial.civic, actor);
  const ordinary = relationshipExplanation(initial, actor);
  assert.deepEqual(ordinary, groupExplanation(initial, actor.affiliationId));
  assert.deepEqual(relationshipExplanation(initial, { ...actor, trust: 0, modifiers: [{ id: 'private', label: 'Personal', value: -50 }] }), ordinary);
  const delegate = initial.civic.contacts.find(p => p.postId === 'parlamentario-psoe')!;
  assert.deepEqual(relationshipExplanation(initial, delegate), partyRelationship(initial, initial.politics.parties.find(p => p.id === 'psoe')!));

  let state = setRelationshipModifier(audience(initial, actor), owner, 'consulta-anterior', { id: 'consulta-anterior', value: 5, label: 'Consulta anterior' });
  const institutional = groupExplanation(state, actor.affiliationId);
  for (const action of ['cafe', 'adular', 'escuchar'] as const) state = holdMeeting(state, actor.id, action);
  const touched = relationshipModifiers(state, { kind: 'person', id: actor.id }).filter(row => row.id.startsWith('conversacion/'));
  assert.ok(touched.length);
  assert.equal(relationshipModifiers(state, owner).some(row => touched.some(item => item.id === row.id)), false);
  const transition = { ...state, civic: leaveOffice(state.civic, state.politics, actor.id) };
  const replacement = securityRep(transition);
  assert.notEqual(replacement.id, actor.id);
  assert.equal(replacement.modifiers.some(row => touched.some(item => item.id === row.id)), false);
  assert.deepEqual(relationshipExplanation(transition, replacement), institutional);
  assert.deepEqual(groupExplanation(transition, actor.affiliationId), institutional);
  assert.deepEqual(relationshipModifiers(transition, { kind: 'person', id: actor.id }), relationshipModifiers(state, { kind: 'person', id: actor.id }));
  assert.equal(state.leader.popularity, initial.leader.popularity);
});

test('ordinary availability is deterministic, follows the seat, and allows a booking beyond the waiting period', () => {
  const initial = start();
  for (const [actor, min, max] of [[securityRep(initial), 15, 20],
    [initial.civic.contacts.find(p => p.familyRole)!, 1, 3], [initial.civic.contacts.find(p => p.foreignOffice)!, 30, 40]] as const) {
    const active = audience(initial, actor);
    const finished = finishAppointment(active, 'audiencia-prueba');
    const availableOn = appointmentAvailableOn(finished, actor);
    const days = daysBetween(finished.currentDate, availableOn);
    assert.ok(days >= min && days <= max, `${actor.kind} ${days}`);
    assert.deepEqual(finishAppointment(active, 'audiencia-prueba').agenda, finished.agenda);
    assert.equal(appointmentAvailableOn(deserializeCampaign(serializeCampaign(finished)), actor), availableOn);

    const reassigned = actor.kind === 'social' ? { ...finished, civic: leaveOffice(finished.civic, finished.politics, actor.id) } : finished;
    const current = actor.kind === 'social' ? securityRep(reassigned) : actor;
    assert.equal(appointmentAvailableOn(reassigned, current), availableOn);
    const early = requestAppointment(reassigned, current.id, { date: addDays(availableOn, -1), slot: 'tarde', visibility: 'discreta' });
    assert.equal(early.state, reassigned);
    assert.match(early.reply, /hace poco|recientemente/);
    assert.equal(firstMeetingSlot(reassigned, reassigned.currentDate, undefined, current)?.date, availableOn);
    let booked: GameState | undefined;
    for (let offset = 0; offset < 7 && !booked; offset++) {
      const request = requestAppointment(reassigned, current.id, { date: addDays(availableOn, offset), slot: 'manana', visibility: 'discreta' });
      if (request.status === 'accepted') booked = request.state;
      else if (request.event) booked = acceptCounterOffer(request.state, request.event.id);
    }
    assert.ok(booked);
    const duplicate = requestAppointment(booked, current.id, { date: addDays(availableOn, 8), slot: 'tarde', visibility: 'discreta' });
    assert.match(duplicate.reply, /Ya tienes/);
    assert.equal(duplicate.state, booked);
  }
});

test('conversation has three outcomes and impressions fade while lasting trust remains', t => {
  const initial = proposeBill(start(), 'iva', 18);
  const actor = initial.civic.contacts.find(person => person.id === initial.civic.cabinet.hacienda)!;
  const owner = relationshipOwner(initial.civic, actor);
  const opening = audience(initial, actor);
  const tones = { favorable: 0, neutro: 0, desfavorable: 0 };
  let consolidated = false;
  let adverseWithBenefit = false;
  for (let seed = 1; seed <= 120; seed++) {
    let state: GameState = { ...opening, civic: { ...opening.civic, seed } };
    for (const action of ['cafe', 'escuchar', 'adular'] as const) {
      state = holdMeeting(state, actor.id, action);
      if (action === 'cafe') assert.equal(holdMeeting(state, actor.id, action), state);
    }
    const matter = topicsForContact(state, actor).find(row => row.billId)!;
    state = speakAbout(state, actor.id, matter.id, 'explicar');
    assert.equal(speakAbout(state, actor.id, matter.id, 'explicar'), state);
    const conversation = state.civic.contacts.find(row => row.id === actor.id)!.interactions;
    const coffee = conversation.find(row => row.action === 'cafe')!.socialChange!;
    tones[coffee > 0 ? 'favorable' : coffee < 0 ? 'desfavorable' : 'neutro']++;
    assert.ok(coffee >= -2 && coffee <= 3);
    const points = meetingTurns(state.agenda.find(event => event.id === 'audiencia-prueba')).map(turn => turn.socialChange ?? 0);
    const positive = points.filter(value => value > 0).reduce((sum, value) => sum + value, 0);
    assert.ok(positive <= 20.401);
    adverseWithBenefit ||= positive > 0 && points.some(value => value < 0);
    const explanation = (s: GameState) => relationshipExplanation(s, s.civic.contacts.find(person => person.id === owner.id)!)
      .modifiers;
    const immediate = explanation(state).filter(m => m.id.startsWith('conversacion/'));
    const half = explanation(atDay(state, 45));
    immediate.forEach(item => assert.ok(Math.abs((half.find(row => row.id === item.id)?.value ?? 0) - item.value / 2) <= .051));
    const late = explanation(atDay(state, 90));
    assert.equal(late.filter(row => row.id.startsWith('conversacion/')).length, 0);
    consolidated ||= late.some(row => row.id.startsWith('confianza-compartida/') && row.value > 0);
  }
  assert.ok(Object.values(tones).every(total => total > 0), JSON.stringify(tones));
  assert.ok(consolidated && adverseWithBenefit, `Resultados de café: ${JSON.stringify(tones)}`);
  t.diagnostic(`120 citas controladas. Café ${JSON.stringify(tones)}`);
});

test('an accepted bill commitment survives a mere filing and is completed by the recorded vote', () => {
  const opening = start();
  const ready: GameState = { ...opening, politics: { ...opening.politics, parties: opening.politics.parties.map(party => ({
    ...party, seats: party.id === opening.politics.rulingPartyId ? opening.politics.totalSeats : 0,
  })) } };
  const filed = proposeBill(ready, 'iva', 18);
  const bill = filed.civic.bills[0];
  const delegate = filed.civic.contacts.find(person => person.postId === 'parlamentario-psoe')!;
  const topic = topicsForContact(filed, delegate).find(row => row.billId === bill.id)!;
  const offer = createCommitment(filed, delegate, topic, 'publica', 'ofrecido');
  const accepted = acceptOffer(audience(filed, delegate), delegate, offer);
  assert.equal(presidentialCommitments(settleCommitments(accepted))[0].status, 'aceptado');
  assert.equal(presidentialCommitments(accepted)[0].importance, 'importante');
  assert.equal(accepted.newsFeed.filter(row => row.id === 'aceptacion-' + offer.id).length, 1);
  let state = finishAppointment(accepted, 'audiencia-prueba');
  for (let days = 0; state.currentDate < bill.voteDate && days < 14; days++) state = simulateSingleDayStep(state).nextState;
  assert.equal(state.civic.plenary.queue[0], bill.id);
  const voted = castPlenaryVote(state, bill.id);
  assert.equal(voted.civic.history[0].status, 'aprobada');
  assert.equal(presidentialCommitments(voted)[0].status, 'cumplido');
  assert.equal(relationshipModifiers(voted, { kind: 'party', id: 'psoe' }).find(row => row.id === 'acuerdo-' + offer.id)?.value, 12);
  assert.equal(voted.newsFeed.filter(row => row.id === 'acuerdo-publico-' + offer.id).length, 1);
  assert.equal(settleCommitments(voted), voted);
});

test('simultaneous deadlines group their private reminder and organization press responses use one modifier', () => {
  const initial = proposeBill(start(), 'iva', 18);
  const actor = securityRep(initial);
  const owner = relationshipOwner(initial.civic, actor);
  const delegate = initial.civic.contacts.find(person => person.postId === 'parlamentario-psoe')!;
  const budget = topicsForContact(initial, actor).find(row => row.id === 'cobertura')!;
  const bill = topicsForContact(initial, delegate).find(row => row.billId === initial.civic.bills[0].id)!;
  const reminders = [createCommitment(initial, actor, budget, 'discreta', 'aceptado'),
    createCommitment(initial, delegate, bill, 'discreta', 'aceptado')].map(row => ({ ...row, deadline: addDays(initial.currentDate, 7) }));
  const warned = settleCommitments(withBook(initial, reminders));
  const notices = warned.civic.messages.filter(row => row.topic === 'compromisos');
  assert.equal(notices.length, 1);
  assert.ok(reminders.every(row => notices[0].body.includes(commitmentActionLabel(initial, row.topic, row.condition))));
  assert.equal(settleCommitments(warned), warned);

  const response = scheduleRepercussion(warned, { id: 'respuesta-unica', title: 'Reacción presupuestaria', kind: 'presupuesto',
    organizationReactions: { id: 'respuesta-unica', days: 35, entries: [{ organizationId: owner.id, value: 3, reason: 'Ejecución' }] },
    relationships: [{ personId: actor.id, value: 2, days: 35 }] });
  const item = response.civic.pendingRepercussions[0];
  const applied = resolveRepercussions({ ...response, currentDate: item.date, minutesOfDay: item.minute }).state;
  assert.deepEqual(relationshipModifiers(applied, owner).filter(row => row.id.endsWith(item.id)).map(row => row.value), [3]);
  assert.equal(applied.civic.recentRepercussions.filter(row => row.id === item.id).length, 1);
});

test('funding commitments use the actual close, keep their counterpart through succession and resolve exactly once', () => {
  const base = start();
  const actor = securityRep(base);
  const owner = relationshipOwner(base.civic, actor);
  const topic = topicsForContact(base, actor).find(row => row.id === 'cobertura')!;
  assert.equal(topic.demand?.kind, 'allocation');
  if (topic.demand?.kind !== 'allocation') throw Error('Se esperaba una condición de asignación.');
  const meeting = audience(base, actor);
  for (const [level, importance, fulfilled, missed, duration] of [[5, 'menor', 6, -8, 180], [10, 'importante', 12, -15, 365],
    [15, 'estrategico', 20, -25, 730]] as const) {
    const offer = createCommitment(base, actor, { ...topic, demand: { ...topic.demand, baseline: 25, threshold: 25 + level } }, 'discreta', 'ofrecido');
    const accepted = acceptOffer(meeting, actor, offer);
    const agreement = presidentialCommitments(accepted)[0];
    assert.equal(agreement.importance, importance);
    assert.equal(relationshipModifiers(accepted, owner).find(row => row.id === 'aceptacion-' + offer.id)?.value,
      { menor: 2, importante: 6, estrategico: 11 }[importance]);
    assert.equal(canOfferCommitment(accepted, owner, offer.condition), false);
    const extension = openCommitmentExtension(accepted, actor.id, offer.id);
    const renewed = answerProposal(extension, actor.id, 'send');
    assert.equal(presidentialCommitments(renewed)[0].renegotiationAttempted, true);
    assert.equal(renewed.civic.organizations, accepted.civic.organizations);
    assert.equal(openCommitmentExtension(renewed, actor.id, offer.id), renewed);

    const funded = setInteriorBudget(accepted, 'publica', 25 + level);
    const paid = advanceEconomyAndConstruction({ ...funded, currentDate: '2027-02-01', dayCount: 31 });
    assert.equal(presidentialCommitments(settleCommitments(funded))[0].status, 'aceptado');
    const succession = { ...paid, civic: leaveOffice(paid.civic, paid.politics, actor.id) };
    const settled = settleCommitments(succession);
    assert.equal(relationshipOwner(settled.civic, securityRep(settled)).id, owner.id);
    assert.equal(presidentialCommitments(settled)[0].status, 'cumplido');
    const modifier = (state: GameState) => relationshipModifiers(state, owner).find(row => row.id === 'acuerdo-' + offer.id)!;
    assert.equal(modifier(settled).value, fulfilled);
    assert.equal(daysBetween(settled.currentDate, modifier(settled).expiresOn!), duration);
    assert.equal(relationshipModifiers(settled, owner).some(row => row.id === 'aceptacion-' + offer.id), false);
    assert.equal(settleCommitments(settled), settled);
    assert.equal(settled.leader.popularity, paid.leader.popularity);
    assert.equal(settled.newsFeed, paid.newsFeed);
    assert.equal(canOfferCommitment(settled, owner, offer.condition), false);

    const warning = settleCommitments(atDay(accepted, daysBetween(accepted.currentDate, agreement.deadline) - 7));
    assert.equal(warning.civic.messages.filter(row => row.topic === 'compromisos' && row.priority === 'importante').length, 1);
    assert.equal(settleCommitments(warning), warning);
    const unfulfilled = settleCommitments({ ...warning, currentDate: agreement.deadline });
    assert.equal(presidentialCommitments(unfulfilled)[0].status, 'incumplido');
    assert.equal(modifier(unfulfilled).value, missed);
    assert.equal(unfulfilled.civic.messages.filter(row => row.topic === 'compromisos').length, 2);
    assert.equal(unfulfilled.newsFeed, accepted.newsFeed);
    assert.equal(unfulfilled.leader.popularity, accepted.leader.popularity);
    const book = settleCommitments(atDay(unfulfilled, 721));
    assert.equal(presidentialCommitments(book).length, importance === 'estrategico' ? 1 : 0);
    assert.equal(presidentialCommitments(settleCommitments(atDay(unfulfilled, 730))).length, 0);
  }
});

test('ordinary initiatives obey date, subject and person limits while gabinete continues its work', () => {
  const opening = start();
  const initial = { ...opening, dayCount: 14, interior: { ...opening.interior!, opening: { ...opening.interior!.opening,
    security: { ...opening.interior!.opening.security, coverage: 30, trust: 32, emergency: 30 } } } };
  const first = securityRep(initial);
  const actorList = initial.civic.contacts.filter(person => person.id !== first.id && person.kind === 'social');
  const topic = topicsForContact(initial, first).find(row => row.id === 'cobertura')!;
  const second = actorList.find(person => !ordinaryInitiativeUnavailable(initial, person, topic))!;
  const other = topicsForContact(initial, first).find(row => row.id !== topic.id && !ordinaryInitiativeUnavailable(initial, first, row))!;
  assert.ok(topic && second && other);
  assert.equal(issueContactInitiative(initial, first, { ...topic, priority: 64.9 }, 'mensaje', true), initial);
  const sent = issueContactInitiative(initial, first, topic, 'mensaje', false);
  assert.equal(dialogueLog(sent, first.id).length, 1);
  const offCycle = atDay(initial, 1);
  assert.equal(advanceInterlocution(offCycle), offCycle);
  assert.ok(ordinaryInitiativeUnavailable(sent, second, other));
  assert.match(ordinaryInitiativeUnavailable(atDay(sent, 59), second, topic)!, /misma reivindicación/);
  assert.equal(ordinaryInitiativeUnavailable(atDay(sent, 60), second, topic), undefined);
  assert.match(ordinaryInitiativeUnavailable(atDay(sent, 89), first, other)!, /hace poco/);
  assert.equal(ordinaryInitiativeUnavailable(atDay(sent, 90), first, other), undefined);
  assert.match(ordinaryInitiativeUnavailable(atDay(sent, 179), first, topic)!, /misma reivindicación/);
  assert.equal(ordinaryInitiativeUnavailable(atDay(sent, 180), first, topic), undefined);
  assert.ok(advancePrivateMessages(sent).civic.messages.some(row => row.topic === 'gabinete'));
});

test('a genuine extraordinary meeting and two simultaneous critical notices use the saved agenda and both clocks', () => {
  const initial = start();
  const minister = initial.civic.contacts.find(row => row.id === initial.civic.cabinet.interior)!;
  const prior = finishAppointment(audience(initial, minister), 'audiencia-prueba');
  assert.ok(appointmentAvailableOn(prior, minister) > prior.currentDate);
  const regionId = 'ES-ANDALUCIA';
  const crisis = registerInteriorIncident(prior, regionId, 'temporal', .97);
  const invitation = crisis.civic.messages.find(row => row.invitation?.extraordinary)!;
  assert.equal(invitation.priority, 'importante');
  const booked = acceptMessageInvitation(crisis, invitation.id);
  const appointment = booked.agenda.find(row => row.meeting?.extraordinary)!;
  assert.equal(appointment.date, booked.currentDate);
  const player = booked.civic.contacts.find(person => person.id === booked.constitution.playerPersonId)!;
  const investigated = registerJudicialLead(booked, { id: 'simultaneo', personId: player.id, regionId: judicialRegion(booked, player)!,
    category: 'integridad-publica', occurred: false, trace: .2, severity: .4, source: 'denuncia', reason: 'Se admite una denuncia por comprobar.' });
  const restored = deserializeCampaign(serializeCampaign(investigated));
  const first = pendingCriticalNotice(restored)!;
  assert.equal(first.critical?.reference?.id, regionId);
  assert.equal(restored.dueEventsToday.filter(event => event.critical).length, 2);
  assert.equal(restored.newsFeed.filter(row => row.id === crisis.interior?.incident?.id).length, 1);
  assert.equal(restored.newsFeed.some(row => row.references?.some(ref => ref.id === 'caso-simultaneo')), false);
  const advance = (s: GameState) => advanceRealTimeMinutes(s, 1_500).nextState;
  assert.equal(advance(restored), restored);
  assert.equal(advanceFastForwardTick(restored, addDays(restored.currentDate, 5), 'week').nextState, restored);
  assert.equal(simulateSingleDayStep(restored).nextState, restored);
  const next = acknowledgeCriticalNotice(restored, first.id);
  const second = pendingCriticalNotice(next)!;
  assert.equal(second.judicialCaseId, 'caso-simultaneo');
  assert.equal(acknowledgeCriticalNotice(next, first.id), next);
  assert.equal(advance(next), next);
  const acknowledged = acknowledgeCriticalNotice(next, second.id);
  assert.equal(pendingCriticalNotice(acknowledged), undefined);
  const due = advance(acknowledged);
  assert.equal(nextAppointment(due)?.id, appointment.id);
  const active = beginAppointment(due, appointment.id);
  assert.equal(holdMeeting(active, minister.id, 'cafe'), active);
  assert.deepEqual(topicsForContact(active, minister).map(row => row.id), ['emergencias']);
  assert.equal(appointmentAvailableOn(finishAppointment(active, appointment.id), minister), appointmentAvailableOn(prior, minister));
});
