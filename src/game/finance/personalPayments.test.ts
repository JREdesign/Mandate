import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCampaign, saveCampaign } from '../../utils/storage';
import { startGovernmentTerm } from '../constitution/transitions';
import { advanceEconomyAndConstruction } from '../construction';
import { knownJudicialCase, pendingFine, writeJudicialCase } from '../justice/cases/queries';
import { illiquidPersonalAssetsUSD, personalBalanceUSD } from '../personalFinances';
import { advanceFastForwardTick, simulateSingleDayStep } from '../simulation';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { JUDICIAL_FINES, ledgerToUSD, PRESIDENTIAL_SALARY, usdToLedger } from './catalog';
import { settleBills } from './debt';
import { closePeriod, post } from './ledger';
import { closeFinance } from './model';
import { creditPresidentialSalary } from './personalPayments';
import { presidentialSalaryAnnualUSD, presidentialSalaryBills } from './presidentialSalary';

const start = () => createInitialGameState('playing', 42);
const close = (state: GameState, currentDate: string) => advanceEconomyAndConstruction({ ...state, currentDate });
const player = (state: GameState) => state.constitution.playerPersonId;
const balance = (state: GameState, personId = player(state)) => personalBalanceUSD(state, personId)!;

function reload(state: GameState) {
  const saved = new Map<string, string>();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    localStorage: { get length() { return saved.size; }, getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value), key: (index: number) => [...saved.keys()][index] ?? null },
  } });
  try {
    assert.equal(saveCampaign(state), 'saved');
    const restored = loadCampaign();
    assert.ok(restored);
    return restored;
  } finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
}

function withBalance(state: GameState, personId: string, amountUSD: number): GameState {
  const fixed = illiquidPersonalAssetsUSD(state, personId);
  return { ...state, personalFinances: { ...state.personalFinances!,
    balancesUSD: { ...state.personalFinances!.balancesUSD, [personId]: amountUSD + fixed },
    ...(personId !== player(state) && { illiquidUSD: { ...state.personalFinances!.illiquidUSD, [personId]: fixed } }) } };
}

function withFine(state: GameState, personId: string, id: string, amountUSD: number): GameState {
  const date = '2027-01-20';
  return writeJudicialCase(state, {
    id, lead: { id, personId, regionId: 'ES-ANDALUCIA', category: 'patrimonio', source: 'denuncia',
      occurred: true, trace: .9, severity: .4, reason: 'Prueba de liquidación de una resolución existente.' },
    personName: state.civic.contacts.find(person => person.id === personId)!.name, roleAtOpening: 'Personalidad',
    accountableGovernment: false, openedOn: date, phase: 'sentencia', phaseSince: date,
    work: 1, evidence: 1, custody: [], verdict: { kind: 'multa', date, amountUSD, outstandingUSD: amountUSD },
  });
}

test('el patrimonio de apertura es determinista y una partida anterior conserva sus USD al migrar una sola vez', () => {
  const opening = start();
  assert.deepEqual(opening.personalFinances, start().personalFinances);
  assert.equal(Object.keys(opening.personalFinances!.balancesUSD).length, opening.civic.contacts.length);
  const oldPresident = { ...opening.civic.president, wealth: .65 };
  const legacy = { ...opening, personalFinances: undefined, civic: { ...opening.civic, president: oldPresident } };
  const migrated = reload(legacy);
  assert.equal(balance(migrated), 650_000);
  assert.equal(Object.hasOwn(migrated.civic.president, 'wealth'), false);
  const moved = withBalance(migrated, player(migrated), 0);
  assert.deepEqual(reload(moved).personalFinances, moved.personalFinances);
});

test('un cierre paga el sueldo una vez en ambos registros y conserva la conciliación al cargar', () => {
  const opening = start();
  const closed = close(opening, '2027-02-01');
  const [salary] = closed.finance!.entries.filter(entry => entry.item === PRESIDENTIAL_SALARY);
  assert.ok(salary);
  assert.equal(salary.kind, 'gasto');
  const [movement] = closed.personalFinances!.playerMovements;
  assert.equal(movement.ref, salary.ref);
  assert.equal(movement.id, salary.id);
  assert.equal(movement.date, salary.date);
  assert.equal(movement.amountUSD, -ledgerToUSD(salary.cash));
  assert.equal(closed.finance!.monthly[0].lines['hacienda/' + PRESIDENTIAL_SALARY], salary.amount);
  assert.equal(balance(closed) - balance(opening), movement.amountUSD);
  assert.equal(closed.finance!.entries.filter(entry => entry.item === PRESIDENTIAL_SALARY).length, 1);
  const restored = reload(closed);
  assert.deepEqual(restored.personalFinances, closed.personalFinances);
  assert.equal(closeFinance(restored), restored);
  assert.equal(restored.finance!.entries.filter(entry => entry.ref === movement.ref).length, 1);
  const archived = closePeriod(restored.finance!, '2027-06-01');
  assert.equal(archived.entries.some(entry => entry.id === movement.id), false);
  assert.equal(archived.archive.find(entry => entry.id === movement.id)?.cash, salary.cash);
  assert.equal(closePeriod(archived, '2029-02-01').archive.some(entry => entry.id === movement.id), false);

  const forecast = Array.from({ length: 12 }, (_, index) => {
    const date = index === 11 ? '2028-01-01' : `2027-${String(index + 2).padStart(2, '0')}-01`;
    return ledgerToUSD(presidentialSalaryBills(opening, date)[0].amount);
  });
  assert.equal(forecast.reduce((sum, amount) => sum + amount, 0), presidentialSalaryAnnualUSD(opening));
});

test('el relevo reparte un mes partido por días y conserva el importe total del cargo', () => {
  const opening = start();
  const successorId = opening.civic.cabinet.hacienda;
  const otherId = opening.civic.cabinet.interior;
  const transfer = startGovernmentTerm({ ...opening, currentDate: '2027-02-01' }, successorId);
  const january = close(transfer, transfer.currentDate);
  assert.ok(balance(january) > balance(opening));
  assert.equal(balance(january, successorId), balance(opening, successorId));
  const february = close(january, '2027-03-01');
  assert.ok(balance(february, successorId) > balance(january, successorId));
  assert.equal(balance(february), balance(january));

  const interrupted = startGovernmentTerm({ ...february, currentDate: '2027-03-15' }, otherId);
  const march = close(interrupted, '2027-04-01');
  const wages = march.finance!.entries.filter(entry => entry.date === '2027-04-01' && entry.item === PRESIDENTIAL_SALARY);
  assert.equal(wages.length, 2);
  assert.equal(balance(march, successorId) - balance(february, successorId), 3_576);
  assert.equal(balance(march, otherId) - balance(february, otherId), 4_341);
  assert.equal(ledgerToUSD(wages.reduce((sum, row) => sum + row.amount, 0)), 7_917);
  const april = close(march, '2027-05-01');
  assert.ok(balance(april, otherId) > balance(march, otherId));
  assert.equal(balance(april, successorId), balance(march, successorId));
});

test('Hacienda conserva hasta el último USD de atraso con el titular que lo devengó', () => {
  const opening = start();
  const date = '2027-02-01';
  const [due] = presidentialSalaryBills(opening, date);
  const cash = usdToLedger(ledgerToUSD(due.amount) - 1);
  const low = { ...opening, currentDate: date, finance: { ...opening.finance!, debts: [], automatic: false },
    nations: { ...opening.nations, [opening.playerNationId]: { ...opening.nations[opening.playerNationId], treasury: cash } } };
  const paid = settleBills(low, [due]);
  const credited = creditPresidentialSalary(paid, paid.finance!.entries);
  const [arrear] = credited.finance!.pending;
  assert.equal(ledgerToUSD(arrear.amount), 1);
  assert.equal(arrear.ref, due.ref);
  assert.equal(balance(credited) - balance(opening), ledgerToUSD(cash));
  assert.equal(credited.finance!.entries.filter(entry => entry.kind === 'devengo' && entry.ref === due.ref).length, 1);

  const successor = opening.civic.cabinet.hacienda;
  const transfer = startGovernmentTerm(credited, successor);
  const funded = post({ ...transfer, currentDate: '2027-03-01' }, [{ kind: 'ingreso', item: 'Prueba', amount: 1 }]);
  const set = settleBills(funded, presidentialSalaryBills(funded, funded.currentDate));
  const next = creditPresidentialSalary(set, set.finance!.entries.slice(funded.finance!.entries.length));
  const arrearPayment = next.finance!.entries.find(entry => entry.kind === 'atrasos' && entry.ref === due.ref)!;
  assert.equal(arrearPayment.entity, player(opening));
  assert.equal(balance(next) - balance(credited), 1);
  assert.ok(balance(next, successor) > balance(opening, successor));
  assert.equal(next.personalFinances!.playerMovements.at(-1)?.id, arrearPayment.id);
  assert.equal(next.finance!.pending.length, 0);
});

test('las multas con fondos se concilian y las demás conservan la deuda y su visibilidad al recargar', () => {
  let state = start();
  const npc = state.civic.cabinet.interior;
  state = withBalance(withBalance(state, player(state), 100), npc, 12_345);
  state = withFine(withFine(state, npc, 'multa-reservada', 2_500), player(state), 'multa-jugador', 12_000);
  const february = close(state, '2027-02-01');
  const outstanding = (s: GameState, id: string) => pendingFine(s.judicialCases!.find(row => row.id === id)!);
  assert.equal(outstanding(february, 'multa-reservada'), 0);
  assert.equal(outstanding(february, 'multa-jugador'), 12_000);
  assert.equal(balance(february, npc), 9_845);
  assert.equal(knownJudicialCase(february, 'multa-reservada'), undefined);
  const [receipt] = february.finance!.entries.filter(entry => entry.item === JUDICIAL_FINES);
  assert.equal(ledgerToUSD(receipt.cash), 2_500);
  assert.equal(receipt.ref, 'multa-reservada');

  const restored = reload(february);
  assert.equal(outstanding(restored, 'multa-jugador'), 12_000);
  const march = close(restored, '2027-03-01');
  assert.equal(outstanding(march, 'multa-jugador'), 0);
  const collection = march.personalFinances!.playerMovements.at(-1)!;
  const publicReceipt = march.finance!.entries.find(entry => entry.id === collection.id)!;
  assert.equal(collection.kind, 'multa');
  assert.equal(collection.amountUSD, -12_000);
  assert.equal(collection.ref, publicReceipt.ref);
  assert.equal(-collection.amountUSD, ledgerToUSD(publicReceipt.cash));
  assert.equal(ledgerToUSD(march.finance!.monthly.at(-1)!.sources[JUDICIAL_FINES]), 12_000);
  const april = close(reload(march), '2027-04-01');
  assert.equal(april.finance!.entries.filter(entry => entry.ref === collection.ref).length, 1);
  assert.equal(april.personalFinances!.playerMovements.filter(entry => entry.kind === 'multa').length, 1);
});

test('el cierre mantiene en espera multas concurrentes sin escoger una prioridad', () => {
  const opening = start();
  const personId = opening.civic.cabinet.interior;
  const startWithFines = withFine(withFine(withBalance(opening, personId, 5_000), personId, 'primera', 4_000), personId, 'segunda', 3_000);
  const closed = close(startWithFines, '2027-02-01');
  assert.deepEqual(closed.judicialCases!.map(pendingFine), [4_000, 3_000]);
  assert.equal(balance(closed, personId), 5_000);
  assert.equal(closed.finance!.entries.some(entry => entry.item === JUDICIAL_FINES), false);
});

test('el reloj normal y el avance rápido concilian las mismas cuentas en el mismo cierre', () => {
  const opening = start();
  const state = withFine(opening, player(opening), 'multa-reloj', 5_000);
  const target = '2027-02-01';
  let daily = state;
  let fast = state;
  for (let day = 0; daily.currentDate < target && day < 31; day++) daily = simulateSingleDayStep(daily).nextState;
  for (let tick = 0; fast.currentDate < target && tick < 100; tick++) fast = advanceFastForwardTick(fast, target, 'month').nextState;
  assert.equal(daily.currentDate, target);
  assert.equal(fast.currentDate, target);
  assert.deepEqual(fast.personalFinances, daily.personalFinances);
  assert.deepEqual(fast.finance!.entries, daily.finance!.entries);
  assert.deepEqual(fast.judicialCases, daily.judicialCases);
});
