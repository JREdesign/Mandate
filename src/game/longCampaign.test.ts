import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays, canCancelAgendaEvent } from './calendar.ts';
import { characterFactory, createCivicState } from './characters.ts';
import { SOCIAL_GROUPS } from './civicData.ts';
import { migrateCivicState } from './civicMigration.ts';
import { advanceConfidence, canCallSnapElection, changeGovernmentPact } from './governance.ts';
import { corruptionIndex, recordCorruption } from './integrity.ts';
import { acknowledgeCriticalNotice, pendingCriticalNotice } from './interruptions';
import { billOutlook, proposeBill } from './legislation.ts';
import { resolvedMeetingAction } from './meetingTestSupport.ts';
import { popularityExplanation, relationshipExplanation } from './opinions.ts';
import { leaveOffice } from './personnel.ts';
import { simulateSingleDayStep } from './simulation.ts';
import { createInitialGameState } from './worldData.ts';
import type { GameState } from './types.ts';

const start = (seed = 42) => createInitialGameState('playing', seed);

function progress(state: GameState) {
  for (let notice = pendingCriticalNotice(state); notice; notice = pendingCriticalNotice(state)) state = acknowledgeCriticalNotice(state, notice.id);
  const next = simulateSingleDayStep(state).nextState;
  assert.notEqual(next, state, `The campaign stopped on ${state.currentDate}`);
  return next;
}

function consistentOffices(s: GameState) {
  const people = s.civic.contacts;
  assert.equal(new Set(people.map(c => c.id)).size, people.length);
  const posts = people.map(c => c.postId).filter(Boolean);
  assert.equal(new Set(posts).size, posts.length);
  for (const g of SOCIAL_GROUPS) assert.ok(people.some(c => c.postId === 'social-' + g.id && c.affiliationId === g.id && c.kind === 'social'));
  for (const p of s.politics.parties) for (const post of ['parlamentario-', 'diputado-']) assert.ok(people.some(c => c.postId === post + p.id && c.kind === 'parlamentario'));
  for (const [portfolio, id] of Object.entries(s.civic.cabinet)) assert.ok(id
    ? people.some(c => c.id === id && c.portfolioId === portfolio && c.kind === 'ministro')
    : s.civic.vacantPosts[`ministro-${portfolio}`]?.kind === 'ministro');
  assert.equal(people.filter(c => c.kind === 'asesor').length + Object.values(s.civic.vacantPosts).filter(post => post.kind === 'asesor').length, 3);
}

test('campaign seeds vary the opening and subsequent news, and restoring a save preserves the sequence', () => {
  const openings = new Set(Array.from({ length: 10 }, (_, seed) => start(seed).newsFeed.map(e => e.headline).join('/')));
  assert.ok(openings.size >= 9);
  const advance = (s: GameState) => { for (let i = 0; i < 30; i++) s = simulateSingleDayStep(s).nextState; return s; };
  const saved = advance(start());
  assert.deepEqual(advance(saved).newsFeed, advance(JSON.parse(JSON.stringify(saved))).newsFeed);
  assert.notDeepEqual(advance(start(15)).newsFeed, saved.newsFeed);
});

test('a physician can become minister, leaves a distinct successor and raises perceived corruption', () => {
  const original = start();
  const doctor = original.civic.contacts.find(c => c.postId === 'asesor-medico')!;
  let s = original;
  for (let day = 0; day < 30 && s.civic.cabinet.sanidad !== doctor.id; day++) {
    s = resolvedMeetingAction({ ...s, currentDate: addDays(original.currentDate, day) }, doctor.id, 'nombrar', { portfolioId: 'sanidad' }, true);
  }
  assert.equal(s.civic.cabinet.sanidad, doctor.id);
  assert.equal(s.civic.contacts.find(c => c.id === doctor.id)?.name, doctor.name);
  const newDoctor = s.civic.contacts.find(c => c.postId === 'asesor-medico')!;
  assert.notEqual(newDoctor.id, doctor.id);
  assert.notEqual(newDoctor.name, doctor.name);
  assert.deepEqual(newDoctor.interactions, []);
  consistentOffices(s);
  assert.equal(corruptionIndex(s.civic), corruptionIndex(original.civic) + 12);
  const dossierState = { ...s.civic, dossiers: { [doctor.id]: { status: 'pendiente' as const, dueDate: addDays(s.currentDate, 1), leverage: 0 } } };
  s = { ...s, civic: leaveOffice(dossierState, s.politics, doctor.id, true) };
  consistentOffices(s);
  assert.notEqual(s.civic.cabinet.sanidad, doctor.id);
  assert.ok(!s.civic.dossiers[doctor.id]);
});

test('a damaged integrity rating affects individuals, approval and the actual daily poll', () => {
  const clean = start();
  let civic = recordCorruption(clean.civic, clean.currentDate, 'a', 'Contratos bajo sospecha', 35);
  civic = recordCorruption(civic, clean.currentDate, 'b', 'Denuncia por soborno', 22);
  const damaged = { ...clean, civic };
  const c = civic.contacts[0];
  assert.ok(corruptionIndex(civic, c) > corruptionIndex(clean.civic, c));
  assert.ok(relationshipExplanation(damaged, c).value < relationshipExplanation(clean, c).value);
  assert.ok(popularityExplanation(damaged).value < popularityExplanation(clean).value);
  const rating = (s: GameState) => s.politics.parties.find(p => p.id === s.politics.rulingPartyId)!.pollingShare;
  assert.ok(rating(simulateSingleDayStep(damaged).nextState) < rating(simulateSingleDayStep(clean).nextState));
});

test('a long sequence of appointments can exhaust the initial name pool and still produce distinct people', () => {
  const names = new Set<string>();
  const create = characterFactory(42, names);
  for (let i = 0; i < 400; i++) create(String(i), 'asesor', 'medico', 'Médico personal', 0, 0, '#888', 'f');
  assert.equal(names.size, 400);
});

test('a broken pact overrides pledges, blocks a minority, and a successful motion opens an election', () => {
  let s = start();
  const partner = s.politics.parties.filter(p => p.id !== s.politics.rulingPartyId && s.politics.coalitionPartyIds.includes(p.id)).sort((a,b) => b.seats-a.seats)[0];
  s = changeGovernmentPact(s, partner.id);
  assert.equal(changeGovernmentPact(s, partner.id), s);
  const bill = proposeBill(s, 'iva', 20).civic.bills[0];
  const vote = billOutlook(s, bill, s.civic.contacts.map(c => c.id)).result;
  assert.deepEqual(vote.byParty[partner.id], { yes: 0, no: partner.seats, abstain: 0 });
  assert.ok(vote.yes <= vote.no);
  s = { ...s, politics: { ...s.politics, parties: s.politics.parties.map(p => ({ ...p, relationWithPlayer: 10 })) } };
  for (let i = 0; i < 180 && !s.politics.censure; i++) s = advanceConfidence({ ...s, currentDate: addDays(s.currentDate, 1) }).state;
  const date = s.politics.censure!.date;
  const motion = s.agenda.find(e => e.linkedEntityId === 'mocion-censura' && e.date === date)!;
  assert.ok(motion);
  assert.equal(canCancelAgendaEvent(motion), false);
  assert.equal(canCallSnapElection(s.politics), false);
  while (s.currentDate < date) s = progress(s);
  assert.ok(s.politics.calledElectionDate);
  assert.equal(s.agenda.filter(e => e.linkedEntityId === 'elecciones-por-censura').length, 1);
  assert.match(s.agenda.find(e => e.id === motion.id)!.notes!, /diputados respaldan/);
  assert.equal(s.politics.playerRole, 'oposicion');
  assert.equal(pendingCriticalNotice(s)?.linkedEntityId, 'mocion-censura');
  const electionDate = s.politics.calledElectionDate;
  while (s.currentDate < electionDate) s = progress(s);
  assert.equal(s.politics.lastElection.date, electionDate);
  assert.deepEqual(s.politics.brokenPactIds, []);
});

test('a new majority can defeat a pending motion while the former partner keeps voting against bills', () => {
  let s = changeGovernmentPact(start(), 'sumar');
  const date = addDays(s.currentDate, 1);
  s = { ...s, currentDate: date, politics: { ...s.politics,
    coalitionPartyIds: [...s.politics.coalitionPartyIds, 'pp'], censure: { sponsorId: 'sumar', date } } };
  const outcome = advanceConfidence(s);
  assert.equal(outcome.state.politics.calledElectionDate, null);
  assert.equal(outcome.state.politics.censure, null);
  assert.equal(outcome.state.politics.lastCensureDate, date);
  assert.match(outcome.news[0].headline, /rechazada/);
  const bill = proposeBill(outcome.state, 'iva', 20).civic.bills[0];
  const { result, explanations } = billOutlook(outcome.state, bill);
  assert.equal(result.byParty.sumar.no, s.politics.parties.find(p => p.id === 'sumar')!.seats);
  assert.ok(explanations.pp.every(m => m.id !== 'ruptura'));
});

test('legacy cabinet appointments migrate with a replacement for the vacated post', () => {
  const s = start();
  const old = JSON.parse(JSON.stringify(s));
  old.civic.version = 2;
  for (const c of old.civic.contacts) { delete c.postId; delete c.familyRole; }
  old.civic.cabinet = { social: 'social-trabajo' };
  old.civic.contacts.find((c: { id: string }) => c.id === 'social-trabajo').portfolioId = 'social';
  const migrated = { ...s, civic: migrateCivicState(old) };
  consistentOffices(migrated);
  assert.equal(migrated.civic.cabinet.trabajo, 'social-trabajo');
  assert.notEqual(migrated.civic.contacts.find(c => c.postId === 'social-trabajo')!.id, 'social-trabajo');
});

test('a saved cabinet moves to the new portfolios without losing its people or pending bills', () => {
  const s = proposeBill(start(), 'iva', 22);
  const previous = createCivicState(s.politics, s.nations[s.playerNationId], s.civic.seed, [
    { id: 'finanzas', name: 'Finanzas' },
    { id: 'social', name: 'Social' },
    { id: 'exteriores', name: 'Exteriores' },
    { id: 'organizaciones', name: 'Organizaciones' },
    { id: 'estado', name: 'Estado' },
  ]);
  const saved = JSON.parse(JSON.stringify({ ...s, civic: { ...previous, version: 3, bills: s.civic.bills } }));
  const migrated = { ...s, civic: migrateCivicState(saved) };
  consistentOffices(migrated);
  assert.deepEqual(Object.keys(migrated.civic.cabinet), Object.keys(s.civic.cabinet));
  assert.equal(migrated.civic.cabinet.hacienda, previous.cabinet.finanzas);
  assert.equal(migrated.civic.cabinet.trabajo, previous.cabinet.social);
  assert.equal(migrated.civic.cabinet.exteriores, previous.cabinet.exteriores);
  assert.equal(migrated.civic.contacts.find(c => c.id === previous.cabinet.organizaciones)?.kind, 'reserva');
  assert.equal(migrated.civic.contacts.find(c => c.id === previous.cabinet.estado)?.kind, 'reserva');
  assert.ok(previous.contacts.every(person => migrated.civic.contacts.some(c => c.id === person.id && c.name === person.name)));
  assert.equal(new Set(migrated.civic.contacts.map(c => c.name)).size, migrated.civic.contacts.length);
  assert.deepEqual(migrated.civic.bills, s.civic.bills);
  assert.equal(migrateCivicState(migrated), migrated.civic);
});

test('two full terms preserve offices, population turnover, polls and public services', () => {
  let s = start(209);
  for (let i = 0; i < 3100; i++) {
    s = progress(s);
    if (i % 365 === 0) consistentOffices(s);
    if (i === 1400) s = JSON.parse(JSON.stringify(s));
  }
  consistentOffices(s);
  assert.ok(s.politics.legislatureNumber >= 3);
  assert.ok(s.civic.nextPersonNumber > 5);
  assert.equal(s.politics.parties.reduce((n, p) => n + p.seats, 0), 350);
  assert.ok(s.politics.parties.every(p => Number.isFinite(p.pollingShare)));
});
