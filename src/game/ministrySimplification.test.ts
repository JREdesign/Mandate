import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCampaign, serializeCampaign } from '../utils/storage';
import { characterFactory } from './characters';
import { createCommitment } from './commitments';
import { negotiableTopics } from './interlocution';
import { JUSTICE_POSTS } from './justice/profile';
import { MINISTRIES } from './ministries';
import { MINISTRY_PROFILES, retiredMinistryPost } from './ministrySections';
import { personalityCareer } from './personality';
import { appointmentIncompatibility, appointmentPost, appointToVacancy, dismissContact, postHolder } from './personnel';
import { negotiationFor, proposalChoiceIssue, proposalChoices, proposalContext } from './proposals';
import type { GameState, ScheduledEvent } from './types';
import { createInitialGameState } from './worldData';

const load = (state: GameState) => {
  const raw = serializeCampaign(state);
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    localStorage: { length: 1, getItem: (key: string) => key === 'mandate_campaign_v1' ? raw : null },
  } });
  try {
    const restored = loadCampaign();
    assert.ok(restored);
    return restored;
  } finally {
    if (previous) Object.defineProperty(globalThis, 'window', previous);
    else Reflect.deleteProperty(globalThis, 'window');
  }
};

test('las 17 carteras conservan sus ministros y el elenco funcional sin generar direcciones de sección', () => {
  const state = createInitialGameState('playing', 42);
  assert.equal(MINISTRIES.length, 17);
  for (const { id } of MINISTRIES) {
    assert.equal(postHolder(state, `ministro-${id}`)?.id, state.civic.cabinet[id]);
    assert.ok(MINISTRY_PROFILES[id].sections.length);
  }
  for (const id of Object.keys(JUSTICE_POSTS)) assert.ok(postHolder(state, id), id);
  assert.ok(postHolder(state, 'asesor-medico'));
  assert.ok(state.exterior!.envoys.every(id => state.civic.contacts.some(person => person.id === id)));
  assert.ok(!state.civic.contacts.some(person => retiredMinistryPost(person.postId)));
});

test('cargar una partida anterior archiva el cargo y conserva la persona, sus compromisos y la cita', () => {
  const base = createInitialGameState('playing', 137);
  const make = characterFactory(base.civic.seed, new Set(base.civic.contacts.map(row => row.name)));
  const directors = MINISTRIES.map(({ id }) => {
    const section = MINISTRY_PROFILES[id].sections[0];
    return make(`director-${id}-${section.id}`, 'director', id, `Dirección · ${section.name}`, 0, 0, '#86a7a5');
  });
  const former = directors.find(person => person.affiliationId === 'exteriores')!;
  const representative = postHolder(base, 'representacion-justicia')!;
  const topic = negotiableTopics(base, representative).find(row => row.demand)!;
  const commitment = createCommitment(base, former, topic, 'discreta', 'aceptado');
  const meeting: ScheduledEvent = { id: 'cita-previa', kind: 'reunion', status: 'active', date: base.currentDate, title: 'Reunión ya reservada',
    pauseOnReach: true, meeting: { personId: former.id, slot: 'manana', visibility: 'discreta', duration: 60, target: { postId: former.postId! } } };
  const minister = postHolder(base, 'ministro-interior')!;
  const old = { ...base, minutesOfDay: 540, agenda: [meeting, ...base.agenda],
    personalFinances: { ...base.personalFinances!, balancesUSD: { ...base.personalFinances!.balancesUSD, [former.id]: 21_000 } },
    civic: { ...base.civic, contacts: [...base.civic.contacts.map(person => person.id === minister.id
      ? { ...person, previousPost: { postId: former.postId!, kind: former.kind, affiliationId: former.affiliationId, role: former.role } } : person), ...directors],
    vacantPosts: { ...base.civic.vacantPosts, 'director-exteriores-consulados': {
      postId: 'director-exteriores-consulados', kind: 'director' as const, affiliationId: 'exteriores', role: 'Dirección · Asuntos consulares',
    } }, interlocution: { contacts: {}, commitments: [commitment] } } };

  const restored = load(old);
  for (const director of directors) {
    const person = restored.civic.contacts.find(row => row.id === director.id)!;
    assert.equal(person.name, director.name);
    assert.equal(person.postId, null);
    assert.equal(person.previousPost?.postId, director.postId);
    assert.ok(personalityCareer(restored, person).some(row => row.label === director.role && !row.current));
  }
  assert.deepEqual(restored.civic.cabinet, old.civic.cabinet);
  assert.equal(restored.personalFinances!.balancesUSD[former.id], 21_000);
  assert.equal(restored.civic.interlocution?.commitments[0].actorId, former.id);
  assert.equal(restored.civic.interlocution?.commitments[0].id, commitment.id);
  assert.equal(restored.agenda.find(event => event.id === meeting.id)?.meeting?.visibility, 'discreta');
  const retiredVacancy = 'director-exteriores-consulados';
  const guest = restored.civic.contacts.find(person => person.id === former.id)!;
  assert.equal(appointmentPost(restored, retiredVacancy), undefined);
  assert.match(appointmentIncompatibility(restored, guest, retiredVacancy) ?? '', /se ha suprimido/);
  assert.equal(appointToVacancy(restored, guest.id, retiredVacancy), restored.civic);

  const context = proposalContext(restored, guest.id)!;
  const negotiation = negotiationFor(context);
  assert.ok(proposalChoices(context, negotiation, 'offered').some(item => item.kind === 'appointment' && !retiredMinistryPost(item.postId)));
  assert.ok(!proposalChoices(context, negotiation, 'offered').some(item => item.kind === 'appointment' && retiredMinistryPost(item.postId)));
  assert.match(proposalChoiceIssue(context, negotiation, 'offered', { kind: 'appointment', postId: former.postId!, incumbentId: former.id }) ?? '', /se ha suprimido/);
  const dismissed = dismissContact(restored, minister.id);
  assert.equal(postHolder(dismissed, former.postId!), undefined);
  assert.equal(postHolder(dismissed, 'ministro-interior'), undefined);
  const reloaded = load(restored);
  assert.deepEqual(JSON.parse(JSON.stringify(reloaded.civic.contacts)), JSON.parse(JSON.stringify(restored.civic.contacts)));
});
