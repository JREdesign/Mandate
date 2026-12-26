import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addMonths, daysBetween } from '../calendar';
import { LAW_BY_ID } from '../civicData';
import { advanceEconomyAndConstruction, evaluateConstruction, proposeConstruction, setConstructionStatus } from '../construction';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { planExchange } from '../exchange/trade';
import { treasuryLaws } from '../finance/treasury';
import { ministryPlans, setFunding, spendingSchedule } from '../finance/spending';
import { total } from '../finance/ledger';
import { evaluateLawForecast, lawForecastReference } from '../lawForecast';
import { billOutlook, castPlenaryVote, hasSimpleMajority, projectOrdinaryApproval, proposeBill } from '../legislation';
import { reviewManagement } from '../management/model';
import { currentValue, openingLawValue, policyDirection, taxProposal, validValue } from '../policies';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import { createInitialGameState } from '../worldData';
import type { BillText, GameState } from '../types';
import { transportBudgetItem } from './budget';
import { transportAreas, transportInventories } from './catalog';
import { transportReceipts } from './fiscal';
import { inventoryPosition, inventoryTotal, openingInventory, ordinaryInventory, strategicInventory } from './inventory';
import { TRANSPORT_LAWS } from './laws';
import { quoteTransportBudget, setTransportBudget, transportMoney, transportOverview } from './portfolio';
import { SPAIN_ORDINARY_NETWORK } from './profiles';
import { closeTransportServices, transportAccessChanges, transportObservation, transportServices, transportState } from './services';

const start = (seed = 42) => createInitialGameState('playing', seed);
const month = (state: GameState) => advanceEconomyAndConstruction({ ...state, currentDate: addMonths(state.currentDate.slice(0, 7) + '-01', 1) });
const clone = (state: GameState) => deserializeCampaign(serializeCampaign(state))!;
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} vs ${b}`);
const draft = (lawId: string, value: number): BillText => ({ lawId, value, amended: false });

test('el catálogo de Transporte tiene quince leyes con identificador común, controles y aperturas de país válidas', () => {
  const state = start();
  assert.equal(TRANSPORT_LAWS.length, 15);
  assert.equal(new Set(TRANSPORT_LAWS.map(law => law.policyId)).size, 15);
  for (const law of TRANSPORT_LAWS) {
    assert.equal(LAW_BY_ID[law.id], law);
    assert.ok(validValue(law.id, currentValue(state.civic, law.id)));
    assert.ok(validValue(law.id, law.control!.proposal));
    for (const country of ['250', '276', '620', '840', '076']) assert.ok(validValue(law.id, openingLawValue(law.id, country)));
  }
  for (const id of ['peajes', 'matriculacion', 'circulacion']) assert.equal(treasuryLaws.find(law => law.id === id), LAW_BY_ID[id]);
  assert.equal(openingLawValue('velocidad-ciudad', '724'), 30);
  assert.equal(openingLawValue('velocidad-ciudad', '250'), 50);
  assert.equal(validValue('velocidad-autovia', 20), false);
  assert.equal(policyDirection(draft('velocidad-autovia', 0), 120), 1);
});

test('varios tributos de Hacienda y la fiscalidad de Transporte usan el cierre real sin modificar el borrador', () => {
  const state = start();
  const before = serializeCampaign(state);
  const variants = [['irpf', 49], ['sociedades', 29], ['carburantes', 340], ['tabaco', 15], ['peajes', .03],
    ['matriculacion', 6], ['circulacion', 155], ['arancel', 6]] as const;
  for (const [id, value] of variants) {
    const text = taxProposal(state.civic, draft(id, value));
    const projected = evaluateLawForecast(lawForecastReference(state, id), text, billOutlook(state, text), currentValue(state.civic, id));
    assert.ok(projected.revenue! > 0, id);
    if (id === 'peajes' || id === 'matriculacion' || id === 'circulacion') {
      const current = transportReceipts(state)!.amount[id];
      const snapshot = projectOrdinaryApproval(state, text, currentValue(state.civic, id), 50);
      near(projected.revenue!, (transportReceipts(snapshot)!.amount[id] - current) * 12);
    }
  }
  const fares = draft('tarifa-transporte', 0);
  const proposal = evaluateLawForecast(lawForecastReference(state, fares.lawId), fares, billOutlook(state, fares), 1);
  assert.ok(proposal.spending! > 0);
  assert.ok(proposal.effects.some(effect => effect.id === 'purchase' || effect.id === 'coverage'));
  assert.equal(serializeCampaign(state), before);
});

test('una ley de Transporte usa el trámite ordinario, espera y repercusiones y conserva el texto al cargar', () => {
  const state = start();
  const variants = TRANSPORT_LAWS.map(law => draft(law.id, law.control!.proposal))
    .filter(text => currentValue(state.civic, text.lawId) !== text.value);
  const text = variants.find(text => hasSimpleMajority(billOutlook(state, text).result))!;
  assert.ok(text);
  const submitted = proposeBill(state, text.lawId, text.value);
  const bill = submitted.civic.bills[0];
  assert.equal(bill.lawId, text.lawId);
  assert.notEqual(currentValue(submitted.civic, text.lawId), text.value);
  const atPlenary = { ...submitted, currentDate: bill.voteDate, civic: { ...submitted.civic, plenary: { queue: [bill.id], result: null } } };
  const approved = castPlenaryVote(atPlenary, bill.id);
  assert.equal(approved.civic.history[0].status, 'aprobada');
  assert.equal(currentValue(approved.civic, text.lawId), text.value);
  assert.equal(currentValue(clone(approved).civic, text.lawId), text.value);
  assert.equal(proposeBill(approved, text.lawId, currentValue(state.civic, text.lawId)), approved);
});

test('las doce partidas reparten el tramo anterior y concilian devengo, ingresos y caja de Transporte', () => {
  const initial = start();
  assert.ok(canTakeDirectExecutiveDecision(initial));
  const { transporte: plan } = ministryPlans(initial);
  const planAreas = plan.transport!;
  assert.equal(planAreas.lines.length, 12);
  near(planAreas.adjustable, plan.discretionary);
  near(total(plan.fixed) + planAreas.adjustable, plan.monthly);
  assert.equal(setFunding(initial, 'transporte', 120), initial);
  assert.notEqual(setFunding(initial, 'educacion', 120), initial);
  const scheduled = spendingSchedule(initial).lines.filter(line => line.ministry === 'transporte');
  near(scheduled.filter(line => line.item.startsWith('Transporte · ')).reduce((sum, line) => sum + line.amount, 0), planAreas.execution);
  assert.equal(scheduled.some(line => line.item === 'Servicios' || line.item === 'Mantenimiento'), false);
  const first = month(initial);
  const period = first.finance!.monthly[0];
  const entries = first.finance!.entries.filter(item => item.ministry === 'transporte');
  near(period.ministryIncome!.transporte, entries.filter(item => item.kind === 'ingreso').reduce((sum, item) => sum + item.amount, 0));
  near(period.ministries.transporte, entries.filter(item => item.kind === 'gasto' || item.kind === 'devengo').reduce((sum, item) => sum + item.amount, 0));
  near(period.cash, period.opening + period.receipts - period.payments);
  near(transportOverview(first).current.expense, period.ministries.transporte);
  assert.ok(period.paidLines![`transporte/${transportBudgetItem('rural')}`] > 0);
});

test('cada partida cambia coste y servicio en ambos sentidos y respeta las obligaciones legales separadas', () => {
  const state = start();
  for (const id of transportAreas) {
    const low = quoteTransportBudget(state, id, 11)!, high = quoteTransportBudget(state, id, 38)!;
    assert.ok(low.change < 0 && high.change > 0, id);
    assert.ok(low.outcome < 0 && high.target > low.target, id);
    assert.equal(low.obligation, high.obligation);
  }
  const changed = setTransportBudget(state, 'publico', 10);
  assert.equal(transportBudgetItem('publico'), ministryPlans(changed).transporte.transport!.lines[0].item);
  assert.notEqual(changed, state);
  assert.deepEqual(changed.finance, state.finance);
  assert.equal(changed.transport!.levels.publico, 10);
  assert.equal(clone(changed).transport!.levels.publico, 10);
  assert.equal(transportServices(changed).modes.publico, transportServices(state).modes.publico);
});

test('la financiación de conservación actúa gradualmente y la gestión sostenida usa tres cierres de servicio', () => {
  let state = setTransportBudget(start(), 'conservacion-viaria', 1);
  const initial = transportState(state).condition.road;
  const funded = (s: GameState) => {
    const plan = ministryPlans(s).transporte.transport!;
    const schedule = spendingSchedule(s).lines.filter(line => line.ministry === 'transporte');
    const paid: Record<string, number> = {};
    for (const line of schedule) {
      const key = 'transporte/' + line.item;
      paid[key] = (paid[key] ?? 0) + line.amount;
    }
    return closeTransportServices({ ...s, currentDate: addMonths(s.currentDate, 1) }, plan, paid);
  };
  state = funded(state);
  const first = transportState(state).condition.road;
  assert.ok(first < initial && first > .95);
  assert.ok(!transportObservation(state));
  for (let i = 0; i < 10; i++) state = funded(state);
  const poorer = transportState(state).condition.road;
  assert.ok(poorer < first && poorer > .55);
  assert.ok(transportObservation(state)?.detail.includes('Media de tres cierres'));
  state = funded(setTransportBudget(state, 'conservacion-viaria', 50));
  assert.ok(transportState(state).condition.road > poorer);
});

test('objetivos agregados distribuyen cantidades enteras, reservan frentes y evitan duplicar obra comprometida', () => {
  const initial = start();
  const stock = ordinaryInventory(initial);
  const id = 'red-secundaria' as const;
  for (const key of transportInventories) near(inventoryTotal(openingInventory(initial), key), SPAIN_ORDINARY_NETWORK[key]);
  const existing = inventoryTotal(stock, id);
  const goal = { aggregate: id, target: existing + 60 };
  const quote = evaluateConstruction(initial, goal);
  assert.equal(quote.project?.ministry, 'transporte');
  if (quote.project?.ministry !== 'transporte') throw Error('Obra ausente');
  const parts = quote.project.aggregate!.allocations;
  assert.ok(parts.length > 3 && new Set(parts.map(part => part.amount)).size > 1);
  assert.equal(parts.reduce((sum, part) => sum + part.amount, 0), 60);
  const first = proposeConstruction(initial, goal);
  assert.equal(proposeConstruction(first, goal), first);
  const reduced = proposeConstruction(first, { ...goal, target: existing + 30 });
  assert.equal(reduced.construction!.projects.length, 1);
  assert.equal(inventoryPosition(reduced, id).committed, 60);
  const extended = proposeConstruction(reduced, { ...goal, target: existing + 85 });
  assert.equal(inventoryPosition(extended, id).committed, 85);
  assert.equal(extended.construction!.projects.length, 2);
  assert.equal(proposeConstruction(extended, { ...goal, target: existing - 1 }), extended);
  assert.deepEqual(clone(extended).construction, extended.construction);
  const cancelled = setConstructionStatus(extended, extended.construction!.projects[1].id, 'cancelado');
  assert.equal(inventoryPosition(cancelled, id).committed, 60);
  assert.ok(cancelled.finance!.entries.some(item => item.kind === 'liberación'));
  const noMoney = { ...first, nations: { ...first.nations, '724': { ...first.nations['724'], treasury: 0 } } };
  const blocked = month(noMoney);
  assert.equal(blocked.construction!.projects[0].progress, 0);
  assert.equal(blocked.construction!.projects[0].spent, 0);
});

test('una obra ordinaria entregada aumenta el inventario y los costes de conservación una sola vez', () => {
  const initial = start(731);
  const id = 'carril-bici';
  const quantity = 18;
  const existing = inventoryPosition(initial, id).existing;
  let state = proposeConstruction(initial, { aggregate: id, target: existing + quantity });
  const before = ministryPlans(state).transporte.transport!.upkeep.other;
  for (let i = 0; i < 24 && state.construction!.projects[0].status !== 'finalizado'; i++) {
    assert.equal(inventoryPosition(state, id).existing, existing);
    state = month(state);
  }
  const complete = state.construction!.projects[0];
  assert.equal(complete.status, 'finalizado');
  assert.equal(inventoryPosition(state, id).existing, existing + quantity);
  near(complete.spent, complete.cost);
  assert.ok(ministryPlans(state).transporte.transport!.upkeep.other > before);
  assert.equal(state.finance!.monthly.at(-1)?.lines['transporte/Conservación de otras ampliaciones'], undefined);
  assert.ok(month(state).finance!.monthly.at(-1)!.lines['transporte/Conservación de otras ampliaciones'] > 0);
  assert.ok(Object.values(transportAccessChanges(state)).some(item => item.fuel < 1));
  assert.ok(strategicInventory(state).every(row => row.national === row.reference));
  assert.equal(proposeConstruction(state, { aggregate: id, target: existing + quantity }), state);
});

test('los puertos petroleros requieren litoral compatible y afectan solo al mercado de combustibles', () => {
  const state = start();
  const proposal = { transportKind: 'puerto-petrolero', capacity: 3e6,
    points: [{ regionId: 'ES-ANDALUCIA', lon: -6.95, lat: 37.17, coastal: true }] } as const;
  const quoted = evaluateConstruction(state, { ...proposal, points: [...proposal.points] });
  assert.ok(quoted.project);
  assert.equal(evaluateConstruction(state, { ...proposal, points: [{ ...proposal.points[0], coastal: false }] }).project, undefined);
  if (quoted.project?.ministry !== 'transporte' || !quoted.project.asset) throw Error('Puerto ausente');
  const asset = quoted.project.asset;
  const withPort = { ...state, construction: { projects: [], sequence: 1, transport: { [asset.id]: asset } } };
  const normal = planExchange(state).context.markets;
  const installed = planExchange(withPort).context.markets;
  assert.equal(installed.gas?.price, normal.gas?.price);
  assert.ok(installed.petroleo!.price! < normal.petroleo!.price! || installed.derivados!.price! < normal.derivados!.price!);
  assert.equal(strategicInventory(withPort).find(row => row.kind === 'puerto')?.modelled, strategicInventory(state).find(row => row.kind === 'puerto')?.modelled);
});

test('Transporte produce los mismos cierres, efectos e históricos con ambos relojes y tras cargar', () => {
  const state = setTransportBudget(start(), 'rural', 15);
  const until = addMonths(state.currentDate, 4);
  const normal = advanceRealTimeMinutes(state, daysBetween(state.currentDate, until) * 1440).nextState;
  let fast = clone(state);
  for (let frames = 0; fast.currentDate < until && frames < 160; frames++) fast = advanceFastForwardTick(fast, until, 'month').nextState;
  assert.equal(fast.currentDate, until);
  assert.deepEqual(fast.transport, normal.transport);
  assert.deepEqual(fast.finance!.monthly.map(period => period.paidLines), normal.finance!.monthly.map(period => period.paidLines));
  assert.deepEqual(JSON.parse(JSON.stringify(reviewManagement(fast).civic.management)), JSON.parse(JSON.stringify(normal.civic.management)));
  assert.ok(normal.civic.management!.areas.transport?.observation);
});

test('el informe de conservación explica que se trata de una previsión anual y mantiene su destino', () => {
  const state = start(42);
  const before = serializeCampaign(state);
  const overview = transportOverview(state);
  assert.equal(overview.attention.length, 0);
  assert.match(overview.assessment, /presupuesto ordinario prevé dedicar el 14,8 % al mantenimiento/);
  const [advice] = overview.advice;
  assert.equal(advice.id, 'conservation');
  assert.equal(advice.tone, 'opportunity');
  const plan = overview.plan.transport!;
  const cost = plan.lines.filter(line => line.id.startsWith('conservacion-')).reduce((n, line) => n + line.planned, 0)
    + plan.baseMaintenance + total(plan.upkeep);
  assert.ok(advice.finding.includes(transportMoney(cost * 12) + ' al año'));
  assert.ok(advice.finding.includes('previsto'));
  assert.deepEqual(advice.action.target, { tab: 'presupuestos', area: 'conservacion-viaria' });
  assert.equal(serializeCampaign(state), before);
});
