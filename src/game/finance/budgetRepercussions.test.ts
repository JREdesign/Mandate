import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { setInteriorBudget } from '../interior/portfolio';
import { setJusticeBudget } from '../justice/portfolio';
import { acknowledgeCriticalNotice, pendingCriticalNotice } from '../interruptions';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import { setTransportBudget } from '../transport/portfolio';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { setFunding } from './spending';

const start = () => createInitialGameState('playing', 42);
const set = (state: GameState, level: number) => setJusticeBudget(setInteriorBudget(state, 'publica', level), 'tribunales', level);
const decisions = (state: GameState) => state.civic.pendingRepercussions.filter(row => row.budgetChange);

function through(state: GameState, until: string, clock = false) {
  while (state.currentDate < until) {
    const notice = pendingCriticalNotice(state);
    if (notice) state = acknowledgeCriticalNotice(state, notice.id);
    const step = clock ? advanceRealTimeMinutes(state, 1440) : advanceFastForwardTick(state, until, 'month');
    assert.ok(step.nextState.currentDate > state.currentDate || pendingCriticalNotice(step.nextState));
    state = step.nextState;
  }
  return state;
}

test('un presupuesto rectificado antes de aplicarse conserva la crónica y no deja repercusiones del aumento', () => {
  const initial = start();
  const control = through(initial, '2027-02-05');
  for (const date of ['2027-01-01', '2027-01-02', '2027-01-12']) {
    const adjusted = set(initial, 50);
    assert.equal(adjusted.finance?.sequence, initial.finance?.sequence);
    const announced = through(adjusted, date);
    const original = decisions(announced);
    assert.equal(original.length, 2);
    assert.ok(original.every(row => row.date >= '2027-02-01'));
    const restored = set(announced, 25);
    for (const item of original) {
      assert.ok(restored.newsFeed.some(row => row.id === item.id));
      const story = restored.newsFeed.find(row => row.id === `${item.id}-rectificacion` && row.relatedNewsId === item.id);
      assert.ok(story && story.summary.includes('recupera el nivel 25'));
      assert.equal(story.references?.[0]?.kind, 'ministry-budget');
      assert.equal(story.references?.length, 1);
    }
    assert.ok(decisions(restored).every(row => !row.changes));
    const after = through(deserializeCampaign(serializeCampaign(restored)), '2027-02-05', date !== '2027-01-02');
    assert.deepEqual(after.finance?.monthly, control.finance?.monthly);
    assert.deepEqual(after.interior?.monthly, control.interior?.monthly);
    assert.deepEqual(after.justice?.monthly, control.justice?.monthly);
    assert.deepEqual(after.civic.attention, control.civic.attention);
    assert.deepEqual(after.civic.satisfaction, control.civic.satisfaction);
    assert.equal(after.leader.popularity, control.leader.popularity);
    assert.ok(after.civic.recentRepercussions.every(row => !original.some(item => item.id === row.id)));
    assert.equal(decisions(after).length, 0);
  }
});

test('las revisiones sucesivas dejan una sola reacción a la asignación mantenida', () => {
  const initial = start();
  const announced = through(set(initial, 45), '2027-01-03');
  const revisions = set(set(set(announced, 31), 27), 38);
  const approved = set(through(initial, '2027-01-03'), 38);
  assert.equal(decisions(revisions).length, 2);
  assert.equal(revisions.newsFeed.filter(row => row.id.endsWith('-rectificacion')).length, 2);
  for (const item of decisions(revisions)) {
    const ordinary = decisions(approved).find(row => row.budgetChange?.scope === item.budgetChange?.scope);
    assert.deepEqual(item.changes, ordinary?.changes);
  }
  const applied = through(revisions, '2027-02-05');
  const original = decisions(announced);
  assert.equal(applied.civic.recentRepercussions.filter(row => original.some(item => item.id === row.id)).length, 2);
  assert.deepEqual(applied.finance?.monthly, through(approved, '2027-02-05').finance?.monthly);

  const reduced = set(initial, 12);
  assert.ok(decisions(reduced).every(row => row.changes?.some(change => change.satisfaction < 0)));
  assert.equal(through(reduced, '2027-02-05').civic.recentRepercussions.filter(row => decisions(reduced).some(item => item.id === row.id)).length, 2);
  assert.ok(decisions(set(initial, 26)).every(row => !row.changes && !row.relatedNewsId));
});

test('una subida durante el intervalo de recuperación puede revertirse cuando termina sin anunciar un recorte ficticio', () => {
  const february = setJusticeBudget(through(start(), '2027-02-01'), 'tribunales', 40);
  const march = through(february, '2027-03-01');
  const raised = setJusticeBudget(march, 'tribunales', 50);
  const restored = setJusticeBudget(through(raised, '2027-03-09'), 'tribunales', 40);
  const pending = decisions(restored).find(row => row.budgetChange?.closesOn === '2027-04-01');
  assert.ok(pending && !pending.relatedNewsId && !pending.changes);
  const actual = through(restored, '2027-04-05');
  const control = through(march, '2027-04-05');
  assert.deepEqual(actual.finance?.monthly, control.finance?.monthly);
  assert.deepEqual(actual.civic.satisfaction, control.civic.satisfaction);
  assert.equal(actual.leader.popularity, control.leader.popularity);
});

test('Transporte y las asignaciones generales usan la misma consolidación presupuestaria', () => {
  const initial = start();
  const raised = setFunding(setTransportBudget(initial, 'publico', 45), 'educacion', 130);
  assert.equal(decisions(raised).length, 2);
  const rectified = setFunding(setTransportBudget(raised, 'publico', 25), 'educacion', 100);
  assert.ok(decisions(rectified).every(row => !row.changes));
  const after = through(rectified, '2027-02-05');
  const control = through(initial, '2027-02-05');
  assert.deepEqual(after.finance?.monthly, control.finance?.monthly);
  assert.deepEqual(after.civic.satisfaction, control.civic.satisfaction);
});

test('la cobertura de rectificaciones no altera los sucesos ni las cuentas de los meses posteriores', () => {
  let control = start(), rectified = control;
  for (let month = 0; month < 7; month++) {
    const closesOn = addMonths(control.currentDate, 1);
    control = through(control, closesOn);
    rectified = through(set(set(rectified, 50), 25), closesOn);
    assert.deepEqual(rectified.finance?.monthly.at(-1), control.finance?.monthly.at(-1));
    assert.deepEqual(rectified.interior?.monthly.at(-1), control.interior?.monthly.at(-1));
    assert.deepEqual(rectified.justice?.monthly.at(-1), control.justice?.monthly.at(-1));
    assert.equal(rectified.leader.popularity, control.leader.popularity);
  }
});
