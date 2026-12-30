import assert from 'node:assert/strict';
import test from 'node:test';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction } from '../construction';
import { createInitialGameState } from '../worldData';
import { foreignAccounts } from './foreignAccounts';
import { post, total } from './ledger';
import { reports } from './reports';

const start = createInitialGameState('playing', 42);
const close = advanceEconomyAndConstruction({ ...start, currentDate: addMonths(start.currentDate, 1) });
const closeTo = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);

test('Exteriores identifica el presupuesto de apertura y lee los cierres de Hacienda', () => {
  const opening = foreignAccounts(start)!;
  assert.equal(opening.hasAccounts, false);
  assert.equal(opening.history.monthly.length, 0);
  closeTo(opening.annualOrdinary, reports(start).plans.exteriores.monthly * 12);
  closeTo(total(opening.annualAllocations), opening.annualOrdinary);
  const closing = foreignAccounts(close)!;
  assert.equal(closing.hasAccounts, true);
  assert.equal(closing.current.expense, reports(close).ytd.ministries.exteriores);
  assert.equal(closing.history.monthly[0].expense, close.finance!.monthly[0].ministries.exteriores);
  assert.ok(close.finance!.monthly[0].income > 0);
  assert.equal(closing.current.income, 0);
});

test('los pagos de obras son parte del gasto y los devengos y compromisos se distinguen del pago', () => {
  const recorded = post(close, [
    { ministry: 'exteriores', kind: 'gasto', item: 'Obras en el extranjero', amount: .008 },
    { ministry: 'exteriores', kind: 'devengo', item: 'Servicio exterior', amount: .002 },
    { ministry: 'exteriores', kind: 'atrasos', item: 'Servicio exterior', amount: .001 },
    { ministry: 'exteriores', kind: 'ingreso', item: 'Abono de prueba', amount: .004 },
    { ministry: 'hacienda', kind: 'ingreso', item: 'arancel', amount: .3 },
  ]);
  const accounts = foreignAccounts(recorded)!;
  const before = foreignAccounts(close)!;
  closeTo(accounts.works!, .008);
  closeTo(accounts.current.expense - before.current.expense, .01);
  closeTo(accounts.paid! - before.paid!, .008);
  closeTo(total(accounts.current.lines), accounts.current.expense);
  closeTo(accounts.current.income, .004);
  assert.equal(accounts.committed, reports(recorded).ytd.commitments.exteriores ?? 0);
  const legacy = { ...recorded, finance: { ...recorded.finance!,
    monthly: recorded.finance!.monthly.map(period => ({ ...period, paidLines: undefined })) } };
  assert.equal(foreignAccounts(legacy)?.paid, undefined);
  assert.equal(foreignAccounts(legacy)?.works, undefined);
});
