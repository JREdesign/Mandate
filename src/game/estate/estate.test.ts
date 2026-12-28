import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCampaign, serializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { startGovernmentTerm } from '../constitution/transitions';
import { JUDICIAL_FINES, ledgerToUSD } from '../finance/catalog';
import { collectJudicialFines } from '../finance/personalPayments';
import { writeJudicialCase } from '../justice/cases/queries';
import { economicPosition, estateTotals, personalBalanceUSD, startPersonalFinances } from '../personalFinances';
import { advanceFastForwardTick, simulateSingleDayStep } from '../simulation';
import { SPAIN_PROVINCIAL_CAPITALS } from '../spainCities';
import { isPort, transportNetwork } from '../transportInfrastructure';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { PROPERTY_CATEGORIES, PROPERTY_TYPE_IDS, propertyType } from './catalog';
import { closePersonalEstateYear } from './closing';
import { ECONOMIC_POSITIONS, economicPositionFor, annualPersonalSavingUSD } from './economics';
import { buyProperty, immediateSaleUSD, offerCategory, personalPropertyMarkers, sellProperty } from './market';
import { revisePropertyMarket } from './offers';

const start = (seed = 42) => createInitialGameState('playing', seed);
const owner = (state: GameState) => state.constitution.playerPersonId;
const finance = (state: GameState) => state.personalFinances!;
const date = (state: GameState, currentDate: string): GameState => ({ ...state, currentDate });

function advanceTo(state: GameState, target: string) {
  while (state.currentDate < target) {
    const next = simulateSingleDayStep(state, 480).nextState;
    assert.ok(next.currentDate > state.currentDate);
    state = next;
  }
  return state;
}

function restore(state: GameState) {
  const raw = serializeCampaign(state);
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    localStorage: { length: 1, getItem: (key: string) => key === 'mandate_campaign_v1' ? raw : null },
  } });
  try {
    const restored = loadCampaign();
    assert.ok(restored);
    return restored;
  } finally {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else Reflect.deleteProperty(globalThis, 'window');
  }
}

function funded(state: GameState, balance: number): GameState {
  return { ...state, personalFinances: { ...finance(state),
    balancesUSD: { ...finance(state).balancesUSD, [owner(state)]: balance } } };
}

function buyFirst(state: GameState, category: keyof typeof PROPERTY_CATEGORIES) {
  const [offer] = finance(state).market.offers.filter(row => offerCategory(row) === category).sort((a, b) => a.priceUSD - b.priceUSD);
  const transaction = buyProperty(funded(state, Math.max(personalBalanceUSD(state, owner(state)) ?? 0, offer.priceUSD)), owner(state), offer.id);
  assert.ok(transaction.ok);
  return { state: transaction.state, offer };
}

test('el mercado inicial es determinista, contiene los 15 tipos y reutiliza lugares y terminales existentes', () => {
  const source = start();
  const { offers } = finance(source).market;
  assert.deepEqual(finance(source).market, finance(start()).market);
  assert.notDeepEqual(offers, finance(start(731)).market.offers);
  assert.equal(offers.length, 24);
  assert.equal(new Set(offers.map(row => row.id)).size, 24);
  assert.deepEqual(new Set(offers.map(row => row.typeId)), new Set(PROPERTY_TYPE_IDS));
  assert.deepEqual(Object.fromEntries(Object.keys(PROPERTY_CATEGORIES).map(category =>
    [category, offers.filter(row => offerCategory(row) === category).length])), { inmuebles: 10, automoviles: 7, embarcaciones: 4, aeronaves: 3 });
  for (const offer of offers) {
    const type = propertyType(offer.typeId);
    assert.ok(offer.priceUSD >= type.price[0] && offer.priceUSD <= type.price[1]);
    assert.ok(type.quality.includes(offer.quality));
    if (offer.location.kind === 'city') {
      const city = SPAIN_PROVINCIAL_CAPITALS.find(([, id]) => id === offer.location.id)!;
      assert.deepEqual([offer.location.lon, offer.location.lat], city.slice(4, 6));
    } else {
      const terminal = transportNetwork().find(row => row.id === offer.location.id)!;
      assert.ok(type.category === 'aeronaves' ? terminal.kind === 'aeropuerto' : isPort(terminal.kind));
      assert.deepEqual([offer.location.lon, offer.location.lat], [terminal.points[0].lon, terminal.points[0].lat]);
    }
  }
  assert.deepEqual(estateTotals(source, owner(source)), { cashUSD: 100_000, propertyUSD: 0, grossUSD: 100_000,
    obligationsUSD: 0, netUSD: 100_000, propertyCount: 0 });
  assert.deepEqual(personalPropertyMarkers(source), []);
});

test('el mercado no cambia al cargar ni en un día ordinario; el cierre renueva seis y cubre las vacantes', () => {
  const opening = start();
  const { state: bought, offer } = buyFirst(opening, 'inmuebles');
  const active = finance(bought).market;
  assert.equal(active.offers.length, 23);
  const march = advanceTo(bought, '2027-03-16');
  assert.deepEqual(finance(restore(march)).market, active);
  assert.equal(revisePropertyMarket(date(march, '2027-03-31')), active);
  const closed = advanceTo(march, '2027-04-01');
  const revised = finance(closed).market;
  assert.equal(revised.revisedOn, '2027-04-01');
  assert.equal(revised.offers.length, 24);
  assert.equal(revised.offers.filter(row => active.offers.some(old => old === row)).length, 17);
  assert.equal(revised.offers.some(row => row.id === offer.id), false);
  assert.deepEqual(restore(closed).personalFinances, closed.personalFinances);
  assert.deepEqual(revisePropertyMarket(closed), revised);
  const july = revisePropertyMarket(date(opening, '2027-07-01'));
  assert.equal(july.offers.filter(row => finance(opening).market.offers.some(old => old === row)).length, 18);
  assert.equal(buyProperty(closed, owner(closed), active.offers.find(row => !revised.offers.includes(row))!.id).ok, false);
});

test('comprar y vender concilia efectivo, inventario, mapa y registro sin duplicar movimientos', () => {
  const opening = funded(start(), 800_000);
  const { state, offer } = buyFirst(opening, 'inmuebles');
  const playerId = owner(state);
  const [asset] = finance(state).properties;
  const [debit] = finance(state).playerMovements;
  assert.equal(asset.ownerId, playerId);
  assert.equal(asset.id, offer.id);
  assert.equal(asset.acquisitionRef, debit.id);
  assert.equal(debit.ref, asset.id);
  assert.equal(debit.amountUSD, -offer.priceUSD);
  assert.equal(estateTotals(state, playerId).netUSD, 800_000);
  assert.equal(personalBalanceUSD(state, playerId), 800_000 - offer.priceUSD);
  assert.deepEqual(personalPropertyMarkers(restore(state)), [{ id: asset.id, name: asset.name, category: offerCategory(offer),
    lon: asset.location.lon, lat: asset.location.lat }]);
  assert.equal(buyProperty(state, playerId, offer.id).ok, false);
  assert.equal(buyProperty(funded(opening, offer.priceUSD - 1), playerId, offer.id).ok, false);
  assert.equal(buyProperty(opening, opening.civic.cabinet.hacienda, offer.id).ok, false);
  assert.equal(sellProperty(state, opening.civic.cabinet.hacienda, asset.id).ok, false);
  assert.equal(sellProperty(state, playerId, asset.id, immediateSaleUSD(asset) + 1).ok, false);
  const sale = sellProperty(state, playerId, asset.id, immediateSaleUSD(asset));
  assert.ok(sale.ok);
  assert.equal(sellProperty(sale.state, playerId, asset.id).ok, false);
  assert.equal(finance(sale.state).market, finance(state).market);
  assert.equal(finance(sale.state).properties.length, 0);
  assert.deepEqual(personalPropertyMarkers(sale.state), []);
  assert.equal(estateTotals(sale.state, playerId).cashUSD, 800_000 - offer.priceUSD + Math.round(offer.priceUSD * .90));
  assert.deepEqual(finance(sale.state).playerMovements.map(row => row.amountUSD), [-offer.priceUSD, Math.round(offer.priceUSD * .90)]);
  assert.equal(sale.state.finance, opening.finance);
  const openingPlayer = opening.civic.contacts.find(person => person.id === playerId)!;
  const purchasedPlayer = state.civic.contacts.find(person => person.id === playerId)!;
  const soldPlayer = sale.state.civic.contacts.find(person => person.id === playerId)!;
  assert.ok(purchasedPlayer.wellbeing!.health > openingPlayer.wellbeing!.health);
  assert.ok(purchasedPlayer.wellbeing!.stress < openingPlayer.wellbeing!.stress);
  assert.ok(purchasedPlayer.wellbeing!.homeComfort > 0);
  assert.deepEqual(soldPlayer.wellbeing, { ...purchasedPlayer.wellbeing!, homeComfort: 0 });
  assert.deepEqual({ ...sale.state.civic, contacts: sale.state.civic.contacts.map(person =>
    person.id === playerId ? { ...person, wellbeing: openingPlayer.wellbeing } : person) }, opening.civic);
  assert.equal(sale.state.newsFeed, opening.newsFeed);
  assert.equal(sale.state.judicialCases, opening.judicialCases);
});

test('un bien permite obtener liquidez para una multa sin descontar dos veces la obligación', () => {
  const opening = start();
  const { state, offer } = buyFirst(opening, 'inmuebles');
  const playerId = owner(state);
  const id = 'multa-pendiente-de-patrimonio';
  const amountUSD = 60_000;
  const poor = funded(state, 30_000);
  const pending = writeJudicialCase(poor, {
    id, lead: { id, personId: playerId, regionId: 'ES-ANDALUCIA', category: 'patrimonio', source: 'denuncia',
      occurred: true, trace: .9, severity: .4, reason: 'Prueba de conciliación.' },
    personName: poor.civic.contacts.find(row => row.id === playerId)!.name,
    roleAtOpening: 'Presidencia', accountableGovernment: false, openedOn: poor.currentDate, phase: 'sentencia', phaseSince: poor.currentDate,
    work: 1, evidence: 1, custody: [], verdict: { kind: 'multa', date: poor.currentDate, amountUSD, outstandingUSD: amountUSD },
  });
  assert.equal(collectJudicialFines(pending), pending);
  const totals = estateTotals(pending, playerId);
  assert.equal(totals.grossUSD, 30_000 + offer.priceUSD);
  assert.equal(totals.netUSD, totals.grossUSD - amountUSD);
  const sold = sellProperty(pending, playerId, offer.id);
  assert.ok(sold.ok);
  const collected = collectJudicialFines(sold.state);
  assert.equal(collectJudicialFines(collected), collected);
  assert.equal(estateTotals(collected, playerId).netUSD, estateTotals(sold.state, playerId).netUSD);
  assert.equal(estateTotals(collected, playerId).obligationsUSD, 0);
  const receipt = collected.finance!.entries.find(row => row.item === JUDICIAL_FINES && row.ref === id)!;
  assert.equal(ledgerToUSD(receipt.cash), amountUSD);
  assert.equal(finance(collected).playerMovements.at(-1)?.amountUSD, -amountUSD);
});

test('el cierre usa PIB real e inflación interanuales, deprecia por categoría y respeta el valor residual', () => {
  let state = funded(start(), 100_000_000);
  for (const category of Object.keys(PROPERTY_CATEGORIES) as (keyof typeof PROPERTY_CATEGORIES)[]) state = buyFirst(state, category).state;
  const economy = state.territorialEconomy!;
  const initial = economy.history.initial.national;
  const when = '2028-01-01';
  const annual = { ...economy.history.initial, date: when,
    national: { ...initial, realGdp: initial.realGdp * 1.02, nominalGdp: initial.nominalGdp * 1.02 * 1.04 } };
  const prepared = date({ ...state, territorialEconomy: { ...economy, history: { ...economy.history, annual: [annual] } } }, when);
  let closed = closePersonalEstateYear(prepared);
  assert.equal(closePersonalEstateYear(closed), closed);
  assert.equal(finance(closed).playerMovements, finance(prepared).playerMovements);
  const rates = [.032, -.10, -.07, -.05];
  for (const [index, property] of finance(closed).properties.entries()) {
    assert.equal(property.valueUSD, Math.round(property.acquisitionPriceUSD * (1 + rates[index])));
    assert.equal(property.lastValuation?.fractionOfYear, 1);
    assert.equal(property.acquisitionRef, finance(prepared).properties[index].acquisitionRef);
  }
  for (let year = 2029; year <= 2060; year++) closed = closePersonalEstateYear(date(closed, `${year}-01-01`));
  for (const asset of finance(closed).properties.slice(1)) assert.equal(asset.valueUSD, Math.round(asset.acquisitionPriceUSD * .20));
});

test('las cinco bandas son exactas, privadas y variables por perfil; el ahorro anual admite pérdidas', () => {
  const boundaries = [25_000, 100_000, 500_000, 2_000_000];
  for (const [index, amount] of boundaries.entries()) {
    assert.equal(economicPositionFor('724', amount - 1), ECONOMIC_POSITIONS[index]);
    assert.equal(economicPositionFor('724', amount), ECONOMIC_POSITIONS[index + 1]);
  }
  const original = start();
  assert.deepEqual(finance(original).balancesUSD, finance(start()).balancesUSD);
  const positions = new Set(original.civic.contacts.map(row => economicPosition(original, row)));
  assert.equal(positions.size, 5);
  const magnate = original.civic.contacts.find(row => row.postId === 'personalidad-fundacion-industrial')!;
  assert.equal(typeof economicPosition(original, magnate), 'string');
  assert.ok(ECONOMIC_POSITIONS.includes(economicPosition(original, magnate)!));
  const person = original.civic.contacts.find(row => row.id === original.civic.cabinet.hacienda)!;
  const changed = { ...original, civic: { ...original.civic,
    contacts: original.civic.contacts.map(row => row.id === person.id ? { ...row, age: 59, kind: 'personalidad' as const } : row) } };
  assert.equal(startPersonalFinances(changed), changed);
  const january = date(original, '2028-01-01');
  const after = closePersonalEstateYear(january);
  assert.ok(personalBalanceUSD(after, person.id)! > personalBalanceUSD(january, person.id)!);
  assert.equal(finance(after).balancesUSD[owner(after)], finance(january).balancesUSD[owner(january)]);
  const mandate = startGovernmentTerm(date(original, '2027-09-10'), person.id);
  assert.equal(finance(closePersonalEstateYear(date(mandate, '2028-01-01'))).balancesUSD[person.id], finance(original).balancesUSD[person.id]);
  assert.ok(annualPersonalSavingUSD(january, person, 200_000, -.12) < 0);
  const { balancesUSD, playerMovements } = finance(original);
  const legacy = { ...original, personalFinances: { balancesUSD, playerMovements } } as GameState;
  assert.deepEqual(finance(restore(legacy)).balancesUSD, balancesUSD);
  assert.deepEqual(finance(restore(legacy)).properties, []);
});

test('ambos relojes atraviesan la revisión anual con el mismo inventario, pagos y mercado', () => {
  const bought = buyFirst(start(), 'automoviles').state;
  const opening = date(bought, '2027-12-30');
  const target = addMonths('2027-12-01', 1);
  let normal = opening;
  while (normal.currentDate < target) normal = simulateSingleDayStep(normal, 480).nextState;
  let fast = opening;
  while (fast.currentDate < target) fast = advanceFastForwardTick(fast, target, 'month').nextState;
  assert.deepEqual(finance(normal), finance(fast));
  assert.deepEqual(normal.finance, fast.finance);
  assert.equal(finance(normal).lastAnnualClose, target);
});
