import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCampaign, saveCampaign, serializeCampaign } from '../utils/storage.ts';
import { addMonths } from './calendar.ts';
import { advanceEconomyAndConstruction, proposeConstruction } from './construction.ts';
import { latestEconomy } from './economy/accounts.ts';
import { retainInactiveBusinessHistory } from './enterprises/accounts.ts';
import { matured } from './finance/maturities.ts';
import { acknowledgeCriticalNotice, pendingCriticalNotice } from './interruptions';
import { advanceFastForwardTick, advanceRealTimeMinutes } from './simulation.ts';
import { ANNUAL_HISTORY_LIMIT, MONTHLY_HISTORY_LIMIT, retainAnnual, yearAtClose, yearFromStart, yearInDate } from './statisticalHistory.ts';
import type { GameState } from './types.ts';
import { createInitialGameState } from './worldData.ts';

function shiftDates<T>(value: T, months: number): T {
  return JSON.parse(JSON.stringify(value, (_key, field) =>
    typeof field === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(field) ? addMonths(field, months) : field));
}

function annualSeries<T>(row: T) {
  return Array.from({ length: ANNUAL_HISTORY_LIMIT }, (_, index) =>
    shiftDates(row, (index + 1 - ANNUAL_HISTORY_LIMIT) * 12));
}

function beforeFirstTrim() {
  const opening = createInitialGameState('playing', 42);
  let state = proposeConstruction(opening, {
    kind: 'fotovoltaica', capacity: 50, regionId: 'ES-ANDALUCIA', location: { lon: -5.7, lat: 37.4 },
  });
  for (let month = 0; month < 23; month++) {
    state = advanceEconomyAndConstruction({ ...state, currentDate: addMonths(state.currentDate, 1) });
    for (let notice = pendingCriticalNotice(state); notice; notice = pendingCriticalNotice(state)) state = acknowledgeCriticalNotice(state, notice.id);
  }
  state.currentDate = '2028-12-31';
  state.territorialEconomy!.lastProcessedDate = state.currentDate;
  // Real closing records, aligned to Dec 2057. The earlier series is synthetic.
  const aged = shiftDates(state, 29 * 12);
  const e = aged.territorialEconomy!, r = e.resources!, b = aged.enterprises!, f = aged.finance!;
  e.history.initial = opening.territorialEconomy!.history.initial;
  r.history.initial = opening.territorialEconomy!.resources!.history.initial;
  e.history.annual = annualSeries(e.history.annual[0]);
  r.history.annual = annualSeries(r.history.annual[0]);
  aged.exchange!.history.annual = annualSeries(aged.exchange!.history.annual[0]);
  b.history.annual = annualSeries(b.history.annual[0]);
  for (const history of Object.values(b.regionalHistory!)) history.annual = annualSeries(history.annual[0]);
  b.companies.amadeus.history.annual = annualSeries(b.companies.amadeus.history.annual[0]);
  b.companies.amadeus.events[0].date = '2027-01-01';
  f.annual = annualSeries(f.annual[0]);
  aged.construction!.annual = annualSeries(aged.construction!.annual![0]);
  aged.construction!.projects[0].approved = '2027-01-01';
  f.debts[0].start = '2027-01-01';
  f.debts[0].history.unshift({ date: '2027-06-01', interest: 1, principal: 0 });
  return aged;
}

function series(state: GameState) {
  const e = state.territorialEconomy!, f = state.finance!, b = state.enterprises!;
  return {
    economy: e.history.annual.map(yearAtClose),
    resources: e.resources!.history.annual.map(yearFromStart),
    exchange: state.exchange!.history.annual.map(yearInDate),
    finance: f.annual.map(yearInDate),
    construction: state.construction!.annual!.map(yearAtClose),
    enterprises: b.history.annual.map(yearAtClose),
    company: b.companies.amadeus.history.annual.map(yearAtClose),
    region: b.regionalHistory!['ES-ANDALUCIA'].annual.map(yearAtClose),
  };
}

test('retention starts with the 31st closing and follows the completed exercise', () => {
  const rows = Array.from({ length: 31 }, (_, index) => ({ date: (2028 + index) + '-01-01' }));
  const thirty = rows.slice(0, 30);
  assert.equal(retainAnnual(thirty, '2057-12-31', yearAtClose), thirty);
  assert.deepEqual(retainAnnual(rows, '2058-01-01', yearAtClose), rows.slice(1));
  assert.deepEqual(retainAnnual(rows, '2059-01-01', yearAtClose), rows.slice(2));
  assert.deepEqual(retainAnnual(rows.slice(0, 2), '2029-01-01', yearAtClose), rows.slice(0, 2));
});

test('the first annual trim keeps positions and old entities and matches both clock modes', () => {
  const before = beforeFirstTrim();
  const oldYears = Array.from({ length: 30 }, (_, index) => 2027 + index);
  for (const years of Object.values(series(before))) assert.deepEqual(years, oldYears);

  const normal = advanceRealTimeMinutes(before, 1440).nextState;
  const fast = advanceFastForwardTick(before, '2058-01-01', 'month').nextState;
  assert.equal(normal.currentDate, '2058-01-01');
  assert.equal(fast.currentDate, normal.currentDate);
  const newYears = oldYears.map(year => year + 1);
  for (const years of Object.values(series(normal))) assert.deepEqual(years, newYears);
  assert.deepEqual(series(fast), series(normal));
  assert.deepEqual(normal.finance, fast.finance);
  assert.deepEqual(latestEconomy(normal.territorialEconomy!), latestEconomy(fast.territorialEconomy!));

  const oracle = structuredClone(before);
  // Remove only the soon-to-expire statistics before the step and compare the entire result.
  oracle.territorialEconomy!.history.annual.shift();
  oracle.territorialEconomy!.resources!.history.annual.shift();
  oracle.exchange!.history.annual.shift();
  oracle.finance!.annual.shift();
  oracle.finance!.debts[0].history.shift();
  oracle.construction!.annual!.shift();
  oracle.enterprises!.history.annual.shift();
  oracle.enterprises!.companies.amadeus.history.annual.shift();
  for (const history of Object.values(oracle.enterprises!.regionalHistory!)) history.annual.shift();
  const projected = advanceRealTimeMinutes(oracle, 1440).nextState;
  assert.deepEqual(projected, normal);

  const oldId = before.construction!.projects[0].id;
  assert.ok(normal.construction!.projects.some(project => project.id === oldId && project.approved === '2027-01-01'));
  assert.ok(normal.enterprises!.companies.amadeus.events.some(event => event.date === '2027-01-01'));
  assert.equal(normal.territorialEconomy!.history.initial, before.territorialEconomy!.history.initial);
  assert.equal(normal.territorialEconomy!.resources!.history.initial, before.territorialEconomy!.resources!.history.initial);
  const pastDebt = before.finance!.debts[0];
  const ongoingDebt = normal.finance!.debts.find(debt => debt.id === pastDebt.id)!;
  assert.equal(ongoingDebt.start, '2027-01-01');
  assert.ok(ongoingDebt.principal > 0);
  assert.equal(ongoingDebt.principal, pastDebt.principal - matured(pastDebt, normal.currentDate));
  assert.ok(ongoingDebt.history.every(entry => entry.date >= '2028-01-01'));
  const january = normal.finance!.annual.at(-1)!;
  assert.equal(january.months, 12);
  assert.equal(january.cash, normal.finance!.current.cash);
  assert.ok(Math.abs(january.opening + january.receipts - january.payments - january.cash) < 1e-7);
});

test('older saves lose only expired statistics and quota failures keep the last local copy', t => {
  const state = beforeFirstTrim();
  const calendar = Object.getOwnPropertyDescriptor(globalThis, 'window');
  let saved: string | null = null;
  let quota = false;
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: {
    getItem: () => saved,
    setItem: (_key: string, value: string) => {
      if (quota) throw new DOMException('Storage full', 'QuotaExceededError');
      saved = value;
    },
  }} });
  t.after(() => calendar ? Object.defineProperty(globalThis, 'window', calendar) : Reflect.deleteProperty(globalThis, 'window'));

  const finance = state.finance!;
  finance.annual.unshift(shiftDates(finance.annual[0], -12));
  finance.pending.push({ kind: 'gasto', item: 'Obligación pendiente', amount: 1, ref: 'servicio-2027' });
  assert.equal(saveCampaign(state), 'saved');
  const firstCopy = saved;
  const restored = loadCampaign()!;
  assert.ok(restored);
  assert.deepEqual(restored.finance!.annual, finance.annual.slice(1));
  assert.deepEqual(restored.finance!.debts, JSON.parse(JSON.stringify(finance.debts)));
  assert.deepEqual(restored.finance!.pending, finance.pending);
  assert.deepEqual(restored.construction!.projects, JSON.parse(JSON.stringify(state.construction!.projects)));
  assert.deepEqual(restored.politics.electionHistory, state.politics.electionHistory);
  assert.equal(serializeCampaign(restored).startsWith('mandate-gzip-1:'), true);

  quota = true;
  assert.equal(saveCampaign(advanceRealTimeMinutes(restored, 1440).nextState), 'quota');
  assert.equal(saved, firstCopy);
  assert.equal(loadCampaign()?.currentDate, state.currentDate);
  quota = false;
  assert.equal(saveCampaign(restored), 'saved');
});

test('a ceased company retains a final position outside the statistical series', () => {
  const state = createInitialGameState('playing', 42);
  const record = state.enterprises!.companies.amadeus.history.monthly[0];
  const last = { ...record, firms: 0, closures: 1, date: '2028-01-01' };
  const history = { monthly: [last], annual: [last] };
  assert.equal(retainInactiveBusinessHistory(history, '2028-12-01'), history);
  const recent = retainInactiveBusinessHistory(history, '2030-01-01');
  assert.deepEqual(recent, { monthly: [], annual: [last], lastStatement: last });
  assert.deepEqual(retainInactiveBusinessHistory(recent, '2058-01-01'), { monthly: [], annual: [], lastStatement: last });
  assert.equal(MONTHLY_HISTORY_LIMIT, 24);
});
