// node --import tsx scripts/check-history.mjs [seed] [years]
import assert from 'node:assert/strict';
import { proposeConstruction } from '../src/game/construction.ts';
import { latestEconomy, unemploymentRate } from '../src/game/economy/accounts.ts';
import { creditors } from '../src/game/finance/debt.ts';
import { principal, total } from '../src/game/finance/ledger.ts';
import { acknowledgeVote, castPlenaryVote } from '../src/game/legislation.ts';
import { simulateSingleDayStep } from '../src/game/simulation.ts';
import { ANNUAL_HISTORY_LIMIT, MONTHLY_HISTORY_LIMIT, yearAtClose, yearFromStart, yearInDate } from '../src/game/statisticalHistory.ts';
import { createInitialGameState } from '../src/game/worldData.ts';
import { loadCampaign, saveCampaign } from '../src/utils/storage.ts';

const seed = Number(process.argv[2] ?? 42);
const horizon = Number(process.argv[3] ?? 50);
assert.ok(Number.isInteger(seed) && Number.isInteger(horizon) && horizon >= 1);
const checkpoints = new Set([1, 10, 20, 30, 31, 50, 100, horizon]);
const memory = new Map();
globalThis.window = { localStorage: {
  getItem: key => memory.get(key) ?? null,
  setItem: (key, value) => memory.set(key, value),
} };
const bytes = value => value === undefined ? 0 : Buffer.byteLength(JSON.stringify(value));
const close = (a, b) => assert.ok(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
const compact = value => JSON.parse(JSON.stringify(value));

let state = proposeConstruction(createInitialGameState('playing', seed), {
  kind: 'fotovoltaica', capacity: 200, regionId: 'ES-ANDALUCIA', location: { lon: -5.7, lat: 37.4 },
});
const firstProject = state.construction?.projects[0]?.id;
assert.ok(firstProject, 'La obra inicial debe quedar autorizada.');
const openingYear = Number(state.currentDate.slice(0, 4));
const initial = state.territorialEconomy.history.initial;
const initialResources = state.territorialEconomy.resources.history.initial;
let cash = state.finance.current.cash;
let debt = state.finance.current.debt;
const started = performance.now();

function countHistories(state, companyHistories) {
  const { territorialEconomy, exchange, enterprises, finance, construction, civic } = state;
  const { resources } = territorialEconomy;
  const closingYear = Number(state.currentDate.slice(0, 4));
  const stats = {};
  const register = (key, history, getYear) => {
    assert.ok(history.monthly.length <= MONTHLY_HISTORY_LIMIT, key);
    assert.ok(history.annual.length <= ANNUAL_HISTORY_LIMIT, key);
    for (const row of history.annual)
      assert.ok(getYear(row) >= closingYear - ANNUAL_HISTORY_LIMIT && getYear(row) < closingYear, key);
    stats[key] = [history.monthly.length, history.annual.length];
  };
  register('economy', territorialEconomy.history, yearAtClose);
  register('resources', resources.history, yearFromStart);
  register('exchange', exchange.history, yearInDate);
  register('business', enterprises.history, yearAtClose);
  register('finance', finance, yearInDate);
  register('works', { monthly: [], annual: construction.annual ?? [] }, yearAtClose);
  for (const [region, history] of Object.entries(enterprises.regionalHistory ?? {}))
    register('region:' + region, history, yearAtClose);
  for (const [id, history] of companyHistories) register('company:' + id, history, yearAtClose);
  assert.ok(civic.ideology.history.length <= 1 + MONTHLY_HISTORY_LIMIT);
  assert.equal(territorialEconomy.history.initial, initial);
  assert.equal(resources.history.initial, initialResources);
  const sum = (prefix, i) => Object.entries(stats).filter(([id]) => id.startsWith(prefix)).reduce((count, [, row]) => count + row[i], 0);
  return {
    ...Object.fromEntries(Object.entries(stats).filter(([id]) => !id.includes(':'))),
    regionalBusiness: [sum('region:', 0), sum('region:', 1)],
    companies: [sum('company:', 0), sum('company:', 1)],
    ideology: civic.ideology.history.length - 1,
    lastStatements: companyHistories.filter(([, history]) => history.lastStatement).length,
    treasuryEntries: finance.entries.length,
    treasuryMilestones: finance.archive.length,
    debtPayments: finance.debts.reduce((count, debt) => count + debt.history.length, 0),
  };
}

function checkReferences(state) {
  const people = new Set(state.civic.contacts.map(person => person.id));
  const debts = new Set(state.finance.debts.map(item => item.id));
  for (const term of [...state.constitution.governmentTerms, ...state.constitution.pastHeadsOfState])
    assert.ok(people.has(term.personId), term.personId);
  for (const debt of state.finance.debts) {
    assert.ok(creditors[debt.creditor], debt.creditor);
    for (const payment of debt.history)
      assert.ok(yearInDate(payment) >= Number(state.currentDate.slice(0, 4)) - ANNUAL_HISTORY_LIMIT, debt.id);
  }
  for (const entry of [...state.finance.entries, ...state.finance.archive]) {
    if (entry.kind === 'emisión' || entry.kind === 'principal') assert.ok(debts.has(entry.ref), entry.ref);
  }
  for (const project of state.construction.projects)
    assert.ok(state.territorialEconomy.regions[project.regionId] || project.sponsorCompanyId, project.id);
}

function report(years) {
  const { territorialEconomy, exchange, enterprises, finance } = state;
  const { resources, ...economy } = territorialEconomy;
  const firms = Object.values(enterprises.companies);
  const books = countHistories(state, firms.map(firm => [firm.id, firm.history]));
  const national = latestEconomy(economy).national;
  const energy = resources.history.annual.at(-1);
  const year = finance.annual.at(-1);
  assert.equal(year.months, 12);
  close(year.cash, year.opening + year.receipts - year.payments);
  checkReferences(state);
  assert.ok(state.construction.projects.some(project => project.id === firstProject));
  const elapsed = performance.now() - started;
  const ram = process.memoryUsage();
  const rawByModule = {
    economy: bytes(economy), resources: bytes(resources), enterprises: bytes(enterprises), exchange: bytes(exchange),
    finance: bytes(finance), civic: bytes(state.civic), territory: bytes(state.regionControllers), construction: bytes(state.construction),
    government: bytes([state.politics, state.constitution]), press: bytes(state.newsFeed), nations: bytes(state.nations),
    agenda: bytes(state.agenda), initiatives: bytes(state.initiatives),
  };
  const saveStarted = performance.now();
  assert.equal(saveCampaign(state), 'saved');
  const saveMs = performance.now() - saveStarted;
  const loadStarted = performance.now();
  const restored = loadCampaign();
  const loadMs = performance.now() - loadStarted;
  assert.equal(restored?.currentDate, state.currentDate);
  for (const key of ['finance', 'enterprises', 'exchange', 'territorialEconomy', 'construction', 'constitution', 'regionControllers']) {
    assert.deepEqual(restored[key], compact(state[key]), key);
  }
  checkReferences(restored);
  const population = national.population;
  const metrics = {
    population, gdp: national.realGdp, nominal: national.nominalGdp, jobs: national.employed.reduce((a, b) => a + b, 0),
    unemployment: unemploymentRate(national), prices: economy.priceIndex, generated: energy.power.production,
    cash: year.cash, fiscalBalance: year.balance, debt: year.debt, debtRatio: state.nations[state.playerNationId].debtRatio,
    overdue: year.arrears + year.overdue,
  };
  for (const [name, value] of Object.entries(metrics)) assert.ok(Number.isFinite(value), name);
  console.log(JSON.stringify({ seed, years, date: state.currentDate, seconds: elapsed / 1000, saveMs, loadMs,
    bytes: Buffer.byteLength([...memory.values()][0]), rawBytes: bytes(state), rawByModule, books,
    heap: ram.heapUsed, rss: ram.rss, peakRssKiB: process.resourceUsage().maxRSS,
    firms: firms.length, activeFirms: firms.filter(firm => firm.status !== 'cerrada').length,
    projects: state.construction.projects.length, debts: finance.debts.length, ...metrics }));
}

const target = (openingYear + horizon) + '-01-01';
for (let day = 0; day < horizon * 366 && state.currentDate < target; day++) {
  if (state.civic.plenary.queue.length) state = castPlenaryVote(state, state.civic.plenary.queue[0]);
  if (state.civic.plenary.result) state = acknowledgeVote(state, state.civic.plenary.result.id);
  state = simulateSingleDayStep(state, 480).nextState;
  if (!state.currentDate.endsWith('-01')) continue;
  const f = state.finance;
  const month = f.monthly.at(-1);
  close(cash, month.opening);
  close(month.cash, cash + month.receipts - month.payments);
  close(month.debt, debt + month.issued - month.repaid);
  close(month.debt, principal(f.debts));
  close(month.income, total(month.sources));
  close(month.expense, total(month.ministries));
  close(month.balance, month.income - month.expense);
  assert.ok(month.cash >= 0 && month.debt >= 0);
  cash = month.cash;
  debt = month.debt;
  if (!state.currentDate.endsWith('-01-01')) continue;
  const years = Number(state.currentDate.slice(0, 4)) - openingYear;
  if (checkpoints.has(years)) report(years);
}
assert.equal(state.currentDate, target);
