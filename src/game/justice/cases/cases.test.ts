import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../../utils/storage';
import { beginAppointment, canRequestAppointmentWith, requestAppointment } from '../../appointments';
import { addDays, addMonths } from '../../calendar';
import { capitalSentenceAllowed } from '../../constitution/individualJustice';
import { canExerciseExecutive } from '../../constitution/rules';
import { closeFinance } from '../../finance/model';
import { holdMeeting } from '../../meetings';
import { newsReferenceDestination } from '../../navigation';
import { expireTemporaryRecords } from '../../retention';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../../simulation';
import type { GameState } from '../../types';
import { createInitialGameState } from '../../worldData';
import { justiceCut } from '../model';
import { enactJudicialAction, judicialActionUnavailable } from './actions';
import { releaseJudicialCustody, startJudicialCustody } from './custody';
import { advanceJudicialCases, registerJudicialLead } from './model';
import { judicialDraw } from './origins';
import { reappointmentReaction } from './publicity';
import { acknowledgeJudicialNotice, currentCustody, custodyMovement, judicialNoticePending, knownAppointmentControversy,
  knownJudicialCase, writeJudicialCase } from './queries';
import type { JudicialCase, JudicialLead } from './types';

const regionId = 'ES-ANDALUCIA';
const start = (seed = 42) => createInitialGameState('playing', seed);
const day = (state: GameState) => advanceJudicialCases({ ...state, currentDate: addDays(state.currentDate, 1) });
const first = (state: GameState) => state.judicialCases![0];
const person = (state: GameState, id: string) => state.civic.contacts.find(item => item.id === id)!;
const dismiss = (state: GameState) => state.dueEventsToday.reduce((current, notice) => acknowledgeJudicialNotice(current, notice.id), state);
const law = (state: GameState, lawId: string, value: number): GameState => ({ ...state,
  civic: { ...state.civic, enacted: { ...state.civic.enacted, [lawId]: { lawId, value, amended: false } } },
});

function lead(state: GameState, overrides: Partial<JudicialLead> = {}) {
  return registerJudicialLead(state, { id: 'prueba', personId: 'social-trabajo', regionId,
    category: 'patrimonio', source: 'denuncia', occurred: true, reason: 'Una denuncia documenta una posible irregularidad.',
    trace: .97, severity: .74, ...overrides });
}

function walk(state: GameState, stop: (next: GameState) => boolean, max = 500) {
  for (let i = 0; i < max && !stop(state); i++) state = day(dismiss(state));
  assert.ok(stop(state), 'No se alcanzó la condición del ensayo');
  return state;
}

test('a lead starts one case, remains private without disclosure and traverses exactly three reproducible phases', () => {
  const state = lead(start(), { occurred: false });
  assert.equal(first(state).phase, 'instruccion');
  assert.equal(knownJudicialCase(state, 'caso-prueba'), undefined);
  assert.equal(newsReferenceDestination(state, { kind: 'judicial-case', id: 'caso-prueba' }), undefined);
  assert.equal(registerJudicialLead(state, first(state).lead), state);
  const investigation = walk(state, next => first(next).phase === 'investigacion');
  assert.ok(first(investigation).phaseSince > first(state).openedOn);
  assert.equal(first(investigation).verdict, undefined);
  const roundTrip = deserializeCampaign(serializeCampaign(investigation));
  const closed = walk(roundTrip, next => !!first(next).verdict);
  assert.equal(first(closed).phase, 'sentencia');
  assert.equal(first(closed).verdict?.kind, 'libertad');
  assert.equal(JSON.stringify(first(closed)), JSON.stringify(first(walk(investigation, next => !!first(next).verdict))));
  assert.equal(advanceJudicialCases(closed), closed);
  assert.equal(closed.civic.pendingRepercussions.filter(row => row.id.includes('caso-prueba')).length, 0);
});

test('effective Justice funding changes the pace, while low funding still permits a ruling', () => {
  const state = lead(start());
  const starved = { ...state, justice: { ...state.justice!, delivered: { tribunales: 0, fiscalia: 0 } } };
  const wealthy = { ...state, justice: { ...state.justice!, delivered: { tribunales: 1.4, fiscalia: 1.4 } } };
  const finish = (s: GameState) => walk(s, next => !!first(next).verdict).currentDate;
  assert.ok(finish(starved) > finish(wealthy));
});

test('a fine creates a pending personal obligation without posting public income or ending the campaign', () => {
  const state = start();
  const player = state.constitution.playerPersonId;
  const filed = lead(state, { personId: player, severity: .25 });
  assert.ok(judicialNoticePending(filed));
  assert.ok(knownJudicialCase(filed, 'caso-prueba'));
  const next = walk(filed, step => !!first(step).verdict);
  const verdict = first(next).verdict;
  assert.equal(verdict?.kind, 'multa');
  assert.ok(verdict?.kind === 'multa' && verdict.amountUSD > 0 && verdict.amountUSD === verdict.outstandingUSD);
  assert.deepEqual(state.finance, next.finance);
  assert.equal(next.campaignEnd, undefined);
  assert.ok(judicialNoticePending(next));
});

test('executive arrest requires authority, preserves the case, enters custody later and expires', () => {
  const initial = lead(start());
  const state = writeJudicialCase(initial, { ...first(initial), informedOn: initial.currentDate,
    phase: 'investigacion', phaseSince: initial.currentDate, accusationOn: initial.currentDate });
  assert.equal(enactJudicialAction(state, first(state).id, 'detener'), state);
  const empowered = law({ ...state, constitution: { ...state.constitution, provisions: { ...state.constitution.provisions,
    'garantias-judiciales': 'suspendidas', 'independencia-judicial': 'parcial' } } }, 'seguridad-ciudadana', 2);
  const ordered = enactJudicialAction(empowered, first(state).id, 'detener');
  assert.equal(first(ordered).detention?.authority, 'ejecutiva');
  assert.equal(currentCustody(first(ordered)), undefined);
  const captive = day(ordered);
  assert.equal(currentCustody(first(captive))?.kind, 'provisional');
  assert.equal(canRequestAppointmentWith(captive, person(captive, 'social-trabajo')), false);
  assert.equal(captive.campaignEnd, undefined);
  const released = walk(captive, next => !currentCustody(first(next)), 12);
  assert.equal(first(released).phase, 'investigacion');
  assert.equal(person(released, 'social-trabajo').custodyCaseId, undefined);
  assert.ok(first(released).detention?.endedOn);
  assert.equal(enactJudicialAction(released, first(state).id, 'detener'), released);
});

test('prison replaces an organizational spokesperson once and uses the ordinary agenda for discreet visits', () => {
  const initial = start();
  const prior = person(initial, 'social-trabajo');
  const convicted = walk(lead(initial), state => first(state).verdict?.kind === 'prision');
  const active = walk(convicted, state => currentCustody(first(state))?.kind === 'prision');
  const held = person(active, prior.id);
  assert.equal(held.postId, null);
  const holders = active.civic.contacts.filter(contact => contact.postId === prior.postId);
  assert.equal(holders.length, 1);
  assert.notEqual(holders[0].name, prior.name);
  assert.equal(holders[0].affiliationId, prior.affiliationId);
  assert.equal(active.civic.pendingRepercussions.filter(row => row.id.includes('caso-prueba')).length, 0);
  assert.ok(canRequestAppointmentWith(active, held));
  const requests = Array.from({ length: 14 }, (_, i) => requestAppointment(active, held.id, { date: addDays(active.currentDate, 1 + i), slot: 'manana', visibility: 'publica' }));
  const booking = requests.find(row => row.status === 'accepted')!;
  assert.ok(booking?.event?.meeting?.custodyCaseId);
  assert.equal(booking.event!.meeting!.visibility, 'discreta');
  const visiting = beginAppointment({ ...booking.state, currentDate: booking.event!.date, minutesOfDay: 700 }, booking.event!.id);
  assert.equal(holdMeeting(visiting, held.id, 'nombrar', { portfolioId: 'interior' }), visiting);
  assert.notEqual(holdMeeting(visiting, held.id, 'escuchar'), visiting);
  const released = releaseJudicialCustody(active, first(active));
  assert.ok(first(released).returnOutcome);
  assert.equal(person(released, held.id).custodyCaseId, undefined);
  assert.equal(released.civic.contacts.filter(contact => contact.postId === prior.postId).length, 1);
  assert.equal(releaseJudicialCustody(released, first(released)), released);
  const movement = custodyMovement(released.judicialCases!, initial.currentDate, addDays(released.currentDate, 1))[regionId];
  assert.equal(movement.entries, movement.exits);
  assert.equal(movement.present, 0);
});

test('only effective prison closes the campaign and normal and fast clocks observe the same judicial pause', () => {
  const state = start();
  const filed = lead(state, { personId: state.constitution.playerPersonId, severity: .78 });
  const ordinaryBlocked = advanceRealTimeMinutes(filed, 1440);
  const fastBlocked = advanceFastForwardTick(filed, addDays(filed.currentDate, 7), 'week');
  assert.ok(ordinaryBlocked.shouldPause && fastBlocked.shouldPause);
  assert.equal(fastBlocked.nextState, filed);
  const verdict = walk(filed, next => !!first(next).verdict);
  assert.equal(first(verdict).verdict?.kind, 'prision');
  assert.equal(verdict.campaignEnd, undefined);
  const before = { ...dismiss(verdict), currentDate: addDays(first(verdict).entryDue!, -1), minutesOfDay: 0 };
  const normal = advanceRealTimeMinutes(before, 1440);
  const fast = advanceFastForwardTick(before, addDays(before.currentDate, 7), 'week');
  assert.deepEqual(normal.nextState.campaignEnd, fast.nextState.campaignEnd);
  assert.equal(fast.nextState.campaignEnd?.cause, 'prision-judicial');
  assert.equal(canExerciseExecutive(fast.nextState), false);
  assert.equal(advanceRealTimeMinutes(fast.nextState, 1440).nextState, fast.nextState);
});

test('capital eligibility, waiting period, public petition, legal review and execution use one case', () => {
  const initial = start();
  assert.equal(capitalSentenceAllowed(initial, 'contra-personas', .999), false);
  const permitted = law(law(law({ ...initial, constitution: { ...initial.constitution, provisions: { ...initial.constitution.provisions,
    'pena-muerte': 'excepcional' } } }, 'pena-capital', 1), 'severidad-penal', 4), 'regimen-indultos', 0);
  assert.equal(capitalSentenceAllowed(permitted, 'delito-economico', 1), false);
  assert.ok(capitalSentenceAllowed(permitted, 'terrorismo', 1));
  const id = Array.from({ length: 90 }, (_, i) => 'capital-' + i).find(id => judicialDraw(permitted, `caso-${id}/capital`) < .27)!;
  const accused = lead(permitted, { id, personId: initial.constitution.playerPersonId, category: 'contra-personas', severity: .998 });
  const sentenced = walk(accused, next => !!first(next).verdict);
  assert.equal(first(sentenced).verdict?.kind, 'pena de muerte');
  assert.equal(sentenced.campaignEnd, undefined);
  const petition = walk(sentenced, next => !!first(next).petition);
  assert.ok(judicialNoticePending(petition));
  assert.equal(currentCustody(first(petition))?.kind, 'capital');
  assert.equal(petition.campaignEnd, undefined);
  const altered = { ...petition, constitution: { ...petition.constitution, provisions: { ...petition.constitution.provisions, 'pena-muerte': 'abolida' as const } } };
  const commuted = day(altered);
  assert.equal(first(commuted).clemency?.action, 'conmutar');
  assert.equal(first(commuted).executedOn, undefined);
  assert.equal(commuted.campaignEnd?.cause, 'prision-judicial');
  const ended = walk(petition, next => !!next.campaignEnd);
  assert.equal(ended.campaignEnd?.cause, 'ejecucion-judicial');
  assert.ok(person(ended, initial.constitution.playerPersonId).deceased);
  assert.equal(first(ended).executedOn, first(petition).executionDue);
});

test('a public conviction is contextual on reappointment and survives retention while a personal fine is pending', () => {
  const state = start();
  const accused = lead(state, { personId: state.civic.cabinet.interior, severity: .24, category: 'integridad-publica' });
  const next = walk(accused, step => !!first(step).verdict);
  const record: JudicialCase = { ...first(next), publicOn: next.currentDate };
  const known = writeJudicialCase(next, record);
  const lock = judicialActionUnavailable(known, record, 'indultar');
  assert.ok(lock);
  assert.ok(knownAppointmentControversy(known, record.lead.personId));
  assert.equal(knownAppointmentControversy(known, 'social-trabajo'), undefined);
  const appointment = reappointmentReaction(known, record, record.personName);
  assert.ok(appointment.newsFeed.some(event => event.headline.includes('regreso')));
  assert.equal(reappointmentReaction(appointment, record, record.personName).civic.pendingRepercussions.length, appointment.civic.pendingRepercussions.length);
  assert.ok(expireTemporaryRecords({ ...known, currentDate: addMonths(known.currentDate, 47) }).judicialCases?.some(row => row.id === record.id));
  const provisional = startJudicialCustody(lead(state), first(lead(state)), 'provisional', addDays(state.currentDate, 5));
  assert.equal(person(provisional, 'social-trabajo').postId, person(state, 'social-trabajo').postId);
});

test('ordinary justice withholds clemency authority and the broad regime can release a former minister without reinstatement', () => {
  const initial = start();
  const holder = initial.civic.cabinet.interior;
  const state = lead(initial, { personId: holder, category: 'integridad-publica' });
  const record: JudicialCase = { ...first(state), publicOn: state.currentDate, phase: 'sentencia',
    verdict: { kind: 'prision', date: state.currentDate, months: 32, eligibleForReview: true } };
  const held = startJudicialCustody(state, record, 'prision', addMonths(state.currentDate, 32));
  assert.equal(held.civic.cabinet.interior, '');
  assert.equal(held.civic.vacantPosts['ministro-interior']?.kind, 'ministro');
  assert.equal(enactJudicialAction(held, record.id, 'indultar'), held);
  const enabled = law(held, 'regimen-indultos', 2);
  const released = enactJudicialAction(enabled, record.id, 'indultar');
  assert.equal(first(released).verdict?.kind, 'prision');
  assert.equal(first(released).clemency?.action, 'indultar');
  assert.notEqual(first(released).returnOutcome, 'representacion');
  assert.equal(currentCustody(first(released)), undefined);
  assert.equal(released.civic.cabinet.interior, '');
  assert.equal(enactJudicialAction(released, record.id, 'indultar'), released);
});

test('named admissions fit within the monthly regional prison flow and require jurisdiction', () => {
  const initial = start();
  const uncontrolled = { ...initial, regionControllers: { [regionId]: '250' } };
  assert.equal(lead(uncontrolled), uncontrolled);
  const date = '2027-02-01';
  const baseline = closeFinance({ ...initial, currentDate: date });
  const filed = lead({ ...initial, currentDate: '2027-01-17' });
  const record: JudicialCase = { ...first(filed), publicOn: filed.currentDate, phase: 'sentencia',
    verdict: { kind: 'prision', date: filed.currentDate, months: 32, eligibleForReview: true } };
  const held = startJudicialCustody(filed, record, 'prision', addMonths(filed.currentDate, 32));
  const closed = closeFinance({ ...held, currentDate: date });
  const local = closed.justice!.regions[regionId];
  assert.equal(local.prisoners, initial.justice!.regions[regionId].prisoners + local.admissions - local.releases);
  assert.equal(local.admissions, baseline.justice!.regions[regionId].admissions);
  assert.equal(justiceCut(closed)!.prisoners, justiceCut(baseline)!.prisoners);
  assert.deepEqual(closed.finance, baseline.finance);
});
