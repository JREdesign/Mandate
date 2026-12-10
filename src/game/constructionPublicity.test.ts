import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays, daysBetween, MINUTES_PER_DAY } from './calendar';
import { evaluateConstruction, proposeConstruction } from './construction';
import { reportConstructionMilestones } from './constructionPublicity';
import { newsReferenceDestination } from './navigation';
import { linkEntityText } from './news';
import { groupExplanation } from './opinions';
import { GROUP_BY_ID } from './organizations';
import { resolveRepercussions } from './repercussions';
import { expireTemporaryRecords } from './retention';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep, START_MINUTES_OF_DAY } from './simulation';
import type { GameState } from './types';
import { createInitialGameState } from './worldData';

const start = () => createInitialGameState('playing', 42);
const solar = { kind: 'fotovoltaica', capacity: 200, regionId: 'ES-ANDALUCIA', location: { lon: -5.7, lat: 37.4 } } as const;
const airport = { transportKind: 'aeropuerto', capacity: 8e6, points: [{ lon: -6.37, lat: 39.47, regionId: 'ES-EXTREMADURA' }] } as const;
const approval = (state: GameState) => state.newsFeed.find(item => item.id.startsWith('news-obra-aprobacion-'))!;

test('only approval publishes a named outlet and opens a linked project, without immediate social effects', () => {
  const initial = start();
  const draft = evaluateConstruction(initial, solar);
  assert.ok(draft.project);
  assert.equal(approval(initial), undefined);
  assert.equal(proposeConstruction(initial, { ...solar, capacity: 333 }), initial);
  const approved = proposeConstruction(initial, solar);
  const article = approval(approved);
  assert.equal(GROUP_BY_ID[article.sourceOrganizationId!].category, 'medio');
  const project = approved.construction!.projects[0];
  assert.ok(article.references?.every(reference => newsReferenceDestination(approved, reference)));
  assert.ok(linkEntityText(approved, article.headline, article.references!).some(part => part.reference?.id === project.id));
  assert.equal(article.time, '08:00');
  assert.equal(article.reaction, undefined);
  assert.equal(approved.leader.popularity, initial.leader.popularity);
  assert.deepEqual(approved.civic.satisfaction, initial.civic.satisfaction);
  assert.equal(approved.civic.pendingRepercussions.filter(item => item.relatedNewsId === article.id).length, 1);
});

test('different works can gain or lose satisfaction and the same collective can take opposing positions', () => {
  const initial = start();
  const constrained = { ...initial, nations: { ...initial.nations, [initial.playerNationId]: {
    ...initial.nations[initial.playerNationId], treasury: 2,
  } } };
  const projects = [
    { state: proposeConstruction(initial, solar), issue: 'energia', positive: true },
    { state: proposeConstruction(constrained, { ...airport, points: [...airport.points] }), issue: 'transporte-aereo', positive: false },
  ];
  for (const { state, issue, positive } of projects) {
    const article = approval(state);
    const queued = state.civic.pendingRepercussions.find(item => item.relatedNewsId === article.id)!;
    const before = groupExplanation(state, 'verde').value;
    const after = resolveRepercussions({ ...state, currentDate: queued.date, minutesOfDay: queued.minute }).state;
    const reaction = approval(after).reaction!;
    const position = reaction.organizationReactions!.find(item => item.organizationId === 'verde')!;
    assert.equal(position.value > 0, positive);
    assert.equal(groupExplanation(after, 'verde').value > before, positive);
    assert.equal(reaction.issueChanges.find(item => item.issue === issue)!.satisfaction > 0, positive);
    assert.equal(resolveRepercussions(after).state, after);
    const expired = expireTemporaryRecords({ ...after, currentDate: addDays(queued.date, 30) });
    assert.equal(expired.civic.organizations.verde.modifiers?.length, 0);
  }
});

test('work reactions resolve at the same instant in normal and accelerated play after serialization', () => {
  const approved = proposeConstruction(start(), solar);
  const queued = approved.civic.pendingRepercussions.find(item => item.relatedNewsId === approval(approved).id)!;
  const minutesUntil = daysBetween(approved.currentDate, queued.date) * MINUTES_PER_DAY + queued.minute - approved.minutesOfDay;
  assert.ok(minutesUntil >= 24 * 60 && minutesUntil <= 72 * 60);
  const early = advanceRealTimeMinutes(approved, minutesUntil - 1).nextState;
  assert.equal(approval(early).reaction, undefined);
  const exact = advanceRealTimeMinutes(JSON.parse(JSON.stringify(early)), 1).nextState;
  assert.ok(approval(exact).reaction?.organizationReactions?.length);
  const date = addDays(queued.date, 1);
  const normal = advanceRealTimeMinutes(approved, daysBetween(approved.currentDate, date) * MINUTES_PER_DAY
    + START_MINUTES_OF_DAY - approved.minutesOfDay).nextState;
  for (const step of ['day', 'week', 'month'] as const) {
    let fast = JSON.parse(JSON.stringify(approved)) as GameState;
    for (let frame = 0; frame < 60 && fast.currentDate < date; frame++) fast = advanceFastForwardTick(fast, date, step).nextState;
    assert.equal(fast.currentDate, date);
    assert.deepEqual(approval(fast).reaction, approval(normal).reaction);
    assert.equal(fast.civic.recentRepercussions.filter(entry => entry.newsId === approval(fast).id).length, 1);
  }
});

test('opening a new terminal publishes its transport link and a sustained delay is reported once', () => {
  const state = proposeConstruction(start(), { ...airport, capacity: 1e6, points: [...airport.points] });
  const project = state.construction!.projects[0];
  const complete = simulateSingleDayStep({ ...state, currentDate: '2027-01-31',
    construction: { ...state.construction!, projects: [{ ...project, progress: .999999, spent: project.cost * .999999 }] } }).nextState;
  const completion = complete.newsFeed.find(item => item.id === 'news-obra-finalizacion-' + project.id)!;
  assert.equal(complete.construction!.projects[0].status, 'finalizado');
  assert.ok(completion.references?.some(reference => reference.kind === 'project' && reference.id === project.id));
  const transport = completion.references!.find(reference => reference.kind === 'transport')!;
  assert.deepEqual(newsReferenceDestination(complete, transport), { transportId: project.id });

  const prev = { ...state.construction!, lastMonth: '2027-04' };
  const slow = { ...prev, lastMonth: '2027-05', projects: [{ ...project, status: 'ralentizado' as const, due: undefined, delays: ['Tesorería'] }] };
  const report = reportConstructionMilestones({ ...state, currentDate: '2027-05-01', construction: slow }, prev);
  assert.equal(report.news.length, 1);
  assert.match(report.news[0].summary, /tesorería/i);
  const next = reportConstructionMilestones({ ...report.state, currentDate: '2027-06-01', construction: { ...slow, lastMonth: '2027-06' } }, slow);
  assert.equal(next.news.length, 0);
});
