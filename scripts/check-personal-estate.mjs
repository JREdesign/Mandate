// node --import tsx scripts/check-personal-estate.mjs 42 30 [directorio-de-referencia]
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const seed = Number(process.argv[2] ?? 42);
const years = Number(process.argv[3] ?? 30);
const source = path.resolve(process.argv[4] ?? '.');
const from = name => import(pathToFileURL(path.join(source, 'src', name + '.ts')).href);
const [calendar, world, simulation, interruptions, appointments, legislation, storage, accounts] = await Promise.all([
  from('game/calendar'), from('game/worldData'), from('game/simulation'), from('game/interruptions'),
  from('game/appointments'), from('game/legislation'), from('utils/storage'), from('game/personalFinances'),
]);
const market = existsSync(path.join(source, 'src/game/estate/market.ts')) ? await from('game/estate/market') : undefined;
assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0);

let state = world.createInitialGameState('playing', seed);
const start = state.currentDate;
const target = calendar.addMonths(start, years * 12);
const checkpoints = new Set([1, 5, 10, 30, years].map(period => calendar.addMonths(start, period * 12)));
const playerId = state.constitution.playerPersonId;
const timing = { daily: [], monthly: [], quarterly: [], annual: [] };
const transactions = [];
const priceRanges = {};
const inventory = new Map();
let offersMin = Infinity;
let offersMax = 0;

function acknowledge(s) {
  for (let notice = interruptions.pendingCriticalNotice(s); notice; notice = interruptions.pendingCriticalNotice(s)) {
    s = interruptions.acknowledgeCriticalNotice(s, notice.id);
  }
  if (s.civic.plenary.queue.length) s = legislation.castPlenaryVote(s, s.civic.plenary.queue[0]);
  if (s.civic.plenary.result) s = legislation.acknowledgeVote(s, s.civic.plenary.result.id);
  const appointment = appointments.nextAppointment(s);
  if (appointment) s = appointments.finishAppointment(appointments.beginAppointment(s, appointment.id), appointment.id);
  return s;
}

function exercise(s, period) {
  const fin = s.personalFinances;
  const sample = fin.properties.find(property => property.ownerId === playerId);
  if (sample && period > 0 && period % 3 === 0 && fin.properties.length > 1) {
    const before = accounts.personalBalanceUSD(s, playerId);
    const result = market.sellProperty(s, playerId, sample.id);
    assert.ok(result.ok);
    const proceeds = accounts.personalBalanceUSD(result.state, playerId) - before;
    assert.equal(proceeds, Math.round(sample.valueUSD * .90));
    transactions.push({ date: s.currentDate, sell: sample.id, before, proceeds, value: sample.valueUSD });
    s = result.state;
  }
  const categories = period === 0 ? ['inmuebles', 'automoviles'] : period % 3 === 0 ? ['inmuebles', 'embarcaciones'] : [];
  for (const category of categories) {
    const budget = accounts.personalBalanceUSD(s, playerId);
    const offer = s.personalFinances.market.offers.filter(row => market.offerCategory(row) === category && row.priceUSD <= budget)
      .sort((a, b) => a.priceUSD - b.priceUSD)[0];
    if (!offer) continue;
    const before = accounts.personalBalanceUSD(s, playerId);
    const result = market.buyProperty(s, playerId, offer.id);
    assert.ok(result.ok);
    assert.equal(before - accounts.personalBalanceUSD(result.state, playerId), offer.priceUSD);
    transactions.push({ date: s.currentDate, buy: offer.id, before, price: offer.priceUSD });
    s = result.state;
  }
  return s;
}

function checkMarket() {
  if (!market) return;
  const { offers } = state.personalFinances.market;
  const properties = state.personalFinances.properties;
  assert.equal(new Set([...offers, ...properties].map(row => row.id)).size, offers.length + properties.length);
  offersMin = Math.min(offers.length, offersMin);
  offersMax = Math.max(offers.length, offersMax);
  for (const row of offers) {
    const category = market.offerCategory(row);
    const entry = priceRanges[category] ?? [row.priceUSD, row.priceUSD];
    entry[0] = Math.min(entry[0], row.priceUSD);
    entry[1] = Math.max(entry[1], row.priceUSD);
    priceRanges[category] = entry;
  }
  for (const row of properties) {
    const identity = JSON.stringify([row.ownerId, row.typeId, row.location, row.acquiredOn, row.acquisitionPriceUSD, row.acquisitionRef]);
    if (inventory.has(row.id)) assert.equal(inventory.get(row.id), identity);
    else inventory.set(row.id, identity);
  }
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted.length ? Math.round(sorted[Math.floor(sorted.length / 2)] * 100) / 100 : null;
}

function reload(saved) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    localStorage: { length: 1, getItem: key => key === 'mandate_campaign_v1' ? saved : null },
  } });
  try { return storage.loadCampaign(); }
  finally {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else Reflect.deleteProperty(globalThis, 'window');
  }
}

function checkClocks(opening) {
  const end = calendar.addMonths(opening.currentDate, 1);
  function run(advance) {
    let s = opening;
    while (s.currentDate < end && !s.campaignEnd) {
      s = acknowledge(s);
      const step = advance(s).nextState;
      assert.notEqual(step, s);
      s = step;
    }
    return s;
  }
  const normal = run(s => simulation.simulateSingleDayStep(s, 480));
  const accelerated = run(s => simulation.advanceFastForwardTick(s, end, 'month'));
  assert.equal(normal.currentDate, end);
  assert.equal(accelerated.currentDate, end);
  assert.deepEqual(accelerated.personalFinances, normal.personalFinances);
  assert.deepEqual(accelerated.finance.entries, normal.finance.entries);
}

function report() {
  const saved = storage.serializeCampaign(state);
  const restored = reload(saved);
  assert.ok(restored);
  assert.deepEqual(restored.personalFinances, JSON.parse(JSON.stringify(state.personalFinances)));
  const active = state.civic.contacts.filter(person => !person.deceased && state.personalFinances.balancesUSD[person.id] !== undefined);
  const balance = person => market ? accounts.estateTotals(state, person.id).netUSD : accounts.personalBalanceUSD(state, person.id);
  const amounts = active.map(balance);
  const levels = [0, 0, 0, 0, 0];
  const domesticLevels = [0, 0, 0, 0, 0];
  for (const person of active) {
    const amount = balance(person);
    const level = [25_000, 100_000, 500_000, 2_000_000].filter(threshold => amount >= threshold).length;
    levels[level]++;
    if (person.nationId === state.playerNationId) domesticLevels[level]++;
  }
  const end = state.currentDate;
  const wealth = market ? accounts.estateTotals(state, playerId) : { cashUSD: accounts.personalBalanceUSD(state, playerId) };
  if ([5, 10, 30].includes(Number(end.slice(0, 4)) - Number(start.slice(0, 4)))) checkClocks(restored);
  console.log(JSON.stringify({ seed, years: Number(end.slice(0, 4)) - Number(start.slice(0, 4)), date: end,
    levels, domesticLevels, medianUSD: median(amounts), popularity: state.leader.popularity, wealth, priceRanges: market ? priceRanges : undefined,
    offers: market ? [offersMin, offersMax] : undefined, inventory: state.personalFinances.properties?.map(row => [row.typeId, row.acquisitionPriceUSD, row.valueUSD]),
    transactions, saveBytes: Buffer.byteLength(saved), medianMs: Object.fromEntries(Object.entries(timing).map(([key, values]) => [key, median(values)])),
    endCause: state.campaignEnd?.cause }));
  state = restored;
}

checkMarket();
report();
if (market) { state = exercise(state, 0); checkMarket(); }
while (state.currentDate < target && !state.campaignEnd) {
  state = acknowledge(state);
  const previous = state;
  const mark = performance.now();
  state = simulation.simulateSingleDayStep(state, 480).nextState;
  const elapsed = performance.now() - mark;
  assert.notEqual(state, previous);
  if (state.currentDate === previous.currentDate) continue;
  const date = state.currentDate;
  const step = date.endsWith('-01-01') ? 'annual' : /-(04|07|10)-01$/.test(date) ? 'quarterly' : date.endsWith('-01') ? 'monthly' : 'daily';
  timing[step].push(elapsed);
  if (market && (step === 'quarterly' || step === 'annual')) {
    assert.equal(state.personalFinances.market.offers.length, 24);
    if (step === 'annual') state = exercise(state, Number(date.slice(0, 4)) - Number(start.slice(0, 4)));
    checkMarket();
  }
  if (checkpoints.has(date)) report();
}
assert.equal(state.currentDate, target);
