import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addDays, addMonths } from '../calendar';
import { advanceEconomyAndConstruction, evaluateConstruction, proposeConstruction } from '../construction';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { latestEconomy } from '../economy/accounts';
import { ministryPlans, spendingSchedule } from '../finance/spending';
import { advanceInterlocution, confirmDialogueProposal, contactCommitments, dialogueLog, topicsForContact, type Commitment } from '../interlocution';
import { answerProposal, leaveProposal, openCommitmentProposal } from '../proposals';
import { evaluateLawForecast, lawForecastReference } from '../lawForecast';
import { advanceCivicDay, billOutlook, castPlenaryVote, proposalUnavailable, proposeBill, withdrawBill } from '../legislation';
import { currentProvisions, currentValue } from '../policies';
import { buildWorldRegionsAtlas } from '../regions';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import { thematicView, NO_THEME_DATA } from '../thematicLayers';
import { createTransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { CAMERA_ACQUISITION, POLICE_PAY, officerTarget } from './budget';
import { activeEmergency, declareEmergency, emergencyStartUnavailable, endEmergency, extendEmergency, prepareInteriorIncident } from './emergency';
import { interiorInventoryPosition, interiorUpkeep } from './inventory';
import { EMERGENCY_EXTENSION } from './laws';
import { interiorCut } from './model';
import { interiorAdvice, setInteriorBudget } from './portfolio';
import { CRIME_CATEGORIES, INTERIOR_AREAS, substanceIds } from './profile';
import { estimatedRate, interiorObservation, interiorRegions, recordedRate, serviceStaff, substanceOutcomes } from './security';

const initial = (seed = 42) => createInitialGameState('playing', seed);
const execute = (s: GameState): GameState => ({ ...s, constitution: { ...s.constitution,
  provisions: { ...s.constitution.provisions, 'poder-legislativo': 'ejecutivo' as const } } });
const month = (s: GameState) => advanceEconomyAndConstruction({ ...s, currentDate: addMonths(s.currentDate, 1) });
const withDate = (s: GameState, date: string) => ({ ...s, currentDate: date });
const total = (rows: number[]) => rows.reduce((a, b) => a + b, 0);

test('Interior redistribuye la nómina y el tramo de gestión, y los pagos concilian en Hacienda', () => {
  const s = initial();
  const opened = ministryPlans(s).interior;
  const generic = ministryPlans({ ...s, playerNationId: '250', interior: undefined }).interior;
  const budget = opened.interior!;
  assert.equal(budget.lines.length, 18);
  assert.equal(new Set(budget.lines.map(line => line.item)).size, INTERIOR_AREAS.length);
  assert.ok(Math.abs((opened.fixed.Personal + opened.fixed[POLICE_PAY]) - generic.fixed.Personal) < 1e-10);
  assert.ok(Math.abs(opened.monthly - generic.monthly) < 1e-10);
  assert.ok(Math.abs(opened.discretionary - total(budget.lines.map(line => line.base))) < 1e-10);
  const treasury = s.nations[s.playerNationId].treasury;
  const next = month(s);
  const finance = next.finance!;
  const paid = finance.entries.filter(row => row.date === next.currentDate);
  assert.ok(Math.abs(treasury + total(paid.map(row => row.cash)) - next.nations[s.playerNationId].treasury) < 1e-7);
  const interior = paid.filter(row => row.ministry === 'interior');
  assert.equal(interior.filter(line => line.item === POLICE_PAY && line.kind === 'gasto').length, 1);
  assert.ok(Math.abs(total(Object.values(serviceStaff(next.interior!))) - next.interior!.officers) < 1e-8);
  assert.equal(finance.monthly.length, 1);
  assert.equal(next.interior!.monthly[0].date, next.currentDate);
});

test('un expediente de drogas conserva sus siete disposiciones, trámite, estabilidad e instantánea de previsión', () => {
  const s = initial();
  const law = 'estupefacientes';
  const before = currentProvisions(s.civic, law);
  const draft = { ...before, cannabis: 2, lsd: 0 };
  assert.equal(Object.keys(before).length, substanceIds.length);
  assert.ok(proposalUnavailable(s, law, undefined, false, { cannabis: 2 }));
  assert.ok(proposalUnavailable(s, law, undefined, false, { ...draft, cocaina: 3 }));
  assert.ok(proposalUnavailable(s, law, undefined, false, before));
  const submitted = proposeBill(s, law, undefined, false, draft);
  assert.equal(submitted.civic.bills.length, 1);
  assert.equal(submitted.agenda.filter(item => item.kind === 'votacion_ley').length, 1);
  assert.deepEqual(submitted.civic.bills[0].provisions, draft);
  assert.deepEqual(currentProvisions(submitted.civic, law), before);
  assert.ok(proposalUnavailable(withdrawBill(submitted), law, undefined, false, { ...draft, heroina: 2 }));
  const text = { lawId: law, amended: false, provisions: draft, previousProvisions: before };
  const outlook = billOutlook(s, text);
  assert.equal(outlook.result.yes + outlook.result.no + outlook.result.abstain, s.politics.totalSeats);
  const forecast = evaluateLawForecast(lawForecastReference(s, law), text, outlook, 0);
  assert.ok(forecast.effects.some(row => row.id === 'illegalMarket' && row.change < 0));
  assert.deepEqual(currentProvisions(s.civic, law), before);
  const applied = proposeBill(execute(s), law, undefined, false, draft);
  assert.deepEqual(currentProvisions(applied.civic, law), draft);
  const effects = substanceOutcomes(applied, applied.interior!, applied.interior!.opening.security.population);
  assert.ok(effects.cannabis.legalSales > 0);
  assert.equal(effects.cocaina.legalSales, 0);
  assert.equal(effects.lsd.legalSales, 0);
  assert.deepEqual(deserializeCampaign(serializeCampaign(applied)).civic.history[0].provisions, draft);
});

test('las potestades extraordinarias requieren causa, tienen un plazo y la prórroga conserva su cauce', () => {
  const s = initial();
  assert.equal(declareEmergency(s), s);
  const incident = { id: 'incidente-prueba', date: s.currentDate, regionId: 'ES-ANDALUCIA', kind: 'incendio' as const,
    severity: .88, response: 58, deaths: 4, disruption: .2, endsOn: addDays(s.currentDate, 35) };
  const ready = { ...s, interior: { ...s.interior!, incident } };
  assert.equal(emergencyStartUnavailable(ready), undefined);
  const active = declareEmergency(ready);
  assert.equal(activeEmergency(active)?.endsOn, '2027-01-16');
  assert.deepEqual(active.constitution.provisions, s.constitution.provisions);
  assert.equal(declareEmergency(active), active);
  const pending = proposeBill(active, EMERGENCY_EXTENSION, 1);
  const bill = pending.civic.bills[0];
  assert.equal(bill.lawId, EMERGENCY_EXTENSION);
  assert.equal(activeEmergency(pending)?.renewed, false);
  const onVote = { ...withDate(pending, bill.voteDate), civic: { ...pending.civic, plenary: { queue: [bill.id], result: null } } };
  const vote = castPlenaryVote(onVote, bill.id);
  const approved = vote.civic.history[0].status === 'aprobada';
  assert.equal(activeEmergency(vote)?.renewed, approved);
  const extension = extendEmergency(active);
  assert.equal(activeEmergency(extension)?.endsOn, '2027-01-31');
  assert.equal(extendEmergency(extension), extension);
  const expired = endEmergency(withDate(extension, '2027-01-31'), false);
  assert.equal(activeEmergency(expired), undefined);
  assert.ok(emergencyStartUnavailable(expired));
  assert.equal(endEmergency(expired, false), expired);
  assert.ok(expired.newsFeed.some(event => event.id.startsWith('interior-fin-')));
});

test('los objetivos no añaden agentes o cámaras en el acto, y la financiación limita su prestación', () => {
  const s = initial(31);
  assert.ok(canTakeDirectExecutiveDecision(s));
  assert.ok(proposalUnavailable(s, 'controles-identidad', 2));
  assert.ok(proposalUnavailable(s, 'camaras-publicas', 100_000));
  const target = proposeBill(proposeBill(s, 'plantilla-policia', 110), 'camaras-publicas', 51_000);
  assert.equal(target.civic.bills.length, 0);
  assert.equal(currentValue(target.civic, 'plantilla-policia'), 110);
  assert.equal(officerTarget(target), 203_500);
  assert.equal(target.interior!.officers, s.interior!.officers);
  assert.equal(target.interior!.cameras, s.interior!.cameras);
  assert.ok(spendingSchedule(target).lines.some(row => row.item === CAMERA_ACQUISITION && row.amount > 0));
  let low = target, high = target;
  for (const id of ['publica', 'investigacion', 'local', 'ciberseguridad', 'bomberos', 'proteccion', '112'] as const) {
    low = setInteriorBudget(low, id, 1);
    high = setInteriorBudget(high, id, 50);
  }
  const first = month(high);
  assert.equal(first.interior!.officers, s.interior!.officers);
  assert.ok(first.interior!.cameras > s.interior!.cameras && first.interior!.cameras < 51_000);
  for (let i = 0; i < 7; i++) { low = month(low); high = month(high); }
  assert.ok(high.interior!.officers > low.interior!.officers && high.interior!.officers < 203_500);
  assert.ok(interiorCut(high)!.security.coverage > interiorCut(low)!.security.coverage);
  assert.ok(interiorCut(high)!.security.emergency > interiorCut(low)!.security.emergency);
  assert.ok(Object.values(interiorCut(high)!.security.crimes).every(c => c.estimated >= c.recorded && c.recorded >= c.solved));
  assert.equal(Object.keys(interiorCut(high)!.security.crimes).length, Object.keys(CRIME_CATEGORIES).length);
  assert.ok(estimatedRate(interiorCut(high)!.security) > recordedRate(interiorCut(high)!.security));
  assert.ok(interiorObservation(low, low.currentDate));
  assert.equal(low.newsFeed.filter(e => e.id.startsWith('hacienda-') && e.headline.includes('nueva asignación')).length, 1);
});

test('la administración concilia inmigración, estatus y ciudadanía con la población existente', () => {
  const s = initial(12);
  const legal = execute(s);
  const eased = proposeBill(proposeBill(proposeBill(legal, 'extranjeria', 0), 'nacionalidad', 0), 'regularizacion', 2);
  let baseline = legal, alternate = eased;
  for (let i = 0; i < 8; i++) { baseline = month(baseline); alternate = month(alternate); }
  for (const state of [baseline, alternate]) {
    const demographic = latestEconomy(state.territorialEconomy!).national;
    const migration = interiorCut(state)!.migration;
    assert.equal(migration.entries, demographic.flows.immigration);
    assert.equal(migration.exits, demographic.flows.emigration);
    assert.ok(migration.irregularEntries <= migration.entries);
    assert.ok(migration.foreignResidents <= demographic.population);
    assert.ok(migration.irregularResidents <= migration.foreignResidents);
    assert.ok(migration.asylumGranted <= migration.asylumPending + migration.asylumApplications);
    const previous = state.territorialEconomy!.history.monthly.at(-2)!.national.population;
    assert.equal(demographic.population - previous,
      demographic.flows.births - demographic.flows.deaths + migration.entries - migration.exits);
  }
  assert.ok(interiorCut(alternate)!.migration.entries > interiorCut(baseline)!.migration.entries);
  assert.ok(interiorCut(alternate)!.migration.naturalized > interiorCut(baseline)!.migration.naturalized);
});

test('las obras de Interior reutilizan frentes, inventario único y conservación posterior', () => {
  let s = initial(9);
  const d = interiorInventoryPosition(s, 'comisarias');
  const proposal = { aggregate: 'comisarias' as const, target: d.existing + 2 };
  const draft = evaluateConstruction(s, proposal);
  assert.equal(draft.project?.ministry, 'interior');
  assert.ok(draft.work?.rate && draft.upkeep?.annualOperation);
  s = proposeConstruction(s, proposal);
  assert.equal(interiorInventoryPosition(s, 'comisarias').committed, 2);
  assert.equal(proposeConstruction(s, proposal), s);
  for (let i = 0; i < 18 && s.construction!.projects[0].status !== 'finalizado'; i++) s = month(s);
  assert.equal(s.construction!.projects[0].status, 'finalizado');
  assert.equal(interiorInventoryPosition(s, 'comisarias').existing, d.existing + 2);
  assert.equal(interiorUpkeep(s, s.currentDate).upkeep, 0);
  assert.ok(interiorUpkeep(s, addMonths(s.currentDate, 1)).upkeep > 0);
  assert.ok(Math.abs(s.construction!.projects[0].cost - s.construction!.projects[0].spent) < 1e-8);
});

test('las capas temáticas respetan provincias, datos ausentes y cambios de control', () => {
  const raw = (file: string) => JSON.parse(readFileSync(new URL('../../../public/' + file, import.meta.url), 'utf8'));
  const atlas = buildWorldRegionsAtlas(raw('world-regions-10m.topo.json'), raw('world-provinces-10m.json'), raw('provinces/724.topo.json'));
  const s = initial();
  const id = 'ES-ANDALUCIA';
  const unitId = atlas.provincesByRegionId[id][0].id;
  const foreign = atlas.regionsByOriginalNation['250'].find(region => !atlas.provincesByRegionId[region.id]?.length)!;
  const normal = thematicView(s, atlas, 'criminalidad')!;
  assert.equal(normal.nationalValue, recordedRate(interiorCut(s)!.security));
  assert.equal(thematicView(s, atlas, 'cobertura-policial')!.nationalValue, interiorCut(s)!.security.coverage);
  assert.ok(normal.regions[id].value! > 0);
  assert.equal(normal.regions[foreign.id], undefined);
  assert.equal(normal.regions[unitId], undefined);
  const shifted = { ...s, regionControllers: { [unitId]: '250', [foreign.id]: s.playerNationId } };
  const changed = thematicView(shifted, atlas, 'criminalidad')!;
  assert.equal(changed.regions[id], undefined);
  assert.deepEqual(changed.regions[foreign.id], { value: undefined, color: NO_THEME_DATA });
  const infrastructure = evaluateConstruction(shifted, { aggregate: 'comisarias', target: 2000 }, createTransportGeography(atlas)).project;
  assert.ok(infrastructure?.ministry === 'interior' && infrastructure.aggregate.allocations.every(row => row.regionId !== id));
  const zero = { ...s, interior: { ...s.interior!, regions: { ...s.interior!.regions,
    [id]: { ...interiorRegions(s)[id], coverage: 0 } } } };
  assert.equal(thematicView(zero, atlas, 'cobertura-policial')!.regions[id].value, 0);
});

function meeting(s: GameState, personId = 'social-fuerzas-seguridad'): GameState {
  return { ...s, minutesOfDay: 700, agenda: [{ id: 'cita-interior', date: s.currentDate, title: 'Reunión de Interior', kind: 'reunion', status: 'active',
    meeting: { personId, slot: 'manana', visibility: 'discreta' }, pauseOnReach: true }] };
}

test('un compromiso necesita hechos del cierre, persiste y se resuelve en ambos sentidos', () => {
  const s = meeting(initial(11));
  const actor = s.civic.contacts.find(p => p.id === 'social-fuerzas-seguridad')!;
  const topic = topicsForContact(s, actor).find(row => row.id === 'cobertura')!;
  const offer: Commitment = { id: 'oferta', actorId: actor.id, presidentId: s.constitution.playerPersonId,
    organizationId: actor.affiliationId, topic, condition: topic.demand!, date: s.currentDate, deadline: addDays(s.currentDate, 62),
    visibility: 'discreta', status: 'ofrecido' };
  const offered = { ...s, civic: { ...s.civic, interlocution: { contacts: {}, commitments: [offer] } } };
  const opened = openCommitmentProposal(offered, actor.id, offer.id);
  const rejected = leaveProposal(opened, actor.id, true);
  assert.equal(contactCommitments(rejected, actor.id)[0].status, 'rechazado');
  const accepted = answerProposal(opened, actor.id, 'accept');
  assert.equal(contactCommitments(accepted, actor.id)[0].status, 'aceptado');
  assert.equal(ministryPlans(accepted).interior.monthly, ministryPlans(s).interior.monthly);
  const advanced = advanceInterlocution(month(setInteriorBudget(accepted, 'publica', 30)));
  assert.equal(contactCommitments(advanced, actor.id)[0].status, 'cumplido');
  const saved = deserializeCampaign(serializeCampaign(advanced));
  assert.equal(JSON.stringify(saved.civic.interlocution), JSON.stringify(advanced.civic.interlocution));
  const missed = advanceInterlocution(withDate(month(accepted), offer.deadline));
  assert.equal(contactCommitments(missed, actor.id)[0].status, 'incumplido');
  assert.equal(advanceInterlocution(missed).civic.organizations[actor.affiliationId].modifiers?.filter(row => row.id === 'acuerdo-oferta').length, 1);
  const asked = confirmDialogueProposal(s, actor, topic, 'apoyo', 'apoyo-confirmado').state;
  assert.notEqual(asked, s);
  assert.equal(confirmDialogueProposal(asked, actor, topic, 'apoyo', 'apoyo-repetido').state, asked);
  assert.equal(asked.leader.popularity, s.leader.popularity);
  assert.equal(asked.civic.bills.length, 0);
});

test('la iniciativa de organizaciones depende de contexto y semilla, e incluye silencio y varios canales', () => {
  const signatures = new Set<string>();
  const baseline = initial();
  for (let seed = 12; seed < 52; seed++) {
    const s = { ...baseline, dayCount: 14, civic: { ...baseline.civic, seed },
      interior: { ...baseline.interior!, opening: { ...baseline.interior!.opening,
        security: { ...baseline.interior!.opening.security, coverage: 48, trust: 45, emergency: 52 } } } };
    const first = advanceInterlocution(s);
    const fingerprint = (state: GameState) => JSON.stringify([state.civic.interlocution, state.civic.messages[0]?.id, state.newsFeed[0]?.id]);
    assert.equal(fingerprint(first), fingerprint(advanceInterlocution(s)));
    const contacts = Object.keys(first.civic.interlocution?.contacts ?? {});
    assert.ok(contacts.length <= 1);
    if (contacts.length) assert.equal(dialogueLog(first, contacts[0]).length, 1);
    signatures.add(!contacts.length ? 'silencio' : first.newsFeed[0]?.id !== s.newsFeed[0]?.id ? 'declaracion'
      : first.civic.messages[0]?.invitation ? 'reunion' : 'mensaje');
  }
  assert.ok(signatures.size >= 3, [...signatures].join(', '));
});

test('las víctimas de emergencias se incorporan una sola vez al cierre territorial y los relojes coinciden', () => {
  const baseline = initial();
  let prepared: GameState | undefined;
  for (let seed = 1; seed < 120; seed++) {
    const s = { ...withDate(baseline, '2027-02-01'), civic: { ...baseline.civic, seed } };
    const candidate = prepareInteriorIncident(s);
    if (candidate.interior?.incident) { prepared = candidate; break; }
  }
  assert.ok(prepared?.interior?.incident);
  const event = prepared.interior.incident;
  const normal = advanceEconomyAndConstruction({ ...prepared, interior: { ...prepared.interior, incident: { ...event, deaths: 0 } } });
  const damaged = advanceEconomyAndConstruction(prepared);
  assert.equal(latestEconomy(damaged.territorialEconomy!).national.flows.deaths - latestEconomy(normal.territorialEconomy!).national.flows.deaths, event.deaths);
  assert.deepEqual(advanceEconomyAndConstruction(damaged).interior, damaged.interior);

  const start = { ...initial(28), currentDate: '2027-01-30', dayCount: 30, minutesOfDay: 480 };
  let fast = start;
  for (let step = 0; step < 6 && fast.currentDate < '2027-02-02'; step++)
    fast = advanceFastForwardTick(fast, '2027-02-02', 'week').nextState;
  const slow = advanceRealTimeMinutes(start, 3 * 1440).nextState;
  assert.deepEqual(fast.interior, slow.interior);
  assert.equal(slow.interior!.monthly.length, 1);
  assert.equal(advanceCivicDay(slow, []).state.interior!.monthly.length, 1);
});

test('la valoración de cobertura distingue la policía, las emergencias y los dos problemas simultáneos', () => {
  const base = initial();
  const id = 'ES-ANDALUCIA';
  const region = base.territorialEconomy!.regions[id].name;
  const regional = interiorRegions(base)[id];
  assert.ok(regional);
  const check = (coverage: number, emergency: number) => {
    const state = { ...base, interior: { ...base.interior!, regions: { [id]: { ...regional, coverage, emergency } } } };
    const before = serializeCampaign(state);
    const advice = interiorAdvice(state).filter(item => item.id === 'coverage');
    assert.equal(serializeCampaign(state), before);
    return advice;
  };
  const scenarios = [
    { coverage: 41, emergency: 80, title: 'Cobertura policial insuficiente', first: '41 sobre 100', second: null },
    { coverage: 80, emergency: 42, title: 'Respuesta insuficiente ante emergencias', first: '42 sobre 100', second: null },
    { coverage: 41, emergency: 42, title: 'Cobertura policial y emergencias insuficientes', first: '41 sobre 100', second: '42 sobre 100' },
  ] as const;
  for (const scenario of scenarios) {
    const advice = check(scenario.coverage, scenario.emergency);
    assert.equal(advice.length, 1);
    const [item] = advice;
    assert.equal(item.title, scenario.title);
    assert.ok(item.finding.includes(region));
    assert.ok(item.finding.includes(scenario.first));
    if (scenario.second) assert.ok(item.finding.includes(scenario.second));
    else assert.ok(!item.finding.includes('80 sobre 100'));
    assert.equal(item.tone, 'risk');
    assert.deepEqual(item.action.target, { tab: 'construccion' });
  }
  assert.equal(check(60, 60).length, 0);
});
