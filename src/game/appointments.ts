import { addDays, daysBetween, getWeekdayIndex, isValidIsoDate } from './calendar';
import { contactReferences } from './affiliations';
import { personalPriority, randomDraw } from './characters';
import { ISSUES } from './civicData';
import { relationshipExplanation } from './opinions';
import { clamp } from './policies';
import { scheduleRepercussion } from './repercussions';
import { knownCustody } from './justice/cases/queries';
import type { AppointmentTarget, GameState, MeetingSlot, MeetingVisibility, PoliticalContact, ScheduledEvent } from './types';

export const MEETING_SLOTS = {
  manana: { minute: 9 * 60, label: 'Mañana' },
  tarde: { minute: 16 * 60, label: 'Tarde' },
} satisfies Record<MeetingSlot, { minute: number; label: string }>;

export interface MeetingRequest {
  date: string;
  slot: MeetingSlot;
  visibility: MeetingVisibility;
  reason?: string;
  target?: AppointmentTarget;
}

export interface AppointmentResponse {
  state: GameState;
  status: 'accepted' | 'counter' | 'declined';
  reply: string;
  event?: ScheduledEvent;
}

export function isAvailablePerson(person?: PoliticalContact): person is PoliticalContact {
  return !!person && !person.deceased && !person.retiredOn && !person.custodyCaseId;
}

export function isAvailableInterlocutor(state: GameState, person?: PoliticalContact): person is PoliticalContact {
  return isAvailablePerson(person) && person.id !== state.constitution.playerPersonId;
}

export function canRequestAppointmentWith(state: GameState, person?: PoliticalContact): person is PoliticalContact {
  if (!person || state.campaignEnd || person.deceased || person.id === state.constitution.playerPersonId) return false;
  const custody = knownCustody(state, person);
  return custody ? custody.kind !== 'provisional' : isAvailablePerson(person);
}

export function canAttendAppointment(state: GameState, event: ScheduledEvent, person?: PoliticalContact) {
  return !!event.meeting && canRequestAppointmentWith(state, person) && event.meeting.custodyCaseId === person.custodyCaseId;
}

export function isMeetingSlotOpen(state: GameState, date: string, slot: MeetingSlot, exceptId?: string): boolean {
  return isValidIsoDate(date) && Object.hasOwn(MEETING_SLOTS, slot)
    && (date > state.currentDate || date === state.currentDate && MEETING_SLOTS[slot].minute > state.minutesOfDay)
    && !state.agenda.some(event => event.id !== exceptId && event.date === date
      && event.meeting?.slot === slot && (event.status === 'pending' || event.status === 'active' || event.status === 'completed'));
}

export function firstMeetingSlot(state: GameState, startingDate = state.currentDate, exceptId?: string) {
  for (let day = 0; day < 28; day++) {
    const date = addDays(startingDate, day);
    for (const slot of ['manana', 'tarde'] as const) {
      if (isMeetingSlotOpen(state, date, slot, exceptId)) return { date, slot };
    }
  }
}

function addAppointment(state: GameState, person: PoliticalContact, request: MeetingRequest, status: 'proposed' | 'pending', replacesId?: string) {
  const number = state.civic.nextAppointmentNumber;
  const custodyCaseId = person.custodyCaseId;
  const event: ScheduledEvent = {
    id: `audiencia-${number}`, kind: 'reunion', title: `${custodyCaseId ? 'Visita penitenciaria a' : 'Reunión con'} ${person.name}`,
    date: request.date, notes: request.reason?.trim().slice(0, 180) || undefined, status, pauseOnReach: true,
    linkedEntityId: person.id, meeting: { personId: person.id, slot: request.slot, visibility: custodyCaseId ? 'discreta' : request.visibility,
      replacesId, target: custodyCaseId ? undefined : request.target, custodyCaseId },
  };
  const agenda = state.agenda.map(item => status === 'pending' && (item.id === replacesId || item.status === 'proposed' && item.meeting?.personId === person.id)
    ? { ...item, status: 'cancelled' as const, closedOn: state.currentDate } : item);
  return { event, state: { ...state, agenda: [...agenda, event], civic: { ...state.civic, nextAppointmentNumber: number + 1 } } };
}

export function requestAppointment(state: GameState, personId: string, request: MeetingRequest, replacesId?: string): AppointmentResponse {
  const decline = (reply: string): AppointmentResponse => ({ state, status: 'declined', reply });
  if (personId === state.constitution.playerPersonId) return decline('No puedes solicitar una reunión contigo mismo.');
  const person = state.civic.contacts.find(contact => contact.id === personId);
  if (state.phase !== 'playing' || !canRequestAppointmentWith(state, person) || person.custodyCaseId && request.target)
    return decline('Esta persona no está disponible para esta cita.');
  const custody = knownCustody(state, person);
  if (custody?.expectedEnd && request.date >= custody.expectedEnd) return decline('El turno queda fuera del periodo previsto de custodia.');
  if (replacesId && !state.agenda.some(event => event.id === replacesId && event.status === 'pending'
    && event.meeting?.personId === personId && !appointmentDue(state, event))) return decline('La cita original ya no se puede reprogramar.');
  if (!['publica', 'discreta'].includes(request.visibility)) return decline('Elige el carácter de la reunión.');
  if (!isMeetingSlotOpen(state, request.date, request.slot, replacesId)) return decline('El turno ya ha pasado o está ocupado.');
  if (state.agenda.some(event => event.id !== replacesId && event.meeting?.personId === personId
    && event.status === 'pending')) return decline('Ya tienes una cita pendiente con esta persona.');
  const relation = relationshipExplanation(state, person).value;
  const weekend = [0, 6].includes(getWeekdayIndex(request.date));
  const probability = clamp(73 + (relation - 50) * .8 + (person.trait === 'dialogo' ? 12 : 0)
    - (weekend && !person.familyRole ? 14 : 0) - (person.foreignOffice ? 10 : 0), 16, 99);
  const roll = randomDraw(state.civic.seed, `cita/${personId}/${request.date}/${request.slot}`);
  if (roll < probability) return { ...addAppointment(state, person, request, 'pending', replacesId), status: 'accepted',
    reply: custody ? 'El centro confirma el turno de visita.' : 'De acuerdo, reservaré ese turno.' };
  const alternative = firstMeetingSlot(state, addDays(request.date, 1));
  if (roll >= probability + 19 || !alternative || custody?.expectedEnd && alternative.date >= custody.expectedEnd) return decline(relation < 40
    ? 'Por el momento prefiero mantener la distancia.' : 'Mis compromisos no me permiten aceptar la reunión.');
  const priorOffer = state.agenda.find(event => event.status === 'proposed' && event.meeting?.personId === personId
    && event.meeting.replacesId === replacesId && event.date >= state.currentDate);
  if (priorOffer) return { state, event: priorOffer, status: 'counter', reply: 'Sigue disponible el turno que le propuse.' };
  return { ...addAppointment(state, person, { ...request, ...alternative }, 'proposed', replacesId),
    status: 'counter', reply: 'No puedo en ese turno. ¿Le viene bien esta otra fecha?' };
}

export function acceptCounterOffer(state: GameState, id: string): GameState {
  const event = state.agenda.find(item => item.id === id && item.status === 'proposed' && item.meeting);
  const meeting = event?.meeting;
  if (!event || !meeting || !isMeetingSlotOpen(state, event.date, meeting.slot) ||
      !canAttendAppointment(state, event, state.civic.contacts.find(person => person.id === meeting.personId))) return state;
  if (state.agenda.some(item => item.id !== meeting.replacesId && item.status === 'pending' && item.meeting?.personId === meeting.personId)) return state;
  if (meeting.replacesId && !state.agenda.some(item => item.id === meeting.replacesId && item.status === 'pending' && !appointmentDue(state, item))) return state;
  return { ...state, agenda: state.agenda.map(item => item.id === id ? { ...item, status: 'pending', meeting: { ...meeting, replacesId: undefined } }
    : item.id === meeting.replacesId ? { ...item, status: 'cancelled', closedOn: state.currentDate } : item) };
}

export function acceptMessageInvitation(state: GameState, messageId: string): GameState {
  const message = state.civic.messages.find(item => item.id === messageId);
  const invite = message?.invitation;
  if (!message || message.deleted || !invite || invite.appointmentId || !isMeetingSlotOpen(state, invite.date, invite.slot)
    || state.agenda.some(event => event.status === 'pending' && event.meeting?.personId === message.senderId)) return state;
  const person = state.civic.contacts.find(contact => contact.id === message.senderId);
  if (!isAvailableInterlocutor(state, person)) return state;
  const accepted = addAppointment(state, person, { ...invite, reason: message.title }, 'pending');
  return { ...accepted.state, civic: { ...accepted.state.civic, messages: state.civic.messages.map(item => item.id === messageId
    ? { ...item, read: true, invitation: { ...invite, appointmentId: accepted.event.id } } : item) } };
}

function appointmentDue(state: GameState, event: ScheduledEvent): boolean {
  return !!event.meeting && event.date === state.currentDate && MEETING_SLOTS[event.meeting.slot].minute <= state.minutesOfDay;
}

export function nextAppointment(state: GameState, throughMinute = state.minutesOfDay): ScheduledEvent | undefined {
  return state.agenda.filter(event => (event.status === 'pending' || event.status === 'active')
      && event.meeting && event.meeting.personId !== state.constitution.playerPersonId
      && event.date === state.currentDate && MEETING_SLOTS[event.meeting.slot].minute <= throughMinute
      && canAttendAppointment(state, event, state.civic.contacts.find(person => person.id === event.meeting!.personId)))
    .sort((a, b) => MEETING_SLOTS[a.meeting!.slot].minute - MEETING_SLOTS[b.meeting!.slot].minute)[0];
}

export function activeAppointment(state: GameState, personId: string): ScheduledEvent | undefined {
  if (personId === state.constitution.playerPersonId) return undefined;
  const person = state.civic.contacts.find(contact => contact.id === personId);
  return state.agenda.find(event => event.status === 'active' && event.meeting?.personId === personId && appointmentDue(state, event) && canAttendAppointment(state, event, person));
}

export function beginAppointment(state: GameState, id: string): GameState {
  const event = nextAppointment(state);
  if (state.phase !== 'playing' || event?.id !== id || event.status !== 'pending'
    || state.civic.plenary.queue.length || state.civic.plenary.result
    || !canAttendAppointment(state, event, state.civic.contacts.find(contact => contact.id === event.meeting?.personId))) return state;
  return { ...state, agenda: state.agenda.map(item => item.id === id ? { ...item, status: 'active' } : item) };
}

export function cancelAppointment(state: GameState, id: string): GameState {
  const event = state.agenda.find(item => item.id === id && item.meeting);
  if (!event || (event.status !== 'pending' && event.status !== 'proposed')) return state;
  const next = closeAppointment(state, id, 'cancelled');
  if (event.status !== 'pending' || event.meeting?.custodyCaseId || event.meeting?.visibility !== 'discreta' || daysBetween(state.currentDate, event.date) > 2) return next;
  const person = state.civic.contacts.find(contact => contact.id === event.meeting!.personId);
  if (!person || person.influence < 65 || randomDraw(state.civic.seed, `rumor-cancelacion/${id}`) >= 7) return next;
  const headline = `Circulan versiones sobre una posible cita con ${person.name}`;
  return scheduleRepercussion(next, {
    id: `rumor-${id}`, kind: 'reunion', title: headline, references: contactReferences(person),
    coverage: { headline, summary: 'Una redacción recoge versiones sobre la cita. No hay constancia pública de que se haya celebrado.',
      category: 'politica', always: true, certainty: 'rumor' },
  });
}

function closeAppointment(state: GameState, id: string, status: 'cancelled' | 'completed'): GameState {
  const dueEventsToday = state.dueEventsToday.filter(item => item.id !== id);
  return { ...state, dueEventsToday, stoppedEarlyForEvent: state.stoppedEarlyForEvent && dueEventsToday.length > 0,
    agenda: state.agenda.map(item => item.id === id ? { ...item, status, closedOn: state.currentDate } : item) };
}

export function cancelSelfAppointments(state: GameState): GameState {
  return cancelPersonAppointments(state, state.constitution.playerPersonId);
}

export function cancelPersonAppointments(state: GameState, personId: string): GameState {
  let next = state;
  for (const event of state.agenda) {
    if (event.meeting?.personId === personId
      && (event.status === 'pending' || event.status === 'proposed' || event.status === 'active')) {
      next = closeAppointment(next, event.id, 'cancelled');
    }
  }
  return next;
}

export function finishAppointment(state: GameState, id: string): GameState {
  const event = state.agenda.find(item => item.id === id && item.status === 'active');
  if (!event?.meeting || !appointmentDue(state, event)) return state;
  const next = closeAppointment(state, id, 'completed');
  if (event.meeting.custodyCaseId) return next;
  const person = state.civic.contacts.find(contact => contact.id === event.meeting!.personId);
  if (!person) return next;
  const exchanges = person.interactions.filter(entry => entry.meetingId === id);
  const sensitive = exchanges.some(entry => ['negociar', 'pedir', 'afiliar', 'nombrar', 'chantajear', 'sobornar'].includes(entry.action));
  const discreet = event.meeting.visibility === 'discreta';
  const risk = clamp(3 + person.influence * .09 + (100 - person.integrity) * .09 + (sensitive ? 12 : 0) + (person.foreignOffice ? 8 : 0), 3, 42);
  if (discreet ? randomDraw(state.civic.seed, `filtracion/${id}/${event.date}/${person.id}`) >= risk
    : person.influence < 55 || exchanges.length === 0 || !exchanges.some(entry => entry.success)) return next;
  const issue = personalPriority(next.civic, person);
  const headline = discreet ? `La prensa se hace eco de un posible encuentro con ${person.name}`
    : `El Gobierno se reúne con ${person.name}`;
  return scheduleRepercussion(next, {
    id: `cobertura-${id}`, kind: 'reunion', title: headline,
    references: [...contactReferences(person), { kind: 'issue', id: issue }],
    changes: [{ issue, attention: discreet ? 1.1 : .65, satisfaction: discreet ? -.35 : .65 }],
    coverage: { headline, category: 'politica', always: true, certainty: discreet ? 'rumor' : undefined,
      summary: discreet ? `Circula una versión sin confirmar sobre una conversación con ${person.name}. Las versiones sobre su contenido no están verificadas.`
        : `Presidencia confirma el encuentro con ${person.name}. Entre sus prioridades públicas figura «${ISSUES[issue]}».` },
  });
}
