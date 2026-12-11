import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { addDays, addMonths } from './calendar';
import { ARTICLE_IDS, ARTICLES, CONSTITUTION_TITLES } from './constitution/catalog';
import { passesReformVote, requiredReformVotes, validProvisions, type ReformDraft } from './constitution/model';
import { reformOutlook, reformReactions } from './constitution/reformOpinions';
import { evaluateConstitutionDraft, validateConstitution } from './constitution/validation';
import { canBeginMandate, eligibleElectionParties, governmentTermEnd, institutionalRules, organizationStatus, partyRecognized } from './constitution/rules';
import { applyInstitutionalTransition, appointInterimStateHolder, confirmInterimGovernment, interimStateCandidates, investitureUnavailable } from './constitution/transitions';
import { advanceConfidence, dissolveParliament } from './governance';
import { acknowledgeVote, castPlenaryVote, proposalUnavailable, proposeBill, proposeConstitutionalReform } from './legislation';
import { holdMeeting } from './meetingTestSupport';
import { newsReferenceDestination } from './navigation';
import { addNews, nationalNews } from './news';
import { expireTemporaryRecords } from './retention';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep } from './simulation';
import type { GameState } from './types';
import { createInitialGameState } from './worldData';
import { loadCampaign, saveCampaign } from '../utils/storage';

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
  for (const reference of voted.newsFeed.find(item => item.id === `resultado-${pending.id}`)!.references!) {
    assert.ok(newsReferenceDestination(voted, reference));
  }
});

test('las audiencias existentes registran un compromiso constitucional sin cambiar las disposiciones', () => {
  const state = propose(start(), { 'duracion-legislatura': 'tres' });
  const reform = state.constitution.pending[0];
  const delegates = state.civic.contacts.filter(person => person.kind === 'parlamentario' && state.politics.parties.some(p => p.id === person.affiliationId && p.seats > 0));
  const committed = delegates.map(person => holdMeeting(state, person.id, 'negociar', { billId: reform.id }))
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
  const called = dissolveParliament(calendar);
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
  assert.equal(nonElectoral.politics.pendingInvestiture, false);
  const future = { ...nonElectoral, currentDate: '2034-01-02' };
  const restored = propose(future, {
    reforma: 'dos_tercios', 'regimen-electoral': 'libre', sufragio: 'universal', 'duracion-legislatura': 'cuatro',
    'designacion-gobierno': 'parlamento', 'control-parlamentario': 'pleno', 'mandato-gobernante': 'parlamentario', 'pluralidad-politica': 'libre',
  });
  assert.ok(restored.politics.nextScheduledElectionDate! > restored.currentDate);
  assert.equal(restored.politics.legislatureStartDate, original.politics.legislatureStartDate);
  assert.equal(restored.politics.pendingInvestiture, true);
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
  assert.ok(investitureUnavailable({ ...expired, politics: { ...expired.politics, pendingInvestiture: true } })?.includes('límite'));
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

test('las restricciones cambian capacidad pública y cobertura sin borrar organizaciones, resultados ni efectos programados', () => {
  const state = propose(configure(start(), { reforma: 'ejecutiva' }), { prensa: 'estatal', sindical: 'restringida', asociacion: 'prohibida' });
  const notice = nationalNews(state, { id: 'editorial-prueba', headline: 'Opinión editorial', summary: 'Prueba', category: 'politica',
    sourceOrganizationId: 'diario-nacional', editorialTone: 'critica' });
  assert.equal(addNews(state, [notice]), state);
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
    state = simulateSingleDayStep(state).nextState;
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
