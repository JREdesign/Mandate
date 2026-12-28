import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction, evaluateConstruction, proposeConstruction } from '../construction';
import { applyIncident } from '../exchange/events';
import { foreignExecutive } from '../foreignLeaders';
import { foreignDirectorPosts, ministryResponsibility } from '../ministryResponsibilities';
import { appointToVacancy, dismissContact } from '../personnel';
import { knownPersonalityStats } from '../personality';
import { ministryManagement } from '../policyExecution';
import { professionalAssessmentDate } from '../professionalService';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { foreignActionForecast, performForeignAction } from './actions';
import { missionReadingPlan, ordinaryDiplomacyPlan } from './planning';
import { bilateralRelation, changeBilateralRelation, previousRelationMonth } from './relations';
import { foreignInterviewQuote, foreignSearchQuote, foreignSelectionExpenses, interviewForeignCandidate, requestForeignCandidates,
  updateEnvoyCandidates } from './selection';
import { activeForeignEnvoys, assignForeignMission, cancelForeignMission, foreignCandidateRoster, operationalPosts, recruitForeignEnvoy, setForeignFunding } from './service';
import { signInternational } from './treaties';

const algeria = '012';
const france = '250';
const open = (seed = 42) => createInitialGameState('playing', seed);
const reload = (state: GameState) => deserializeCampaign(serializeCampaign(state))!;
const close = (state: GameState) => advanceEconomyAndConstruction({ ...state, currentDate: addMonths(state.currentDate, 1) });
const cash = (state: GameState) => state.nations[state.playerNationId].treasury;
const almost = (a: number, b: number, limit = 1e-8) => assert.ok(Math.abs(a - b) < limit, `${a} ≠ ${b}`);
const replacePerson = (state: GameState, id: string, updates: Partial<GameState['civic']['contacts'][number]>) => ({
  ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(person => person.id === id ? { ...person, ...updates } : person) },
});

test('el desglose del mes concilia cambios efectivos aunque el historial de hechos se recorte', () => {
  const initial = open();
  let state = changeBilateralRelation(initial, algeria, 80, 'Acuerdo inicial de prueba', 'acuerdo');
  for (let i = 0; i < 10; i++) state = changeBilateralRelation(state, algeria, -.1, 'Incidencia documentada', 'incidencia');
  state = changeBilateralRelation(state, algeria, -.65, 'Entrega incompleta', 'incumplimiento');
  assert.equal(state.exchange!.relationChanges![algeria].length, 6);
  state = reload({ ...state, currentDate: addMonths(initial.currentDate, 1) });
  const month = previousRelationMonth(state, algeria);
  assert.ok(month.complete);
  assert.deepEqual(month.contributions, [{ cause: 'acuerdo', points: 50 }, { cause: 'incumplimiento', points: -.65 }, { cause: 'incidencia', points: -1 }]);
  almost(month.total, bilateralRelation(state, algeria)! - bilateralRelation(initial, algeria)!);
  for (let i = 0; i < 13; i++) state = close(state);
  assert.ok(state.exchange!.recentRelations!.months.length <= 2);
  assert.equal(previousRelationMonth({ ...initial, currentDate: state.currentDate }, algeria).complete, false);
});

test('la estimación exterior permite estudiar coste y plazo sin aprobar una obra sin permiso', () => {
  const state = open();
  const proposal = { foreignCountry: algeria, facility: 'consulado', units: 2, action: 'construir' } as const;
  const estimate = evaluateConstruction(state, proposal);
  assert.ok(estimate.estimate?.ministry === 'exteriores');
  assert.ok(estimate.work?.months && estimate.estimate.cost > 0);
  assert.equal(estimate.project, undefined);
  assert.equal(proposeConstruction(state, proposal), state);
  const linked = signInternational(state, foreignExecutive(state.civic, algeria)!.person,
    { kind: 'international', partner: algeria, act: 'representacion', months: 36 }, 'autorizacion-prueba').state;
  const executable = evaluateConstruction(linked, proposal);
  assert.ok(executable.project?.ministry === 'exteriores');
  almost(executable.project.cost, estimate.estimate.cost);
  assert.equal(executable.work?.months, estimate.work?.months);
  const existing = evaluateConstruction(linked, { ...proposal, facility: 'embajada' });
  assert.match(existing.error!, /Ya hay una embajada/);
  const started = proposeConstruction(linked, proposal);
  assert.equal(proposeConstruction(started, proposal), started);
  assert.equal(started.finance!.entries.filter(row => row.kind === 'compromiso' && row.ministry === 'exteriores').length, 1);
});

test('la previsión de llamar a consultas refleja la orden real y el periodo de recuperación', () => {
  const state = applyIncident(open(), 'restriccion', algeria)!.state;
  const forecast = foreignActionForecast(state, algeria, 'consultas');
  assert.equal(forecast.problem, undefined);
  const acted = performForeignAction(state, algeria, 'consultas');
  almost(operationalPosts(acted, algeria), operationalPosts(state, algeria) * forecast.representation!);
  almost(bilateralRelation(acted, algeria)! - bilateralRelation(state, algeria)!, forecast.points);
  assert.match(foreignActionForecast(acted, algeria, 'retirar').problem!, /dos meses/);
  assert.equal(performForeignAction(acted, algeria, 'consultas'), acted);
});

test('la entrevista revela la competencia real, cobra solo una vez y conserva el conocimiento al incorporar', () => {
  const state = open();
  const person = foreignCandidateRoster(state)[0];
  const quote = foreignInterviewQuote(state, person.id);
  assert.equal(knownPersonalityStats(state, person).competence, null);
  assert.equal(quote.problem, undefined);
  const paid = interviewForeignCandidate(state, person.id);
  almost(cash(state) - cash(paid), quote.costUSD / 1e9);
  const line = paid.finance!.entries.find(row => row.item === foreignSelectionExpenses.interview);
  assert.equal(line?.ministry, 'exteriores');
  assert.equal(line?.entity, person.id);
  assert.deepEqual(paid.civic.contacts.find(row => row.id === person.id), person);
  assert.equal(knownPersonalityStats(paid, person).integrity, null);
  assert.equal(interviewForeignCandidate(paid, person.id), paid);
  const recruited = reload(recruitForeignEnvoy(reload(paid), person.id));
  assert.equal(knownPersonalityStats(recruited, person).competence, person.competence);
  assert.equal(professionalAssessmentDate(recruited, person.id), state.currentDate);
  const noFunds = { ...state, nations: { ...state.nations, [state.playerNationId]: { ...state.nations[state.playerNationId], treasury: 0 } } };
  assert.equal(interviewForeignCandidate(noFunds, person.id), noFunds);
  assert.equal(requestForeignCandidates(noFunds), noFunds);
  const noAuthority = replacePerson(state, state.constitution.playerPersonId, { custodyCaseId: 'prueba' });
  assert.equal(interviewForeignCandidate(noAuthority, person.id), noAuthority);
  assert.equal(requestForeignCandidates(noAuthority), noAuthority);
});

test('la selección extraordinaria respeta fecha, caja, plazas, identidad y ambos relojes', () => {
  const state = open(137);
  const first = foreignCandidateRoster(state)[0];
  const known = interviewForeignCandidate(state, first.id);
  const quote = foreignSearchQuote(known);
  const request = reload(requestForeignCandidates(known));
  assert.equal(request.exterior!.search?.readyOn, quote.readyOn);
  assert.equal(request.exterior!.search?.readyOn, '2027-03-01');
  almost(cash(known) - cash(request), quote.costUSD / 1e9);
  assert.ok(quote.costUSD > foreignInterviewQuote(state, first.id).costUSD);
  assert.deepEqual(request.exterior!.candidates, known.exterior!.candidates);
  assert.equal(requestForeignCandidates(request), request);
  const march = '2027-03-02';
  const advance = (fast: boolean) => {
    let updated = request;
    for (let i = 0; updated.currentDate < march; i++) {
      assert.ok(i < 200, 'El calendario debe llegar al resultado de la selección.');
      updated = fast ? advanceFastForwardTick(updated, march, 'month').nextState : advanceRealTimeMinutes(updated, 1440).nextState;
    }
    return updated;
  };
  const ordinary = advance(false);
  const fast = advance(true);
  assert.deepEqual(fast.exterior, ordinary.exterior);
  assert.equal(ordinary.exterior!.search, undefined);
  const shortlist = foreignCandidateRoster(ordinary);
  assert.equal(shortlist.length, 3);
  assert.ok(shortlist.every(person => !request.exterior!.candidates.includes(person.id)));
  assert.equal(knownPersonalityStats(ordinary, ordinary.civic.contacts.find(row => row.id === first.id)!).competence, first.competence);
  assert.equal(requestForeignCandidates(ordinary), ordinary);
  assert.equal(ordinary.civic.messages.filter(row => row.id.endsWith('/resultado') && row.id.startsWith('seleccion-exterior/')).length, 1);
  let later = ordinary;
  for (let year = 1; year <= 19; year++) {
    const dated = { ...later, currentDate: addMonths(state.currentDate, year * 12) };
    const ordered = requestForeignCandidates(dated);
    assert.ok(ordered.exterior!.search);
    later = updateEnvoyCandidates({ ...ordered, currentDate: ordered.exterior!.search!.readyOn });
    assert.ok(foreignCandidateRoster(later).length <= 3);
  }
  assert.ok(later.civic.contacts.filter(row => row.id.startsWith('enviado-exterior-')).length <= 30);
});

test('el encargo se vincula a una persona y guarda lo ya realizado al sustituir o cancelar', () => {
  const state = open();
  const [first, second] = activeForeignEnvoys(state);
  const order = assignForeignMission(state, first.id, 'acercamiento', { country: algeria }, 6);
  const worked = close(order);
  const began = worked.exterior!.missions[0];
  assert.ok(began.impact > 0);
  assert.equal(began.lastWork?.reached, 1);
  const draft = missionReadingPlan(worked, 'distension', { continent: 'africa' }, 2, 6, null);
  assert.ok(draft.destinations > 1);
  assert.equal(draft.remaining, undefined);
  const changed = assignForeignMission(worked, first.id, 'preparacion', { country: france }, 3);
  assert.equal(changed.exterior!.missions[0].closed?.reason, 'interrumpida');
  assert.equal(changed.exterior!.missions[0].impact, began.impact);
  const added = assignForeignMission(changed, second.id, 'acercamiento', { country: algeria }, 6);
  const cancelled = reload(cancelForeignMission(added, added.exterior!.missions[2].id));
  assert.equal(cancelled.exterior!.missions[2].closed?.reason, 'cancelada');
  assert.equal(cancelled.exterior!.missions[1].personId, first.id);
  assert.equal(cancelled.exterior!.missions[1].closed, undefined);
  const unavailable = replacePerson(state, first.id, { custodyCaseId: 'prueba' });
  assert.equal(assignForeignMission(unavailable, first.id, 'acercamiento', { country: algeria }, 6), unavailable);
});

test('las direcciones influyen solo en su ámbito y las vacantes conservan actividad ordinaria', () => {
  const start = open(742);
  const postId = foreignDirectorPosts.diplomacy;
  const holder = ministryResponsibility(start, postId)!.person!;
  const strong = replacePerson(start, holder.id, { competence: 95 });
  const weak = replacePerson(start, holder.id, { competence: 42 });
  const vacant = dismissContact(strong, holder.id);
  assert.equal(ministryResponsibility(vacant, postId)?.status, 'vacante');
  const successor = replacePerson(vacant, foreignCandidateRoster(vacant)[0].id, { competence: 75 });
  const person = foreignCandidateRoster(successor)[0];
  const appointment = { ...successor, civic: appointToVacancy(successor, person.id, postId) };
  assert.equal(ministryResponsibility(appointment, postId)?.person?.id, person.id);
  const points = (state: GameState) => ordinaryDiplomacyPlan(state)!.countries.find(row => row.id === algeria)!.points;
  assert.ok(points(strong) > points(weak) && points(weak) > points(vacant) && points(vacant) > 0);
  assert.ok(points(appointment) > points(vacant));
  assert.deepEqual(ministryManagement(strong.civic, 'exteriores'), ministryManagement(weak.civic, 'exteriores'));
  assert.deepEqual(ministryManagement(strong.civic, 'interior'), ministryManagement(weak.civic, 'interior'));
  assert.equal(operationalPosts(weak, france), operationalPosts(strong, france));
  assert.equal(ministryResponsibility(start, foreignDirectorPosts.organizations)?.factor, undefined);
  const consul = ministryResponsibility(start, foreignDirectorPosts.consulates)!.person!;
  assert.ok(operationalPosts(replacePerson(start, consul.id, { competence: 95 }), france)
    > operationalPosts(replacePerson(start, consul.id, { competence: 40 }), france));
  const coop = ministryResponsibility(start, foreignDirectorPosts.cooperation)!.person!;
  const partner = signInternational(start, foreignExecutive(start.civic, algeria)!.person,
    { kind: 'international', partner: algeria, act: 'cooperacion', months: 24 }, 'cooperacion-prueba').state;
  const active = close(partner);
  assert.ok(points(replacePerson(active, coop.id, { competence: 95 })) > points(replacePerson(active, coop.id, { competence: 40 })));
  const quieter = close(setForeignFunding(start, 'servicio', 1));
  assert.ok(points(quieter) < points(close(start)));
});
