// node --import tsx scripts/check-exchange.mjs [seed ...]
// Full calendar, including elections and the civic agenda. No browser storage is touched.
import { crewPool } from '../src/game/constructionWork.ts';
import { latestResources } from '../src/game/resources/history.ts';
import assert from 'node:assert/strict';
import { latestEconomy, unemploymentRate } from '../src/game/economy/accounts.ts';
import { worldGrowth } from '../src/game/exchange/world.ts';
import { castPlenaryVote, acknowledgeVote } from '../src/game/legislation.ts';
import { simulateSingleDayStep } from '../src/game/simulation.ts';
import { createInitialGameState } from '../src/game/worldData.ts';
import { saveCampaign, loadCampaign } from '../src/utils/storage.ts';

const horizon = Number(process.env.MANDATE_YEARS ?? 30);
const sum = numbers => numbers.reduce((a,b)=>a+b,0);
function run(seed) {
  const values = new Map();
  globalThis.window = { localStorage: {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }};
  let game = createInitialGameState('playing', seed);
  const started = performance.now();
  let news = 0, events = 0, occupied = 0, simultaneous = 0;
  const titles = new Map(), incidents = new Set();
  const firstYear = Number(game.currentDate.slice(0, 4));
  for (let i = 0; i <= horizon * 366; i++) {
    if (game.civic.plenary.queue.length) game = castPlenaryVote(game, game.civic.plenary.queue[0]);
    if (game.civic.plenary.result) game = acknowledgeVote(game, game.civic.plenary.result.id);
    const day = simulateSingleDayStep(game, 480);
    game = day.nextState;
    news += day.generatedEvents.length;
    events += day.generatedEvents.filter(n => n.id.startsWith('suceso-')).length;
    for (const story of day.generatedEvents) {
      titles.set(story.headline,(titles.get(story.headline)??0)+1);
      if (story.id.startsWith('suceso-')) incidents.add(story.headline);
    }
    if (game.currentDate.endsWith('-01') && Object.values(game.enterprises.companies).some(c=>
      c.establishment && !c.establishment.opened && c.status!=='cerrada')) occupied++;
    if(game.currentDate.endsWith('-01')) simultaneous=Math.max(simultaneous,Object.values(game.enterprises.companies).filter(c=>
      c.establishment && !c.establishment.opened && c.status!=='cerrada').length);
    if (!game.currentDate.endsWith('-01-01')) continue;
    const years = Number(game.currentDate.slice(0, 4)) - firstYear;
    if (![1, 5, 10, 20, 30, horizon].includes(years)) continue;
    const n = latestEconomy(game.territorialEconomy).national;
    const h = game.exchange.history.annual.at(-1);
    const firms = Object.values(game.enterprises.companies);
    const elapsed = (performance.now() - started) / 1000;
    assert.equal(h.months, 12);
    const finite = value => typeof value === 'string' || (typeof value === 'object' && value !== null ?
      Object.values(value).every(finite) : Number.isFinite(value));
    assert.ok(finite(h) && finite(n));
    const regions=Object.values(game.territorialEconomy.regions);
    const age=key=>sum(regions.map(r=>r.population[key]));
    const b=game.enterprises.history.annual.at(-1);
    const physical=latestResources(game.territorialEconomy.resources);
    const people=game.territorialEconomy.history.annual.at(-1).national.flows;
    assert.equal(people.internalArrivals,people.internalDepartures);
    assert.ok(n.active.every((a,k)=>a>=n.employed[k] && n.employed[k]>=0));
    const prior=game.territorialEconomy.history.annual.at(-2)?.national??game.territorialEconomy.history.initial.national;
    assert.equal(n.population,prior.population+people.births-people.deaths+people.immigration-people.emigration);
    for(const r of regions) assert.ok(sum(r.active)<=r.population.adults+r.population.seniors);
    assert.ok(game.exchange.history.monthly.length<=24);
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
    assert.deepEqual(copy.initiatives, JSON.parse(JSON.stringify(game.initiatives)));
    const realInvestment=(h.public+h.private+h.foreign)/game.territorialEconomy.priceIndex;
    const prices=game.territorialEconomy.priceIndex;
    const host=game.nations[game.playerNationId];
    console.log(JSON.stringify({ simultaneous,stability:host.stability,role:game.politics.playerRole,prices,
      top:[...titles.entries()].sort((a,b)=>b[1]-a[1]).slice(0,3),
      realExports:h.sectors.exports.tecnologia/prices,industrialExports:h.sectors.exports.industria/prices,
      exits:Object.fromEntries([...new Set(firms.map(c=>c.establishment?.reason).filter(Boolean))].map(reason=>
        [reason,firms.filter(c=>c.establishment?.reason===reason).length])),
      status:firms.filter(c=>c.status!=='cerrada').length,
      productive:firms.filter(c=>c.status==='activa').length,available:firms.filter(c=>c.establishment?.stage==='operativa').length,
      population:n.population,adults:age('adults'),seniors:age('seniors'),children:age('children'),
      active:sum(n.active),vacancies:n.vacancies,unemployed:n.active.map((a,i)=>a-n.employed[i]),people,
      businessAssets:b.assets,debt:b.debt,profit:b.profit,realInvestment,
      capacity:b.capacity,tech:n.sectors.tecnologia.realValueAdded,industry:n.sectors.industria.realValueAdded,
      crews:sum(regions.map(r=>sum(crewPool(game,r.id)))),construction:n.sectors.construccion.employed,
      power:physical.power.served,gas:physical.materials.gas.served,shortage:physical.power.deficit,
      stock:sum(Object.values(game.territorialEconomy.resources.reserves).map(v=>Number(v>0))),
      popularity:game.leader.popularity,initiatives:game.initiatives.entries.length,unique:titles.size,
      uniqueIncidents:incidents.size,maxRepeat:Math.max(...titles.values()),occupied,projects:firms.filter(c=>c.establishment).length,
      heap:process.memoryUsage().heapUsed,peakRSS:process.resourceUsage().maxRSS*1024,
      seed, years, elapsed, news, events, bytes: Buffer.byteLength([...values.values()][0]),
      saveMs, loaded: !!copy, pib: n.realGdp, nominal: n.nominalGdp, empleo: n.employed.reduce((a,b) => a+b),
      paro: unemploymentRate(n), visits: h.international, spending: h.spending, exports: h.goodsOut+h.servicesOut,
      imports: h.goodsIn+h.servicesIn, world: worldGrowth(game), ipc: h.inflation, inv: h.public+h.private+h.foreign,
      fdi: h.received, companies: firms.length, opened: firms.filter(c => c.establishment?.opened).length,
      contacts: game.civic.contacts.length }));
    if (years === horizon) return;
  }
  throw new Error('El reloj se detuvo antes de completar el recorrido');
}

const seeds = process.argv.slice(2).map(Number);
for (const seed of seeds.length ? seeds : [42, 731]) run(seed);
