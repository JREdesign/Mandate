import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCampaign, saveCampaign, serializeCampaign } from '../../utils/storage.ts';
import { addDays, addMonths, daysBetween } from '../calendar.ts';
import { applyElectionGovernment, endGovernmentTerm, startGovernmentTerm } from '../constitution/transitions.ts';
import { latestEconomy } from '../economy/accounts.ts';
import { count } from '../economy/labor.ts';
import { governmentOpinionStep } from '../legislation.ts';
import { addNews } from '../news.ts';
import { concernExplanation, evolvePublicOpinion, groupExplanation, issueManagementScore, organizationOpinions, popularityExplanation,
  relationshipExplanation, satisfactionExplanation } from '../opinions.ts';
import { round1 } from '../policies.ts';
import { advancePrivateMessages } from '../privateMessages.ts';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation.ts';
import { recordMonth } from '../statisticalHistory.ts';
import type { GameState, OpinionModifier } from '../types.ts';
import { createInitialGameState } from '../worldData.ts';
import { communicateManagement } from './communication.ts';
import { economicObservations, MANAGEMENT_AREAS } from './economy.ts';
import { managementPopularity } from './influence.ts';
import { reviewManagement, synchronizeManagement } from './model.ts';
import { fullMonthsSince } from './persistence.ts';

const start = () => createInitialGameState('playing', 42);
const total = (rows: OpinionModifier[]) => round1(rows.reduce((sum, row) => sum + row.value, 0));
const sustained = (rows: OpinionModifier[]) => rows.filter(row => row.id.startsWith('gestion-sostenida-'));

interface Conditions {
  debt: number; deficit: number; interest: number; arrears: number;
  unemployment: number; inflation: number; growth: number; quarterlyJobs: number; quarterlyPay: number;
}

const ordinary: Conditions = {
  debt: 100, deficit: 2.4, interest: 5.2, arrears: 0,
  unemployment: 10.8, inflation: 3.6, growth: 1.8, quarterlyJobs: .2, quarterlyPay: .1,
};
const moderate: Conditions = {
  debt: 116, deficit: 5.8, interest: 10, arrears: 0,
  unemployment: 15, inflation: 6, growth: -1.8, quarterlyJobs: -.6, quarterlyPay: -1.3,
};
const crisis: Conditions = {
  debt: 171, deficit: 13, interest: 23, arrears: .7,
  unemployment: 25, inflation: 14, growth: -9, quarterlyJobs: -5, quarterlyPay: -5,
};
const good: Conditions = {
  debt: 65, deficit: -1.7, interest: 4, arrears: 0,
  unemployment: 6, inflation: 1.85, growth: 5.6, quarterlyJobs: 2, quarterlyPay: 2,
};

/** Controlled monthly economic and Treasury observations. Production rules remain outside these fixtures. */
function closeWith(state: GameState, conditions: Conditions): GameState {
  const date = addMonths(state.currentDate, 1);
  const finance = state.finance!;
  const economy = state.territorialEconomy!;
  const latest = latestEconomy(economy);
  const prior = latest.national;
  const realGdp = prior.realGdp * (1 + conditions.growth / 100) ** (1 / 12);
  const priceIndex = economy.priceIndex * (1 + conditions.inflation / 100) ** (1 / 12);
  const nominal = realGdp * priceIndex;
  const jobs = Math.round(count(prior.employed) * (1 + conditions.quarterlyJobs / 100) ** (1 / 3));
  const income = nominal * .40 / 12;
  const balance = -conditions.deficit / 100 * nominal / 12;
  const position = {
    ...finance.current, debt: nominal * conditions.debt / 100, nominal,
    balance, income, expense: income - balance, interest: income * conditions.interest / 100,
    arrears: (income - balance) * conditions.arrears * .6, overdue: (income - balance) * conditions.arrears * .4,
    realTakeHomePay: (finance.monthly.at(-1)?.realTakeHomePay ?? 1700) * (1 + conditions.quarterlyPay / 100) ** (1 / 3),
  };
  return reviewManagement({
    ...state, currentDate: date, dayCount: state.dayCount + daysBetween(state.currentDate, date),
    finance: { ...finance, current: { ...position, date }, monthly: recordMonth(finance.monthly,
      { ...position, date: addMonths(date, -1), months: 1 }) },
    territorialEconomy: { ...economy, lastProcessedDate: date, priceIndex, history: { ...economy.history,
      monthly: recordMonth(economy.history.monthly, { ...latest, date, national: { ...prior, realGdp, nominalGdp: nominal,
        growth: conditions.growth, employed: [jobs, 0, 0], active: [Math.round(jobs / (1 - conditions.unemployment / 100)), 0, 0] } }) } },
  });
}

function run(state: GameState, conditions: Conditions, months: number) {
  for (let month = 0; month < months; month++) state = closeWith(state, conditions);
  return state;
}

const impact = (state: GameState) => total(managementPopularity(state));
const withoutManagement = (state: GameState): GameState => ({ ...state, civic: { ...state.civic, management: undefined } });

test('one bad month, normal results, sustained stress and recovery have different bounded trajectories', t => {
  const base = start();
  const compact = [1, 3, 6, 12, 24].map(month => {
    const short = run(run(base, crisis, 1), ordinary, month - 1);
    const normal = run(base, ordinary, month);
    const worsening = run(base, moderate, month);
    const critical = run(base, crisis, month);
    const success = run(base, good, month);
    const recovering = run(run(base, crisis, 12), good, month);
    return [month, impact(short), impact(normal), impact(worsening), impact(critical), impact(success), impact(recovering)];
  });
  t.diagnostic('Meses, bache, ordinaria, deterioro moderado, crisis, buena gestión, recuperación: ' + JSON.stringify(compact));
  const [first, third, sixth, twelfth, twentyFourth] = compact;
  assert.equal(first[4], 0);
  assert.ok(Math.abs(third[4]) < 2.2);
  assert.ok(twelfth[4] < sixth[4] && sixth[4] < third[4]);
  assert.ok(twentyFourth[4] >= -12.6 && twentyFourth[4] < -9);
  assert.ok(twentyFourth[3] < -1 && twentyFourth[3] > -4);
  assert.ok(Math.abs(twentyFourth[2]) < 1 && Math.abs(twentyFourth[1]) < 1);
  assert.ok(Math.abs(third[1]) < Math.abs(third[4]));
  assert.ok(twentyFourth[5] > 4 && twentyFourth[5] < 8.5);
  assert.ok(first[6] < 0 && sixth[6] > first[6] && twelfth[6] > 2);

  const long = run(base, crisis, 72);
  assert.equal(managementPopularity(long).length, 4);
  assert.equal(long.finance!.monthly.length, 24);
  assert.equal(Object.keys(long.civic.management!.areas).length, 4);
  assert.equal(long.civic.president.modifiers.length, base.civic.president.modifiers.length);
  assert.deepEqual(long.civic.contacts.map(person => person.modifiers), base.civic.contacts.map(person => person.modifiers));
});

test('opening problems do not transfer their accumulated political cost and reelection preserves continuous responsibility', () => {
  const bad = run(start(), crisis, 12);
  const player = bad.constitution.playerPersonId;
  const rival = bad.civic.contacts.find(person => person.kind === 'parlamentario' && person.partyId !== bad.politics.playerPartyId)!;
  const successor = startGovernmentTerm(bad, rival.id);
  assert.equal(successor.politics.playerRole, 'oposicion');
  assert.equal(impact(successor), 0);
  assert.equal(successor.civic.management!.areas.finance!.level, bad.civic.management!.areas.finance!.level);
  assert.equal(successor.civic.management!.areas.finance!.responsibility, 0);
  assert.deepEqual(sustained(relationshipExplanation(successor, rival).modifiers), []);
  const inOpposition = run(successor, crisis, 15);
  assert.ok(inOpposition.civic.management!.areas.finance!.responsibility < -.7);
  assert.equal(impact(inOpposition), 0);
  assert.equal(impact(endGovernmentTerm(inOpposition)), 0);
  const returned = startGovernmentTerm(inOpposition, player);
  assert.equal(impact(returned), 0);
  assert.ok(Math.abs(impact(run(returned, crisis, 4))) < 1);
  assert.ok(impact(run(returned, crisis, 18)) < -7);
  assert.ok(impact(run(returned, good, 12)) > 2);

  const reelect = applyElectionGovernment({ ...bad,
    politics: { ...bad.politics, lastElection: { ...bad.politics.lastElection, winningPartyId: bad.politics.playerPartyId } } });
  assert.equal(reelect.constitution.governmentTerms[0].personId, player);
  assert.equal(reelect.civic.management, bad.civic.management);
  assert.equal(impact(reelect), impact(bad));
  assert.equal(synchronizeManagement({ ...bad, civic: { ...bad.civic, cabinet: { ...bad.civic.cabinet, trabajo: rival.id } } }).civic.management, bad.civic.management);
  assert.equal(fullMonthsSince('2027-01-17', '2027-02-01'), 0);
  assert.equal(fullMonthsSince('2027-01-17', '2027-03-01'), 1);
});

test('opinion and relationship tooltips reconcile with actual values without counting one effect twice', () => {
  const bad = run(start(), crisis, 20);
  const minister = bad.civic.contacts.find(person => person.id === bad.civic.cabinet.trabajo)!;
  const family = bad.civic.contacts.find(person => person.kind === 'familia')!;
  const member = bad.civic.contacts.find(person => person.affiliationId === 'trabajo' && person.kind === 'social')!;
  const work = relationshipExplanation(bad, minister);
  const response = sustained(work.modifiers).find(item => item.id.endsWith('employment'))!;
  assert.ok(response.value < -5 && response.detail!.includes('Paro'));
  assert.equal(total(work.modifiers), work.value);
  assert.ok(work.value < relationshipExplanation(withoutManagement(bad), minister).value);
  assert.equal(sustained(relationshipExplanation(bad, family).modifiers).length, 0);
  assert.notEqual(total(sustained(relationshipExplanation(bad, member).modifiers)), total(sustained(work.modifiers)));
  assert.deepEqual(groupExplanation(bad, 'trabajo'), groupExplanation(withoutManagement(bad), 'trabajo'));

  const approval = popularityExplanation(bad);
  const reference = popularityExplanation(withoutManagement(bad));
  assert.equal(total(approval.modifiers), approval.value);
  assert.equal(round1(approval.value - reference.value), impact(bad));
  assert.ok(governmentOpinionStep(bad).popularity < governmentOpinionStep(withoutManagement(bad)).popularity);

  let affected = bad;
  let control = withoutManagement(bad);
  for (let day = 0; day < 45; day++) {
    affected = { ...affected, civic: evolvePublicOpinion(affected, organizationOpinions(affected)).civic };
    control = { ...control, civic: evolvePublicOpinion(control, organizationOpinions(control)).civic };
  }
  const concern = concernExplanation(affected, 'empleo');
  const satisfaction = satisfactionExplanation(affected, 'empleo');
  const difference = (rows: OpinionModifier[]) => rows.find(row => row.id === 'gestion-sostenida')!.value;
  assert.equal(difference(concern.modifiers), round1(concern.value - control.civic.attention.empleo));
  assert.equal(difference(satisfaction.modifiers), round1(satisfaction.value - control.civic.satisfaction.empleo));
  assert.ok(concern.value > control.civic.attention.empleo + 5);
  assert.ok(satisfaction.value < control.civic.satisfaction.empleo - 7);
  assert.equal(total(concern.modifiers), concern.value);
  assert.equal(total(satisfaction.modifiers), satisfaction.value);
  assert.ok(Math.abs(issueManagementScore(affected.civic) - issueManagementScore(control.civic)) < 1e-10);

  let recovered = run(affected, good, 12);
  for (let day = 0; day < 30; day++) recovered = { ...recovered, civic: evolvePublicOpinion(recovered, organizationOpinions(recovered)).civic };
  assert.ok(difference(concernExplanation(recovered, 'empleo').modifiers) < 0);
  assert.ok(difference(satisfactionExplanation(recovered, 'empleo').modifiers) > 0);
});

test('finance combines global burdens and prices use recorded pay only when comparable', () => {
  const state = run(start(), crisis, 9);
  const finance = economicObservations(state, state.currentDate).finance!;
  const manyDebts = { ...state, finance: { ...state.finance!, debts: Array.from({ length: 60 }, (_, i) => ({
    ...state.finance!.debts[0], id: String(i), principal: state.finance!.current.debt / 60,
  })) } };
  assert.deepEqual(economicObservations(manyDebts, state.currentDate).finance, finance);
  assert.equal(finance.adverse, 1);
  assert.match(finance.detail, /intereses del .* de los ingresos/);
  assert.equal(managementPopularity(state).filter(row => row.id.endsWith('finance')).length, 1);

  const squeezed = run(start(), { ...ordinary, quarterlyPay: -3.2 }, 9);
  assert.equal(economicObservations(squeezed, squeezed.currentDate).prices?.adverseLabel, 'Pérdida sostenida de poder adquisitivo');
  const legacy = { ...squeezed, finance: { ...squeezed.finance!, monthly: squeezed.finance!.monthly.map(period =>
    ({ ...period, realTakeHomePay: undefined })) } };
  assert.equal(economicObservations(legacy, legacy.currentDate).prices?.adverse, 0);
  assert.doesNotMatch(economicObservations(legacy, legacy.currentDate).prices!.detail, /salario neto/);
});

test('ministerial advice and public news report thresholds once, with time between dispatches', () => {
  let state = start();
  let adviceCount = 0;
  const headlines: { date: string; title: string }[] = [];
  for (let i = 0; i < 38; i++) {
    const assessed = closeWith(state, i < 18 ? crisis : good);
    const report = communicateManagement(assessed);
    state = report.state;
    if (report.news) {
      assert.ok(report.news.references!.some(ref => ref.kind === 'issue'));
      assert.ok(report.news.references!.some(ref => ref.kind === 'ministry'));
      state = addNews(state, [report.news]);
      headlines.push({ date: state.currentDate, title: report.news.headline });
    }
    const advised = advancePrivateMessages(state);
    adviceCount += advised.civic.messages.filter(msg => msg.topic.startsWith('gestion-') && msg.date === state.currentDate).length;
    assert.equal(communicateManagement(state).news, undefined);
    const sameClose = reviewManagement(state);
    assert.equal(sameClose, state);
    assert.equal(communicateManagement({ ...state, currentDate: addDays(state.currentDate, 1) }).news, undefined);
    state = advised;
  }
  assert.ok(adviceCount >= 1 && adviceCount <= 4);
  assert.ok(headlines.length <= 11 && headlines.some(item => item.title.includes('Cede la presión')));
  assert.ok(headlines.some(item => item.title.includes('sostenido') || item.title.includes('Saneamiento')));
  assert.ok(headlines.every((item, index) => !index || item.date >= addMonths(headlines[index - 1].date, 3)));
});

test('save and load preserve the exact assessment, and an older save opens a fresh baseline', t => {
  let value: string | null = null;
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: {
    getItem: () => value, setItem: (_key: string, saved: string) => { value = saved; },
  } } });
  t.after(() => previous ? Object.defineProperty(globalThis, 'window', previous) : Reflect.deleteProperty(globalThis, 'window'));
  const bad = run(start(), crisis, 12);
  const state = { ...bad, civic: evolvePublicOpinion(bad, organizationOpinions(bad)).civic };
  assert.equal(saveCampaign(state), 'saved');
  const restored = loadCampaign()!;
  assert.ok(restored);
  assert.deepEqual(restored.civic.management, JSON.parse(JSON.stringify(state.civic.management)));
  assert.deepEqual(managementPopularity(restored), managementPopularity(state));
  assert.equal(restored.finance!.monthly.at(-1)?.realTakeHomePay, state.finance!.monthly.at(-1)?.realTakeHomePay);
  const resumed = closeWith(restored, crisis);
  const uninterrupted = closeWith(state, crisis);
  assert.equal(JSON.stringify(resumed.civic.management), JSON.stringify(uninterrupted.civic.management));

  value = serializeCampaign(withoutManagement(state));
  const older = loadCampaign()!;
  assert.ok(older);
  assert.equal(older.civic.management!.since, state.currentDate);
  assert.equal(impact(older), 0);
  assert.equal(impact(closeWith(older, crisis)), 0);
});

test('the real monthly close yields the same assessment on continuous and accelerated clocks', () => {
  const state = start();
  const until = addMonths(state.currentDate, 5);
  const normal = advanceRealTimeMinutes(state, daysBetween(state.currentDate, until) * 1440).nextState;
  let accelerated = state;
  for (let frames = 0; accelerated.currentDate < until && frames < 160; frames++) {
    const frame = advanceFastForwardTick(accelerated, until, 'month');
    assert.equal(frame.shouldPause, false);
    accelerated = frame.nextState;
  }
  assert.equal(normal.currentDate, until);
  assert.equal(accelerated.currentDate, until);
  assert.equal(normal.civic.management!.reviewedOn, until);
  assert.ok(normal.finance!.monthly.at(-1)!.realTakeHomePay! > 0);
  assert.deepEqual(accelerated.civic.management, normal.civic.management);
  assert.deepEqual(managementPopularity(accelerated), managementPopularity(normal));
  assert.ok(MANAGEMENT_AREAS.every(id => normal.civic.management!.areas[id]?.observation));
});
