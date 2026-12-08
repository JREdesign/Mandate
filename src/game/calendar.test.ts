import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addDays,
  addMonths,
  advanceCalendar,
  buildMonthGrid,
  daysBetween,
  formatCalendarDateCompact,
  formatCalendarDateLong,
  formatCalendarDateShort,
  getDaysInMonth,
  isLeapYear,
  isValidIsoDate,
} from './calendar.ts';
import { ScheduledEvent } from './types.ts';

test('Gregorian leap year rules and month day counts are exact', () => {
  assert.equal(isLeapYear(2026), false);
  assert.equal(isLeapYear(2028), true);
  assert.equal(isLeapYear(2100), false);
  assert.equal(isLeapYear(2000), true);

  assert.equal(getDaysInMonth(2026, 2), 28);
  assert.equal(getDaysInMonth(2028, 2), 29);
  assert.equal(getDaysInMonth(2026, 4), 30);
  assert.equal(getDaysInMonth(2026, 12), 31);

  assert.equal(isValidIsoDate('2028-02-29'), true);
  assert.equal(isValidIsoDate('2026-02-29'), false);
  assert.equal(isValidIsoDate('2026-13-01'), false);
});

test('addDays and addMonths handle year rollover and end-of-month clamping cleanly', () => {
  assert.equal(addDays('2026-02-28', 1), '2026-03-01');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2028-02-29', 1), '2028-03-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');

  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2028-01-31', 1), '2028-02-29');
  assert.equal(addMonths('2026-03-31', 1), '2026-04-30');
  assert.equal(addMonths('2026-12-15', 1), '2027-01-15');
  assert.equal(daysBetween('2026-01-01', '2026-01-08'), 7);
});

test('Spanish calendar formatting matches real weekdays', () => {
  // 2026-01-01 is a Thursday (Jueves)
  assert.equal(formatCalendarDateLong('2026-01-01'), 'Jueves, 1 de enero de 2026');
  assert.equal(formatCalendarDateCompact('2026-01-01'), 'Jue, 1 ene 2026');
  assert.equal(formatCalendarDateShort('2026-07-01'), '1 jul 2026');
});

test('advanceCalendar steps 1 day, 1 week, and 1 real month accurately without events', () => {
  const dayRes = advanceCalendar('2026-01-01', 'day', []);
  assert.equal(dayRes.newDate, '2026-01-02');
  assert.equal(dayRes.daysAdvanced, 1);
  assert.equal(dayRes.stoppedEarly, false);

  const weekRes = advanceCalendar('2026-01-01', 'week', []);
  assert.equal(weekRes.newDate, '2026-01-08');
  assert.equal(weekRes.daysAdvanced, 7);
  assert.equal(weekRes.stoppedEarly, false);

  const monthRes = advanceCalendar('2026-01-01', 'month', []);
  assert.equal(monthRes.newDate, '2026-02-01');
  assert.equal(monthRes.daysAdvanced, 31);
  assert.equal(monthRes.stoppedEarly, false);
});

test('advanceCalendar pauses multi-day simulation on exact scheduled meeting or law vote day', () => {
  const agenda: ScheduledEvent[] = [
    {
      id: 'law-vote-1',
      date: '2026-01-12',
      title: 'Votación Ley de Reforma Energética',
      kind: 'votacion_ley',
      pauseOnReach: true,
      status: 'pending',
    },
    {
      id: 'meeting-later',
      date: '2026-01-25',
      title: 'Reunión con sindicatos',
      kind: 'reunion',
      pauseOnReach: true,
      status: 'pending',
    },
  ];

  // Advancing 1 month from Jan 1 should pause on Jan 12 for the law vote
  const res = advanceCalendar('2026-01-01', 'month', agenda);
  assert.equal(res.newDate, '2026-01-12');
  assert.equal(res.daysAdvanced, 11);
  assert.equal(res.stoppedEarly, true);
  assert.equal(res.triggeredEvents.length, 1);
  assert.equal(res.triggeredEvents[0].id, 'law-vote-1');
  assert.equal(res.updatedAgenda.find((e) => e.id === 'law-vote-1')?.status, 'completed');
  assert.equal(res.updatedAgenda.find((e) => e.id === 'meeting-later')?.status, 'pending');
});

test('non-blocking events trigger during a 1-week advance without halting early', () => {
  const agenda: ScheduledEvent[] = [
    {
      id: 'note-1',
      date: '2026-01-04',
      title: 'Informe económico mensual',
      kind: 'evento',
      pauseOnReach: false,
      status: 'pending',
    },
  ];

  const res = advanceCalendar('2026-01-01', 'week', agenda);
  assert.equal(res.newDate, '2026-01-08');
  assert.equal(res.daysAdvanced, 7);
  assert.equal(res.stoppedEarly, false);
  assert.equal(res.triggeredEvents.length, 1);
  assert.equal(res.triggeredEvents[0].id, 'note-1');
});

test('buildMonthGrid produces 42 Monday-first cells with exact weekday alignment', () => {
  // January 2026 starts on Thursday (index 3 in Mon-first grid: Mon 29, Tue 30, Wed 31, Thu 1)
  const cells = buildMonthGrid(2026, 1);
  assert.equal(cells.length, 42);
  assert.equal(cells[0].date, '2025-12-29');
  assert.equal(cells[0].inCurrentMonth, false);
  assert.equal(cells[3].date, '2026-01-01');
  assert.equal(cells[3].inCurrentMonth, true);
  assert.equal(cells[5].isWeekend, true); // Saturday Jan 3
  assert.equal(cells[6].isWeekend, true); // Sunday Jan 4
});
