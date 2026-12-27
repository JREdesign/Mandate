import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';
import { beginAppointment } from './appointments';
import { addDays, MEETING_SLOTS } from './calendar';
import { contactCommitments, createCommitment, recordCommitmentAcceptance } from './commitments';
import { reformOutlook } from './constitution/reformOpinions';
import { topicsForContact } from './interlocution';
import { advanceCivicDay, billOutlook, governmentOpinionStep, proposeBill, proposeConstitutionalReform } from './legislation';
import { meetingTurns } from './meetingSession';
import { holdMeeting, meetingAssessment } from './meetings';
import { groupExplanation, issueOrganizationUnrest, organizationOpinions, policyPreference, popularityExplanation, positionExplanation, relationshipExplanation, type Explanation } from './opinions';
import { organizationById } from './organizations';
import { leaveOffice } from './personnel';
import { canFormPact } from './politics';
import { answerProposal, editProposal, negotiationFor, proposalContext } from './proposals';
import { evaluateElement, parliamentElement } from './proposals/catalog';
import { randomDraw } from './random';
import { consolidatePersonalTrust, consolidatedPersonalTrust, partyRelationship, relationshipLeader, relationshipOwner, setRelationshipModifier } from './relationships';
import { personalRelationship } from './socialInteractions';
import type { GameState, OpinionModifier, PoliticalContact, ScheduledEvent } from './types';
import { createInitialGameState } from './worldData';

const start = () => createInitialGameState('playing', 42);
const unionId = 'trabajo';
const unionPost = 'social-trabajo';
const partyId = 'pp';
const partyPost = 'parlamentario-pp';
const meetingId = 'prueba-influencia';
const relationId = 'relacion-personal-lider';
const influence = (opinion: Explanation) => opinion.modifiers.find(row => row.id === relationId)?.value ?? 0;
const contact = (state: GameState, id: string) => state.civic.contacts.find(person => person.id === id)!;
const party = (state: GameState) => state.politics.parties.find(row => row.id === partyId)!;
const groupOpinion = (state: GameState) => groupExplanation(state, unionId);
const partyOpinion = (state: GameState) => partyRelationship(state, party(state));
const afterDays = (state: GameState, days: number) => ({ ...state, currentDate: addDays(state.currentDate, days), dayCount: state.dayCount + days });

function patchPerson(state: GameState, id: string, patch: Partial<PoliticalContact>): GameState {
  return { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(person => person.id === id ? { ...person, ...patch } : person) } };
}

function tie(state: GameState, id: string, bond: number, power = 100) {
  return consolidatePersonalTrust(patchPerson(state, id, { influence: power }), id, bond).state;
}

function privateModifier(state: GameState, personId: string, id: string, value: number, extra?: Partial<OpinionModifier>) {
  return setRelationshipModifier(state, { kind: 'person', id: personId }, id, {
    id, value, label: id, relationshipPlayerId: state.constitution.playerPersonId, ...extra,
  });
}

function openMeeting(state: GameState, personId: string) {
  const event: ScheduledEvent = { id: meetingId, date: state.currentDate, title: 'Reunión de prueba', kind: 'reunion', status: 'pending', pauseOnReach: true,
    meeting: { personId, duration: 60, slot: 'tarde', visibility: 'discreta' } };
  const ready = { ...state, minutesOfDay: MEETING_SLOTS.tarde.minute, agenda: [...state.agenda, event] };
  const active = beginAppointment(ready, meetingId);
  assert.notEqual(active, ready);
  return active;
}

test('la influencia bidireccional del titular respeta los topes, su peso y los límites explicados', t => {
  const state = start();
  for (const [bond, power, group, partyTerm] of [
    [-80, 100, -30, -10], [-40, 100, -15, -5], [0, 100, 0, 0], [40, 100, 15, 5],
    [80, 50, 15, 5], [80, 90, 27, 9], [80, 100, 30, 10],
  ]) {
    const scenario = tie(tie(state, unionPost, bond, power), partyPost, bond, power);
    const org = groupOpinion(scenario);
    const political = partyOpinion(scenario);
    assert.equal(influence(org), group);
    assert.equal(influence(political), partyTerm);
    assert.equal(organizationOpinions(scenario)[unionId], org.value);
    assert.deepEqual(relationshipExplanation(scenario, contact(scenario, unionPost)), org);
    assert.deepEqual(relationshipExplanation(scenario, contact(scenario, 'diputado-pp')), political);
    for (const opinion of [org, political]) {
      assert.equal(Number(opinion.modifiers.reduce((sum, row) => sum + row.value, 0).toFixed(1)), opinion.value);
      assert.ok(opinion.value >= 0 && opinion.value <= 100);
    }
    t.diagnostic(`Vínculo ${bond}, influencia ${power}. Organización ${org.value} (${group}), partido ${political.value} (${partyTerm}).`);
  }
  for (const sign of [-1, 1]) {
    const strong = tie(tie(state, unionPost, 80 * sign), partyPost, 80 * sign);
    const boosted = privateModifier(privateModifier(strong, unionPost, 'conversacion/control', 16 * sign), partyPost, 'conversacion/control', 16 * sign);
    assert.equal(influence(groupOpinion(boosted)), 30 * sign);
    assert.equal(influence(partyOpinion(boosted)), 10 * sign);
    const owner = relationshipOwner(boosted.civic, contact(boosted, unionPost));
    const clamped = setRelationshipModifier(boosted, owner, 'control-limite', { id: 'control-limite', value: sign * 100, label: 'Control' });
    const org = groupOpinion(clamped);
    assert.equal(org.value, sign > 0 ? 100 : 0);
    assert.equal(influence(org), 30 * sign);
    assert.ok(org.modifiers.some(row => row.id === 'limite'));
  }
});

test('la influencia usa impresiones y promesas propias vigentes, con independencia de política, gestión y ofertas institucionales', () => {
  const base = tie(start(), unionPost, 24);
  const influenceOf = (state: GameState) => influence(groupOpinion(state));
  assert.equal(influenceOf(base), 9);
  const impression = privateModifier(base, unionPost, 'conversacion/visita', 16, {
    fadesFrom: base.currentDate, expiresOn: addDays(base.currentDate, 90),
  });
  assert.equal(influenceOf(impression), 15);
  assert.equal(influenceOf(afterDays(impression, 45)), 12);
  assert.equal(influenceOf(afterDays(impression, 90)), 9);
  const pledge = privateModifier(impression, unionPost, 'acuerdo-prueba-personal', -8);
  assert.equal(influenceOf(pledge), 12);

  const distant = patchPerson(pledge, unionPost, { trust: 5, axis: 90, socialAxis: 82 });
  const badManagement = { ...distant, civic: { ...distant.civic, performance: { ...distant.civic.performance, inflation: 20, gdpGrowth: -9 } } };
  const oldFriend = privateModifier(badManagement, unionPost, 'conversacion/otro-titular', 60, { relationshipPlayerId: 'otro-presidente' });
  const unpaired = privateModifier(oldFriend, unionPost, 'conversacion/guardado-antiguo', 60, { relationshipPlayerId: undefined });
  const gesture = privateModifier(unpaired, unionPost, 'ofrecimiento/acuerdo-institucional', 15);
  const institutionalOwner = relationshipOwner(gesture.civic, contact(gesture, unionPost));
  const decorated = setRelationshipModifier(gesture, institutionalOwner, 'medalla', { id: 'medalla', value: 9, label: 'Condecoración' });
  assert.notEqual(personalRelationship(decorated, contact(decorated, unionPost)).value, personalRelationship(pledge, contact(pledge, unionPost)).value);
  assert.notEqual(groupOpinion(decorated).value, groupOpinion(pledge).value);
  assert.equal(influenceOf(decorated), 12);
  assert.equal(influenceOf({ ...decorated, constitution: { ...decorated.constitution, playerPersonId: 'otro-presidente' } }), 22.5);
  assert.equal(influenceOf({ ...decorated, constitution: { ...decorated.constitution, playerPersonId: 'ningun-vinculo' } }), 0);
});

test('los encuentros reales modifican el vínculo, queda confianza duradera y una mala intervención puede erosionarla', t => {
  const opened = openMeeting(patchPerson(start(), unionPost, { influence: 100 }), unionPost);
  let favorable: GameState | undefined;
  for (let seed = 1; seed <= 30 && !favorable; seed++) {
    const state = { ...opened, civic: { ...opened.civic, seed } };
    const after = holdMeeting(holdMeeting(state, unionPost, 'respeto'), unionPost, 'trayectoria');
    if (influence(groupOpinion(after)) >= 1.5 && consolidatedPersonalTrust(after, unionPost) > 0) favorable = after;
  }
  assert.ok(favorable);
  const last = afterDays(favorable, 90);
  const immediate = influence(groupOpinion(favorable));
  const persistent = influence(groupOpinion(last));
  assert.ok(persistent > 0 && persistent < immediate);

  const adverse = Array.from({ length: 60 }, (_, seed) =>
    holdMeeting({ ...favorable, civic: { ...favorable.civic, seed } }, unionPost, 'adular'))
    .find(state => influence(groupOpinion(state)) < immediate);
  assert.ok(adverse);
  assert.ok(consolidatedPersonalTrust(adverse, unionPost) < consolidatedPersonalTrust(favorable, unionPost));
  t.diagnostic(`Dos intervenciones aportaron ${immediate} pp al colectivo, ${persistent} pp tras 90 días sin trato. Un elogio mal recibido lo dejó en ${influence(groupOpinion(adverse))} pp el día de la cita.`);
});

test('el relevo aplica el vínculo del nuevo titular y conserva al saliente y los acuerdos colectivos', t => {
  const startWithBill = proposeBill(start(), 'iva', 18);
  for (const [kind, id, post] of [['organization', unionId, unionPost], ['party', partyId, partyPost]] as const) {
    const read = kind === 'party' ? partyOpinion : groupOpinion;
    const state = tie(startWithBill, post, 64);
    const leader = contact(state, post);
    const topic = topicsForContact(state, leader).find(row => row.demand)!;
    assert.ok(topic);
    const commitment = createCommitment(state, leader, topic, 'discreta', 'aceptado');
    const concluded = recordCommitmentAcceptance({ ...state, civic: { ...state.civic, interlocution: { contacts: {}, commitments: [commitment] } } }, commitment);
    const before = read(concluded);
    const unavailable = patchPerson(concluded, post, { custodyCaseId: 'custodia-prueba' });
    assert.equal(relationshipLeader(unavailable.civic, kind, id), undefined);
    assert.equal(influence(read(unavailable)), 0);
    const near = leaveOffice(concluded.civic, concluded.politics, leader.id);
    const changed = deserializeCampaign(serializeCampaign({ ...concluded, civic: near }));
    const successor = relationshipLeader(changed.civic, kind, id)!;
    assert.ok(successor && successor.id !== leader.id);
    assert.equal(consolidatedPersonalTrust(changed, leader.id), 64);
    assert.equal(consolidatedPersonalTrust(changed, successor.id), 0);
    assert.equal(influence(read(changed)), 0);
    assert.equal(contactCommitments(changed, successor.id)[0].id, commitment.id);
    assert.equal(contactCommitments(changed, leader.id).length, 0);
    assert.deepEqual(read(changed).modifiers, before.modifiers.filter(row => row.id !== relationId));
    const newBond = tie(changed, successor.id, -40, 80);
    assert.equal(influence(read(newBond)), kind === 'party' ? -4 : -12);
    assert.match(read(newBond).modifiers.find(row => row.id === relationId)!.detail!, new RegExp(successor.name, 'u'));
    t.diagnostic(`${kind === 'party' ? 'Partido' : 'Organización'}: ${before.value} con su titular, ${read(changed).value} tras el relevo y ${read(newBond).value} con el vínculo del nuevo titular.`);
  }
});

test('un sindicato sectorial usa su puesto vigente incluso si otro afiliado es más influyente', () => {
  const initial = start();
  const id = 'sindicato-sector-prueba';
  const postId = 'representante-' + id;
  const template = organizationById(initial.civic, unionId)!;
  const first = { ...contact(initial, unionPost), id: 'primera-persona', postId, affiliationId: id };
  const other = { ...first, id: 'otra-persona', postId: 'delegado-de-prueba' };
  const withUnion: GameState = { ...initial, civic: { ...initial.civic, contacts: [...initial.civic.contacts, other, first],
    sectorUnions: { ...initial.civic.sectorUnions, [id]: {
      ...template, id, category: 'sindicato', activityId: 'prueba', createdOn: initial.currentDate, history: [],
    } },
    organizations: { ...initial.civic.organizations, [id]: { mobilization: 'calma' } },
  } };
  const state = tie(tie(withUnion, first.id, 40, 60), other.id, -80);
  assert.equal(relationshipLeader(state.civic, 'organization', id)?.id, first.id);
  assert.equal(influence(groupExplanation(state, id)), 9);
  for (const patch of [{ deceased: true }, { retiredOn: state.currentDate }, { postId: null }] as const) {
    const former = patchPerson(state, first.id, patch);
    assert.equal(influence(groupExplanation(former, id)), 0);
    assert.equal(consolidatedPersonalTrust(former, first.id), 40);
  }
});

test('apoyo, popularidad, malestar, movilización y receptividad usan la opinión común y el sindicato conserva sus prioridades', t => {
  const dated = afterDays(start(), 1);
  const seed = Array.from({ length: 100 }, (_, index) => index + 1)
    .find(n => randomDraw(n, `reaccion-${unionId}-${dated.currentDate}`) < 14)!;
  assert.ok(seed);
  const orgs = Object.fromEntries(Object.entries(dated.civic.organizations).map(([id, entry]) =>
    [id, id === unionId ? entry : { ...entry, lastActionDate: dated.currentDate }]));
  const neutral = { ...dated, civic: { ...dated.civic, seed, organizations: orgs } };
  const friend = tie(neutral, unionPost, 80);
  const foe = tie(neutral, unionPost, -80);
  const support = (state: GameState) => popularityExplanation(state).modifiers.find(row => row.id === 'organizaciones')!.value;
  assert.ok(support(friend) > support(neutral) && support(neutral) > support(foe));
  assert.ok(governmentOpinionStep(friend).target > governmentOpinionStep(foe).target);
  const unrest = (state: GameState) => issueOrganizationUnrest(state, 'empleo').contributions.find(row => row.group.id === unionId)!;
  assert.equal(unrest(foe).opinion, groupOpinion(foe).value);
  assert.ok(unrest(foe).contribution > unrest(neutral).contribution);
  const receptive = (state: GameState) => meetingAssessment(state, contact(state, unionPost), 'calmar').value;
  assert.ok(receptive(friend) > receptive(neutral) && receptive(neutral) > receptive(foe));
  assert.equal(advanceCivicDay(neutral, []).state.civic.organizations[unionId].mobilization, 'calma');
  assert.equal(advanceCivicDay(friend, []).state.civic.organizations[unionId].mobilization, 'calma');
  const striking = advanceCivicDay(foe, []);
  assert.equal(striking.state.civic.organizations[unionId].mobilization, 'huelga');
  assert.ok(striking.news.some(row => row.id === `news-grupo-${unionId}-${dated.currentDate}`));

  const against = { lawId: 'cotizaciones', amended: false };
  const forWorkers = { lawId: 'convenios', amended: false };
  assert.deepEqual(policyPreference(contact(friend, unionPost), against, friend.civic), policyPreference(contact(neutral, unionPost), against, neutral.civic));
  assert.ok(positionExplanation(contact(friend, unionPost), against, friend).value < 0);
  assert.ok(positionExplanation(contact(foe, unionPost), forWorkers, foe).value > 0);
  t.diagnostic(`Neutral / amistad / enemistad. Apoyo ${[neutral, friend, foe].map(s => groupOpinion(s).value).join(' / ')}, peso nacional ${[neutral, friend, foe].map(support).join(' / ')}, objetivo de popularidad ${[neutral, friend, foe].map(s => governmentOpinionStep(s).target).join(' / ')}, disposición a desconvocar ${[neutral, friend, foe].map(receptive).join(' / ')}, malestar del sindicato en empleo ${[neutral, friend, foe].map(s => unrest(s).contribution).join(' / ')}.`);
});

test('la amistad política abre margen para negociar y deja que el partido vote y rechace según la medida', t => {
  const neutral = proposeConstitutionalReform(proposeBill(start(), 'iva', 24), { alternatives: { 'modelo-economico': 'planificada' } });
  const bill = neutral.civic.bills.find(row => row.lawId === 'iva')!;
  const reform = neutral.constitution.pending[0];
  assert.ok(bill && reform);
  const friend = tie(neutral, partyPost, 80);
  assert.ok(personalRelationship(friend, contact(friend, partyPost)).value >= 76);
  assert.equal(influence(partyOpinion(friend)), 10);
  assert.deepEqual(billOutlook(friend, bill).result, billOutlook(neutral, bill).result);
  assert.deepEqual(reformOutlook(friend, reform, true).result, reformOutlook(neutral, reform, true).result);
  const ruling = neutral.politics.parties.find(row => row.id === neutral.politics.rulingPartyId)!;
  assert.deepEqual(canFormPact(ruling, party(friend)), canFormPact(ruling, party(neutral)));

  const active = openMeeting(friend, partyPost);
  const context = proposalContext(active, partyPost)!;
  assert.ok(negotiationFor(context).openingDisposition > negotiationFor(proposalContext(openMeeting(neutral, partyPost), partyPost)!).openingDisposition);
  const requested = parliamentElement(context, reform, 'compromise');
  const chance = evaluateElement(context, requested);
  const key = `propuestas/${active.constitution.playerPersonId}/party/${partyId}/parliament/${reform.id}`;
  const withDraw = (draw: (value: number) => boolean) => {
    const seed = Array.from({ length: 1000 }, (_, index) => index + 1).find(n => draw(randomDraw(n, key)));
    assert.ok(seed);
    return { ...active, civic: { ...active.civic, seed } };
  };
  const decline = withDraw(draw => draw > chance && draw < chance + 5);
  const request = (state: GameState) => answerProposal(editProposal(state, partyPost, { offered: [], requested: [requested] }), partyPost, 'send');
  const declined = request(decline);
  assert.equal(meetingTurns(declined.agenda.find(row => row.id === meetingId)).at(-1)?.decision, 'rechazo');
  assert.deepEqual(declined.constitution.pending[0].pledges, reform.pledges);
  assert.equal(personalRelationship(declined, contact(declined, partyPost)).value, personalRelationship(active, contact(active, partyPost)).value);
  assert.deepEqual(reformOutlook(declined, reform, true).result, reformOutlook(decline, reform, true).result);

  const agreed = request(withDraw(draw => draw < chance));
  assert.equal(meetingTurns(agreed.agenda.find(row => row.id === meetingId)).at(-1)?.decision, 'acuerdo');
  assert.ok(agreed.constitution.pending[0].pledges.includes(partyPost));
  t.diagnostic(`Valoración del partido ${partyOpinion(neutral).value} → ${partyOpinion(friend).value}. La reforma tuvo la misma previsión antes de negociar; en dos casos controlados quedaron registrados un rechazo y un acuerdo real.`);
});
