import assert from 'node:assert/strict';
import test from 'node:test';
import { executiveOfficeId } from './constitution/rules.ts';
import { institutionalOfficeTitle } from './constitution/transitions.ts';
import { personalityCategories, personalityDirectoryContext } from './personalities.ts';
import { acceptCounterOffer, acceptMessageInvitation, beginAppointment, cancelAppointment, finishAppointment, requestAppointment } from './appointments.ts';
import { organizationMemberships, partyMembership } from './affiliations.ts';
import { addDays, daysBetween } from './calendar.ts';
import { playerCharacter } from './characters.ts';
import { GROUP_BY_ID, LAW_BY_ID } from './civicData.ts';
import { countryLeaders, foreignExecutive, transferForeignOffice, withForeignLeaders } from './foreignLeaders.ts';
import { ideologyMean } from './ideology.ts';
import { addNews, linkEntityText, nationalNews } from './news.ts';
import { newsReferenceDestination } from './navigation.ts';
import { holdMeeting, meetingActionOffered, meetingUnavailable } from './meetings.ts';
import { answerProposal, editProposal } from './proposals';
import { advanceCivicDay, proposeBill } from './legislation.ts';
import { getMinistryTitle } from './ministries.ts';
import { appointMinister, canDismiss, dismissContact } from './personnel.ts';
import { advancePolicyExecution, ministryManagement, queuePolicyExecution } from './policyExecution.ts';
import { evolvePollingOverDays } from './politics.ts';
import { advancePrivateMessages, deletePrivateMessage, inboxMessages, readPrivateMessage } from './privateMessages.ts';
import { resolveRepercussions, scheduleRepercussion } from './repercussions.ts';
import { expireTemporaryRecords } from './retention.ts';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep } from './simulation.ts';
import type { GameState, MeetingSlot, NewsReference, ScheduledEvent, TimeAdvanceStep } from './types.ts';
import { createInitialGameState } from './worldData.ts';

const start = (seed = 42) => createInitialGameState('playing', seed);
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

test('the player and executive share one identity that cannot be booked as an interlocutor', () => {
  const state = start();
  const personId = state.constitution.playerPersonId;
  assert.equal(executiveOfficeId(state), personId);
  assert.equal(playerCharacter(state), contact(state, personId));

  const request = consult(addDays(state.currentDate, 1), 'manana');
  const response = requestAppointment(state, personId, request);
  assert.equal(response.status, 'declined');
  assert.equal(response.event, undefined);
  assert.equal(response.state, state);

  const proposal: ScheduledEvent = { id: 'legacy-self', kind: 'reunion', title: 'Reunión', date: request.date, status: 'proposed',
    pauseOnReach: true, meeting: { personId, slot: request.slot, visibility: request.visibility } };
  const legacy: GameState = { ...state, agenda: [proposal], civic: { ...state.civic, messages: [
    { id: 'invite', title: 'Invitación', topic: 'legacy', body: 'Invitación', senderId: personId, date: state.currentDate, invitation: request },
  ] } };
  assert.equal(acceptCounterOffer(legacy, proposal.id), legacy);
  assert.equal(acceptMessageInvitation(legacy, 'invite'), legacy);
});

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
    const draft = editProposal(active, id, { offered: [{ kind: 'affiliation', partyId: active.politics.playerPartyId }], requested: [] });
    const result = answerProposal(draft, id, 'send');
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
  const before = state.finance!.current.cash;
  state = dismissContact(state, id);
  assert.equal(state.civic.cabinet.sanidad, '');
  assert.equal(ministryManagement(state.civic, 'sanidad').effectiveness, 50);
  assert.equal(contact(state, id).postId, 'asesor-medico');
  assert.equal(contact(state, id).name, original.name);
  assert.ok(contact(state, id).dismissal?.reply);
  assert.equal(state.finance!.current.cash, before);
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
  assert.ok(withMinister.territorialEconomy!.demandImpulse > without.territorialEconomy!.demandImpulse);
  assert.equal(withMinister.nations['724'].gdpGrowth, startState.nations['724'].gdpGrowth);
  assert.ok(Math.abs(without.civic.policyExecution.fiscal.progress - .25) < 1e-8);
  without = { ...without, civic: queuePolicyExecution(without.civic, 'fiscal', 'hacienda', { ...impact, gdpGrowth: -.4 }) };
  for (let n = 0; n < 56; n++) without = advancePolicyExecution(without).state;
  assert.ok(!without.civic.policyExecution.fiscal);
  assert.ok(Math.abs(without.territorialEconomy!.demandImpulse - .6) < 1e-8);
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
  const deletedReport = deletePrivateMessage(opened, chief.id);
  assert.deepEqual(inboxMessages(deletedReport), [invite]);
  assert.equal(advancePrivateMessages(deletedReport), deletedReport);
  const deletedInvitation = deletePrivateMessage(deletedReport, invite.id);
  assert.deepEqual(inboxMessages(deletedInvitation), []);
  assert.equal(acceptMessageInvitation(deletedInvitation, invite.id), deletedInvitation);
  const confirmed = acceptMessageInvitation(deletedReport, invite.id);
  assert.ok(confirmed.agenda.some(event => event.meeting?.personId === invite.senderId));
  assert.equal(acceptMessageInvitation(confirmed, invite.id), confirmed);
  assert.equal(deletePrivateMessage(confirmed, invite.id).agenda, confirmed.agenda);
});

test('foreign leaders keep their source date, support dual offices and retain one identity per leader', () => {
  const { civic, currentDate, nations } = start();
  const domestic = { ...civic, contacts: civic.contacts.filter(person => !person.foreignOffice) };
  const january = withForeignLeaders(domestic, '2026-01-01', nations);
  const names = (people: GameState['civic'], id: string) => countryLeaders(people, id).map(item => item.person.name);
  assert.equal(Object.values(nations).filter(nation => names(january, nation.id).length).length, 200);
  assert.equal(Object.values(nations).filter(nation => names(civic, nation.id).length).length, 200);
  assert.deepEqual(names(january, '250'), ['Emmanuel Macron', 'Sébastien Lecornu']);
  assert.deepEqual(names(civic, '250'), ['Emmanuel Macron', 'Sébastien Lecornu']);
  assert.deepEqual(names(january, '862'), ['Nicolás Maduro']);
  assert.deepEqual(names(civic, '862'), ['Delcy Rodríguez']);
  assert.deepEqual(names(civic, '795'), ['Serdar Berdimuhamedow']);
  assert.deepEqual(names(civic, '903'), ['Albulena Haxhiu', 'Albin Kurti']);
  assert.ok(names(january, '674').includes('Matteo Rossi'));
  const commonKing = countryLeaders(civic, '826').find(item => item.office.headOfState)!.person;
  assert.equal(countryLeaders(civic, '124').find(item => item.office.headOfState)!.person.id, commonKing.id);
  assert.equal(commonKing.foreignOffice?.asOf, '2026-07-01');
  assert.equal(new Set(civic.contacts.map(person => person.id)).size, civic.contacts.length);
  assert.equal(withForeignLeaders(domestic, '2030-01-01', nations), domestic);
  const [president, primeMinister] = countryLeaders(civic, '250').map(item => item.person);
  const succeeded = transferForeignOffice(civic, '250', 'headOfState', president.id, primeMinister.id, addDays(currentDate, 1));
  assert.equal(countryLeaders(succeeded, '250').length, 1);
  assert.equal(countryLeaders(succeeded, '250')[0].person.id, primeMinister.id);
  assert.ok(succeeded.contacts.some(person => person.id === president.id));
});

test('executive interlocutors follow the government or the explicit scenario office', () => {
  const state = start();
  const holder = (id: string) => foreignExecutive(state.civic, id);
  for (const [id, name] of [
    ['250', 'Emmanuel Macron'], ['826', 'Keir Starmer'], ['124', 'Mark Carney'], ['020', 'Xavier Espot'],
    ['674', 'Luca Beccari'], ['156', 'Xi Jinping'], ['620', 'Luís Montenegro'], ['438', 'Hereditary Prince Alois'],
    ['558', 'Daniel Ortega'], ['748', 'Mswati III'],
  ]) assert.equal(holder(id)?.person.name, name);
  assert.equal(holder('304'), undefined);
  const represented = Object.keys(state.nations).filter(id => id !== state.playerNationId && countryLeaders(state.civic, id).length);
  for (const id of represented) assert.ok(holder(id), id);

  const president = holder('250')!.person;
  const incoming = countryLeaders(state.civic, '250').find(({ person }) => person.id !== president.id)!.person;
  const vacated = { ...state.civic, contacts: state.civic.contacts.map(p => p.id === president.id ? { ...p, retiredOn: state.currentDate } : p) };
  assert.equal(foreignExecutive(vacated, '250'), undefined);
  const transferred = transferForeignOffice(state.civic, '250', 'headOfState', president.id, incoming.id, state.currentDate);
  assert.equal(foreignExecutive(transferred, '250')?.person.id, incoming.id);
  assert.equal(findBooking(state, holder('826')!.person.id).event.meeting?.personId, holder('826')!.person.id);
});

test('the Spanish Crown is consultable and the executive follows the Constitution', () => {
  const state = start();
  const king = contact(state, state.constitution.headOfState!.personId);
  const context = personalityDirectoryContext(state);
  assert.equal(king.name, 'Felipe VI');
  assert.equal(institutionalOfficeTitle(state, { ...king, gender: 'f' }), 'Rey');
  assert.ok(personalityCategories(king, context).includes('instituciones'));
  assert.ok(!personalityCategories(king, context).includes('jefes-estado'));
  assert.equal(executiveOfficeId(state), state.constitution.playerPersonId);
  assert.ok(meetingActionOffered(state, king, 'escuchar'));
  assert.equal(meetingActionOffered(state, king, 'negociar'), false);
  assert.equal(findBooking(state, king.id).event.meeting?.personId, king.id);
  const reformed: GameState = { ...state, constitution: { ...state.constitution,
    provisions: { ...state.constitution.provisions, 'poderes-estado': 'direccion' } } };
  assert.equal(executiveOfficeId(reformed), king.id);
  assert.ok(personalityCategories(king, personalityDirectoryContext(reformed)).includes('jefes-estado'));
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
  const base = start();
  const initial = { ...base, currentDate: addDays(base.currentDate, 118), dayCount: 119 };
  const atLimit = addDays(initial.currentDate, -90);
  const expired = addDays(atLimit, -1);
  const retired = 'personalidad-direccion-cine';
  const makeStory = (id: string, date: string, historical = false) => nationalNews(
    { ...initial, currentDate: date }, { id, headline: id, summary: id, category: 'politica', historical });
  const state = addNews({
    ...initial,
    agenda: [{ id: 'done-old', kind: 'evento', status: 'completed', pauseOnReach: true, date: expired, title: 'Evento antiguo' }],
    civic: { ...initial.civic,
      contacts: initial.civic.contacts.map(person => person.id === retired ? { ...person, retiredOn: addDays(base.currentDate, 9), postId: null } : person),
      messages: [
        { id: 'old', topic: 'old', title: 'Old', body: 'Old', senderId: retired, date: expired },
        { id: 'limit', topic: 'limit', title: 'Recent', body: 'Recent', senderId: retired, date: atLimit },
      ],
      ideologyModifiers: [{ id: 'expired', label: 'Expirado', value: 5, axis: 'social', expiresOn: initial.currentDate }],
    },
  }, [makeStory('dated', atLimit), makeStory('older', expired), makeStory('historic', base.currentDate, true)]);
  const pending = scheduleRepercussion(state, { id: 'pending', kind: 'reunion', title: 'Pendiente', references: [{ kind: 'person', id: retired }] });
  const future = { ...pending, civic: { ...pending.civic, pendingRepercussions: pending.civic.pendingRepercussions.map(item => ({ ...item, date: addDays(initial.currentDate, 5) })) } };
  const first = expireTemporaryRecords(future);
  assert.ok(first.newsFeed.some(item => item.id === 'dated'));
  assert.ok(!first.newsFeed.some(item => item.id === 'older'));
  assert.equal(first.agenda.length, 0);
  assert.equal(first.civic.ideologyModifiers.length, 0);
  assert.equal(first.civic.messages.length, 1);
  const next = advanceFastForwardTick(first, addDays(initial.currentDate, 6), 'week').nextState;
  assert.ok(!next.newsFeed.some(item => item.id === 'dated'));
  assert.ok(next.newsFeed.some(item => item.id === 'historic'));
  assert.ok(next.civic.pendingRepercussions.some(item => item.id === 'pending'));
  assert.ok(contact(next, retired));
  const released = expireTemporaryRecords({ ...next, civic: { ...next.civic, pendingRepercussions: [] } });
  assert.ok(!contact(released, retired));
});
