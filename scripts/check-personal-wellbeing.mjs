// node --import tsx scripts/check-personal-wellbeing.mjs 42 30 ordinaria [directorio-de-referencia]
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const seed = Number(process.argv[2] ?? 42);
const years = Number(process.argv[3] ?? 30);
const mode = process.argv[4] ?? 'ordinaria';
const source = resolve(process.argv[5] ?? '.');
const from = name => import(pathToFileURL(join(source, 'src', name + '.ts')).href);
const [world, clock, calendar, interruptions, parliament, appointments, government, economy, market, storage] = await Promise.all([
  from('game/worldData'), from('game/simulation'), from('game/calendar'), from('game/interruptions'), from('game/legislation'),
  from('game/appointments'), from('game/governance'), from('game/economy/model'), from('game/estate/market'), from('utils/storage'),
]);
const [wellbeing, activities] = existsSync(join(source, 'src/game/wellbeing/model.ts'))
  ? await Promise.all([from('game/wellbeing/model'), from('game/wellbeing/activities')]) : [];

assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0);
assert.ok(['ordinaria', 'crisis', 'cuidados', 'abuso', 'desatendida', 'extrema'].includes(mode));
let state = world.createInitialGameState('playing', seed);
const playerId = state.constitution.playerPersonId;
const player = s => s.civic.contacts.find(person => person.id === playerId);
const target = calendar.addMonths(state.currentDate, years * 12);
const cuts = new Set([0, 5, 10, 30, years].map(year => calendar.addMonths(state.currentDate, year * 12)));
const timing = { diario: [], mensual: [], trimestral: [], anual: [] };
const counts = { purchases: 0, sales: 0, bookings: 0, activities: 0, critical: 0, stressWarnings: 0, healthWarnings: 0 };
const noticed = new Set();
const finished = new Set();
const health = [Infinity, -Infinity];
const stress = [Infinity, -Infinity];
let recovery = { health: 0, stress: 0 };
let maxRows = 0;
let checks = 0;

function acknowledge(s) {
  for (let notice = interruptions.pendingCriticalNotice(s); notice; notice = interruptions.pendingCriticalNotice(s)) {
    s = interruptions.acknowledgeCriticalNotice(s, notice.id);
  }
  while (s.civic.plenary.queue.length || s.civic.plenary.result) {
    const cast = s.civic.plenary.result ? s : parliament.castPlenaryVote(s, s.civic.plenary.queue[0]);
    const next = cast.civic.plenary.result ? parliament.acknowledgeVote(cast, cast.civic.plenary.result.id) : cast;
    if (next === s || s.campaignEnd) break;
    s = next;
  }
  const appointment = appointments.nextAppointment(s);
  return appointment ? appointments.finishAppointment(appointments.beginAppointment(s, appointment.id), appointment.id) : s;
}

function book(s, subject, latestDays = 1) {
  if (!subject || !activities || s.agenda.some(event => event.personalActivity && ['pending', 'active'].includes(event.status))) return s;
  const definition = activities.activityDefinition(s, subject);
  if (!definition) return s;
  const duration = definition.durations[mode === 'cuidados' ? Math.min(1, definition.durations.length - 1) : 0];
  const slot = activities.firstPersonalSlot(s, subject, duration);
  if (!slot || calendar.daysBetween(s.currentDate, slot.date) > latestDays) return s;
  const request = activities.schedulePersonalActivity(s, subject, slot.date, slot.slot, duration);
  if (request.event) counts.bookings++;
  return request.state;
}

function purchase(s, offer) {
  const bought = market.buyProperty(s, playerId, offer.id);
  if (!bought.ok) return s;
  counts.purchases++;
  return bought.state;
}

function playerDecisions(s) {
  if (s.campaignEnd) return s;
  if (mode === 'extrema' && s.dayCount <= 290) {
    // Controlled context for an enduring compounded shock. Player attributes and rulings still follow the ordinary engines.
    const nation = s.nations[s.playerNationId];
    return { ...s, leader: { ...s.leader, popularity: 7 }, finance: { ...s.finance, distress: 11 },
      nations: { ...s.nations, [nation.id]: { ...nation, stability: 5 } } };
  }
  const distressed = mode === 'crisis' || mode === 'desatendida';
  if (distressed && s.dayCount === 1) {
    for (const id of s.politics.coalitionPartyIds) {
      if (id !== s.politics.playerPartyId) s = government.changeGovernmentPact(s, id);
    }
  }
  // An external demand shock is fed to the ordinary economy during the opening crisis.
  if (distressed && s.dayCount < 550 && s.currentDate.endsWith('-01') && s.territorialEconomy) {
    s = { ...s, territorialEconomy: economy.addDemandImpulse(s.territorialEconomy, -.22) };
  }
  if (!wellbeing || !activities) return s;
  if ((mode === 'cuidados' || mode === 'abuso') && s.personalFinances.properties.length === 0) {
    const home = s.personalFinances.market.offers.filter(offer => market.offerCategory(offer) === 'inmuebles')
      .sort((a, b) => a.priceUSD - b.priceUSD)[0];
    if (home) s = purchase(s, home);
  }
  if (mode === 'abuso' && /^\d{4}-(01|04|07|10)-01$/.test(s.currentDate)) {
    const cheaper = s.personalFinances.market.offers.filter(row => market.offerCategory(row) !== 'inmuebles')
      .sort((a, b) => a.priceUSD - b.priceUSD).slice(0, 6);
    for (const offer of cheaper) {
      s = purchase(s, offer);
      const sold = market.sellProperty(s, playerId, offer.id);
      if (sold.ok) { s = sold.state; counts.sales++; }
    }
  }
  if (mode === 'desatendida') return s;
  const profile = wellbeing.playerWellbeing(s);
  const doctor = wellbeing.personalDoctor(s);
  const home = s.personalFinances.properties[0];
  if (mode === 'abuso' && (s.dayCount <= 90 || Number(s.currentDate.slice(-2)) <= 3)) {
    if (s.dayCount % 3 === 0 && home) return book(s, { kind: 'propiedad', propertyId: home.id });
    if (doctor) return book(s, { kind: s.dayCount % 2 ? 'consulta-estres' : 'tratamiento', doctorId: doctor.id });
  }
  if (doctor && (profile.health < 42 || profile.stress >= 86 || mode === 'cuidados' && s.dayCount % 59 === 0)) {
    return book(s, { kind: profile.health < 57 || s.dayCount % 2 === 0 ? 'tratamiento' : 'consulta-estres', doctorId: doctor.id });
  }
  if (home && mode === 'cuidados' && (profile.stress >= 58 || s.dayCount % 31 === 0)) return book(s, { kind: 'propiedad', propertyId: home.id });
  return s;
}

function observe(s) {
  const profile = player(s).wellbeing;
  if (profile) {
    health[0] = Math.min(health[0], profile.health);
    health[1] = Math.max(health[1], profile.health);
    stress[0] = Math.min(stress[0], profile.stress);
    stress[1] = Math.max(stress[1], profile.stress);
    assert.ok(profile.health >= 0 && profile.health <= 100 && profile.stress >= 0 && profile.stress <= 100);
    assert.ok(s.personalFinances.playerMovements.length <= 30);
  }
  maxRows = Math.max(maxRows, s.personalFinances.playerMovements.length);
  for (const message of s.civic.messages) {
    if (noticed.has(message.id)) continue;
    if (message.id.startsWith('crisis-personal/')) counts.critical++;
    else if (message.id.startsWith('estres-grave/')) counts.stressWarnings++;
    else if (message.id.startsWith('salud-grave/')) counts.healthWarnings++;
    else continue;
    noticed.add(message.id);
  }
  for (const event of s.agenda) {
    if (!event.personalActivity?.result || finished.has(event.id)) continue;
    counts.activities++;
    recovery.health += event.personalActivity.result.health;
    recovery.stress += event.personalActivity.result.stress;
    finished.add(event.id);
  }
}

function restore(s) {
  const raw = storage.serializeCampaign(s);
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    localStorage: { length: 1, getItem: key => key === 'mandate_campaign_v1' ? raw : null },
  } });
  try {
    const restored = storage.loadCampaign();
    assert.ok(restored);
    assert.deepEqual(restored.personalFinances, JSON.parse(JSON.stringify(s.personalFinances)));
    assert.deepEqual(JSON.parse(JSON.stringify(player(restored).wellbeing ?? null)), JSON.parse(JSON.stringify(player(s).wellbeing ?? null)));
    assert.deepEqual(restored.campaignEnd, s.campaignEnd);
    return { restored, bytes: Buffer.byteLength(raw) };
  } finally {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else Reflect.deleteProperty(globalThis, 'window');
  }
}

function checkClocks(opening) {
  const until = calendar.addDays(opening.currentDate, 7);
  const sweep = advance => {
    let s = opening;
    while (s.currentDate < until && !s.campaignEnd) {
      s = acknowledge(s);
      const next = advance(s).nextState;
      assert.notEqual(s, next);
      s = next;
    }
    return s;
  };
  const normal = sweep(s => clock.advanceRealTimeMinutes(s, calendar.MINUTES_PER_DAY - s.minutesOfDay + 480));
  const fast = sweep(s => clock.advanceFastForwardTick(s, until, 'week'));
  assert.equal(fast.currentDate, normal.currentDate);
  assert.deepEqual(fast.campaignEnd, normal.campaignEnd);
  assert.deepEqual(player(fast).wellbeing, player(normal).wellbeing);
  assert.deepEqual(fast.personalFinances, normal.personalFinances);
  checks++;
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? Number(sorted[Math.floor(sorted.length / 2)].toFixed(2)) : null;
}

function report() {
  const { restored, bytes } = restore(state);
  if (wellbeing && state.currentDate !== '2027-01-01' && !state.campaignEnd) checkClocks(restored);
  console.log(JSON.stringify({ seed, mode, date: state.currentDate, days: state.dayCount, age: player(state).age,
    cause: state.campaignEnd?.cause, current: [player(state).wellbeing?.health, player(state).wellbeing?.stress],
    health, stress, popularity: state.leader.popularity, counts, recovery, maxRows, checks, bytes,
    medianMs: Object.fromEntries(Object.entries(timing).map(([key, values]) => [key, median(values)])) }));
  state = restored;
}

observe(state);
report();
let lastDecision;
while (state.currentDate < target && !state.campaignEnd) {
  state = acknowledge(state);
  if (lastDecision !== state.currentDate) {
    lastDecision = state.currentDate;
    state = playerDecisions(state);
  }
  const date = state.currentDate;
  const start = performance.now();
  const next = clock.simulateSingleDayStep(state, 480).nextState;
  const elapsed = performance.now() - start;
  assert.notEqual(next, state);
  state = next;
  observe(state);
  if (state.currentDate !== date) {
    const at = state.currentDate;
    timing[at.endsWith('-01-01') ? 'anual' : /-(04|07|10)-01$/.test(at) ? 'trimestral' : at.endsWith('-01') ? 'mensual' : 'diario'].push(elapsed);
  }
  if (state.campaignEnd || state.currentDate !== date && cuts.has(state.currentDate)) report();
}
