// node --import tsx scripts/check-presidential-relations.mjs 42 30 [directorio-de-referencia]
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const seed = Number(process.argv[2] ?? 42);
const years = Number(process.argv[3] ?? 30);
const source = path.resolve(process.argv[4] ?? '.');
const from = name => import(pathToFileURL(path.join(source, 'src', name + '.ts')).href);
const [{ addMonths }, { createInitialGameState }, { simulateSingleDayStep }, justice, appointments, legislation, opinion, storage] = await Promise.all([
  from('game/calendar'), from('game/worldData'), from('game/simulation'), from('game/justice/cases/queries'),
  from('game/appointments'), from('game/legislation'), from('game/opinions'), from('utils/storage'),
]);
const interruption = existsSync(path.join(source, 'src/game/interruptions.ts')) ? await from('game/interruptions') : undefined;
assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0);
let state = createInitialGameState('playing', seed);
const starting = state.currentDate;
const target = addMonths(starting, years * 12);
const checkpoints = new Set([1, 5, 10, 30, years].map(period => addMonths(starting, period * 12)));
const tracked = ['trabajo', 'empresas', 'pensionistas', 'derechos'];
const socialCounts = new Map();
const commitments = new Map();
const seen = new Set();
const leaders = new Map();
let transitions = 0;
let popularityMin = state.leader.popularity;
let popularityMax = state.leader.popularity;
let pauses = 0;
const times = { daily: [], closing: [] };

function observe(previous) {
  for (const [actor, events] of Object.entries(state.civic.interlocution?.contacts ?? {})) {
    for (const event of events) {
      if (event.action !== 'iniciativa' || event.date !== state.currentDate) continue;
      const key = `${actor}/${event.topic}/${event.date}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const message = state.civic.messages.find(row => row.date === event.date && row.senderId === actor && row.topic === 'interlocucion-' + event.topic);
      const mode = event.channel ?? (message ? message.invitation ? 'reunion' : 'mensaje' : 'declaracion');
      const year = state.currentDate.slice(0, 4);
      const counts = socialCounts.get(year) ?? { declaracion: 0, reunion: 0, mensaje: 0 };
      counts[mode]++;
      socialCounts.set(year, counts);
    }
  }
  for (const row of state.civic.interlocution?.commitments ?? []) commitments.set(row.id, row.status);
  for (const person of state.civic.contacts) {
    if (person.kind !== 'social' || !person.postId || person.deceased || person.retiredOn || person.custodyCaseId) continue;
    const former = leaders.get(person.affiliationId);
    if (former && former !== person.id) transitions++;
    leaders.set(person.affiliationId, person.id);
  }
  if (state.currentDate > previous.currentDate) {
    popularityMin = Math.min(popularityMin, state.leader.popularity);
    popularityMax = Math.max(popularityMax, state.leader.popularity);
  }
}

function report() {
  const saved = storage.serializeCampaign(state);
  const restored = storage.deserializeCampaign(saved);
  assert.deepEqual(restored.civic.interlocution, JSON.parse(JSON.stringify(state.civic.interlocution ?? null)) ?? undefined);
  assert.deepEqual(restored.dueEventsToday, JSON.parse(JSON.stringify(state.dueEventsToday)));
  const zero = { declaracion: 0, reunion: 0, mensaje: 0 };
  const totals = { ...zero };
  for (const counts of socialCounts.values()) for (const mode of Object.keys(totals)) totals[mode] += counts[mode];
  const distribution = Object.fromEntries([...new Set(commitments.values())].map(status => [status,
    [...commitments.values()].filter(item => item === status).length]));
  const median = values => values.length ? Math.round(values.sort((a, b) => a - b)[Math.floor(values.length / 2)] * 100) / 100 : 0;
  const retained = state.civic.interlocution;
  const firstYear = Number(starting.slice(0, 4));
  const elapsedYears = Number(state.currentDate.slice(0, 4)) - firstYear;
  const annual = Array.from({ length: elapsedYears }, (_, offset) => {
    const year = String(firstYear + offset);
    return [year, socialCounts.get(year) ?? zero];
  });
  console.log(JSON.stringify({ seed, years: elapsedYears, date: state.currentDate,
    support: Object.fromEntries(tracked.map(id => [id, opinion.groupExplanation(state, id).value])),
    popularity: [popularityMin, state.leader.popularity, popularityMax], social: totals,
    annual, commitments: distribution, transitions, pauses, retained: retained?.commitments.length ?? 0,
    contactsInLog: Object.keys(retained?.contacts ?? {}).length, saveBytes: Buffer.byteLength(saved),
    medianMs: { daily: median(times.daily), closing: median(times.closing) }, end: state.campaignEnd?.cause }));
}

observe(state);
report();
while (state.currentDate < target && !state.campaignEnd) {
  if (interruption) {
    let notice;
    while ((notice = interruption.pendingCriticalNotice(state))) {
      const previous = state;
      state = interruption.acknowledgeCriticalNotice(state, notice.id);
      assert.notEqual(state, previous);
      pauses++;
    }
  } else {
    for (const event of state.dueEventsToday) if (event.judicialCaseId) {
      state = justice.acknowledgeJudicialNotice(state, event.id);
      pauses++;
    }
  }
  if (state.civic.plenary.queue.length) state = legislation.castPlenaryVote(state, state.civic.plenary.queue[0]);
  if (state.civic.plenary.result) state = legislation.acknowledgeVote(state, state.civic.plenary.result.id);
  const appointment = appointments.nextAppointment(state);
  if (appointment) state = appointments.finishAppointment(appointments.beginAppointment(state, appointment.id), appointment.id);
  const previous = state;
  const mark = performance.now();
  state = simulateSingleDayStep(state, 480).nextState;
  const elapsed = performance.now() - mark;
  assert.notEqual(state, previous, 'La simulación no puede avanzar en ' + state.currentDate);
  if (state.currentDate > previous.currentDate) {
    times[state.currentDate.endsWith('-01') ? 'closing' : 'daily'].push(elapsed);
  }
  observe(previous);
  if (state.currentDate !== previous.currentDate && checkpoints.has(state.currentDate)) report();
}
if (state.campaignEnd) report();
