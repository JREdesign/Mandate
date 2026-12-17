// node --import tsx scripts/check-territory.mjs [seed] [años]
import assert from 'node:assert/strict';
import { aggregateConstructionPosition, proposeConstruction } from '../src/game/construction.ts';
import { interiorCut } from '../src/game/interior/model.ts';
import { justiceCut } from '../src/game/justice/model.ts';
import { acknowledgeVote, castPlenaryVote } from '../src/game/legislation.ts';
import { sum } from '../src/game/policies.ts';
import { simulateSingleDayStep } from '../src/game/simulation.ts';
import { ANNUAL_HISTORY_LIMIT, MONTHLY_HISTORY_LIMIT } from '../src/game/statisticalHistory.ts';
import { authorizeReinforcement, setTerritorialPriority } from '../src/game/territory/decisions.ts';
import { territorialServiceIds } from '../src/game/territory/orders.ts';
import { monthlyTransferShare } from '../src/game/territory/roster.ts';
import { createInitialGameState } from '../src/game/worldData.ts';
import { deserializeCampaign, serializeCampaign } from '../src/utils/storage.ts';

const seed = Number(process.argv[2] ?? 42);
const years = Number(process.argv[3] ?? 30);
assert.ok(Number.isInteger(seed) && Number.isInteger(years) && years > 0);
const regionId = 'ES-ANDALUCIA';
let state = createInitialGameState('playing', seed);
const first = Number(state.currentDate.slice(0, 4));
const target = (first + years) + '-01-01';
const milestones = new Set([5, 10, 30, years]);
for (const [service, mode, months] of [
  ['transporte/conservacion-viaria', 'adicional', 0],
  ['interior/publica', 'redistribucion', 0],
  ['justicia/tribunales', 'adicional', 12],
]) {
  state = setTerritorialPriority(state, { service, regionId }, 'muy prioritaria');
  state = authorizeReinforcement(state, { service, regionId, mode, months, intensity: 'alta' });
}
assert.equal(state.territorialManagement.reinforcements.length, 3);
const size = (obj) => Buffer.byteLength(JSON.stringify(obj));
const openingSize = size(state.territorialManagement);
const local = aggregateConstructionPosition(state, 'juzgados', undefined, regionId);
state = proposeConstruction(state, { aggregate: 'juzgados', regionId, target: local.target + 1 });
const projectId = state.construction.projects.at(-1).id;
const started = performance.now();

const counts = s => [
  Object.values(s.interior.regions).map(row => row.officers),
  Object.values(s.justice.regions).map(row => row.judges),
];
let before = counts(state);
const jobs = closing => [closing.interior.staffing, closing.justice.staffing];
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
let maxEntries = 0, maxLocalBytes = 0;
for (let day = 0; day < years * 366 && state.currentDate < target; day++) {
  if (state.civic.plenary.queue.length) state = castPlenaryVote(state, state.civic.plenary.queue[0]);
  if (state.civic.plenary.result) state = acknowledgeVote(state, state.civic.plenary.result.id);
  state = simulateSingleDayStep(state, 480).nextState;
  if (!state.currentDate.endsWith('-01')) continue;
  const { finance, interior, justice, transport, territorialManagement: management } = state;
  const period = finance.monthly.at(-1);
  near(period.opening + period.receipts - period.payments, period.cash);
  const fiscalEntries = finance.entries.filter(row => row.territorialPurchase && row.date === state.currentDate);
  assert.ok(fiscalEntries.filter(row => row.kind === 'gasto').every(row => row.region && row.amount > 0));
  assert.ok(finance.pending.every(row => row.territorialPurchase !== 'adicional'));
  assert.ok(fiscalEntries.length <= 3 * territorialServiceIds.length * Object.keys(state.territorialEconomy.regions).length);
  assert.ok(management.reinforcements.length <= (state.currentDate >= '2028-02-01' ? 2 : 3));
  assert.ok(size(management) <= openingSize);
  assert.equal(sum(counts(state)[0]), interior.officers);
  assert.equal(sum(counts(state)[1]), justiceCut(state).judges);
  assert.ok(interiorCut(state).security.coverage >= 0);
  const after = counts(state);
  if (before[0].length && before[1].length) jobs(state).forEach(({ entry, exit }, i) => {
    assert.equal(sum(after[i]), sum(before[i]) + entry - exit);
    assert.ok(sum(after[i].map((n, k) => Math.max(0, n - before[i][k]))) <= entry + Math.max(1, Math.floor(sum(after[i]) * monthlyTransferShare)));
  });
  before = after;
  for (const stats of [finance, interior, justice, transport]) {
    assert.ok(stats.monthly.length <= MONTHLY_HISTORY_LIMIT);
    assert.ok(stats.annual.length <= ANNUAL_HISTORY_LIMIT);
  }
  maxEntries = Math.max(maxEntries, finance.entries.filter(row => row.territorialPurchase).length);
  maxLocalBytes = Math.max(maxLocalBytes, size([management, interior.localDelivery ?? null, justice.localDelivery ?? null, transport.regionalCondition ?? null]));
  if (!state.currentDate.endsWith('-01-01') || !milestones.has(Number(state.currentDate.slice(0, 4)) - first)) continue;
  const raw = serializeCampaign(state);
  const restored = deserializeCampaign(raw);
  assert.deepEqual(restored.territorialManagement, management);
  assert.deepEqual(restored.interior.localDelivery, interior.localDelivery);
  assert.deepEqual(restored.justice.localDelivery, justice.localDelivery);
  assert.deepEqual(restored.transport.regionalCondition, transport.regionalCondition);
  assert.ok(state.construction.projects.find(project => project.id === projectId)?.status === 'finalizado');
  console.log(JSON.stringify({ seed, years: Number(state.currentDate.slice(0, 4)) - first, date: state.currentDate,
    seconds: Number(((performance.now() - started) / 1000).toFixed(2)), saveBytes: Buffer.byteLength(raw),
    maxEntries, maxLocalBytes, officers: interior.officers, judges: justiceCut(state).judges,
    cash: period.cash, ordinaryMonths: finance.monthly.length, annualCuts: finance.annual.length }));
}
assert.equal(state.currentDate, target);
