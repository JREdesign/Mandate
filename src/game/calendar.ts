import type { MeetingSlot, ScheduledEvent, ScheduledEventKind, TimeAdvanceStep } from './types';

export const MINUTES_PER_DAY = 24 * 60;
export const MEETING_SLOTS = {
  manana: { minute: 9 * 60, label: 'Mañana' },
  tarde: { minute: 16 * 60, label: 'Tarde' },
} satisfies Record<MeetingSlot, { minute: number; label: string }>;

export interface CalendarDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export interface CalendarGridCell {
  date: string;
  year: number;
  month: number;
  day: number;
  inCurrentMonth: boolean;
  isWeekend: boolean;
}

export interface TimeAdvanceResult {
  newDate: string;
  daysAdvanced: number;
  stoppedEarly: boolean;
  targetDate: string;
  triggeredEvents: ScheduledEvent[];
  updatedAgenda: ScheduledEvent[];
}

export const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
] as const;

export const MONTHS_SHORT_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
] as const;

export const WEEKDAYS_ES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;

export const WEEKDAYS_SHORT_MON_FIRST_ES = ['L', 'M', 'X', 'J', 'V', 'S', 'D'] as const;

export const EVENT_KIND_LABELS: Record<ScheduledEventKind, string> = {
  reunion: 'Reunión',
  votacion_ley: 'Votación de ley',
  votacion_constitucional: 'Votación constitucional',
  cumbre: 'Cumbre',
  elecciones: 'Elecciones Generales',
  evento: 'Compromiso',
};

export function agendaKindLabel(event: Pick<ScheduledEvent, 'kind' | 'linkedEntityId' | 'personalActivity' | 'agendaNoteId'>): string {
  if (event.agendaNoteId) return 'Agenda presidencial';
  if (event.personalActivity) return 'Tiempo personal';
  if (event.linkedEntityId === 'mocion-censura') return 'Moción de censura';
  return event.kind === 'votacion_ley' && !event.linkedEntityId ? 'Recordatorio de pleno' : EVENT_KIND_LABELS[event.kind];
}

export function canCancelAgendaEvent(event: ScheduledEvent): boolean {
  return event.status === 'pending' && event.kind !== 'elecciones' && event.linkedEntityId !== 'mocion-censura';
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInMonth(year: number, month: number): number {
  switch (month) {
    case 2:
      return isLeapYear(year) ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}

export function formatIsoDate(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseIsoDate(isoDate: string): CalendarDateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) {
    return { year: 2026, month: 1, day: 1 };
  }
  const year = Number(match[1]);
  const month = Math.max(1, Math.min(12, Number(match[2])));
  const maxDay = getDaysInMonth(year, month);
  const day = Math.max(1, Math.min(maxDay, Number(match[3])));
  return { year, month, day };
}

export function isValidIsoDate(isoDate: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12) return false;
  if (day < 1 || day > getDaysInMonth(year, month)) return false;
  return true;
}

function toUtcMs(isoDate: string): number {
  const { year, month, day } = parseIsoDate(isoDate);
  return Date.UTC(year, month - 1, day);
}

function fromUtcMs(ms: number): string {
  const dt = new Date(ms);
  return formatIsoDate(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
}

/** Returns JS weekday index: 0 = Domingo, 1 = Lunes, ..., 6 = Sábado */
export function getWeekdayIndex(isoDate: string): number {
  return new Date(toUtcMs(isoDate)).getUTCDay();
}

/** Add signed integer days using exact UTC Gregorian calendar math */
export function addDays(isoDate: string, days: number): string {
  const ms = toUtcMs(isoDate) + Math.trunc(days) * 86_400_000;
  return fromUtcMs(ms);
}

/** Add signed integer calendar months, clamping end-of-month dates (e.g. Jan 31 -> Feb 28/29) */
export function addMonths(isoDate: string, months: number): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const totalMonths = year * 12 + (month - 1) + Math.trunc(months);
  const nextYear = Math.floor(totalMonths / 12);
  const nextMonth = ((totalMonths % 12) + 12) % 12 + 1;
  const clampedDay = Math.min(day, getDaysInMonth(nextYear, nextMonth));
  return formatIsoDate(nextYear, nextMonth, clampedDay);
}

/** Exact integer calendar days from fromIso to toIso (positive if toIso > fromIso) */
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((toUtcMs(toIso) - toUtcMs(fromIso)) / 86_400_000);
}

/** Compute exact target date for a simulation step (1 day, 1 week, or 1 real calendar month) */
export function computeTargetDate(currentDate: string, step: TimeAdvanceStep): string {
  if (step === 'day') return addDays(currentDate, 1);
  if (step === 'week') return addDays(currentDate, 7);
  return addMonths(currentDate, 1);
}

/**
 * Simulates forward day-by-day until targetDate.
 * If a scheduled pending event with pauseOnReach=true falls on an intermediate day,
 * time halts cleanly on that exact date so meetings and law votes are never skipped.
 */
export function advanceCalendar(
  currentDate: string,
  step: TimeAdvanceStep,
  agenda: ScheduledEvent[]
): TimeAdvanceResult {
  const targetDate = computeTargetDate(currentDate, step);
  const totalDays = Math.max(1, daysBetween(currentDate, targetDate));

  let cursor = currentDate;
  let daysAdvanced = 0;
  let stoppedEarly = false;
  const triggeredIds = new Set<string>();
  const triggeredEvents: ScheduledEvent[] = [];

  for (let i = 0; i < totalDays; i++) {
    cursor = addDays(cursor, 1);
    daysAdvanced += 1;

    const dueToday = agenda.filter((ev) => ev.status === 'pending' && ev.date === cursor && !ev.meeting && !ev.personalActivity);
    if (dueToday.length > 0) {
      for (const ev of dueToday) {
        triggeredIds.add(ev.id);
        triggeredEvents.push({ ...ev, status: 'completed' });
      }
      const shouldPause = dueToday.some((ev) => ev.pauseOnReach);
      if (shouldPause && cursor !== targetDate) {
        stoppedEarly = true;
        break;
      }
    }
  }

  const updatedAgenda = agenda.map((ev) =>
    triggeredIds.has(ev.id) ? { ...ev, status: 'completed' as const } : ev
  );

  return {
    newDate: cursor,
    daysAdvanced,
    stoppedEarly,
    targetDate,
    triggeredEvents,
    updatedAgenda,
  };
}

/** Build a 42-cell (6-week) Monday-first real Gregorian calendar grid for a given year & month (1-12) */
export function buildMonthGrid(year: number, month: number): CalendarGridCell[] {
  const firstIso = formatIsoDate(year, month, 1);
  const firstDow = getWeekdayIndex(firstIso); // 0=Sun .. 6=Sat
  const mondayOffset = (firstDow + 6) % 7; // 0=Mon .. 6=Sun
  const gridStart = addDays(firstIso, -mondayOffset);

  const cells: CalendarGridCell[] = [];
  for (let i = 0; i < 42; i++) {
    const date = addDays(gridStart, i);
    const parts = parseIsoDate(date);
    const dow = getWeekdayIndex(date);
    cells.push({
      date,
      year: parts.year,
      month: parts.month,
      day: parts.day,
      inCurrentMonth: parts.year === year && parts.month === month,
      isWeekend: dow === 0 || dow === 6,
    });
  }
  return cells;
}

/** e.g. "Jueves, 1 de enero de 2026" */
export function formatCalendarDateLong(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const weekday = WEEKDAYS_ES[getWeekdayIndex(isoDate)];
  return `${weekday}, ${day} de ${MONTHS_ES[month - 1]} de ${year}`;
}

/** Formats minutes of day as 24-hour local simulation time. */
export function formatClockTime(minutesOfDay: number): string {
  const minutes = ((Math.floor(minutesOfDay) % 1440) + 1440) % 1440;
  return [Math.floor(minutes / 60), minutes % 60].map(n => String(n).padStart(2, '0')).join(':');
}

/** e.g. "Jue, 1 ene 2026" */
export function formatCalendarDateCompact(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  const weekdayShort = WEEKDAYS_ES[getWeekdayIndex(isoDate)].slice(0, 3);
  return `${weekdayShort}, ${day} ${MONTHS_SHORT_ES[month - 1]} ${year}`;
}

/** e.g. "1 ene 2026" */
export function formatCalendarDateShort(isoDate: string): string {
  const { year, month, day } = parseIsoDate(isoDate);
  return `${day} ${MONTHS_SHORT_ES[month - 1]} ${year}`;
}

/** e.g. "Enero 2026" */
export function formatMonthYear(year: number, month: number): string {
  const name = MONTHS_ES[month - 1] ?? MONTHS_ES[0];
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}`;
}

/** Relative label from currentDate to targetDate in Spanish */
export function formatRelativeDayLabel(currentDate: string, targetDate: string): string {
  const diff = daysBetween(currentDate, targetDate);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff === -1) return 'Ayer';
  if (diff > 1) return `En ${diff} días`;
  return `Hace ${Math.abs(diff)} días`;
}
