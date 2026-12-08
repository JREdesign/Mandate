import React, { useEffect, useId, useMemo, useState } from 'react';
import { CalendarDays, Plus, Trash2, X } from 'lucide-react';
import type { GameState } from '../game/types';
import { getStateSection, STATE_TITLE, type StateSectionId } from '../game/ministries';
import { getGovernmentMajorityStatus } from '../game/politics';
import {
  addDays,
  agendaKindLabel,
  canCancelAgendaEvent,
  daysBetween,
  EVENT_KIND_LABELS,
  formatCalendarDateShort,
  formatRelativeDayLabel,
  isValidIsoDate,
} from '../game/calendar';
import { NationFlag } from './NationFlag';
import { NewScheduledEventInput } from './CalendarAgendaPanel';
import { renderGameSectionIcon } from './MinistryDock';
import { PoliticsWorkspace } from './PoliticsWorkspace';
import { CivicWorkspace } from './CivicWorkspace';

interface StateFloatingWindowProps {
  sectionId: StateSectionId;
  state: GameState;
  onWithdraw: (billId: string) => void;
  onMeet: (contactId: string) => void;
  onAdvanceToVote: (billId: string) => void;
  onScheduleEvent: (input: NewScheduledEventInput) => void;
  onRemoveEvent: (eventId: string) => void;
  onToggleCoalitionPartner: (partyId: string) => void;
  onCallSnapElections: () => void;
  onConfirmInvestiture: () => void;
  onOpenCalendar: () => void;
  onClose: () => void;
}

export const StateFloatingWindow: React.FC<StateFloatingWindowProps> = ({
  sectionId,
  state,
  onWithdraw,
  onMeet,
  onAdvanceToVote,
  onScheduleEvent,
  onRemoveEvent,
  onToggleCoalitionPartner,
  onCallSnapElections,
  onConfirmInvestiture,
  onOpenCalendar,
  onClose,
}) => {
  const { leader, politics, currentDate, agenda } = state;
  const player = state.nations[state.playerNationId];
  const section = getStateSection(sectionId);
  const headingId = useId();
  const civicView = sectionId === 'legislacion' || sectionId === 'presidencia' ? sectionId : null;
  const metrics = useMemo(() => {
    const majority = getGovernmentMajorityStatus(politics);
    const nextDate = politics.calledElectionDate ?? politics.nextScheduledElectionDate;
    return [
      { label: 'Legislatura', value: `${politics.legislatureNumber}ª (Unicameral)` },
      { label: 'Partido en poder', value: leader.partyAcronym },
      { label: 'Bloque Gobierno', value: `${majority.coalitionSeats} / ${politics.totalSeats}` },
      { label: 'Próximas elecciones', value: formatCalendarDateShort(nextDate) },
    ];
  }, [politics, leader.partyAcronym]);

  // Quick real-calendar scheduler pre-filled for the active ministry/sub-function
  const [scheduleDate, setScheduleDate] = useState(() => addDays(currentDate, 3));
  const [scheduleTitle, setScheduleTitle] = useState<string>(section.defaultEventTitle);
  const [scheduleSuccess, setScheduleSuccess] = useState<string | null>(null);

  useEffect(() => {
    setScheduleTitle(section.defaultEventTitle);
    setScheduleDate((prev) => (daysBetween(currentDate, prev) < 0 ? addDays(currentDate, 3) : prev));
    setScheduleSuccess(null);
  }, [section.defaultEventTitle, currentDate]);

  const upcomingAgenda = useMemo(() => {
    return agenda
      .filter((ev) => ev.status === 'pending' && daysBetween(currentDate, ev.date) >= 0)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [agenda, currentDate]);

  const canSubmitSchedule =
    scheduleTitle.trim().length > 0 &&
    isValidIsoDate(scheduleDate) &&
    daysBetween(currentDate, scheduleDate) >= 0;

  const handleQuickSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmitSchedule || !section.defaultEventKind) return;
    onScheduleEvent({
      date: scheduleDate,
      title: scheduleTitle.trim(),
      kind: section.defaultEventKind,
      notes: `${STATE_TITLE} · ${section.label}`,
      pauseOnReach: true,
    });
    setScheduleSuccess(`Agendado para el ${formatCalendarDateShort(scheduleDate)}`);
  };

  return (
    <div
      data-map-ui="true"
      className="ministry-window-layer pointer-events-none fixed inset-x-0 top-[var(--hud-bar-height)] z-30 flex items-center justify-center px-3 py-3 sm:px-6"
    >
      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby={headingId}
        data-testid="ministry-floating-window"
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="pointer-events-auto flex h-[640px] max-h-full w-full max-w-[1000px] flex-col overflow-hidden border-t border-mandate-accent/70 bg-mandate-panel shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
      >
        {/* Top Window Header Bar */}
        <header className="flex items-center justify-between gap-4 border-b border-mandate-border/70 px-5 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="shrink-0 text-mandate-light">
              {renderGameSectionIcon({ menu: 'estado', id: sectionId }, 'size-5')}
            </span>
            <div className="min-w-0">
              <h2 id={headingId} className="font-display truncate text-base font-semibold tracking-wide text-mandate-text">
                {section.label}
              </h2>
              <div className="flex items-center gap-1.5 text-[11px] text-[#95acc2]">
                <span className="truncate">{STATE_TITLE}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{player.name}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden items-center gap-2.5 text-xs text-mandate-muted sm:flex">
              <NationFlag nation={player} size="xs" />
              <span className="font-mono-num text-[#f0e8d8]">
                PIB ${Math.round(player.gdp).toLocaleString('es-ES')}B
              </span>
              <span className="text-[#3b5670]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono-num">
                Estab. {player.stability}%
              </span>
            </div>

            <button
              type="button"
              data-testid="close-ministry-window"
              aria-label="Cerrar sección de Estado"
              onClick={onClose}
              className="map-control grid h-8 w-8 place-items-center"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Two-Column Body (Geopolitical Simulator Centered Window Layout) */}
        <div className="flex min-h-0 flex-1">
          {/* Left Column: Ministerial Summary, Live Indicators & Calendar Booking */}
          {!civicView && sectionId !== 'constitucion' && <aside className="atlas-scroll hidden w-[285px] shrink-0 flex-col justify-between gap-4 overflow-y-auto border-r border-mandate-border/60 p-4 md:flex">
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold text-mandate-accent">{STATE_TITLE}</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#b2c4d6]">
                  Jefatura del Gobierno, composición parlamentaria, partidos políticos y agenda oficial.
                </p>
              </div>

              {/* Real Nation Baseline Metrics */}
              <div className="border-t border-mandate-hover/80 pt-3">
                <h4 className="text-[11px] font-semibold text-[#94acc2]">
                  Indicadores de {player.name}
                </h4>
                <dl className="mt-2 space-y-2">
                  {metrics.map((m) => (
                    <div
                      key={m.label}
                      className="flex items-baseline justify-between gap-2 text-xs"
                    >
                      <dt className="text-mandate-muted truncate">{m.label}</dt>
                      <dd className="font-mono-num font-semibold text-mandate-text shrink-0">
                        {m.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* Direct Hook into the Real Calendar Agenda System */}
            {section.defaultEventKind && section.defaultEventKind !== 'votacion_ley' && <form
              onSubmit={handleQuickSchedule}
              className="space-y-2 border-t border-mandate-hover/80 pt-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-mandate-accent">
                  Agendar en calendario
                </span>
                <span className="text-[11px] text-[#859db4]">
                  {EVENT_KIND_LABELS[section.defaultEventKind]}
                </span>
              </div>

              <input
                type="text"
                value={scheduleTitle}
                onChange={(e) => {
                  setScheduleTitle(e.target.value);
                  setScheduleSuccess(null);
                }}
                aria-label="Asunto a agendar en el calendario"
                maxLength={85}
                className="w-full rounded border border-[#243b52] bg-[#07111d]/85 px-2.5 py-1.5 text-xs text-mandate-text placeholder-[#688096] focus:border-mandate-accent focus:outline-none"
              />

              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  min={currentDate}
                  value={scheduleDate}
                  onChange={(e) => {
                    setScheduleDate(e.target.value);
                    setScheduleSuccess(null);
                  }}
                  aria-label="Fecha de la cita ministerial"
                  className="font-mono-num min-w-0 flex-1 rounded border border-[#243b52] bg-[#07111d]/85 px-2 py-1.5 text-[11px] text-mandate-text focus:border-mandate-accent focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!canSubmitSchedule}
                  className="flex items-center gap-1 rounded bg-mandate-accent px-2.5 py-1.5 text-xs font-semibold text-mandate-canvas hover:bg-[#d9ad5d] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Agendar</span>
                </button>
              </div>

              {scheduleSuccess && (
                <p className="text-[11px] text-[#7cc9a0]">{scheduleSuccess}</p>
              )}
            </form>}
          </aside>}

          <div
            key={sectionId}
            className="atlas-scroll min-w-0 flex-1 overflow-y-auto p-5"
          >
            {civicView ? (
              <CivicWorkspace
                view={civicView}
                state={state}
                onWithdraw={onWithdraw}
                onMeet={onMeet}
                onAdvance={onAdvanceToVote}
              />
            ) : (sectionId === 'gobierno' ||
              sectionId === 'parlamento' ||
              sectionId === 'partidos' ||
              sectionId === 'elecciones') ? (
              <PoliticsWorkspace
                subFunctionId={sectionId}
                politics={politics}
                leader={leader}
                currentDate={currentDate}
                onToggleCoalitionPartner={onToggleCoalitionPartner}
                onCallSnapElections={onCallSnapElections}
                onConfirmInvestiture={onConfirmInvestiture}
                onScheduleEvent={onScheduleEvent}
                onMeet={post => {
                  const person = state.civic.contacts.find(c => c.postId === post);
                  if (person) onMeet(person.id);
                }}
              />
            ) : sectionId === 'constitucion' ? (
              <p className="text-sm text-mandate-muted">La Constitución se incorporará en una próxima fase del juego.</p>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-mandate-text">
                      Agenda oficial del Gobierno
                    </h3>
                    <p className="mt-1 text-xs text-[#9cb2c7]">
                      Reuniones, votaciones de leyes y cumbres programadas en el calendario real.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCalendar();
                    }}
                    className="flex items-center gap-1.5 rounded border border-[#2d4864] bg-[#0f2133]/90 px-3 py-1.5 text-xs font-medium text-[#e0eaf4] hover:border-mandate-accent/70 hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    <CalendarDays className="h-3.5 w-3.5 text-mandate-accent" />
                    <span>Abrir calendario mensual</span>
                  </button>
                </div>

                {upcomingAgenda.length === 0 ? (
                  <div className="border-t border-mandate-border/60 py-5 text-xs text-mandate-muted">
                    No hay reuniones ni votaciones pendientes. Puedes añadir una cita desde el calendario.
                  </div>
                ) : (
                  <ul className="divide-y divide-mandate-raised/80 border-t border-b border-mandate-raised/80">
                    {upcomingAgenda.map((ev) => (
                      <li
                        key={ev.id}
                        className="flex items-center justify-between gap-3 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-mandate-text truncate">
                            {ev.title}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[#8fa6bd]">
                            <span className="font-mono-num text-mandate-accent">
                              {formatCalendarDateShort(ev.date)}
                            </span>
                            <span aria-hidden="true"> · </span>
                            <span>{agendaKindLabel(ev)}</span>
                            <span aria-hidden="true"> · </span>
                            <span>{formatRelativeDayLabel(currentDate, ev.date)}</span>
                          </div>
                        </div>
                        {canCancelAgendaEvent(ev) && <button
                          type="button"
                          aria-label={`Eliminar ${ev.title}`}
                          onClick={() => onRemoveEvent(ev.id)}
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-mandate-muted hover:bg-[#2a1519] hover:text-[#f0a5a9] transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

