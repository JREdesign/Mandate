import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { startGovernmentTerm } from '../constitution/transitions';
import { advanceEconomyAndConstruction } from '../construction';
import { acknowledgeVote, billOutlook, castPlenaryVote, proposeBill, proposalUnavailable } from '../legislation';
import { evolvePublicOpinion, organizationOpinions, satisfactionExplanation } from '../opinions';
import { personalBalanceUSD } from '../personalFinances';
import { validValue } from '../policies';
import { simulateSingleDayStep } from '../simulation';
import type { BillRecord, GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { ledgerToUSD, PRESIDENTIAL_SALARY, usdToLedger } from './catalog';
import { settleBills } from './debt';
import { creditPresidentialSalary } from './personalPayments';
import { lowestRecentPresidentialPay, presidentialSalaryAnnualUSD, presidentialSalaryBills } from './presidentialSalary';
import { PRESIDENTIAL_REMUNERATION as id } from './remunerationLaw';
import { remunerationResponse, sustainedRemuneration } from './remunerationOpinion';
import { ministryPlans } from './spending';
import { averageAnnualGrossPayUSD } from './taxes';

const start = () => createInitialGameState('playing', 42);
const player = (state: GameState) => state.constitution.playerPersonId;
const close = (state: GameState, currentDate: string) => advanceEconomyAndConstruction({ ...state, currentDate });

function stagedPay(state: GameState, value: number, dates?: string): GameState {
  const text = { lawId: id, amended: false, value };
  const entry: BillRecord = { ...text, id: 'sueldo-' + (dates ?? state.currentDate), date: dates ?? state.currentDate, status: 'aprobada',
    previousValue: presidentialSalaryAnnualUSD(state) };
  return { ...state, civic: { ...state.civic, enacted: { ...state.civic.enacted, [id]: text },
    history: [entry, ...state.civic.history] } };
}

function queueVote(state: GameState, amountUSD: number) {
  let next = proposeBill(state, id, amountUSD);
  assert.notEqual(next, state);
  const bill = next.civic.bills[0];
  assert.equal(presidentialSalaryAnnualUSD(next), presidentialSalaryAnnualUSD(state));
  while (next.currentDate < bill.voteDate) next = simulateSingleDayStep(next, 480).nextState;
  assert.equal(next.civic.plenary.queue[0], bill.id);
  return { next, bill };
}

test('el sueldo cero se vota, entra en vigor ese día y no se vuelve a pagar tras el periodo devengado', () => {
  const original = start();
  const { next, bill } = queueVote(original, 0);
  const held = castPlenaryVote(next, bill.id);
  assert.equal(held.civic.history[0].status, 'aprobada');
  assert.ok(held.civic.history[0].result);
  assert.equal(held.civic.history[0].previousValue, 95_000);
  assert.equal(presidentialSalaryAnnualUSD(held), 0);
  assert.equal(held.leader.popularity, next.leader.popularity);
  assert.equal(held.civic.corruption, next.civic.corruption);
  assert.ok(held.newsFeed.some(row => row.id === 'news-pleno-' + bill.id && row.references?.some(ref => ref.id === id)));
  assert.ok(held.civic.pendingRepercussions.some(row => row.policyId === id && row.changes?.some(change => change.satisfaction > 0)));
  assert.ok(!held.civic.policyExecution[id]);
  const closed = close(acknowledgeVote(held, bill.id), '2027-02-01');
  assert.equal(personalBalanceUSD(closed, player(closed))! - personalBalanceUSD(original, player(original))!, 1_788);
  assert.deepEqual(presidentialSalaryBills(closed, '2027-03-01'), []);
  const after = close(closed, '2027-03-01');
  assert.equal(personalBalanceUSD(after, player(after)), personalBalanceUSD(closed, player(closed)));
  assert.equal(after.finance!.entries.filter(row => row.item === PRESIDENTIAL_SALARY).length, 1);
  const restored = deserializeCampaign(serializeCampaign(after))!;
  assert.equal(presidentialSalaryAnnualUSD(restored), 0);
  assert.equal(restored.civic.history[0].previousValue, 95_000);
  assert.equal(restored.civic.history[0].date, '2027-01-08');
});

test('un cambio de sueldo y relevo en el mismo mes se concilian sin doble gasto ni pago retroactivo', () => {
  const original = start();
  const { next, bill } = queueVote(original, 120_000);
  const voted = castPlenaryVote(next, bill.id);
  assert.equal(voted.civic.history[0].status, 'aprobada');
  const successor = voted.civic.cabinet.hacienda;
  const transferred = startGovernmentTerm({ ...acknowledgeVote(voted, bill.id), currentDate: '2027-01-16' }, successor);
  const closed = close(transferred, '2027-02-01');
  const lines = closed.finance!.entries.filter(row => row.item === PRESIDENTIAL_SALARY);
  assert.deepEqual(lines.map(row => [row.entity, ledgerToUSD(row.amount)]), [[player(original), 4_369], [successor, 5_161]]);
  for (const line of lines) {
    assert.equal(personalBalanceUSD(closed, line.entity!)! - personalBalanceUSD(original, line.entity!)!, -ledgerToUSD(line.cash));
  }
  assert.equal(ledgerToUSD(closed.finance!.monthly[0].lines['hacienda/' + PRESIDENTIAL_SALARY]), 9_530);
  const fixed = ministryPlans({ ...voted, currentDate: '2027-02-01' }).hacienda.fixed;
  const oldFixed = ministryPlans({ ...original, currentDate: '2027-02-01' }).hacienda.fixed;
  assert.equal(fixed.Personal, oldFixed.Personal);
  assert.equal(ledgerToUSD(fixed[PRESIDENTIAL_SALARY]), 10_000);
});

test('los importes son enteros seguros, el Parlamento es obligatorio y sin mandato solo se devengan los días ejercidos', () => {
  const state = start();
  for (const invalid of [-1, 21.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1]) assert.equal(validValue(id, invalid), false);
  for (const valid of [0, 1, 95_001, Number.MAX_SAFE_INTEGER]) assert.equal(validValue(id, valid), true);
  const noVote = { ...state, constitution: { ...state.constitution, provisions: { ...state.constitution.provisions, 'poder-legislativo': 'ejecutivo' as const } } };
  assert.match(proposalUnavailable(noVote, id, 100_000)!, /votación/);
  assert.equal(proposeBill(noVote, id, 100_000), noVote);
  const vacancy = { ...state, constitution: { ...state.constitution, governmentTerms: state.constitution.governmentTerms
    .map(row => ({ ...row, endedOn: '2027-01-11' })) } };
  assert.equal(ledgerToUSD(presidentialSalaryBills(vacancy, '2027-02-01')[0].amount), 2_554);
  assert.deepEqual(presidentialSalaryBills(vacancy, '2027-03-01'), []);
  const maxPay = stagedPay(state, Number.MAX_SAFE_INTEGER);
  const cents = presidentialSalaryBills(maxPay, '2027-02-01')[0].amount;
  assert.ok(Number.isSafeInteger(ledgerToUSD(cents)));
  assert.equal(ledgerToUSD(cents), 750_599_937_895_083);
});

test('un salario que no cabe en la cuenta se reconoce como atraso y el efectivo conciliado sigue siendo entero', () => {
  const original = start();
  const state = { ...original, currentDate: '2027-02-01', personalFinances: { ...original.personalFinances!,
    balancesUSD: { ...original.personalFinances!.balancesUSD, [player(original)]: Number.MAX_SAFE_INTEGER - 5 } } };
  const bills = presidentialSalaryBills(state, state.currentDate);
  const settled = settleBills(state, bills);
  const paid = creditPresidentialSalary(settled, settled.finance!.entries.slice(state.finance!.entries.length));
  assert.equal(personalBalanceUSD(paid, player(state)), Number.MAX_SAFE_INTEGER);
  assert.equal(ledgerToUSD(paid.finance!.pending.find(row => row.item === PRESIDENTIAL_SALARY)!.amount),
    ledgerToUSD(bills[0].amount) - 5);
  assert.equal(usdToLedger(5), -settled.finance!.entries.find(row => row.item === PRESIDENTIAL_SALARY && row.kind === 'gasto')!.cash);
});

test('la reacción puntual distingue subida pequeña, desproporción, crisis, sueldo cero y recortes repetidos', () => {
  const state = start();
  const small = remunerationResponse(state, 96_000);
  const medium = remunerationResponse(state, 200_000);
  const excess = remunerationResponse(state, 9_000_000);
  assert.ok(small.vote < 0 && small.vote > medium.vote && medium.vote > excess.vote);
  assert.equal(excess.vote, -15);
  assert.equal(excess.satisfaction, -10);
  const stress = { ...state, civic: { ...state.civic, performance: { ...state.civic.performance, gdpGrowth: -4, unemployment: 25 },
    satisfaction: { ...state.civic.satisfaction, 'sector-publico': 22 } } };
  assert.ok(remunerationResponse(stress, 200_000).vote < medium.vote);
  const zero = stagedPay(state, 0);
  assert.equal(remunerationResponse(zero, 20_000).relative, undefined);
  assert.ok(remunerationResponse(zero, 20_000).vote < 0);
  const raised = stagedPay(state, 800_000);
  assert.equal(remunerationResponse(raised, 200_000).vote, 0);
  assert.equal(remunerationResponse(raised, 95_000).satisfaction, 0);
  const newLow = remunerationResponse(raised, 65_000);
  assert.ok(newLow.vote > 0 && newLow.vote <= 5 && newLow.satisfaction > 0 && newLow.satisfaction <= 3);
  const firstCut = stagedPay(raised, 65_000, '2027-08-01');
  const rebound = stagedPay(firstCut, 160_000, '2028-03-02');
  const again = { ...rebound, currentDate: '2028-10-01' };
  assert.equal(lowestRecentPresidentialPay(again.civic, again.currentDate), 65_000);
  assert.equal(remunerationResponse(again, 65_000).vote, 0);
  assert.ok(remunerationResponse({ ...again, currentDate: '2030-03-02' }, 65_000).vote > 0);
  const outlook = billOutlook(state, { lawId: id, value: 9_000_000, amended: false });
  assert.ok(Object.values(outlook.explanations).every(rows => rows.some(row => row.id === 'remuneracion' && row.value === -15)));
});

test('el objetivo sostenido de Fiscalidad es lineal, acotado y se recupera con sueldo menor o salario medio mayor', () => {
  const startState = start();
  const mean = averageAnnualGrossPayUSD(startState.territorialEconomy)!;
  assert.ok(mean > 0);
  const low = stagedPay(startState, Math.floor(5 * mean));
  const middle = stagedPay(startState, Math.round(7.5 * mean));
  const high = stagedPay(startState, Math.ceil(10 * mean));
  assert.equal(sustainedRemuneration(low)?.value, 0);
  assert.ok(Math.abs(sustainedRemuneration(middle)!.value + 3) < .001);
  assert.equal(sustainedRemuneration(high)?.value, -6);
  assert.equal(sustainedRemuneration({ ...high, territorialEconomy: undefined }), undefined);
  const row = satisfactionExplanation(high, 'fiscalidad').modifiers.find(item => item.id === 'remuneracion-vigente')!;
  assert.equal(row.value, -6);
  assert.match(row.detail!, /salario bruto medio anual/);
  assert.equal(satisfactionExplanation(high, 'justicia').modifiers.some(item => item.id === row.id), false);
  const higherWages = { ...high, territorialEconomy: { ...high.territorialEconomy!, priceIndex: high.territorialEconomy!.priceIndex * 2.2 } };
  assert.equal(sustainedRemuneration(higherWages)?.value, 0);

  const evolve = (input: GameState, days: number) => {
    let s = input;
    for (let n = 0; n < days; n++) s = { ...s, civic: evolvePublicOpinion(s, organizationOpinions(s)).civic };
    return s;
  };
  const initialDrop = evolve(high, 1);
  const persistent = evolve(high, 220);
  const ordinary = evolve(low, 220);
  const change = ordinary.civic.satisfaction.fiscalidad - persistent.civic.satisfaction.fiscalidad;
  assert.ok(change >= 4.5 && change <= 6.5);
  assert.ok(initialDrop.civic.satisfaction.fiscalidad > persistent.civic.satisfaction.fiscalidad);
  const lowered = stagedPay(persistent, Math.floor(4 * mean));
  const oneDay = evolve(lowered, 1).civic.satisfaction.fiscalidad;
  assert.ok(oneDay > persistent.civic.satisfaction.fiscalidad && oneDay < ordinary.civic.satisfaction.fiscalidad);
  assert.ok(evolve(lowered, 220).civic.satisfaction.fiscalidad >= ordinary.civic.satisfaction.fiscalidad - 1);
  assert.equal(persistent.leader.popularity, startState.leader.popularity);
  assert.equal(persistent.civic.corruption, startState.civic.corruption);
});
