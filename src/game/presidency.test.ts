import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptCounterOffer, acceptMessageInvitation, beginAppointment, cancelAppointment, finishAppointment, requestAppointment } from './appointments.ts';
import { organizationMemberships, partyMembership } from './affiliations.ts';
import { addDays, daysBetween } from './calendar.ts';
import { GROUP_BY_ID, LAW_BY_ID } from './civicData.ts';
import { countryLeaders, transferForeignOffice } from './foreignLeaders.ts';
import { ideologyMean } from './ideology.ts';
import { addNews, linkEntityText, nationalNews } from './news.ts';
import { newsReferenceDestination } from './navigation.ts';
import { holdMeeting, meetingActionOffered, meetingUnavailable } from './meetings.ts';
import { advanceCivicDay, monthlyPolicyBalance, proposeBill } from './legislation.ts';
import { getMinistryTitle } from './ministries.ts';
import { appointMinister, canDismiss, dismissContact } from './personnel.ts';
import { advancePolicyExecution, ministryManagement, queuePolicyExecution } from './policyExecution.ts';
import { evolvePollingOverDays } from './politics.ts';
import { advancePrivateMessages, readPrivateMessage } from './privateMessages.ts';
import { resolveRepercussions, scheduleRepercussion } from './repercussions.ts';
import { expireTemporaryRecords } from './retention.ts';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep } from './simulation.ts';
import type { GameState, MeetingSlot, NewsReference, ScheduledEvent, TimeAdvanceStep } from './types.ts';
import { createInitialGameState } from './worldData.ts';

const start = (seed = 42, scenario = 'multipolar-2026') => createInitialGameState(scenario, '724', 'playing', 'psoe', 'gobierno', seed);
const contact = (state: GameState, id: string) => state.civic.contacts.find(person => person.id === id)!;
const consult = (date: string, slot: MeetingSlot, visibility: 'discreta' | 'publica' = 'discreta') =>
  ({ date, slot, visibility });

function findBooking(state: GameState, id: string, slot: MeetingSlot = 'manana', visibility: 'discreta' | 'publica' = 'discreta', starting = state.currentDate) {
  for (let offset = 0; offset < 21; offset++) {
    const request = requestAppointment(state, id, consult(addDays(starting, offset), slot, visibility));
    if (request.status === 'accepted' && request.event) return { state: request.state, event: request.event };
  }
  throw new Error('No appointment accepted for ' + id);
}

function reachBooking(state: GameState, event: ScheduledEvent) {
  const minute = event.meeting?.slot === 'manana' ? 540 : 960;
  return advanceRealTimeMinutes(state, daysBetween(state.currentDate, event.date) * 1440 + minute - state.minutesOfDay).nextState;
}

test('a conversation opens only at its booked hour, with two distinct daily turns', () => {
  const person = 'social-trabajo';
  const initial = start();
  assert.equal(holdMeeting(initial, person, 'escuchar'), initial);
  const morning = findBooking(initial, person);
  assert.equal(morning.event.notes, undefined);
  const collision = requestAppointment(morning.state, 'familia-pareja', consult(morning.event.date, 'manana'));
  assert.equal(collision.status, 'declined');
  assert.equal(collision.state, morning.state);
  const afternoon = findBooking(morning.state, 'familia-pareja', 'tarde', 'discreta', morning.event.date);
  assert.equal(afternoon.event.date, morning.event.date);
  assert.equal(beginAppointment(afternoon.state, morning.event.id), afternoon.state);
  const reached = reachBooking(afternoon.state, morning.event);
  assert.equal(reached.minutesOfDay, 540);
  assert.equal(holdMeeting(reached, person, 'escuchar'), reached);
  const opened = beginAppointment(reached, morning.event.id);
  assert.equal(holdMeeting(opened, 'familia-pareja', 'familia'), opened);
  const conversation = holdMeeting(opened, person, 'escuchar');
  assert.equal(contact(conversation, person).interactions.at(-1)?.meetingId, morning.event.id);
  assert.equal(advanceRealTimeMinutes(conversation, 4000).nextState.minutesOfDay, 540);
  const completed = finishAppointment(conversation, morning.event.id);
  assert.equal(completed.agenda.find(event => event.id === morning.event.id)?.status, 'completed');
  const dueAfterLunch = advanceRealTimeMinutes(completed, 480);
  assert.ok(dueAfterLunch.shouldPause);
  assert.equal(dueAfterLunch.nextState.currentDate, morning.event.date);
  assert.equal(dueAfterLunch.nextState.minutesOfDay, 960);
});

test('availability can produce a counteroffer, a refusal, a reschedule and a cancellation', () => {
  const initial = start();
  const id = 'social-trabajo';
  const outcomes = Array.from({ length: 60 }, (_, day) => requestAppointment(initial, id, consult(addDays(initial.currentDate, day), 'manana')));
  const counter = outcomes.find(item => item.status === 'counter')!;
  assert.ok(counter.event);
  assert.ok(outcomes.some(item => item.status === 'declined' && item.state === initial));
  const agreed = acceptCounterOffer(counter.state, counter.event.id);
  assert.equal(agreed.agenda.find(event => event.id === counter.event!.id)?.status, 'pending');
  const nextDates = Array.from({ length: 12 }, (_, day) =>
    requestAppointment(agreed, id, consult(addDays(counter.event!.date, day + 1), 'tarde'), counter.event!.id));
  const moved = nextDates.find(item => item.status === 'accepted')!;
  assert.ok(moved.event);
  assert.equal(moved.state.agenda.find(event => event.id === counter.event!.id)?.status, 'cancelled');
  assert.equal(cancelAppointment(moved.state, moved.event.id).agenda.find(event => event.id === moved.event!.id)?.status, 'cancelled');
});

test('every rapid clock stops at 16:00 before later effects and resumes when the meeting closes', () => {
  for (const step of ['day', 'week', 'month'] satisfies TimeAdvanceStep[]) {
    const base = start();
    const booking = findBooking(base, 'social-trabajo', 'tarde');
    let state = { ...booking.state, civic: { ...booking.state.civic, pendingRepercussions: [
      { id: 'later', title: 'Reacción posterior', date: booking.event.date, minute: 1020 },
    ] } };
    const target = addDays(booking.event.date, step === 'day' ? 1 : step === 'week' ? 7 : 30);
    for (let tick = 0; tick < 40; tick++) {
      const progress = advanceFastForwardTick(state, target, step);
      state = progress.nextState;
      if (progress.shouldPause) break;
    }
    assert.equal(state.currentDate, booking.event.date);
    assert.equal(state.minutesOfDay, 960);
    assert.ok(state.civic.pendingRepercussions.some(item => item.id === 'later'));
    state = finishAppointment(beginAppointment(state, booking.event.id), booking.event.id);
    const resumed = advanceRealTimeMinutes(state, 60).nextState;
    assert.ok(resumed.civic.recentRepercussions.some(item => item.id === 'later'));
  }
});

test('public coverage is confirmed, discreet coverage can leak, and most discreet meetings stay private', () => {
  let discreetRumor = false;
  let undisclosed = false;
  let publicStory = false;
  for (let seed = 0; seed < 24 && (!discreetRumor || !undisclosed || !publicStory); seed++) {
    const initial = start(seed);
    const id = 'social-trabajo';
    const enhanced = { ...initial, civic: { ...initial.civic, contacts: initial.civic.contacts.map(person =>
      person.id === id ? { ...person, influence: 92, integrity: 32 } : person) } };
    for (const visibility of ['publica', 'discreta'] as const) {
      const booking = findBooking(enhanced, id, 'manana', visibility);
      const active = beginAppointment(reachBooking(booking.state, booking.event), booking.event.id);
      const ended = finishAppointment(holdMeeting(active, id, 'escuchar'), booking.event.id);
      const pending = ended.civic.pendingRepercussions.find(item => item.id === 'cobertura-' + booking.event.id);
      assert.deepEqual(ended.newsFeed, active.newsFeed);
      if (!pending) {
        assert.equal(visibility, 'discreta');
        undisclosed = true;
        continue;
      }
      const published = resolveRepercussions({ ...ended, currentDate: pending.date, minutesOfDay: pending.minute }).news[0];
      assert.ok(published.references?.some(reference => reference.kind === 'organization' && reference.id === 'trabajo'));
      assert.ok(published.references?.some(reference => reference.kind === 'person' && reference.id === id));
      assert.equal(published.certainty, visibility === 'discreta' ? 'rumor' : undefined);
      if (visibility === 'discreta') discreetRumor = true;
      else publicStory = true;
    }
  }
  assert.ok(discreetRumor && undisclosed && publicStory);
});

test('affiliation acceptance and refusal preserve independent memberships and enforce a cooldown', () => {
  let accepted: GameState | undefined;
  let rejected: GameState | undefined;
  const id = 'social-trabajo';
  for (let seed = 0; seed < 24 && (!accepted || !rejected); seed++) {
    const state = start(seed);
    const original = contact(state, id);
    const enrolled = { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(person => person.id === id
      ? { ...original, organizationIds: ['trabajo', 'transporte'], influence: 90 } : person) } };
    const booking = findBooking(enrolled, id);
    const active = beginAppointment(reachBooking(booking.state, booking.event), booking.event.id);
    const result = holdMeeting(active, id, 'afiliar');
    const person = contact(result, id);
    assert.deepEqual(organizationMemberships(person), ['trabajo', 'transporte']);
    assert.equal(person.id, original.id);
    assert.equal(person.trust, original.trust);
    assert.match(meetingUnavailable(result, person, 'afiliar') ?? '', /pertenece|invitación/);
    assert.equal(holdMeeting(result, id, 'afiliar'), result);
    if (person.interactions.at(-1)?.success) accepted = result;
    else rejected = result;
  }
  assert.ok(accepted && rejected);
  assert.equal(partyMembership(contact(accepted, id)), accepted.politics.playerPartyId);
  assert.equal(partyMembership(contact(rejected, id)), undefined);
  assert.ok(accepted.civic.pendingRepercussions.some(item => item.id.includes('afiliar')));
});

test('dismissal vacates the ministry, preserves enacted laws and restores an available former post', () => {
  let state = start();
  const id = 'asesor-medico';
  const original = contact(state, id);
  const promoted = appointMinister(state.civic, state.politics, id, 'sanidad', addDays(state.currentDate, 60));
  state = { ...state, civic: { ...promoted, enacted: { tax: { lawId: 'iva', amended: false, value: 22 } } } };
  const replacement = state.civic.contacts.find(person => person.postId === 'asesor-medico')!;
  assert.notEqual(replacement.id, id);
  state = dismissContact(state, replacement.id);
  assert.ok(state.civic.vacantPosts['asesor-medico']);
  const before = monthlyPolicyBalance(state.civic);
  state = dismissContact(state, id);
  assert.equal(state.civic.cabinet.sanidad, '');
  assert.equal(ministryManagement(state.civic, 'sanidad').effectiveness, 50);
  assert.equal(contact(state, id).postId, 'asesor-medico');
  assert.equal(contact(state, id).name, original.name);
  assert.ok(contact(state, id).dismissal?.reply);
  assert.equal(monthlyPolicyBalance(state.civic), before);
  for (let n = 0; n < 36; n++) state = simulateSingleDayStep(state).nextState;
  assert.equal(state.civic.cabinet.sanidad, '');
  assert.equal(contact(state, id).postId, 'asesor-medico');
  assert.equal(state.civic.enacted.tax.lawId, 'iva');
});

test('policy execution accrues at the management rate and replaces only the unimplemented remainder', () => {
  const startState = start();
  const law = { growth: 1, inflation: 0, stability: 0, technology: 0 };
  const impact = { gdpGrowth: law.growth, inflation: law.inflation, stability: law.stability, technology: law.technology };
  const id = startState.civic.cabinet.hacienda;
  const staffed = {
    ...startState, civic: { ...startState.civic, contacts: startState.civic.contacts.map(person => person.id === id
      ? { ...person, competence: 100, integrity: 100, charisma: 100 } : person) },
  };
  const vacant = dismissContact(staffed, id);
  const running = (state: GameState) => ({ ...state, civic: queuePolicyExecution(state.civic, 'fiscal', 'hacienda', impact) });
  let withMinister = running(staffed);
  let without = running(vacant);
  for (let n = 0; n < 14; n++) {
    withMinister = advancePolicyExecution(withMinister).state;
    without = advancePolicyExecution(without).state;
  }
  assert.ok(withMinister.nations['724'].gdpGrowth > without.nations['724'].gdpGrowth);
  assert.ok(Math.abs(without.civic.policyExecution.fiscal.progress - .25) < 1e-8);
  without = { ...without, civic: queuePolicyExecution(without.civic, 'fiscal', 'hacienda', { ...impact, gdpGrowth: -.4 }) };
  for (let n = 0; n < 56; n++) without = advancePolicyExecution(without).state;
  assert.ok(!without.civic.policyExecution.fiscal);
  assert.ok(Math.abs(without.nations['724'].gdpGrowth - (startState.nations['724'].gdpGrowth + .6)) < 1e-8);
});

test('ideology evolves gradually, admits signed pressures and influences electoral preferences', () => {
  const baseline = start();
  const evolve = (value: number, days: number) => {
    let state: GameState = { ...baseline, civic: { ...baseline.civic, ideologyModifiers: [{ id: 'educacion', label: 'Influencia educativa', value, axis: 'social' }] } };
    for (let i = 0; i < days; i++) state = advanceCivicDay({ ...state, currentDate: addDays(state.currentDate, 1), dayCount: state.dayCount + 1 }, []).state;
    return state;
  };
  const slight = evolve(65, 8);
  assert.ok(Math.abs(ideologyMean(slight.civic.ideology.social) - ideologyMean(baseline.civic.ideology.social)) < 1);
  const more = evolve(65, 180);
  const less = evolve(-65, 180);
  assert.ok(ideologyMean(more.civic.ideology.social) - ideologyMean(less.civic.ideology.social) > 5);
  assert.ok(more.civic.ideology.history.length >= 6);
  assert.ok(Math.abs(more.civic.ideology.social.reduce((sum, share) => sum + share, 0) - 100) < 1e-8);
  const polls = (state: GameState) => evolvePollingOverDays(baseline.politics, baseline.nations['724'], 30, state.currentDate, state.civic.ideology).parties;
  assert.notDeepEqual(polls(more), polls(less));
});

test('the chief of staff reports real concerns privately and accepts a social invitation into the same agenda', () => {
  const initial = start();
  const base = dismissContact(initial, initial.civic.cabinet.hacienda);
  const state = { ...base, dayCount: 6, currentDate: addDays(base.currentDate, 5), civic: { ...base.civic,
    attention: { ...base.civic.attention, vivienda: 100 },
    organizations: { ...base.civic.organizations, trabajo: { mobilization: 'huelga' as const } },
  } };
  const next = advancePrivateMessages(state);
  const chief = next.civic.messages.find(message => message.topic === 'gabinete')!;
  assert.ok(chief);
  assert.match(chief.body, /Vivienda/i);
  assert.match(chief.body, /vacante/i);
  assert.deepEqual(next.newsFeed, state.newsFeed);
  assert.equal(advancePrivateMessages(next), next);
  const invite = next.civic.messages.find(message => message.invitation)!;
  assert.ok(invite);
  const opened = readPrivateMessage(next, chief.id);
  assert.equal(opened.civic.messages.find(message => message.id === chief.id)?.read, true);
  const confirmed = acceptMessageInvitation(opened, invite.id);
  assert.ok(confirmed.agenda.some(event => event.meeting?.personId === invite.senderId));
  assert.equal(acceptMessageInvitation(confirmed, invite.id), confirmed);
});

test('foreign office snapshots follow scenario dates, support dual offices and keep one identity per leader', () => {
  const january = start();
  const july = start(42, 'energy-shock-2026');
  const names = (state: GameState, id: string) => countryLeaders(state.civic, id).map(item => item.person.name);
  assert.equal(Object.values(january.nations).filter(nation => names(january, nation.id).length).length, 200);
  assert.equal(Object.values(july.nations).filter(nation => names(july, nation.id).length).length, 200);
  assert.deepEqual(names(january, '250'), ['Emmanuel Macron', 'Sébastien Lecornu']);
  assert.deepEqual(names(july, '250'), ['Emmanuel Macron', 'Sébastien Lecornu']);
  assert.deepEqual(names(january, '862'), ['Nicolás Maduro']);
  assert.deepEqual(names(july, '862'), ['Delcy Rodríguez']);
  assert.deepEqual(names(july, '795'), ['Serdar Berdimuhamedow']);
  assert.deepEqual(names(july, '903'), ['Albulena Haxhiu', 'Albin Kurti']);
  assert.ok(names(january, '674').includes('Matteo Rossi'));
  const commonKing = countryLeaders(january.civic, '826').find(item => item.office.headOfState)!.person;
  assert.equal(countryLeaders(january.civic, '124').find(item => item.office.headOfState)!.person.id, commonKing.id);
  assert.equal(new Set(january.civic.contacts.map(person => person.id)).size, january.civic.contacts.length);
  const future = start(42, 'quantum-2030');
  assert.deepEqual(names(future, '250'), []);
  const [president, primeMinister] = countryLeaders(january.civic, '250').map(item => item.person);
  const succeeded = transferForeignOffice(january.civic, '250', 'headOfState', president.id, primeMinister.id, addDays(january.currentDate, 1));
  assert.equal(countryLeaders(succeeded, '250').length, 1);
  assert.equal(countryLeaders(succeeded, '250')[0].person.id, primeMinister.id);
  assert.ok(succeeded.contacts.some(person => person.id === president.id));
});

test('directorship restrictions apply inside an active meeting and to unilateral dismissals', () => {
  const base = proposeBill(start(), 'iva', 22);
  const person = countryLeaders(base.civic, '250')[0].person;
  const union = contact(base, 'social-trabajo');
  assert.equal(canDismiss(base, union), false);
  assert.equal(dismissContact(base, person.id), base);
  const booked = findBooking(base, person.id);
  const state = beginAppointment(reachBooking(booked.state, booked.event), booked.event.id);
  for (const action of ['afiliar', 'nombrar', 'pedir', 'negociar', 'sobornar'] as const) {
    assert.equal(meetingActionOffered(state, contact(state, person.id), action), false);
    assert.equal(holdMeeting(state, person.id, action, { portfolioId: 'hacienda' }), state);
  }
  assert.notEqual(holdMeeting(state, person.id, 'escuchar'), state);
});

test('inline names, acronyms and entities point to internal destinations and unexpected names stay plain', () => {
  const state = start();
  const person = contact(state, 'social-trabajo');
  const party = state.politics.parties.find(item => item.id === 'psoe')!;
  const refs: NewsReference[] = [
    { kind: 'person', id: person.id }, { kind: 'organization', id: 'trabajo' }, { kind: 'party', id: party.id },
    { kind: 'law', id: 'iva' }, { kind: 'nation', id: '724' }, { kind: 'ministry', id: 'hacienda' },
  ];
  const sentence = [person.name, GROUP_BY_ID.trabajo.name, party.acronym, LAW_BY_ID.iva.title,
    state.nations['724'].name, getMinistryTitle('hacienda'), 'Un nombre sin referencia'].join(' · ');
  const parts = linkEntityText(state, sentence, refs);
  assert.equal(parts.map(part => part.text).join(''), sentence);
  assert.deepEqual(parts.flatMap(part => part.reference ? [part.reference] : []), refs);
  assert.ok(refs.every(reference => newsReferenceDestination(state, reference)));
});

test('rolling retention prunes each expired item and keeps historical and pending references', () => {
  const initial = { ...start(), currentDate: '2026-04-29', dayCount: 119 };
  const retired = 'personalidad-direccion-cine';
  const makeStory = (id: string, date: string, historical = false) => nationalNews(
    { ...initial, currentDate: date }, { id, headline: id, summary: id, category: 'politica', historical });
  const state = addNews({
    ...initial,
    agenda: [{ id: 'done-old', kind: 'evento', status: 'completed', pauseOnReach: true, date: '2026-01-28', title: 'Evento antiguo' }],
    civic: { ...initial.civic,
      contacts: initial.civic.contacts.map(person => person.id === retired ? { ...person, retiredOn: '2026-01-10', postId: null } : person),
      messages: [
        { id: 'old', topic: 'old', title: 'Old', body: 'Old', senderId: retired, date: '2026-01-28' },
        { id: 'limit', topic: 'limit', title: 'Recent', body: 'Recent', senderId: retired, date: '2026-01-29' },
      ],
      ideologyModifiers: [{ id: 'expired', label: 'Expirado', value: 5, axis: 'social', expiresOn: initial.currentDate }],
    },
  }, [makeStory('dated', '2026-01-29'), makeStory('older', '2026-01-28'), makeStory('historic', '2026-01-01', true)]);
  const pending = scheduleRepercussion(state, { id: 'pending', kind: 'reunion', title: 'Pendiente', references: [{ kind: 'person', id: retired }] });
  const future = { ...pending, civic: { ...pending.civic, pendingRepercussions: pending.civic.pendingRepercussions.map(item => ({ ...item, date: '2026-05-04' })) } };
  const first = expireTemporaryRecords(future);
  assert.ok(first.newsFeed.some(item => item.id === 'dated'));
  assert.ok(!first.newsFeed.some(item => item.id === 'older'));
  assert.equal(first.agenda.length, 0);
  assert.equal(first.civic.ideologyModifiers.length, 0);
  assert.equal(first.civic.messages.length, 1);
  const next = advanceFastForwardTick(first, '2026-05-05', 'week').nextState;
  assert.ok(!next.newsFeed.some(item => item.id === 'dated'));
  assert.ok(next.newsFeed.some(item => item.id === 'historic'));
  assert.ok(next.civic.pendingRepercussions.some(item => item.id === 'pending'));
  assert.ok(contact(next, retired));
  const released = expireTemporaryRecords({ ...next, civic: { ...next.civic, pendingRepercussions: [] } });
  assert.ok(!contact(released, retired));
});
