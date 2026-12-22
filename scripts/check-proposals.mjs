// node --import tsx scripts/check-proposals.mjs 25 30 propuestas [directorio-de-referencia]
import assert from 'node:assert/strict';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const seed = Number(process.argv[2] ?? 25);
const years = Number(process.argv[3] ?? 30);
const mode = process.argv[4] ?? 'propuestas';
const source = resolve(process.argv[5] ?? '.');
assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0);
assert.ok(mode === 'control' || mode === 'propuestas');

const from = name => import(pathToFileURL(join(source, 'src', name + '.ts')).href);
const [world, clock, calendar, appointments, interruptions, legislation, storage, interior, rules] = await Promise.all([
  from('game/worldData'), from('game/simulation'), from('game/calendar'), from('game/appointments'), from('game/interruptions'),
  from('game/legislation'), from('utils/storage'), from('game/interior/portfolio'), from('game/constitution/rules'),
]);
const proposals = mode === 'propuestas' ? await from('game/proposals') : undefined;
let state = world.createInitialGameState('playing', seed);
const start = state.currentDate;
const target = calendar.addMonths(start, years * 12);
const cuts = new Set([0, 5, 10, 30, years].map(year => calendar.addMonths(start, year * 12)));
const totals = { appointments: 0, submitted: 0, counteroffers: 0, agreements: 0 };
const elapsed = [];
let nextOffice = 0;

function resolveInterruptions(input, exercise = false) {
  let current = input;
  while (interruptions.pendingCriticalNotice(current)) current = interruptions.acknowledgeCriticalNotice(current, interruptions.pendingCriticalNotice(current).id);
  while (current.civic.plenary.queue.length || current.civic.plenary.result) {
    const result = current.civic.plenary.result ? current : legislation.castPlenaryVote(current, current.civic.plenary.queue[0]);
    if (!result.civic.plenary.result) break;
    current = legislation.acknowledgeVote(result, result.civic.plenary.result.id);
  }
  const event = appointments.nextAppointment(current);
  if (!event) return current;
  current = event.status === 'active' ? current : appointments.beginAppointment(current, event.id);
  const context = exercise && proposals?.proposalContext(current, event.meeting.personId);
  if (context && !current.civic.interlocution?.negotiations?.some(row => row.meetingId === event.id)) {
    const row = proposals.negotiationFor(context);
    const choices = proposals.proposalChoices(context, row, 'offered');
    const option = choices.find(item => item.kind === 'commitment' && item.topicId === 'cobertura')
      ?? choices.find(item => item.kind === 'commitment' && context.topics.some(topic => topic.id === item.topicId
        && topic.demand?.kind === 'allocation' && topic.demand.ministryId === 'interior'));
    if (option) {
      current = proposals.editProposal(current, context.person.id, { offered: [option], requested: [] });
      current = proposals.answerProposal(current, context.person.id, 'send');
      totals.submitted++;
      const after = proposals.negotiationFor(proposals.proposalContext(current, context.person.id));
      if (after.counter) {
        totals.counteroffers++;
        const restored = storage.deserializeCampaign(storage.serializeCampaign(current));
        assert.equal(JSON.stringify(restored.civic.interlocution.negotiations), JSON.stringify(current.civic.interlocution.negotiations));
        current = proposals.answerProposal(restored, context.person.id, 'accept');
      }
      const negotiation = proposals.negotiationFor(proposals.proposalContext(current, context.person.id));
      if (negotiation.agreements.length) {
        totals.agreements++;
        const id = negotiation.agreements[0].commitmentId;
        const condition = current.civic.interlocution.commitments.find(row => row.id === id)?.condition;
        if (condition?.kind === 'allocation' && condition.ministryId === 'interior') current = interior.setInteriorBudget(current, condition.area, condition.threshold);
      }
    }
  }
  return appointments.finishAppointment(current, event.id);
}

function snapshot(current) {
  const nation = current.nations[current.playerNationId];
  return { date: current.currentDate, seatTotal: current.politics.totalSeats, governing: current.politics.rulingPartyId,
    treasury: nation.treasury, gdp: nation.gdp, inflation: nation.inflation, popularity: current.leader.popularity,
    health: current.civic.contacts.find(row => row.id === state.constitution.playerPersonId)?.wellbeing?.health,
    stress: current.civic.contacts.find(row => row.id === state.constitution.playerPersonId)?.wellbeing?.stress,
    negotiations: current.civic.interlocution?.negotiations?.length ?? 0,
    agreements: current.civic.interlocution?.negotiations?.reduce((n, row) => n + row.agreements.length, 0) ?? 0,
    commitments: current.civic.interlocution?.commitments.length ?? 0,
    judicialCases: current.judicialCases?.length ?? 0,
    archivedJudicialCases: current.judicialMemory?.length ?? 0,
    fulfilled: current.civic.interlocution?.commitments.filter(row => row.status === 'cumplido').length ?? 0,
  };
}

function verifyClock(current) {
  const until = calendar.addDays(current.currentDate, 7);
  let normal = current;
  let fast = current;
  for (let i = 0; i < 30 && (normal.currentDate < until || fast.currentDate < until); i++) {
    if (normal.currentDate < until) normal = resolveInterruptions(clock.advanceRealTimeMinutes(normal, calendar.MINUTES_PER_DAY).nextState);
    if (fast.currentDate < until) fast = resolveInterruptions(clock.advanceFastForwardTick(fast, until, 'week').nextState);
    if (normal.campaignEnd || fast.campaignEnd) return;
  }
  assert.equal(normal.currentDate, until);
  assert.deepEqual(snapshot(normal), snapshot(fast));
}

let previousCut;
let stalled = 0;
while (true) {
  if ((cuts.has(state.currentDate) && previousCut !== state.currentDate) || state.campaignEnd) {
    previousCut = state.currentDate;
    const raw = storage.serializeCampaign(state);
    const reloaded = storage.deserializeCampaign(raw);
    assert.deepEqual(snapshot(reloaded), snapshot(state));
    if (!state.campaignEnd) verifyClock(reloaded);
    const ordered = [...elapsed].sort((a, b) => a - b);
    console.log(JSON.stringify({ seed, mode, ...snapshot(state), bytes: Buffer.byteLength(raw), totals,
      medianDayMs: +(ordered[Math.floor(ordered.length / 2)] ?? 0).toFixed(2), end: state.campaignEnd?.cause }));
    state = reloaded;
  }
  if (state.campaignEnd || state.currentDate >= target) break;
  if (proposals && state.dayCount >= nextOffice && rules.canExerciseExecutive(state)) {
    nextOffice = state.dayCount + 150;
    const person = state.civic.contacts.find(row => row.id === state.civic.cabinet.interior);
    const slot = person && appointments.firstMeetingSlot(state, state.currentDate, undefined, person);
    if (slot) {
      const result = appointments.requestAppointment(state, person.id, { ...slot, visibility: 'discreta' });
      if (result.event) {
        state = result.status === 'counter' ? appointments.acceptCounterOffer(result.state, result.event.id) : result.state;
        totals.appointments++;
      }
    }
  }
  const before = performance.now();
  const next = resolveInterruptions(clock.advanceRealTimeMinutes(state, calendar.MINUTES_PER_DAY).nextState, true);
  elapsed.push(performance.now() - before);
  stalled = next.currentDate === state.currentDate ? stalled + 1 : 0;
  assert.ok(stalled < 30, 'El calendario no puede avanzar.');
  state = next;
}
