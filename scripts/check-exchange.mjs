// node --import tsx scripts/check-exchange.mjs [seed ...]
// Full calendar, including elections and the civic agenda. No browser storage is touched.
import assert from 'node:assert/strict';
import { latestEconomy, unemploymentRate } from '../src/game/economy/accounts.ts';
import { worldGrowth } from '../src/game/exchange/world.ts';
import { castPlenaryVote, acknowledgeVote } from '../src/game/legislation.ts';
import { simulateSingleDayStep } from '../src/game/simulation.ts';
import { createInitialGameState } from '../src/game/worldData.ts';
import { saveCampaign, loadCampaign } from '../src/utils/storage.ts';

function run(seed) {
  const values = new Map();
  globalThis.window = { localStorage: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }};
  let game = createInitialGameState('playing', seed);
  const started = performance.now();
  let news = 0, events = 0;
  const firstYear = Number(game.currentDate.slice(0, 4));
  for (let i = 0; i < 7450; i++) {
    if (game.civic.plenary.queue.length) game = castPlenaryVote(game, game.civic.plenary.queue[0]);
    if (game.civic.plenary.result) game = acknowledgeVote(game, game.civic.plenary.result.id);
    const day = simulateSingleDayStep(game, 480);
    game = day.nextState;
    news += day.generatedEvents.length;
    events += day.generatedEvents.filter(n => n.id.startsWith('suceso-')).length;
    if (!game.currentDate.endsWith('-01-01')) continue;
    const years = Number(game.currentDate.slice(0, 4)) - firstYear;
    if (![1, 5, 20].includes(years)) continue;
    const n = latestEconomy(game.territorialEconomy).national;
    const h = game.exchange.history.annual.at(-1);
    const firms = Object.values(game.enterprises.companies);
    const elapsed = (performance.now() - started) / 1000;
    assert.equal(h.months, 12);
    assert.ok(Object.values(h).every(v => typeof v === 'string' || Number.isFinite(v)));
    assert.ok(Object.values(game.nations).every(v => Number.isFinite(v.gdp) && v.gdp >= 0));
    assert.ok(h.bedNights >= h.nights && h.spending >= h.foreignSpend);
    const shares = {};
    for (const c of firms) for (const [region, share] of Object.entries(c.shares)) {
      const key = region + '/' + c.activityId;
      shares[key] = (shares[key] ?? 0) + share;
      assert.ok(share >= 0 && shares[key] <= 1 + 1e-8, key);
    }
    const before = performance.now();
    saveCampaign(game);
    const saveMs = performance.now() - before;
    const copy = loadCampaign();
    assert.equal(copy?.currentDate, game.currentDate);
    assert.deepEqual(copy.exchange, JSON.parse(JSON.stringify(game.exchange)));
    assert.deepEqual(copy.enterprises, JSON.parse(JSON.stringify(game.enterprises)));
    console.log(JSON.stringify({ seed, years, elapsed, news, events, bytes: Buffer.byteLength([...values.values()][0]),
      saveMs, loaded: !!copy, pib: n.realGdp, nominal: n.nominalGdp, empleo: n.employed.reduce((a,b) => a+b),
      paro: unemploymentRate(n), visits: h.international, spending: h.spending, exports: h.goodsOut+h.servicesOut,
      imports: h.goodsIn+h.servicesIn, world: worldGrowth(game), ipc: h.inflation, inv: h.public+h.private+h.foreign,
      fdi: h.received, companies: firms.length, opened: firms.filter(c => c.establishment?.opened).length,
      contacts: game.civic.contacts.length }));
    if (years === 20) return;
  }
  throw new Error('El reloj se detuvo antes de completar veinte años');
}

const seeds = process.argv.slice(2).map(Number);
for (const seed of seeds.length ? seeds : [42, 731]) run(seed);
