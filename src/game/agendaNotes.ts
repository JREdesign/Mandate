import { organizationMemberships, partyMembership } from './affiliations';
import {
  addDays,
  daysBetween,
  formatIsoDate,
  getWeekdayIndex,
  isValidIsoDate,
  MONTHS_ES,
  parseIsoDate,
} from './calendar';
import { contactOrganization } from './characters';
import { institutionalOfficeTitle } from './constitution/transitions';
import { companyIdFromPost } from './enterprises/queries';
import { organizationById } from './organizations';
import type { AgendaNote, GameState, PoliticalContact, ScheduledEvent } from './types';

export const MAX_AGENDA_NOTE_LENGTH = 160;
export const AGENDA_NOTE_EVENT_PREFIX = 'nota-aviso-';

export function noteReminderEventId(noteId: string): string {
  return `${AGENDA_NOTE_EVENT_PREFIX}${noteId}`;
}

export function isAgendaNoteEvent(event: Pick<ScheduledEvent, 'agendaNoteId'>): boolean {
  return Boolean(event.agendaNoteId);
}

/** Returns the Monday ISO date (YYYY-MM-DD) for the week containing isoDate. */
export function weekMonday(isoDate: string): string {
  const dow = getWeekdayIndex(isoDate); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const mondayOffset = (dow + 6) % 7;
  return addDays(isoDate, -mondayOffset);
}

/** Returns the ISO-8601 week number (1-53) for isoDate. */
export function isoWeekNumber(isoDate: string): number {
  const monday = weekMonday(isoDate);
  const thursday = addDays(monday, 3);
  const { year } = parseIsoDate(thursday);
  const jan4 = formatIsoDate(year, 1, 4);
  const firstMonday = weekMonday(jan4);
  return Math.floor(daysBetween(firstMonday, monday) / 7) + 1;
}

/** Editorial header month/year for a week spread (anchored on Thursday per ISO convention). */
export function weekHeaderMonthYear(mondayIso: string): { month: string; year: number } {
  const thursday = addDays(mondayIso, 3);
  const { year, month } = parseIsoDate(thursday);
  const raw = MONTHS_ES[month - 1] ?? MONTHS_ES[0];
  return { month: `${raw.charAt(0).toUpperCase()}${raw.slice(1)}`, year };
}

/** Formats the Monday-Sunday interval for the right page header, e.g. "11 — 17 de enero". */
export function formatWeekRangeEs(mondayIso: string): string {
  const sundayIso = addDays(mondayIso, 6);
  const start = parseIsoDate(mondayIso);
  const end = parseIsoDate(sundayIso);
  const startMonth = MONTHS_ES[start.month - 1] ?? MONTHS_ES[0];
  const endMonth = MONTHS_ES[end.month - 1] ?? MONTHS_ES[0];
  if (start.year === end.year && start.month === end.month) {
    return `${start.day} — ${end.day} de ${endMonth}`;
  }
  return `${start.day} de ${startMonth} — ${end.day} de ${endMonth}`;
}

/** Returns the printed left/right folio page numbers for a pocket-diary week spread. */
export function folioPageNumbers(mondayIso: string): [number, number] {
  const weekNum = Math.max(1, isoWeekNumber(mondayIso));
  return [weekNum * 2, weekNum * 2 + 1];
}

export function notesForWeek(state: Pick<GameState, 'agendaNotes'>, mondayIso: string): AgendaNote[] {
  const target = weekMonday(mondayIso);
  return (state.agendaNotes ?? []).filter(note => note.weekStart === target);
}

export function normalizeAgendaNotes(raw: unknown): AgendaNote[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: AgendaNote[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Partial<AgendaNote>;
    if (typeof candidate.id !== 'string' || !candidate.id || seen.has(candidate.id)) continue;
    if (typeof candidate.text !== 'string' || !candidate.text.trim()) continue;
    const weekStart = typeof candidate.weekStart === 'string' && isValidIsoDate(candidate.weekStart)
      ? weekMonday(candidate.weekStart)
      : undefined;
    if (!weekStart) continue;
    const reminderDate = typeof candidate.reminderDate === 'string' && isValidIsoDate(candidate.reminderDate)
      ? candidate.reminderDate
      : undefined;
    const createdOn = typeof candidate.createdOn === 'string' && isValidIsoDate(candidate.createdOn)
      ? candidate.createdOn
      : weekStart;
    seen.add(candidate.id);
    result.push({
      id: candidate.id,
      weekStart,
      text: candidate.text.trim().slice(0, MAX_AGENDA_NOTE_LENGTH),
      done: Boolean(candidate.done),
      reminderDate,
      reminderEventId: typeof candidate.reminderEventId === 'string' && reminderDate && !candidate.done
        ? candidate.reminderEventId
        : undefined,
      createdOn,
    });
  }
  return result;
}

function nextNoteId(notes: AgendaNote[]): string {
  let maxNumber = 0;
  for (const note of notes) {
    const match = /^nota-(\d+)$/.exec(note.id);
    if (match) maxNumber = Math.max(maxNumber, Number(match[1]));
  }
  return `nota-${maxNumber + 1}`;
}

function sanitizeReminderDate(reminderDate: string | null | undefined, currentDate: string): string | undefined {
  if (!reminderDate || !isValidIsoDate(reminderDate)) return undefined;
  return reminderDate > currentDate ? reminderDate : undefined;
}

function syncNoteReminder(
  state: GameState,
  note: AgendaNote | null,
  noteId: string
): Pick<GameState, 'agenda' | 'dueEventsToday' | 'stoppedEarlyForEvent'> {
  const expectedEventId = noteReminderEventId(noteId);
  const matchesNote = (event: ScheduledEvent) => event.agendaNoteId === noteId || event.id === expectedEventId;
  const cleanedAgenda = state.agenda.filter(event => !matchesNote(event));
  const cleanedDue = state.dueEventsToday.filter(event => !matchesNote(event));

  let agenda = cleanedAgenda;
  if (note && !note.done && note.reminderDate && isValidIsoDate(note.reminderDate) && note.reminderDate > state.currentDate) {
    const reminderEvent: ScheduledEvent = {
      id: expectedEventId,
      date: note.reminderDate,
      title: note.text,
      kind: 'evento',
      notes: 'Nota de la agenda presidencial',
      pauseOnReach: true,
      status: 'pending',
      agendaNoteId: note.id,
    };
    agenda = [...cleanedAgenda, reminderEvent].sort((a, b) => a.date.localeCompare(b.date));
  }

  return {
    agenda,
    dueEventsToday: cleanedDue,
    stoppedEarlyForEvent: state.stoppedEarlyForEvent && cleanedDue.length > 0,
  };
}

export function createAgendaNote(
  state: GameState,
  input: { weekStart: string; text: string; reminderDate?: string }
): GameState {
  const text = input.text.trim().slice(0, MAX_AGENDA_NOTE_LENGTH);
  if (!text || !isValidIsoDate(input.weekStart)) return state;

  const existing = state.agendaNotes ?? [];
  const id = nextNoteId(existing);
  const reminderDate = sanitizeReminderDate(input.reminderDate, state.currentDate);
  const note: AgendaNote = {
    id,
    weekStart: weekMonday(input.weekStart),
    text,
    done: false,
    reminderDate,
    reminderEventId: reminderDate ? noteReminderEventId(id) : undefined,
    createdOn: state.currentDate,
  };

  return {
    ...state,
    agendaNotes: [...existing, note],
    ...syncNoteReminder(state, note, id),
  };
}

export function updateAgendaNote(
  state: GameState,
  noteId: string,
  patch: { text?: string; reminderDate?: string | null }
): GameState {
  const existing = state.agendaNotes ?? [];
  const current = existing.find(item => item.id === noteId);
  if (!current) return state;

  const nextText = patch.text !== undefined
    ? patch.text.trim().slice(0, MAX_AGENDA_NOTE_LENGTH)
    : current.text;
  if (!nextText) return state;

  const rawReminder = patch.reminderDate === undefined
    ? current.reminderDate
    : patch.reminderDate || undefined;
  const nextReminder = sanitizeReminderDate(rawReminder, state.currentDate);
  const updated: AgendaNote = {
    ...current,
    text: nextText,
    reminderDate: nextReminder,
    reminderEventId: !current.done && nextReminder ? noteReminderEventId(noteId) : undefined,
  };

  return {
    ...state,
    agendaNotes: existing.map(item => (item.id === noteId ? updated : item)),
    ...syncNoteReminder(state, updated, noteId),
  };
}

export function toggleAgendaNoteDone(state: GameState, noteId: string, forceDone?: boolean): GameState {
  const existing = state.agendaNotes ?? [];
  const current = existing.find(item => item.id === noteId);
  if (!current) return state;

  const done = forceDone ?? !current.done;
  const futureReminder = !done ? sanitizeReminderDate(current.reminderDate, state.currentDate) : undefined;
  const updated: AgendaNote = {
    ...current,
    done,
    reminderDate: done ? current.reminderDate : futureReminder,
    reminderEventId: futureReminder ? noteReminderEventId(noteId) : undefined,
  };

  return {
    ...state,
    agendaNotes: existing.map(item => (item.id === noteId ? updated : item)),
    ...syncNoteReminder(state, updated, noteId),
  };
}

export function deleteAgendaNote(state: GameState, noteId: string): GameState {
  const existing = state.agendaNotes ?? [];
  if (!existing.some(item => item.id === noteId)) return state;

  return {
    ...state,
    agendaNotes: existing.filter(item => item.id !== noteId),
    ...syncNoteReminder(state, null, noteId),
  };
}

export function moveAgendaNoteToNextWeek(state: GameState, noteId: string): GameState {
  const existing = state.agendaNotes ?? [];
  const current = existing.find(item => item.id === noteId);
  if (!current || current.done) return state;

  const nextWeekStart = addDays(current.weekStart, 7);
  const shiftedReminder = current.reminderDate
    ? sanitizeReminderDate(addDays(current.reminderDate, 7), state.currentDate)
    : undefined;
  const updated: AgendaNote = {
    ...current,
    weekStart: nextWeekStart,
    reminderDate: shiftedReminder,
    reminderEventId: shiftedReminder ? noteReminderEventId(noteId) : undefined,
  };

  return {
    ...state,
    agendaNotes: existing.map(item => (item.id === noteId ? updated : item)),
    ...syncNoteReminder(state, updated, noteId),
  };
}

export function postponeAgendaNoteReminder(state: GameState, noteId: string, nextDate: string): GameState {
  const existing = state.agendaNotes ?? [];
  const current = existing.find(item => item.id === noteId);
  if (!current || !isValidIsoDate(nextDate) || nextDate <= state.currentDate) return state;

  const updated: AgendaNote = {
    ...current,
    done: false,
    weekStart: weekMonday(nextDate),
    reminderDate: nextDate,
    reminderEventId: noteReminderEventId(noteId),
  };

  return {
    ...state,
    agendaNotes: existing.map(item => (item.id === noteId ? updated : item)),
    ...syncNoteReminder(state, updated, noteId),
  };
}

export function clearAgendaNoteReminder(state: GameState, noteId: string): GameState {
  const existing = state.agendaNotes ?? [];
  const current = existing.find(item => item.id === noteId);
  if (!current) {
    return {
      ...state,
      ...syncNoteReminder(state, null, noteId),
    };
  }

  const updated: AgendaNote = {
    ...current,
    reminderDate: undefined,
    reminderEventId: undefined,
  };

  return {
    ...state,
    agendaNotes: existing.map(item => (item.id === noteId ? updated : item)),
    ...syncNoteReminder(state, updated, noteId),
  };
}

/**
 * Resolves the canonical organization, party, company, or institutional affiliation
 * of a contact using the existing simulation queries (no duplicated lookup rules).
 */
export function personAffiliationLabel(state: GameState, person: PoliticalContact): string {
  const parts: string[] = [];

  const companyId = companyIdFromPost(person.postId);
  const company = companyId ? state.enterprises?.companies[companyId] : undefined;
  if (company?.name) parts.push(company.name);

  for (const orgId of organizationMemberships(person, state.civic)) {
    const orgName = organizationById(state.civic, orgId)?.name;
    if (orgName && !parts.includes(orgName)) parts.push(orgName);
  }

  const partyId = partyMembership(person);
  const party = partyId ? state.politics.parties.find(item => item.id === partyId) : undefined;
  if (party?.acronym && !parts.includes(party.acronym)) parts.push(party.acronym);

  if (person.foreignOffice && person.nationId) {
    const nationName = state.nations[person.nationId]?.name;
    if (nationName && !parts.includes(nationName)) parts.push(nationName);
  }

  if (parts.length > 0) return parts.join(' · ');

  return (
    institutionalOfficeTitle(state, person) ??
    contactOrganization(person, state.politics, state.civic)
  );
}

