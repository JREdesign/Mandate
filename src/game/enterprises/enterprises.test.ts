import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays, addMonths } from '../calendar';
import { advanceEconomyAndConstruction, proposeConstruction } from '../construction';
import { latestEconomy } from '../economy/accounts';
import { count } from '../economy/labor';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { calibrateEconomicOpening } from '../economy/opening';
import { startExchange } from '../exchange/world';
import { advanceInitiatives } from '../initiatives';
import { startInterior } from '../interior/model';
import { acknowledgeVote, advanceCivicDay, castPlenaryVote, proposeBill } from '../legislation';
import { newsReferenceDestination } from '../navigation';
import { organizationById } from '../organizations';
import { appointmentPost, appointToVacancy, canDismiss, dismissContact } from '../personnel';
import { resolveRepercussions } from '../repercussions';
import { ES } from '../resources/spainPower';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { saveCampaign, loadCampaign } from '../../utils/storage';
import { retainInactiveBusinessHistory } from './accounts';
import { initializeEnterprises } from './initialize';
import { cancelBusinessMeasure, enactBusinessIntervention, evaluateBusinessIntervention } from './interventions';
import { planBusinessMonth } from './investment';
import { developSectorUnions, promoteBusinesses } from './lifecycle';
import { RELIEF_LAW } from './model';
import { businessTerritory, companyDirector, companyFigures, companyPost, featuredCompanies, latestCompanyStatement, underPublicControl } from './queries';
import { BUSINESS_RULES, privateFramework } from './rules';

const start = () => createInitialGameState('playing', 42);
const month = (state: GameState) => advanceEconomyAndConstruction({ ...state, currentDate: addMonths(state.currentDate, 1) });
const months = (state: GameState, number: number) => {
  for (let elapsed = 0; elapsed < number; elapsed++) state = month(state);
  return state;
};
const current = (state: GameState, id: string) => state.enterprises!.companies[id];
const company = (id: string) => ({ companyId: id });
const close = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-8, actual + ' ≠ ' + expected);

test('A · Spanish companies use existing VAB and employment with unique identities and real entities', t => {
  const state = start();
  const raw = calibrateEconomicOpening(startInterior(startExchange(createInitialGameState('title', 42))));
  const economy = latestEconomy(state.territorialEconomy!);
  const ledger = businessTerritory(state);
  assert.deepEqual(state.territorialEconomy, raw.territorialEconomy);
  close(ledger.valueAdded, economy.national.realGdp / (1 + state.territorialEconomy!.productTaxRate));
  assert.equal(ledger.employment, count(economy.national.employed));
  const featured = featuredCompanies(state);
  assert.equal(featured.length, 15);
  assert.equal(new Set(featured.map(item => item.activityId)).size, 15);
  assert.equal(new Set(featured.map(item => companyDirector(state, item)?.id)).size, 15);
  for (const item of featured) {
    assert.ok(ACTIVITY_BY_ID[item.activityId] && item.sources.length && companyFigures(state, item).employment > 0, item.id);
    assert.ok(item.facilityIds.every(id => state.territorialEconomy?.resources?.facilities[id]));
    assert.deepEqual(newsReferenceDestination(state, { kind: 'company', id: item.id }), { window: { menu: 'sociedad', id: 'empresas' }, focusId: item.id });
  }
  const stable = months(state, 16);
  const figures = businessTerritory(stable);
  assert.ok(figures.firms > 0 && figures.annualSales > 0 && figures.investment > 0);
  assert.ok(stable.enterprises!.history.annual.some(entry => entry.date === '2028-01-01'));
  assert.equal(initializeEnterprises(stable), stable);
  t.diagnostic(JSON.stringify({ empresas: figures.firms, empleo: figures.employment, inversion: figures.investment, destacadas: featuredCompanies(stable).length }));
});

test('company statements distinguish opening estimates and retain the last closed balance of an inactive company', () => {
  const initial = start();
  assert.equal(latestCompanyStatement(current(initial, 'amadeus')), undefined);

  const active = current(month(initial), 'amadeus');
  const statement = active.history.monthly.at(-1);
  assert.ok(statement && statement.revenue > 0);
  assert.equal(latestCompanyStatement(active), statement);

  const retained = retainInactiveBusinessHistory(active.history, '2028-01-01');
  assert.equal(retained.year, undefined);
  assert.deepEqual(retained.annual, []);
  const inactive = { ...active, status: 'cerrada' as const, history: retained };
  assert.equal(latestCompanyStatement(inactive), statement);

  const archived = retainInactiveBusinessHistory(retained, '2030-03-01');
  assert.deepEqual(archived.monthly, []);
  assert.equal(latestCompanyStatement({ ...inactive, history: archived }), statement);
});

test('B · growth and funded investment can individualize an existing business exactly once', () => {
  const state = months(start(), 4);
  const id = 'electronica';
  const cell = state.enterprises!.cells[ES.cataluna][id];
  cell.balance = { ...cell.balance, profit: .11, cash: .35, investment: .06 };
  cell.growthMonths = 1;
  const previous = businessTerritory(state);
  promoteBusinesses(state);
  assert.ok(!featuredCompanies(state).some(item => item.activityId === id));
  cell.growthMonths = BUSINESS_RULES.emergence.months + 1;
  const withArchive = structuredClone(state);
  const next = promoteBusinesses(state);
  const created = featuredCompanies(next).find(item => item.activityId === id)!;
  assert.ok(created);
  assert.equal(created.events[0].label, 'Empieza a destacar en su sector');
  assert.equal(created.headquarters.regionId, ES.cataluna);
  assert.ok(companyDirector(next, created));
  assert.ok(next.newsFeed.some(news => news.references?.some(ref => ref.kind === 'company' && ref.id === created.id)));
  assert.ok(next.civic.messages.some(message => message.references?.some(ref => ref.kind === 'company' && ref.id === created.id)));
  const after = businessTerritory(next);
  close(after.valueAdded, previous.valueAdded);
  close(after.cash, previous.cash);
  assert.equal(after.employment, previous.employment);
  const repeat = promoteBusinesses(next);
  assert.equal(featuredCompanies(repeat).filter(item => item.activityId === id).length, 1);
  assert.equal(repeat.civic.contacts.filter(person => person.postId === companyPost(created.id)).length, 1);

  // El cierre de una empresa libera la actividad, pero su nombre sigue en la crónica.
  const archivedName = created.name.toUpperCase() + ', S.A.';
  withArchive.enterprises!.companies.historica = { ...created, id: 'historica', name: archivedName,
    legalName: undefined, status: 'cerrada', shares: {} };
  const replay = promoteBusinesses(withArchive);
  assert.notEqual(current(replay, created.id).name, created.name);
  assert.equal(current(replay, 'historica').name, archivedName);
  assert.equal(companyDirector(replay, current(replay, created.id))?.id, companyDirector(next, created)?.id);
});

test('C · restrictions preserve existing ownership and leave room for financed public production', t => {
  const initial = months(start(), 3);
  const directed: GameState = { ...initial, constitution: { ...initial.constitution, provisions: { ...initial.constitution.provisions,
    'modelo-economico': 'planificada', 'libertad-empresa': 'prohibida', 'propiedad-privada': 'colectiva' } } };
  const report = businessTerritory(initial);
  assert.ok(privateFramework(initial, 'software').lawful);
  assert.ok(!privateFramework(directed, 'software').lawful);
  close(businessTerritory(directed).publicEmployment, report.publicEmployment);
  assert.equal(current(directed, 'amadeus').publicShare, 0);
  const target = { activityId: 'software', regionId: ES.madrid };
  const aid = enactBusinessIntervention(directed, { target, instrument: 'capacidad', amount: 1.2, months: 6, direction: 'estrategica' });
  assert.notEqual(aid, directed);
  close(aid.nations['724'].treasury, directed.nations['724'].treasury - 1.2);
  const thenNormal = months(directed, 8);
  const thenPublic = months(aid, 8);
  assert.ok(thenPublic.enterprises!.measures[0].delivered! > 0);
  assert.ok(thenPublic.territorialEconomy!.regions[ES.madrid].activities.software.capacity > thenNormal.territorialEconomy!.regions[ES.madrid].activities.software.capacity);
  assert.ok(thenPublic.enterprises!.cells[ES.madrid].software.publicShare > thenNormal.enterprises!.cells[ES.madrid].software.publicShare);
  assert.ok(thenPublic.enterprises!.history.monthly.slice(1).every(row => row.publicEmployment <= row.employment));
  t.diagnostic(JSON.stringify({ ejecutado: thenPublic.enterprises!.measures[0].delivered, publico: thenPublic.enterprises!.cells[ES.madrid].software.publicShare }));
});

test('D · prolonged losses and demand stress reduce activity and preserve historical company identities', () => {
  let state = start();
  const stressed = current(state, 'inditex');
  const original = companyFigures(state, stressed);
  const director = companyDirector(state, stressed)!;
  stressed.balance = { ...stressed.balance, cash: 0, debt: stressed.balance.assets * 1.5 };
  for (let elapsed = 0; elapsed < BUSINESS_RULES.downturn.closure + 1; elapsed++) {
    for (const region of Object.values(state.territorialEconomy!.regions)) {
      const row = region.activities.textil;
      if (row) row.demand = Math.min(row.demand, .009);
    }
    state = month(state);
  }
  const affected = current(state, 'inditex');
  assert.equal(affected.status, 'cerrada');
  assert.ok(companyFigures(state, affected).employment < original.employment);
  assert.ok(state.civic.contacts.some(person => person.id === director.id));
  assert.ok(affected.events.some(event => event.label.includes('dificultades')));
  assert.ok(affected.events.some(event => event.label.includes('Pierde relevancia')));
  assert.ok(!featuredCompanies(state).includes(affected));
});

test('E · funded modernization raises productivity within the same regional activity', t => {
  const state = months(start(), 2);
  const target = { activityId: 'software', regionId: ES.madrid };
  const request = { target, instrument: 'modernizacion', amount: 1, months: 6 } as const;
  const funded = enactBusinessIntervention(state, request);
  const baseline = months(state, 9);
  const upgraded = months(funded, 9);
  const comparison = (run: GameState) => run.territorialEconomy!.regions[ES.madrid].activities.software.productivity;
  assert.ok(comparison(upgraded) > comparison(baseline));
  assert.ok(upgraded.enterprises!.measures[0].delivered! > 0);
  assert.ok(upgraded.enterprises!.regionalHistory?.[ES.madrid].monthly.length);
  t.diagnostic(JSON.stringify({ base: comparison(baseline), modernizacion: comparison(upgraded) }));
});

test('shared instruments enforce ownership, authority, solvency, and delayed repercussions', () => {
  let state = months(start(), 2);
  const target = company('mercadona');
  const before = current(state, 'mercadona');
  const director = companyDirector(state, before)!;
  const originalWork = companyFigures(state, before).employment;
  assert.equal(canDismiss(state, director), false);
  assert.ok(evaluateBusinessIntervention(state, { target, instrument: 'orientacion', direction: 'empleo' }).error);
  const buy = { target, instrument: 'comprar', amount: 25 } as const;
  const quote = evaluateBusinessIntervention(state, buy);
  state = enactBusinessIntervention(state, buy);
  close(current(state, 'mercadona').publicShare, .25);
  assert.ok(quote.cost > 0 && !underPublicControl(current(state, 'mercadona')));
  assert.ok(!canDismiss(state, director));
  const national = enactBusinessIntervention(state, { target, instrument: 'nacionalizar' });
  assert.ok(underPublicControl(current(national, 'mercadona')));
  const article = national.newsFeed.find(item => item.headline.includes('nacionalización de Mercadona'));
  assert.ok(article);
  assert.equal(article.date, state.currentDate);
  assert.ok(article.references?.some(ref => ref.kind === 'company' && ref.id === 'mercadona'));
  assert.ok(national.civic.pendingRepercussions.some(item => item.relatedNewsId === article.id));
  assert.equal(enactBusinessIntervention(national, { target, instrument: 'nacionalizar' }), national);
  assert.equal(companyDirector(national, current(national, 'mercadona'))?.id, director.id);
  assert.equal(companyFigures(national, current(national, 'mercadona')).employment, originalWork);
  assert.equal(current(national, 'mercadona').balance.debt, before.balance.debt);
  assert.ok(canDismiss(national, director));
  const directed = enactBusinessIntervention(national, { target, instrument: 'orientacion', direction: 'empleo' });
  assert.equal(current(directed, 'mercadona').direction, 'empleo');
  const dismissed = dismissContact(directed, director.id);
  const vacancy = companyPost('mercadona');
  assert.ok(appointmentPost(dismissed, vacancy));
  const candidate = dismissed.civic.contacts.find(person => person.kind === 'reserva' && person.competence > 50 && !person.retiredOn)!;
  const appointed = { ...dismissed, civic: appointToVacancy(dismissed, candidate.id, vacancy) };
  assert.equal(companyDirector(appointed, current(appointed, 'mercadona'))?.id, candidate.id);
  const divest = { target, instrument: 'vender', amount: 10 } as const;
  const proceeds = evaluateBusinessIntervention(appointed, divest).proceeds;
  assert.ok(proceeds > 0);
  const sold = enactBusinessIntervention(appointed, divest);
  close(sold.nations['724'].treasury, appointed.nations['724'].treasury + proceeds);
  close(current(sold, 'mercadona').publicShare, .90);
  const restricted = { ...sold, constitution: { ...sold.constitution, provisions: { ...sold.constitution.provisions, 'libertad-empresa': 'prohibida' as const } } };
  assert.equal(enactBusinessIntervention(restricted, { target, instrument: 'privatizar' }), restricted);
  const bankrupt = { ...sold, nations: { ...sold.nations, '724': { ...sold.nations['724'], treasury: 0 } } };
  assert.equal(enactBusinessIntervention(bankrupt, { target, instrument: 'aportacion', amount: .2 }), bankrupt);
  const opposition = { ...sold, politics: { ...sold.politics, playerRole: 'oposicion' as const } };
  assert.equal(enactBusinessIntervention(opposition, { target, instrument: 'nacionalizar' }), opposition);
  const live = resolveRepercussions({ ...sold, currentDate: addDays(sold.currentDate, 4) }).state;
  assert.ok(live.civic.recentRepercussions.some(reaction => reaction.id.startsWith('news-empresa-intervencion-')));
  assert.ok(live.civic.organizations.empresas.modifiers?.some(modifier => !!modifier.detail));
});

test('grants, capital and loans are financed once, and grants can return their undelivered reserve', () => {
  const state = months(start(), 2);
  const target = company('amadeus');
  const equity = enactBusinessIntervention(state, { target, instrument: 'aportacion', amount: .3 });
  close(current(equity, 'amadeus').balance.cash - current(state, 'amadeus').balance.cash, .3);
  close(current(equity, 'amadeus').balance.profit, current(state, 'amadeus').balance.profit);
  assert.ok(current(equity, 'amadeus').publicShare > 0);
  const credit = enactBusinessIntervention(equity, { target, instrument: 'prestamo', amount: .12, months: 6 });
  close(current(credit, 'amadeus').balance.debt - current(equity, 'amadeus').balance.debt, .12);
  close(equity.nations['724'].treasury - credit.nations['724'].treasury, .12);
  const program = enactBusinessIntervention(credit, { target, instrument: 'subsidio', amount: .12, months: 3 });
  close(credit.nations['724'].treasury - program.nations['724'].treasury, .12);
  const settled = month(program);
  const measure = settled.enterprises!.measures.at(-1)!;
  close(measure.delivered!, .04);
  close(measure.remaining, .08);
  const fiscal = settled.enterprises!.history.monthly.at(-1)!.fiscal;
  assert.ok(fiscal.loanPrincipal > 0 && fiscal.interest > 0);
  const stopped = cancelBusinessMeasure(settled, measure.id);
  close(stopped.nations['724'].treasury - settled.nations['724'].treasury, .08);
  assert.equal(cancelBusinessMeasure(stopped, measure.id), stopped);
});

test('tax relief needs the ordinary parliamentary route and reduces actual collections', () => {
  let state = start();
  const request = { target: { regionId: ES.madrid, activityId: 'software' }, instrument: 'exencion', amount: 5, months: 12 } as const;
  assert.equal(evaluateBusinessIntervention(state, request).lawRoute, 'parlamento');
  assert.equal(enactBusinessIntervention(state, request), state);
  state = proposeBill(state, RELIEF_LAW, 5);
  const bill = state.civic.bills[0];
  assert.equal(bill.lawId, RELIEF_LAW);
  assert.equal(enactBusinessIntervention(state, request), state);
  const dated = advanceCivicDay({ ...state, currentDate: bill.voteDate, dayCount: 1 }, []).state;
  state = acknowledgeVote(castPlenaryVote(dated, bill.id), bill.id);
  assert.ok(state.civic.enacted[RELIEF_LAW]);
  assert.equal(enactBusinessIntervention(state, request), state);
  for (let i = 0; i < 61 && state.civic.policyExecution[RELIEF_LAW]; i++) {
    state = advanceCivicDay({ ...state, currentDate: addDays(state.currentDate, 1), dayCount: state.dayCount + 1 }, []).state;
  }
  const exempt = enactBusinessIntervention(state, request, 'hacienda');
  assert.notEqual(exempt, state);
  const throughNextMonth = (run: GameState) => advanceEconomyAndConstruction({ ...run, currentDate: addMonths(run.currentDate.slice(0, 7) + '-01', 1) });
  const assessed = throughNextMonth(exempt).enterprises!.history.monthly.at(-1)!.fiscal;
  const without = throughNextMonth(state).enterprises!.history.monthly.at(-1)!.fiscal;
  assert.ok(assessed.relief > 0);
  close(without.tax - assessed.tax, assessed.relief);
});

test('sector unions become campaign organizations under constitutional protection', () => {
  const state = start();
  state.civic.satisfaction.empleo = 22;
  const banned = structuredClone(state);
  banned.constitution.provisions.sindical = 'prohibida';
  for (let elapsed = 0; elapsed < BUSINESS_RULES.union.months + 1; elapsed++) developSectorUnions(banned, banned);
  assert.equal(Object.keys(banned.civic.sectorUnions ?? {}).length, 0);
  let grown = state;
  for (let elapsed = 0; elapsed < BUSINESS_RULES.union.months + 1; elapsed++) grown = developSectorUnions(grown, state);
  const union = Object.values(grown.civic.sectorUnions!)[0];
  assert.ok(union.members > 0 && union.history.length === 1);
  assert.ok(grown.civic.contacts.some(person => person.affiliationId === union.id));
  assert.deepEqual(newsReferenceDestination(grown, { kind: 'organization', id: union.id }), { window: { menu: 'sociedad', id: 'sindicatos' }, focusId: union.id });
  grown.constitution.provisions.sindical = 'prohibida';
  assert.equal(organizationById(developSectorUnions(grown, state).civic, union.id)?.id, union.id);
});

test('physical activities use site projects and private works reserve business cash', () => {
  let state = months(start(), 2);
  const request = { target: { regionId: ES.extremadura, activityId: 'hidroelectrica' }, instrument: 'capacidad', amount: .2, months: 6 } as const;
  assert.equal(enactBusinessIntervention(state, request), state);
  const wind = proposeConstruction(state, { kind: 'eolica', capacity: 50, regionId: ES.aragon, location: { lon: -.81, lat: 41.70 } });
  assert.notEqual(wind, state);
  const nextDate = { ...state, currentDate: addMonths(state.currentDate, 1) };
  assert.ok(planBusinessMonth(nextDate, new Map()).investments.every(item => item.activityId !== 'hidroelectrica'));
  state = months(state, 48);
  const investment = state.construction?.projects.find(project => project.sponsorCompanyId);
  assert.ok(investment);
  assert.ok(investment.spent > 0);
  assert.ok(state.newsFeed.some(item => item.id === 'news-inversion-' + investment.id));
});

test('a company director can send a grounded initiative through the regular ledger', () => {
  let state = start();
  for (let i = 0; i < 6; i++) {
    state = month(state);
    const company = current(state, 'navantia');
    company.status = 'en dificultades';
    company.badMonths = 12;
    company.balance = { ...company.balance, cash: .001, profit: -.1 };
    state = advanceInitiatives(state);
  }
  const entries = state.initiatives!.entries.filter(item => item.objective.kind === 'company' && item.objective.id === 'navantia');
  assert.equal(entries.length, 1);
  assert.equal(entries[0].actor.personId, companyDirector(state, current(state, 'navantia'))?.id);
  assert.ok(state.civic.messages.some(message => message.id === entries[0].messageId));
  assert.ok(entries[0].facts.some(fact => fact.label === 'Beneficio mensual' && fact.value < 0));
});

test('business balances, authorities, and active intervention persist without duplication', t => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: {
    getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value),
  } } });
  t.after(() => Reflect.deleteProperty(globalThis, 'window'));
  const state = months(start(), 3);
  const target = company('amadeus');
  const funded = enactBusinessIntervention(state, { target, instrument: 'subsidio', amount: .1, months: 6 });
  saveCampaign(funded);
  const restored = loadCampaign()!;
  assert.deepEqual(restored.enterprises, JSON.parse(JSON.stringify(funded.enterprises)));
  assert.equal(restored.civic.contacts.length, funded.civic.contacts.length);
  assert.deepEqual(month(restored).enterprises, month(funded).enterprises);
});
