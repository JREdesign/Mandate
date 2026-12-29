import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';
import { addDays, MEETING_SLOTS } from './calendar';
import { contactCommitments, createCommitment } from './commitments';
import { dialogueAvailable, negotiableTopics, speakAbout } from './interlocution';
import { discloseJudicialCase, registerJudicialLead } from './justice/cases/model';
import { archivedJudicialCasesFor } from './justice/cases/memory';
import { knownJudicialCasesFor } from './justice/cases/queries';
import { holdMeeting } from './meetings';
import { newsReferenceDestination } from './navigation';
import { knownPersonalityStats, meetingGuestOffice, personalityCareer, personalityLinks } from './personality';
import { dismissContact, formalizeAppointment } from './personnel';
import { foreignExecutive } from './foreignLeaders';
import { answerProposal, editProposal, negotiationFor, proposalChoices, proposalContext } from './proposals';
import { relationshipOwner } from './relationships';
import type { GameState } from './types';
import { createInitialGameState } from './worldData';

const start = () => createInitialGameState('playing', 42);
const person = (state: GameState, id: string) => state.civic.contacts.find(row => row.id === id)!;
const catholic = 'social-catolica';
const doctor = 'asesor-medico';

function meeting(state: GameState, personId: string): GameState {
  return { ...state, minutesOfDay: MEETING_SLOTS.manana.minute, agenda: [...state.agenda,
    { id: 'perfil/' + personId, kind: 'reunion', status: 'active', date: state.currentDate, title: 'Reunión de prueba',
      pauseOnReach: true, meeting: { personId, slot: 'manana', visibility: 'discreta' } }] };
}

test('la ficha selecciona solo rasgos conocidos y conserva la misma persona en los accesos del juego', () => {
  const state = start();
  const representative = person(state, catholic);
  const source = serializeCampaign(state);
  const council = personalityLinks(state, representative)[0];
  assert.equal(council.reference?.id, 'catolica');
  assert.deepEqual(relationshipOwner(state.civic, representative), { kind: 'organization', id: 'catolica' });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'person', id: representative.id }), { contactId: representative.id });
  assert.deepEqual(knownPersonalityStats(state, representative), {
    charisma: representative.charisma, influence: representative.influence, competence: null, integrity: null, ambition: null, greed: null,
  });
  const minister = person(state, state.civic.cabinet.interior);
  assert.equal(knownPersonalityStats(state, minister).integrity, minister.integrity);
  assert.equal(knownPersonalityStats(state, minister).ambition, null);
  assert.equal(knownPersonalityStats(state, person(state, doctor)).competence, person(state, doctor).competence);
  const pending = { ...state, civic: { ...state.civic, dossiers: {
    [catholic]: { status: 'pendiente' as const, dueDate: addDays(state.currentDate, 1), leverage: 0 },
  } } };
  assert.equal(knownPersonalityStats(pending, representative).integrity, null);
  const complete = { ...pending, civic: { ...pending.civic, dossiers: {
    [catholic]: { ...pending.civic.dossiers[catholic], status: 'completo' as const },
  } } };
  assert.equal(knownPersonalityStats(complete, representative).integrity, representative.integrity);
  assert.equal(knownPersonalityStats(complete, representative).ambition, representative.ambition);
  assert.equal(knownPersonalityStats(complete, representative).competence, null);
  assert.equal(serializeCampaign(state), source);
});

test('el aviso consulta el cargo vigente sin reutilizar el texto de una reserva anterior', () => {
  const state = start();
  const minister = person(state, state.civic.cabinet.exteriores);
  const booked = meeting(state, minister.id);
  assert.match(meetingGuestOffice(booked, minister).role, /Ministr[oa] de Asuntos Exteriores/);
  const changed = dismissContact(booked, minister.id);
  assert.equal(changed.agenda, booked.agenda);
  assert.equal(meetingGuestOffice(changed, person(changed, minister.id)).role, 'Sin cargo');
  const algeria = foreignExecutive(booked.civic, '012')!.person;
  assert.equal(meetingGuestOffice(booked, algeria).affiliation, 'Argelia');
  assert.ok(meetingGuestOffice(booked, algeria).role);
});

test('las fichas conservan los mandatos y cargos reales sin inventar fechas ni registros al cargar', () => {
  const state = start();
  const medical = person(state, doctor);
  const original = personalityCareer(state, medical);
  assert.ok(original.some(entry => entry.label === medical.role && entry.current && !entry.start));
  const promoted = { ...state, civic: formalizeAppointment(state, medical, 'ministro-sanidad') };
  const restored = deserializeCampaign(serializeCampaign(promoted));
  const continuing = person(restored, doctor);
  assert.equal(continuing.name, medical.name);
  assert.equal(restored.civic.cabinet.sanidad, medical.id);
  const career = personalityCareer(restored, continuing);
  assert.ok(career.some(entry => entry.current && /Sanidad/.test(entry.label)));
  assert.ok(career.some(entry => entry.label === medical.role && !entry.start));
  assert.ok(!career.some(entry => entry.start || entry.end));
  assert.ok(personalityCareer(restored, person(restored, restored.constitution.playerPersonId))
    .some(entry => entry.start === state.currentDate && entry.current));
});

test('Justicia expone el expediente original cuando se conoce y conserva solo la memoria pública disponible', () => {
  const state = start();
  const opened = registerJudicialLead(state, { id: 'perfil-justicia', personId: catholic, regionId: 'ES-ANDALUCIA',
    category: 'patrimonio', source: 'denuncia', reason: 'Ha llegado una denuncia para contraste.', occurred: false, severity: .4, trace: .2 });
  assert.equal(opened.judicialCases?.length, 1);
  assert.deepEqual(knownJudicialCasesFor(opened, catholic), []);
  const disclosed = discloseJudicialCase(opened, opened.judicialCases![0], undefined);
  const row = knownJudicialCasesFor(disclosed, catholic)[0];
  assert.equal(row, disclosed.judicialCases?.[0]);
  assert.deepEqual(newsReferenceDestination(disclosed, { kind: 'judicial-case', id: row.id }), { judicialCaseId: row.id });
  const saved = deserializeCampaign(serializeCampaign(disclosed));
  assert.equal(JSON.stringify(knownJudicialCasesFor(saved, catholic)), JSON.stringify([row]));
  assert.deepEqual(archivedJudicialCasesFor(saved, catholic), []);
});

test('el catálogo separa facultades de interés y restringe las antiguas explicaciones a su contexto', () => {
  const state = meeting(start(), catholic);
  const context = proposalContext(state, catholic)!;
  const visible = proposalChoices(context, negotiationFor(context), 'offered');
  assert.ok(visible.some(item => item.kind === 'commitment' && item.topicId.includes('/interior/')));
  const religious = context.topics.find(topic => topic.demand?.kind === 'allocation' && topic.demand.area === 'religion');
  assert.ok(religious && visible.some(item => item.kind === 'commitment' && item.topicId === religious.id));
  const police = context.topics.find(topic => topic.id === 'cobertura')!;
  assert.ok(police);
  assert.equal(dialogueAvailable(state, context.person, police, 'explicacion'), false);
  assert.equal(speakAbout(state, catholic, police.id, 'explicacion'), state);
  assert.equal(holdMeeting(state, catholic, 'afiliar'), state);
  const terms = { offered: [visible.find(item => item.kind === 'commitment')!],
    requested: [{ kind: 'public-support' as const, topicId: police.id, actor: relationshipOwner(state.civic, context.person) }] };
  assert.equal(editProposal(state, catholic, terms), state);
});

test('la desconvocatoria conserva sus restricciones y la aprobación usa la movilización vigente', () => {
  const opening = start();
  const id = 'social-trabajo';
  const state = meeting({ ...opening, civic: { ...opening.civic, organizations: { ...opening.civic.organizations,
    trabajo: { ...opening.civic.organizations.trabajo, mobilization: 'huelga', lastActionDate: opening.currentDate } } } }, id);
  const context = proposalContext(state, id)!;
  const row = negotiationFor(context);
  const option = proposalChoices(context, row, 'requested').find(item => item.kind === 'mobilization');
  assert.ok(option);
  assert.equal(holdMeeting(state, id, 'calmar'), state);
  const draft = editProposal(state, id, { offered: [], requested: [option] });
  assert.equal(draft.civic.organizations.trabajo.mobilization, 'huelga');
  const changed = { ...draft, civic: { ...draft.civic, organizations: { ...draft.civic.organizations,
    trabajo: { ...draft.civic.organizations.trabajo, lastActionDate: addDays(opening.currentDate, -1) } } } };
  assert.equal(answerProposal(changed, id, 'send'), changed);
  for (let seed = 0; seed < 100; seed++) {
    const seeded = { ...draft, civic: { ...draft.civic, seed } };
    const resolved = answerProposal(seeded, id, 'send');
    if (resolved.civic.organizations.trabajo.mobilization !== 'calma') continue;
    assert.ok(person(resolved, id).interactions.at(-1)?.success);
    return;
  }
  assert.fail('Ninguna semilla aceptó desconvocar');
});

test('la ficha del nuevo representante consulta los compromisos de la organización sin duplicarlos', () => {
  const state = start();
  const representative = person(state, catholic);
  const topic = negotiableTopics(state, representative).find(row => row.demand?.kind === 'allocation' && row.demand.area === 'religion')!;
  const commitment = createCommitment(state, representative, topic, 'discreta', 'aceptado');
  const successor = { ...representative, id: 'sucesor-consejo' };
  const changed = { ...state, civic: { ...state.civic, interlocution: { commitments: [commitment], contacts: {} },
    contacts: [...state.civic.contacts.filter(row => row.id !== catholic), successor] } };
  assert.deepEqual(contactCommitments(changed, successor.id), [commitment]);
  assert.equal(contactCommitments(changed, successor.id)[0], commitment);
});
