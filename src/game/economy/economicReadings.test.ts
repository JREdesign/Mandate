import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction } from '../construction';
import { usdPerEuro } from '../exchange/profiles';
import { orderProduction, tradeProductIds, tradeProductReading, type TradeProductReading } from '../exchange/tradeReadings';
import { newsReferenceDestination } from '../navigation';
import { marketPrice } from '../resources/market';
import { resolveResourceProfile } from '../resources/model';
import { createInitialGameState } from '../worldData';
import { activityCatalogue, economicActivityReading, tradeProductActivities } from './activityReadings';
import { ACTIVITIES } from './activities';
import { developmentReading, stepDevelopment } from './development';
import { count } from './labor';
import { productionByActivity } from './queries';

const initial = createInitialGameState('playing', 42);
const closed = advanceEconomyAndConstruction({ ...initial, currentDate: addMonths(initial.currentDate, 1) });
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);

test('el desglose territorial conserva el objetivo real, los límites y el ajuste mensual del motor', () => {
  const economy = closed.territorialEconomy!;
  const national = developmentReading(economy)!;
  assert.equal(national.snapshot.developmentTechnology, initial.nations[initial.playerNationId].technology);
  for (const { id, weight } of national.rows) {
    const region = developmentReading(economy, id)!;
    assert.ok(weight > 0);
    assert.equal(region.factors?.length, 7);
    assert.equal(region.factors?.[0].points, 12);
    near(region.factors!.reduce((sum, factor) => sum + factor.points, 0) + region.limitChange!, region.target!);
    near(stepDevelopment(region.previousScore!, region.target!), region.effective);
    assert.equal(region.effective, national.snapshot.regions[id].development);
  }
  near(national.rows.reduce((sum, row) => sum + row.weight, 0), 1);
  near(national.rows.reduce((sum, row) => sum + row.weight * row.figures.development, 0), national.effective);
  near(national.rows.reduce((sum, row) => sum + row.weight * row.calculation!.target, 0), national.target!);
  near(national.factors!.reduce((sum, factor) => sum + factor.points, 0) + national.limitChange!, national.target!);
  const restored = deserializeCampaign(serializeCampaign(closed));
  assert.deepEqual(developmentReading(restored.territorialEconomy!)!.factors, national.factors);
  const legacy = { ...economy, history: { ...economy.history, monthly: [{ ...national.snapshot, developmentTechnology: undefined }] } };
  assert.equal(developmentReading(legacy)!.effective, national.effective);
  assert.equal(developmentReading(legacy)!.target, undefined);
});

test('las 112 actividades, incluidas las ausentes, consultan los mismos valores territoriales y un destino propio', () => {
  assert.equal(ACTIVITIES.length, 112);
  for (const state of [initial, closed]) {
    const catalog = activityCatalogue(state);
    assert.equal(new Set(catalog.map(row => row.definition.id)).size, 112);
    assert.ok(catalog.some(row => !row.figures));
    const authoritative = new Map(productionByActivity(Object.values(state.territorialEconomy!.regions))
      .map(row => [row.definition.id, row]));
    for (const { definition, figures } of catalog) {
      const read = economicActivityReading(state, definition.id)!;
      assert.deepEqual(read.figures, authoritative.get(definition.id));
      assert.deepEqual(read.figures, figures);
      if (figures) {
        near(read.rows.reduce((sum, region) => sum + region.valueAdded, 0), figures.valueAdded);
        assert.equal(read.rows.reduce((sum, region) => sum + region.employed, 0), count(figures.employed));
      } else {
        assert.equal(read.presence, false);
        assert.equal(read.utilisation, undefined);
        assert.equal(read.supply, undefined);
      }
      assert.deepEqual(newsReferenceDestination(state, { kind: 'economic-activity', id: definition.id }),
        { window: { menu: 'indicadores', id: 'estado-nacion' }, focusId: `economia:actividad:${definition.id}` });
      assert.ok(read.markets.every(id => tradeProductReading(state, id)));
    }
  }
  const car = economicActivityReading(closed, 'automocion')!;
  assert.ok(car.inputs.some(item => item.product === 'act/electronica' && item.canOpen));
  assert.ok(!car.inputs.some(item => item.product === 'act/siderurgia'));
  assert.ok(tradeProductActivities(closed, 'electricidad').some(row => row.activity.id === 'nuclear' && row.role === 'producer'));
  assert.ok(tradeProductActivities(closed, 'viajes').some(row => row.activity.id === 'alojamiento' && row.role === 'tourism'));
  assert.equal(tradeProductActivities(closed, 'act/automocion').length, 1);
});

test('la ordenación de la producción usa precios de partida y mantiene separadas las unidades sin valoración', () => {
  const gas = tradeProductReading(closed, 'gas')!;
  const goods = tradeProductReading(closed, 'act/automocion')!;
  const quote = resolveResourceProfile(closed.territorialEconomy!.resources!)!.market.gas!;
  near(gas.productionReferenceValue!, gas.production! * (quote.price ?? marketPrice('gas')) * usdPerEuro / 1e6);
  assert.equal(goods.productionReferenceValue, goods.production);
  const newPrice = { ...closed, exchange: { ...closed.exchange!, products: closed.exchange!.products.map(product =>
    product.id === 'gas' ? { ...product, price: product.price * 3 } : product) } };
  assert.notEqual(tradeProductReading(newPrice, 'gas')!.referenceUSD, gas.referenceUSD);
  assert.equal(tradeProductReading(newPrice, 'gas')!.productionReferenceValue, gas.productionReferenceValue);
  const product = (id: string, unit: NonNullable<TradeProductReading['unit']>, amount: number): TradeProductReading =>
    ({ ...gas, id, name: id, unit, production: amount, productionReferenceValue: undefined });
  const tonnes = [product('Mineral A', 't', 7_000), product('Mineral B', 't', 2_000)];
  const energy = product('Energía', 'MWh', 300_000);
  const all = [gas, goods, ...tonnes, energy];
  assert.deepEqual(orderProduction(all, 'higher').find(group => group.measure === 't')?.rows, tonnes);
  assert.deepEqual(orderProduction(all, 'lower').find(group => group.measure === 't')?.rows, tonnes.slice().reverse());
  assert.deepEqual(orderProduction(all, 'higher').find(group => group.measure === 'MWh')?.rows, [energy]);
  const traded = tradeProductIds(closed).flatMap(id => tradeProductReading(closed, id) ?? []).filter(row => row.production !== undefined);
  for (const order of ['higher', 'lower', 'name'] as const) {
    assert.equal(orderProduction(traded, order).flatMap(group => group.rows).length, traded.length);
  }
});
