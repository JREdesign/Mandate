import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { recruitmentUnavailable } from '../affiliations';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction, evaluateConstruction, proposeConstruction } from '../construction';
import { constitutionalLawConflict, organizationRegulation } from '../constitution/ordinaryLaw';
import { ministryPlans } from '../finance/spending';
import { activeInitiative, advanceInitiatives, updateInitiative } from '../initiatives';
import { interiorRegions } from '../interior/security';
import { dialogueLog, speakAbout, topicsForContact } from '../interlocution';
import { evaluateLawForecast, lawForecastReference } from '../lawForecast';
import { billOutlook, proposalUnavailable, proposeBill } from '../legislation';
import { reviewManagement } from '../management/model';
import { sum } from '../policies';
import { buildWorldRegionsAtlas } from '../regions';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import { thematicView } from '../thematicLayers';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { JUDGE_PAY, PRISON_CUSTODY, judgeStaffingOutlook, judgeTarget } from './budget';
import { justiceInventoryPosition, justiceUpkeep } from './inventory';
import { JUDGE_GOAL } from './laws';
import { closeJustice, justiceCut, prisonOccupancy } from './model';
import { setJusticeBudget } from './portfolio';
import { JUSTICE_AREAS, JUSTICE_POSTS } from './profile';

const start = (seed = 42) => createInitialGameState('playing', seed);
const nextMonth = (state: GameState) => advanceEconomyAndConstruction({ ...state, currentDate: addMonths(state.currentDate, 1) });
const inMonths = (state: GameState, count: number) => {
  for (let month = 0; month < count; month++) state = nextMonth(state);
  return state;
};
const bill = (lawId: string, value: number) => ({ lawId, value, amended: false });
const executive = (state: GameState): GameState => ({ ...state, constitution: { ...state.constitution,
  provisions: { ...state.constitution.provisions, 'poder-legislativo': 'ejecutivo' } } });

test('inicio, movimientos judiciales y penitenciarios y cuenta única de Hacienda', () => {
  const state = start(), opening = justiceCut(state)!;
  assert.equal(opening.judges, 5650);
  assert.equal(opening.prisoners, 59_226);
  assert.equal(opening.places, 68_500);
  assert.equal(opening.pending, 3_900_000);
  const plan = ministryPlans(state).justicia;
  assert.equal(plan.justice?.lines.length, JUSTICE_AREAS.length);
  const generic = ministryPlans({ ...state, playerNationId: '250', justice: undefined }).justicia;
  assert.ok(Math.abs(generic.fixed.Personal - plan.fixed.Personal - plan.fixed[JUDGE_PAY]) < 1e-10);
  assert.ok(Math.abs(generic.monthly - plan.monthly) < 1e-10);
  const next = nextMonth(state), cut = justiceCut(next)!;
  assert.equal(cut.pending, opening.pending + cut.civil + cut.penal - cut.resolved);
  assert.ok(cut.resolved <= cut.capacity && cut.penal > 0);
  assert.equal(cut.prisoners, opening.prisoners + cut.admissions - cut.releases);
  assert.ok(cut.admissions > 0 && cut.releases > 0 && cut.effectivePlaces <= cut.places);
  const movements = next.finance!.entries.filter(row => row.date === cut.date);
  assert.equal(movements.filter(line => line.ministry === 'justicia' && line.item === JUDGE_PAY).length, 1);
  assert.equal(movements.filter(line => line.ministry === 'justicia' && line.item === PRISON_CUSTODY).length, 1);
  assert.ok(Math.abs(state.nations['724'].treasury + sum(movements.map(row => row.cash)) - next.nations['724'].treasury) < 1e-7);
  assert.deepEqual(deserializeCampaign(serializeCampaign(next)).justice, next.justice);
  assert.equal(closeJustice(next, plan.justice!, {}), next);
});

test('la dotación administrativa necesita profesionales, formación y nómina efectiva', () => {
  const state = start(31);
  const raised = proposeBill(state, JUDGE_GOAL, 6200);
  assert.equal(raised.civic.bills.length, 0);
  assert.equal(judgeTarget(raised), 6200);
  assert.equal(justiceCut(raised)?.judges, 5650);
  assert.ok(judgeStaffingOutlook(raised, 6200, ministryPlans(raised).justicia.justice!));
  assert.equal(justiceCut(inMonths(raised, 7))?.judges, 5650);
  const staffed = inMonths(raised, 15);
  assert.ok(justiceCut(staffed)!.judges > 5650 && justiceCut(staffed)!.judges < 6200);
  const due = { ...raised, currentDate: '2027-02-01' };
  const unpaid = closeJustice(due, ministryPlans(due).justicia.justice!, {});
  assert.ok(justiceCut(unpaid)!.judges < 5650);
  assert.equal(unpaid.justice?.staffing.capacity, 0);
  assert.ok(justiceCut(unpaid)!.effectivePlaces < justiceCut(staffed)!.effectivePlaces);
});

test('penas, garantías y competencia de organizaciones respetan el procedimiento y la previsión es pura', () => {
  const state = start();
  assert.match(proposalUnavailable(state, 'pena-capital', 1) ?? '', /Constitución/);
  assert.ok(constitutionalLawConflict(state, bill('cadena-perpetua', 2)));
  assert.ok(constitutionalLawConflict(state, bill('regulacion-organizaciones', 2)));
  assert.equal(organizationRegulation(state, state.politics.rulingPartyId).generalStatus, 'libre');
  const legal = executive(state), serialized = serializeCampaign(legal);
  const proposal = bill('severidad-penal', 4);
  const forecast = evaluateLawForecast(lawForecastReference(legal, proposal.lawId), proposal, billOutlook(legal, proposal), 2);
  assert.ok(forecast.effects.some(row => row.id === 'prisonOccupancy' && row.change > 0));
  assert.ok((forecast.spending ?? 0) > 0);
  assert.equal(serializeCampaign(legal), serialized);
  const tightened = proposeBill(legal, 'severidad-penal', 4);
  const conditional = proposeBill(legal, 'libertad-condicional', 2);
  const reintegration = setJusticeBudget(proposeBill(legal, 'reinsercion-penal', 2), 'reinsercion', 40);
  const base = justiceCut(inMonths(legal, 12))!;
  const strict = inMonths(tightened, 18);
  assert.ok(prisonOccupancy(justiceCut(strict)!)! > 100);
  assert.ok(justiceCut(strict)!.prisoners > base.prisoners);
  assert.ok(justiceCut(inMonths(conditional, 12))!.prisoners < base.prisoners);
  assert.ok(justiceCut(inMonths(reintegration, 6))!.rehabilitation > base.rehabilitation);
  const approved = proposeBill(legal, 'regulacion-organizaciones', 1);
  assert.equal(organizationRegulation(approved).authority, 'ejecutiva-con-control-judicial');
  assert.deepEqual(approved.constitution, legal.constitution);
  assert.deepEqual(approved.civic.organizations, legal.civic.organizations);
});

test('las dos obras se entregan por frentes y solo después alteran y cobran el inventario', () => {
  let state = start(9);
  const court = justiceInventoryPosition(state, 'juzgados');
  const prison = justiceInventoryPosition(state, 'prisiones');
  const courts = { aggregate: 'juzgados' as const, target: court.existing + 3 };
  const prisons = { aggregate: 'prisiones' as const, target: prison.existing + 1 };
  const assessment = evaluateConstruction(state, prisons);
  assert.equal(assessment.project?.ministry, 'justicia');
  assert.ok(assessment.work?.rate && assessment.upkeep?.annualOperation);
  state = proposeConstruction(proposeConstruction(state, courts), prisons);
  assert.equal(justiceInventoryPosition(state, 'juzgados').existing, court.existing);
  assert.equal(justiceInventoryPosition(state, 'prisiones').committed, 1);
  assert.equal(proposeConstruction(state, prisons), state);
  const commissioned = () => state.construction!.projects.filter(row => row.ministry === 'justicia').every(row => row.status === 'finalizado');
  for (let month = 0; month < 48 && !commissioned(); month++) state = nextMonth(state);
  assert.ok(commissioned());
  assert.equal(justiceInventoryPosition(state, 'juzgados').existing, court.existing + 3);
  assert.equal(justiceInventoryPosition(state, 'prisiones').existing, prison.existing + 1);
  assert.equal(justiceCut(state)?.places, 68_500 + 760);
  assert.ok(justiceUpkeep(state, addMonths(state.currentDate, 1)).operation > 0);
});

test('carga penal, garantías e independencia producen efectos distintos con los mismos recursos', () => {
  const state = start();
  const province = 'ES-ANDALUCIA';
  const local = interiorRegions(state)[province];
  const crimes = Object.fromEntries(Object.entries(local.crimes).map(([id, row]) => [id, {
    estimated: row.estimated * 2, recorded: row.recorded * 2, solved: row.solved * 2,
  }])) as typeof local.crimes;
  const reference = { ...state, currentDate: '2027-02-01' };
  const input = (provisions: Partial<GameState['constitution']['provisions']> = {}) => ({ ...reference,
    constitution: { ...reference.constitution, provisions: { ...reference.constitution.provisions, ...provisions } } });
  const plan = ministryPlans(reference).justicia.justice!;
  const payments = Object.fromEntries([...Object.entries(plan.requirements), ...plan.lines.map(row => [row.item, row.executable] as const)]
    .map(([id, amount]) => ['justicia/' + id, amount]));
  const observed = (snapshot: GameState) => justiceCut(closeJustice(snapshot, plan, payments))!;
  const base = observed(reference);
  const lowerGuarantees = observed(input({ 'garantias-judiciales': 'limitadas' }));
  const lowerIndependence = observed(input({ 'independencia-judicial': 'parcial' }));
  const moreCrime = observed({ ...reference, interior: { ...reference.interior!, regions: { ...interiorRegions(state), [province]: { ...local, crimes } } } });
  assert.ok(moreCrime.penal > base.penal && moreCrime.pending > base.pending);
  assert.ok(lowerGuarantees.efficacy < base.efficacy && lowerGuarantees.trust < base.trust);
  assert.ok(lowerIndependence.efficacy < base.efficacy && lowerIndependence.trust < base.trust);
  assert.equal(lowerIndependence.judges, base.judges);
});

test('territorio, interlocución y gestión sostenida comparten cortes y el reloj', () => {
  const state = start(45);
  const raw = (file: string) => JSON.parse(readFileSync(new URL('../../../public/' + file, import.meta.url), 'utf8'));
  const atlas = buildWorldRegionsAtlas(raw('world-regions-10m.topo.json'), raw('world-provinces-10m.json'), raw('provinces/724.topo.json'));
  const andalusia = 'ES-ANDALUCIA';
  const firstProvince = atlas.provincesByRegionId[andalusia][0].id;
  const map = thematicView(state, atlas, 'eficacia-judicial')!;
  assert.equal(map.nationalValue, justiceCut(state)?.efficacy);
  assert.equal(map.regions[andalusia].value, state.justice!.regions[andalusia].efficacy);
  assert.equal(map.regions[firstProvince], undefined);
  assert.equal(thematicView({ ...state, regionControllers: { [firstProvince]: '250' } }, atlas, 'ocupacion-penitenciaria')?.regions[andalusia], undefined);
  const actors = state.civic.contacts.filter(person => person.postId && Object.hasOwn(JUSTICE_POSTS, person.postId));
  assert.equal(actors.length, 3);
  const fiscal = actors.find(person => person.postId === 'fiscalia-general')!;
  assert.ok(recruitmentUnavailable(state, fiscal));
  assert.ok(topicsForContact(state, fiscal).some(row => row.id === 'justicia-prisiones'));
  assert.ok(!topicsForContact(state, actors[0]).some(row => row.id === 'justicia-prisiones'));
  const meeting: GameState = { ...state, minutesOfDay: 700, agenda: [{ id: 'cita-justicia', date: state.currentDate,
    title: 'Reunión de Justicia', kind: 'reunion', status: 'active', meeting: { personId: actors[0].id, slot: 'manana', visibility: 'discreta' }, pauseOnReach: true }] };
  const topic = topicsForContact(meeting, actors[0]).find(row => row.id === 'justicia-balance')!;
  assert.ok(topic);
  assert.equal(speakAbout(meeting, actors[0].id, topic.id, 'explicacion'), meeting);
  assert.equal(dialogueLog(meeting, actors[0].id).length, 0);
  let stressed = setJusticeBudget(state, 'tribunales', 1);
  for (let index = 0; index < 8; index++) {
    stressed = advanceInitiatives(reviewManagement(nextMonth(stressed)));
    // Close unrelated files so the shared inbox has room to deliver the court recommendation.
    for (const entry of stressed.initiatives?.entries ?? []) {
      if (activeInitiative(entry) && entry.objective.kind !== 'justicia') stressed = updateInitiative(stressed, entry.id, 'rechazada');
    }
  }
  assert.ok(stressed.newsFeed.some(event => event.id.startsWith('balance-justicia-')));
  assert.ok(stressed.initiatives?.entries.some(entry => entry.objective.kind === 'justicia'));
  assert.ok((stressed.civic.management?.areas.justice?.level ?? 0) < 0);
  const near = { ...state, currentDate: '2027-01-30' };
  const slow = advanceRealTimeMinutes(near, 3 * 1440).nextState;
  let fast = near;
  while (fast.currentDate < '2027-02-02') fast = advanceFastForwardTick(fast, '2027-02-02', 'week').nextState;
  assert.deepEqual(fast.justice, slow.justice);
});
