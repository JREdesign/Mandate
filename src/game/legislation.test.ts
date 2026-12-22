import assert from 'node:assert/strict';
import { playerWellbeing } from './wellbeing/model';
import test from 'node:test';
import { addDays } from './calendar.ts';
import { CIVIC_ISSUES, GROUP_BY_ID, LAWS, SOCIAL_GROUPS } from './civicData.ts';
import { MINISTRIES } from './ministries.ts';
import { contactRole, randomDraw } from './characters.ts';
import { acknowledgeVote, advanceCivicDay, billOutlook, castPlenaryVote, hasSimpleMajority, proposeBill, proposalUnavailable, withdrawBill } from './legislation.ts';
import { ordinaryLawWait } from './legislativeStability.ts';
import { holdMeeting, resolvedMeetingAction } from './meetingTestSupport.ts';
import { meetingAssessment, meetingUnavailable } from './meetings.ts';
import { popularityExplanation, policyPreference, relationshipExplanation } from './opinions.ts';
import { hemicycleVotes } from './parliament.ts';
import { policyEffects, round1, validValue } from './policies.ts';
import { createInitialPoliticalState } from './politics.ts';
import { relationshipOwner, setRelationshipModifier } from './relationships';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep } from './simulation.ts';
import { createInitialGameState } from './worldData.ts';
import { deserializeCampaign, loadCampaign, saveCampaign, serializeCampaign } from '../utils/storage.ts';
import type { GameState, MeetingAction } from './types.ts';

const campaign = (seed = 42) => createInitialGameState('playing', seed);
const contact = (s: GameState, id: string) => s.civic.contacts.find(c => c.id === id)!;
const waitDays = (state: GameState, days: number) => {
  for (let i = 0; i < days; i++) state = simulateSingleDayStep(state).nextState;
  return state;
};

test('cabinet titles use the portfolio and the gender of its holder', () => {
  const state = campaign();
  const treasury = contact(state, state.civic.cabinet.hacienda);
  const interior = contact(state, state.civic.cabinet.interior);
  assert.equal(contactRole(state.civic, { ...treasury, gender: 'f' }), 'Ministra de Hacienda');
  assert.equal(contactRole(state.civic, { ...treasury, gender: 'm' }), 'Ministro de Hacienda');
  assert.equal(contactRole(state.civic, { ...interior, gender: 'f' }), 'Ministra del Interior');
});

test('the cast covers the domestic network and is reproducible per campaign', () => {
  const s = campaign();
  assert.deepEqual(s.civic, campaign().civic);
  assert.notDeepEqual(s.civic.contacts, campaign(83).civic.contacts);
  assert.ok(s.civic.contacts.length > 70);
  assert.ok(s.civic.contacts.some(c => c.kind === 'familia'));
  assert.deepEqual(Object.keys(s.civic.cabinet), MINISTRIES.map(ministry => ministry.id));
  assert.equal(new Set(s.civic.contacts.map(c => c.name)).size, s.civic.contacts.length);
  for (const category of ['medio', 'secta', 'religion', 'asociacion', 'sindicato', 'patronal']) {
    assert.ok(SOCIAL_GROUPS.some(g => g.category === category));
  }
  const adjustable = LAWS.filter(l => l.control);
  for (const measure of adjustable) {
    assert.ok(MINISTRIES.some(ministry => ministry.id === measure.ministry), measure.id);
    for (const id of Object.keys(measure.groupEffects ?? {})) assert.ok(GROUP_BY_ID[id], id);
    assert.ok(validValue(measure.id, measure.control!.baseline), measure.id);
    assert.ok(validValue(measure.id, measure.control!.proposal), measure.id);
  }
});

test('numeric laws coexist, validate their amounts, schedule independently and retain all 350 seats', () => {
  const start = campaign();
  let s = proposeBill(start, 'iva', 20);
  s = proposeBill(s, 'irpf', 47);
  assert.equal(s.civic.bills.length, 2);
  assert.equal(s.agenda.length, 2);
  assert.equal(proposeBill(s, 'iva', 19), s);
  assert.equal(proposeBill(s, 'smi', NaN), s);
  assert.equal(proposeBill(s, 'smi', 1234), s);
  assert.equal(proposeBill(s, 'smi', -2), s);
  for (const law of LAWS) {
    const { result, groups, explanations } = billOutlook(start, { lawId: law.id, amended: false, value: law.control?.proposal });
    for (const group of groups) assert.ok(Math.abs(group.score - group.modifiers.reduce((sum, m) => sum + m.value, 0)) < .001);
    assert.equal(result.yes + result.no + result.abstain, 350);
    for (const p of s.politics.parties.filter(p => p.seats)) {
      const votes = result.byParty[p.id];
      const support = round1(explanations[p.id].reduce((sum, m) => sum + m.value, 0));
      assert.equal(Math.round((p.seats - votes.abstain) * support / 100), votes.yes);
      assert.equal(votes.yes + votes.no + votes.abstain, p.seats);
      assert.ok([votes.yes, votes.no, votes.abstain].every(v => Number.isInteger(v) && v >= 0));
    }
  }
  const r = advanceRealTimeMinutes(s, 1440 * 9);
  assert.ok(r.shouldPause);
  assert.equal(r.nextState.currentDate, s.civic.bills[0].voteDate);
  assert.equal(r.nextState.civic.bills.length, 2);
  assert.equal(r.nextState.civic.history.length, 0);
  assert.deepEqual(r.nextState.civic.plenary.queue, s.civic.bills.map(b => b.id));
  assert.equal(advanceRealTimeMinutes(r.nextState, 5000).nextState, r.nextState);
  let voted = r.nextState;
  for (const id of voted.civic.plenary.queue) {
    voted = castPlenaryVote(voted, id);
    assert.equal(castPlenaryVote(voted, id), voted);
    assert.equal(voted.civic.plenary.result?.id, id);
    assert.equal(advanceRealTimeMinutes(voted, 15).nextState, voted);
    voted = acknowledgeVote(JSON.parse(JSON.stringify(voted)), id);
  }
  assert.equal(voted.civic.bills.length, 0);
  assert.equal(waitDays(voted, 1).civic.history.length, 2);
  assert.equal(hasSimpleMajority({ yes: 170, no: 170 }), false);
  assert.equal(hasSimpleMajority({ yes: 166, no: 160 }), true);
  const { result } = deserializeCampaign(serializeCampaign(voted)).civic.history.find(record => record.lawId === 'iva')!;
  assert.ok(result?.groups);
  const original = hemicycleVotes(voted.politics.parties, 350, result);
  const renamed = voted.politics.parties.slice(1).map(party => ({ ...party, name: 'Otro nombre', seats: 0, axis: 0 }));
  assert.deepEqual(hemicycleVotes(renamed, 0, result), original);
  assert.equal(original.length, 350);
  for (const [partyId, division] of Object.entries(result.byParty)) {
    const seats = original.filter(seat => seat.partyId === partyId);
    for (const choice of ['yes', 'no', 'abstain'] as const) {
      assert.equal(seats.filter(seat => seat.choice === choice).length, division[choice]);
    }
    assert.ok(seats.every(seat => seat.groupName === result.groups![partyId].name));
  }
});

test('retirar la supresión del IVA bloquea la misma materia hasta el día exacto en los dos relojes', () => {
  const start = { ...campaign(), currentDate: '2027-01-31' };
  const pending = proposeBill(start, 'iva', 0);
  assert.equal(pending.civic.bills[0].taxAction, 'suprimir');
  assert.deepEqual(pending, proposeBill(start, 'iva', 0, true));
  assert.deepEqual(pending.civic.enacted, start.civic.enacted);
  const withdrawn = deserializeCampaign(serializeCampaign(withdrawBill(pending)));
  assert.equal(ordinaryLawWait(withdrawn, 'iva')?.until, '2027-02-28');
  assert.match(proposalUnavailable(withdrawn, 'iva', 22)!, /28 de febrero de 2027/);
  assert.equal(proposeBill(withdrawn, 'iva', 22), withdrawn);
  assert.equal(proposeBill(withdrawn, 'iva', 0, true), withdrawn);
  assert.notEqual(proposeBill(withdrawn, 'irpf', 47), withdrawn);
  const eve = { ...withdrawn, currentDate: '2027-02-27' };
  assert.equal(proposeBill(eve, 'iva', 22), eve);
  let accelerated = eve;
  for (let tick = 0; tick < 6 && accelerated.currentDate < '2027-02-28'; tick++) {
    accelerated = advanceFastForwardTick(accelerated, '2027-02-28', 'day').nextState;
  }
  for (const next of [advanceRealTimeMinutes(eve, 1440).nextState, accelerated]) {
    assert.equal(next.currentDate, '2027-02-28');
    assert.equal(ordinaryLawWait(next, 'iva'), undefined);
    assert.equal(proposeBill(next, 'iva', 22).civic.bills[0].value, 22);
  }
});

test('una variante con otro identificador conserva el plazo de la misma política', () => {
  const pending = proposeBill(campaign(), 'escuela-laica');
  assert.equal(pending.civic.bills[0].lawId, 'escuela-laica');
  const withdrawn = withdrawBill(pending);
  assert.equal(proposeBill(withdrawn, 'conciertos'), withdrawn);
  assert.equal(ordinaryLawWait(withdrawn, 'conciertos')?.until, '2027-02-01');
  assert.equal(proposeBill({ ...withdrawn, currentDate: '2027-02-01' }, 'conciertos').civic.bills[0].lawId, 'conciertos');
});

test('relationship sheets use additive live modifiers and remember withdrawn proposals', () => {
  const start = campaign();
  const s = proposeBill(start, 'regulacion-alquiler', 2);
  const owner = contact(s, 'social-propietarios');
  const sheet = relationshipExplanation(s, owner);
  assert.ok(Math.abs(sheet.modifiers.reduce((sum, m) => sum + m.value, 0) - sheet.value) < .11);
  assert.ok(sheet.modifiers.some(m => m.id.startsWith('propuesta-')));
  const withdrawn = withdrawBill(s, s.civic.bills[0].id);
  const remembered = relationshipExplanation(withdrawn, contact(withdrawn, owner.id));
  const memory = remembered.modifiers.find(m => m.id.startsWith('memoria-'))!;
  assert.ok(memory.value < 0);
  assert.ok(remembered.value <= relationshipExplanation(start, contact(start, owner.id)).value);
  const faded = advanceCivicDay({ ...withdrawn, currentDate: memory.expiresOn! }, []).state;
  assert.equal(relationshipExplanation(faded, contact(faded, owner.id)).modifiers.some(m => m.id.startsWith('memoria-')), false);
});

test('material and social priorities can differ from the economic left-right axis', () => {
  const s = campaign();
  const council = contact(s, 'social-confesiones');
  assert.ok(council.axis > 0);
  assert.ok(policyPreference(council, { lawId: 'alquiler-publico', amended: false }, s.civic).value > 0);
  assert.ok(policyPreference(council, { lawId: 'religion-escuela', value: 0, amended: false }, s.civic, 1).value < 0);
  const consumer = contact(s, 'social-consumidores');
  assert.ok(policyPreference(consumer, { lawId: 'iva', value: 25, amended: false }, s.civic, 21).value < 0);
});

test('a conversation permits several distinct actions, each once per appointment', () => {
  let s = campaign();
  const id = 'social-trabajo';
  const before = relationshipExplanation(s, contact(s, id)).value;
  for (const action of ['escuchar', 'cafe', 'adular'] as MeetingAction[]) s = holdMeeting(s, id, action);
  assert.equal(contact(s, id).interactions.length, 3);
  assert.equal(holdMeeting(s, id, 'adular'), s);
  const replies = contact(s, id).interactions;
  const change = replies.reduce((sum, entry) => sum + (entry.socialChange ?? 0), 0);
  assert.ok(Math.abs(relationshipExplanation(s, contact(s, id)).value - (before + change)) <= .1);
  const next = holdMeeting(waitDays(s, 20), id, 'escuchar');
  assert.equal(contact(next, id).interactions.filter(entry => entry.action === 'escuchar').length, 2);
});

test('support agreements are specific to a law and change the caucus forecast', () => {
  let s = proposeBill(proposeBill(campaign(), 'sociedades', 24), 'iva', 20);
  const id = 'parlamentario-pp';
  s = { ...s, civic: { ...s.civic, contacts: s.civic.contacts.map(c => c.id === id ? { ...c, trust: 90, axis: 55, socialAxis: 20 } : c) } };
  const bill = s.civic.bills[0];
  let agreed: GameState | undefined;
  for (let i = 0; i < 12; i++) {
    const attempt = resolvedMeetingAction({ ...s, currentDate: addDays(s.currentDate, i) }, id, 'pedir', { billId: bill.id }, true);
    if (attempt.civic.bills[0].pledges.includes(id)) { agreed = attempt; break; }
  }
  assert.ok(agreed);
  assert.deepEqual(agreed.civic.bills[1].pledges, []);
  assert.ok(billOutlook(agreed, agreed.civic.bills[0], agreed.civic.bills[0].pledges).result.byParty.pp.yes >
    billOutlook(s, bill, []).result.byParty.pp.yes);
});

test('a refused request cannot be retried by omitting the bill, and the daily quota resets', () => {
  let s = proposeBill(proposeBill(campaign(), 'iva', 20), 'irpf', 47);
  const id = 'parlamentario-pp';
  const first = s.civic.bills[0];
  const day = Array.from({ length: 7 }, (_, i) => addDays(s.currentDate, i)).find(date => {
    const roll = randomDraw(s.civic.seed, `audiencia/${id}/${date}/pedir/${first.id}`);
    return roll >= meetingAssessment({ ...s, currentDate: date }, contact(s, id), 'pedir').value;
  })!;
  assert.ok(day);
  s = resolvedMeetingAction({ ...s, currentDate: day }, id, 'pedir', { billId: first.id }, false);
  assert.equal(contact(s, id).interactions.at(-1)?.success, false);
  assert.equal(resolvedMeetingAction(s, id, 'pedir', {}, false), s);
  s = resolvedMeetingAction(s, id, 'pedir', { billId: s.civic.bills[1].id }, true);
  for (const action of ['escuchar', 'cafe', 'adular', 'condecorar'] as const) s = holdMeeting(s, id, action);
  assert.equal(contact(s, id).interactions.length, 6);
  assert.equal(holdMeeting(s, id, 'investigar'), s);
  assert.ok(holdMeeting({ ...s, currentDate: addDays(day, 1) }, id, 'investigar').civic.dossiers[id]);
});

test('discontent can start a strike, change the economy and end on the recorded date', () => {
  let s = campaign();
  const id = 'trabajo';
  s = setRelationshipModifier(s, relationshipOwner(s.civic, contact(s, `social-${id}`)), 'agravio',
    { id: 'agravio', label: 'Conflicto laboral', value: -100 });
  const date = Array.from({ length: 60 }, (_, i) => addDays(s.currentDate, i)).find(d => randomDraw(s.civic.seed, `reaccion-${id}-${d}`) < 14)!;
  assert.ok(date);
  const result = advanceCivicDay({ ...s, currentDate: date }, []);
  const action = result.state.civic.organizations[id];
  assert.equal(action.mobilization, 'huelga');
  assert.ok(result.news.some(n => n.headline.includes('convoca paros')));
  assert.ok(result.state.territorialEconomy!.demandImpulse < s.territorialEconomy!.demandImpulse);
  assert.equal(advanceCivicDay({ ...result.state, currentDate: action.until! }, []).state.civic.organizations[id].mobilization, 'calma');
});

test('investigation precedes blackmail, takes three days and survives save-compatible serialization', () => {
  const s = proposeBill(campaign(), 'iva', 20);
  const id = 'parlamentario-pp';
  assert.match(meetingUnavailable(s, contact(s, id), 'chantajear')!, /expediente/);
  const investigated = holdMeeting(s, id, 'investigar');
  assert.equal(investigated.civic.dossiers[id].status, 'pendiente');
  assert.equal(investigated.nations['724'].treasury, s.nations['724'].treasury - .002);
  assert.equal(waitDays(investigated, 2).civic.dossiers[id].status, 'pendiente');
  const done = waitDays(JSON.parse(JSON.stringify(investigated)), 3);
  assert.equal(done.civic.dossiers[id].status, 'completo');
  assert.ok(done.civic.dossiers[id].finding);
});

test('family, interviews and cabinet appointments feed back into the President and Parliament', () => {
  const start = campaign();
  const family = holdMeeting(start, 'familia-pareja', 'familia');
  assert.ok(playerWellbeing(family)!.stress < playerWellbeing(start)!.stress);
  assert.ok(relationshipExplanation(family, contact(family, 'familia-pareja')).value >= relationshipExplanation(start, contact(start, 'familia-pareja')).value);
  let s = proposeBill(start, 'smi', 1250);
  const id = 'parlamentario-pp';
  s = { ...s, civic: { ...s.civic, contacts: s.civic.contacts.map(c => c.id === id ? { ...c, trust: 95, ambition: 100, competence: 95 } : c) } };
  let appointed: GameState | undefined;
  for (let i = 0; i < 10; i++) {
    const attempt = resolvedMeetingAction({ ...s, currentDate: addDays(s.currentDate, i) }, id, 'nombrar', { portfolioId: 'trabajo' }, true);
    if (attempt.civic.cabinet.trabajo === id) { appointed = attempt; break; }
  }
  assert.ok(appointed);
  assert.notDeepEqual(billOutlook(s, s.civic.bills[0]).explanations, billOutlook(appointed, appointed.civic.bills[0]).explanations);
  assert.ok(contact(appointed, 'ministro-trabajo').modifiers.some(m => m.label.includes('Cesado')));
  const p = popularityExplanation(family);
  assert.equal(p.modifiers.filter(m => m.id === 'ciudadanos' || m.id === 'organizaciones').length, 2);
});

test('new amounts replace the same measure while independent taxes keep their budget effects', () => {
  let s = campaign();
  s.civic.enacted = { iva: { lawId: 'iva', value: 22, amended: false }, irpf: { lawId: 'irpf', value: 47, amended: false } };
  assert.equal(policyEffects(s.civic.enacted.iva).budget, 0);
  s = { ...s, currentDate: '2027-02-01' };
  const result = advanceCivicDay(s, []);
  const fiscal = result.state.enterprises!.history.monthly.at(-1)!.fiscal;
  const month = result.state.finance!.monthly.at(-1)!;
  assert.ok(month.sources.iva > 0 && month.sources.irpf > 0);
  assert.equal(month.sources.sociedades, fiscal.tax);
  assert.equal(month.sources.Dividendos, fiscal.dividends);
  assert.ok(Math.abs(result.state.nations['724'].treasury - (month.opening + month.receipts - month.payments)) < 1e-8);
  assert.equal(proposalUnavailable(s, 'iva', 22), 'Coincide con el valor vigente.');
  assert.equal(proposeBill(s, 'iva', 22), s);
});

test('legacy names, statutes and an unfinished bill migrate and a new network save round-trips', t => {
  const values = new Map<string, string>();
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: {
    get length() { return values.size; },
    key: (index: number) => Array.from(values.keys())[index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  } } });
  t.after(() => { if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow); else Reflect.deleteProperty(globalThis, 'window'); });
  const date = '2026-01-01';
  const s = { ...campaign(), scenarioId: 'multipolar-2026', currentDate: date,
    politics: createInitialPoliticalState(date), territorialEconomy: undefined };
  const old = { seed: 42, contacts: [{ id: 'social-trabajo', name: 'Nombre guardado', trust: 71 }], pending: {
    id: 'ley-4', lawId: 'conciertos', amended: true, introduced: s.currentDate, voteDate: addDays(s.currentDate, 7), pledges: [],
  }, attention: { vivienda: 88 }, billNumber: 4, history: [], enacted: { vivienda: { lawId: 'alquiler-publico', amended: false } } };
  values.set('unrelated_save_v5', JSON.stringify({ currentDate: s.currentDate, name: 'Otro juego' }));
  values.set('legacy_save_v5', JSON.stringify({ ...s, civic: old }));
  const migrated = loadCampaign()!;
  assert.ok(values.has('mandate_campaign_v1'));
  assert.ok(!values.has('legacy_save_v5'));
  assert.ok(values.has('unrelated_save_v5'));
  assert.equal(migrated.currentDate, date);
  assert.equal(migrated.scenarioId, s.scenarioId);
  assert.equal(migrated.civic.version, 5);
  assert.equal(contact(migrated, 'social-trabajo').name, 'Nombre guardado');
  assert.equal(migrated.civic.bills[0].id, 'ley-4');
  assert.equal(migrated.civic.enacted.vivienda.lawId, 'alquiler-publico');
  assert.equal(Object.keys(migrated.civic.attention).length, CIVIC_ISSUES.length);
  saveCampaign(migrated);
  assert.deepEqual(loadCampaign()!.civic, JSON.parse(JSON.stringify(migrated.civic)));
  const beforeVote = advanceRealTimeMinutes(migrated, 9 * 1440).nextState;
  saveCampaign(beforeVote);
  const restored = loadCampaign()!;
  assert.deepEqual(restored.civic.plenary, { queue: ['ley-4'], result: null });
  const afterVote = castPlenaryVote(restored, 'ley-4');
  saveCampaign(afterVote);
  const counting = loadCampaign()!;
  assert.equal(counting.civic.plenary.result?.id, 'ley-4');
  assert.equal(castPlenaryVote(counting, 'ley-4'), counting);
  assert.equal(acknowledgeVote(counting, 'ley-4').civic.history.length, 1);
});
