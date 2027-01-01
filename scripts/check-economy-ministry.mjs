// node --import tsx scripts/check-economy-ministry.mjs [seed] [months] [case ...]
import assert from 'node:assert/strict';
import { advanceEconomyAndConstruction, proposeConstruction } from '../src/game/construction.ts';
import { latestEconomy } from '../src/game/economy/accounts.ts';
import { economicInventory, economicSites } from '../src/game/economy/economicFacilities.ts';
import { economicConditions } from '../src/game/economy/economicServices.ts';
import { setEconomyBudget } from '../src/game/economy/economicBudget.ts';
import { ECONOMY_LAWS } from '../src/game/economy/portfolioCatalog.ts';
import { enactEconomicProgram } from '../src/game/enterprises/programs.ts';
import { featuredCompanies } from '../src/game/enterprises/queries.ts';
import { economicPrograms, nextProgramClose, scopeObservation } from '../src/game/enterprises/selectivePolicy.ts';
import { ownAccountEmployment } from '../src/game/enterprises/selfEmployment.ts';
import { ACTIVITY_BY_ID } from '../src/game/economy/activities.ts';
import { ES } from '../src/game/resources/spainPower.ts';
import { createInitialGameState } from '../src/game/worldData.ts';
import { deserializeCampaign, serializeCampaign } from '../src/utils/storage.ts';

const seed = Number(process.argv[2] ?? 42);
const months = Number(process.argv[3] ?? 48);
assert.ok(Number.isInteger(seed) && Number.isInteger(months) && months >= 1);
const requested = process.argv.slice(4);
const tech = { sector: 'tecnologia' };
const software = { ...tech, activityId: 'software' };
const madrid = { ...software, regionId: ES.madrid };
const setLaw = (state, id, value) => ({ ...state, civic: { ...state.civic,
  enacted: { ...state.civic.enacted, [id]: { lawId: id, value, amended: false } } } });
function authorize(state, instrument, intensity, scope) {
  const next = enactEconomicProgram(state, { instrument, intensity, scope, months: Math.min(120, months) });
  assert.notEqual(next, state, `${instrument}/${scope.activityId ?? scope.sector}`);
  return next;
}
const funding = (state, scope = tech) => authorize(state, 'financiacion-selectiva', 6, scope);
const relief = state => authorize(state, 'exencion-selectiva', 25, tech);
const surcharge = (state, scope = software) => authorize(state, 'recargo-selectivo', 55, scope);
const variants = {
  control: state => state,
  financiacion: state => funding(state),
  exoneracion: relief,
  combinacion: state => relief(funding(state)),
  recargo: state => surcharge(state),
  regional: state => funding(state, madrid),
  coincidencia: state => surcharge(relief(state), madrid),
  hub: state => proposeConstruction(state, { economicSite: 'tecnologia', regionId: madrid.regionId, location: { lon: -3.70, lat: 40.41 } }),
  dotaciones: state => proposeConstruction(proposeConstruction(state, { aggregate: 'parques-tecnologicos', target: 12 }),
    { aggregate: 'centros-digitalizacion', target: 8 }),
  autonomos: state => {
    for (const [id, value] of [[ECONOMY_LAWS.contribution, 21], [ECONOMY_LAWS.entry, 0], [ECONOMY_LAWS.protection, 4], [ECONOMY_LAWS.startup, 4]]) {
      state = setLaw(state, id, value);
    }
    for (const area of ['autonomos', 'autoempleo', 'pequenos', 'continuidad']) state = setEconomyBudget(state, area, 49);
    return proposeConstruction(state, { aggregate: 'centros-apoyo-autonomos', target: 12 });
  },
};

const opened = createInitialGameState('playing', seed);
assert.ok(opened.territorialEconomy.regions[madrid.regionId]);
const authorized = setLaw(setLaw(setLaw(opened, ECONOMY_LAWS.aid, 4), ECONOMY_LAWS.relief, 25), ECONOMY_LAWS.surcharge, 55);
const sum = values => values.reduce((total, value) => total + value, 0);
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
const rounded = value => Math.round(value * 1000) / 1000;
const cases = requested.length ? requested : Object.keys(variants);
for (const name of cases) {
  const start = performance.now();
  let state = variants[name](authorized);
  const totals = { investmentTech: 0, investmentCountry: 0, tax: 0, outlay: 0, aid: 0 };
  let completion;
  for (let month = 1; month <= months; month++) {
    const currentDate = nextProgramClose(state.currentDate);
    state = advanceEconomyAndConstruction({ ...state, currentDate });
    const finance = state.finance.monthly.at(-1), territory = latestEconomy(state.territorialEconomy);
    const trade = state.exchange.history.monthly.at(-1);
    const accounts = state.enterprises.history.monthly.at(-1);
    near(finance.opening + finance.receipts - finance.payments, finance.cash);
    near(finance.cash, state.nations[state.playerNationId].treasury);
    near(sum(Object.values(territory.regions).map(row => row.realGdp)), territory.national.realGdp);
    near(accounts.valueAdded * (1 + state.territorialEconomy.productTaxRate), territory.national.realGdp);
    assert.ok(state.finance.monthly.length <= 24 && state.territorialEconomy.history.monthly.length <= 24 && state.enterprises.history.monthly.length <= 24);
    totals.investmentTech += trade?.sectors?.investment.tecnologia ?? 0;
    totals.investmentCountry += (trade?.foreign ?? 0) + (trade?.private ?? 0) + (trade?.public ?? 0);
    totals.tax += finance.sources.sociedades ?? 0;
    totals.outlay += finance.ministries.economia ?? 0;
    totals.aid += finance.lines['economia/Programas de financiación productiva'] ?? 0;
    if (!completion && economicSites(state).length) completion = month;
    if (month === 12 || month === months) {
      const { national } = territory;
      const businesses = featuredCompanies(state).filter(company => !company.establishment || company.establishment.opened);
      const local = economicConditions(state).strategic('tecnologia', madrid.regionId);
      const saving = serializeCampaign(state);
      if (month === months) {
        const restored = deserializeCampaign(saving);
        assert.deepEqual(economicPrograms(restored), economicPrograms(state));
        assert.equal(restored.finance.current.cash, state.finance.current.cash);
      }
      console.log(JSON.stringify({ seed, name, month, elapsed: rounded((performance.now() - start) / 1000),
        tech: rounded(national.sectors.tecnologia.realValueAdded), techEmployment: national.sectors.tecnologia.employed,
        software: rounded(scopeObservation(state, software).valueAdded), madrid: rounded(scopeObservation(state, madrid).valueAdded),
        gdp: rounded(national.realGdp), employed: sum(national.employed), self: ownAccountEmployment(state), companies: businesses.length,
        techFeatured: businesses.filter(company => ACTIVITY_BY_ID[company.activityId].sector === 'tecnologia').length,
        foreign: businesses.filter(company => company.establishment?.opened).length,
        ...Object.fromEntries(Object.entries(totals).map(([k, value]) => [k, rounded(value)])),
        endTax: rounded(finance.sources.sociedades ?? 0), cash: rounded(finance.cash), completion, hubActivity: rounded(local.local),
        inventory: sum(Object.values(economicInventory(state)).flatMap(Object.values)), bytes: Buffer.byteLength(saving),
        history: [state.finance.monthly.length, state.finance.annual.length],
      }));
    }
  }
}
