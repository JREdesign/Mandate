import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, X } from 'lucide-react';
import { ScheduledEvent, ScheduledEventKind } from '../game/types';
import {
  buildMonthGrid,
  canCancelAgendaEvent,
  daysBetween,
  agendaKindLabel,
  formatCalendarDateLong,
  formatCalendarDateShort,
  formatMonthYear,
  formatRelativeDayLabel,
  parseIsoDate,
  WEEKDAYS_SHORT_MON_FIRST_ES,
} from '../game/calendar';

export interface NewScheduledEventInput {
  date: string;
  title: string;
  kind: ScheduledEventKind;
  notes?: string;
  pauseOnReach: boolean;
}

interface CalendarAgendaPanelProps {
  currentDate: string;
  agenda: ScheduledEvent[];
  onScheduleEvent: (input: NewScheduledEventInput) => void;
  onRemoveEvent: (eventId: string) => void;
  onOpenLegislation: () => void;
  onClose: () => void;
}

const EVENT_KINDS: ScheduledEventKind[] = ['reunion', 'votacion_ley', 'cumbre', 'evento'];

const KIND_PLACEHOLDERS: Record<ScheduledEventKind, string> = {
  reunion: 'Ej.: Consejo de Ministros o reunión bilateral',
  votacion_ley: 'Ej.: Preparar la intervención en el pleno',
  cumbre: 'Ej.: Cumbre extraordinaria del Consejo Europeo',
  elecciones: 'Ej.: Elecciones Generales al Congreso',
  evento: 'Ej.: Comparecencia nacional o firma de tratado',
};

const KIND_INDICATOR_CLASS: Record<ScheduledEventKind, string> = {
  reunion: 'bg-[#5d96c8]',
  votacion_ley: 'bg-mandate-accent',
  cumbre: 'bg-[#58a885]',
  elecciones: 'bg-[#e0525c]',
  evento: 'bg-[#98abc0]',
};

export const CalendarAgendaPanel: React.FC<CalendarAgendaPanelProps> = ({
  currentDate,
  agenda,
  onScheduleEvent,
  onRemoveEvent,
  onOpenLegislation,
  onClose,
}) => {
  const currentParts = parseIsoDate(currentDate);
  const [viewYear, setViewYear] = useState(currentParts.year);
  const [viewMonth, setViewMonth] = useState(currentParts.month);
  const [selectedDate, setSelectedDate] = useState(currentDate);

  // Form state for scheduling a new event on the selected date
  const [kind, setKind] = useState<ScheduledEventKind>('reunion');
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [pauseOnReach, setPauseOnReach] = useState(true);

  // Keep selected date aligned if simulation advances past it while open
  useEffect(() => {
    const parts = parseIsoDate(currentDate);
    setViewYear(parts.year);
    setViewMonth(parts.month);
    setSelectedDate((prev) => (daysBetween(currentDate, prev) < 0 ? currentDate : prev));
  }, [currentDate]);

  const monthCells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, ScheduledEvent[]> = {};
    for (const ev of agenda) {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    }
    return map;
  }, [agenda]);

  const selectedDayEvents = eventsByDate[selectedDate] ?? [];
  const isSelectedPast = daysBetween(currentDate, selectedDate) < 0;

  const upcomingEvents = useMemo(() => {
    return agenda
      .filter((ev) => ev.status === 'pending' && daysBetween(currentDate, ev.date) >= 0)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 8);
  }, [agenda, currentDate]);

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToday = () => {
    const p = parseIsoDate(currentDate);
    setViewYear(p.year);
    setViewMonth(p.month);
    setSelectedDate(currentDate);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle || isSelectedPast) return;
    onScheduleEvent({
      date: selectedDate,
      title: trimmedTitle,
      kind,
      notes: notes.trim() || undefined,
      pauseOnReach,
    });
    setTitle('');
    setNotes('');
  };

  return (
    <aside
      data-map-ui="true"
      data-testid="calendar-agenda-panel"
      aria-label="Calendario oficial y agenda de Estado"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="fixed top-[var(--hud-panel-top)] right-5 z-20 flex max-h-[calc(100dvh-var(--hud-panel-top)-1rem)] w-[392px] flex-col overflow-hidden border-t border-mandate-accent/70 bg-mandate-canvas/97 shadow-xl"
    >
      {/* Header: Month Navigation + Hoy + Close */}
      <div className="flex items-center justify-between gap-2 border-b border-mandate-border px-4 py-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={handlePrevMonth}
            className="flex h-7 w-7 items-center justify-center rounded text-mandate-muted hover:bg-[#162638] hover:text-white transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2
            data-testid="calendar-month-label"
            className="font-display min-w-[138px] text-center text-sm font-semibold tracking-wide text-mandate-text"
          >
            {formatMonthYear(viewYear, viewMonth)}
          </h2>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={handleNextMonth}
            className="flex h-7 w-7 items-center justify-center rounded text-mandate-muted hover:bg-[#162638] hover:text-white transition-colors"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleJumpToday}
            className="rounded border border-mandate-border bg-mandate-raised px-2.5 py-1 text-[11px] font-medium text-[#c9d6e3] hover:bg-[#182c40] hover:text-white transition-colors whitespace-nowrap"
          >
            Hoy
          </button>
          <button
            type="button"
            aria-label="Cerrar calendario"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded text-mandate-muted hover:bg-[#162638] hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="atlas-scroll flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* Real Gregorian Month Grid (Monday-first) */}
        <section aria-label="Cuadrícula mensual del calendario">
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#7e93a8]">
            {WEEKDAYS_SHORT_MON_FIRST_ES.map((dayLabel) => (
              <div key={dayLabel} className="py-1">
                {dayLabel}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {monthCells.map((cell) => {
              const isToday = cell.date === currentDate;
              const isSelected = cell.date === selectedDate;
              const isPast = daysBetween(currentDate, cell.date) < 0;
              const dayEvents = eventsByDate[cell.date] ?? [];
              const pendingKinds = Array.from(
                new Set(dayEvents.map((e) => e.kind))
              ).slice(0, 3);

              return (
                <button
                  key={cell.date}
                  type="button"
                  data-calendar-date={cell.date}
                  aria-label={`${formatCalendarDateLong(cell.date)}${
                    dayEvents.length > 0 ? `, ${dayEvents.length} citas` : ''
                  }`}
                  aria-pressed={isSelected}
                  aria-current={isToday ? 'date' : undefined}
                  title={
                    dayEvents.length > 0
                      ? dayEvents.map((e) => `${agendaKindLabel(e)}: ${e.title}`).join(' · ')
                      : formatCalendarDateLong(cell.date)
                  }
                  onClick={() => {
                    setSelectedDate(cell.date);
                    if (!cell.inCurrentMonth) {
                      setViewYear(cell.year);
                      setViewMonth(cell.month);
                    }
                  }}
                  className={`map-control relative flex h-9 flex-col items-center justify-center font-mono-num text-xs aria-pressed:font-semibold aria-pressed:text-mandate-light aria-[current=date]:bg-mandate-accent/12 aria-[current=date]:font-semibold aria-[current=date]:text-mandate-light ${
                    !cell.inCurrentMonth
                      ? 'text-mandate-muted/50'
                      : isPast
                      ? 'text-mandate-muted/70'
                      : cell.isWeekend
                      ? 'text-mandate-muted'
                      : 'text-mandate-text'
                  }`}
                >
                  <span>{cell.day}</span>
                  {pendingKinds.length > 0 && (
                    <span className="mt-0.5 flex items-center gap-0.5" aria-hidden="true">
                      {pendingKinds.map((k) => (
                        <span
                          key={k}
                          className={`h-1 w-2.5 rounded-xs ${KIND_INDICATOR_CLASS[k]}`}
                        />
                      ))}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Selected Day Details & Inline Event Scheduler */}
        <section
          aria-label="Día seleccionado y programación de agenda"
          className="border-t border-mandate-border pt-3.5"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-xs font-semibold text-mandate-text">
              {formatCalendarDateLong(selectedDate)}
            </h3>
            <span className="font-mono-num text-[11px] text-mandate-muted shrink-0">
              {formatRelativeDayLabel(currentDate, selectedDate)}
            </span>
          </div>

          {/* Events on Selected Day */}
          {selectedDayEvents.length > 0 ? (
            <ul className="mt-2.5 space-y-2">
              {selectedDayEvents.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-start justify-between gap-2 border-b border-[#192838] pb-2 last:border-b-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-mandate-text">{ev.title}</div>
                    <div className="mt-0.5 text-[11px] text-mandate-muted">
                      <span>{agendaKindLabel(ev)}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{ev.status === 'completed' ? 'Realizado' : 'Pendiente'}</span>
                      {ev.status === 'pending' && ev.pauseOnReach && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-mandate-accent">Detiene avance</span>
                        </>
                      )}
                    </div>
                    {ev.notes && (
                      <p className="mt-1 text-[11px] text-mandate-muted leading-snug">{ev.notes}</p>
                    )}
                  </div>
                  {canCancelAgendaEvent(ev) && (
                    <button
                      type="button"
                      aria-label={`Cancelar ${ev.title}`}
                      onClick={() => onRemoveEvent(ev.id)}
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded text-mandate-muted hover:bg-[#2a1519] hover:text-[#f0a5a9] transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1.5 text-[11px] text-[#7f94a8]">
              Sin citas ni votaciones programadas para esta fecha.
            </p>
          )}

          {/* Schedule Form (only for today or future dates) */}
          {!isSelectedPast ? (
            <form onSubmit={handleSubmit} className="mt-3 space-y-2.5 border-t border-[#1a2a3b] pt-3">
              <div className="text-[11px] font-semibold text-mandate-accent">
                Agendar en esta fecha
              </div>

              {/* Event Kind Segmented Selector */}
              <div
                role="group"
                aria-label="Tipo de compromiso"
                className="grid grid-cols-2 gap-1 rounded bg-mandate-canvas p-1"
              >
                {EVENT_KINDS.map((option) => {
                  const active = kind === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setKind(option)}
                      className={`rounded px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#1a2c40] text-mandate-text'
                          : 'text-[#8ea3b8] hover:text-[#dce5ee]'
                      }`}
                    >
                      {agendaKindLabel({ kind: option })}
                    </button>
                  );
                })}
              </div>

              {kind === 'votacion_ley' && <button type="button" onClick={onOpenLegislation}
                className="text-left text-xs text-[#e3bd77] hover:underline">Consultar expedientes legislativos →</button>}
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={KIND_PLACEHOLDERS[kind]}
                aria-label="Título de la cita o votación"
                maxLength={90}
                className="w-full rounded border border-[#24384c] bg-mandate-canvas px-2.5 py-1.5 text-xs text-mandate-text placeholder-[#657b91] focus:border-mandate-accent focus:outline-none"
              />

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas o participantes (opcional)"
                aria-label="Notas opcionales"
                maxLength={140}
                className="w-full rounded border border-[#24384c] bg-mandate-canvas px-2.5 py-1.5 text-xs text-[#dbe4ed] placeholder-[#657b91] focus:border-mandate-accent focus:outline-none"
              />

              <div className="flex items-center justify-between gap-2 pt-0.5">
                <label className="flex items-center gap-2 text-[11px] text-mandate-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={pauseOnReach}
                    onChange={(e) => setPauseOnReach(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-[#344e69] bg-mandate-canvas accent-mandate-accent"
                  />
                  <span>Pausar al llegar este día</span>
                </label>

                <button
                  type="submit"
                  disabled={!title.trim()}
                  data-testid="schedule-event-submit"
                  className="flex items-center gap-1 rounded bg-mandate-accent px-3 py-1.5 text-xs font-semibold text-[#0a111a] hover:bg-[#d9ad5d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Agendar</span>
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-2.5 text-[11px] text-[#6d8296]">
              Fecha pasada. Selecciona el día de hoy o una fecha futura para agendar.
            </p>
          )}
        </section>

        {/* Upcoming Agenda Overview */}
        <section
          aria-label="Próximos compromisos en agenda"
          className="border-t border-mandate-border pt-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-[11px] font-semibold text-mandate-muted">Próximos compromisos</h3>
            <span className="font-mono-num text-[11px] text-[#788ea3]">
              {upcomingEvents.length}
            </span>
          </div>

          {upcomingEvents.length === 0 ? (
            <p className="mt-1.5 text-[11px] text-[#73889d]">
              No hay reuniones ni votaciones futuras agendadas.
            </p>
          ) : (
            <ul className="mt-2 space-y-1.5">
              {upcomingEvents.map((ev) => (
                <li key={ev.id} className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const p = parseIsoDate(ev.date);
                      setViewYear(p.year);
                      setViewMonth(p.month);
                      setSelectedDate(ev.date);
                    }}
                    className="min-w-0 flex-1 rounded px-2 py-1.5 text-left hover:bg-[#132335] transition-colors"
                  >
                    <div className="text-xs font-medium text-[#ece6da] truncate">{ev.title}</div>
                    <div className="text-[11px] text-mandate-muted truncate">
                      <span className="font-mono-num text-mandate-accent">
                        {formatCalendarDateShort(ev.date)}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{agendaKindLabel(ev)}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatRelativeDayLabel(currentDate, ev.date)}</span>
                    </div>
                  </button>
                  {canCancelAgendaEvent(ev) && <button
                    type="button"
                    aria-label={`Eliminar ${ev.title}`}
                    onClick={() => onRemoveEvent(ev.id)}
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#7f94a8] hover:bg-[#2a1519] hover:text-[#f0a5a9] transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </aside>
  );
};
