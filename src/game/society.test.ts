import assert from 'node:assert/strict';
import { acknowledgeJudicialNotice, judicialNoticePending } from './justice/cases/queries';
import test from 'node:test';
import { MINUTES_PER_DAY, addDays, daysBetween, formatClockTime } from './calendar.ts';
import { CIVIC_ISSUES, ISSUES, LAW_BY_ID, lawIssueWeights } from './civicData.ts';
import { acknowledgeVote, advanceCivicDay, castPlenaryVote, createCivicState, proposeBill } from './legislation.ts';
import { holdMeeting } from './meetingTestSupport.ts';
import { newsReferenceDestination } from './navigation.ts';
import { addNews, eventReferences, nationalNews, newsReferenceLabel } from './news.ts';
import { applyIssueChanges, electoratePolicySignal, satisfactionExplanation } from './opinions.ts';
import { appointMinister } from './personnel.ts';
import { PERSONALITY_CATEGORIES, PERSONALITY_CATEGORY_IDS, personalityCategories, personalityDirectoryContext } from './personalities.ts';
import { round1 } from './policies.ts';
import { resolveRepercussions, scheduleRepercussion } from './repercussions.ts';
import { advanceFastForwardTick, advanceRealTimeMinutes, computeFastForwardTarget, simulateSingleDayStep } from './simulation.ts';
import type { CivicIssue, GameState, PendingRepercussion, RepercussionKind } from './types.ts';
import { createInitialGameState } from './worldData.ts';

const start = (seed = 42) => createInitialGameState('playing', seed);
const minutesUntil = (state: GameState, item: PendingRepercussion) =>
  daysBetween(state.currentDate, item.date) * MINUTES_PER_DAY + item.minute - state.minutesOfDay;

test('every personality category has contacts and political and ministerial membership follows the active posts', () => {
  const state = start();
  assert.deepEqual(Object.values(PERSONALITY_CATEGORIES), [
    'Dirigentes ejecutivos', 'Organizaciones', 'Acreedores', 'Gobierno', 'Instituciones', 'Partido en el poder',
    'Otros partidos', 'Sindicatos', 'Asociaciones', 'Militares', 'Religiosos', 'Sectas', 'Multimillonarios',
    'Directores generales', 'Artistas', 'Intelectuales', 'Deportistas', 'Parientes',
  ]);
  const all = state.civic.contacts;
  const context = personalityDirectoryContext(state);
  assert.equal(new Set(all.map(contact => contact.id)).size, all.length);
  const populated = new Set(all.flatMap(contact => personalityCategories(contact, context)));
  assert.ok(PERSONALITY_CATEGORY_IDS.every(id => populated.has(id)));
  const union = all.find(contact => contact.postId === 'social-trabajo')!;
  assert.deepEqual(personalityCategories(union, context), ['organizaciones', 'sindicatos']);

  const delegate = all.find(contact => contact.postId === 'parlamentario-psoe')!;
  assert.ok(personalityCategories(delegate, context).includes('partido-gobierno'));
  const opposition = { ...state.politics, rulingPartyId: 'pp' };
  assert.ok(personalityCategories(delegate, { ...context, politics: opposition }).includes('otros-partidos'));
  const cabinet = appointMinister(state.civic, state.politics, delegate.id, 'hacienda', addDays(state.currentDate, 60));
  const newMinister = cabinet.contacts.find(contact => contact.id === delegate.id)!;
  assert.deepEqual(personalityCategories(newMinister, { ...context, civic: cabinet }), ['gobierno', 'partido-gobierno']);
  assert.equal(newMinister.trust, delegate.trust);
  assert.ok(cabinet.contacts.some(contact => contact.id === state.civic.cabinet.hacienda && contact.kind === 'reserva'));
});

test('83 concerns start with differentiated values and react to existing economic indicators', () => {
  const good = start();
  const nation = good.nations[good.playerNationId];
  const shock = createCivicState(good.politics, { ...nation, inflation: nation.inflation + 2.4 }, good.civic.seed);
  assert.equal(CIVIC_ISSUES.length, 83);
  assert.equal(new Set(Object.values(ISSUES)).size, 83);
  assert.equal(ISSUES.fiscalidad, 'Impuestos');
  assert.equal(ISSUES.sanidad, 'Salud');
  assert.ok(good.civic.attention.vivienda > good.civic.attention.tenis);
  assert.ok(shock.attention.energia > good.civic.attention.energia);
  assert.ok(shock.satisfaction['poder-adquisitivo'] < good.civic.satisfaction['poder-adquisitivo']);
  const withEconomy = (inflation: number, gdpGrowth: number) => ({
    ...good,
    nations: { ...good.nations, '724': { ...good.nations['724'], inflation, gdpGrowth } },
  });
  const advance = (s: GameState) => {
    for (let i = 0; i < 12; i++) s = advanceCivicDay({ ...s, currentDate: addDays(s.currentDate, 1), dayCount: s.dayCount + 1 }, []).state;
    return s;
  };
  const recovered = advance(withEconomy(.4, 6));
  const strained = advance(withEconomy(20, -4));
  for (const issue of ['poder-adquisitivo', 'empleo', 'vivienda'] as const) {
    assert.ok(recovered.civic.attention[issue] < strained.civic.attention[issue], issue);
    assert.ok(recovered.civic.satisfaction[issue] > strained.civic.satisfaction[issue], issue);
    assert.equal(satisfactionExplanation(strained, issue).value, strained.civic.satisfaction[issue]);
  }
  assert.equal(recovered.civic.satisfaction.tenis, 50);
  for (const values of [strained.civic.attention, strained.civic.satisfaction]) {
    assert.ok(CIVIC_ISSUES.every(issue => Number.isFinite(values[issue]) && values[issue] >= 0 && values[issue] <= 100));
  }
});

test('opposed electorates value a controversial measure differently', () => {
  const state = start();
  const law = { lawId: 'matrimonio', value: LAW_BY_ID.matrimonio.control!.proposal, amended: false };
  const voterValues = (social: number[]) => ({
    ...state,
    civic: { ...state.civic, ideology: { ...state.civic.ideology, social } },
  });
  const progressive = electoratePolicySignal(voterValues([100, 0, 0, 0, 0]), law);
  const conservative = electoratePolicySignal(voterValues([0, 0, 0, 0, 100]), law);
  assert.ok(progressive * conservative < 0);
  const weights = lawIssueWeights(LAW_BY_ID.matrimonio);
  assert.equal(weights[0][0], 'libertades');
  assert.ok(weights.some(([issue]) => issue === 'adopcion-homoparental'));
  assert.equal(new Set(weights.map(([issue]) => issue)).size, weights.length);
  assert.ok(Math.abs(weights.reduce((sum, [, weight]) => sum + weight, 0) - 1) < 1e-8);
});

test('pending effects use simulated minutes, are clamped, and are only applied once', () => {
  const state = start();
  const initial = { ...state, leader: { ...state.leader, popularity: 99.8 } };
  const windows: Record<RepercussionKind, [number, number]> = {
    declaracion: [1, 3], entrevista: [2, 6], reunion: [2, 12], escandalo: [1, 12], ley: [6, 48], presupuesto: [24, 72], economia: [6, 30], obra: [24, 72], reforma: [18, 54],
  };
  for (const [kind, [min, max]] of Object.entries(windows)) {
    const queued = scheduleRepercussion(initial, { id: kind, title: kind, kind: kind as RepercussionKind });
    const delay = minutesUntil(initial, queued.civic.pendingRepercussions[0]);
    assert.ok(delay >= min * 60 && delay <= max * 60, kind);
  }
  const effect = {
    id: 'publica-1', title: 'Comparecencia pública', kind: 'declaracion' as const,
    publicity: { id: 'comparecencia', value: 10, days: 2 },
    changes: [{ issue: 'sanidad' as const, attention: 200, satisfaction: -200 }],
    coverage: { headline: 'Comparecencia pública del Gobierno', summary: 'La aparición pública cambia la opinión ciudadana.', category: 'politica' as const, always: true },
  };
  const waiting = scheduleRepercussion(initial, effect);
  const pending = waiting.civic.pendingRepercussions[0];
  assert.equal(scheduleRepercussion(waiting, effect), waiting);
  assert.equal(advanceRealTimeMinutes(waiting, 0).nextState, waiting);
  const early = advanceRealTimeMinutes(waiting, minutesUntil(waiting, pending) - 1).nextState;
  assert.equal(early.leader.popularity, initial.leader.popularity);
  assert.equal(early.civic.recentRepercussions.length, 0);
  const done = advanceRealTimeMinutes(early, 1).nextState;
  assert.equal(done.civic.attention.sanidad, 100);
  assert.equal(done.civic.satisfaction.sanidad, 0);
  assert.equal(done.leader.popularity, 100);
  const reaction = done.civic.recentRepercussions[0];
  assert.equal(reaction.time, formatClockTime(pending.minute));
  assert.equal(reaction.delta, .2);
  assert.equal(done.civic.pendingRepercussions.length, 0);
  const news = done.newsFeed.find(item => item.id === reaction.newsId)!;
  assert.equal(news.popularityChange, reaction.delta);
  assert.equal(news.issueChanges?.[0].satisfaction, -initial.civic.satisfaction.sanidad);
  assert.equal(resolveRepercussions(done).state, done);
  assert.equal(addNews(done, [news]), done);
  assert.equal(advanceRealTimeMinutes(done, 10).nextState.leader.popularity, done.leader.popularity);
});

test('the same satisfaction improvement has more impact in a more pressing issue', () => {
  const state = start();
  const withResponse = (issue: CivicIssue) => {
    const effect = scheduleRepercussion(state, {
      id: issue, kind: 'declaracion', title: ISSUES[issue], changes: [{ issue, satisfaction: 22, attention: 0 }],
    });
    const [pending] = effect.civic.pendingRepercussions;
    return advanceRealTimeMinutes(effect, minutesUntil(effect, pending)).nextState.civic.recentRepercussions[0].delta;
  };
  assert.ok(withResponse('vivienda') > withResponse('tenis'));
  const merged = applyIssueChanges(state.civic, [
    { issue: 'sanidad', attention: 2, satisfaction: 1 },
    { issue: 'sanidad', attention: -1, satisfaction: 2 },
  ]);
  assert.deepEqual(merged.changes, [{ issue: 'sanidad', attention: 1, satisfaction: 3 }]);
});

test('a minor reaction updates its source article without publishing a duplicate', () => {
  const state = start();
  const source = nationalNews(state, {
    id: 'comparecencia', category: 'politica',
    headline: 'Comparecencia anunciada', summary: 'El Gobierno anuncia una comparecencia institucional.',
  });
  const queued = scheduleRepercussion(addNews(state, [source]), {
    id: 'comparecencia', kind: 'declaracion', title: 'Comparecencia pública', relatedNewsId: source.id,
    changes: [{ issue: 'sector-publico', attention: 1, satisfaction: 0 }],
    coverage: { headline: 'Reacción a la comparecencia', summary: 'Se conoce la reacción a la comparecencia.', category: 'politica' },
  });
  const [pending] = queued.civic.pendingRepercussions;
  assert.equal(queued.newsFeed.find(item => item.id === source.id)?.reaction, undefined);
  const resumed: GameState = JSON.parse(JSON.stringify(queued));
  const { nextState: done } = advanceRealTimeMinutes(resumed, minutesUntil(resumed, pending));
  const updated = done.newsFeed.find(item => item.id === source.id)!;
  assert.equal(updated.time, source.time);
  assert.equal(updated.reaction?.time, formatClockTime(pending.minute));
  assert.deepEqual(updated.reaction?.issueChanges, [{ issue: 'sector-publico', attention: 1, satisfaction: 0 }]);
  assert.equal(done.newsFeed.length, queued.newsFeed.length);
  assert.equal(done.civic.recentRepercussions[0].newsId, source.id);
});

test('law approval and its initial social reception are different events in the same campaign', () => {
  const s = start();
  const state = { ...s, politics: { ...s.politics, parties: s.politics.parties.map(party => ({
    ...party, seats: party.id === s.politics.rulingPartyId ? s.politics.totalSeats : 0,
  })) } };
  const draft = proposeBill(state, 'financiacion-sanitaria');
  const [{ id, voteDate }] = draft.civic.bills;
  assert.ok(draft.civic.attention.sanidad > state.civic.attention.sanidad);
  assert.ok(draft.civic.attention['sector-publico'] > state.civic.attention['sector-publico']);
  let session = draft;
  while (session.currentDate < voteDate) session = simulateSingleDayStep(session).nextState;
  const voted = castPlenaryVote(session, id);
  assert.equal(voted.civic.history[0].status, 'aprobada');
  assert.equal(voted.leader.popularity, session.leader.popularity);
  assert.deepEqual(voted.civic.satisfaction, session.civic.satisfaction);
  const pending = voted.civic.pendingRepercussions.find(item => item.id === 'pleno-' + id)!;
  const delay = minutesUntil(voted, pending);
  assert.ok(delay >= 24 * 60 && delay <= 72 * 60);
  assert.ok(voted.newsFeed.some(item => item.id === pending.relatedNewsId));
  const after = advanceRealTimeMinutes(acknowledgeVote(voted, id), delay).nextState;
  assert.equal(after.civic.recentRepercussions.filter(item => item.id === pending.id).length, 1);
  const again = advanceRealTimeMinutes(after, 3 * MINUTES_PER_DAY).nextState;
  assert.equal(again.newsFeed.filter(item => item.id === 'news-repercusion-' + pending.id).length,
    after.newsFeed.filter(item => item.id === 'news-repercusion-' + pending.id).length);
});

test('day, week and month advances keep every due reaction and its original timestamp', () => {
  for (const step of ['day', 'week', 'month'] as const) {
    const startState = start(86);
    let state = scheduleRepercussion(startState, { id: 'meet', kind: 'reunion', title: 'Reunión institucional' });
    const kinds = step === 'day' ? ['entrevista'] as const : ['entrevista', 'ley', 'presupuesto'] as const;
    for (const kind of kinds) state = scheduleRepercussion(state, { id: kind, kind, title: kind });
    const planned = [...state.civic.pendingRepercussions];
    const target = computeFastForwardTarget(state.currentDate, step);
    for (let tick = 0; tick < 40; tick++) {
      const advance = advanceFastForwardTick(state, target, step);
      state = advance.nextState;
      if (advance.reachedTarget) break;
    }
    assert.equal(state.currentDate, target);
    for (const due of planned) {
      const result = state.civic.recentRepercussions.filter(item => item.id === due.id);
      assert.equal(result.length, 1);
      assert.equal(result[0].date, due.date);
      assert.equal(result[0].time, formatClockTime(due.minute));
    }
  }
});

test('private meetings are neutral and a public complaint precedes its linked political reaction', () => {
  const state = start();
  const audience = holdMeeting(state, 'social-trabajo', 'escuchar');
  const heard = advanceRealTimeMinutes(audience, 12 * 60).nextState;
  assert.equal(heard.civic.recentRepercussions.length, 0);
  assert.deepEqual(heard.newsFeed, state.newsFeed);

  const proposed = proposeBill(state, 'iva', 22);
  const id = 'parlamentario-pp';
  const attempt = Array.from({ length: 20 }, (_, seed) =>
    holdMeeting({ ...proposed, civic: { ...proposed.civic, seed } }, id, 'sobornar'))
    .find(candidate => candidate.civic.pendingRepercussions.some(item => item.scandal))!;
  assert.ok(attempt);
  assert.equal(attempt.leader.popularity, proposed.leader.popularity);
  const pending = attempt.civic.pendingRepercussions.find(item => item.scandal)!;
  const published = attempt.newsFeed.find(item => item.id === pending.relatedNewsId)!;
  assert.ok(published.headline.includes('intento de soborno'));
  assert.equal(published.date, attempt.currentDate);
  assert.equal(published.reaction, undefined);
  assert.deepEqual(attempt.newsFeed.filter(item => item.id !== published.id), proposed.newsFeed);
  assert.ok(judicialNoticePending(attempt));
  const acknowledged = attempt.dueEventsToday.reduce((current, notice) => acknowledgeJudicialNotice(current, notice.id), attempt);
  const after = advanceRealTimeMinutes(acknowledged, minutesUntil(acknowledged, pending)).nextState;
  assert.equal(after.civic.corruption.incidents.filter(incident => incident.id === pending.id).length, 1);
  const complaint = after.newsFeed.find(item => item.id === after.civic.recentRepercussions[0].newsId)!;
  assert.ok(complaint.headline.includes('intento de soborno'));
  assert.equal(complaint.id, published.id);
  assert.equal(after.newsFeed.filter(item => item.id === complaint.id).length, 1);
  assert.equal(complaint.reaction?.popularityChange, round1(after.leader.popularity - proposed.leader.popularity));
  assert.ok(complaint.reaction!.popularityChange! < 0);
  assert.deepEqual(newsReferenceDestination(after, { kind: 'person', id }), { contactId: id });
});

test('the chronicle is chronological and every generated reference has a destination', () => {
  let state = start();
  const opening = state.newsFeed[0];
  const older = nationalNews({ ...state, currentDate: addDays(state.currentDate, -1) }, {
    id: 'archivo', category: 'politica', headline: 'Noticia de archivo', summary: 'Un acontecimiento anterior al inicio del escenario.',
  });
  state = addNews(state, [older, opening]);
  assert.equal(state.newsFeed[0], opening);
  assert.equal(state.newsFeed.at(-1), older);
  for (let day = 0; day < 45; day++) state = simulateSingleDayStep(state).nextState;
  assert.ok(state.newsFeed.some(item => item.scope === 'nacional'));
  assert.ok(state.newsFeed.some(item => item.scope === 'mundial'));
  const dates = state.newsFeed.map(item => item.date + item.time);
  assert.deepEqual(dates, [...dates].sort((a, b) => b.localeCompare(a)));
  assert.equal(new Set(state.newsFeed.map(item => item.id)).size, state.newsFeed.length);
  for (const event of state.newsFeed) {
    for (const ref of eventReferences(event)) {
      assert.ok(newsReferenceLabel(state, ref), JSON.stringify(ref));
      assert.ok(newsReferenceDestination(state, ref), JSON.stringify(ref));
    }
  }
  assert.deepEqual(newsReferenceDestination(state, { kind: 'organization', id: 'trabajo' }),
    { window: { menu: 'sociedad', id: 'sindicatos' }, focusId: 'trabajo' });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'issue', id: 'vivienda' }),
    { window: { menu: 'sociedad', id: 'opinion-publica' }, focusId: 'vivienda' });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'law', id: 'iva' }),
    { window: { menu: 'ministerios', id: 'hacienda' }, focusId: 'iva', ministryFocus: { ministryId: 'hacienda', tab: 'legislacion', lawId: 'iva' } });
  assert.equal(newsReferenceDestination(state, { kind: 'person', id: 'missing' }), undefined);
});
