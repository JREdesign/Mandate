import assert from 'node:assert/strict';
import test from 'node:test';
import { acceptCounterOffer, activeAppointment, beginAppointment, finishAppointment, MEETING_SLOTS, requestAppointment } from '../appointments.ts';
import { addDays } from '../calendar.ts';
import { confirmFinanceMeeting, holdMeeting, meetingActionOffered } from '../meetings.ts';
import { createInitialGameState } from '../worldData.ts';
import type { GameState } from '../types.ts';
import { creditorIds, representative, type Creditor } from './credit.ts';
import { configureCredit, executeDebt, quoteDebt, settleBills, type Request } from './debt.ts';
import { post, principal } from './ledger.ts';
import { debtCalendar, interestDue, matured } from './maturities.ts';
import { financeActionIds, negotiationQuote, type FinanceConfirmation, type FinanceMeetingAction } from './negotiation.ts';

const start = () => createInitialGameState('playing', 42);
const amountInCash = (state: GameState) => state.finance!.current.cash;
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-8, `${a} ≠ ${b}`);

function meeting(state: GameState, creditor: Creditor) {
  const person = representative(state, creditor)!;
  for (let day = 0; day < 14; day++) {
    const request = requestAppointment(state, person.id, { date: addDays(state.currentDate, day), slot: 'tarde', visibility: 'discreta' });
    if (!request.event?.meeting) continue;
    const booked = request.status === 'counter' ? acceptCounterOffer(request.state, request.event.id) : request.state;
    const due = { ...booked, currentDate: request.event.date, minutesOfDay: MEETING_SLOTS[request.event.meeting.slot].minute };
    const active = beginAppointment(due, request.event.id);
    assert.equal(activeAppointment(active, person.id)?.id, request.event.id);
    return { state: active, booked, person, id: request.event.id };
  }
  throw new Error('No appointment accepted');
}

function review(state: GameState, personId: string, meetingId: string, action: FinanceMeetingAction, request: Request): FinanceConfirmation {
  const quote = negotiationQuote(state, personId, action, request);
  assert.ok(quote);
  return { action, meetingId, request, quote };
}

test('cada representante negocia dentro de sus competencias y las demás personas conservan sus acciones generales', () => {
  const state = start();
  for (const id of creditorIds) assert.ok(representative(state, id));
  const offered = (id: Creditor) => financeActionIds.filter(action => meetingActionOffered(state, representative(state, id)!, action));
  assert.deepEqual(offered('nacional'), ['solicitar-préstamo', 'devolver-parte', 'liquidar-préstamo', 'refinanciar-préstamo']);
  assert.deepEqual(offered('fondo'), ['negociar-asistencia']);
  assert.deepEqual(offered('bilateral'), ['negociar-asistencia']);
  const minister = state.civic.contacts.find(person => person.id === state.civic.cabinet.hacienda)!;
  assert.ok(meetingActionOffered(state, minister, 'escuchar'));
  assert.ok(financeActionIds.every(action => !meetingActionOffered(state, minister, action)));
});

test('el préstamo y la devolución parcial se confirman dentro de la cita y se registran una sola vez', () => {
  const initial = start();
  const { state, booked, person, id } = meeting(initial, 'nacional');
  const borrow = review(state, person.id, id, 'solicitar-préstamo', { kind: 'emisión', creditor: 'nacional', amount: 10 });
  assert.equal(holdMeeting(state, person.id, 'solicitar-préstamo'), state);
  assert.equal(confirmFinanceMeeting(booked, person.id, borrow).state, booked);
  assert.equal(confirmFinanceMeeting(state, person.id, { ...borrow, meetingId: 'otra-cita' }).state, state);
  const financed = confirmFinanceMeeting(state, person.id, borrow);
  assert.equal(financed.error, undefined);
  const issued = financed.state.finance!.debts.at(-1)!;
  assert.equal(issued.rate, borrow.quote.rate);
  near(amountInCash(financed.state) - amountInCash(state), 10);
  near(financed.state.finance!.current.debt, principal(state.finance!.debts) + 10);
  assert.equal(financed.state.finance!.entries.filter(entry => entry.kind === 'emisión').length, 1);
  assert.equal(confirmFinanceMeeting(financed.state, person.id, borrow).state, financed.state);

  const pay = review(financed.state, person.id, id, 'devolver-parte', { kind: 'amortización', creditor: 'nacional', amount: 2, debtId: issued.id });
  const repaid = confirmFinanceMeeting(financed.state, person.id, pay);
  assert.equal(repaid.error, undefined);
  near(repaid.state.finance!.debts.at(-1)!.principal, 8);
  near(amountInCash(repaid.state), pay.quote.cashAfter);
  near(repaid.state.finance!.current.balance, state.finance!.current.balance);
  assert.deepEqual(repaid.state.civic.contacts.find(contact => contact.id === person.id)?.interactions.map(entry => [entry.action, entry.meetingId]),
    [['solicitar-préstamo', id], ['devolver-parte', id]]);
  assert.equal(confirmFinanceMeeting(finishAppointment(state, id), person.id, borrow).state.finance, state.finance);
});

test('se vuelve a cotizar antes de ejecutar y se rechazan cambios de caja, representante, autoridad y acreedor', () => {
  const { state, person, id } = meeting(start(), 'nacional');
  const snapshot = structuredClone(state);
  const offer = review(state, person.id, id, 'solicitar-préstamo', { kind: 'emisión', creditor: 'nacional', amount: 10 });
  assert.deepEqual(state, snapshot);
  const cashChanged = post(state, [{ kind: 'recuperación', amount: 1, item: 'Venta de prueba' }]);
  const stale = confirmFinanceMeeting(cashChanged, person.id, offer);
  assert.equal(stale.state, cashChanged);
  assert.match(stale.error!, /Las condiciones han cambiado/);
  const updated = review(cashChanged, person.id, id, offer.action, offer.request);
  assert.equal(confirmFinanceMeeting(cashChanged, person.id, updated).error, undefined);
  const opposition = { ...state, politics: { ...state.politics, playerRole: 'oposicion' as const } };
  assert.equal(confirmFinanceMeeting(opposition, person.id, offer).state, opposition);
  const retired = { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(contact => contact.id === person.id
    ? { ...contact, retiredOn: state.currentDate } : contact) } };
  assert.equal(confirmFinanceMeeting(retired, person.id, offer).state, retired);
  const other = state.finance!.debts.find(debt => debt.creditor === 'exterior')!;
  const wrongDebt = review(state, person.id, id, 'devolver-parte', { kind: 'amortización', creditor: 'nacional', amount: 1, debtId: other.id });
  assert.equal(confirmFinanceMeeting(state, person.id, wrongDebt).state, state);
});

test('la liquidación exige caja para principal e intereses atrasados y evita reconocer el gasto dos veces', () => {
  const decree = { kind: 'emisión', creditor: 'nacional', amount: 2 } as const;
  const loan = executeDebt(start(), decree);
  const debtId = loan.finance!.debts.at(-1)!.id;
  const drained = post(configureCredit(loan, false, 0), [{ kind: 'adquisición', amount: amountInCash(loan), item: 'Activo de prueba' }]);
  const defaulted = settleBills({ ...drained, currentDate: '2027-02-01' }, []);
  const debt = defaulted.finance!.debts.find(item => item.id === debtId)!;
  assert.ok(debt.unpaid > 0);
  const onlyPrincipal = post(defaulted, [{ kind: 'recuperación', amount: debt.principal, item: 'Venta de prueba' }]);
  const { state, person, id } = meeting(onlyPrincipal, 'nacional');
  const request = { kind: 'liquidación', creditor: 'nacional', amount: debt.principal, debtId } as const;
  const blocked = review(state, person.id, id, 'liquidar-préstamo', request);
  assert.match(blocked.quote.error, /principal y los intereses/);
  assert.equal(confirmFinanceMeeting(state, person.id, blocked).state, state);
  const funded = post(state, [{ kind: 'recuperación', amount: debt.unpaid, item: 'Venta de prueba' }]);
  const reviewed = review(funded, person.id, id, 'liquidar-préstamo', request);
  const result = confirmFinanceMeeting(funded, person.id, reviewed);
  assert.equal(result.error, undefined);
  const closed = result.state.finance!.debts.find(item => item.id === debtId)!;
  assert.deepEqual([closed.principal, closed.unpaid, closed.status], [0, 0, 'liquidada']);
  near(funded.finance!.current.arrears - result.state.finance!.current.arrears, debt.unpaid);
  near(amountInCash(funded) - amountInCash(result.state), debt.principal + debt.unpaid);
  near(result.state.finance!.current.expense, funded.finance!.current.expense);
  near(result.state.finance!.current.interestPaid - funded.finance!.current.interestPaid, debt.unpaid);
  assert.deepEqual(result.state.finance!.entries.slice(funded.finance!.entries.length).map(entry => entry.kind), ['atrasos', 'principal']);
});

test('refinanciar traslada el importe a una obligación nueva y conserva la caja y el principal neto', () => {
  const existing = executeDebt(start(), { kind: 'emisión', creditor: 'nacional', amount: 6 });
  const debtId = existing.finance!.debts.at(-1)!.id;
  const { state, person, id } = meeting(existing, 'exterior');
  const request = { kind: 'refinanciación', creditor: 'exterior', amount: 4, debtId } as const;
  const offer = review(state, person.id, id, 'refinanciar-préstamo', request);
  const renewed = confirmFinanceMeeting(state, person.id, offer);
  assert.equal(renewed.error, undefined);
  near(amountInCash(renewed.state), amountInCash(state));
  near(renewed.state.finance!.current.debt, state.finance!.current.debt);
  assert.equal(renewed.state.finance!.debts.find(debt => debt.id === debtId)?.principal, 2);
  const replacement = renewed.state.finance!.debts.at(-1)!;
  assert.deepEqual([replacement.creditor, replacement.principal, replacement.rate, replacement.due], ['exterior', 4, offer.quote.rate, offer.quote.maturity]);
});

test('la relación ajusta el interés negociado y conserva los límites y el crédito automático', () => {
  const state = start();
  const actor = representative(state, 'nacional')!;
  const withRelation = (trust: number): GameState => ({ ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(person => person.id === actor.id
    ? { ...person, modifiers: [...person.modifiers, { id: 'prueba', label: 'Relación de prueba', value: trust }] } : person) } });
  const request = { kind: 'emisión', creditor: 'nacional', amount: 4 } as const;
  const trusted = withRelation(200), strained = withRelation(-200);
  const neutral = quoteDebt(state, request);
  const good = quoteDebt(trusted, request, actor.id), bad = quoteDebt(strained, request, actor.id);
  near(neutral.rate - good.rate, .2);
  near(bad.rate - neutral.rate, .2);
  assert.equal(good.limit, bad.limit);
  assert.equal(good.term, bad.term);
  const draw = (campaign: GameState) => settleBills(post(campaign, [{ kind: 'adquisición', item: 'Activo de prueba', amount: amountInCash(campaign) }]),
    [{ kind: 'gasto', item: 'Servicio de prueba', amount: 5 }]).finance!.debts.at(-1)!;
  assert.equal(draw(trusted).origin, 'automática');
  assert.equal(draw(trusted).rate, draw(strained).rate);
  const debt = state.finance!.debts[0];
  const full = { kind: 'liquidación', creditor: 'nacional', amount: debt.principal, debtId: debt.id } as const;
  assert.equal(quoteDebt(trusted, full, actor.id).error, quoteDebt(strained, full, actor.id).error);
});

test('asistencia del Fondo y calendario ordinario conservan sus condiciones contables', () => {
  const state = start();
  const calendar = debtCalendar(state.finance!.debts, state.currentDate);
  near(calendar[0].interest, interestDue(state.finance!.debts));
  near(calendar[0].principal, 0);
  near(calendar[1].principal, matured(state.finance!.debts[0], calendar[1].date));
  const distressed = { ...state, finance: { ...state.finance!, distress: 3, current: { ...state.finance!.current, arrears: 2 } } };
  const lender = meeting(distressed, 'fondo');
  const request = { kind: 'asistencia', creditor: 'fondo', amount: 1, grant: true } as const;
  const grant = review(lender.state, lender.person.id, lender.id, 'negociar-asistencia', request);
  assert.equal(grant.quote.rate, 0);
  assert.equal(grant.quote.debtDelta, 0);
  const helped = confirmFinanceMeeting(lender.state, lender.person.id, grant);
  assert.equal(helped.error, undefined);
  near(helped.state.finance!.current.income - lender.state.finance!.current.income, 1);
  near(helped.state.finance!.current.debt, lender.state.finance!.current.debt);
  assert.match(quoteDebt(helped.state, request).error, /últimos doce meses/);
});
