import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction, aggregateConstructionPosition, evaluateConstruction, proposeConstruction } from '../construction';
import { companyTaxProjection } from '../enterprises/model';
import { enactEconomicProgram, programForProjection, PROGRAM_ACCOUNT, quoteEconomicProgram, stopEconomicProgram } from '../enterprises/programs';
import type { EconomicProgramRequest } from '../enterprises/programTypes';
import { businessTerritory } from '../enterprises/queries';
import { economicPrograms, nextProgramClose, policyForClose, programStatus } from '../enterprises/selectivePolicy';
import { ownAccountEmployment } from '../enterprises/selfEmployment';
import { householdAccounts, ordinaryReceipts } from '../finance/taxes';
import { post } from '../finance/ledger';
import { proposeBill } from '../legislation';
import { newsReferenceDestination } from '../navigation';
import { ES } from '../resources/spainPower';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import { authorizeReinforcement } from '../territory/decisions';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { latestEconomy } from './accounts';
import { ACTIVITIES } from './activities';
import { economicBriefing } from './economicAdvice';
import { setEconomyBudget } from './economicBudget';
import { economicConditions, economicServiceLevel } from './economicServices';
import { economicInventory, economicSites } from './economicFacilities';
import { ECONOMY_LAWS } from './portfolioCatalog';

const start = (seed = 42) => createInitialGameState('playing', seed);
const month = (state: GameState) => advanceEconomyAndConstruction({ ...state, currentDate: nextProgramClose(state.currentDate) });
const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8 * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
const fund: EconomicProgramRequest = { instrument: 'financiacion-selectiva', scope: { sector: 'tecnologia' }, intensity: 4, months: 3 };
const law = (state: GameState, id: string, value: number): GameState => ({ ...state, civic: { ...state.civic,
  enacted: { ...state.civic.enacted, [id]: { lawId: id, value, amended: false } } } });

test('economía usa las cuentas y las 112 actividades existentes, con ocupación autónoma incluida en el empleo', () => {
  const state = start();
  assert.equal(ACTIVITIES.length, 112);
  assert.deepEqual(['agricultura', 'industria', 'tecnologia', 'servicios', 'energia', 'construccion']
    .map(sector => ACTIVITIES.filter(item => item.sector === sector).length), [21, 27, 16, 27, 14, 7]);
  const { national, regions } = latestEconomy(state.territorialEconomy!);
  const reference = businessTerritory(state);
  close(reference.valueAdded, national.realGdp / (1 + state.territorialEconomy!.productTaxRate));
  assert.equal(reference.employment, national.employed.reduce((a, b) => a + b, 0));
  const self = ownAccountEmployment(state);
  assert.ok(self > 0 && self < reference.employment);
  assert.equal(self, Object.keys(regions).reduce((sum, id) => sum + ownAccountEmployment(state, id), 0));
  const base = householdAccounts(state);
  const contributions = ordinaryReceipts(state, base).filter(row => row.item.startsWith('cotizacion-'));
  close(contributions.reduce((sum, row) => sum + row.amount, 0), base.covered * .365);
  close(ordinaryReceipts(law(state, ECONOMY_LAWS.contribution, 20), base).find(row => row.item === ECONOMY_LAWS.contribution)!.amount, base.ownCovered * .20);
});

test('la financiación reserva, liquida en la región, se suspende, se modifica y devuelve el sobrante', () => {
  const state = start();
  const request = { ...fund, scope: { sector: 'tecnologia', activityId: 'software', regionId: ES.madrid } as const };
  assert.ok(quoteEconomicProgram(state, { ...request, intensity: 6 }).error);
  const quote = quoteEconomicProgram(state, request);
  assert.equal(quote.error, undefined);
  const funded = enactEconomicProgram(state, request);
  const program = economicPrograms(funded)[0];
  assert.equal(programStatus(funded, program), 'Previsto');
  close(funded.nations[state.playerNationId].treasury, state.nations[state.playerNationId].treasury - quote.reserve);
  assert.equal(enactEconomicProgram(funded, request), funded);
  const cleared = month(funded);
  const active = economicPrograms(cleared)[0];
  assert.equal(programStatus(cleared, active), 'Vigente');
  assert.ok(active.delivered! > 0);
  const settled = cleared.finance!.entries.filter(item => item.ref === active.id && item.kind === 'ejecución');
  assert.ok(settled.length && settled.every(item => item.region === ES.madrid && item.ministry === 'economia' && item.cash === 0));
  close(settled.reduce((sum, item) => sum + item.amount, 0), active.delivered!);
  close(cleared.finance!.monthly.at(-1)!.lines[`economia/${PROGRAM_ACCOUNT}`], active.delivered!);
  assert.ok(cleared.enterprises!.investment[ES.madrid].software.capacity > 0);
  const paused = stopEconomicProgram(cleared, active.id, true);
  close(paused.nations[state.playerNationId].treasury, cleared.nations[state.playerNationId].treasury + active.remaining);
  assert.equal(programStatus(paused, economicPrograms(paused)[0]), 'Suspendido');
  const complete = month(enactEconomicProgram(paused, { ...request, months: 1 }, active.id));
  const final = economicPrograms(complete)[0];
  assert.equal(final.id, active.id);
  assert.equal(final.remaining, 0);
  assert.ok(final.delivered! > active.delivered!);
  assert.equal(programStatus(complete, final), 'Finalizado');
  assert.equal(complete.newsFeed.filter(item => item.id.endsWith('-ejecución') && item.id.includes(final.id)).length, 1);
  assert.ok(final.outcome);
});

test('los programas indefinidos financian solo el mes y la cancelación conserva lo ya ejecutado', () => {
  const state = start(731);
  const approved = enactEconomicProgram(state, { ...fund, months: 0 });
  assert.equal(approved.nations[approved.playerNationId].treasury, state.nations[state.playerNationId].treasury);
  const settled = month(approved);
  const program = economicPrograms(settled)[0];
  assert.ok(program.delivered! > 0 && program.remaining === 0);
  const entries = settled.finance!.entries.filter(row => row.ref === program.id);
  close(-entries.reduce((sum, row) => sum + row.cash, 0), program.delivered!);
  const cancelled = month(stopEconomicProgram(settled, program.id, false));
  assert.equal(economicPrograms(cancelled)[0].delivered, program.delivered);
});

test('una financiación sin caja puede quedar aprobada sin generar pagos ni resultados ficticios', () => {
  const state = start();
  const exhausted = post(state, [{ kind: 'gasto', item: 'Prueba de liquidez', amount: state.nations[state.playerNationId].treasury }]);
  const approved = enactEconomicProgram(exhausted, { ...fund, months: 0 });
  const settled = month(approved);
  const program = economicPrograms(settled)[0];
  assert.equal(program.delivered, 0);
  assert.equal(program.remaining, 0);
  assert.equal(program.firstExecuted, undefined);
  assert.equal(settled.finance!.entries.some(row => row.ref === program.id && row.kind === 'ejecución'), false);
});

test('la autoridad fiscal comparte las leyes de Hacienda y la disposición más específica prevalece', () => {
  const state = start();
  const relief: EconomicProgramRequest = { instrument: 'exencion-selectiva', scope: { sector: 'tecnologia' }, months: 2, intensity: 25 };
  assert.equal(enactEconomicProgram(state, relief), state);
  assert.equal(proposeBill(state, ECONOMY_LAWS.relief, 25).civic.bills.at(-1)?.lawId, ECONOMY_LAWS.relief);
  const authorized = law(law(state, ECONOMY_LAWS.relief, 25), ECONOMY_LAWS.surcharge, 55);
  assert.ok(companyTaxProjection(authorized, programForProjection(authorized, relief))! < companyTaxProjection(authorized)!);
  const broad = enactEconomicProgram(authorized, relief);
  const overlap = enactEconomicProgram(broad, { ...relief, instrument: 'recargo-selectivo', intensity: 55,
    scope: { sector: 'tecnologia', activityId: 'software', regionId: ES.madrid }, months: 1 });
  const rules = policyForClose(overlap, nextProgramClose(state.currentDate));
  assert.equal(rules.fiscal(ES.madrid, 'software')!.instrument, 'recargo-selectivo');
  assert.equal(rules.points(rules.fiscal(ES.madrid, 'software')!), -55);
  assert.equal(rules.points(rules.fiscal(ES.cataluna, 'software')!), 25);
  const [reference, exempted, mixed] = [authorized, broad, overlap].map(month);
  const getTax = (s: GameState) => s.finance!.monthly.at(-1)!.sources.sociedades;
  assert.ok(getTax(exempted) < getTax(reference));
  assert.ok(getTax(mixed) > getTax(exempted));
  assert.equal(policyForClose(mixed, nextProgramClose(mixed.currentDate)).fiscal(ES.madrid, 'software')?.instrument, 'exencion-selectiva');
});

test('obras, dotaciones, presupuesto local y mantenimiento se concilian con los motores comunes', () => {
  let state = start();
  const site = { economicSite: 'tecnologia', regionId: ES.madrid, location: { lon: -3.70, lat: 40.41 } } as const;
  assert.equal(evaluateConstruction(state, site).project?.ministry, 'economia');
  state = proposeConstruction(state, site);
  assert.equal(proposeConstruction(state, site), state);
  state = proposeConstruction(state, { aggregate: 'centros-digitalizacion', target: 8 });
  assert.equal(aggregateConstructionPosition(state, 'centros-digitalizacion').committed, 8);
  const expanded = state.construction!.projects.find(project => project.ministry === 'economia' && project.aggregate);
  assert.ok(expanded?.ministry === 'economia' && expanded.aggregate && expanded.aggregate.allocations.length > 1);
  state = setEconomyBudget(state, 'innovacion', 29);
  state = authorizeReinforcement(state, { service: 'economia/innovacion', regionId: ES.madrid, intensity: 'alta', mode: 'adicional', months: 6 });
  state = month(state);
  assert.ok(economicServiceLevel(state, 'innovacion', ES.madrid) > economicServiceLevel(state, 'innovacion'));
  assert.ok(state.finance!.entries.some(row => row.ministry === 'economia' && row.region === ES.madrid && row.territorialPurchase === 'adicional' && row.cash < 0));
  assert.equal(economicConditions(state).strategic('tecnologia', ES.madrid).local, 0);
  for (let i = 0; i < 36 && !economicSites(state).length; i++) state = month(state);
  assert.equal(economicSites(state).length, 1);
  assert.equal(Object.values(economicInventory(state)).reduce((count, row) => count + (row['centros-digitalizacion'] ?? 0), 0), 8);
  const restored = deserializeCampaign(serializeCampaign(state));
  assert.equal(JSON.stringify(economicSites(restored)), JSON.stringify(economicSites(state)));
  assert.ok(economicConditions(state).strategic('tecnologia', ES.madrid).local > 0);
  assert.ok(economicConditions(state).strategic('tecnologia', ES.cataluna).elsewhere > 0);
  const last = state.finance!.monthly.at(-1)!;
  close(last.opening + last.receipts - last.payments, last.cash);
});

test('los dos relojes y un guardado aplican la misma política, con consejos independientes del titular', () => {
  const state = enactEconomicProgram(start(), fund);
  const program = economicPrograms(state)[0];
  const restored = deserializeCampaign(serializeCampaign(state));
  assert.deepEqual(economicPrograms(restored), economicPrograms(state));
  assert.ok(newsReferenceDestination(restored, { kind: 'ministry-tab', id: `economia/politica-economica/${program.id}` }));
  const to = addMonths(state.currentDate, 1);
  let normal = restored, fast = state;
  for (let step = 0; step < 100 && normal.currentDate < to; step++) normal = advanceRealTimeMinutes(normal, 1440).nextState;
  for (let step = 0; step < 100 && fast.currentDate < to; step++) fast = advanceFastForwardTick(fast, to, 'month').nextState;
  assert.equal(normal.currentDate, to);
  assert.equal(fast.currentDate, to);
  assert.deepEqual(economicPrograms(fast), economicPrograms(normal));
  const minister = fast.civic.cabinet.economia;
  const withCompetence = (competence: number) => ({ ...fast, civic: { ...fast.civic,
    contacts: fast.civic.contacts.map(person => person.id === minister ? { ...person, competence } : person) } });
  assert.deepEqual(economicBriefing(withCompetence(1)), economicBriefing(withCompetence(100)));
});
