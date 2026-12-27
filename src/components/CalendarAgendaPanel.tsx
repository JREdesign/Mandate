import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import {
  appointmentAvailabilityMessage,
  counterOfferUnavailable,
  isMeetingSlotOpen,
  MEETING_SLOTS,
  nextAppointment,
  type AppointmentResponse,
  type MeetingRequest,
} from '../game/appointments';
import {
  folioPageNumbers,
  formatWeekRangeEs,
  isoWeekNumber,
  MAX_AGENDA_NOTE_LENGTH,
  notesForWeek,
  personAffiliationLabel,
  weekHeaderMonthYear,
  weekMonday,
} from '../game/agendaNotes';
import {
  addDays,
  agendaKindLabel,
  canCancelAgendaEvent,
  daysBetween,
  formatCalendarDateCompact,
  formatCalendarDateShort,
  formatClockTime,
  getWeekdayIndex,
  parseIsoDate,
  WEEKDAYS_ES,
} from '../game/calendar';
import { contactRole } from '../game/characters';
import { institutionalGender } from '../game/constitution/profiles';
import { institutionalOfficeTitle } from '../game/constitution/transitions';
import { MEETING_DURATIONS, MEETING_DURATION_NAMES, meetingDuration, type MeetingDuration } from '../game/meetingSession';
import { MINISTRIES } from '../game/ministries';
import { appointmentPost as availablePost } from '../game/personnel';
import type {
  AgendaNote,
  AppointmentTarget,
  GameState,
  MeetingVisibility,
  PoliticalContact,
  ScheduledEvent,
  ScheduledEventKind,
} from '../game/types';
import {
  activityAtSlot,
  activityBenefit,
  activityDefinition,
  firstPersonalSlot,
  personalSlotProblem,
  wellbeingTimeLabel,
} from '../game/wellbeing/activities';
import type { PersonalActivitySubject } from '../game/wellbeing/activityTypes';
import { simulatedMinute } from '../game/wellbeing/saturation';
import { consultPersonality, PersonalityPortraitButton } from './ContactPortrait';
import { Explain } from './Explain';
import { CharacterPortrait } from './LeaderBadgeCard';
import { personalPoints } from './PersonalWellbeing';
import { useDraggableWindow } from './useDraggableWindow';
import './presidency.css';
import './agendaBook.css';

export type AgendaSlot = Pick<MeetingRequest, 'date' | 'slot'>;

export interface AgendaDraft {
  personId: string;
  target?: AppointmentTarget;
  replacesId?: string;
  preferredSlot?: AgendaSlot;
  visibility?: MeetingVisibility;
  duration?: MeetingDuration;
}

export interface NewScheduledEventInput {
  title: string;
  date: string;
  kind: ScheduledEventKind;
  notes?: string;
  pauseOnReach: boolean;
}

interface Props {
  state: GameState;
  draft?: AgendaDraft;
  personalDraft?: PersonalActivitySubject;
  focusDate?: string;
  focusEventId?: string;
  onPick: (slot?: AgendaSlot, target?: AppointmentTarget, visibility?: MeetingVisibility) => void;
  onRequest: (personId: string, request: MeetingRequest, replacesId?: string) => AppointmentResponse;
  onAcceptProposal: (id: string) => boolean;
  onFinishDraft: () => void;
  onSchedulePersonal: (subject: PersonalActivitySubject, slot: AgendaSlot, duration: number) => string | undefined;
  onFinishPersonalDraft: () => void;
  onMeeting: (event: ScheduledEvent, mode?: 'begin' | 'move' | 'review') => void;
  onProfile: (id: string) => void;
  onScheduleEvent: (input: NewScheduledEventInput) => void;
  onRemoveEvent: (eventId: string) => void;
  onCreateNote: (input: { weekStart: string; text: string; reminderDate?: string }) => void;
  onUpdateNote: (noteId: string, patch: { text?: string; reminderDate?: string | null }) => void;
  onToggleNoteDone: (noteId: string) => void;
  onDeleteNote: (noteId: string) => void;
  onMoveNoteNextWeek: (noteId: string) => void;
  onOpenLegislation: () => void;
  onOpenConstitution: (id: string) => void;
  onOpenJudicialCase: (id: string) => void;
  onClose: () => void;
}

type DrawerMode =
  | { kind: 'slot-meeting'; slot?: AgendaSlot }
  | { kind: 'event'; eventId: string }
  | { kind: 'note'; noteId?: string }
  | { kind: 'reminder' };

const meetingStatus = {
  proposed: 'Alternativa propuesta',
  pending: 'Confirmada',
  active: 'En curso',
  completed: 'Celebrada',
  cancelled: 'Cancelada',
} satisfies Record<ScheduledEvent['status'], string>;

function VisibilitySelector({
  value,
  onChange,
}: {
  value?: MeetingVisibility;
  onChange: (next: MeetingVisibility) => void;
}) {
  return (
    <fieldset className="agenda-vis-group" data-testid="meeting-visibility-selector">
      <legend className="agenda-vis-legend">Carácter de la reunión</legend>
      <div className="agenda-vis-cards">
        <button
          type="button"
          className="agenda-vis-card"
          data-testid="visibility-option-discreta"
          aria-pressed={value === 'discreta'}
          onClick={() => onChange('discreta')}
        >
          <div className="agenda-vis-card-top">
            <EyeOff size={15} className="agenda-vis-icon" aria-hidden="true" />
            <span className="agenda-vis-check" aria-hidden="true">
              <Check size={10} />
            </span>
          </div>
          <strong>Reunión discreta</strong>
          <span>Encuentro de carácter reservado.</span>
        </button>
        <button
          type="button"
          className="agenda-vis-card"
          data-testid="visibility-option-publica"
          aria-pressed={value === 'publica'}
          onClick={() => onChange('publica')}
        >
          <div className="agenda-vis-card-top">
            <Eye size={15} className="agenda-vis-icon" aria-hidden="true" />
            <span className="agenda-vis-check" aria-hidden="true">
              <Check size={10} />
            </span>
          </div>
          <strong>Reunión pública</strong>
          <span>Encuentro de carácter público.</span>
        </button>
      </div>
    </fieldset>
  );
}

export function CalendarAgendaPanel({
  state,
  draft,
  personalDraft,
  focusDate,
  focusEventId,
  onPick,
  onRequest,
  onAcceptProposal,
  onFinishDraft,
  onSchedulePersonal,
  onFinishPersonalDraft,
  onMeeting,
  onProfile,
  onScheduleEvent,
  onRemoveEvent,
  onCreateNote,
  onUpdateNote,
  onToggleNoteDone,
  onDeleteNote,
  onMoveNoteNextWeek,
  onOpenLegislation,
  onOpenConstitution,
  onOpenJudicialCase,
  onClose,
}: Props) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLDivElement>();
  const { currentDate, agenda } = state;
  const monday = weekMonday(currentDate);
  const [offset, setOffset] = useState(() =>
    focusDate ? Math.floor(daysBetween(monday, weekMonday(focusDate)) / 7) : 0
  );
  const [chosenSlot, setChosenSlot] = useState<AgendaSlot>();
  const [duration, setDuration] = useState(0);
  const [selectedDuration, setSelectedDuration] = useState<MeetingDuration>(draft?.duration ?? 60);
  const [visibility, setVisibility] = useState<MeetingVisibility | undefined>(draft?.visibility);
  const [reply, setReply] = useState<{ text: string; proposalId?: string }>();
  const [drawer, setDrawer] = useState<DrawerMode | undefined>();

  // Weekly note editor state
  const [noteText, setNoteText] = useState('');
  const [noteReminderDate, setNoteReminderDate] = useState('');

  // Ordinary reminder form state (preserves existing onScheduleEvent)
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDate, setReminderDate] = useState(addDays(currentDate, 1));
  const [reminderKind, setReminderKind] = useState<'evento' | 'cumbre' | 'votacion_ley'>('evento');

  const start = addDays(monday, offset * 7);
  const week = useMemo(() => Array.from({ length: 7 }, (_, index) => addDays(start, index)), [start]);
  const leftDays = week.slice(0, 4);
  const rightDays = week.slice(4, 7);
  const headerMonth = weekHeaderMonthYear(start);
  const weekNum = isoWeekNumber(start);
  const weekRangeLabel = formatWeekRangeEs(start);
  const [leftPageNum, rightPageNum] = folioPageNumbers(start);
  const weekNotes = notesForWeek(state, start);

  const due = nextAppointment(state);
  const requester = draft && state.civic.contacts.find(contact => contact.id === draft.personId);
  const prisonVisit = !!requester?.custodyCaseId;
  const reservedDuration = prisonVisit ? 30 : selectedDuration;
  const appointmentPost =
    draft?.target &&
    (MINISTRIES.find(item => item.id === draft.target?.portfolioId)?.name ??
      availablePost(state, draft.target.postId ?? '')?.role);
  const proposal = agenda.find(event => event.id === reply?.proposalId && event.status === 'proposed');
  const plan = personalDraft && activityDefinition(state, personalDraft);
  const problem =
    personalDraft &&
    chosenSlot &&
    personalSlotProblem(state, personalDraft, chosenSlot.date, chosenSlot.slot, duration);
  const preview =
    personalDraft &&
    chosenSlot &&
    !problem &&
    activityBenefit(
      state,
      personalDraft,
      simulatedMinute(chosenSlot.date, MEETING_SLOTS[chosenSlot.slot].minute),
      duration
    );
  const currentActivity = agenda.find(event => event.personalActivity && event.status === 'active');
  const slotValid =
    !!chosenSlot &&
    isMeetingSlotOpen(state, chosenSlot.date, chosenSlot.slot, draft?.replacesId, reservedDuration) &&
    (!requester || !appointmentAvailabilityMessage(state, requester, chosenSlot.date));
  const effectiveVisibility = prisonVisit ? 'discreta' : visibility;

  useEffect(() => {
    if (!focusDate) return;
    setOffset(Math.floor(daysBetween(monday, weekMonday(focusDate)) / 7));
  }, [focusDate, monday]);

  useEffect(() => {
    if (focusEventId) setDrawer({ kind: 'event', eventId: focusEventId });
  }, [focusEventId]);

  useEffect(() => {
    if (!draft) return;
    setChosenSlot(draft.preferredSlot);
    setVisibility(draft.visibility);
    setSelectedDuration(draft.duration ?? 60);
    setReply(undefined);
    setDrawer(undefined);
  }, [draft]);

  useEffect(() => {
    if (!personalDraft) return;
    const firstDuration = activityDefinition(state, personalDraft)?.durations[0] ?? 0;
    const slot = firstDuration ? firstPersonalSlot(state, personalDraft, firstDuration) : undefined;
    setDuration(firstDuration);
    setChosenSlot(slot);
    if (slot) setOffset(Math.floor(daysBetween(monday, slot.date) / 7));
    setReply(undefined);
    setDrawer(undefined);
  }, [personalDraft]);

  const preferredDate = draft?.preferredSlot?.date;
  useEffect(() => {
    if (preferredDate) setOffset(Math.floor(daysBetween(monday, preferredDate) / 7));
  }, [monday, preferredDate]);

  const electionDate = state.politics.calledElectionDate ?? state.politics.nextScheduledElectionDate;
  const events: ScheduledEvent[] =
    !electionDate || agenda.some(event => event.kind === 'elecciones' && event.date === electionDate)
      ? agenda
      : [
          ...agenda,
          {
            id: 'preview-election',
            date: electionDate,
            kind: 'elecciones' as const,
            title: 'Elecciones generales',
            status: 'pending' as const,
            pauseOnReach: false,
          },
        ];

  const selectedEvent =
    drawer?.kind === 'event' ? events.find(item => item.id === drawer.eventId) : undefined;
  const selectedEventPerson =
    selectedEvent?.meeting &&
    state.civic.contacts.find(contact => contact.id === selectedEvent.meeting?.personId);
  const editingNote: AgendaNote | undefined =
    drawer?.kind === 'note' && drawer.noteId
      ? (state.agendaNotes ?? []).find(item => item.id === drawer.noteId)
      : undefined;

  const openNoteCreate = () => {
    setNoteText('');
    setNoteReminderDate('');
    setReply(undefined);
    setDrawer({ kind: 'note' });
  };

  const openNoteEdit = (note: AgendaNote) => {
    setNoteText(note.text);
    setNoteReminderDate(note.reminderDate && note.reminderDate > currentDate ? note.reminderDate : '');
    setReply(undefined);
    setDrawer({ kind: 'note', noteId: note.id });
  };

  const handleSelectFreeSlot = (slot: AgendaSlot) => {
    if (draft || personalDraft) {
      setChosenSlot(slot);
      return;
    }
    setChosenSlot(slot);
    setVisibility(undefined);
    setReply(undefined);
    setDrawer({ kind: 'slot-meeting', slot });
  };

  const showDrawer = Boolean(
    personalDraft || (draft && requester) || drawer || reply || currentActivity
  );

  const renderCompactPortrait = (person: PoliticalContact) => (
    <button
      type="button"
      className="agenda-meeting-portrait-btn"
      aria-label={`Abrir ficha de ${person.name}`}
      title={consultPersonality}
      onClick={event => {
        event.stopPropagation();
        onProfile(person.id);
      }}
    >
      <CharacterPortrait
        person={{ ...person, gender: institutionalGender(state.playerNationId, person) }}
      />
    </button>
  );

  const renderDay = (date: string) => {
    const parts = parseIsoDate(date);
    const weekday = WEEKDAYS_ES[getWeekdayIndex(date)];
    const isToday = date === currentDate;
    const daySecondaryMeetings = agenda.filter(
      event => event.meeting && event.date === date && ['proposed', 'cancelled'].includes(event.status)
    );
    const dayOtherEvents = events.filter(
      event =>
        !event.meeting &&
        !event.personalActivity &&
        event.date === date
    );
    const closedPersonalHere = events.filter(
      event =>
        event.personalActivity &&
        ((event.date === date && event.status === 'cancelled') ||
          (!!event.personalActivity.result &&
            (event.closedOn === date || (event.date === date && !event.closedOn))))
    );

    return (
      <section
        key={date}
        className={'agenda-book-day' + (isToday ? ' is-today' : '')}
        data-date={date}
      >
        <div className="agenda-day-top">
          <div className="agenda-day-ident">
            <span className="agenda-day-num">{parts.day}</span>
            <span className="agenda-day-name">{weekday}</span>
          </div>
          {isToday && <span className="agenda-day-today-tag">Hoy</span>}
        </div>

        <div className="agenda-day-body">
          {(['manana', 'tarde'] as const).map(slot => {
            const event = agenda.find(
              item =>
                item.date === date &&
                item.meeting?.slot === slot &&
                (item.status === 'pending' ||
                  item.status === 'active' ||
                  item.status === 'completed')
            );
            const person =
              event && state.civic.contacts.find(contact => contact.id === event.meeting?.personId);
            const activity = activityAtSlot(state, date, slot);
            const free = personalDraft ? !personalSlotProblem(state, personalDraft, date, slot, duration)
              : isMeetingSlotOpen(state, date, slot, draft?.replacesId, reservedDuration);
            const availability = requester && appointmentAvailabilityMessage(state, requester, date);
            const personalProblem =
              personalDraft && personalSlotProblem(state, personalDraft, date, slot, duration);
            const choosing =
              chosenSlot?.date === date &&
              chosenSlot.slot === slot &&
              Boolean(draft || personalDraft || drawer?.kind === 'slot-meeting');
            const isSelected =
              drawer?.kind === 'event' &&
              ((event && drawer.eventId === event.id) || (activity && drawer.eventId === activity.id));
            const isDueHere = Boolean(event && due?.id === event.id);
            const timeText = formatClockTime(MEETING_SLOTS[slot].minute);

            return (
              <div
                key={slot}
                className={
                  'agenda-book-slot' +
                  (choosing ? ' is-chosen' : '') +
                  (isSelected ? ' is-selected' : '') +
                  (isDueHere ? ' is-due' : '')
                }
                data-slot={slot}
              >
                {event && person ? (
                  <>
                    {renderCompactPortrait(person)}
                    <button
                      type="button"
                      className="agenda-meeting-main"
                      onClick={() => {
                        if (draft?.replacesId === event.id && free) {
                          setChosenSlot({ date, slot });
                          return;
                        }
                        setDrawer({ kind: 'event', eventId: event.id });
                      }}
                    >
                      <span className="agenda-meeting-line">
                        <span className="agenda-book-time">{timeText}</span>
                        <span className="agenda-meeting-name">{person.name}</span>
                      </span>
                      <span className="agenda-meeting-meta">
                        <span
                          className="agenda-meeting-org"
                          title={personAffiliationLabel(state, person)}
                        >
                          {personAffiliationLabel(state, person)}
                        </span>
                        <span className="agenda-meeting-sep" aria-hidden="true">·</span>
                        {event.meeting?.duration && <span>{event.meeting.duration} min ·</span>}
                        <span
                          className={
                            'agenda-vis-dot ' +
                            (event.meeting?.visibility === 'publica' ? 'is-publica' : 'is-discreta')
                          }
                        >
                          {event.meeting?.extraordinary
                            ? 'Extraordinaria'
                            : event.meeting?.visibility === 'publica'
                              ? 'Pública'
                              : 'Discreta'}
                        </span>
                        {event.status !== 'pending' && (
                          <span>· {meetingStatus[event.status]}</span>
                        )}
                      </span>
                    </button>
                    {isDueHere && (
                      <button
                        type="button"
                        className="agenda-due-cta"
                        onClick={() => onMeeting(event, 'begin')}
                      >
                        {event.status === 'active' ? 'Continuar' : 'Iniciar'}
                      </button>
                    )}
                  </>
                ) : activity ? (
                  <button
                    type="button"
                    className="agenda-activity-row"
                    onClick={() => setDrawer({ kind: 'event', eventId: activity.id })}
                  >
                    <span className="agenda-book-time">{timeText}</span>
                    <span className="agenda-activity-title">{activity.title}</span>
                  </button>
                ) : (free && availability || personalProblem) ? (
                  <span className="agenda-slot-muted" title={availability ?? personalProblem}>
                    <span className="agenda-book-time">
                      {MEETING_SLOTS[slot].label} {timeText}
                    </span>
                    <span>Sin disponibilidad</span>
                  </span>
                ) : free ? (
                  <button
                    type="button"
                    className="agenda-slot-free-btn"
                    aria-pressed={choosing}
                    aria-label={
                      (draft || personalDraft ? 'Elegir turno · ' : 'Solicitar cita · ') +
                      MEETING_SLOTS[slot].label +
                      ' del ' +
                      formatCalendarDateShort(date)
                    }
                    onClick={() => handleSelectFreeSlot({ date, slot })}
                  >
                    <span className="agenda-book-time">
                      {MEETING_SLOTS[slot].label} {timeText}
                    </span>
                    <span className="agenda-slot-free-label">
                      <Plus size={11} aria-hidden="true" />
                      {choosing ? 'Seleccionado' : 'Libre'}
                    </span>
                  </button>
                ) : (
                  <span className="agenda-slot-muted">
                    <span className="agenda-book-time">
                      {MEETING_SLOTS[slot].label} {timeText}
                    </span>
                    <span>Sin cita</span>
                  </span>
                )}
              </div>
            );
          })}

          {(daySecondaryMeetings.length > 0 ||
            dayOtherEvents.length > 0 ||
            closedPersonalHere.length > 0) && (
            <ul className="agenda-day-events">
              {daySecondaryMeetings.map(event => (
                <li key={event.id}>
                  <button
                    type="button"
                    className={
                      'agenda-event-chip' +
                      (event.status === 'proposed' ? ' is-proposal' : '') +
                      (drawer?.kind === 'event' && drawer.eventId === event.id ? ' is-selected' : '')
                    }
                    onClick={() => setDrawer({ kind: 'event', eventId: event.id })}
                  >
                    <span className="agenda-event-chip-title">{event.title}</span>
                    <span className="agenda-event-chip-kind">{meetingStatus[event.status]}</span>
                  </button>
                </li>
              ))}
              {closedPersonalHere.map(event => (
                <li key={event.id}>
                  <button
                    type="button"
                    className={
                      'agenda-event-chip' +
                      (drawer?.kind === 'event' && drawer.eventId === event.id ? ' is-selected' : '')
                    }
                    onClick={() => setDrawer({ kind: 'event', eventId: event.id })}
                  >
                    <span className="agenda-event-chip-title">{event.title}</span>
                    <span className="agenda-event-chip-kind">
                      {event.status === 'cancelled' ? 'Cancelada' : 'Completada'}
                    </span>
                  </button>
                </li>
              ))}
              {dayOtherEvents.map(event => (
                <li key={event.id}>
                  <button
                    type="button"
                    className={
                      'agenda-event-chip' +
                      (event.kind === 'elecciones' ? ' is-election' : '') +
                      (event.kind === 'votacion_ley' || event.kind === 'votacion_constitucional'
                        ? ' is-vote'
                        : '') +
                      (drawer?.kind === 'event' && drawer.eventId === event.id ? ' is-selected' : '')
                    }
                    onClick={() => setDrawer({ kind: 'event', eventId: event.id })}
                  >
                    <span className="agenda-event-chip-title">{event.title}</span>
                    <span className="agenda-event-chip-kind">{agendaKindLabel(event)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    );
  };

  return (
    <div className="agenda-book-backdrop" data-map-ui="true" onPointerDown={onClose}>
      <div
        ref={windowRef}
        className="agenda-book-shell"
        role="dialog"
        aria-modal="true"
        aria-labelledby="weekly-agenda-title"
        data-testid="agenda-pocket-book"
        onPointerDown={event => event.stopPropagation()}
        onWheel={event => event.stopPropagation()}
      >
        {/* Top bar: drag handle, week navigation, quick actions, close */}
        <header className="agenda-book-topbar" {...dragHandle}>
          <h2 id="weekly-agenda-title" className="agenda-book-title">
            <BookOpen size={15} aria-hidden="true" />
            Agenda presidencial
          </h2>

          <div className="agenda-book-nav">
            <button
              type="button"
              className="agenda-book-navbtn"
              aria-label="Semana anterior"
              onClick={() => setOffset(value => value - 1)}
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="agenda-book-navbtn"
              onClick={() => setOffset(0)}
            >
              Semana actual
            </button>
            <button
              type="button"
              className="agenda-book-navbtn"
              aria-label="Semana siguiente"
              onClick={() => setOffset(value => value + 1)}
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="agenda-book-navbtn"
              aria-pressed={drawer?.kind === 'slot-meeting'}
              onClick={() => {
                setReply(undefined);
                setVisibility(undefined);
                setDrawer({ kind: 'slot-meeting', slot: chosenSlot });
              }}
            >
              <UserPlus size={13} aria-hidden="true" />
              Nueva cita
            </button>
            <button
              type="button"
              className="agenda-book-navbtn"
              aria-pressed={drawer?.kind === 'reminder'}
              onClick={() => {
                setReply(undefined);
                setDrawer(prev => (prev?.kind === 'reminder' ? undefined : { kind: 'reminder' }));
              }}
            >
              <CalendarPlus size={13} aria-hidden="true" />
              Recordatorio
            </button>
            <button
              type="button"
              className="agenda-book-close"
              aria-label="Cerrar agenda"
              onClick={onClose}
            >
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="agenda-book-stage">
          {/* Open Two-Page Pocket Notebook */}
          <div className="agenda-book-cover" data-testid="agenda-book-cover">
            <div className="agenda-book-pages">
              {/* LEFT PAGE: Presidencia, Month Year, Mon–Thu */}
              <div className="agenda-book-page agenda-book-page-left" data-testid="agenda-page-left">
                <div className="agenda-page-head">
                  <div className="agenda-page-eyebrow">
                    <span>PRESIDENCIA</span>
                    <span>{formatCalendarDateShort(currentDate)}</span>
                  </div>
                  <h3 className="agenda-page-heading">
                    {headerMonth.month}
                    <span className="agenda-page-heading-year">{headerMonth.year}</span>
                  </h3>
                </div>

                <div className="agenda-page-days agenda-page-days-left">
                  {leftDays.map(renderDay)}
                </div>

                <div className="agenda-page-footer agenda-page-footer-left">
                  <button
                    type="button"
                    className="agenda-page-turn agenda-page-turn-prev"
                    data-testid="agenda-turn-prev"
                    aria-label="Pasar a la semana anterior"
                    title="Semana anterior"
                    onClick={() => setOffset(value => value - 1)}
                  >
                    <ChevronLeft size={14} className="agenda-page-turn-icon" aria-hidden="true" />
                    <span className="agenda-page-folio-num">{leftPageNum}</span>
                  </button>
                </div>
              </div>

              {/* RIGHT PAGE: Semana XX, range, Fri–Sun + Notas de la semana */}
              <div className="agenda-book-page agenda-book-page-right" data-testid="agenda-page-right">
                <div className="agenda-page-head">
                  <div className="agenda-page-eyebrow">
                    <span>SEMANA {String(weekNum).padStart(2, '0')}</span>
                  </div>
                  <h3 className="agenda-page-heading agenda-page-heading-range">
                    {weekRangeLabel}
                  </h3>
                </div>

                <div className="agenda-page-days agenda-page-days-right">
                  {rightDays.map(renderDay)}

                  <section className="agenda-notes-block" aria-label="Notas de la semana" data-testid="agenda-weekly-notes">
                    <div className="agenda-notes-head">
                      <h4 className="agenda-notes-title">Notas de la semana</h4>
                      <button
                        type="button"
                        className="agenda-notes-addbtn"
                        data-testid="agenda-add-note-btn"
                        onClick={openNoteCreate}
                      >
                        <Plus size={11} aria-hidden="true" />
                        Añadir nota
                      </button>
                    </div>

                    {weekNotes.length === 0 ? (
                      <p className="agenda-notes-empty">
                        Anota recordatorios personales para esta semana o activa un aviso para una fecha concreta.
                      </p>
                    ) : (
                      <ul className="agenda-notes-list">
                        {weekNotes.map(note => {
                          const hasReminder = Boolean(note.reminderDate);
                          return (
                            <li
                              key={note.id}
                              data-testid={`agenda-note-${note.id}`}
                              className={
                                'agenda-note-item' +
                                (note.done ? ' is-done' : '') +
                                (drawer?.kind === 'note' && drawer.noteId === note.id ? ' is-editing' : '')
                              }
                            >
                              <button
                                type="button"
                                className="agenda-note-check"
                                aria-pressed={note.done}
                                aria-label={
                                  note.done
                                    ? `Desmarcar nota: ${note.text}`
                                    : `Marcar nota como realizada: ${note.text}`
                                }
                                onClick={() => onToggleNoteDone(note.id)}
                              >
                                {note.done && <Check size={10} aria-hidden="true" />}
                              </button>

                              <button
                                type="button"
                                className="agenda-note-textbtn"
                                onClick={() => openNoteEdit(note)}
                              >
                                <span>{note.text}</span>
                                {hasReminder && (
                                  <span
                                    className="agenda-note-bell"
                                    title={`Aviso programado para ${formatCalendarDateShort(note.reminderDate!)}`}
                                  >
                                    <Bell size={10} aria-hidden="true" />
                                    {formatCalendarDateCompact(note.reminderDate!).slice(0, 10)}
                                  </span>
                                )}
                              </button>

                              <div className="agenda-note-actions">
                                {!note.done && (
                                  <button
                                    type="button"
                                    className="agenda-note-iconbtn"
                                    title="Pasar a la semana siguiente"
                                    aria-label={`Pasar nota a la semana siguiente: ${note.text}`}
                                    onClick={() => onMoveNoteNextWeek(note.id)}
                                  >
                                    <ArrowRight size={12} aria-hidden="true" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  className="agenda-note-iconbtn"
                                  title="Editar nota"
                                  aria-label={`Editar nota: ${note.text}`}
                                  onClick={() => openNoteEdit(note)}
                                >
                                  <Pencil size={11} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className="agenda-note-iconbtn"
                                  title="Eliminar nota"
                                  aria-label={`Eliminar nota: ${note.text}`}
                                  onClick={() => {
                                    onDeleteNote(note.id);
                                    if (drawer?.kind === 'note' && drawer.noteId === note.id) {
                                      setDrawer(undefined);
                                    }
                                  }}
                                >
                                  <Trash2 size={11} aria-hidden="true" />
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>
                </div>

                <div className="agenda-page-footer agenda-page-footer-right">
                  <button
                    type="button"
                    className="agenda-page-turn agenda-page-turn-next"
                    data-testid="agenda-turn-next"
                    aria-label="Pasar a la semana siguiente"
                    title="Semana siguiente"
                    onClick={() => setOffset(value => value + 1)}
                  >
                    <span className="agenda-page-folio-num">{rightPageNum}</span>
                    <ChevronRight size={14} className="agenda-page-turn-icon" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Subtle burgundy cloth bookmark ribbon */}
            <div className="agenda-book-ribbon" aria-hidden="true" />
          </div>

          {/* Contextual Side Panel */}
          {showDrawer && (
            <aside className="agenda-book-drawer" data-testid="agenda-contextual-drawer">
              <div className="agenda-drawer-head">
                <h3>
                  {drawer?.kind === 'note'
                    ? editingNote
                      ? 'Editar nota semanal'
                      : 'Nueva nota semanal'
                    : drawer?.kind === 'reminder'
                      ? 'Añadir recordatorio'
                      : drawer?.kind === 'event' && selectedEvent
                        ? selectedEvent.meeting
                          ? 'Detalle de la cita'
                          : agendaKindLabel(selectedEvent)
                        : personalDraft
                          ? 'Reservar tiempo personal'
                          : draft && requester
                            ? draft.replacesId
                              ? 'Reprogramar cita'
                              : prisonVisit
                                ? 'Solicitar visita'
                                : 'Solicitar reunión'
                            : drawer?.kind === 'slot-meeting'
                              ? 'Preparar reunión'
                              : 'Aviso de agenda'}
                </h3>
                {(drawer || (!draft && !personalDraft)) && (
                  <button
                    type="button"
                    className="agenda-drawer-close"
                    aria-label="Cerrar panel lateral"
                    onClick={() => {
                      setDrawer(undefined);
                      setReply(undefined);
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="agenda-drawer-body">
                {currentActivity && (
                  <div className="agenda-drawer-status">
                    <p>
                      <strong>En curso · {currentActivity.title}</strong>
                    </p>
                    <div className="agenda-drawer-actions">
                      <button
                        type="button"
                        className="agenda-btn-danger"
                        onClick={() => onRemoveEvent(currentActivity.id)}
                      >
                        Interrumpir actividad
                      </button>
                    </div>
                  </div>
                )}

                {reply && (
                  <div className="agenda-drawer-status" role="status">
                    <p>{reply.text}</p>
                    {proposal?.meeting && (
                      <div className="agenda-drawer-actions">
                        <span className="agenda-drawer-hint">
                          Te propone el {formatCalendarDateShort(proposal.date)}, {' '}
                          {formatClockTime(MEETING_SLOTS[proposal.meeting.slot].minute)} · {meetingDuration(proposal.meeting)} min
                        </span>
                        <button
                          type="button"
                          className="agenda-btn-primary"
                          disabled={!!counterOfferUnavailable(state, proposal)}
                          title={counterOfferUnavailable(state, proposal)}
                          onClick={() => {
                            if (!onAcceptProposal(proposal.id)) {
                              setReply({ text: 'Ya no se puede aceptar la alternativa. Consulta la agenda para solicitar un nuevo turno.' });
                              return;
                            }
                            onFinishDraft();
                            setOffset(Math.floor(daysBetween(monday, proposal.date) / 7));
                            setReply({ text: 'Cita confirmada.' });
                          }}
                        >
                          Aceptar alternativa
                        </button>
                        <button
                          type="button"
                          className="agenda-btn-secondary"
                          onClick={() => {
                            onRemoveEvent(proposal.id);
                            setReply(undefined);
                          }}
                        >
                          Rechazar alternativa
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Mode 1: Personal Activity Scheduling */}
                {!(drawer && drawer.kind !== 'slot-meeting') && personalDraft ? (
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={event => {
                      event.preventDefault();
                      if (!plan || !chosenSlot || problem) return;
                      const error = onSchedulePersonal(personalDraft, chosenSlot, duration);
                      setReply({ text: error ?? 'Actividad reservada en la agenda.' });
                      if (!error) onFinishPersonalDraft();
                    }}
                  >
                    <div className="agenda-drawer-slotbox">
                      <span className="agenda-drawer-slotbox-label">Actividad</span>
                      <div className="agenda-drawer-slotbox-val">
                        {plan?.title ?? 'Actividad no disponible'}
                      </div>
                    </div>

                    <div className="agenda-drawer-slotbox">
                      <span className="agenda-drawer-slotbox-label">Turno elegido</span>
                      <div className="agenda-drawer-slotbox-val">
                        {chosenSlot
                          ? `${formatCalendarDateCompact(chosenSlot.date)} · ${formatClockTime(MEETING_SLOTS[chosenSlot.slot].minute)}`
                          : 'Pulsa un turno libre en la agenda'}
                      </div>
                    </div>

                    {plan && (
                      <fieldset className="agenda-drawer-durations">
                        <legend>Duración</legend>
                        {plan.durations.map(minutes => (
                          <button
                            key={minutes}
                            type="button"
                            className="agenda-btn-secondary"
                            aria-pressed={minutes === duration}
                            onClick={() => setDuration(minutes)}
                          >
                            {wellbeingTimeLabel(minutes)}
                          </button>
                        ))}
                      </fieldset>
                    )}

                    {preview && personalDraft.kind !== 'reconocimiento' && (
                      <div className="agenda-drawer-forecast">
                        <Explain
                          title="Previsión de bienestar"
                          content={
                            <span className="tooltip-copy">
                              Eficacia disponible al inicio {personalPoints(preview.available * 100)} %.{' '}
                              {personalDraft.kind === 'propiedad'
                                ? 'Influyen la clase de bien y el tiempo efectivo.'
                                : `Influyen la duración, la competencia del médico (×${personalPoints(preview.competence)}) y tus niveles de salud y estrés.`}
                              {preview.emergency &&
                                ' La crisis reciente habilita una atención urgente aunque hayas recibido cuidados hace poco.'}{' '}
                              La previsión usa tus condiciones actuales.
                            </span>
                          }
                        >
                          <span>
                            Salud +{personalPoints(preview.health)} · Estrés −
                            {personalPoints(preview.stress)} puntos
                          </span>
                        </Explain>
                      </div>
                    )}

                    {problem && (
                      <p className="agenda-drawer-hint" role="status">
                        {problem}
                      </p>
                    )}

                    <div className="agenda-drawer-actions">
                      <button
                        type="submit"
                        className="agenda-btn-primary"
                        disabled={!plan || !chosenSlot || !!problem}
                      >
                        Reservar actividad
                      </button>
                      <button
                        type="button"
                        className="agenda-btn-secondary"
                        onClick={onFinishPersonalDraft}
                      >
                        Cancelar solicitud
                      </button>
                    </div>
                  </form>
                ) : !(drawer && drawer.kind !== 'slot-meeting') && draft && requester ? (
                  /* Mode 2: Meeting Request Draft (from Personality or returned from Picker) */
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={event => {
                      event.preventDefault();
                      if (!chosenSlot || !slotValid || !effectiveVisibility) return;
                      const result = onRequest(
                        draft.personId,
                        {
                          ...chosenSlot,
                          visibility: effectiveVisibility,
                          target: draft.target,
                          duration: reservedDuration,
                        },
                        draft.replacesId
                      );
                      setReply({
                        text: result.reply,
                        proposalId: result.status === 'counter' ? result.event?.id : undefined,
                      });
                      if (result.status === 'accepted') {
                        setOffset(Math.floor(daysBetween(monday, chosenSlot.date) / 7));
                        onFinishDraft();
                      }
                    }}
                  >
                    <div className="agenda-drawer-person">
                      <PersonalityPortraitButton
                        className="agenda-avatar"
                        person={requester}
                        state={state}
                        onOpen={onProfile}
                      />
                      <div className="agenda-drawer-person-info">
                        <button
                          type="button"
                          className="agenda-person-name-btn"
                          data-testid="agenda-draft-person-name"
                          title={consultPersonality}
                          aria-label={`Abrir ficha de ${requester.name}`}
                          onClick={() => onProfile(requester.id)}
                        >
                          {requester.name}
                        </button>
                        <small className="agenda-drawer-person-org">
                          {personAffiliationLabel(state, requester)}
                        </small>
                        <small>
                          {prisonVisit
                            ? 'Visita penitenciaria discreta'
                            : appointmentPost
                              ? `Nombramiento · ${appointmentPost}`
                              : draft.replacesId
                                ? 'Reprogramar cita'
                                : 'Nueva cita'}
                        </small>
                      </div>
                    </div>

                    <div className="agenda-drawer-slotbox">
                      <span className="agenda-drawer-slotbox-label">Turno elegido</span>
                      <div className="agenda-drawer-slotbox-val">
                        {chosenSlot
                          ? `${formatCalendarDateCompact(chosenSlot.date)} · ${MEETING_SLOTS[chosenSlot.slot].label} (${formatClockTime(MEETING_SLOTS[chosenSlot.slot].minute)})`
                          : 'Elige un turno libre en las páginas'}
                      </div>
                    </div>

                    {!prisonVisit && <fieldset className="agenda-vis-group agenda-duration" data-testid="meeting-duration-selector">
                      <legend className="agenda-vis-legend">Duración de la reunión</legend>
                      <div className="agenda-vis-cards">
                        {MEETING_DURATIONS.map(value => <button key={value} type="button" className="agenda-vis-card" aria-pressed={selectedDuration === value}
                          onClick={() => setSelectedDuration(value)}><strong>{MEETING_DURATION_NAMES[value]}</strong><span>{value} min</span></button>)}
                      </div>
                      <p className="agenda-drawer-hint">Cada minuto reservado da un punto para conversar o negociar.</p>
                    </fieldset>}

                    {!prisonVisit ? (
                      <VisibilitySelector value={visibility} onChange={setVisibility} />
                    ) : (
                      <p className="agenda-drawer-hint">
                        La visita dura 30 minutos y se celebra en privado.
                      </p>
                    )}

                    {!prisonVisit && !visibility && (
                      <p className="agenda-drawer-hint">
                        Selecciona si la reunión será discreta o pública antes de enviar la solicitud.
                      </p>
                    )}

                    {!chosenSlot && (
                      <p className="agenda-drawer-hint">
                        Pulsa cualquier turno libre en la agenda para asignar día y franja.
                      </p>
                    )}
                    {chosenSlot && !slotValid && <p className="agenda-drawer-hint">El turno elegido no admite esta reserva. Elige otro turno en la agenda.</p>}

                    <div className="agenda-drawer-actions">
                      <button
                        type="submit"
                        className="agenda-btn-primary"
                        data-testid="submit-meeting-request-btn"
                        disabled={!slotValid || !effectiveVisibility}
                      >
                        {prisonVisit ? 'Solicitar visita' : 'Solicitar cita'}
                      </button>
                      {!draft.replacesId && (
                        <button
                          type="button"
                          className="agenda-btn-secondary"
                          onClick={() => onPick(chosenSlot, draft.target, visibility)}
                        >
                          Cambiar personalidad
                        </button>
                      )}
                      <button
                        type="button"
                        className="agenda-btn-secondary"
                        onClick={() => {
                          onFinishDraft();
                          setReply(undefined);
                        }}
                      >
                        Cancelar solicitud
                      </button>
                    </div>
                  </form>
                ) : drawer?.kind === 'slot-meeting' ? (
                  /* Mode 3: Starting a Meeting from a Free Agenda Slot */
                  <div className="flex flex-col gap-3">
                    <div className="agenda-drawer-slotbox">
                      <span className="agenda-drawer-slotbox-label">Turno disponible</span>
                      <div className="agenda-drawer-slotbox-val">
                        {chosenSlot
                          ? `${formatCalendarDateCompact(chosenSlot.date)} · ${MEETING_SLOTS[chosenSlot.slot].label} (${formatClockTime(MEETING_SLOTS[chosenSlot.slot].minute)})`
                          : 'Pulsa un turno libre o elige interlocutor'}
                      </div>
                    </div>

                    <VisibilitySelector value={visibility} onChange={setVisibility} />

                    {!visibility && (
                      <p className="agenda-drawer-hint">
                        Elige primero si la reunión será discreta o pública; después selecciona la personalidad.
                      </p>
                    )}

                    <div className="agenda-drawer-actions">
                      <button
                        type="button"
                        className="agenda-btn-primary"
                        data-testid="choose-person-btn"
                        disabled={!visibility}
                        onClick={() => onPick(chosenSlot, undefined, visibility)}
                      >
                        <UserPlus size={14} aria-hidden="true" />
                        Elegir personalidad
                      </button>
                      <button
                        type="button"
                        className="agenda-btn-secondary"
                        onClick={() => setDrawer(undefined)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : drawer?.kind === 'note' ? (
                  /* Mode 4: Create / Edit Weekly Personal Note */
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={event => {
                      event.preventDefault();
                      const trimmed = noteText.trim();
                      if (!trimmed) return;
                      if (editingNote) {
                        onUpdateNote(editingNote.id, {
                          text: trimmed,
                          reminderDate: noteReminderDate || null,
                        });
                      } else {
                        onCreateNote({
                          weekStart: start,
                          text: trimmed,
                          reminderDate: noteReminderDate || undefined,
                        });
                      }
                      setDrawer(undefined);
                    }}
                  >
                    <label className="agenda-drawer-field">
                      Nota personal (Semana {String(weekNum).padStart(2, '0')})
                      <textarea
                        className="agenda-drawer-textarea"
                        data-testid="agenda-note-input"
                        required
                        maxLength={MAX_AGENDA_NOTE_LENGTH}
                        placeholder="Ej.: Revisar propuestas de Hacienda antes del pleno…"
                        value={noteText}
                        onChange={event => setNoteText(event.target.value)}
                      />
                    </label>

                    <label className="agenda-drawer-field">
                      Aviso automático en la agenda (opcional)
                      <select
                        className="agenda-drawer-select"
                        data-testid="agenda-note-reminder-select"
                        value={noteReminderDate}
                        onChange={event => setNoteReminderDate(event.target.value)}
                      >
                        <option value="">Sin aviso</option>
                        {week.map(dayIso => {
                          const future = dayIso > currentDate;
                          return (
                            <option key={dayIso} value={dayIso} disabled={!future}>
                              {WEEKDAYS_ES[getWeekdayIndex(dayIso)]} · {formatCalendarDateShort(dayIso)}
                              {!future ? ' (fecha pasada o actual)' : ''}
                            </option>
                          );
                        })}
                      </select>
                    </label>

                    <p className="agenda-drawer-hint">
                      Si activas un aviso para un día futuro, la agenda presidencial te avisará al llegar a esa fecha. No ocupa turno ni afecta a la simulación.
                    </p>

                    <div className="agenda-drawer-actions">
                      <button
                        type="submit"
                        className="agenda-btn-primary"
                        data-testid="agenda-note-save-btn"
                        disabled={!noteText.trim()}
                      >
                        {editingNote ? 'Guardar cambios' : 'Guardar nota'}
                      </button>
                      {editingNote && !editingNote.done && (
                        <button
                          type="button"
                          className="agenda-btn-secondary"
                          onClick={() => {
                            onMoveNoteNextWeek(editingNote.id);
                            setDrawer(undefined);
                          }}
                        >
                          <ArrowRight size={13} aria-hidden="true" />
                          Semana siguiente
                        </button>
                      )}
                      {editingNote && (
                        <button
                          type="button"
                          className="agenda-btn-danger"
                          onClick={() => {
                            onDeleteNote(editingNote.id);
                            setDrawer(undefined);
                          }}
                        >
                          Eliminar
                        </button>
                      )}
                      <button
                        type="button"
                        className="agenda-btn-secondary"
                        onClick={() => setDrawer(undefined)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : drawer?.kind === 'reminder' ? (
                  /* Mode 5: Ordinary Scheduled Event Reminder (preserves existing feature) */
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={event => {
                      event.preventDefault();
                      if (!reminderTitle.trim() || reminderDate <= currentDate) return;
                      onScheduleEvent({
                        date: reminderDate,
                        kind: reminderKind,
                        title: reminderTitle.trim(),
                        pauseOnReach: true,
                      });
                      setOffset(Math.floor(daysBetween(monday, reminderDate) / 7));
                      setReminderTitle('');
                      setDrawer(undefined);
                    }}
                  >
                    <label className="agenda-drawer-field">
                      Asunto
                      <input
                        className="agenda-drawer-input"
                        required
                        maxLength={100}
                        value={reminderTitle}
                        onChange={event => setReminderTitle(event.target.value)}
                      />
                    </label>
                    <label className="agenda-drawer-field">
                      Fecha
                      <input
                        type="date"
                        className="agenda-drawer-input"
                        required
                        min={addDays(currentDate, 1)}
                        value={reminderDate}
                        onChange={event => setReminderDate(event.target.value)}
                      />
                    </label>
                    <label className="agenda-drawer-field">
                      Tipo
                      <select
                        className="agenda-drawer-select"
                        value={reminderKind}
                        onChange={event =>
                          setReminderKind(event.target.value as typeof reminderKind)
                        }
                      >
                        <option value="evento">Compromiso</option>
                        <option value="cumbre">Cumbre</option>
                        <option value="votacion_ley">Recordatorio de pleno</option>
                      </select>
                    </label>
                    <div className="agenda-drawer-actions">
                      <button type="submit" className="agenda-btn-primary">
                        Añadir
                      </button>
                      <button
                        type="button"
                        className="agenda-btn-secondary"
                        onClick={() => setDrawer(undefined)}
                      >
                        Cancelar
                      </button>
                    </div>
                  </form>
                ) : selectedEvent ? (
                  /* Mode 6: Contextual Detail for Selected Meeting or Event */
                  <div className="flex flex-col gap-3">
                    {selectedEvent.meeting && selectedEventPerson && (() => {
                      const affiliation = personAffiliationLabel(state, selectedEventPerson);
                      const role =
                        institutionalOfficeTitle(state, selectedEventPerson) ??
                        contactRole(state.civic, selectedEventPerson);
                      return (
                        <div className="agenda-drawer-person">
                          <PersonalityPortraitButton
                            className="agenda-avatar"
                            person={selectedEventPerson}
                            state={state}
                            onOpen={onProfile}
                          />
                          <div className="agenda-drawer-person-info">
                            <button
                              type="button"
                              className="agenda-person-name-btn"
                              data-testid="agenda-detail-person-name"
                              title={consultPersonality}
                              aria-label={`Abrir ficha de ${selectedEventPerson.name}`}
                              onClick={() => onProfile(selectedEventPerson.id)}
                            >
                              {selectedEventPerson.name}
                            </button>
                            <small className="agenda-drawer-person-org">{affiliation}</small>
                            {role && role !== affiliation && <small>{role}</small>}
                          </div>
                        </div>
                      );
                    })()}

                    <div className="agenda-drawer-meta-list">
                      {!selectedEvent.meeting && (
                        <div className="agenda-drawer-meta-row">
                          <span>Asunto</span>
                          <strong>{selectedEvent.title}</strong>
                        </div>
                      )}
                      {selectedEvent.meeting && selectedEventPerson && (
                        <div className="agenda-drawer-meta-row">
                          <span>Organización</span>
                          <strong>{personAffiliationLabel(state, selectedEventPerson)}</strong>
                        </div>
                      )}
                      <div className="agenda-drawer-meta-row">
                        <span>Fecha</span>
                        <strong>{formatCalendarDateCompact(selectedEvent.date)}</strong>
                      </div>
                      {selectedEvent.meeting && (
                        <>
                          <div className="agenda-drawer-meta-row">
                            <span>Turno</span>
                            <strong>
                              {MEETING_SLOTS[selectedEvent.meeting.slot].label} ·{' '}
                              {formatClockTime(MEETING_SLOTS[selectedEvent.meeting.slot].minute)}
                            </strong>
                          </div>
                          <div className="agenda-drawer-meta-row">
                            <span>Carácter</span>
                            <strong>
                              {selectedEvent.meeting.extraordinary
                                ? 'Extraordinaria'
                                : selectedEvent.meeting.visibility === 'publica'
                                  ? 'Reunión pública'
                                  : 'Reunión discreta'}
                            </strong>
                          </div>
                          <div className="agenda-drawer-meta-row">
                            <span>Estado</span>
                            <strong>{meetingStatus[selectedEvent.status]}</strong>
                          </div>
                          {selectedEvent.meeting.duration && <div className="agenda-drawer-meta-row">
                            <span>Duración</span><strong>{selectedEvent.meeting.duration} min</strong>
                          </div>}
                        </>
                      )}
                      {selectedEvent.personalActivity && (
                        <>
                          <div className="agenda-drawer-meta-row">
                            <span>Franja</span>
                            <strong>
                              {formatClockTime(
                                MEETING_SLOTS[selectedEvent.personalActivity.slot].minute
                              )}{' '}
                              · {wellbeingTimeLabel(selectedEvent.personalActivity.duration)}
                            </strong>
                          </div>
                          {selectedEvent.personalActivity.result && (
                            <div className="agenda-drawer-forecast">
                              {wellbeingTimeLabel(selectedEvent.personalActivity.result.minutes)}{' '}
                              efectivos · Salud +
                              {personalPoints(selectedEvent.personalActivity.result.health)} ·
                              Estrés −{personalPoints(selectedEvent.personalActivity.result.stress)}{' '}
                              puntos
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {selectedEvent.notes && (
                      <p className="agenda-drawer-hint">{selectedEvent.notes}</p>
                    )}

                    <div className="agenda-drawer-actions">
                      {selectedEvent.meeting && selectedEventPerson && (
                        <>
                          {due?.id === selectedEvent.id && (
                            <button
                              type="button"
                              className="agenda-btn-primary"
                              onClick={() => onMeeting(selectedEvent, 'begin')}
                            >
                              {selectedEvent.status === 'active'
                                ? 'Continuar reunión'
                                : 'Iniciar reunión'}
                            </button>
                          )}
                          {selectedEvent.status === 'proposed' && (
                            <>
                              <button
                                type="button"
                                className="agenda-btn-primary"
                                disabled={!!counterOfferUnavailable(state, selectedEvent)}
                                title={counterOfferUnavailable(state, selectedEvent)}
                                onClick={() => {
                                  if (onAcceptProposal(selectedEvent.id)) {
                                    setDrawer(undefined);
                                    setReply({ text: 'Cita confirmada.' });
                                  } else {
                                    setReply({
                                      text: 'El turno o la cita original ya no están disponibles.',
                                    });
                                  }
                                }}
                              >
                                Aceptar alternativa
                              </button>
                              <button
                                type="button"
                                className="agenda-btn-danger"
                                onClick={() => {
                                  onRemoveEvent(selectedEvent.id);
                                  setDrawer(undefined);
                                }}
                              >
                                Rechazar alternativa
                              </button>
                            </>
                          )}
                          {selectedEvent.status === 'completed' && selectedEvent.meeting.session && <button type="button" className="agenda-btn-secondary"
                            onClick={() => onMeeting(selectedEvent, 'review')}>Leer conversación</button>}
                          {selectedEvent.status === 'pending' &&
                            !selectedEvent.meeting.extraordinary &&
                            due?.id !== selectedEvent.id && (
                              <button
                                type="button"
                                className="agenda-btn-secondary"
                                onClick={() => onMeeting(selectedEvent, 'move')}
                              >
                                Reprogramar
                              </button>
                            )}
                          {selectedEvent.status === 'pending' && (
                            <button
                              type="button"
                              className="agenda-btn-danger"
                              onClick={() => {
                                onRemoveEvent(selectedEvent.id);
                                setDrawer(undefined);
                              }}
                            >
                              Cancelar cita
                            </button>
                          )}
                          <button
                            type="button"
                            className="agenda-btn-secondary"
                            onClick={() => onProfile(selectedEventPerson.id)}
                          >
                            Ver ficha
                          </button>
                        </>
                      )}

                      {selectedEvent.personalActivity && selectedEvent.status === 'pending' && (
                        <button
                          type="button"
                          className="agenda-btn-danger"
                          onClick={() => {
                            onRemoveEvent(selectedEvent.id);
                            setDrawer(undefined);
                          }}
                        >
                          Cancelar actividad
                        </button>
                      )}

                      {selectedEvent.kind === 'votacion_ley' && selectedEvent.linkedEntityId && (
                        <button
                          type="button"
                          className="agenda-btn-primary"
                          onClick={onOpenLegislation}
                        >
                          Ver leyes
                        </button>
                      )}
                      {selectedEvent.kind === 'votacion_constitucional' &&
                        selectedEvent.linkedEntityId && (
                          <button
                            type="button"
                            className="agenda-btn-primary"
                            onClick={() => onOpenConstitution(selectedEvent.linkedEntityId!)}
                          >
                            Ver reforma
                          </button>
                        )}
                      {selectedEvent.judicialCaseId && (
                        <button
                          type="button"
                          className="agenda-btn-primary"
                          onClick={() => onOpenJudicialCase(selectedEvent.judicialCaseId!)}
                        >
                          Ver expediente
                        </button>
                      )}
                      {!selectedEvent.meeting &&
                        !selectedEvent.personalActivity &&
                        selectedEvent.id !== 'preview-election' &&
                        canCancelAgendaEvent(selectedEvent) && (
                          <button
                            type="button"
                            className="agenda-btn-danger"
                            onClick={() => {
                              onRemoveEvent(selectedEvent.id);
                              setDrawer(undefined);
                            }}
                          >
                            {selectedEvent.agendaNoteId ? 'Quitar aviso' : 'Quitar'}
                          </button>
                        )}
                    </div>
                  </div>
                ) : null}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
