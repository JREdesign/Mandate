import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceFastForwardTick,
  advanceRealTimeMinutes,
  computeFastForwardTarget,
  formatClockTime,
  simulateSingleDayStep,
  START_MINUTES_OF_DAY,
} from './simulation.ts';
import { callSnapElections } from './politics.ts';
import { acknowledgeCriticalNotice, pendingCriticalNotice } from './interruptions';
import { createInitialGameState } from './worldData.ts';

test('formatClockTime formats 24h HH:MM cleanly across midnight boundaries', () => {
  assert.equal(formatClockTime(0), '00:00');
  assert.equal(formatClockTime(START_MINUTES_OF_DAY), '08:00');
  assert.equal(formatClockTime(13 * 60 + 45), '13:45');
  assert.equal(formatClockTime(23 * 60 + 59), '23:59');
  assert.equal(formatClockTime(24 * 60 + 15), '00:15');
});

test('advanceRealTimeMinutes progresses smoothly within a day and rolls over across midnight', () => {
  const initial = createInitialGameState('playing');
  assert.equal(initial.currentDate, '2027-01-01');
  assert.equal(initial.minutesOfDay, 480);

  // Intraday tick (+45 min -> 08:45, same day)
  const r1 = advanceRealTimeMinutes(initial, 45);
  assert.equal(r1.daysCrossed, 0);
  assert.equal(r1.nextState.currentDate, '2027-01-01');
  assert.equal(r1.nextState.minutesOfDay, 525);
  assert.equal(formatClockTime(r1.nextState.minutesOfDay), '08:45');

  // Roll over midnight (+16h -> 00:45 on January 2)
  const r2 = advanceRealTimeMinutes(r1.nextState, 16 * 60);
  assert.equal(r2.daysCrossed, 1);
  assert.equal(r2.nextState.currentDate, '2027-01-02');
  assert.equal(r2.nextState.dayCount, 2);
  assert.equal(formatClockTime(r2.nextState.minutesOfDay), '00:45');
});

test('multi-day simulation generates both national and world events with bounded metrics', () => {
  let state = createInitialGameState('playing', 42);
  let nationalCount = 0;
  let worldCount = 0;

  for (let i = 0; i < 45; i++) {
    const res = simulateSingleDayStep(state);
    state = res.nextState;
    for (const ev of res.generatedEvents) {
      if (ev.scope === 'nacional') nationalCount += 1;
      if (ev.scope === 'mundial') worldCount += 1;
      assert.ok(ev.headline.length > 10);
      assert.ok(ev.summary.length > 15);
      assert.ok(ev.impacts.length || ev.references?.length || ev.issueChanges?.length);
    }
  }

  assert.equal(state.dayCount, 46);
  assert.ok(nationalCount >= 4, `Expected >=4 national events over 45 days, got ${nationalCount}`);
  assert.ok(worldCount >= 4, `Expected >=4 world events over 45 days, got ${worldCount}`);
  assert.ok(state.newsFeed.length >= nationalCount + worldCount);

  const spain = state.nations['724'];
  assert.ok(Number.isFinite(spain.gdp) && spain.gdp > 100);
  assert.ok(spain.stability >= 15 && spain.stability <= 98);
  assert.ok(spain.inflation >= 0.2 && spain.inflation <= 24);
  assert.ok(state.leader.popularity >= 0 && state.leader.popularity <= 100);

  const pollSum = state.politics.parties.reduce((acc, p) => acc + p.pollingShare, 0);
  assert.ok(pollSum >= 99.5 && pollSum <= 100.5, `Expected polls ~100%, got ${pollSum}`);
});

test('animated fast-forward halts for meetings and continues after resolving an election', () => {
  let state = createInitialGameState('playing', 3);
  state = {
    ...state,
    agenda: [
      {
        id: 'meet-1',
        date: '2027-01-05',
        title: 'Consejo de Política Fiscal',
        kind: 'reunion',
        pauseOnReach: true,
        status: 'pending',
      },
    ],
  };

  const monthTarget = computeFastForwardTarget(state.currentDate, 'month');
  let reached = false;
  let paused = false;
  let ticks = 0;

  while (!reached && ticks < 40) {
    const tick = advanceFastForwardTick(state, monthTarget, 'month');
    state = tick.nextState;
    reached = tick.reachedTarget;
    paused = tick.shouldPause;
    ticks += 1;
  }

  assert.equal(state.currentDate, '2027-01-05');
  assert.equal(paused, true);
  assert.equal(state.stoppedEarlyForEvent, true);
  assert.equal(state.dueEventsToday.length, 1);
  assert.equal(state.dueEventsToday[0].id, 'meet-1');

  // An election that changes who governs shows its result before fast-forward can continue.
  const { politics: calledPol, event: elecEvt } = callSnapElections(state.politics, state.currentDate);
  const challenger = calledPol.parties.find(party => party.scope === 'nacional' && party.id !== calledPol.rulingPartyId)!;
  const otherPolling = calledPol.parties.filter(party => party.id !== challenger.id).reduce((total, party) => total + party.pollingShare, 0);
  state = {
    ...state,
    politics: { ...calledPol, parties: calledPol.parties.map(party => ({ ...party,
      pollingShare: party.id === challenger.id ? 55 : party.pollingShare * 45 / otherPolling,
    })) },
    agenda: [...state.agenda, elecEvt],
    dueEventsToday: [],
    stoppedEarlyForEvent: false,
  };

  let hitElec = false;
  for (let i = 0; i < 70 && !hitElec; i++) {
    const tick = advanceFastForwardTick(state, '2027-06-01', 'month');
    state = tick.nextState;
    hitElec = tick.hitElection;
    if (hitElec) assert.equal(tick.shouldPause, !!pendingCriticalNotice(state));
  }

  assert.equal(hitElec, true);
  assert.equal(state.currentDate, elecEvt.date);
  assert.equal(state.politics.lastElection.date, elecEvt.date);
  assert.equal(state.politics.rulingPartyId, challenger.id);
  const notice = pendingCriticalNotice(state)!;
  assert.ok(notice.id.startsWith('news-election-'));
  assert.equal(advanceFastForwardTick(state, '2027-06-01', 'month').shouldPause, true);
  state = acknowledgeCriticalNotice(state, notice.id);
  assert.equal(advanceFastForwardTick(state, '2027-06-01', 'month').shouldPause, false);
  assert.ok(state.newsFeed[0]?.headline.includes('Resultados electorales'));
});
