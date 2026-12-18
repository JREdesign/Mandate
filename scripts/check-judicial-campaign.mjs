// node --import tsx scripts/check-judicial-campaign.mjs [semilla] [años]
import assert from 'node:assert/strict';
import { beginAppointment, finishAppointment, isAvailablePerson, nextAppointment } from '../src/game/appointments.ts';
import { addMonths } from '../src/game/calendar.ts';
import { acknowledgeJudicialNotice, activeJudicialCase, currentCustody, pendingFine } from '../src/game/justice/cases/queries.ts';
import { justiceCut } from '../src/game/justice/model.ts';
import { acknowledgeVote, castPlenaryVote } from '../src/game/legislation.ts';
import { simulateSingleDayStep } from '../src/game/simulation.ts';
import { createInitialGameState } from '../src/game/worldData.ts';
import { deserializeCampaign, serializeCampaign } from '../src/utils/storage.ts';

const seed = Number(process.argv[2] ?? 42);
const years = Number(process.argv[3] ?? 30);
assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0);
let state = createInitialGameState('playing', seed);
const opening = state.currentDate;
const target = addMonths(opening, years * 12);
const checkpoints = new Set([5, 10, 30, years].map(year => addMonths(opening, year * 12)));
const startedAt = performance.now();
const known = new Map();
let openAtPeak = 0;
let retainedAtPeak = 0;
let notices = 0;

function report() {
  const rows = state.judicialCases ?? [];
  const records = [...known.values()];
  const periods = new Map();
  for (const row of records) {
    const year = row.openedOn.slice(0, 4);
    periods.set(year, (periods.get(year) ?? 0) + 1);
  }
  const verdicts = Object.fromEntries(['libertad', 'multa', 'prision', 'pena de muerte'].map(kind => [kind,
    records.filter(row => row.verdict?.kind === kind).length]));
  const firstYear = Number(opening.slice(0, 4));
  const lastYear = Number(state.currentDate.slice(0, 4));
  const yearsWithoutCases = Array.from({ length: lastYear - firstYear }, (_, i) => String(firstYear + i)).filter(year => !periods.has(year)).length;
  const save = serializeCampaign(state);
  const restored = deserializeCampaign(save);
  assert.equal(JSON.stringify(restored.judicialCases), JSON.stringify(state.judicialCases));
  assert.equal(JSON.stringify(restored.campaignEnd), JSON.stringify(state.campaignEnd));
  const posts = state.civic.contacts.flatMap(person => person.postId ? [person.postId] : []);
  assert.equal(new Set(posts).size, posts.length);
  assert.equal(state.civic.contacts.filter(person => person.custodyCaseId).length, rows.filter(currentCustody).length);
  const cut = justiceCut(state);
  assert.ok(cut && cut.prisoners >= rows.filter(currentCustody).length);
  assert.ok(state.justice.monthly.length <= 24 && state.justice.annual.length <= 30);
  assert.ok(!state.finance.entries.some(entry => rows.some(row => row.id === entry.ref && row.verdict?.kind === 'multa')));
  console.log(JSON.stringify({ seed, date: state.currentDate, opened: records.length, verdicts,
    firstCase: records[0]?.openedOn, yearsWithoutCases, openAtPeak, retainedAtPeak, retained: rows.length,
    activePeople: state.civic.contacts.filter(isAvailablePerson).length, archivedPeople: state.civic.contacts.filter(person => person.retiredOn).length,
    pendingFines: rows.filter(row => pendingFine(row) > 0).length, exits: records.filter(row => !!row.returnOutcome).length,
    caseBytes: Buffer.byteLength(JSON.stringify(rows)), saveBytes: Buffer.byteLength(save), notices,
    campaignEnd: state.campaignEnd?.cause, seconds: Math.round((performance.now() - startedAt) / 1000) }));
}

while (state.currentDate < target && !state.campaignEnd) {
  for (const event of state.dueEventsToday) if (event.judicialCaseId) {
    state = acknowledgeJudicialNotice(state, event.id);
    notices++;
  }
  if (state.civic.plenary.queue.length) state = castPlenaryVote(state, state.civic.plenary.queue[0]);
  if (state.civic.plenary.result) state = acknowledgeVote(state, state.civic.plenary.result.id);
  const appointment = nextAppointment(state);
  if (appointment) state = finishAppointment(beginAppointment(state, appointment.id), appointment.id);
  const previous = state;
  state = simulateSingleDayStep(state, 480).nextState;
  assert.notEqual(state, previous, 'La simulación no puede avanzar en ' + state.currentDate);
  if (state.dayCount < 75) assert.ok(!state.judicialCases?.length);
  if (state.judicialCases !== previous.judicialCases) {
    const rows = state.judicialCases ?? [];
    for (const row of rows) known.set(row.id, row);
    openAtPeak = Math.max(openAtPeak, rows.filter(activeJudicialCase).length);
    retainedAtPeak = Math.max(retainedAtPeak, rows.length);
  }
  if (state.currentDate !== previous.currentDate && checkpoints.has(state.currentDate)) report();
}
if (state.campaignEnd) report();
