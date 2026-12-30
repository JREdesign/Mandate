import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addDays, addMonths } from '../calendar';
import { advanceEconomyAndConstruction } from '../construction';
import { bilateralRelation, changeBilateralRelation } from '../diplomacy/relations';
import { newsReferenceDestination } from '../navigation';
import { expireTemporaryRecords } from '../retention';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import { createInitialGameState } from '../worldData';
import { openTradeAgreement } from './agreementRecords';
import { activeAgreement, cancelPolicy, evaluatePolicy, policyExposure, policyMarketReference, proposePolicy, sanctionRelationImpact,
  tradePolicyId } from './policy';
import { union } from './profiles';
import { tradeProductReading } from './tradeReadings';

const opening = createInitialGameState('playing', 42);
const state = advanceEconomyAndConstruction({ ...opening, currentDate: addMonths(opening.currentDate, 1) });
const embargo = { kind: 'embargo', partner: '012', product: 'gas' } as const;
const tariff = { ...embargo, kind: 'arancel', rate: 10 } as const;

function verifyDuty(result: typeof state, partner: string, product: string, expectedRate: number) {
  const goods = result.exchange!.products.find(row => row.id === product)!;
  const base = 3;
  const expected = goods.partners.filter(row => !union.has(row.partner)).reduce((sum, row) => {
    const rate = row.partner === partner ? expectedRate : base;
    return sum + row.imports * rate / (100 + rate);
  }, 0);
  assert.ok(Math.abs(goods.tariff - expected) < 1e-8);
  assert.equal(result.finance!.monthly.at(-1)?.sources.arancel, result.exchange!.history.monthly.at(-1)?.tariffs);
}

test('el arancel de petróleo empieza en mayo y una retirada posterior se refleja en el balance de su mes', () => {
  const request = { kind: 'arancel', product: 'petroleo', partner: '840', rate: 15 } as const;
  const filed = proposePolicy(state, request);
  const id = tradePolicyId(state, request);
  assert.ok(bilateralRelation(filed, request.partner)! < bilateralRelation(state, request.partner)!);
  let campaign = deserializeCampaign(serializeCampaign(filed));
  const runTo = (date: string) => {
    while (campaign.currentDate < date) {
      const { nextState } = advanceFastForwardTick(campaign, date, 'month');
      assert.ok(nextState.currentDate > campaign.currentDate);
      campaign = nextState;
    }
  };
  runTo('2027-05-01');
  const agreement = campaign.exchange!.agreements.find(row => row.id === id)!;
  assert.ok(activeAgreement(agreement, campaign.currentDate));
  assert.match(tradeProductReading(campaign, request.product)!.period!, /abril de 2027/);
  verifyDuty(campaign, request.partner, request.product, 3);
  runTo('2027-06-01');
  assert.match(tradeProductReading(campaign, request.product)!.period!, /mayo de 2027/);
  verifyDuty(campaign, request.partner, request.product, 15);
  campaign = deserializeCampaign(serializeCampaign(campaign));
  runTo('2027-06-15');
  campaign = cancelPolicy(campaign, id);
  assert.equal(campaign.exchange!.agreements.find(row => row.id === id)?.cancelled, '2027-06-15');
  runTo('2027-07-01');
  verifyDuty(campaign, request.partner, request.product, 3);
});

test('la exposición de la sanción concilia las rutas observadas y distingue el rechazo de un impedimento', () => {
  const gas = state.exchange!.products.find(product => product.id === embargo.product)!;
  const algeria = gas.partners.find(flow => flow.partner === embargo.partner)!;
  const exposure = policyExposure(state, embargo);
  assert.equal(exposure.imports, algeria.imports);
  assert.equal(exposure.exports, algeria.exports);
  assert.ok(exposure.partnerShare! > 0 && exposure.partnerShare! < 1);
  assert.match(evaluatePolicy(state, { ...embargo, partner: '250' }).error!, /mercado único/);
  const denial = evaluatePolicy(state, embargo);
  assert.equal(denial.error, undefined);
  assert.equal(denial.accepted, false);
  assert.match(denial.reason, /40 puntos.*48.*restricciones comerciales/);
  assert.match(evaluatePolicy(state, { ...tariff, rate: 20 }).reason, /20 %.*15 %/);
  const hostile = changeBilateralRelation(state, embargo.partner, -35, 'Prueba de relación bilateral');
  assert.match(evaluatePolicy(hostile, embargo).reason, /por debajo de 40 puntos/);
  assert.deepEqual(newsReferenceDestination(state, policyMarketReference('gas')),
    { window: { menu: 'indicadores', id: 'estado-nacion' }, focusId: 'economia:produccion-comercio:gas' });
});

test('la medida registra el cambio aplicado, distingue la vigencia y conserva el rechazo mientras impide reintentar', () => {
  const filed = proposePolicy(state, tariff);
  const id = tradePolicyId(state, tariff);
  const entry = filed.exchange!.agreements.find(a => a.id === id)!;
  const preview = sanctionRelationImpact(state, tariff, true);
  assert.ok(preview < 0);
  assert.equal(entry.policyRelationChange, preview);
  assert.equal(Math.round((bilateralRelation(filed, entry.partner)! - bilateralRelation(state, entry.partner)!) * 100) / 100, preview);
  assert.equal(openTradeAgreement(entry, state.currentDate), true);
  assert.equal(activeAgreement(entry, state.currentDate), false);
  assert.equal(activeAgreement(entry, entry.effective), true);
  const withdrawn = cancelPolicy(filed, id);
  const old = withdrawn.exchange!.agreements.find(row => row.id === id)!;
  assert.ok(old.withdrawalRelationChange! > 0 && !openTradeAgreement(old, withdrawn.currentDate));
  assert.equal(cancelPolicy(withdrawn, id), withdrawn);
  const denied = proposePolicy(state, embargo);
  const deniedId = tradePolicyId(state, embargo);
  const at = (date: string) => expireTemporaryRecords({ ...denied, currentDate: date, newsFeed: [], civic: {
    ...denied.civic, pendingRepercussions: [],
  } });
  const recently = at(addMonths(state.currentDate, 2));
  assert.ok(recently.exchange!.agreements.some(row => row.id === deniedId));
  assert.match(evaluatePolicy(recently, embargo).error!, /Tras el rechazo/);
  assert.ok(!openTradeAgreement(recently.exchange!.agreements.find(row => row.id === deniedId)!, recently.currentDate));
  assert.ok(!at(addMonths(state.currentDate, 3)).exchange!.agreements.some(row => row.id === deniedId));
});

test('el día de vencimiento publica una sola noticia con expediente y mercado en ambos relojes', () => {
  const filed = proposePolicy(state, tariff);
  const id = tradePolicyId(state, tariff);
  const end = filed.exchange!.agreements.find(a => a.id === id)!.end;
  const ready = { ...filed, currentDate: addDays(end, -1), minutesOfDay: 1_439, agenda: [],
    exchange: { ...filed.exchange!, shocks: [{ kind: 'restriccion' as const, target: '840', intensity: .4, start: addMonths(end, -1), end }] } };
  const clock = advanceRealTimeMinutes(ready, 1).nextState;
  const fast = advanceFastForwardTick(ready, end, 'week').nextState;
  for (const result of [clock, fast]) {
    assert.equal(result.currentDate, end);
    const newsId = `${id}-vencimiento`;
    const articles = result.newsFeed.filter(news => news.id === newsId);
    assert.equal(articles.length, 1);
    assert.equal(articles[0].date, end);
    assert.ok(articles[0].references?.some(ref => ref.kind === 'trade-agreement' && ref.id === id));
    assert.deepEqual(articles[0].editorial?.context, [{ kind: 'trade-agreement', id }, policyMarketReference('gas')]);
    assert.equal(result.newsFeed.filter(news => news.id === `restriccion-exterior-840-${end}-vencimiento`).length, 1);
    assert.ok(result.exchange!.agreements.some(row => row.id === id));
    assert.ok(!openTradeAgreement(result.exchange!.agreements.find(row => row.id === id)!, end));
    verifyDuty(result, tariff.partner, tariff.product, tariff.rate);
    const next = advanceRealTimeMinutes(result, 24 * 60).nextState;
    assert.equal(next.newsFeed.filter(news => news.id === newsId).length, 1);
  }
});
