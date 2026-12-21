import assert from 'node:assert/strict';
import test from 'node:test';
import { changeGovernmentPact } from '../governance';
import { billOutlook, castPlenaryVote, hasSimpleMajority, projectOrdinaryApproval, proposeBill } from '../legislation';
import { currentValue } from '../policies';
import { resolveRepercussions } from '../repercussions';
import type { BillText, GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { evaluateVatConsequences, vatForecastReference } from './vatConsequences';

const reform = (value: number): BillText => ({ lawId: 'iva', amended: false, taxAction: 'modificar', value });

test('la previsión del IVA invierte las señales fiscales y de consumo sin cambiar la campaña', () => {
  const state = createInitialGameState('playing', 42);
  const saved = structuredClone(state);
  const reference = vatForecastReference(state);
  const current = currentValue(state.civic, 'iva');
  const lower = reform(18);
  const higher = reform(24);
  const reduction = evaluateVatConsequences(reference, lower, billOutlook(state, lower), current);
  const increase = evaluateVatConsequences(reference, higher, billOutlook(state, higher), current);

  assert.ok(reduction.annualRevenue! < 0 && increase.annualRevenue! > 0);
  assert.ok(reduction.pricePressure < 0 && increase.pricePressure > 0);
  assert.ok(reduction.purchasing > 0 && increase.purchasing < 0);
  assert.ok(reduction.consumption! > 0 && increase.consumption! < 0);
  assert.ok(reduction.groupChanges.some(change => change > 0));
  assert.ok(increase.groupChanges.some(change => change < 0));
  assert.deepEqual(state, saved);
});

test('la proyección de aprobación usa la misma primera reacción que la ley aplicada', () => {
  const initial = createInitialGameState('playing', 42);
  const submitted = proposeBill(initial, 'iva', 24);
  const bill = submitted.civic.bills[0];
  const state: GameState = { ...submitted, currentDate: bill.voteDate,
    civic: { ...submitted.civic, plenary: { queue: [bill.id], result: null } } };
  const outlook = billOutlook(state, bill, bill.pledges);
  assert.equal(hasSimpleMajority(outlook.result), true);
  const preview = projectOrdinaryApproval(state, bill, bill.originalValue, outlook.publicSupport);
  const approved = castPlenaryVote(state, bill.id);
  const reception = approved.civic.pendingRepercussions.find(item => item.policyId === 'iva')!;
  const received = resolveRepercussions({ ...approved, currentDate: reception.date, minutesOfDay: reception.minute }).state;
  assert.equal(currentValue(preview.civic, 'iva'), bill.value);
  assert.deepEqual(preview.civic.attention, received.civic.attention);
  assert.deepEqual(preview.civic.satisfaction, received.civic.satisfaction);
  const playerId = state.constitution.playerPersonId;
  const wellbeing = state.civic.contacts.find(person => person.id === playerId)!.wellbeing!;
  const previewWellbeing = preview.civic.contacts.find(person => person.id === playerId)!.wellbeing;
  const approvedWellbeing = approved.civic.contacts.find(person => person.id === playerId)!.wellbeing!;
  assert.deepEqual(previewWellbeing, wellbeing);
  assert.ok(approvedWellbeing.stress < wellbeing.stress);
  assert.deepEqual(preview.civic.contacts, approved.civic.contacts.map(person =>
    person.id === playerId ? { ...person, wellbeing } : person));
  assert.equal(preview.civic.bills.length, 0);
  assert.equal(state.civic.bills.length, 1);
  assert.equal(preview.civic.pendingRepercussions, state.civic.pendingRepercussions);
  assert.equal(preview.civic.history, state.civic.history);
  assert.equal(preview.leader.popularity, state.leader.popularity);
});

test('un recuento en contra no convierte la previsión de aprobación en una derrota personal', () => {
  const state = changeGovernmentPact(createInitialGameState('playing', 42), 'sumar');
  const text = reform(18);
  const outlook = billOutlook(state, text);
  assert.equal(hasSimpleMajority(outlook.result), false);
  const differentCount = { ...outlook, result: { ...outlook.result, yes: outlook.result.no, no: outlook.result.yes } };
  const reference = vatForecastReference(state);
  const current = currentValue(state.civic, 'iva');
  const forecast = evaluateVatConsequences(reference, text, outlook, current);
  assert.deepEqual(forecast, evaluateVatConsequences(reference, text, differentCount, current));
  assert.ok(forecast.purchasing > 0);
  assert.ok(forecast.relationshipChanges.some(change => change > 0));
  assert.equal(state.civic.president.modifiers.some(modifier => modifier.id.startsWith('derrota-parlamentaria-')), false);
});
