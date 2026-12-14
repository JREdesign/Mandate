import assert from 'node:assert/strict';
import test from 'node:test';
import { addMonths } from '../calendar.ts';
import { LAWS } from '../civicData.ts';
import { taxActive } from '../policies.ts';
import type { GameState } from '../types.ts';
import { createInitialGameState } from '../worldData.ts';
import { TAX_BASES } from './catalog.ts';
import { executeDebt, quoteDebt } from './debt.ts';
import { closePeriod, post } from './ledger.ts';
import { fiscalRatio, reports } from './reports.ts';
import { treasuryLaws, treasuryOverview } from './treasury.ts';
import type { Posting } from './types.ts';

const start = () => createInitialGameState('playing', 42);
const sum = (rows: { amount: number }[]) => rows.reduce((total, row) => total + row.amount, 0);
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);

function close(state: GameState, lines: Posting[]) {
  const recorded = post(state, lines);
  const date = addMonths(recorded.finance!.current.date, 1);
  return { ...recorded, currentDate: date, finance: closePeriod(recorded.finance!, date) };
}

test('Legislación de Hacienda incluye impuestos vigentes e inactivos y todas sus disposiciones', () => {
  const state = start();
  const ids = treasuryLaws.map(law => law.id);
  const expected = new Set([...Object.keys(TAX_BASES), ...LAWS.filter(law => law.ministry === 'hacienda' && !law.legacy).map(law => law.id)]);
  assert.deepEqual(new Set(ids), expected);
  assert.equal(ids.length, expected.size);
  const inactive = ids.filter(id => id in TAX_BASES && !taxActive(state.civic, id));
  assert.deepEqual(inactive.sort(), ['alcohol', 'tabaco']);
});

test('el resumen distingue la posición de apertura del gasto ordinario estimado y consulta sin escribir', () => {
  const state = start();
  const snapshot = structuredClone(state);
  const overview = treasuryOverview(state);
  assert.equal(overview.cash, state.nations[state.playerNationId].treasury);
  assert.equal(overview.debt, state.finance!.current.debt);
  assert.equal(overview.taxChange, undefined);
  assert.equal(overview.balanceRatio, undefined);
  assert.equal(sum(overview.income), 0);
  assert.equal(overview.planned, true);
  near(sum(overview.expenses), reports(state).expectedExpense / 12);
  assert.deepEqual(overview.notices, []);
  assert.deepEqual(state, snapshot);
});

test('los cierres actualizan la recaudación, el saldo y el reparto sin contar emisiones como ingresos', () => {
  const financed = executeDebt(start(), { kind: 'emisión', creditor: 'nacional', amount: 10 });
  const january = close(financed, [
    { kind: 'ingreso', item: 'iva', amount: 10 },
    { kind: 'gasto', ministry: 'sanidad', item: 'Servicios', amount: 15 },
  ]);
  const february = close(january, [
    { kind: 'ingreso', item: 'iva', amount: 8 },
    { kind: 'gasto', ministry: 'sanidad', item: 'Servicios', amount: 14 },
  ]);
  const march = close(february, [
    { kind: 'ingreso', item: 'iva', amount: 12 },
    { kind: 'gasto', ministry: 'sanidad', item: 'Servicios', amount: 20 },
    { kind: 'gasto', ministry: 'transporte', item: 'Obras', amount: 2 },
  ]);
  assert.equal(treasuryOverview(january).taxChange, undefined);
  near(treasuryOverview(february).taxChange!, -20);
  const overview = treasuryOverview(march);
  near(overview.taxChange!, 50);
  assert.equal(overview.balanceRatio, fiscalRatio(march.finance!));
  assert.equal(overview.planned, false);
  near(sum(overview.income), 30);
  near(sum(overview.expenses), 51);
  const warning = overview.notices.find(notice => notice.kind === 'deficit');
  assert.equal(warning?.balance, -21);
  assert.deepEqual(warning?.spendingRise, { id: 'sanidad', name: 'Sanidad', increase: 6 });
});

test('la caja insuficiente abre solo operaciones con oferta y autoridad vigentes', () => {
  const state = start();
  const drained = post(state, [{ kind: 'adquisición', item: 'Activo de control', amount: state.finance!.current.cash - 5 }]);
  const snapshot = structuredClone(drained);
  const view = treasuryOverview(drained);
  const risk = view.notices.find(notice => notice.kind === 'coverage');
  assert.ok(risk?.financing);
  assert.equal(risk.gap, view.due - view.cash);
  assert.ok(risk.financing.request.amount <= risk.gap);
  assert.equal(quoteDebt(drained, risk.financing.request).error, '');
  const opposition = { ...drained, politics: { ...drained.politics, playerRole: 'oposicion' as const } };
  const unavailable = treasuryOverview(opposition).notices.find(notice => notice.kind === 'coverage');
  assert.ok(unavailable);
  assert.equal(unavailable.financing, undefined);
  assert.deepEqual(drained, snapshot);
});

test('la amortización sugerida depende de caja y saldo y desaparece al perder margen', () => {
  const state = close(start(), [{ kind: 'ingreso', item: 'iva', amount: 20 }, { kind: 'gasto', item: 'Servicios', amount: 10 }]);
  const opportunity = treasuryOverview(state).notices.find(notice => notice.kind === 'repayment');
  assert.ok(opportunity);
  assert.equal(quoteDebt(state, opportunity.review.request).error, '');
  assert.equal(opportunity.review.request.debtId, 'inicial-2');
  const drained = post(state, [{ kind: 'adquisición', item: 'Activo de control', amount: state.finance!.current.cash }]);
  assert.ok(!treasuryOverview(drained).notices.some(notice => notice.kind === 'repayment'));
});
