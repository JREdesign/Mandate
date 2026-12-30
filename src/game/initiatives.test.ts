import test from 'node:test';
import assert from 'node:assert/strict';
import { addMonths } from './calendar';
import { advanceEconomyAndConstruction, evaluateConstruction, proposeConstruction } from './construction';
import { advanceInitiatives, INITIATIVE_RULES, updateInitiative } from './initiatives';
import { newsReferenceDestination } from './navigation';
import { newsReferenceLabel } from './news';
import { formalizeAppointment } from './personnel';
import { deletePrivateMessage, inboxMessages } from './privateMessages';
import { expireTemporaryRecords } from './retention';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep } from './simulation';
import { testTransportGeography } from './transportTestAtlas';
import { createInitialGameState } from './worldData';
import type { GameState } from './types';

const start = () => createInitialGameState('playing', 42);
const geography = testTransportGeography;
const close = (state: GameState) => advanceEconomyAndConstruction({ ...state, currentDate: addMonths(state.currentDate, 1) });
function powerDeficit(state: GameState, deficit: number) {
  const resources = state.territorialEconomy!.resources!;
  const monthly = [...resources.history.monthly];
  const latest = monthly.pop()!;
  const power = { ...latest.power, deficit: latest.power.demand * deficit, served: latest.power.demand * (1 - deficit) };
  resources.history = { ...resources.history, monthly: [...monthly, { ...latest, power }] };
  return state;
}

test('a measured electricity deficit leads to actionable, persistent advice and resolves when coverage recovers', t => {
  const closed = powerDeficit(close(start()), .12);
  const state = advanceInitiatives(closed, geography());
  const entry = state.initiatives!.entries.find(item => item.objective.kind === 'power')!;
  assert.ok(entry);
  assert.equal(advanceInitiatives(state, geography()), state);
  assert.equal(entry.actor.personId, state.civic.cabinet.industria);
  assert.ok(entry.facts.some(fact => fact.label === 'Déficit eléctrico' && fact.value === 12));
  const withCompetence = (competence: number) => advanceInitiatives({ ...closed, civic: { ...closed.civic,
    contacts: closed.civic.contacts.map(person => person.id === closed.civic.cabinet.industria ? { ...person, competence } : person),
  } }, geography());
  const inexperienced = withCompetence(5), experienced = withCompetence(95);
  assert.deepEqual(inexperienced.initiatives, experienced.initiatives);
  assert.deepEqual(inexperienced.civic.messages, experienced.civic.messages);
  assert.equal(state.construction, closed.construction);
  assert.equal(state.leader.popularity, closed.leader.popularity);
  const considering = updateInitiative(state, entry.id, 'en consideración');
  assert.equal(considering.initiatives!.entries.find(item => item.id === entry.id)?.status, 'en consideración');
  const readout = deletePrivateMessage(considering, entry.messageId);
  assert.ok(!inboxMessages(readout).some(message => message.id === entry.messageId));
  const pruned = expireTemporaryRecords({ ...readout, currentDate: addMonths(readout.currentDate, 4) });
  assert.ok(!pruned.civic.messages.some(message => message.id === entry.messageId));
  assert.ok(pruned.initiatives!.entries.some(item => item.id === entry.id));
  const recovered = advanceInitiatives(powerDeficit(close(considering), 0), geography());
  assert.equal(recovered.initiatives!.entries.find(item => item.id === entry.id)?.status, 'resuelta');
  assert.equal(recovered.construction, considering.construction);
  assert.deepEqual(JSON.parse(JSON.stringify(recovered.initiatives)), recovered.initiatives);
  t.diagnostic(entry.title + ' · déficit del 12 % en escenario de estrés');
});

test('route opportunities use the same project evaluation and their references open real entities', t => {
  const state = advanceInitiatives(close(start()), geography());
  const entry = state.initiatives!.entries.find(item => item.objective.kind === 'connection')!;
  assert.ok(entry && entry.action.kind === 'evaluate');
  const { proposal } = entry.action;
  const assessment = evaluateConstruction(state, proposal, geography());
  assert.ok(assessment.project && assessment.demand?.improvedPairs);
  assert.ok(entry.references.every(reference => newsReferenceLabel(state, reference)));
  assert.ok(entry.references.every(reference => newsReferenceDestination(state, reference)));
  assert.equal(state.construction, undefined, 'la recomendación solo genera un borrador evaluable');
  const approved = proposeConstruction(state, proposal, geography());
  const waiting = advanceInitiatives(close(approved), geography());
  assert.equal(waiting.initiatives!.entries.find(item => item.id === entry.id)?.status, 'en ejecución');
  const project = waiting.construction!.projects[0];
  assert.deepEqual(newsReferenceDestination(waiting, { kind: 'project', id: project.id }),
    { construction: { ministry: 'transporte', entity: 'project', id: project.id } });
  t.diagnostic(entry.title + ' · ' + assessment.demand.improvedPairs + ' pares con mejora');
});

test('ministry vacancies send no advice and a change of holder preserves the origin of previous advice', () => {
  const original = close(start());
  const vacant: GameState = { ...original, civic: { ...original.civic, cabinet: { ...original.civic.cabinet, transporte: '', industria: '' } } };
  assert.equal(advanceInitiatives(vacant, geography()).initiatives?.entries.length, 0);
  const first = advanceInitiatives(original, geography());
  const old = first.initiatives!.entries.find(entry => entry.actor.ministryId === 'transporte')!;
  assert.ok(old);
  const successor = first.civic.contacts.find(person => person.id === 'personalidad-investigacion-universitaria');
  assert.ok(successor);
  const newCabinet: GameState = { ...first, civic: formalizeAppointment(first, successor, 'ministro-transporte') };
  assert.equal(newCabinet.civic.cabinet.transporte, successor.id);
  const later = [0, 1, 2].reduce((state) => advanceInitiatives(close(state), geography()), newCabinet);
  assert.equal(later.initiatives!.entries.find(entry => entry.id === old.id)?.actor.personId, old.actor.personId);
  assert.ok(later.initiatives!.entries.some(entry => entry.actor.ministryId === 'transporte' && entry.actor.personId === successor.id));
  assert.equal(new Set(later.initiatives!.entries.map(entry => entry.situationId)).size, later.initiatives!.entries.length);
});

test('the monthly detector finds genuine modernization and delayed-work cases without repeat notices', t => {
  let state = proposeConstruction(start(), { kind: 'fotovoltaica', capacity: 50, regionId: 'ES-ANDALUCIA', location: { lon: -5.7, lat: 37.4 } });
  const heard = new Map<string, number>();
  const observed = new Set<string>();
  for (let count = 0; count < 10; count++) {
    state = close(state);
    if (count === 0) state.construction!.projects[0] = { ...state.construction!.projects[0], cost: 10 };
    if (count >= 2) {
      state = { ...state, nations: { ...state.nations, '724': { ...state.nations['724'], treasury: 0 } } };
    }
    state = advanceInitiatives(state, geography());
    const entries = state.initiatives?.entries ?? [];
    for (const entry of entries) observed.add(entry.title);
    const sent = state.civic.messages.filter(msg => msg.initiativeId && msg.date === state.currentDate);
    assert.ok(sent.length <= INITIATIVE_RULES.globalPerReview);
    for (const message of sent) heard.set(message.topic, (heard.get(message.topic) ?? 0) + 1);
  }
  assert.ok([...observed].some(title => title.startsWith('Modernización')));
  assert.ok([...observed].some(title => title.startsWith('Seguimiento de la obra')));
  assert.ok([...heard.values()].every(count => count <= 2));
  t.diagnostic([...observed].filter(title => title.startsWith('Modernización') || title.startsWith('Seguimiento')).join(' · '));
});

test('continuous minutes and fast-forward apply the same closing, and five years keep the ledger bounded', t => {
  const geo = geography();
  let previous = start();
  while (previous.currentDate < '2027-01-31') previous = simulateSingleDayStep(previous, 480, geo).nextState;
  const continuous = advanceRealTimeMinutes(previous, 1440, geo).nextState;
  const accelerated = advanceFastForwardTick(previous, '2027-02-01', 'month', geo).nextState;
  assert.equal(continuous.currentDate, '2027-02-01');
  assert.deepEqual(continuous.initiatives, accelerated.initiatives);
  let state = start();
  let messages = 0, peak = 0;
  const started = performance.now();
  for (let month = 0; month < 60; month++) {
    state = advanceInitiatives(close(state), geo);
    const sent = state.civic.messages.filter(message => message.initiativeId && message.date === state.currentDate).length;
    peak = Math.max(peak, sent);
    messages += sent;
    state = expireTemporaryRecords(state);
  }
  assert.ok(peak <= INITIATIVE_RULES.globalPerReview);
  assert.ok(state.initiatives!.entries.length <= INITIATIVE_RULES.maxClosed + 10);
  assert.ok(messages > 0 && messages < 90);
  t.diagnostic(`${messages} avisos en 60 meses, pico ${peak}, ${state.initiatives!.entries.length} expedientes, ${Math.round(performance.now() - started)} ms`);
});
