import assert from 'node:assert/strict';
import test from 'node:test';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction } from '../construction';
import { MINISTRIES } from '../ministries';
import { createInitialGameState } from '../worldData';
import { JUDICIAL_FINES } from './catalog';
import { post, total } from './ledger';
import { ministryFiscalPeriods, reports } from './reports';
import { ministryPlannedLines } from './spending';

const start = createInitialGameState('playing', 42);
const close = advanceEconomyAndConstruction({ ...start, currentDate: addMonths(start.currentDate, 1) });
const closeTo = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-10, `${actual} != ${expected}`);

test('las dieciséis cuentas ministeriales concilian dotación, movimientos e historial con Hacienda', () => {
  const { plans } = reports(start);
  const { ytd } = reports(close);
  assert.ok(ytd.income > 0);
  for (const { id } of MINISTRIES) {
    if (id === 'hacienda') continue;
    const opening = ministryFiscalPeriods(start, id);
    assert.equal(opening.current.months, 0, id);
    assert.equal(opening.current.expense, 0, id);
    assert.equal(opening.history.monthly.length, 0, id);
    assert.equal(opening.history.annual.length, 0, id);
    closeTo(total(ministryPlannedLines(id, plans[id])), plans[id].monthly);
    const closing = ministryFiscalPeriods(close, id);
    assert.equal(closing.current.months, 1, id);
    assert.equal(closing.current.expense, ytd.ministries[id] ?? 0, id);
    assert.equal(closing.history.monthly[0].expense, close.finance!.monthly[0].ministries[id] ?? 0, id);
    assert.equal(closing.current.income, ytd.ministryIncome?.[id] ?? 0, id);
    closeTo(total(closing.current.lines), closing.current.expense);
  }
  assert.equal(ministryFiscalPeriods(close, 'exteriores').current.income, 0);
});

test('los pagos de obras son parte del gasto y los devengos y compromisos se distinguen del pago', () => {
  const recorded = post(close, [
    { ministry: 'exteriores', kind: 'gasto', item: 'Obras en el extranjero', amount: .008 },
    { ministry: 'exteriores', kind: 'devengo', item: 'Servicio exterior', amount: .002 },
    { ministry: 'exteriores', kind: 'atrasos', item: 'Servicio exterior', amount: .001 },
    { ministry: 'exteriores', kind: 'ingreso', item: 'Abono de prueba', amount: .004 },
    { ministry: 'hacienda', kind: 'ingreso', item: 'arancel', amount: .3 },
  ]);
  const accounts = ministryFiscalPeriods(recorded, 'exteriores');
  const before = ministryFiscalPeriods(close, 'exteriores');
  closeTo(accounts.current.paidLines!['Obras en el extranjero'], .008);
  closeTo(accounts.current.expense - before.current.expense, .01);
  closeTo(total(accounts.current.paidLines!) - total(before.current.paidLines!), .008);
  closeTo(total(accounts.current.lines), accounts.current.expense);
  closeTo(accounts.current.income, .004);
  assert.deepEqual(accounts.current.sources, {});
  const legacy = { ...recorded, finance: { ...recorded.finance!,
    monthly: recorded.finance!.monthly.map(period => ({ ...period, paidLines: undefined })) } };
  assert.equal(ministryFiscalPeriods(legacy, 'exteriores').current.paidLines, undefined);
});

test('los ingresos estatales conservan su atribución y las partidas antiguas no se cuentan dos veces', () => {
  const recorded = post(start, [
    { ministry: 'justicia', kind: 'ingreso', item: JUDICIAL_FINES, amount: .008 },
    { ministry: 'hacienda', kind: 'ingreso', item: 'sociedades', amount: .3 },
    { ministry: 'justicia', kind: 'gasto', item: 'Justicia · Tribunales y juzgados', amount: .004 },
    { ministry: 'justicia', kind: 'devengo', item: 'Tribunales y juzgados', amount: .002 },
  ]);
  const { current } = ministryFiscalPeriods(recorded, 'justicia');
  closeTo(current.sources[JUDICIAL_FINES], .008);
  closeTo(current.income, .008);
  closeTo(current.lines['Tribunales y juzgados'], .006);
  closeTo(current.paidLines!['Tribunales y juzgados'], .004);
  assert.equal(ministryFiscalPeriods(recorded, 'economia').current.income, 0);
  const old = { ...recorded, finance: { ...recorded.finance!, current: { ...recorded.finance!.current, ministryIncome: undefined } } };
  assert.equal(ministryFiscalPeriods(old, 'justicia').current.income, current.income);
  assert.equal(ministryFiscalPeriods(old, 'economia').current.income, 0);
});
