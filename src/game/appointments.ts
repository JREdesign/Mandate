import { addDays, daysBetween, getWeekdayIndex, isValidIsoDate, MEETING_SLOTS } from './calendar';
import { contactReferences } from './affiliations';
import { personalPriority, randomDraw } from './characters';
import { ISSUES } from './civicData';
import { relationshipExplanation } from './opinions';
import { clamp } from './policies';
import { scheduleRepercussion } from './repercussions';
import { relationshipKey, relationshipOwner, sameRelationship } from './relationships';
import { knownCustody } from './justice/cases/queries';
import { pendingCriticalNotice } from './interruptions';
import { closeNegotiation } from './proposals/model';
import { activityAtSlot } from './wellbeing/activities';
import type { AppointmentTarget, ExtraordinaryMeeting, GameState, MeetingSlot, MeetingVisibility, PoliticalContact, PrivateMessage, ScheduledEvent } from './types';

export { MEETING_SLOTS } from './calendar';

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
  const meeting = event.meeting;
  if (!meeting || !canRequestAppointmentWith(state, person) || meeting.custodyCaseId !== person.custodyCaseId) return false;
  if (event.status === 'active' || meeting.custodyCaseId) return true;
  if (meeting.owner && !sameRelationship(meeting.owner, relationshipOwner(state.civic, person))) return false;
  return meeting.extraordinary ? extraordinaryMeetingApplies(state, meeting.extraordinary, event.date, person.id)
    : event.date >= appointmentAvailableOn(state, person);
}

export function extraordinaryMeetingApplies(state: GameState, context: ExtraordinaryMeeting, date: string, personId: string) {
  const incident = state.interior?.incident;
  return !!incident && incident.id === context.incidentId && context.topicId === 'emergencias'
    && incident.endsOn > date && state.civic.cabinet.interior === personId;
}

export function appointmentAvailableOn(state: GameState, person: PoliticalContact) {
  let date = state.currentDate;
  if (person.custodyCaseId) return date;
  const owner = relationshipOwner(state.civic, person);
  for (const event of state.agenda) {
    if (event.status !== 'completed' || !event.meeting?.availableOn || event.meeting.availableOn <= date) continue;
    if (event.meeting.personId === person.id || event.meeting.owner && sameRelationship(event.meeting.owner, owner)) date = event.meeting.availableOn;
  }
  return date;
}

export function appointmentAvailabilityMessage(state: GameState, person: PoliticalContact, date = state.currentDate) {
  if (date >= appointmentAvailableOn(state, person)) return undefined;
  const owner = relationshipOwner(state.civic, person);
  return owner.kind === 'person' ? 'Te has reunido con esta persona hace poco. Elige un turno más adelante.'
    : 'Ya te has reunido recientemente con un representante de esta entidad. Elige un turno más adelante.';
}

function conflictsWithAppointment(state: GameState, person: PoliticalContact, exceptId?: string, extraordinary?: ExtraordinaryMeeting) {
  const owner = relationshipOwner(state.civic, person);
  return state.agenda.some(event => event.id !== exceptId && event.meeting && ['pending', 'active'].includes(event.status)
    && (event.meeting.personId === person.id || event.meeting.owner && sameRelationship(event.meeting.owner, owner))
    && (extraordinary ? event.meeting.extraordinary?.incidentId === extraordinary.incidentId : !event.meeting.extraordinary));
}

export function isMeetingSlotOpen(state: GameState, date: string, slot: MeetingSlot, exceptId?: string): boolean {
  return isValidIsoDate(date) && Object.hasOwn(MEETING_SLOTS, slot)
    && (date > state.currentDate || date === state.currentDate && MEETING_SLOTS[slot].minute > state.minutesOfDay)
    && !activityAtSlot(state, date, slot)
    && !state.agenda.some(event => event.id !== exceptId && event.date === date
      && event.meeting?.slot === slot && (event.status === 'pending' || event.status === 'active' || event.status === 'completed'));
}

export function firstMeetingSlot(state: GameState, startingDate = state.currentDate, exceptId?: string, person?: PoliticalContact) {
  const availableOn = person && appointmentAvailableOn(state, person);
  if (availableOn && availableOn > startingDate) startingDate = availableOn;
  for (let day = 0; day < 28; day++) {
    const date = addDays(startingDate, day);
    for (const slot of ['manana', 'tarde'] as const) {
      if (isMeetingSlotOpen(state, date, slot, exceptId)) return { date, slot };
    }
  }
}

function addAppointment(state: GameState, person: PoliticalContact, request: MeetingRequest, status: 'proposed' | 'pending', replacesId?: string, extraordinary?: ExtraordinaryMeeting) {
  const number = state.civic.nextAppointmentNumber;
  const custodyCaseId = person.custodyCaseId;
  const event: ScheduledEvent = {
    id: `audiencia-${number}`, kind: 'reunion', title: `${custodyCaseId ? 'Visita penitenciaria a' : 'Reunión con'} ${person.name}`,
    date: request.date, notes: request.reason?.trim().slice(0, 180) || undefined, status, pauseOnReach: true,
    linkedEntityId: person.id, meeting: { personId: person.id, slot: request.slot, visibility: custodyCaseId ? 'discreta' : request.visibility,
      replacesId, target: custodyCaseId ? undefined : request.target, custodyCaseId, owner: relationshipOwner(state.civic, person), extraordinary },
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
    && event.meeting?.personId === personId && !event.meeting.extraordinary && !appointmentDue(state, event))) return decline('La cita original ya no se puede reprogramar.');
  if (!['publica', 'discreta'].includes(request.visibility)) return decline('Elige el carácter de la reunión.');
  if (!isMeetingSlotOpen(state, request.date, request.slot, replacesId)) return decline('El turno ya ha pasado o está ocupado.');
  const availability = appointmentAvailabilityMessage(state, person, request.date);
  if (availability) return decline(availability);
  if (conflictsWithAppointment(state, person, replacesId)) return decline('Ya tienes una cita ordinaria con esta persona o entidad.');
  const relation = relationshipExplanation(state, person).value;
  const weekend = [0, 6].includes(getWeekdayIndex(request.date));
  const probability = clamp(73 + (relation - 50) * .8 + (person.trait === 'dialogo' ? 12 : 0)
    - (weekend && !person.familyRole ? 14 : 0) - (person.foreignOffice ? 10 : 0), 16, 99);
  const roll = randomDraw(state.civic.seed, `cita/${personId}/${request.date}/${request.slot}`);
  if (roll < probability) return { ...addAppointment(state, person, request, 'pending', replacesId), status: 'accepted',
    reply: custody ? 'El centro confirma el turno de visita.' : 'De acuerdo, reservaré ese turno.' };
  const alternative = firstMeetingSlot(state, addDays(request.date, 1), replacesId, person);
  if (roll >= probability + 19 || !alternative || custody?.expectedEnd && alternative.date >= custody.expectedEnd) return decline(relation < 40
    ? 'Esta personalidad ha declinado la solicitud y prefiere mantener la distancia.' : 'Esta personalidad ha declinado la solicitud de reunión.');
  const priorOffer = state.agenda.find(event => event.status === 'proposed' && event.meeting?.personId === personId
    && event.meeting.replacesId === replacesId && event.date >= state.currentDate);
  if (priorOffer) return { state, event: priorOffer, status: 'counter', reply: 'Sigue disponible el turno que le propuse.' };
  return { ...addAppointment(state, person, { ...request, ...alternative }, 'proposed', replacesId),
    status: 'counter', reply: 'No puedo en ese turno. ¿Le viene bien esta otra fecha?' };
}

export function acceptCounterOffer(state: GameState, id: string): GameState {
  const event = state.agenda.find(item => item.id === id && item.status === 'proposed' && item.meeting);
  const meeting = event?.meeting;
  const person = state.civic.contacts.find(contact => contact.id === meeting?.personId);
  if (!event || !meeting || !isMeetingSlotOpen(state, event.date, meeting.slot) ||
      !person || !canAttendAppointment(state, event, person)) return state;
  if (conflictsWithAppointment(state, person, meeting.replacesId)) return state;
  if (meeting.replacesId && !state.agenda.some(item => item.id === meeting.replacesId && item.status === 'pending' && !appointmentDue(state, item))) return state;
  return { ...state, agenda: state.agenda.map(item => item.id === id ? { ...item, status: 'pending', meeting: { ...meeting, replacesId: undefined } }
    : item.id === meeting.replacesId ? { ...item, status: 'cancelled', closedOn: state.currentDate } : item) };
}

export function invitationUnavailable(state: GameState, message: PrivateMessage) {
  const invite = message.invitation;
  if (message.deleted || !invite || invite.appointmentId) return 'La invitación ya no está disponible.';
  const person = state.civic.contacts.find(contact => contact.id === message.senderId);
  if (!isAvailableInterlocutor(state, person)) return 'La personalidad no puede asistir a la reunión.';
  if (!isMeetingSlotOpen(state, invite.date, invite.slot)) return 'El turno de la invitación ha pasado o está ocupado.';
  if (conflictsWithAppointment(state, person, undefined, invite.extraordinary)) return 'Ya hay una cita confirmada para esta persona o entidad.';
  if (invite.extraordinary) return extraordinaryMeetingApplies(state, invite.extraordinary, invite.date, person.id)
    ? undefined : 'La situación que justificaba la convocatoria extraordinaria ha cambiado.';
  return appointmentAvailabilityMessage(state, person, invite.date);
}

export function acceptMessageInvitation(state: GameState, messageId: string): GameState {
  const message = state.civic.messages.find(item => item.id === messageId);
  if (!message?.invitation || invitationUnavailable(state, message)) return state;
  const invite = message.invitation;
  const person = state.civic.contacts.find(contact => contact.id === message.senderId)!;
  const accepted = addAppointment(state, person, { ...invite, reason: message.title }, 'pending', undefined, invite.extraordinary);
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
  if (state.phase !== 'playing' || event?.id !== id || event.status !== 'pending' || pendingCriticalNotice(state)
    || state.civic.plenary.queue.length || state.civic.plenary.result
    || !canAttendAppointment(state, event, state.civic.contacts.find(contact => contact.id === event.meeting?.personId))) return state;
  const active = { ...event, status: 'active' as const };
  const notices = state.dueEventsToday.some(item => item.id === id)
    ? state.dueEventsToday.map(item => item.id === id ? active : item) : [...state.dueEventsToday, active];
  return { ...state, agenda: state.agenda.map(item => item.id === id ? active : item), dueEventsToday: notices, stoppedEarlyForEvent: true };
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
  return closeNegotiation({ ...state, dueEventsToday, stoppedEarlyForEvent: state.stoppedEarlyForEvent && dueEventsToday.length > 0,
    agenda: state.agenda.map(item => item.id === id ? { ...item, status, closedOn: state.currentDate } : item) }, id);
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
  let next = closeAppointment(state, id, 'completed');
  if (event.meeting.custodyCaseId) return next;
  const person = state.civic.contacts.find(contact => contact.id === event.meeting!.personId);
  if (!person) return next;
  if (!event.meeting.extraordinary) {
    const owner = event.meeting.owner ?? relationshipOwner(state.civic, person);
    const [min, max] = person.foreignOffice || person.nationId && person.nationId !== state.playerNationId ? [30, 40]
      : owner.kind === 'person' && (person.familyRole || ['familia', 'ministro', 'asesor'].includes(person.kind)) ? [1, 3] : [15, 20];
    const availableOn = addDays(state.currentDate, min + randomDraw(state.civic.seed, `disponibilidad/${id}/${relationshipKey(owner)}`, max - min + 1));
    next = { ...next, agenda: next.agenda.map(row => row.id === id ? { ...row, meeting: { ...row.meeting!, owner, availableOn } } : row) };
  }
  const exchanges = person.interactions.filter(entry => entry.meetingId === id);
  const support = exchanges.some(entry => entry.success);
  const sensitive = exchanges.some(entry => ['negociar', 'pedir', 'afiliar', 'nombrar', 'chantajear', 'sobornar'].includes(entry.action));
  const discreet = event.meeting.visibility === 'discreta';
  const risk = clamp(3 + person.influence * .09 + (100 - person.integrity) * .09 + (sensitive ? 12 : 0) + (person.foreignOffice ? 8 : 0), 3, 42);
  if (discreet ? randomDraw(state.civic.seed, `filtracion/${id}/${event.date}/${person.id}`) >= risk
    : person.influence < 55 || exchanges.length === 0) return next;
  const issue = personalPriority(next.civic, person);
  const headline = discreet ? `La prensa se hace eco de un posible encuentro con ${person.name}`
    : `El Gobierno se reúne con ${person.name}`;
  return scheduleRepercussion(next, {
    id: `cobertura-${id}`, kind: 'reunion', title: headline,
    references: [...contactReferences(person), { kind: 'issue', id: issue }],
    changes: [{ issue, attention: discreet ? 1.1 : .65, satisfaction: discreet ? -.35 : support ? .65 : 0 }],
    coverage: { headline, category: 'politica', always: true, certainty: discreet ? 'rumor' : undefined,
      summary: discreet ? `Circula una versión sin confirmar sobre una conversación con ${person.name}. Las versiones sobre su contenido no están verificadas.`
        : `Presidencia confirma el encuentro con ${person.name}. Entre sus prioridades públicas figura «${ISSUES[issue]}».` },
  });
}
