import { useEffect, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, X } from 'lucide-react';
import { appointmentAvailabilityMessage, isMeetingSlotOpen, MEETING_SLOTS, nextAppointment, type AppointmentResponse, type MeetingRequest } from '../game/appointments';
import { addDays, agendaKindLabel, canCancelAgendaEvent, daysBetween, formatCalendarDateShort, formatClockTime, getWeekdayIndex, WEEKDAYS_ES } from '../game/calendar';
import { MINISTRIES } from '../game/ministries';
import type { AppointmentTarget, GameState, MeetingVisibility, ScheduledEvent, ScheduledEventKind } from '../game/types';
import { PersonalityPortraitButton } from './ContactPortrait';
import { appointmentPost as availablePost } from '../game/personnel';
import { useDraggableWindow } from './useDraggableWindow';
import { Explain } from './Explain';
import { personalPoints } from './PersonalWellbeing';
import { activityAtSlot, activityBenefit, activityDefinition, firstPersonalSlot, personalSlotProblem, wellbeingTimeLabel } from '../game/wellbeing/activities';
import type { PersonalActivitySubject } from '../game/wellbeing/activityTypes';
import { simulatedMinute } from '../game/wellbeing/saturation';
import './presidency.css';

export type AgendaSlot = Pick<MeetingRequest, 'date' | 'slot'>;

export interface AgendaDraft {
  personId: string;
  target?: AppointmentTarget;
  replacesId?: string;
  preferredSlot?: AgendaSlot;
  visibility?: MeetingVisibility;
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
  onPick: (slot?: AgendaSlot, target?: AppointmentTarget) => void;
  onRequest: (personId: string, request: MeetingRequest, replacesId?: string) => AppointmentResponse;
  onAcceptProposal: (id: string) => boolean;
  onFinishDraft: () => void;
  onSchedulePersonal: (subject: PersonalActivitySubject, slot: AgendaSlot, duration: number) => string | undefined;
  onFinishPersonalDraft: () => void;
  onMeeting: (event: ScheduledEvent, mode?: 'begin' | 'move') => void;
  onProfile: (id: string) => void;
  onScheduleEvent: (input: NewScheduledEventInput) => void;
  onRemoveEvent: (eventId: string) => void;
  onOpenLegislation: () => void;
  onOpenConstitution: (id: string) => void;
  onOpenJudicialCase: (id: string) => void;
  onClose: () => void;
}

const meetingStatus = {
  proposed: 'Alternativa propuesta', pending: 'Confirmada', active: 'En curso', completed: 'Celebrada', cancelled: 'Cancelada',
} satisfies Record<ScheduledEvent['status'], string>;

export function CalendarAgendaPanel({ state, draft, personalDraft, onPick, onRequest, onAcceptProposal, onFinishDraft, onSchedulePersonal,
  onFinishPersonalDraft, onMeeting, onProfile, onScheduleEvent, onRemoveEvent,
  onOpenLegislation, onOpenConstitution, onOpenJudicialCase, onClose }: Props) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const { currentDate, agenda } = state;
  const monday = addDays(currentDate, -((getWeekdayIndex(currentDate) + 6) % 7));
  const [offset, setOffset] = useState(0);
  const [chosenSlot, setChosenSlot] = useState<AgendaSlot>();
  const [duration, setDuration] = useState(0);
  const [visibility, setVisibility] = useState<MeetingVisibility>('discreta');
  const [reply, setReply] = useState<{ text: string; proposalId?: string }>();
  const [reminderTitle, setReminderTitle] = useState('');
  const [reminderDate, setReminderDate] = useState(addDays(currentDate, 1));
  const [reminderKind, setReminderKind] = useState<'evento' | 'cumbre' | 'votacion_ley'>('evento');
  const start = addDays(monday, offset * 7);
  const week = Array.from({ length: 7 }, (_, index) => addDays(start, index));
  const due = nextAppointment(state);
  const requester = draft && state.civic.contacts.find(contact => contact.id === draft.personId);
  const prisonVisit = !!requester?.custodyCaseId;
  const appointmentPost = draft?.target && (MINISTRIES.find(item => item.id === draft.target?.portfolioId)?.name
    ?? availablePost(state, draft.target.postId ?? '')?.role);
  const proposal = agenda.find(event => event.id === reply?.proposalId && event.status === 'proposed');
  const plan = personalDraft && activityDefinition(state, personalDraft);
  const problem = personalDraft && chosenSlot && personalSlotProblem(state, personalDraft, chosenSlot.date, chosenSlot.slot, duration);
  const preview = personalDraft && chosenSlot && !problem && activityBenefit(state, personalDraft,
    simulatedMinute(chosenSlot.date, MEETING_SLOTS[chosenSlot.slot].minute), duration);
  const currentActivity = agenda.find(event => event.personalActivity && event.status === 'active');
  const slotValid = chosenSlot && isMeetingSlotOpen(state, chosenSlot.date, chosenSlot.slot, draft?.replacesId)
    && (!requester || !appointmentAvailabilityMessage(state, requester, chosenSlot.date));
  useEffect(() => {
    if (!draft) return;
    setChosenSlot(draft.preferredSlot);
    setVisibility(draft.visibility ?? 'discreta');
    setReply(undefined);
  }, [draft]);
  useEffect(() => {
    if (!personalDraft) return;
    const firstDuration = activityDefinition(state, personalDraft)?.durations[0] ?? 0;
    const slot = firstDuration ? firstPersonalSlot(state, personalDraft, firstDuration) : undefined;
    setDuration(firstDuration);
    setChosenSlot(slot);
    if (slot) setOffset(Math.floor(daysBetween(monday, slot.date) / 7));
    setReply(undefined);
  }, [personalDraft]);
  const preferredDate = draft?.preferredSlot?.date;
  useEffect(() => {
    if (preferredDate) setOffset(Math.floor(daysBetween(monday, preferredDate) / 7));
  }, [monday, preferredDate]);
  const electionDate = state.politics.calledElectionDate ?? state.politics.nextScheduledElectionDate;
  const events: ScheduledEvent[] = !electionDate || agenda.some(event => event.kind === 'elecciones' && event.date === electionDate) ? agenda : [
    ...agenda, { id: 'preview-election', date: electionDate, kind: 'elecciones' as const,
      title: 'Elecciones generales', status: 'pending' as const, pauseOnReach: false },
  ];
  return <div className="agenda-backdrop" data-map-ui="true" onPointerDown={onClose}>
    <section ref={windowRef} className="civic weekly-agenda game-window-frame" role="dialog" aria-modal="true" aria-labelledby="weekly-agenda-title"
      onPointerDown={event => event.stopPropagation()} onWheel={event => event.stopPropagation()}>
      <header className="agenda-header" {...dragHandle}>
        <h2 id="weekly-agenda-title"><CalendarDays size={18} aria-hidden="true" /> Agenda presidencial</h2>
        <button type="button" className="map-control" aria-label="Cerrar agenda" onClick={onClose}><X size={18} /></button>
      </header>
      <div className="agenda-toolbar">
        <button type="button" className="civic-link" aria-label="Semana anterior" onClick={() => setOffset(offset - 1)}><ChevronLeft size={17} /></button>
        <strong>{formatCalendarDateShort(start)} – {formatCalendarDateShort(week[6])}</strong>
        <button type="button" className="civic-link" aria-label="Semana siguiente" onClick={() => setOffset(offset + 1)}><ChevronRight size={17} /></button>
        <button type="button" className="civic-link" onClick={() => setOffset(0)}>Semana actual</button>
      </div>
      {personalDraft ? <form className="agenda-request" onSubmit={event => {
        event.preventDefault();
        if (!plan || !chosenSlot || problem) return;
        const error = onSchedulePersonal(personalDraft, chosenSlot, duration);
        setReply({ text: error ?? 'Actividad reservada en la agenda.' });
        if (!error) onFinishPersonalDraft();
      }}>
        <div className="agenda-request-person"><div><strong>{plan?.title ?? 'Actividad no disponible'}</strong>
          <small>{chosenSlot ? `${formatCalendarDateShort(chosenSlot.date)} · ${formatClockTime(MEETING_SLOTS[chosenSlot.slot].minute)}` : 'Elige un turno libre'}</small>
        </div></div>
        {plan && <fieldset className="agenda-duration"><legend>Duración</legend>
          {plan.durations.map(minutes => <button key={minutes} type="button" className="civic-action" aria-pressed={minutes === duration}
            onClick={() => setDuration(minutes)}>{wellbeingTimeLabel(minutes)}</button>)}
        </fieldset>}
        <div className="agenda-request-actions">
          {preview && personalDraft.kind !== 'reconocimiento' && <Explain title="Previsión de bienestar" content={<span className="tooltip-copy">
            Eficacia disponible al inicio {personalPoints(preview.available * 100)} %. {personalDraft.kind === 'propiedad'
              ? 'Influyen la clase de bien y el tiempo efectivo.'
              : `Influyen la duración, la competencia del médico (×${personalPoints(preview.competence)}) y tus niveles de salud y estrés.`}
            {preview.emergency && ' La crisis reciente habilita una atención urgente aunque hayas recibido cuidados hace poco.'} La previsión usa tus condiciones actuales.
          </span>}><span>Salud +{personalPoints(preview.health)} · Estrés −{personalPoints(preview.stress)} puntos</span></Explain>}
          <button type="submit" className="civic-primary" disabled={!plan || !chosenSlot || !!problem}>Reservar actividad</button>
          <button type="button" className="civic-link" onClick={onFinishPersonalDraft}>Cancelar solicitud</button>
        </div>
        {problem && <p className="civic-muted" role="status">{problem}</p>}
      </form> : draft && requester ? <form className="agenda-request" onSubmit={event => {
        event.preventDefault();
        if (!chosenSlot || !slotValid) return;
        const result = onRequest(draft.personId, { ...chosenSlot, visibility: prisonVisit ? 'discreta' : visibility, target: draft.target }, draft.replacesId);
        setReply({ text: result.reply, proposalId: result.status === 'counter' ? result.event?.id : undefined });
        if (result.status === 'accepted') {
          setOffset(Math.floor(daysBetween(monday, chosenSlot.date) / 7));
          onFinishDraft();
        }
      }}>
        <div className="agenda-request-person">
          <PersonalityPortraitButton className="agenda-avatar" person={requester} state={state} onOpen={onProfile} />
          <div><strong>{requester.name}</strong>
            <small>{prisonVisit ? 'Visita penitenciaria discreta' : appointmentPost ? `Nombramiento · ${appointmentPost}` : draft.replacesId ? 'Reprogramar cita' : 'Nueva cita'}</small>
          </div>
        </div>
        {!prisonVisit && <fieldset className="agenda-visibility">
          <legend>Visibilidad</legend>
          <label><input type="radio" name="agenda-visibility" checked={visibility === 'discreta'} onChange={() => setVisibility('discreta')} /> Discreta</label>
          <label><input type="radio" name="agenda-visibility" checked={visibility === 'publica'} onChange={() => setVisibility('publica')} /> Pública</label>
        </fieldset>}
        <div className="agenda-request-actions">
          <span>{chosenSlot ? `${formatCalendarDateShort(chosenSlot.date)} · ${MEETING_SLOTS[chosenSlot.slot].label}` : 'Elige un turno libre'}</span>
          <button type="submit" className="civic-primary" disabled={!slotValid}>{prisonVisit ? 'Solicitar visita' : 'Solicitar cita'}</button>
          {!draft.replacesId && <button type="button" className="civic-link" onClick={() => onPick(chosenSlot, draft.target)}>Cambiar personalidad</button>}
          <button type="button" className="civic-link" onClick={() => { onFinishDraft(); setReply(undefined); }}>Cancelar solicitud</button>
        </div>
      </form> : <div className="agenda-choose-person">
        <button type="button" className="civic-link" onClick={() => onPick()}><Plus size={14} /> Elegir personalidad</button>
      </div>}
      {reply && <div className="agenda-response">
        <p role="status">{reply.text}</p>
        {proposal?.meeting && <div className="agenda-options">
          <span>Alternativa · {formatCalendarDateShort(proposal.date)} · {MEETING_SLOTS[proposal.meeting.slot].label}</span>
          <button type="button" className="civic-primary" disabled={!isMeetingSlotOpen(state, proposal.date, proposal.meeting.slot)}
            onClick={() => {
              if (!onAcceptProposal(proposal.id)) {
                setReply({ text: 'El turno o la cita original ya no están disponibles.' });
                return;
              }
              onFinishDraft();
              setOffset(Math.floor(daysBetween(monday, proposal.date) / 7));
              setReply({ text: 'Cita confirmada.' });
            }}>Aceptar alternativa</button>
          <button type="button" className="civic-link" onClick={() => { onRemoveEvent(proposal.id); setReply(undefined); }}>Rechazar alternativa</button>
        </div>}
      </div>}
      {currentActivity && <div className="agenda-options agenda-current-activity">
        <strong>En curso · {currentActivity.title}</strong>
        <button type="button" className="civic-link" onClick={() => onRemoveEvent(currentActivity.id)}>Interrumpir actividad</button>
      </div>}
      <div className="agenda-scroll game-window-scroll atlas-scroll">
        <div className="agenda-week">
          {week.map(date => <section key={date} className={'agenda-day' + (date === currentDate ? ' agenda-today' : '')}>
            <h3>{WEEKDAYS_ES[getWeekdayIndex(date)]}<small>{formatCalendarDateShort(date)}</small></h3>
            {(['manana', 'tarde'] as const).map(slot => {
              const event = agenda.find(item => item.date === date && item.meeting?.slot === slot
                && (item.status === 'pending' || item.status === 'active' || item.status === 'completed'));
              const person = event && state.civic.contacts.find(contact => contact.id === event.meeting?.personId);
              const free = isMeetingSlotOpen(state, date, slot, draft?.replacesId);
              const availability = requester && appointmentAvailabilityMessage(state, requester, date);
              const personalProblem = personalDraft && personalSlotProblem(state, personalDraft, date, slot, duration);
              const choosing = chosenSlot?.date === date && chosenSlot.slot === slot && !!(draft || personalDraft);
              const choose = () => draft || personalDraft ? setChosenSlot({ date, slot }) : onPick({ date, slot });
              return <div key={slot} className={'agenda-slot' + (choosing ? ' agenda-slot-chosen' : '')}>
                <div className="agenda-slot-time">{MEETING_SLOTS[slot].label} <time>{formatClockTime(MEETING_SLOTS[slot].minute)}</time></div>
                {event && person ? <>
                  <div className="agenda-person">
                    <PersonalityPortraitButton className="agenda-avatar" person={person} state={state} onOpen={onProfile} />
                    <strong>{person.name}</strong>
                  </div>
                  {event.notes && <span>{event.notes}</span>}
                  <small>{event.meeting?.extraordinary ? 'Extraordinaria' : event.meeting?.visibility === 'publica' ? 'Pública' : 'Discreta'} · {meetingStatus[event.status]}</small>
                  {due?.id === event.id ? <button className="civic-primary" type="button" onClick={() => onMeeting(event, 'begin')}>
                    {event.status === 'active' ? 'Continuar reunión' : 'Iniciar reunión'}
                  </button> : draft?.replacesId === event.id && free ? <button type="button" className="civic-link" aria-pressed={choosing} onClick={choose}>Usar este turno</button>
                    : event.status === 'pending' ? <div className="agenda-options">
                    {!event.meeting?.extraordinary && <button className="civic-link" type="button" onClick={() => onMeeting(event, 'move')}>Reprogramar</button>}
                    <button className="civic-link" type="button" onClick={() => onRemoveEvent(event.id)}>Cancelar</button>
                  </div> : null}
                </> : activityAtSlot(state, date, slot) ? <span className="civic-muted">Tiempo personal reservado</span>
                  : free && (availability || personalProblem) ? <span className="civic-muted" title={availability ?? personalProblem}>Sin disponibilidad</span>
                  : free ? <button className="civic-link agenda-free" type="button" aria-pressed={draft || personalDraft ? choosing : undefined}
                  aria-label={(draft || personalDraft ? 'Elegir turno · ' : 'Solicitar cita · ') + MEETING_SLOTS[slot].label + ' del ' + formatCalendarDateShort(date)}
                  onClick={choose}><Plus size={14} /> {choosing ? 'Seleccionado' : 'Libre'}</button>
                  : <span className="civic-muted">Sin cita</span>}
              </div>;
            })}
            <ul className="agenda-world">
              {agenda.filter(event => event.meeting && event.date === date && ['proposed', 'cancelled'].includes(event.status)).map(event => (
                <li key={event.id}><button className="civic-link" type="button" onClick={() => onMeeting(event)}>{event.title}</button><small>{meetingStatus[event.status]}</small></li>
              ))}
              {events.filter(event => !event.meeting && (event.date === date || !!event.personalActivity?.result
                && event.closedOn === date && event.date < week[0])).map(event => (
                <li key={event.id}>
                  <strong>{event.title}</strong><small>{agendaKindLabel(event)}</small>
                  {event.personalActivity && <div className="agenda-activity-status">
                    <span>{formatClockTime(MEETING_SLOTS[event.personalActivity.slot].minute)} · {wellbeingTimeLabel(event.personalActivity.duration)} previstos</span>
                    {event.status === 'pending' && <small>{event.notes}</small>}
                    {event.status === 'cancelled' && <small>{event.notes ?? 'Actividad cancelada.'}</small>}
                    {event.personalActivity.result && <small>
                      {wellbeingTimeLabel(event.personalActivity.result.minutes)} efectivos · Salud +{personalPoints(event.personalActivity.result.health)} · Estrés −{personalPoints(event.personalActivity.result.stress)} puntos
                    </small>}
                    {event.status === 'pending' && <button className="civic-link" type="button" onClick={() => onRemoveEvent(event.id)}>Cancelar actividad</button>}
                  </div>}
                  {event.kind === 'votacion_ley' && event.linkedEntityId && <button className="civic-link" type="button" onClick={onOpenLegislation}>Ver leyes</button>}
                  {event.kind === 'votacion_constitucional' && event.linkedEntityId && <button className="civic-link" type="button" onClick={() => onOpenConstitution(event.linkedEntityId!)}>Ver reforma</button>}
                  {event.judicialCaseId && <button className="civic-link" type="button" onClick={() => onOpenJudicialCase(event.judicialCaseId!)}>Ver expediente</button>}
                  {!event.personalActivity && event.id !== 'preview-election' && canCancelAgendaEvent(event) && <button className="civic-link" type="button" onClick={() => onRemoveEvent(event.id)}>Quitar</button>}
                </li>
              ))}
            </ul>
          </section>)}
        </div>
      </div>
      <details className="agenda-reminder">
        <summary>Añadir recordatorio</summary>
        <form onSubmit={event => {
          event.preventDefault();
          if (!reminderTitle.trim() || reminderDate <= currentDate) return;
          onScheduleEvent({ date: reminderDate, kind: reminderKind, title: reminderTitle.trim(), pauseOnReach: true });
          setOffset(Math.floor(daysBetween(monday, reminderDate) / 7));
          setReminderTitle('');
        }}>
          <label className="measure-field">Asunto<input className="civic-select" required value={reminderTitle} maxLength={100} onChange={event => setReminderTitle(event.target.value)} /></label>
          <label className="measure-field">Fecha<input type="date" className="civic-select" required min={addDays(currentDate, 1)} value={reminderDate} onChange={event => setReminderDate(event.target.value)} /></label>
          <label className="measure-field">Tipo<select className="civic-select" value={reminderKind} onChange={event => setReminderKind(event.target.value as typeof reminderKind)}>
            <option value="evento">Compromiso</option><option value="cumbre">Cumbre</option><option value="votacion_ley">Recordatorio de pleno</option>
          </select></label>
          <button type="submit" className="civic-primary">Añadir</button>
        </form>
      </details>
    </section>
  </div>;
}
