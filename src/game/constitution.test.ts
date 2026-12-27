import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { addDays, addMonths } from './calendar';
import { ARTICLE_IDS, ARTICLES, CONSTITUTION_TITLES } from './constitution/catalog';
import { passesReformVote, requiredReformVotes, validProvisions, type ReformDraft } from './constitution/model';
import { reformOutlook, reformReactions } from './constitution/reformOpinions';
import { evaluateConstitutionDraft, validateConstitution } from './constitution/validation';
import { canBeginMandate, canExerciseExecutive, currentGovernment, eligibleElectionParties, governmentTermEnd, institutionalRules, organizationStatus, partyRecognized } from './constitution/rules';
import { applyInstitutionalTransition, appointInterimStateHolder, confirmInterimGovernment, interimStateCandidates } from './constitution/transitions';
import { advanceConfidence, changeGovernmentPact, dissolveParliament } from './governance';
import { acknowledgeCriticalNotice, pendingCriticalNotice } from './interruptions';
import { acknowledgeVote, castPlenaryVote, proposalUnavailable, proposeBill, proposeConstitutionalReform, withdrawParliamentaryMatter } from './legislation';
import { constitutionalWait } from './legislativeStability';
import { resolvedMeetingAction } from './meetingTestSupport';
import { newsReferenceDestination } from './navigation';
import { addNews, nationalNews } from './news';
import { popularityExplanation } from './opinions';
import { activeDefeatModifiers } from './parliamentaryDefeats';
import { getGovernmentMajorityStatus, projectCurrentPolls, resolveGeneralElection } from './politics';
import { expireTemporaryRecords } from './retention';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep } from './simulation';
import type { GameState, ScheduledEvent } from './types';
import { createInitialGameState } from './worldData';
import { deserializeCampaign, loadCampaign, saveCampaign, serializeCampaign } from '../utils/storage';

const start = () => createInitialGameState('playing', 42);
const propose = (state: GameState, alternatives: ReformDraft['alternatives'], options: Omit<ReformDraft, 'alternatives'> = {}) =>
  proposeConstitutionalReform(state, { alternatives, ...options });

function configure(state: GameState, alternatives: ReformDraft['alternatives']) {
  const draft = evaluateConstitutionDraft(state.constitution, { alternatives }, state.politics);
  assert.deepEqual(draft.errors, []);
  return applyInstitutionalTransition(state, draft.setup);
}

function negotiateAll(state: GameState) {
  // The vote itself is still counted from the current parties and their representatives.
  const pledges = state.civic.contacts.filter(person => person.kind === 'parlamentario').map(person => person.id);
  return { ...state, constitution: { ...state.constitution, pending: state.constitution.pending.map(reform => ({ ...reform, pledges })) } };
}

function reachVote(state: GameState, mode: 'continuo' | 'rapido') {
  const target = state.constitution.pending[0].voteDate;
  for (let i = 0; i < 10 && state.currentDate < target; i++) {
    state = mode === 'continuo' ? advanceRealTimeMinutes(state, 1440).nextState : advanceFastForwardTick(state, target, 'week').nextState;
  }
  assert.equal(state.currentDate, target);
  assert.equal(state.civic.plenary.queue[0], state.constitution.pending[0].id);
  return state;
}

function attachStorage(t: TestContext) {
  const data = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: {
    get length() { return data.size; },
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
    key: (index: number) => [...data.keys()][index] ?? null,
  } } });
  t.after(() => previous ? Object.defineProperty(globalThis, 'window', previous) : Reflect.deleteProperty(globalThis, 'window'));
}

test('al cargar se cancelan las citas abiertas con el jugador y se conserva la agenda restante', t => {
  attachStorage(t);
  const initial = start();
  const priorMeeting: ScheduledEvent = { id: 'cita-propia-activa', kind: 'reunion', title: 'Reunión', date: initial.currentDate,
    status: 'active', pauseOnReach: true, meeting: { personId: initial.constitution.playerPersonId, slot: 'manana', visibility: 'discreta' } };
  const completed: ScheduledEvent = { ...priorMeeting, id: 'cita-propia-cerrada', date: addDays(initial.currentDate, -1), status: 'completed' };
  const otherMeeting: ScheduledEvent = { ...priorMeeting, id: 'cita-con-tercero', status: 'pending', date: addDays(initial.currentDate, 1),
    meeting: { personId: 'asesor-gabinete', slot: 'manana', visibility: 'discreta' } };
  saveCampaign({ ...initial, minutesOfDay: 540, agenda: [completed, priorMeeting, otherMeeting], dueEventsToday: [priorMeeting], stoppedEarlyForEvent: true });

  const restored = loadCampaign();
  assert.ok(restored);
  assert.deepEqual(restored.agenda, [completed, { ...priorMeeting, status: 'cancelled', closedOn: initial.currentDate },
    { ...otherMeeting, meeting: { ...otherMeeting.meeting!, duration: 60 } }]);
  assert.deepEqual(restored.dueEventsToday, []);
  assert.equal(restored.stoppedEarlyForEvent, false);
  assert.equal(advanceRealTimeMinutes(restored, 60).shouldPause, false);
  assert.equal(advanceFastForwardTick(restored, otherMeeting.date, 'day').shouldPause, false);
});

test('el catálogo universal tiene 34 artículos únicos y el perfil español abre en 2027 con sus dos jefaturas', () => {
  const state = start();
  assert.equal(ARTICLE_IDS.length, 34);
  assert.deepEqual(CONSTITUTION_TITLES.map(title => ARTICLE_IDS.filter(id => ARTICLES[id].title === title.id).length), [6, 5, 6, 11, 5, 1]);
  assert.equal(new Set(ARTICLE_IDS.map(id => ARTICLES[id].number)).size, 34);
  assert.ok(ARTICLE_IDS.every(id => Object.keys(ARTICLES[id].options).length >= 2));
  assert.ok(validProvisions(state.constitution.provisions));
  assert.deepEqual(validateConstitution(state.constitution, state.politics), []);
  assert.equal(state.constitution.provisions.reforma, 'dos_tercios');
  assert.equal(state.constitution.provisions['modelo-economico'], 'mixta');
  assert.equal(state.currentDate, '2027-01-01');
  assert.equal(state.civic.contacts.find(person => person.id === state.constitution.headOfState?.personId)?.name, 'Felipe VI');
  assert.notEqual(state.constitution.headOfState?.personId, state.constitution.playerPersonId);
  assert.equal(state.constitution.governmentTerms[0].since, state.politics.legislatureStartDate);
});

test('las mayorías constitucionales usan los escaños totales y las abstenciones no rebajan el umbral', () => {
  const ballot = { yes: 233, no: 0, abstain: 117 };
  assert.equal(passesReformVote('dos_tercios', 350, ballot), false);
  assert.equal(passesReformVote('dos_tercios', 350, { yes: 234 }), true);
  assert.equal(passesReformVote('absoluta', 350, { yes: 175 }), false);
  assert.equal(passesReformVote('absoluta', 350, { yes: 176 }), true);
  assert.equal(requiredReformVotes('absoluta', 101), 51);
  assert.equal(requiredReformVotes('dos_tercios', 101), 68);
  assert.equal(passesReformVote('dos_tercios', 0, { yes: 0 }), false);
});

test('un borrador y un texto incoherente dejan la campaña intacta; se permiten combinaciones no habituales', () => {
  const state = start();
  const draft = evaluateConstitutionDraft(state.constitution, { alternatives: { 'forma-estado': 'republica' } }, state.politics);
  assert.deepEqual(draft.errors[0].articles, ['forma-estado', 'designacion-estado']);
  assert.equal(propose(state, { 'forma-estado': 'republica' }), state);
  assert.equal(propose(state, { 'designacion-gobierno': 'unificada' }), state);
  assert.equal(propose(state, { sufragio: 'ausente' }), state);
  assert.equal(propose(state, { 'propiedad-privada': 'colectiva' }), state);
  assert.equal(propose(state, { 'estado-religion': 'confesional' }), state);
  assert.equal(propose({ ...state, politics: { ...state.politics, totalSeats: 0 } }, { 'modelo-economico': 'planificada' }).constitution.pending.length, 0);
  assert.deepEqual(evaluateConstitutionDraft(state.constitution, { alternatives: { 'modelo-economico': 'planificada', 'estado-religion': 'confesional' }, officialReligionId: 'catolica' }, state.politics).errors, []);
  assert.equal(state.constitution.provisions['forma-estado'], 'monarquia');
  assert.equal(state.newsFeed.some(event => event.id.startsWith('presentacion-reforma')), false);
});

test('el pleno rechaza o aplica el texto completo y separa una estimación del resultado; reformar el art. 34 exige la regla anterior', () => {
  const submitted = propose(start(), { reforma: 'ejecutiva', 'poder-legislativo': 'consultivo' });
  const pending = submitted.constitution.pending[0];
  assert.equal(pending.procedure, 'dos_tercios');
  assert.equal(submitted.constitution.provisions.reforma, 'dos_tercios');
  assert.ok(proposalUnavailable(submitted, 'vigilancia', 2));
  assert.equal(castPlenaryVote(submitted, pending.id), submitted);
  const predicted = reformOutlook(submitted, pending);
  assert.equal(predicted.result.yes + predicted.result.no + predicted.result.abstain, 350);
  assert.ok(Object.values(predicted.explanations).some(rows => rows.some(row => row.id === 'competencias')));
  const rejected = castPlenaryVote(reachVote(submitted, 'continuo'), pending.id);
  assert.equal(rejected.constitution.history[0].status, 'rechazada');
  assert.equal(rejected.constitution.provisions['poder-legislativo'], 'pleno');
  assert.equal(rejected.constitution.provisions.reforma, 'dos_tercios');
  const afterReject = acknowledgeVote(rejected, pending.id);
  const tryAgainOn = addMonths(rejected.currentDate, 3);
  assert.equal(constitutionalWait(afterReject, ['poder-legislativo'])?.until, tryAgainOn);
  assert.equal(propose(afterReject, { 'poder-legislativo': 'consultivo' }), afterReject);
  assert.notEqual(propose({ ...afterReject, currentDate: tryAgainOn }, { 'poder-legislativo': 'consultivo' }).constitution.pending.length, 0);
  const firstInContinuum = reachVote(negotiateAll(submitted), 'continuo');
  const firstInFast = reachVote(negotiateAll(submitted), 'rapido');
  const voted = castPlenaryVote(firstInFast, pending.id);
  assert.equal(voted.constitution.history[0].status, 'aprobada');
  assert.deepEqual(voted.constitution.history[0].result, castPlenaryVote(firstInContinuum, pending.id).constitution.history[0].result);
  assert.equal(voted.constitution.history[0].requiredVotes, 234);
  assert.equal(voted.constitution.provisions.reforma, 'ejecutiva');
  assert.equal(voted.constitution.provisions['poder-legislativo'], 'consultivo');
  assert.equal(voted.constitution.history[0].inForceOn, voted.currentDate);
  assert.equal(castPlenaryVote(voted, pending.id), voted);
  const afterApproval = deserializeCampaign(serializeCampaign(acknowledgeVote(voted, pending.id)));
  const newTerm = addMonths(voted.currentDate, 12);
  for (const article of ['reforma', 'poder-legislativo'] as const) {
    assert.equal(constitutionalWait(afterApproval, [article])?.until, newTerm);
  }
  assert.equal(propose(afterApproval, { reforma: 'absoluta', prensa: 'restringida' }), afterApproval);
  assert.notEqual(propose(afterApproval, { prensa: 'restringida' }), afterApproval);
  assert.equal(propose({ ...afterApproval, currentDate: newTerm }, { reforma: 'absoluta' }).constitution.provisions.reforma, 'absoluta');
  for (const reference of voted.newsFeed.find(item => item.id === `resultado-${pending.id}`)!.references!) {
    assert.ok(newsReferenceDestination(voted, reference));
  }
});

test('la retirada conserva un mes de espera para cada artículo del borrador', () => {
  const pending = propose(start(), { 'modelo-economico': 'dirigida', prensa: 'restringida' });
  const withdrawn = withdrawParliamentaryMatter(pending, pending.constitution.pending[0].id);
  assert.equal(withdrawn.constitution.history[0].status, 'retirada');
  const until = addMonths(withdrawn.currentDate, 1);
  assert.equal(constitutionalWait(withdrawn, ['modelo-economico'])?.until, until);
  assert.equal(constitutionalWait(withdrawn, ['prensa'])?.until, until);
  assert.equal(propose(withdrawn, { prensa: 'estatal' }), withdrawn);
  assert.equal(propose(withdrawn, { 'modelo-economico': 'planificada' }), withdrawn);
  assert.notEqual(propose(withdrawn, { 'duracion-legislatura': 'cinco' }), withdrawn);
  assert.notEqual(propose({ ...withdrawn, currentDate: until }, { prensa: 'estatal' }).constitution.pending.length, 0);
});

test('las audiencias existentes registran un compromiso constitucional sin cambiar las disposiciones', () => {
  const state = propose(start(), { 'duracion-legislatura': 'tres' });
  const reform = state.constitution.pending[0];
  const delegates = state.civic.contacts.filter(person => person.kind === 'parlamentario' && state.politics.parties.some(p => p.id === person.affiliationId && p.seats > 0));
  const committed = delegates.map(person => resolvedMeetingAction(state, person.id, 'negociar', { billId: reform.id }, true))
    .find(next => next.constitution.pending[0].pledges.length > 0);
  assert.ok(committed);
  assert.deepEqual(committed.constitution.provisions, state.constitution.provisions);
  assert.deepEqual(committed.constitution.pending[0].changes, reform.changes);
  assert.ok(reformOutlook(committed, committed.constitution.pending[0]).result.yes >= reformOutlook(state, reform).result.yes);
});

test('la reforma ejecutiva es inmediata, exige un cargo válido y mantiene separados el Estado, la economía y la propiedad', () => {
  const initial = configure(start(), { reforma: 'ejecutiva' });
  const opposition = { ...initial, politics: { ...initial.politics, playerRole: 'oposicion' as const } };
  assert.equal(propose(opposition, { 'modelo-economico': 'planificada' }), opposition);
  const next = propose(initial, { 'forma-estado': 'republica', 'designacion-estado': 'parlamentaria', 'modelo-economico': 'planificada' });
  assert.equal(next.constitution.history[0].inForceOn, initial.currentDate);
  assert.equal(next.constitution.history[0].result, undefined);
  assert.equal(next.constitution.headOfState, undefined);
  assert.equal(next.constitution.pastHeadsOfState[0].personId, initial.constitution.headOfState?.personId);
  assert.equal(next.constitution.playerPersonId, initial.constitution.playerPersonId);
  assert.equal(next.territorialEconomy, initial.territorialEconomy);
  assert.equal(next.nations, initial.nations);
  assert.equal(next.regionControllers, initial.regionControllers);
  const candidates = interimStateCandidates(next);
  assert.ok(candidates.length);
  const staffed = appointInterimStateHolder(next, candidates[0].id);
  assert.equal(staffed.constitution.headOfState?.personId, candidates[0].id);
  assert.ok(staffed.constitution.headOfState?.interim);
  assert.notEqual(staffed.constitution.headOfState?.personId, staffed.constitution.governmentTerms[0].personId);
  const selfLimited = propose(staffed, { reforma: 'absoluta' });
  assert.equal(selfLimited.constitution.history[0].procedure, 'ejecutiva');
  assert.equal(propose(selfLimited, { prensa: 'restringida' }).constitution.pending[0].procedure, 'absoluta');
});

test('la duración conserva el origen, retira elecciones incompatibles y permite recuperar Gobierno parlamentario y agenda', () => {
  const original = configure(start(), { reforma: 'ejecutiva' });
  const calendar = propose(original, { 'duracion-legislatura': 'cinco', 'mandato-gobernante': 'seis' });
  assert.equal(calendar.politics.legislatureStartDate, original.politics.legislatureStartDate);
  assert.ok(calendar.politics.nextScheduledElectionDate?.startsWith('2032-01'));
  assert.equal(governmentTermEnd(calendar), '2033-01-01');
  const called = dissolveParliament({ ...calendar, currentDate: addMonths(calendar.currentDate, 12) });
  assert.ok(called.politics.calledElectionDate);
  const nonElectoral = propose(called, {
    'regimen-electoral': 'sin_elecciones', sufragio: 'ausente', 'duracion-legislatura': 'indefinida',
    'designacion-gobierno': 'estado', 'control-parlamentario': 'independiente', 'mandato-gobernante': 'indefinido',
    'pluralidad-politica': 'prohibida',
  });
  assert.equal(nonElectoral.politics.nextScheduledElectionDate, null);
  assert.equal(nonElectoral.politics.calledElectionDate, null);
  assert.equal(nonElectoral.agenda.some(event => event.kind === 'elecciones' && event.status === 'pending'), false);
  assert.equal(dissolveParliament(nonElectoral), nonElectoral);
  assert.equal(advanceConfidence(nonElectoral).state, nonElectoral);
  assert.equal(partyRecognized(nonElectoral.constitution, 'psoe'), false);
  assert.deepEqual(nonElectoral.politics.parties, calendar.politics.parties);
  const future = { ...nonElectoral, currentDate: '2034-01-02' };
  const restored = propose(future, {
    reforma: 'dos_tercios', 'regimen-electoral': 'libre', sufragio: 'universal', 'duracion-legislatura': 'cuatro',
    'designacion-gobierno': 'parlamento', 'control-parlamentario': 'pleno', 'mandato-gobernante': 'parlamentario', 'pluralidad-politica': 'libre',
  });
  assert.ok(restored.politics.nextScheduledElectionDate! > restored.currentDate);
  assert.equal(restored.politics.legislatureStartDate, original.politics.legislatureStartDate);
  assert.equal(canExerciseExecutive(restored), true);
  assert.equal(advanceFastForwardTick(restored, addDays(restored.currentDate, 1), 'week').shouldPause, false);
  assert.equal(institutionalRules(restored.constitution.provisions).censure, true);
  assert.equal(eligibleElectionParties(restored).length, restored.politics.parties.length);
});

test('el reconocimiento de un partido cambia la elección siguiente y conserva los escaños en curso', () => {
  const state = configure(start(), { reforma: 'ejecutiva' });
  const changed = propose(state, { 'pluralidad-politica': 'unico', 'regimen-electoral': 'no_competitivo' },
    { recognizedPartyIds: ['pp'] });
  assert.deepEqual(eligibleElectionParties(changed), ['pp']);
  assert.deepEqual(changed.politics.parties, state.politics.parties);
  assert.equal(changed.leader.partyId, state.leader.partyId);
  const date = changed.politics.nextScheduledElectionDate!;
  const elected = simulateSingleDayStep({ ...changed, currentDate: addDays(date, -1) }).nextState;
  assert.equal(elected.politics.legislatureStartDate, date);
  assert.deepEqual(elected.politics.parties.filter(p => p.seats > 0).map(p => [p.id, p.seats]), [['pp', 350]]);
  assert.equal(elected.politics.lastElection.winningPartyId, 'pp');
  assert.equal(elected.politics.electionHistory[1].date, state.politics.lastElection.date);
});

test('el límite de mandatos cuenta a cada personalidad y hace explícito el relevo provisional', () => {
  const initial = configure(start(), { reforma: 'ejecutiva', 'mandato-gobernante': 'cuatro', 'limite-mandatos': 'uno' });
  const expired = { ...initial, currentDate: '2031-02-01' };
  assert.equal(canBeginMandate(expired, initial.constitution.playerPersonId), false);
  assert.equal(propose(expired, { 'modelo-economico': 'planificada' }), expired);
  assert.equal(canExerciseExecutive(expired), false);
  const successor = expired.civic.contacts.find(person => person.postId === 'parlamentario-psoe')!;
  const transitioned = confirmInterimGovernment(expired, successor.id);
  assert.equal(transitioned.constitution.playerPersonId, initial.constitution.playerPersonId);
  assert.equal(transitioned.politics.playerRole, 'oposicion');
  assert.equal(transitioned.constitution.governmentTerms[0].personId, successor.id);
  assert.equal(transitioned.constitution.governmentTerms[1].endedOn, expired.currentDate);
});

test('un Parlamento consultivo sigue votando reformas y las entradas ordinarias usan el cauce y la compatibilidad vigentes', () => {
  const original = configure(start(), { 'poder-legislativo': 'consultivo' });
  const rejected = proposeBill(original, 'vigilancia', 2);
  assert.equal(rejected, original);
  const applied = proposeBill(original, 'plantilla-policia', 110);
  assert.equal(applied.civic.history[0].authority, 'ejecutiva');
  assert.equal(applied.civic.history[0].result, undefined);
  assert.equal(applied.civic.bills.length, 0);
  assert.equal(propose(applied, { prensa: 'restringida' }).constitution.pending.length, 1);
  const shared = configure(start(), { 'poder-legislativo': 'compartido' });
  assert.equal(proposeBill(shared, 'iva', 24).civic.bills.length, 1);
  assert.equal(proposeBill(shared, 'plantilla-policia', 110).civic.history[0].authority, 'ejecutiva');
});

test('las reformas legislativas pendientes se revalidan tras el cambio del procedimiento', () => {
  const first = propose(start(), { reforma: 'ejecutiva' });
  const both = propose(first, { 'modelo-economico': 'dirigida' });
  const voting = reachVote(negotiateAll(both), 'rapido');
  const voted = castPlenaryVote(voting, both.constitution.pending[0].id);
  assert.equal(voted.constitution.provisions['modelo-economico'], 'mixta');
  assert.equal(voted.constitution.pending.length, 0);
  assert.equal(voted.constitution.history.find(entry => entry.number === 2)?.status, 'retirada');
  assert.equal(voted.civic.plenary.queue.length, 0);
  assert.equal(voted.agenda.some(event => event.linkedEntityId === 'reforma-2'), false);
});

test('las restricciones conservan la cobertura ordinaria, las organizaciones y los efectos programados', () => {
  const state = propose(configure(start(), { reforma: 'ejecutiva' }), { prensa: 'estatal', sindical: 'restringida', asociacion: 'prohibida' });
  const notice = nationalNews(state, { id: 'editorial-prueba', headline: 'Opinión editorial', summary: 'Prueba', category: 'politica',
    sourceOrganizationId: 'diario-nacional', editorialTone: 'critica' });
  assert.ok(addNews(state, [notice]).newsFeed.some(item => item.id === notice.id));
  assert.equal(organizationStatus(state.constitution.provisions, 'asociacion'), 'prohibida');
  assert.ok(state.civic.organizations.derechos);
  assert.equal(state.constitution.history[0].status, 'aprobada');
  assert.ok(state.civic.pendingRepercussions.some(item => item.id === 'repercusion-reforma-1'));
  const reactions = reformReactions(state, state.constitution.history[0]).entries;
  assert.ok(reactions.length > 0);
  const antiquity = expireTemporaryRecords({ ...state, currentDate: addMonths(state.currentDate, 4) });
  assert.equal(antiquity.newsFeed.some(item => item.id === 'resultado-reforma-1'), false);
  assert.equal(antiquity.constitution.history[0].status, 'aprobada');
});

test('la repercusión constitucional se resuelve una sola vez en ambos modos de avance', () => {
  const state = propose(configure(start(), { reforma: 'ejecutiva' }), { prensa: 'restringida' });
  const id = 'repercusion-reforma-1';
  const scheduled = state.civic.pendingRepercussions.find(item => item.id === id)!;
  const target = addDays(scheduled.date, 1);
  for (const accelerated of [false, true]) {
    let next = state;
    for (let i = 0; i < 6 && next.currentDate < target; i++) {
      next = accelerated ? advanceFastForwardTick(next, target, 'week').nextState : advanceRealTimeMinutes(next, 1440).nextState;
    }
    assert.equal(next.currentDate, target);
    assert.equal(next.civic.pendingRepercussions.some(item => item.id === id), false);
    assert.deepEqual(next.civic.recentRepercussions.filter(item => item.id === id).map(item => item.date), [scheduled.date]);
  }
});

function eveOfElection(state: GameState, winner: 'psoe' | 'pp') {
  const date = state.politics.nextScheduledElectionDate!;
  const other = winner === 'psoe' ? 'pp' : 'psoe';
  return {
    ...state, currentDate: addDays(date, -1), politics: { ...state.politics,
      coalitionPartyIds: [state.politics.rulingPartyId],
      parties: state.politics.parties.map(party => ({ ...party, pollingShare: party.id === winner ? 35 : party.id === other ? 29 : party.pollingShare })),
    },
  };
}

test('la victoria en minoría inicia el mandato sin pausa y una derrota transfiere el Ejecutivo', () => {
  const eve = eveOfElection(start(), 'psoe');
  const day = addDays(eve.currentDate, 1);
  const normal = advanceRealTimeMinutes(eve, 1440);
  const accelerated = advanceFastForwardTick(eve, addDays(day, 5), 'week');
  for (const result of [normal, accelerated]) {
    const won = result.nextState;
    assert.equal(result.hitElection, true);
    assert.equal(result.shouldPause, false);
    assert.equal(won.politics.lastElection.winningPartyId, 'psoe');
    assert.equal(won.politics.playerRole, 'gobierno');
    assert.equal(currentGovernment(won)?.since, day);
    assert.equal(won.constitution.governmentTerms[1].endedOn, day);
    assert.equal(canExerciseExecutive(won), true);
    assert.ok(getGovernmentMajorityStatus(won.politics).coalitionSeats < won.politics.absoluteMajority);
    assert.equal(won.civic.plenary.queue.length, 0);
  }
  const won = normal.nextState;
  const loss = advanceRealTimeMinutes(eveOfElection(won, 'pp'), 1440).nextState;
  assert.equal(loss.politics.lastElection.winningPartyId, 'pp');
  assert.equal(loss.constitution.playerPersonId, eve.constitution.playerPersonId);
  assert.equal(loss.politics.playerRole, 'oposicion');
  assert.equal(loss.politics.rulingPartyId, 'pp');
  assert.equal(canExerciseExecutive(loss), false);
  assert.equal(proposeBill(loss, 'iva', 24), loss);
  assert.equal(currentGovernment(loss)?.personId, loss.civic.contacts.find(person => person.postId === 'parlamentario-pp')?.id);
  const notice = pendingCriticalNotice(loss)!;
  assert.equal(notice.critical?.reference?.id, 'pp');
  assert.equal(advanceRealTimeMinutes(loss, 1440).nextState, loss);
  const returned = advanceRealTimeMinutes(eveOfElection(acknowledgeCriticalNotice(loss, notice.id), 'psoe'), 1440).nextState;
  assert.equal(canExerciseExecutive(returned), true);
  assert.equal(pendingCriticalNotice(returned)?.critical?.reference?.id, 'psoe');
  assert.equal(returned.constitution.governmentTerms.filter(term => term.personId === returned.constitution.playerPersonId).length, 3);
});

test('la renovación electoral respeta los plazos, los límites y la designación no electoral', () => {
  const fixed = configure(start(), { 'mandato-gobernante': 'seis', 'limite-mandatos': 'uno' });
  const renewed = advanceRealTimeMinutes(eveOfElection(fixed, 'psoe'), 1440).nextState;
  assert.equal(canExerciseExecutive(renewed), true);
  assert.deepEqual(renewed.constitution.governmentTerms, fixed.constitution.governmentTerms);
  const afterExpiry = advanceRealTimeMinutes(eveOfElection(renewed, 'psoe'), 1440).nextState;
  assert.equal(afterExpiry.politics.lastElection.winningPartyId, 'psoe');
  assert.equal(canExerciseExecutive(afterExpiry), false);
  assert.notEqual(currentGovernment(afterExpiry)?.personId, fixed.constitution.playerPersonId);
  const named = configure(start(), { 'designacion-gobierno': 'estado', 'mandato-gobernante': 'indefinido' });
  const newChamber = advanceRealTimeMinutes(eveOfElection(named, 'pp'), 1440).nextState;
  assert.equal(newChamber.politics.lastElection.winningPartyId, 'pp');
  assert.equal(canExerciseExecutive(newChamber), true);
  assert.deepEqual(newChamber.constitution.governmentTerms, named.constitution.governmentTerms);
});

test('una partida de la fase 5 pendiente de investidura se recupera con el resultado real y el reloj disponible', t => {
  attachStorage(t);
  const original = start();
  const tomorrow = addDays(original.currentDate, 1);
  const eve = eveOfElection({ ...original, politics: { ...original.politics, nextScheduledElectionDate: tomorrow } }, 'pp');
  const arrived = simulateSingleDayStep(eve).nextState;
  const old = { ...arrived, constitution: original.constitution, leader: original.leader, dueEventsToday: [],
    agenda: arrived.agenda.filter(event => !event.critical), stoppedEarlyForEvent: false,
    politics: { ...resolveGeneralElection(eve.politics, tomorrow, false), pendingInvestiture: true } };
  saveCampaign(old);
  const loaded = loadCampaign()!;
  assert.equal('pendingInvestiture' in loaded.politics, false);
  assert.equal(loaded.politics.playerRole, 'oposicion');
  assert.equal(canExerciseExecutive(loaded), false);
  assert.equal(currentGovernment(loaded)?.since, tomorrow);
  assert.equal(advanceFastForwardTick(loaded, addDays(tomorrow, 1), 'week').shouldPause, false);
});

test('la prohibición conserva partidos y afiliados y la legalización restaura una sola convocatoria', () => {
  const state = configure(start(), { reforma: 'ejecutiva' });
  const called = dissolveParliament(state);
  const before = called.politics.electionHistory;
  const banned = propose(called, { 'pluralidad-politica': 'prohibida' });
  assert.deepEqual(banned.politics.parties, state.politics.parties);
  assert.deepEqual(banned.civic.contacts, state.civic.contacts);
  assert.deepEqual(eligibleElectionParties(banned), []);
  assert.equal(banned.politics.nextScheduledElectionDate, null);
  assert.equal(banned.politics.calledElectionDate, null);
  assert.equal(projectCurrentPolls(banned.politics, banned.currentDate, []), null);
  assert.equal(resolveGeneralElection(banned.politics, banned.currentDate, true, []), banned.politics);
  assert.equal(banned.newsFeed.filter(item => item.id === 'resultado-reforma-1').length, 1);
  assert.equal(banned.civic.pendingRepercussions.filter(item => item.id === 'repercusion-reforma-1').length, 1);
  assert.ok(banned.civic.pendingRepercussions[0].relationships?.some(item => item.value < 0));
  assert.ok(banned.civic.pendingRepercussions[0].organizationReactions?.entries.some(item => item.value < 0));
  const days = advanceRealTimeMinutes({ ...banned, currentDate: called.politics.calledElectionDate! }, 1440);
  assert.equal(days.shouldPause, false);
  assert.deepEqual(days.nextState.politics.electionHistory, before);
  assert.equal(propose(days.nextState, { 'pluralidad-politica': 'libre' }), days.nextState);
  const legalized = propose({ ...days.nextState, currentDate: addMonths(banned.currentDate, 12) }, { 'pluralidad-politica': 'libre' });
  assert.equal(eligibleElectionParties(legalized).length, state.politics.parties.length);
  const restored = dissolveParliament(legalized);
  assert.ok(restored.politics.calledElectionDate);
  assert.equal(restored.agenda.filter(item => item.kind === 'elecciones' && item.status === 'pending').length, 1);
});

test('la crónica publica cobertura crítica, favorable e informativa en las tres disposiciones de prensa', () => {
  for (const prensa of ['garantizada', 'restringida', 'estatal'] as const) {
    const state = configure(start(), { prensa });
    const news = (['critica', 'favorable', 'informativa'] as const).map(editorialTone => nationalNews(state, {
      id: `noticia-publica-${editorialTone}`, category: 'politica', headline: 'Valoración de una actuación pública',
      summary: 'Cobertura del mismo hecho público', sourceOrganizationId: 'diario-nacional', editorialTone,
    }));
    const coverage = addNews(state, news);
    assert.ok(news.every(item => coverage.newsFeed.some(published => published.id === item.id)));
    assert.equal(addNews(coverage, news), coverage);
    assert.equal(!!proposalUnavailable(state, 'vigilancia', 2), true);
  }
});

test('la derrota ordinaria y la constitucional aplican puntos directos, mantienen relaciones explicables y se guardan una vez', t => {
  attachStorage(t);
  const initial = changeGovernmentPact(start(), 'sumar');
  const ordinary = proposeBill(initial, 'iva', 24);
  const bill = ordinary.civic.bills[0];
  assert.ok(bill);
  const withdrawn = withdrawParliamentaryMatter(ordinary, bill.id);
  assert.equal(withdrawn.leader.popularity, initial.leader.popularity);
  assert.deepEqual(withdrawn.civic.president.modifiers, initial.civic.president.modifiers);
  assert.equal(castPlenaryVote(ordinary, bill.id), ordinary);

  const reform = propose(start(), { 'forma-estado': 'republica', 'designacion-estado': 'parlamentaria' });
  const pending = reform.constitution.pending[0];
  const prepared = (state: GameState, text: { id: string; voteDate: string }, popularity = 60) => {
    for (let i = 0; i < 10 && state.currentDate < text.voteDate; i++) state = simulateSingleDayStep(state).nextState;
    assert.equal(state.civic.plenary.queue[0], text.id);
    return { ...state, leader: { ...state.leader, popularity } };
  };
  for (const [vote, matter, minimum, maximum, newsId] of [
    [ordinary, bill, 5, 10, `news-pleno-${bill.id}`],
    [reform, pending, 25, 30, `resultado-${pending.id}`],
  ] as const) {
    let before = prepared(vote, matter);
    const supporter = before.civic.contacts.find(person => person.postId === 'parlamentario-psoe')!;
    if (matter.id === bill.id) before = { ...before, civic: { ...before.civic,
      bills: before.civic.bills.map(item => ({ ...item, pledges: [supporter.id] })) } };
    const rejected = castPlenaryVote(before, matter.id);
    assert.equal(rejected.civic.plenary.result?.status, 'rechazada');
    const loss = 60 - rejected.leader.popularity;
    assert.ok(loss >= minimum && loss <= maximum);
    assert.equal(rejected.civic.plenary.result.popularityChange, -loss);
    assert.equal(rejected.civic.president.modifiers.at(-1)?.value, -loss);
    assert.ok(popularityExplanation(rejected).modifiers.some(item => item.value === -loss));
    assert.equal(rejected.newsFeed.find(item => item.id === newsId)?.popularityChange, -loss);
    assert.equal(rejected.newsFeed.find(item => item.id === newsId)?.priority, matter.id === bill.id ? undefined : 'alta');
    const changes = rejected.civic.contacts.flatMap(person => activeDefeatModifiers(person, rejected.currentDate, rejected));
    assert.ok(changes.some(item => item.value <= -3 && item.reference));
    assert.ok(new Set(changes.map(item => item.value)).size >= 3);
    assert.ok(rejected.civic.contacts.some(person => person.familyRole && !activeDefeatModifiers(person, rejected.currentDate, rejected).length));
    assert.equal(rejected.civic.contacts.find(person => person.id === supporter.id)!.modifiers
      .some(row => row.id === `derrota-parlamentaria-${matter.id}`), false);
    assert.equal(castPlenaryVote(rejected, matter.id), rejected);
    const accepted = acknowledgeVote(rejected, matter.id);
    assert.equal(castPlenaryVote(accepted, matter.id), accepted);
    saveCampaign(accepted);
    const loaded = loadCampaign()!;
    assert.equal(loaded.leader.popularity, rejected.leader.popularity);
    const advanced = advanceRealTimeMinutes(loaded, 1440).nextState;
    assert.equal(advanced.civic.president.modifiers.filter(item => item.id === `derrota-parlamentaria-${matter.id}`).length, 1);
    assert.ok(advanced.leader.popularity <= rejected.leader.popularity + 3);
    const settled = advanceRealTimeMinutes(loaded, 3 * 1440).nextState;
    assert.equal(settled.civic.president.modifiers.filter(item => item.id === `derrota-parlamentaria-${matter.id}`).length, 1);
    assert.equal(settled.newsFeed.filter(item => item.id === newsId).length, 1);
    assert.ok(settled.newsFeed.find(item => item.id === newsId)?.reaction);
    assert.equal(settled.newsFeed.some(item => item.relatedNewsId === newsId), false);
    const bounded = castPlenaryVote(prepared(vote, matter, 3), matter.id);
    assert.equal(bounded.leader.popularity, 0);
    assert.equal(bounded.civic.plenary.result?.popularityChange, -3);
  }
  const executed = propose(configure(start(), { reforma: 'ejecutiva' }), { prensa: 'restringida' });
  assert.equal(executed.leader.popularity, initial.leader.popularity);
  assert.equal(executed.civic.president.modifiers.length, 0);
});

test('guardado, carga, plenos y repercusiones conservan una trayectoria constitucional de varios años', t => {
  attachStorage(t);
  const begin = propose(start(), { reforma: 'ejecutiva', 'poder-legislativo': 'ejecutivo' });
  const pending = reachVote(negotiateAll(begin), 'rapido');
  saveCampaign(pending);
  const loadedPending = loadCampaign()!;
  assert.deepEqual(loadedPending.constitution.pending, pending.constitution.pending);
  assert.deepEqual(loadedPending.civic.plenary, pending.civic.plenary);
  const voted = castPlenaryVote(loadedPending, 'reforma-1');
  saveCampaign(voted);
  assert.deepEqual(loadCampaign()!.civic.plenary, voted.civic.plenary);
  let state = acknowledgeVote(voted, 'reforma-1');
  const fast = advanceFastForwardTick(state, addDays(state.currentDate, 7), 'week').nextState;
  const regular = advanceRealTimeMinutes(state, 1440).nextState;
  assert.deepEqual(fast.constitution, regular.constitution);
  const target = addMonths(state.currentDate, 32);
  const startTime = performance.now();
  while (state.currentDate < target) {
    for (let notice = pendingCriticalNotice(state); notice; notice = pendingCriticalNotice(state)) state = acknowledgeCriticalNotice(state, notice.id);
    const next = simulateSingleDayStep(state).nextState;
    assert.notEqual(next, state, `La campaña queda detenida en ${state.currentDate}`);
    state = next;
    if (state.currentDate.endsWith('-01-01')) {
      state = propose(state, { prensa: state.constitution.provisions.prensa === 'garantizada' ? 'restringida' : 'garantizada' });
    }
  }
  const ms = performance.now() - startTime;
  const unique = (ids: string[]) => new Set(ids).size === ids.length;
  assert.ok(unique(state.constitution.history.map(entry => entry.id)));
  assert.ok(unique(state.newsFeed.map(entry => entry.id)));
  assert.ok(unique(state.agenda.map(entry => entry.id)));
  assert.ok(unique(state.civic.recentRepercussions.map(entry => entry.id)));
  assert.ok(state.constitution.history.length >= 3);
  saveCampaign(state);
  const loaded = loadCampaign()!;
  assert.deepEqual(loaded.constitution, JSON.parse(JSON.stringify(state.constitution)));
  assert.equal(loaded.politics.nextScheduledElectionDate, state.politics.nextScheduledElectionDate);
  assert.deepEqual(loaded.constitution.governmentTerms, state.constitution.governmentTerms);
  assert.ok(!loaded.civic.pendingRepercussions.some(item => item.id === 'repercusion-reforma-1'));
  t.diagnostic(`32 meses, ${state.constitution.history.length} reformas, ${Math.round(ms)} ms, ${Buffer.byteLength(JSON.stringify(state))} bytes UTF-8`);
});
