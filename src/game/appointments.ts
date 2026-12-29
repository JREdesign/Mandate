import { addDays, daysBetween, getWeekdayIndex, isValidIsoDate, MEETING_SLOTS } from './calendar';
import { contactReferences } from './affiliations';
import { personalPriority, randomDraw } from './characters';
import { ISSUES } from './civicData';
import { meetingFarewell, meetingGreeting } from './conversationCatalog';
import { canExerciseExecutive } from './constitution/rules';
import { bilateralRelation } from './diplomacy/relations';
import { outreachStrength } from './diplomacy/service';
import { foreignExecutive } from './foreignLeaders';
import { relationshipExplanation } from './opinions';
import { clamp } from './policies';
import { scheduleRepercussion } from './repercussions';
import { relationshipKey, relationshipOwner, sameRelationship } from './relationships';
import { knownCustody } from './justice/cases/queries';
import { pendingCriticalNotice } from './interruptions';
import { closeNegotiation } from './proposals/model';
import { activityAtSlot } from './wellbeing/activities';
import { simulatedMinute } from './wellbeing/saturation';
import { meetingDuration, meetingTurns, validMeetingDuration, type MeetingDuration } from './meetingSession';
import type { AppointmentTarget, ExtraordinaryMeeting, GameState, MeetingSlot, MeetingVisibility, NewsReference, PoliticalContact, PrivateMessage, ScheduledEvent } from './types';

export { MEETING_SLOTS } from './calendar';

export interface MeetingRequest {
  date: string;
  slot: MeetingSlot;
  visibility: MeetingVisibility;
  reason?: string;
  target?: AppointmentTarget;
  duration?: MeetingDuration;
  foreignOffer?: NonNullable<ScheduledEvent['meeting']>['foreignOffer'];
  diplomaticPartner?: string;
  tradeIntent?: NonNullable<ScheduledEvent['meeting']>['tradeIntent'];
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

export function isMeetingSlotOpen(state: GameState, date: string, slot: MeetingSlot, exceptId?: string, duration: MeetingDuration = 60): boolean {
  return isValidIsoDate(date) && Object.hasOwn(MEETING_SLOTS, slot)
    && (date > state.currentDate || date === state.currentDate && MEETING_SLOTS[slot].minute > state.minutesOfDay)
    && !activityAtSlot(state, date, slot, duration)
    && !state.agenda.some(event => {
      if (event.id === exceptId || !event.meeting || !['pending', 'active', 'completed'].includes(event.status)) return false;
      const start = simulatedMinute(date, MEETING_SLOTS[slot].minute);
      const other = event.meeting.session?.start ?? simulatedMinute(event.date, MEETING_SLOTS[event.meeting.slot].minute);
      return other < start + duration && start < other + meetingDuration(event.meeting);
    });
}

export function firstMeetingSlot(state: GameState, startingDate = state.currentDate, exceptId?: string, person?: PoliticalContact, duration: MeetingDuration = 60) {
  const availableOn = person && appointmentAvailableOn(state, person);
  if (availableOn && availableOn > startingDate) startingDate = availableOn;
  for (let day = 0; day < 28; day++) {
    const date = addDays(startingDate, day);
    for (const slot of ['manana', 'tarde'] as const) {
      if (isMeetingSlotOpen(state, date, slot, exceptId, duration)) return { date, slot };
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
      replacesId, target: custodyCaseId ? undefined : request.target, custodyCaseId, owner: relationshipOwner(state.civic, person), extraordinary,
      ...(request.foreignOffer && { foreignOffer: request.foreignOffer }),
      ...(request.diplomaticPartner && { diplomaticPartner: request.diplomaticPartner }),
      ...(request.tradeIntent && { tradeIntent: request.tradeIntent }),
      duration: custodyCaseId || extraordinary ? 30 : meetingDuration(request) },
  };
  const agenda = state.agenda.map(item => status === 'pending' && (item.id === replacesId || item.status === 'proposed' && item.meeting
    && (item.meeting.personId === person.id || item.meeting.owner && sameRelationship(item.meeting.owner, event.meeting!.owner!)))
    ? { ...item, status: 'cancelled' as const, closedOn: state.currentDate } : item);
  return { event, state: { ...state, agenda: [...agenda, event], civic: { ...state.civic, nextAppointmentNumber: number + 1 } } };
}

export function suggestedMeetingDuration(state: GameState, person: PoliticalContact, importance = state.civic.attention[personalPriority(state.civic, person)]): MeetingDuration {
  const personal = relationshipExplanation(state, person, { kind: 'person', id: person.id }).value;
  if (importance >= 83 || personal >= 76 && (person.familyRole || person.trait === 'dialogo')) return 90;
  return person.influence >= 76 && importance < 68 && personal < 63 ? 30 : 60;
}

export function offerInstitutionalAppointment(state: GameState, person: PoliticalContact, offer: {
  title: string; body: string; references: NewsReference[]; terms?: NonNullable<ScheduledEvent['meeting']>['foreignOffer'];
}) {
  if (!isAvailableInterlocutor(state, person) || conflictsWithAppointment(state, person)
    || state.agenda.some(event => event.meeting?.personId === person.id && event.status === 'proposed' && !counterOfferUnavailable(state, event))) return state;
  const slot = firstMeetingSlot(state, addDays(state.currentDate, 5), undefined, person, 60);
  if (!slot) return state;
  const { event, state: next } = addAppointment(state, person, { ...slot, duration: 60, visibility: 'discreta',
    reason: offer.title, foreignOffer: offer.terms }, 'proposed');
  const message: PrivateMessage = { id: 'invitacion-' + event.id, title: offer.title, body: offer.body, topic: 'cita',
    senderId: person.id, date: state.currentDate, references: offer.references,
    invitation: { ...slot, visibility: 'discreta', duration: 60, proposalId: event.id } };
  return { ...next, civic: { ...next.civic, messages: [message, ...next.civic.messages] } };
}

function offerAlternative(state: GameState, person: PoliticalContact, request: MeetingRequest, original: MeetingRequest,
  replacesId: string | undefined, reply: string): AppointmentResponse {
  const { event, state: next } = addAppointment(state, person, request, 'proposed', replacesId);
  const message: PrivateMessage = {
    id: 'alternativa-' + event.id, topic: 'cita', senderId: person.id, date: state.currentDate,
    title: original.duration === request.duration ? 'Otra fecha para la reunión' : 'Una propuesta para la duración de la reunión',
    body: reply, references: contactReferences(person),
    invitation: { date: event.date, slot: request.slot, visibility: event.meeting!.visibility, duration: meetingDuration(event.meeting), proposalId: event.id },
  };
  return { event, state: { ...next, civic: { ...next.civic, messages: [message, ...next.civic.messages] } }, status: 'counter', reply };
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
  if (request.duration !== undefined && !validMeetingDuration(request.duration)) return decline('Elige una duración para la cita.');
  const duration = custody ? 30 : request.duration ?? 60;
  const partner = request.diplomaticPartner;
  const diplomaticPartner = !custody && partner && bilateralRelation(state, partner) !== undefined
    && foreignExecutive(state.civic, partner)?.person.id === personId ? partner : undefined;
  const intent = request.tradeIntent;
  const resources = state.territorialEconomy?.resources?.history.initial;
  const product = intent && (state.exchange?.products.some(row => row.id === intent.product && (row.goods || row.unit))
    || resources && (intent.product === 'electricidad' || Object.hasOwn(resources.materials, intent.product)));
  const tradeIntent = diplomaticPartner && product && (intent.direction === 'importacion' || intent.direction === 'exportacion') ? intent : undefined;
  const planned = { ...request, duration, foreignOffer: undefined, diplomaticPartner, tradeIntent };
  if (!isMeetingSlotOpen(state, request.date, request.slot, replacesId, duration)) return decline('El turno ya ha pasado o se solapa con una reserva.');
  const availability = appointmentAvailabilityMessage(state, person, request.date);
  if (availability) return decline(availability);
  if (conflictsWithAppointment(state, person, replacesId)) return decline('Ya tienes una cita ordinaria con esta persona o entidad.');
  const owner = relationshipOwner(state.civic, person);
  const priorOffer = state.agenda.find(event => event.status === 'proposed' && event.meeting?.replacesId === replacesId
    && (event.meeting?.personId === personId || event.meeting?.owner && sameRelationship(event.meeting.owner, owner))
    && !counterOfferUnavailable(state, event));
  if (priorOffer) return priorOffer.meeting?.personId === personId
    ? { state, event: priorOffer, status: 'counter', reply: 'Sigue en pie la alternativa que te propuse.' }
    : decline('Ya tienes una alternativa pendiente de otro representante de esta entidad.');
  const relation = relationshipExplanation(state, person).value;
  const personal = relationshipExplanation(state, person, { kind: 'person', id: person.id }).value;
  const weekend = [0, 6].includes(getWeekdayIndex(request.date));
  const importance = state.civic.attention[personalPriority(state.civic, person)] ?? 50;
  const liveCommitment = state.civic.interlocution?.commitments.some(row => row.actorId === personId && row.status === 'aceptado');
  const foreign = person.foreignOffice?.offices.find(office => foreignExecutive(state.civic, office.nationId)?.person.id === person.id);
  const foreignContext = foreign ? ((bilateralRelation(state, foreign.nationId) ?? 50) - 50) * .28
    + 11 * outreachStrength(state, foreign.nationId, 'preparacion') : 0;
  const purpose = (request.target ? 10 : 0) + (liveCommitment ? 5 : 0) + Math.max(0, importance - 65) * .22 + foreignContext;
  const busy = Math.max(0, person.influence - 55) * .24 + (person.foreignOffice ? 10 : 0);
  const change = (minutes: MeetingDuration) => (60 - minutes) / 30 * Math.max(2, 13 + busy * .6 - Math.max(personal - 52, 0) * .26 - purpose * .35);
  const probability = (minutes: MeetingDuration) => clamp(74 + (relation - 50) * .68 + (personal - 50) * .15
    + (person.trait === 'dialogo' ? 11 : 0) + purpose + change(minutes) - busy - (weekend && !person.familyRole ? 14 : 0), 12, 98);
  const roll = randomDraw(state.civic.seed, `cita/${personId}/${request.date}/${request.slot}`);
  const chance = probability(duration);
  const preferLonger = !custody && duration === 30 && (importance >= 75 || purpose >= 9 || personal >= 69);
  if (preferLonger && roll >= chance - 20 && roll < chance + 6
    && isMeetingSlotOpen(state, request.date, request.slot, replacesId, 60)) {
    const reply = person.familyRole || personal >= 76 ? '¿Solo media hora? Si puedes, me gustaría que tuviéramos una hora para hablar.'
      : 'Media hora se me hace corta para lo que tenemos que hablar. ¿Podríamos reservar una hora?';
    return offerAlternative(state, person, { ...planned, duration: 60 }, planned, replacesId, reply);
  }
  if (roll < chance) return { ...addAppointment(state, person, planned, 'pending', replacesId), status: 'accepted',
    reply: custody ? 'El centro confirma el turno de visita.' : person.familyRole ? 'De acuerdo. Nos vemos entonces.' : 'De acuerdo, reservaré ese turno.' };
  const shorter = duration === 90 ? 60 : 30;
  if (!custody && duration > 30 && roll < probability(shorter) + 7
    && isMeetingSlotOpen(state, request.date, request.slot, replacesId, shorter)) {
    const time = shorter === 30 ? 'media hora' : 'una hora';
    return offerAlternative(state, person, { ...planned, duration: shorter }, planned, replacesId, person.familyRole
      ? `Esta vez me vendría mejor ${time}. ¿Te parece bien?` : `Puedo reunirme en ese turno si reservamos ${time}. ¿Le parece bien?`);
  }
  const alternative = firstMeetingSlot(state, addDays(request.date, 1), replacesId, person, duration);
  if (roll >= chance + 19 || !alternative || custody?.expectedEnd && alternative.date >= custody.expectedEnd) return decline(relation < 40
    ? 'Por ahora prefiero no reunirme. Quizá podamos hablar en otro momento.' : 'Gracias por la invitación. Esta vez no podré aceptar.');
  return offerAlternative(state, person, { ...planned, ...alternative }, planned, replacesId,
    person.familyRole ? 'Ese turno no me viene bien. ¿Te va este otro?' : 'Ese turno no me viene bien. ¿Podríamos reunirnos en la fecha que le propongo?');
}

export function counterOfferUnavailable(state: GameState, event: ScheduledEvent | undefined) {
  const meeting = event?.meeting;
  const person = state.civic.contacts.find(contact => contact.id === meeting?.personId);
  if (!event || event.status !== 'proposed' || !meeting || !person || !canAttendAppointment(state, event, person)) return 'La alternativa ya no está disponible.';
  if (!isMeetingSlotOpen(state, event.date, meeting.slot, meeting.replacesId, meetingDuration(meeting))) return 'El turno ha pasado o está ocupado.';
  if (conflictsWithAppointment(state, person, meeting.replacesId)) return 'Ya tienes otra cita con esta persona o entidad.';
  if (meeting.replacesId && !state.agenda.some(item => item.id === meeting.replacesId && item.status === 'pending' && !appointmentDue(state, item)))
    return 'La cita original ya no se puede reprogramar.';
}

export function acceptCounterOffer(state: GameState, id: string): GameState {
  const event = state.agenda.find(item => item.id === id);
  if (counterOfferUnavailable(state, event) || !event?.meeting) return state;
  const meeting = event.meeting;
  const messages = state.civic.messages.map(message => message.invitation?.proposalId === id
    ? { ...message, read: true, invitation: { ...message.invitation, appointmentId: id } } : message);
  return { ...state, civic: { ...state.civic, messages },
    agenda: state.agenda.map(item => item.id === id ? { ...item, status: 'pending', meeting: { ...meeting, replacesId: undefined } }
      : item.id === meeting.replacesId ? { ...item, status: 'cancelled', closedOn: state.currentDate } : item) };
}

export function invitationUnavailable(state: GameState, message: PrivateMessage) {
  const invite = message.invitation;
  if (message.deleted || !invite || invite.appointmentId) return 'La invitación ya no está disponible.';
  if (invite.proposalId) return counterOfferUnavailable(state, state.agenda.find(event => event.id === invite.proposalId));
  const person = state.civic.contacts.find(contact => contact.id === message.senderId);
  if (!isAvailableInterlocutor(state, person)) return 'La personalidad no puede asistir a la reunión.';
  if (!isMeetingSlotOpen(state, invite.date, invite.slot, undefined, meetingDuration(invite))) return 'El turno de la invitación ha pasado o está ocupado.';
  if (conflictsWithAppointment(state, person, undefined, invite.extraordinary)) return 'Ya hay una cita confirmada para esta persona o entidad.';
  if (invite.extraordinary) return extraordinaryMeetingApplies(state, invite.extraordinary, invite.date, person.id)
    ? undefined : 'La situación que justificaba la convocatoria extraordinaria ha cambiado.';
  return appointmentAvailabilityMessage(state, person, invite.date);
}

export function acceptMessageInvitation(state: GameState, messageId: string): GameState {
  const message = state.civic.messages.find(item => item.id === messageId);
  if (!message?.invitation || invitationUnavailable(state, message)) return state;
  const invite = message.invitation;
  if (invite.proposalId) return acceptCounterOffer(state, invite.proposalId);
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
  const active = { ...event, meeting: { ...event.meeting!, duration: meetingDuration(event.meeting), session: openSession(state, event) }, status: 'active' as const };
  const notices = state.dueEventsToday.some(item => item.id === id)
    ? state.dueEventsToday.map(item => item.id === id ? active : item) : [...state.dueEventsToday, active];
  return { ...state, agenda: state.agenda.map(item => item.id === id ? active : item), dueEventsToday: notices, stoppedEarlyForEvent: true };
}

function openSession(state: GameState, event: ScheduledEvent, inheritedCost?: number) {
  const person = state.civic.contacts.find(row => row.id === event.meeting?.personId);
  const openingRelation = person ? relationshipExplanation(state, person, { kind: 'person', id: person.id }).value : 50;
  return {
    start: simulatedMinute(state.currentDate, state.minutesOfDay), turns: [],
    openingRelation,
    ...(person && !inheritedCost && !event.meeting?.custodyCaseId && !event.meeting?.extraordinary && { greeting: meetingGreeting(person, openingRelation) }),
    ...(inheritedCost ? { inheritedCost } : {}),
  };
}

/** Old live reservations gain a duration. Historical meetings are left as recorded. */
export function normalizeMeetingAgenda(state: GameState): GameState {
  const normalized = new Map<string, ScheduledEvent>();
  const agenda = state.agenda.map(event => {
    const meeting = event.meeting;
    if (!meeting || !['active', 'pending', 'proposed'].includes(event.status)) return event;
    const duration = meetingDuration(meeting);
    let session = meeting.session;
    if (event.status === 'active' && !session) {
      const person = state.civic.contacts.find(row => row.id === meeting.personId);
      const actions = person?.interactions.filter(row => row.meetingId === event.id) ?? [];
      const talks = state.civic.interlocution?.contacts[meeting.personId]?.filter(row => row.meetingId === event.id && row.action !== 'iniciativa') ?? [];
      const rounds = state.civic.interlocution?.negotiations?.find(row => row.meetingId === event.id)?.round ?? 0;
      const replies = [...new Set([...actions, ...talks].map(row => row.reply).filter((reply): reply is string => !!reply))];
      session = { ...openSession(state, event, Math.min(duration, Math.max(actions.length + talks.length, rounds) * 10)),
        ...(replies.length > 0 && { inheritedReplies: replies }) };
    }
    if (duration === meeting.duration && session === meeting.session) return event;
    const updated = { ...event, meeting: { ...meeting, duration, ...(session && { session }) } };
    normalized.set(event.id, updated);
    return updated;
  });
  if (!normalized.size) return state;
  return { ...state, agenda, dueEventsToday: state.dueEventsToday.map(row => normalized.get(row.id) ?? row) };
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
  if (!event?.meeting || !appointmentDue(state, event) || state.campaignEnd) return state;
  const duration = meetingDuration(event.meeting);
  const session = event.meeting.session ?? openSession(state, event);
  const person = state.civic.contacts.find(contact => contact.id === event.meeting!.personId);
  const closingRelation = person ? relationshipExplanation(state, person, { kind: 'person', id: person.id }).value : session.openingRelation;
  const farewell = person && !pendingCriticalNotice(state) && !state.civic.plenary.queue.length && !state.civic.plenary.result
    ? meetingFarewell(person, closingRelation, closingRelation - session.openingRelation, session.turns) : undefined;
  let next = closeAppointment(state, id, 'completed');
  next = { ...next, meetingTimeUntil: Math.max(session.start, state.meetingTimeUntil ?? session.start) + duration,
    agenda: next.agenda.map(row => row.id === id ? { ...row, meeting: { ...event.meeting!, duration, session: { ...session, closingRelation, farewell } } } : row) };
  if (event.meeting.custodyCaseId) return next;
  if (!person) return next;
  if (!event.meeting.extraordinary) {
    const owner = event.meeting.owner ?? relationshipOwner(state.civic, person);
    const [min, max] = person.foreignOffice || person.nationId && person.nationId !== state.playerNationId ? [30, 40]
      : owner.kind === 'person' && (person.familyRole || ['familia', 'ministro', 'asesor'].includes(person.kind)) ? [1, 3] : [15, 20];
    const availableOn = addDays(state.currentDate, min + randomDraw(state.civic.seed, `disponibilidad/${id}/${relationshipKey(owner)}`, max - min + 1));
    next = { ...next, agenda: next.agenda.map(row => row.id === id ? { ...row, meeting: { ...row.meeting!, owner, availableOn } } : row) };
  }
  const exchanges = person.interactions.filter(entry => entry.meetingId === id);
  const support = exchanges.some(entry => entry.success) || meetingTurns(event).some(turn => turn.decision === 'acuerdo');
  const sensitive = exchanges.some(entry => ['negociar', 'pedir', 'afiliar', 'nombrar', 'chantajear', 'sobornar'].includes(entry.action));
  const discreet = event.meeting.visibility === 'discreta';
  const risk = clamp(3 + person.influence * .09 + (100 - person.integrity) * .09 + (sensitive ? 12 : 0) + (person.foreignOffice ? 8 : 0), 3, 42);
  if (discreet ? randomDraw(state.civic.seed, `filtracion/${id}/${event.date}/${person.id}`) >= risk
    : person.influence < 55 || exchanges.length === 0 && !session.turns.length) return next;
  const issue = personalPriority(next.civic, person);
  const executive = canExerciseExecutive(next);
  const headline = discreet ? `La prensa se hace eco de un posible encuentro con ${person.name}`
    : `${executive ? 'El Gobierno' : state.leader.name} se reúne con ${person.name}`;
  return scheduleRepercussion(next, {
    id: `cobertura-${id}`, kind: 'reunion', title: headline,
    references: [...contactReferences(person), { kind: 'issue', id: issue }],
    changes: [{ issue, attention: discreet ? 1.1 : .65, satisfaction: discreet ? -.35 : support ? .65 : 0 }],
    coverage: { headline, category: 'politica', always: true, certainty: discreet ? 'rumor' : undefined,
      summary: discreet ? `Circula una versión sin confirmar sobre una conversación con ${person.name}. Las versiones sobre su contenido no están verificadas.`
        : `${executive ? 'Presidencia' : state.leader.name} confirma el encuentro con ${person.name}. Entre las prioridades públicas de su interlocutor figura «${ISSUES[issue]}».` },
  });
}
