import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { acceptCounterOffer, requestAppointment } from '../appointments';
import { addDays, addMonths } from '../calendar';
import { advanceEconomyAndConstruction } from '../construction';
import { productMarkets, tradeMonth, tradeProductReading } from '../exchange/tradeReadings';
import { foreignExecutive } from '../foreignLeaders';
import { international, internationalCategory } from '../proposals/internationalTerms';
import type { ProposalContext } from '../proposals/catalog';
import { createInitialGameState } from '../worldData';
import { foreignRecommendations } from './advice';
import { ALLIANCE_MIN_RELATION, internationalProblem, suggestedSupplyTerm } from './agreements';

const algeria = '012';
const start = createInitialGameState('playing', 42);
const state = advanceEconomyAndConstruction({ ...start, currentDate: addMonths(start.currentDate, 1) });
const nearly = (a: number, b: number) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);

test('el centro comercial conserva el periodo, las unidades y los saldos del último cierre', () => {
  assert.equal(tradeMonth(start), undefined);
  assert.equal(tradeProductReading(start, 'gas')?.projected, true);
  const month = tradeMonth(state)!;
  const period = state.exchange!.history.monthly.at(-1)!;
  assert.equal(month.date, '2027-01-01');
  nearly(month.balance, (period.goodsOut + period.servicesOut - period.goodsIn - period.servicesIn) * 1_000);

  const gas = tradeProductReading(state, 'gas')!;
  const material = state.territorialEconomy!.resources!.history.monthly.at(-1)!.materials.gas!;
  assert.equal(gas.unit, 'MWh');
  assert.equal(gas.production, material.production);
  assert.equal(gas.demand, material.demand);
  assert.equal(gas.deficit, material.deficit);
  assert.equal(gas.landedUSD! > 0, true);
  nearly(gas.dependency! * material.served, material.imports);
  nearly(productMarkets(gas, 'importacion').reduce((total, row) => total + row.volume, 0), material.imports);
  nearly(productMarkets(gas, 'importacion').reduce((total, row) => total + row.share, 0), 1);

  const good = state.exchange!.products.find(row => row.goods?.output && !row.service)!;
  const reading = tradeProductReading(state, good.id)!;
  assert.equal(reading.unit, undefined);
  assert.equal(reading.production, good.goods!.output * 1_000);
  assert.equal(reading.demand, (good.goods!.consumption + good.goods!.intermediate) * 1_000);
  assert.equal(reading.importsValue, good.partners.reduce((sum, row) => sum + row.imports, 0) * 1_000);
  assert.equal(productMarkets(reading, 'importacion').some(row => row.unitCost !== undefined), false);
});

test('el catálogo ofrece las actividades negociables más allá de los doce mayores intercambios', () => {
  const person = foreignExecutive(state.civic, algeria)!.person;
  const context = { state, person } as ProposalContext;
  const old = new Set(state.exchange!.products.filter(row => row.goods && row.partners.some(flow => flow.partner === algeria))
    .sort((a, b) => b.goods!.exported + b.goods!.imported - a.goods!.exported - a.goods!.imported).slice(0, 12).map(row => row.id));
  const choices = international.options(context, undefined, 'requested');
  const extra = choices.find(term => term.act === 'suministro' && term.product.startsWith('act/') && !old.has(term.product)
    && !internationalProblem(state, person, term));
  assert.ok(extra);
  assert.equal(internationalCategory(state, extra), 'trade');
  const alliance = choices.find(term => term.act === 'alianza')!;
  assert.equal(internationalCategory(state, alliance), 'diplomacy');
  assert.match(internationalProblem(state, person, alliance)!, new RegExp(String(ALLIANCE_MIN_RELATION)));
  assert.equal(suggestedSupplyTerm(state, algeria, 'producto-sin-balance', 'importacion'), undefined);
});

test('la intención comercial validada se conserva al reservar y cargar la cita', () => {
  const leader = foreignExecutive(state.civic, algeria)!.person;
  const tradeIntent = { product: 'gas', direction: 'importacion' } as const;
  const days = Array.from({ length: 10 }, (_, i) => addDays(state.currentDate, i + 1));
  const request = (date: string) => ({ date, slot: 'manana' as const, visibility: 'publica' as const, diplomaticPartner: algeria, tradeIntent });
  const responses = days.map(date => requestAppointment(state, leader.id, request(date)));
  const response = responses.find(row => row.status === 'accepted') ?? responses.find(row => row.status === 'counter');
  assert.ok(response?.event);
  const ready = response.status === 'counter' ? acceptCounterOffer(response.state, response.event.id) : response.state;
  const saved = deserializeCampaign(serializeCampaign(ready))!;
  const meeting = saved.agenda.find(event => event.id === response.event!.id)?.meeting;
  assert.equal(meeting?.diplomaticPartner, algeria);
  assert.deepEqual(meeting?.tradeIntent, tradeIntent);
  const wrong = requestAppointment(state, leader.id, { ...request(response.event.date), tradeIntent: { ...tradeIntent, product: 'viajes' } });
  assert.equal(wrong.event?.meeting?.diplomaticPartner, algeria);
  assert.equal(wrong.event?.meeting?.tradeIntent, undefined);
});

test('el ministro selecciona un proveedor con intercambios y un suministro negociable', () => {
  assert.equal(foreignRecommendations(start).length, 0);
  const advice = foreignRecommendations(state);
  assert.ok(advice.length > 0 && advice.length <= 3);
  const supply = advice.find(row => row.action.kind === 'product')!;
  assert.ok(supply && supply.action.kind === 'product' && supply.country);
  const product = tradeProductReading(state, supply.action.id)!;
  assert.ok(product.dependency! >= .65);
  assert.ok(productMarkets(product, 'importacion').some(row => row.partner === supply.country));
  const actor = foreignExecutive(state.civic, supply.country)!.person;
  const term = suggestedSupplyTerm(state, supply.country, supply.action.id, 'importacion')!;
  assert.equal(internationalProblem(state, actor, term), undefined);
});
