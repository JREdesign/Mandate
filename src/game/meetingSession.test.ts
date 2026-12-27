import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';
import { acceptCounterOffer, acceptMessageInvitation, activeAppointment, appointmentAvailableOn, beginAppointment, cancelAppointment, finishAppointment,
  isMeetingSlotOpen, normalizeMeetingAgenda, requestAppointment } from './appointments';
import { addDays, daysBetween, MEETING_SLOTS } from './calendar';
import { createCommitment, presidentialCommitments, settleCommitments } from './commitments';
import { CONVERSATION_ACTIONS, conversationLines } from './conversationCatalog';
import { simulatedMinute } from './wellbeing/saturation';
import { acknowledgeCriticalNotice, queueCriticalNotice } from './interruptions';
import { topicsForContact } from './interlocution';
import { meetingActionCost, meetingUnavailable, holdMeeting } from './meetings';
import { MEETING_DURATIONS, meetingDuration, meetingTimeLeft, meetingTimeUsage, meetingTurns, recordMeetingTurn, type MeetingDuration } from './meetingSession';
import { setInteriorBudget } from './interior/portfolio';
import { answerProposal, editProposal, negotiationFor, openCommitmentProposal, PROPOSAL_COST, proposalContext } from './proposals';
import { availableProposalElements } from './proposals/catalog';
import { relationshipModifiers } from './relationships';
import { advanceFastForwardTick, advanceRealTimeMinutes } from './simulation';
import { personalRelationship } from './socialInteractions';
import type { GameState, MeetingAction, PoliticalContact, ScheduledEvent } from './types';
import { createInitialGameState } from './worldData';

const start = (seed = 42) => createInitialGameState('playing', seed);
const MINISTER = 'ministro-interior';
const OPPONENT = 'parlamentario-pp';
const ID = 'prueba-d217';
const save = (state: GameState) => deserializeCampaign(serializeCampaign(state));
const meeting = (state: GameState) => state.agenda.find(event => event.id === ID)!;
const contact = (state: GameState, id: string) => state.civic.contacts.find(person => person.id === id)!;
const relation = (state: GameState, id: string) => personalRelationship(state, contact(state, id)).value;

function open(state: GameState, personId: string, duration: MeetingDuration, minute = MEETING_SLOTS.tarde.minute, id = ID) {
  const event: ScheduledEvent = { id, date: state.currentDate, title: 'Reunión de prueba', kind: 'reunion', status: 'pending', pauseOnReach: true,
    meeting: { personId, slot: 'tarde', visibility: 'discreta', duration } };
  const ready = { ...state, minutesOfDay: minute, agenda: [...state.agenda, event] };
  const active = beginAppointment(ready, id);
  assert.notEqual(active, ready);
  return active;
}

function setContact(state: GameState, id: string, patch: Partial<PoliticalContact>) {
  return { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(person => person.id === id ? { ...person, ...patch } : person) } };
}

function coverageDraft(state: GameState) {
  const context = proposalContext(state, MINISTER)!;
  const item = availableProposalElements(context, 'offered').find(row => row.kind === 'commitment' && row.topicId === 'cobertura');
  assert.ok(item);
  return editProposal(state, MINISTER, { offered: [item], requested: [] });
}

test('30, 60 and 90 minutes share the meeting clock and the complete reservation is paid once, including after reload', () => {
  const base = start();
  for (const duration of MEETING_DURATIONS) {
    const active = open(base, MINISTER, duration);
    assert.deepEqual(meetingTimeUsage(meeting(active)), { duration, used: 0, remaining: duration, inherited: 0, turns: [] });
    const spoke = holdMeeting(active, MINISTER, 'respeto');
    const reloaded = save(spoke);
    assert.deepEqual(meetingTurns(meeting(reloaded)), meetingTurns(meeting(spoke)));
    assert.equal(meetingTimeLeft(meeting(reloaded)), duration - meetingActionCost('respeto'));
    for (const tick of [advanceRealTimeMinutes(reloaded, 240), advanceFastForwardTick(reloaded, addDays(base.currentDate, 7), 'week')]) {
      assert.equal(tick.nextState.minutesOfDay, active.minutesOfDay);
      assert.ok(tick.shouldPause);
    }
    const finished = finishAppointment(reloaded, ID);
    assert.equal(finishAppointment(finished, ID), finished);
    const closed = advanceRealTimeMinutes(save(finished), 0).nextState;
    assert.equal(closed.minutesOfDay, active.minutesOfDay + duration);
    assert.equal(closed.meetingTimeUntil, undefined);
    assert.equal(advanceRealTimeMinutes(save(closed), 0).nextState.minutesOfDay, closed.minutesOfDay);
    assert.equal(meeting(closed).status, 'completed');
    assert.equal(meeting(closed).meeting?.session?.farewell?.reply.length! > 0, true);
  }
});

test('a clock interruption survives a save and the rest of the reservation crosses the monthly close exactly once', () => {
  const base = { ...start(), currentDate: '2027-01-31', dayCount: 31 };
  const active = open(base, MINISTER, 60, 23 * 60 + 30);
  const finished = finishAppointment(active, ID);
  const interrupted = queueCriticalNotice(finished, { id: 'control-reloj', title: 'Aviso durante la reserva' });
  const paused = advanceRealTimeMinutes(save(interrupted), 0);
  assert.ok(paused.shouldPause);
  assert.equal(paused.nextState.minutesOfDay, 23 * 60 + 30);
  assert.equal(paused.nextState.meetingTimeUntil, simulatedMinute('2027-02-01', 30));
  const resumed = advanceRealTimeMinutes(acknowledgeCriticalNotice(paused.nextState, 'control-reloj'), 0);
  assert.equal(resumed.nextState.currentDate, '2027-02-01');
  assert.equal(resumed.nextState.minutesOfDay, 30);
  assert.equal(resumed.daysCrossed, 1);
  assert.equal(resumed.nextState.finance?.monthly.filter(row => row.date.startsWith('2027-01')).length, 1);
  assert.equal(advanceRealTimeMinutes(resumed.nextState, 0).daysCrossed, 0);
});

test('the calendar retains the unused reservation if another appointment is reached partway through it', () => {
  const base = start();
  const active = open(base, MINISTER, 60, 16 * 60 + 15);
  const event: ScheduledEvent = { id: 'solapamiento-heredado', date: active.currentDate, kind: 'reunion', title: 'Cita pendiente',
    status: 'pending', pauseOnReach: true, meeting: { personId: OPPONENT, slot: 'tarde', visibility: 'discreta', duration: 30 } };
  const closed = finishAppointment({ ...active, agenda: [...active.agenda, event] }, ID);
  const paused = advanceRealTimeMinutes(closed, 0);
  assert.equal(paused.nextState.minutesOfDay, active.minutesOfDay);
  assert.ok(paused.shouldPause);
  assert.equal(paused.nextState.meetingTimeUntil, closed.meetingTimeUntil);
  const next = beginAppointment(save(paused.nextState), event.id);
  const finished = advanceRealTimeMinutes(finishAppointment(next, event.id), 0).nextState;
  assert.equal(finished.minutesOfDay, active.minutesOfDay + 90);
});

test('booking keeps the chosen duration and actual alternatives agree between the message, agenda and reserve', t => {
  const base = start();
  const person = contact(base, MINISTER);
  const family = base.civic.contacts.find(row => row.familyRole)!;
  let shorter = 0;
  let longer = 0;
  let moved = 0;
  let declined = 0;
  const accepted = new Set<number>();
  for (const duration of MEETING_DURATIONS) {
    for (let day = 1; day < 28; day++) {
      const request = { date: addDays(base.currentDate, day), slot: 'tarde' as const, visibility: 'discreta' as const, duration };
      for (const actor of [person, family]) {
        const answer = requestAppointment(base, actor.id, request);
        const event = answer.event;
        if (!event) { declined++; continue; }
        const actual = meetingDuration(event.meeting);
        if (answer.status === 'accepted') {
          accepted.add(actual);
          assert.equal(actual, duration);
          if (!moved && duration === 90) {
            const replacement = requestAppointment(answer.state, actor.id, { ...request, duration: 30 }, event.id);
            if (replacement.status !== 'declined') {
              const confirmed = replacement.status === 'counter'
                ? acceptCounterOffer(replacement.state, replacement.event!.id) : replacement.state;
              assert.equal(confirmed.agenda.find(row => row.id === event.id)?.status, 'cancelled');
              assert.equal(confirmed.agenda.filter(row => row.meeting?.personId === actor.id && row.status === 'pending').length, 1);
              moved++;
            }
          }
          continue;
        }
        shorter += Number(actual < duration);
        longer += Number(actual > duration);
        const message = answer.state.civic.messages.find(row => row.invitation?.proposalId === event.id)!;
        assert.equal(message.invitation?.duration, actual);
        assert.equal(message.invitation?.date, event.date);
        assert.equal(requestAppointment(answer.state, actor.id, request).state, answer.state);
        assert.deepEqual(acceptCounterOffer(answer.state, event.id), acceptMessageInvitation(answer.state, message.id));
        const rejected = cancelAppointment(answer.state, event.id);
        assert.equal(acceptMessageInvitation(rejected, message.id), rejected);
      }
    }
  }
  assert.equal(accepted.size, 3);
  assert.ok(shorter && longer && moved && declined);
  t.diagnostic(`3 duraciones confirmadas, ${shorter} alternativas más cortas y ${longer} más largas en fechas controladas.`);
});

test('an adversary has more than 90 minutes of usable options and can spend the whole meeting on rapprochement alone', t => {
  const base = start();
  const opponent = { trust: 26, axis: 88, socialAxis: 60 };
  const opening = open(setContact(base, OPPONENT, opponent), OPPONENT, 90);
  const costOfChoices = CONVERSATION_ACTIONS.flatMap(action => action === 'explicar' || action === 'familia'
    || meetingUnavailable(opening, contact(opening, OPPONENT), action) ? [] : [meetingActionCost(action)])
    .reduce((sum, cost) => sum + cost, 0);
  assert.ok(costOfChoices > 90);
  const sequence: MeetingAction[] = ['puntos-comunes', 'trayectoria', 'limar-asperezas', 'adular', 'respeto', 'puntos-comunes', 'adular', 'limar-asperezas'];
  let improved = 0;
  let cordial = 0;
  let adverse = 0;
  let earnedLate = 0;
  for (let seed = 1; seed <= 100; seed++) {
    let state: GameState = { ...opening, civic: { ...opening.civic, seed } };
    const before = relation(state, OPPONENT);
    for (const action of sequence) state = holdMeeting(state, OPPONENT, action);
    const turns = meetingTurns(meeting(state));
    assert.equal(meetingTimeLeft(meeting(state)), 0);
    assert.equal(turns.length, sequence.length);
    assert.equal(new Set(turns.map(turn => turn.id)).size, sequence.length);
    assert.notEqual(turns[0].opening, turns[5].opening);
    assert.equal(holdMeeting(state, OPPONENT, 'respeto'), state);
    improved += Number(relation(state, OPPONENT) > before);
    cordial += Number(turns.some(turn => turn.tone === 'favorable') && relation(state, OPPONENT) - before >= 10);
    adverse += Number(turns.some(turn => turn.tone === 'desfavorable'));
    earnedLate += Number(turns.slice(4).some(turn => turn.tone === 'favorable'));
  }
  t.diagnostic(`100 semillas. Opciones por ${costOfChoices} min al inicio. Mejoraron ${improved} citas, ${cordial} en 10 puntos o más. ${earnedLate} tuvieron mejoras en la segunda mitad y ${adverse} algún revés.`);
  assert.ok(improved >= 65 && cordial > 0 && adverse > 0 && earnedLate >= 65);
});

test('free editing, a real offer and exact counterterms share the conversation budget', () => {
  const active = open(start(25), MINISTER, 60);
  const draft = coverageDraft(active);
  assert.equal(meetingTimeLeft(meeting(draft)), 60);
  assert.deepEqual(meetingTurns(meeting(draft)), []);
  const offered = answerProposal(draft, MINISTER, 'send');
  assert.equal(meetingTimeLeft(meeting(offered)), 60 - PROPOSAL_COST.send);
  assert.equal(meetingTurns(meeting(offered)).length, 1);
  const response = negotiationFor(proposalContext(offered, MINISTER)!);
  if (response.counter) {
    assert.equal(meetingTurns(meeting(offered))[0].decision, 'contraoferta');
    const accepted = answerProposal(save(offered), MINISTER, 'accept');
    assert.equal(meetingTimeLeft(meeting(accepted)), 60 - PROPOSAL_COST.send - PROPOSAL_COST.accept);
    assert.equal(meetingTurns(meeting(accepted)).at(-1)?.references?.[0].id, presidentialCommitments(accepted)[0].id);
    assert.equal(answerProposal(accepted, MINISTER, 'accept'), accepted);
  }
  let short = open(start(25), MINISTER, 30);
  for (const action of ['cafe', 'escuchar', 'respeto'] as const) short = holdMeeting(short, MINISTER, action);
  const later = coverageDraft(short);
  assert.notEqual(later, short);
  assert.equal(answerProposal(later, MINISTER, 'send'), later);
  assert.equal(meetingTimeLeft(meeting(later)), 6);
});

test('the time bar uses the chronological paid turns and leaves 10% free at 54 of 60 minutes', () => {
  let state = open(start(25), MINISTER, 60);
  for (const action of ['adular', 'cafe', 'escuchar', 'bienestar'] as const) state = holdMeeting(state, MINISTER, action);
  const viewed = recordMeetingTurn(state, ID, { action: 'explicacion', cost: 0, opening: '¿Puede aclararme el dato?',
    reply: 'Aquí está el informe.', tone: 'neutro', reception: 'La explicación queda recogida.' });
  const draft = coverageDraft(viewed);
  assert.deepEqual(meetingTimeUsage(meeting(draft)), meetingTimeUsage(meeting(state)));
  const sent = answerProposal(draft, MINISTER, 'send');
  const usage = meetingTimeUsage(meeting(save(sent)));
  assert.equal(usage.used, 54);
  assert.equal(usage.remaining, 6);
  assert.equal((usage.used / usage.duration) * 100, 90);
  assert.deepEqual(usage.turns.map(({ turn, minutes }) => [turn.action, minutes]), [
    ['adular', 9], ['cafe', 5], ['escuchar', 12], ['bienestar', 10], ['send', 18],
  ]);
  assert.equal(state.minutesOfDay, sent.minutesOfDay);
  assert.equal(advanceRealTimeMinutes(finishAppointment(sent, ID), 0).nextState.minutesOfDay, sent.minutesOfDay + 60);
});

test('coffee refers to the start only on the first turn and keeps the right register later', () => {
  const state = open(start(), MINISTER, 60);
  const actor = contact(state, MINISTER);
  const after = holdMeeting(state, MINISTER, 'respeto');
  for (const [relation, pronoun] of [[48, 'le'], [80, 'te']] as const) {
    const first = conversationLines(state, actor, 'cafe', 'empleo', 'prueba-cafe', 'desfavorable', relation, meeting(state));
    assert.equal(first.opening, `Antes de empezar, ¿${pronoun} apetece un café?`);
    for (const tone of ['favorable', 'neutro', 'desfavorable'] as const) {
      const later = conversationLines(after, actor, 'cafe', 'empleo', 'prueba-cafe', tone, relation, meeting(after));
      assert.equal(later.opening, `¿${pronoun === 'le' ? 'Le' : 'Te'} apetece un café mientras seguimos hablando?`);
      assert.doesNotMatch(later.reply, /empezar|comenzar/u);
      if (tone === 'desfavorable') assert.match(later.reply, /sigamos/u);
    }
  }
});

test('signed terms and trust depend on separate facts; payment adds trust once and can coexist with a difficult meeting', t => {
  let difficult: GameState | undefined;
  for (let seed = 1; seed < 80 && !difficult; seed++) {
    let state = open(start(seed), MINISTER, 90);
    const before = relation(state, MINISTER);
    state = holdMeeting(holdMeeting(state, MINISTER, 'adular'), MINISTER, 'adular');
    const offered = coverageDraft(state);
    const sent = answerProposal(offered, MINISTER, 'send');
    const row = negotiationFor(proposalContext(sent, MINISTER)!);
    state = row.counter ? answerProposal(sent, MINISTER, 'accept') : sent;
    if (presidentialCommitments(state).length && relation(state, MINISTER) < before) difficult = state;
  }
  assert.ok(difficult);
  const commitment = presidentialCommitments(difficult)[0];
  assert.equal(commitment.status, 'aceptado');
  assert.equal(meetingTurns(meeting(difficult)).at(-1)?.decision, 'acuerdo');
  assert.ok(meetingTurns(meeting(difficult)).some(turn => turn.tone === 'desfavorable'));
  const owner = { kind: 'person' as const, id: MINISTER };
  const durable = (state: GameState) => relationshipModifiers(state, owner).find(row => row.relationshipPlayerId && !row.expiresOn)?.value ?? 0;
  const [unfulfilled, ready] = [difficult, advanceRealTimeMinutes(finishAppointment(difficult, ID), 0).nextState];
  assert.equal(settleCommitments(ready), ready);
  assert.equal(commitment.condition.kind, 'allocation');
  const funded = setInteriorBudget(ready, 'publica', commitment.condition.threshold);
  assert.notEqual(funded, ready);
  let paid = funded;
  for (let day = 0; paid.currentDate < '2027-02-01' && day < 33; day++) paid = advanceFastForwardTick(paid, '2027-02-01', 'week').nextState;
  assert.equal(presidentialCommitments(paid)[0].status, 'cumplido');
  assert.ok(durable(paid) > durable(unfulfilled));
  assert.equal(settleCommitments(paid), paid);
  t.diagnostic(`El compromiso ${commitment.id} quedó cumplido en el cierre de enero.`);
});

test('an invitation costs time only when answered in a meeting and legacy active sessions keep the last known record', () => {
  const active = open(start(), MINISTER, 60);
  const topic = topicsForContact(active, contact(active, MINISTER)).find(row => row.demand)!;
  const offer = createCommitment(active, contact(active, MINISTER), topic, 'discreta', 'ofrecido')!;
  const state = { ...active, civic: { ...active.civic, interlocution: { contacts: {}, commitments: [offer] } } };
  const viewed = openCommitmentProposal(state, MINISTER, offer.id);
  assert.equal(meetingTimeLeft(meeting(viewed)), 60);
  const accepted = answerProposal(viewed, MINISTER, 'accept');
  assert.equal(meetingTimeLeft(meeting(accepted)), 60 - PROPOSAL_COST.accept);
  const older = { ...accepted, agenda: [{ ...meeting(accepted), meeting: { ...meeting(accepted).meeting!, session: undefined, duration: undefined } }] };
  const normalized = normalizeMeetingAgenda(older);
  assert.equal(meetingDuration(meeting(normalized).meeting), 60);
  assert.deepEqual(meetingTurns(meeting(normalized)), []);
  const inherited = meetingTimeUsage(meeting(normalized));
  assert.ok(inherited.inherited > 0);
  assert.equal(inherited.used, inherited.inherited);
  assert.equal(inherited.used + inherited.remaining, 60);
  assert.equal(presidentialCommitments(normalized)[0].id, offer.id);
  assert.equal(normalizeMeetingAgenda(normalized), normalized);
  const closed = finishAppointment(accepted, ID);
  assert.ok(daysBetween(closed.currentDate, appointmentAvailableOn(closed, contact(closed, MINISTER))) <= 3);
  assert.equal(activeAppointment(accepted, MINISTER)?.id, ID);
});

test('a personal activity occupies its whole range in the calendar, including the following day', () => {
  const state = start();
  const visit: ScheduledEvent = { id: 'actividad-reservada', title: 'Descanso en casa', kind: 'evento',
    date: addDays(state.currentDate, 1), status: 'pending', pauseOnReach: false,
    personalActivity: { kind: 'propiedad', propertyId: 'vivienda', personId: state.constitution.playerPersonId, slot: 'tarde', duration: 1440 } };
  const booked = { ...state, agenda: [...state.agenda, visit] };
  assert.equal(isMeetingSlotOpen(booked, addDays(visit.date, 1), 'manana', undefined, 30), false);
  assert.equal(isMeetingSlotOpen(booked, addDays(visit.date, 1), 'tarde', undefined, 90), true);
});

test('an ideological adversary can become a lasting friend through repeated contact, and a bad exchange still dents trust', t => {
  let state = setContact(start(), OPPONENT, { trust: 45, axis: 76, socialAxis: 60 });
  const before = relation(state, OPPONENT);
  for (let index = 0; index < 36; index++) {
    const date = appointmentAvailableOn(state, contact(state, OPPONENT));
    const id = `amistad/${index}`;
    state = open({ ...state, currentDate: date }, OPPONENT, 90, 960, id);
    for (const action of ['respeto', 'charla', 'puntos-comunes', 'trayectoria', 'escuchar', 'bienestar', 'puntos-comunes', 'respeto'] as const) {
      state = holdMeeting(state, OPPONENT, action);
    }
    state = advanceRealTimeMinutes(finishAppointment(state, id), 0).nextState;
    assert.ok(daysBetween(date, appointmentAvailableOn(state, contact(state, OPPONENT))) >= 15);
  }
  const later = { ...state, currentDate: addDays(state.currentDate, 95) };
  const opening = open(later, OPPONENT, 30);
  const rapport = relation(opening, OPPONENT);
  t.diagnostic(`La valoración personal pasó de ${before} a ${rapport} tras 36 citas espaciadas y 95 días sin nuevas intervenciones.`);
  assert.equal(meetingUnavailable(opening, contact(opening, OPPONENT), 'amistad'), undefined);
  assert.equal(contact(opening, OPPONENT).axis, 76);
  const adverse = Array.from({ length: 60 }, (_, seed) => ({ ...opening, civic: { ...opening.civic, seed } }))
    .map(candidate => holdMeeting(candidate, OPPONENT, 'adular')).find(candidate => relation(candidate, OPPONENT) < rapport);
  assert.ok(adverse);
});

test('missing a personal commitment reduces consolidated trust once', () => {
  const active = open(start(), MINISTER, 60);
  const actor = contact(active, MINISTER);
  const topic = topicsForContact(active, actor).find(row => row.demand)!;
  const offer = createCommitment(active, actor, topic, 'discreta', 'ofrecido')!;
  const offered = { ...active, civic: { ...active.civic, interlocution: { contacts: {}, commitments: [offer] } } };
  const accepted = answerProposal(openCommitmentProposal(offered, MINISTER, offer.id), MINISTER, 'accept');
  const late = { ...finishAppointment(accepted, ID), currentDate: addDays(offer.deadline, 1) };
  const missed = settleCommitments(late);
  assert.equal(presidentialCommitments(missed)[0].status, 'incumplido');
  const trust = contact(missed, MINISTER).modifiers.find(row => row.id.startsWith('confianza-compartida/'));
  assert.ok(trust && trust.value < 0);
  assert.equal(settleCommitments(missed), missed);
});
