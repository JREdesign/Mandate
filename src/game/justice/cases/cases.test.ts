import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../../utils/storage';
import { beginAppointment, canRequestAppointmentWith, requestAppointment } from '../../appointments';
import { addDays, addMonths } from '../../calendar';
import { capitalSentenceAllowed } from '../../constitution/individualJustice';
import { canExerciseExecutive } from '../../constitution/rules';
import { closeFinance } from '../../finance/model';
import { proposeBill } from '../../legislation';
import { holdMeeting, meetingAssessment, meetingUnavailable, resolveMeetingProposal, type MeetingSubject } from '../../meetings';
import { newsReferenceDestination } from '../../navigation';
import { dismissContact } from '../../personnel';
import { randomDraw } from '../../random';
import { resolveRepercussions } from '../../repercussions';
import { expireTemporaryRecords } from '../../retention';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../../simulation';
import type { GameState, MeetingAction } from '../../types';
import { createInitialGameState } from '../../worldData';
import { justiceCut } from '../model';
import { enactJudicialAction, judicialActionUnavailable } from './actions';
import { releaseJudicialCustody, startJudicialCustody } from './custody';
import { archivedJudicialCase, knownAppointmentControversy } from './memory';
import { advanceJudicialCases, registerJudicialLead } from './model';
import { dossierJudicialLeads, judicialDraw, ordinaryJudicialLead } from './origins';
import { reappointmentReaction } from './publicity';
import { acknowledgeJudicialNotice, currentCustody, custodyMovement, judicialNoticePending,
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

function olderPlayerCase(state: GameState, overrides: Partial<JudicialLead>) {
  const opened = lead(state, { ...overrides, personId: state.constitution.playerPersonId, occurred: false });
  const row = first(opened);
  const legacy = { ...row, lead: { ...row.lead, occurred: true } };
  const loaded = deserializeCampaign(serializeCampaign(writeJudicialCase(opened, legacy)));
  assert.deepEqual(first(loaded), JSON.parse(JSON.stringify(legacy)));
  return loaded;
}

function audienceFor(state: GameState, target: string, action: MeetingAction, subject: MeetingSubject, success: boolean) {
  for (let offset = 1; offset <= 28; offset++) {
    const date = addDays(state.currentDate, offset);
    const booking = requestAppointment(state, target, { date, slot: 'manana', visibility: 'discreta',
      target: subject.portfolioId ? { portfolioId: subject.portfolioId } : undefined });
    if (booking.status !== 'accepted' || !booking.event) continue;
    const meeting = beginAppointment({ ...booking.state, currentDate: date, minutesOfDay: 700 }, booking.event.id);
    const contact = person(meeting, target);
    if (!meeting.agenda.some(event => event.id === booking.event!.id && event.status === 'active')
      || meetingUnavailable(meeting, contact, action, subject)) continue;
    const roll = randomDraw(meeting.civic.seed, `audiencia/${target}/${date}/${action}/${subject.billId ?? ''}`);
    if ((roll < meetingAssessment(meeting, contact, action, subject).value) === success) return meeting;
  }
  assert.fail('No se encontró una cita con el resultado esperado');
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

test('ordinary reviews and dossiers can suspect the player while autonomous personalities can commit crimes', () => {
  const initial = start();
  const player = initial.constitution.playerPersonId;
  const other = 'social-trabajo';
  const civic = { ...initial.civic, contacts: [person(initial, player), person(initial, other)] };
  const sponsor = initial.politics.parties.find(party => !initial.politics.coalitionPartyIds.includes(party.id) && party.seats > 0)!;
  const politics = { ...initial.politics, censure: { sponsorId: sponsor.id, date: initial.currentDate } };
  const ordinary: JudicialLead[] = [];
  const dossiers: JudicialLead[] = [];
  for (let month = 3; month < 300; month++) {
    const firstOfMonth = addMonths(initial.currentDate, month);
    const currentDate = addDays(firstOfMonth, 6 + randomDraw(civic.seed, `turno-judicial/${firstOfMonth.slice(0, 7)}`, 17));
    const dossier = { status: 'completo' as const, dueDate: currentDate, leverage: 56 };
    const snapshot = { ...initial, currentDate, dayCount: 100, politics, civic: { ...civic, dossiers: { [player]: dossier, [other]: dossier } } };
    const generated = ordinaryJudicialLead(snapshot);
    if (generated) ordinary.push(generated);
    dossiers.push(...dossierJudicialLeads(snapshot));
  }
  for (const list of [ordinary, dossiers]) {
    const playerLeads = list.filter(item => item.personId === player);
    assert.ok(playerLeads.length > 10);
    assert.ok(playerLeads.every(item => !item.occurred && !item.conduct));
    assert.ok(list.some(item => item.personId === other && item.occurred));
  }
  assert.ok(ordinary.some(item => item.personId === player && item.source === 'denuncia'));
  assert.ok(ordinary.some(item => item.personId === player && item.source === 'auditoria'));
  assert.equal(lead(initial, { personId: player }), initial);
});

test('an unfounded public accusation can affect opinion before exoneration without becoming real misconduct', () => {
  const state = start();
  const player = state.constitution.playerPersonId;
  const pressDay = addDays(state.currentDate, 5);
  const id = Array.from({ length: 60 }, (_, i) => `diligencias-${i}`)
    .find(id => judicialDraw(state, `caso-${id}/prensa/${pressDay}`) < .20)!;
  const filed = lead(state, { id, personId: player, occurred: false, trace: .65, severity: .82, category: 'integridad-publica' });
  assert.ok(judicialNoticePending(filed));
  assert.ok(!filed.civic.pendingRepercussions.length);
  const press = walk(filed, next => !!first(next).publicOn, 18);
  const reaction = press.civic.recentRepercussions.find(item => item.id === `noticia-caso-${id}-apertura`)!
  assert.ok(reaction.delta >= -5 && reaction.delta <= -3);
  const covered = resolveRepercussions(press).state;
  assert.equal(covered.newsFeed.find(item => item.id === reaction.newsId)?.popularityChange, reaction.delta);
  assert.equal(covered.leader.popularity, press.leader.popularity);
  assert.deepEqual(covered.civic.corruption, state.civic.corruption);
  const closed = walk(covered, next => !!first(next).verdict);
  assert.equal(first(closed).lead.occurred, false);
  assert.equal(first(closed).accusationOn, undefined);
  assert.equal(first(closed).detention, undefined);
  assert.deepEqual(first(closed).verdict, { kind: 'libertad', reason: 'exoneracion', date: closed.currentDate });
  const verdictNews = closed.newsFeed.find(item => item.id === `noticia-caso-${id}-sentencia`);
  assert.match(verdictNews!.headline, /absuelve/);
  const penalty = closed.civic.president.modifiers.find(item => item.id === reaction.id);
  assert.ok(penalty?.expiresOn && penalty.expiresOn <= closed.currentDate);
  assert.equal(closed.civic.recentRepercussions.some(item => item.id === verdictNews!.id), false);
  assert.equal(closed.campaignEnd, undefined);
  assert.equal(knownAppointmentControversy(closed, player), undefined);
  const archive = expireTemporaryRecords({ ...closed, currentDate: addMonths(closed.currentDate, 40) });
  assert.equal(archive.judicialCases?.length, 0);
  assert.equal(archivedJudicialCase(archive, first(closed).id)?.outcome, 'exoneracion');
});

test('a saved audience conduct remains investigable alongside an unfounded case without opening a duplicate', () => {
  const initial = start();
  const player = initial.constitution.playerPersonId;
  const interlocutor = 'parlamentario-pp';
  const suspicion = dismiss(lead(initial, { personId: player, occurred: false }));
  const proposed = proposeBill(suspicion, 'iva', 22);
  const subject = { billId: proposed.civic.bills[0].id };
  const withDossier = { ...proposed, civic: { ...proposed.civic, dossiers: { [interlocutor]: {
    status: 'completo' as const, dueDate: proposed.currentDate, leverage: 47,
  } } } };
  const active = audienceFor(withDossier, interlocutor, 'cafe', {}, true);
  const meeting = active.agenda.find(event => event.status === 'active')!;
  const fixture = { id: 'presiones-inventadas', personId: player, category: 'integridad-publica' as const,
    conduct: { kind: 'audiencia' as const, meetingId: meeting.id, contactId: interlocutor, date: active.currentDate,
      matterId: subject.billId, action: 'chantajear' as const } };
  assert.equal(lead(active, fixture), active, 'Tener una cita confirmada no acredita haber actuado');
  assert.equal(holdMeeting(active, interlocutor, 'chantajear', subject), active);
  const historical = { ...active, civic: { ...active.civic, contacts: active.civic.contacts.map(row => row.id !== interlocutor ? row : {
    ...row, interactions: [...row.interactions, { date: active.currentDate, action: 'chantajear' as const, success: false,
      reply: 'Haré públicas estas presiones.', meetingId: meeting.id, billId: subject.billId }],
  }) } };
  const next = lead(deserializeCampaign(serializeCampaign(historical)), { ...fixture, severity: .46, trace: .83 });
  const verified = next.judicialCases?.find(row => row.lead.occurred)!;
  assert.ok(verified);
  assert.equal(next.judicialCases?.length, 2);
  assert.deepEqual(verified.lead.conduct, fixture.conduct);
  assert.equal(next.judicialCases?.[0].lead.occurred, false);
  assert.ok(judicialNoticePending(next));
  const closed = walk(next, state => !!state.judicialCases?.find(row => row.id === verified.id)?.verdict);
  assert.equal(knownJudicialCase(closed, verified.id)?.verdict?.kind, 'multa');
  assert.equal(lead(closed, fixture), closed, 'El mismo acto conserva un único expediente aunque cambie la referencia de la denuncia');
  assert.equal(lead(closed, { ...fixture, conduct: { ...fixture.conduct, action: 'sobornar' } }), closed);
  assert.equal(lead(closed, { ...fixture, conduct: { ...fixture.conduct, matterId: 'otro-proyecto' } }), closed);
  assert.deepEqual(knownJudicialCase(deserializeCampaign(serializeCampaign(closed)), verified.id)?.lead.conduct, fixture.conduct);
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
  const filed = olderPlayerCase(state, { severity: .25 });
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
  const filed = olderPlayerCase(state, { severity: .78 });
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
  const accused = olderPlayerCase(permitted, { id, category: 'contra-personas', severity: .998 });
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
  const deceased = ended.civic.contacts.find(person => person.id === ended.constitution.playerPersonId);
  assert.equal(deceased?.deceased, true);
  assert.equal(deceased?.wellbeing?.health, 0);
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
  const candidate = person(known, record.lead.personId);
  const appointment = reappointmentReaction(known, candidate);
  assert.ok(appointment.newsFeed.some(event => event.headline.includes('regreso')));
  assert.equal(reappointmentReaction(appointment, candidate), appointment);
  assert.ok(expireTemporaryRecords({ ...known, currentDate: addMonths(known.currentDate, 47) }).judicialCases?.some(row => row.id === record.id));
  const provisional = startJudicialCustody(lead(state), first(lead(state)), 'provisional', addDays(state.currentDate, 5));
  assert.equal(person(provisional, 'social-trabajo').postId, person(state, 'social-trabajo').postId);
});

test('a lawful reappointment after 36 months uses the same public history and its weight keeps fading after archival', () => {
  const initial = start();
  const candidateId = initial.civic.cabinet.interior;
  const dismissed = dismissContact(initial, candidateId);
  assert.ok(person(dismissed, candidateId).formerMinister);
  const filed = lead(dismissed, { personId: candidateId, severity: .76 });
  const record: JudicialCase = { ...first(filed), phase: 'sentencia', publicOn: filed.currentDate,
    verdict: { kind: 'prision', date: filed.currentDate, months: 3, eligibleForReview: true } };
  const resolved = writeJudicialCase(filed, record);
  const initialWeight = knownAppointmentControversy(resolved, candidateId)!.weight;
  const asOf = (months: number) => ({ ...resolved, currentDate: addMonths(record.verdict!.date, months) });
  const archived = expireTemporaryRecords(asOf(48));
  assert.equal(knownJudicialCase(archived, record.id), undefined);
  const archive = archivedJudicialCase(archived, record.id)!;
  assert.deepEqual(archive, { id: record.id, personId: candidateId, category: record.lead.category, severity: record.lead.severity,
    outcome: 'prision', date: record.verdict!.date });
  const reference = { kind: 'judicial-case' as const, id: record.id };
  assert.deepEqual(newsReferenceDestination(archived, reference), { judicialCaseId: record.id });
  const restored = deserializeCampaign(serializeCampaign(archived));
  assert.deepEqual(restored.judicialMemory, archived.judicialMemory);
  assert.deepEqual(knownAppointmentControversy(restored, candidateId), knownAppointmentControversy(asOf(48), candidateId));
  const archivedWeight = knownAppointmentControversy(restored, candidateId)!.weight;
  const laterWeight = knownAppointmentControversy({ ...restored, currentDate: asOf(72).currentDate }, candidateId)!.weight;
  assert.ok(initialWeight > archivedWeight && archivedWeight > laterWeight && laterWeight > 0);
  const subject = { portfolioId: 'interior' };
  const meeting = audienceFor(restored, candidateId, 'nombrar', subject, true);
  const appointed = resolveMeetingProposal(meeting, candidateId, 'nombrar', subject, true);
  assert.equal(appointed.civic.cabinet.interior, candidateId);
  const controversy = appointed.civic.pendingRepercussions.find(item => item.id.includes('nuevo-cargo'))!;
  assert.ok(controversy.changes![0].satisfaction < 0);
  assert.ok(appointed.newsFeed.some(item => item.id === controversy.relatedNewsId && item.headline.includes('regreso')));
  assert.deepEqual(appointed.judicialMemory, restored.judicialMemory);
  const expired = expireTemporaryRecords({ ...restored, currentDate: asOf(96).currentDate });
  assert.equal(expired.judicialMemory, undefined);
  assert.equal(knownAppointmentControversy(expired, candidateId), undefined);
  assert.equal(newsReferenceDestination(expired, reference), undefined);
});

test('only public outcomes affect an appointment, with clemency, uncertainty, time and public context reducing the weight', () => {
  const state = lead(start(), { severity: .82 });
  const row = first(state);
  const { personId } = row.lead;
  const date = state.currentDate;
  const candidate = person(state, personId);
  const prison = { kind: 'prision' as const, date, months: 6, eligibleForReview: true };
  const secret = writeJudicialCase(state, { ...row, phase: 'sentencia', informedOn: date, verdict: prison });
  assert.equal(reappointmentReaction(secret, candidate), secret);
  const published = { ...first(secret), publicOn: date };
  const weight = (record: JudicialCase, context = state) => knownAppointmentControversy(writeJudicialCase(context, record), personId)?.weight ?? 0;
  const publicWeight = weight(published);
  assert.ok(publicWeight > 0);
  assert.equal(weight({ ...published, lead: { ...published.lead, occurred: false, trace: 0 }, evidence: 0 }), publicWeight);
  assert.ok(weight({ ...published, clemency: { date, action: 'indultar', authority: 'estado' } }) < publicWeight);
  const fine = weight({ ...published, verdict: { kind: 'multa', date, amountUSD: 10_000, outstandingUSD: 0 } });
  const inquiry = weight({ ...published, phase: 'investigacion', verdict: undefined });
  const dismiss = weight({ ...published, verdict: { kind: 'libertad', date, reason: 'insuficiencia' } });
  const cleared = writeJudicialCase(state, { ...published, verdict: { kind: 'libertad', date, reason: 'exoneracion' } });
  assert.ok(publicWeight > fine && fine > inquiry && inquiry > dismiss && dismiss > 0);
  assert.equal(reappointmentReaction(cleared, candidate), cleared);
  const lowerAttention = { ...state, civic: { ...state.civic, attention: { ...state.civic.attention, justicia: 0 } } };
  const restrictedPress = { ...state, constitution: { ...state.constitution, provisions: { ...state.constitution.provisions, prensa: 'restringida' as const } } };
  assert.ok(weight(published, lowerAttention) < publicWeight);
  assert.ok(weight(published, restrictedPress) < publicWeight);
});

test('retention keeps only public, relevant references and protects retired identities for as long as needed', () => {
  const state = lead(start(), { severity: .76 });
  const row = first(state);
  const { personId } = row.lead;
  const date = state.currentDate;
  const retired = { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(contact => contact.id === personId
    ? { ...contact, kind: 'personalidad' as const, postId: null, partyId: undefined, retiredOn: date } : contact) } };
  const verdict = { kind: 'prision' as const, date, months: 3, eligibleForReview: true };
  const closed = writeJudicialCase(retired, { ...row, publicOn: date, phase: 'sentencia', verdict });
  const secret = writeJudicialCase(closed, { ...row, id: 'caso-privado', informedOn: date, phase: 'sentencia', verdict });
  const incidental = writeJudicialCase(secret, { ...row, id: 'caso-menor', publicOn: date, phase: 'sentencia',
    lead: { ...row.lead, severity: .26 }, verdict: { kind: 'libertad', reason: 'exoneracion', date } });
  const archived = expireTemporaryRecords({ ...incidental, currentDate: addMonths(date, 40) });
  assert.equal(archived.judicialCases?.length, 0);
  assert.deepEqual(archived.judicialMemory?.map(record => record.id), [row.id]);
  assert.equal(person(archived, personId).retiredOn, date);
  assert.equal(archivedJudicialCase(archived, 'caso-privado'), undefined);
  assert.equal(newsReferenceDestination(archived, { kind: 'judicial-case', id: 'caso-privado' }), undefined);
  const elapsed = expireTemporaryRecords({ ...archived, currentDate: addMonths(date, 96) });
  assert.equal(elapsed.judicialMemory, undefined);
  assert.equal(person(elapsed, personId), undefined);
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
