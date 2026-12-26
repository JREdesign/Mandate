import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage.ts';
import { addMonths } from '../calendar.ts';
import { LAWS } from '../civicData.ts';
import { taxActive } from '../policies.ts';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation.ts';
import type { GameState } from '../types.ts';
import { createInitialGameState } from '../worldData.ts';
import { TAX_BASES } from './catalog.ts';
import { executeDebt, quoteDebt } from './debt.ts';
import { financeHistory, isInheritedFinance } from './history.ts';
import { closePeriod, post, principal, total } from './ledger.ts';
import { reports } from './reports.ts';
import { treasuryLaws, treasuryMilestones, treasuryOverview } from './treasury.ts';
import type { Posting } from './types.ts';

const start = () => createInitialGameState('playing', 42);
const sum = (rows: { amount: number }[]) => rows.reduce((total, row) => total + row.amount, 0);
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} ≠ ${expected}`);

function close(state: GameState, lines: Posting[], consumption?: number) {
  const recorded = post(state, lines);
  const f = recorded.finance!;
  const date = addMonths(f.current.date, 1);
  return { ...recorded, currentDate: date, finance: closePeriod({ ...f, current: { ...f.current, householdConsumption: consumption } }, date) };
}

test('Legislación de Hacienda incluye impuestos vigentes e inactivos y todas sus disposiciones', () => {
  const state = start();
  const ids = treasuryLaws.map(law => law.id);
  const expected = new Set([...Object.keys(TAX_BASES), ...LAWS.filter(law => law.ministry === 'hacienda' && !law.legacy).map(law => law.id)]);
  assert.deepEqual(new Set(ids), expected);
  assert.equal(ids.length, expected.size);
  const inactive = ids.filter(id => id in TAX_BASES && !taxActive(state.civic, id));
  assert.deepEqual(inactive.sort(), ['alcohol', 'peajes', 'tabaco']);
});

test('el histórico de apertura concilia los repartos y conserva las posiciones iniciales sin movimientos', () => {
  const state = start();
  const f = state.finance!;
  const snapshot = structuredClone(state);
  const { monthly, annual } = financeHistory(f, state.currentDate);
  const overview = treasuryOverview(state);
  assert.deepEqual(annual.map(year => year.date), ['2022-12-01', '2023-12-01', '2024-12-01', '2025-12-01', '2026-12-01']);
  assert.deepEqual(monthly.map(month => month.date), Array.from({ length: 12 }, (_, i) => addMonths('2026-01-01', i)));
  const last = monthly.at(-1)!;
  const year = annual.at(-1)!;
  for (const period of [...monthly, ...annual]) {
    assert.ok(isInheritedFinance(period));
    near(total(period.sources), period.income);
    near(Object.keys(TAX_BASES).reduce((sum, id) => sum + (period.sources[id] ?? 0), 0), period.taxes);
    near(total(period.ministries), period.expense);
    near(period.income - period.expense, period.balance);
    assert.equal(Object.keys(period.ministries).length, 17);
  }
  for (const field of ['income', 'expense', 'balance', 'taxes', 'interest'] as const) {
    near(monthly.reduce((total, month) => total + month[field], 0), year[field]);
  }
  for (const field of ['income', 'expenses'] as const) near(sum(overview[field]), year[field === 'income' ? 'income' : 'expense']);
  for (const field of ['cash', 'debt', 'nominal'] as const) {
    assert.equal(last[field], f.current[field]);
    assert.equal(year[field], f.current[field]);
  }
  assert.equal(principal(f.debts), year.debt);
  assert.equal(monthly[0].cash, undefined);
  assert.equal(f.current.income, 0);
  assert.deepEqual([f.monthly, f.annual, f.entries], [[], [], []]);
  assert.equal(overview.cash, state.nations[state.playerNationId].treasury);
  assert.equal(overview.comparison?.cadence, 'year');
  assert.ok(overview.taxChange! > 0);
  assert.ok(overview.fiscalBalance?.inherited && overview.fiscalBalance.ratio < 0);
  assert.equal(overview.budget?.date, year.date);
  assert.deepEqual(overview.advice.map(item => item.id), ['deficit', 'revenue']);
  assert.deepEqual(state, snapshot);
  const restored = deserializeCampaign(serializeCampaign(state))!;
  assert.deepEqual(financeHistory(restored.finance!, restored.currentDate), { monthly, annual });
});

test('los dos relojes registran el primer cierre una vez y continúan la serie heredada', () => {
  const state = { ...start(), currentDate: '2027-01-31' };
  const normal = advanceRealTimeMinutes(state, 1440).nextState;
  const fast = advanceFastForwardTick(state, '2027-02-01', 'month').nextState;
  assert.equal(normal.currentDate, '2027-02-01');
  assert.deepEqual(normal.finance, fast.finance);
  const f = normal.finance!;
  const observed = f.monthly[0];
  assert.deepEqual(f.monthly.map(month => month.date), ['2027-01-01']);
  assert.equal(observed.opening, state.finance!.current.cash);
  assert.ok(observed.householdConsumption! > 0);
  near(observed.opening + observed.receipts - observed.payments, observed.cash);
  assert.ok(f.entries.every(entry => entry.date >= '2027-01-01'));
  const overview = treasuryOverview(normal);
  assert.equal(overview.history.monthly.length, 13);
  assert.ok(isInheritedFinance(overview.history.monthly.at(-2)!));
  assert.equal(overview.history.monthly.at(-1), observed);
  assert.equal(overview.budget?.date, observed.date);
  assert.equal(overview.comparison?.previous.date, '2026-01-01');
  assert.ok(overview.fiscalBalance && !overview.fiscalBalance.inherited);
});

test('el reparto y el saldo usan periodos conciliados y no cuentan emisiones como ingresos', () => {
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
  const overview = treasuryOverview(march);
  assert.equal(overview.comparison?.previous.date, '2026-03-01');
  near(overview.taxChange!, (12 / overview.comparison!.previous.taxes - 1) * 100);
  near(overview.fiscalBalance!.ratio, -21 * 100 / march.finance!.current.nominal);
  assert.equal(overview.budget?.months, 3);
  near(sum(overview.income), 30);
  near(sum(overview.expenses), 51);
  for (const row of [...overview.income, ...overview.expenses]) {
    near(row.parts.reduce((sum, [, amount]) => sum + amount, 0), row.amount);
  }
  const warning = overview.advice.find(item => item.id === 'deficit');
  assert.match(warning!.finding, /21\.000 M USD/);
  assert.deepEqual(warning?.action.target, { kind: 'spending', ministry: 'sanidad' });
});

test('la valoración de Hacienda conserva los datos y el periodo de la observación sin alterar el parte registrado', () => {
  const state = close(start(), [{ kind: 'ingreso', item: 'iva', amount: 40 }]);
  const detail = 'Cuentas de campaña de 3 meses hasta enero de 2027. Deuda del 103,5 % del PIB (+2,1 pp en seis meses), saldo del -1,2 % del PIB al ritmo del periodo, intereses del 7,3 % de los ingresos, atrasos equivalentes al 0 % de un mes de gasto.';
  for (const level of [-.32, .32]) {
    const management = state.civic.management!;
    const campaign: GameState = { ...state, finance: { ...state.finance!, current: { ...state.finance!.current, cash: 10000 } },
      civic: { ...state.civic, management: { ...management, areas: { ...management.areas, finance: {
        level, responsibility: 0, observation: { severity: .4, adverse: level < 0 ? .4 : 0, favorable: level > 0 ? .4 : 0,
          adverseLabel: 'Endeudamiento prolongado', favorableLabel: 'Saneamiento de las cuentas públicas', detail },
      } } } } };
    const before = structuredClone(campaign);
    const advice = treasuryOverview(campaign).advice.find(item => item.id === 'sustained-finance')!;
    assert.equal(advice.tone, level > 0 ? 'opportunity' : 'risk');
    assert.match(advice.finding, /enero de 2027/);
    assert.match(advice.finding, /deuda equivale al 103,5 % del PIB/);
    assert.match(advice.finding, /\+2,1 pp en seis meses/);
    assert.match(advice.finding, /saldo anual equivaldría al -1,2 % del PIB/);
    assert.match(advice.finding, /intereses contabilizados representan el 7,3 %/);
    assert.match(advice.finding, /pagos atrasados equivalen al 0 %/);
    assert.deepEqual(campaign, before);
  }
});

test('la previsión reconcilia cierres y mes abierto con los importes estimados por el motor', () => {
  const opening = start();
  const first = reports(opening).forecast;
  assert.equal(first.income.total, undefined);
  assert.equal(first.balance, undefined);
  assert.equal(first.remainingMonths, 12);
  near(first.expense.total, first.expense.monthly * 12);

  const january = close(opening, [{ kind: 'ingreso', item: 'iva', amount: 30 }, { kind: 'gasto', item: 'Servicios', amount: 10 }]);
  const february = close(january, [{ kind: 'ingreso', item: 'iva', amount: 50 }, { kind: 'gasto', item: 'Servicios', amount: 9 }]);
  const march = post(february, [{ kind: 'ingreso', item: 'iva', amount: 3 }, { kind: 'gasto', item: 'Obras', amount: 4 }]);
  const snapshot = structuredClone(march);
  const { forecast, ordinaryMonthly } = reports(march);
  assert.equal(forecast.incomeSampleMonths, 2);
  assert.equal(forecast.remainingMonths, 10);
  assert.deepEqual(forecast.income, { recorded: 83, monthly: 40, estimated: 400, total: 483 });
  assert.equal(forecast.expense.recorded, 23);
  near(forecast.expense.estimated, ordinaryMonthly * 10);
  near(forecast.expense.total, 23 + forecast.expense.estimated);
  near(forecast.balance!, 483 - forecast.expense.total);
  assert.deepEqual(march, snapshot);
});

test('la crónica de Hacienda limita la consulta y deja intactos actas, noticias y apuntes', () => {
  const state = executeDebt(start(), { kind: 'emisión', creditor: 'nacional', amount: 10 });
  const news = state.newsFeed.find(event => event.id.startsWith('hacienda-'))!;
  assert.ok(news);
  const law = { lawId: 'iva', amended: false, value: 20 };
  const datedNews = { ...news, date: '2027-01-03', headline: 'Impagos persistentes',
    editorial: { headline: 'Persisten los pagos pendientes del Tesoro' } };
  const campaign: GameState = { ...state,
    civic: { ...state.civic, history: [
      ...Array.from({ length: 25 }, (_, i) => ({ ...law, id: `prueba-${i}`, date: '2027-01-01', status: 'aprobada' as const })),
      { ...law, id: 'reforma-reciente', date: '2027-01-03', status: 'aprobada' },
    ] },
    newsFeed: [{ ...datedNews, id: 'hacienda-prueba-1' }, { ...datedNews, id: 'hacienda-prueba-2', headline: 'Financiación automática' },
      ...state.newsFeed.map(event => event.id === news.id ? { ...event, date: '2027-01-02' } : event)],
  };
  const snapshot = structuredClone(campaign);
  const milestones = treasuryMilestones(campaign);
  assert.equal(milestones.length, 20);
  assert.equal(milestones[0].lawId, 'iva');
  assert.ok(milestones.some(entry => entry.id === 'hacienda-prueba-1' && entry.title === datedNews.editorial.headline));
  assert.ok(milestones.some(entry => entry.id === news.id));
  assert.ok(milestones.every(entry => entry.id !== 'hacienda-prueba-2'));
  assert.deepEqual(campaign, snapshot);
});

test('la caja insuficiente abre solo operaciones con oferta y autoridad vigentes', () => {
  const state = start();
  const drained = post(state, [{ kind: 'adquisición', item: 'Activo de control', amount: state.finance!.current.cash - 5 }]);
  const snapshot = structuredClone(drained);
  const view = treasuryOverview(drained);
  const risk = view.advice.find(item => item.id === 'liquidity');
  assert.equal(risk?.title, 'Vencimientos por cubrir');
  const target = risk?.action.target;
  assert.ok(target?.kind === 'debt' && target.request);
  assert.equal(quoteDebt(drained, target.request).error, '');
  const opposition = { ...drained, politics: { ...drained.politics, playerRole: 'oposicion' as const } };
  const unavailable = treasuryOverview(opposition).advice.find(item => item.id === 'liquidity');
  assert.ok(unavailable);
  assert.deepEqual(unavailable.action.target, { kind: 'debt', calendar: true });
  assert.deepEqual(drained, snapshot);
});

test('la amortización sugerida depende de caja y saldo y desaparece al perder margen', () => {
  const state = close(start(), [{ kind: 'ingreso', item: 'iva', amount: 20 }, { kind: 'gasto', item: 'Servicios', amount: 10 }]);
  const opportunity = treasuryOverview(state).advice.find(item => item.id === 'repayment')?.action.target;
  assert.ok(opportunity?.kind === 'debt' && opportunity.request);
  assert.equal(quoteDebt(state, opportunity.request).error, '');
  assert.equal(opportunity.request.debtId, 'inicial-2');
  const drained = post(state, [{ kind: 'adquisición', item: 'Activo de control', amount: state.finance!.current.cash }]);
  assert.ok(!treasuryOverview(drained).advice.some(item => item.id === 'repayment'));
});

test('una caída observada de consumo abre la consulta de IVA y una recuperación retira la señal', () => {
  const january = close(start(), [], 100);
  const february = close(january, [], 93);
  const snapshot = structuredClone(february);
  const warning = treasuryOverview(february).advice.find(item => item.id === 'consumption');
  assert.match(warning!.finding, /cayó un 7 %/);
  assert.deepEqual(warning?.action.target, { kind: 'law', lawId: 'iva' });
  assert.deepEqual(february, snapshot);
  assert.ok(!treasuryOverview(close(february, [], 101)).advice.some(item => item.id === 'consumption'));
});

test('un cero registrado se distingue de la falta de cierres en una campaña anterior', () => {
  const state = start();
  const legacy = { ...state, finance: { ...state.finance!, openingReference: undefined } };
  const missing = treasuryOverview(legacy);
  assert.equal(missing.budget, undefined);
  assert.equal(missing.taxPeriod, undefined);
  assert.equal(missing.fiscalBalance, undefined);
  const registered = treasuryOverview(close(legacy, []));
  assert.equal(registered.budget?.income, 0);
  assert.equal(registered.taxPeriod?.taxes, 0);
  assert.equal(registered.fiscalBalance?.ratio, 0);
  assert.equal(registered.taxChange, undefined);
});

test('la serie combinada respeta la ventana de veinticuatro meses sin retener duplicados', () => {
  let state = start();
  for (let i = 0; i < 13; i++) state = close(state, [{ kind: 'ingreso', amount: 1, item: 'iva' }]);
  const history = financeHistory(state.finance!, state.currentDate);
  assert.equal(history.monthly.length, 24);
  assert.equal(history.monthly[0].date, '2026-02-01');
  assert.equal(history.monthly.at(-1)?.date, '2028-01-01');
  assert.equal(new Set(history.monthly.map(month => month.date)).size, 24);
  assert.deepEqual(history.annual.map(year => year.date).slice(-2), ['2026-12-01', '2027-12-01']);
  assert.equal(history.annual.at(-1)?.income, 12);
});
