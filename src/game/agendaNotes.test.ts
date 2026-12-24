import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from './worldData';
import { simulateSingleDayStep } from './simulation';
import { addDays, agendaKindLabel } from './calendar';
import {
  clearAgendaNoteReminder,
  createAgendaNote,
  deleteAgendaNote,
  folioPageNumbers,
  formatWeekRangeEs,
  isoWeekNumber,
  moveAgendaNoteToNextWeek,
  normalizeAgendaNotes,
  noteReminderEventId,
  notesForWeek,
  personAffiliationLabel,
  postponeAgendaNoteReminder,
  toggleAgendaNoteDone,
  updateAgendaNote,
  weekHeaderMonthYear,
  weekMonday,
} from './agendaNotes';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';

test('pocket agenda week helpers format ISO week numbers, headers and ranges cleanly', () => {
  assert.equal(weekMonday('2026-01-01'), '2025-12-29');
  assert.equal(isoWeekNumber('2026-01-01'), 1);
  assert.deepEqual(weekHeaderMonthYear('2025-12-29'), { month: 'Enero', year: 2026 });
  assert.equal(formatWeekRangeEs('2025-12-29'), '29 de diciembre — 4 de enero');
  assert.equal(formatWeekRangeEs('2026-01-12'), '12 — 18 de enero');
  assert.equal(isoWeekNumber('2026-01-12'), 3);
  assert.deepEqual(folioPageNumbers('2026-01-12'), [6, 7]);
});

test('weekly notes without alert persist cleanly without creating agenda events', () => {
  const initial = createInitialGameState('playing');
  const monday = weekMonday(initial.currentDate);
  const next = createAgendaNote(initial, {
    weekStart: monday,
    text: 'Revisar presupuestos de Sanidad antes del pleno',
  });

  const weekNotes = notesForWeek(next, monday);
  assert.equal(weekNotes.length, 1);
  assert.equal(weekNotes[0].text, 'Revisar presupuestos de Sanidad antes del pleno');
  assert.equal(weekNotes[0].done, false);
  assert.equal(weekNotes[0].reminderDate, undefined);
  assert.equal(next.agenda.length, initial.agenda.length);
});

test('weekly note with future alert syncs one shared event, updates without duplicates, and triggers on date', () => {
  let state = createInitialGameState('playing');
  const monday = weekMonday(state.currentDate);
  const alertDate = addDays(state.currentDate, 2);

  state = createAgendaNote(state, {
    weekStart: monday,
    text: 'Llamar al ministro de Hacienda',
    reminderDate: alertDate,
  });

  const note = state.agendaNotes![0];
  const expectedId = noteReminderEventId(note.id);
  const matching = state.agenda.filter(event => event.agendaNoteId === note.id);
  assert.equal(matching.length, 1);
  assert.equal(matching[0].id, expectedId);
  assert.equal(matching[0].date, alertDate);
  assert.equal(matching[0].pauseOnReach, true);
  assert.equal(agendaKindLabel(matching[0]), 'Agenda presidencial');

  // Editing text and shifting reminder date must keep exactly one reminder event
  const updatedDate = addDays(state.currentDate, 3);
  state = updateAgendaNote(state, note.id, {
    text: 'Revisar reforma fiscal con Hacienda',
    reminderDate: updatedDate,
  });
  const afterEdit = state.agenda.filter(event => event.agendaNoteId === note.id);
  assert.equal(afterEdit.length, 1);
  assert.equal(afterEdit[0].title, 'Revisar reforma fiscal con Hacienda');
  assert.equal(afterEdit[0].date, updatedDate);

  // Advance day-by-day until the alert date
  for (let i = 0; i < 3; i++) {
    state = simulateSingleDayStep(state).nextState;
  }
  assert.equal(state.currentDate, updatedDate);
  assert.ok(
    state.dueEventsToday.some(event => event.agendaNoteId === note.id && event.title === 'Revisar reforma fiscal con Hacienda'),
    'Expected weekly note alert in dueEventsToday on its scheduled date'
  );

  // Postponing clears today's due alert and moves the note to the target week with one pending event
  const postponedDate = addDays(updatedDate, 5);
  state = postponeAgendaNoteReminder(state, note.id, postponedDate);
  assert.equal(state.dueEventsToday.some(event => event.agendaNoteId === note.id), false);
  assert.equal(state.agendaNotes![0].weekStart, weekMonday(postponedDate));
  assert.equal(state.agendaNotes![0].reminderDate, postponedDate);
  const afterPostpone = state.agenda.filter(event => event.agendaNoteId === note.id);
  assert.equal(afterPostpone.length, 1);
  assert.equal(afterPostpone[0].status, 'pending');
  assert.equal(afterPostpone[0].date, postponedDate);

  for (let i = 0; i < 5; i++) {
    state = simulateSingleDayStep(state).nextState;
  }
  assert.equal(state.currentDate, postponedDate);
  assert.ok(state.dueEventsToday.some(event => event.agendaNoteId === note.id));
});

test('completing or deleting a note cancels pending and due reminders so obsolete alerts never fire', () => {
  let state = createInitialGameState('playing');
  const monday = weekMonday(state.currentDate);
  const alertDate = addDays(state.currentDate, 2);

  state = createAgendaNote(state, { weekStart: monday, text: 'Preparar discurso', reminderDate: alertDate });
  state = createAgendaNote(state, { weekStart: monday, text: 'Descartar borrador', reminderDate: alertDate });

  const [noteDone, noteDeleted] = state.agendaNotes!;
  state = toggleAgendaNoteDone(state, noteDone.id, true);
  state = deleteAgendaNote(state, noteDeleted.id);

  assert.equal(state.agenda.some(event => event.agendaNoteId === noteDone.id), false);
  assert.equal(state.agenda.some(event => event.agendaNoteId === noteDeleted.id), false);
  assert.equal(state.agendaNotes!.length, 1);
  assert.equal(state.agendaNotes![0].done, true);

  for (let i = 0; i < 2; i++) {
    state = simulateSingleDayStep(state).nextState;
  }
  assert.equal(state.dueEventsToday.some(event => event.agendaNoteId), false);
});

test('moving a pending note to next week shifts weekStart and reminder by 7 days without duplicates', () => {
  let state = createInitialGameState('playing');
  const monday = weekMonday(state.currentDate);
  const alertDate = addDays(state.currentDate, 2);

  state = createAgendaNote(state, { weekStart: monday, text: 'Seguimiento energético', reminderDate: alertDate });
  const noteId = state.agendaNotes![0].id;

  state = moveAgendaNoteToNextWeek(state, noteId);
  const moved = state.agendaNotes![0];
  assert.equal(moved.weekStart, addDays(monday, 7));
  assert.equal(moved.reminderDate, addDays(alertDate, 7));

  const linkedEvents = state.agenda.filter(event => event.agendaNoteId === noteId);
  assert.equal(linkedEvents.length, 1);
  assert.equal(linkedEvents[0].date, addDays(alertDate, 7));

  // Clearing reminder directly keeps the note text without alert
  state = clearAgendaNoteReminder(state, noteId);
  assert.equal(state.agendaNotes![0].text, 'Seguimiento energético');
  assert.equal(state.agendaNotes![0].reminderDate, undefined);
  assert.equal(state.agenda.some(event => event.agendaNoteId === noteId), false);
});

test('pending notes survive past week end and round-trip cleanly through save/load serialization', () => {
  let state = createInitialGameState('playing');
  const monday = weekMonday(state.currentDate);
  state = createAgendaNote(state, { weekStart: monday, text: 'Nota que sobrevive al cambio de semana' });

  for (let i = 0; i < 8; i++) {
    state = simulateSingleDayStep(state).nextState;
  }
  assert.equal(notesForWeek(state, monday).length, 1);

  const restored = deserializeCampaign(serializeCampaign(state));
  assert.deepEqual(normalizeAgendaNotes(restored.agendaNotes), state.agendaNotes);
  // Legacy saves without agendaNotes normalize cleanly to an empty array
  assert.deepEqual(normalizeAgendaNotes(undefined), []);
});

test('personAffiliationLabel resolves organizations, parties, companies and fallback affiliations cleanly', () => {
  const state = createInitialGameState('playing');
  const social = state.civic.contacts.find(c => c.kind === 'social');
  const partyRep = state.civic.contacts.find(c => c.kind === 'parlamentario');
  const family = state.civic.contacts.find(c => c.kind === 'familia');

  assert.ok(social, 'Expected at least one social contact');
  assert.ok(partyRep, 'Expected at least one parliamentary contact');
  assert.ok(family, 'Expected at least one family contact');

  const socialLabel = personAffiliationLabel(state, social);
  assert.ok(socialLabel.length > 0 && socialLabel !== social.name);

  const partyLabel = personAffiliationLabel(state, partyRep);
  const expectedAcronym = state.politics.parties.find(p => p.id === partyRep.affiliationId)?.acronym;
  assert.ok(expectedAcronym && partyLabel.includes(expectedAcronym));

  assert.equal(personAffiliationLabel(state, family), 'Familia y círculo cercano');
});

