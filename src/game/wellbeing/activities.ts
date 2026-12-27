import { addDays, isValidIsoDate, MEETING_SLOTS, MINUTES_PER_DAY } from '../calendar';
import { communicationFact } from '../concepts';
import { propertyType, type PropertyCategory } from '../estate/catalog';
import type { GameState, MeetingSlot, ScheduledEvent } from '../types';
import { meetingDuration } from '../meetingSession';
import type { MedicalActivity, PersonalActivitySubject } from './activityTypes';
import { applyWellbeing, canUsePersonalTime, emergencyCareAvailable, notifyPersonal, personalDoctor, playerWellbeing } from './model';
import { evaluateUse, simulatedMinute } from './saturation';

interface ActivityDefinition { title: string; durations: readonly number[]; health: number; relief: number }
const PROPERTIES: Record<PropertyCategory, ActivityDefinition> = {
  inmuebles: { title: 'Descansar en la vivienda', durations: [360, 1440, 2880], health: 3.8, relief: 9 },
  automoviles: { title: 'Paseo en automóvil', durations: [120, 240], health: .45, relief: 6 },
  embarcaciones: { title: 'Recreo en la embarcación', durations: [240, 720, 1440], health: 2.4, relief: 9.5 },
  aeronaves: { title: 'Viaje privado', durations: [240, 480], health: 1.2, relief: 8 },
};
export const MEDICAL_ACTIVITIES: Record<MedicalActivity, ActivityDefinition> = {
  reconocimiento: { title: 'Reconocimiento médico', durations: [60], health: 0, relief: 0 },
  'consulta-estres': { title: 'Consulta por estrés', durations: [60, 120], health: 1.2, relief: 15 },
  tratamiento: { title: 'Tratamiento de salud', durations: [120, 180], health: 14, relief: 5 },
};

function ownedProperty(state: GameState, id: string) {
  return state.personalFinances?.properties.find(row => row.id === id && row.ownerId === state.constitution.playerPersonId);
}

export function activityDefinition(state: GameState, subject: PersonalActivitySubject) {
  if (subject.kind !== 'propiedad') return personalDoctor(state)?.id === subject.doctorId ? MEDICAL_ACTIVITIES[subject.kind] : undefined;
  const property = ownedProperty(state, subject.propertyId);
  if (!property) return;
  const profile = PROPERTIES[propertyType(property.typeId).category];
  const title = property.typeId === 'chale' || property.typeId === 'mansion' ? 'Estancia privada'
    : property.typeId === 'deportivo' || property.typeId === 'superdeportivo' ? 'Conducción de ocio' : profile.title;
  return { ...profile, title };
}

const openActivity = (event: ScheduledEvent) => !!event.personalActivity && (event.status === 'active' || event.status === 'pending');

export function activityAtSlot(state: GameState, date: string, slot: MeetingSlot, minutes = 1) {
  const instant = simulatedMinute(date, MEETING_SLOTS[slot].minute);
  return state.agenda.find(event => {
    if (!openActivity(event)) return false;
    const start = simulatedMinute(event.date, MEETING_SLOTS[event.personalActivity!.slot].minute);
    return instant < start + event.personalActivity!.duration && start < instant + minutes;
  });
}

export function personalSlotProblem(state: GameState, subject: PersonalActivitySubject, date: string, slot: MeetingSlot, duration: number) {
  const definition = activityDefinition(state, subject);
  if (!canUsePersonalTime(state) || !definition) return 'La actividad ya no está disponible.';
  if (!definition.durations.includes(duration) || !isValidIsoDate(date) || !Object.hasOwn(MEETING_SLOTS, slot)) return 'Elige una duración y un turno válidos.';
  const start = simulatedMinute(date, MEETING_SLOTS[slot].minute);
  const end = start + duration;
  if (start <= simulatedMinute(state.currentDate, state.minutesOfDay)) return 'Ese turno ya ha pasado.';
  const conflict = state.agenda.some(event => {
    if (openActivity(event)) {
      const other = simulatedMinute(event.date, MEETING_SLOTS[event.personalActivity!.slot].minute);
      return other < end && other + event.personalActivity!.duration > start;
    }
    if (!event.meeting || !['pending', 'active'].includes(event.status)) return false;
    const meeting = event.meeting.session?.start ?? simulatedMinute(event.date, MEETING_SLOTS[event.meeting.slot].minute);
    return meeting < end && start < meeting + meetingDuration(event.meeting);
  });
  if (conflict) return 'El intervalo se solapa con una cita u otra actividad.';
}

export function firstPersonalSlot(state: GameState, subject: PersonalActivitySubject, duration: number) {
  if (!canUsePersonalTime(state) || !activityDefinition(state, subject)) return;
  for (let day = 0; day < 28; day++) {
    const date = addDays(state.currentDate, day);
    for (const slot of ['manana', 'tarde'] as const) {
      if (!personalSlotProblem(state, subject, date, slot, duration)) return { date, slot };
    }
  }
}

export function schedulePersonalActivity(state: GameState, subject: PersonalActivitySubject, date: string, slot: MeetingSlot, duration: number) {
  const reason = personalSlotProblem(state, subject, date, slot, duration);
  if (reason) return { state, reason };
  const personId = state.constitution.playerPersonId;
  const item = subject.kind === 'propiedad' ? ownedProperty(state, subject.propertyId) : personalDoctor(state);
  const event: ScheduledEvent = { id: `actividad-personal/${state.civic.nextAppointmentNumber}`, kind: 'evento', date,
    title: activityDefinition(state, subject)!.title, notes: item?.name, status: 'pending', pauseOnReach: false,
    personalActivity: { ...subject, personId, slot, duration } };
  return { state: { ...state, agenda: [...state.agenda, event], civic: { ...state.civic, nextAppointmentNumber: state.civic.nextAppointmentNumber + 1 } }, event };
}

export function activityBenefit(state: GameState, subject: PersonalActivitySubject, start: number, minutes: number) {
  const wellbeing = playerWellbeing(state);
  const definition = activityDefinition(state, subject);
  if (!wellbeing || !definition || minutes <= 0) return;
  const medical = subject.kind !== 'propiedad';
  const family = medical ? 'atencion' : 'ocio';
  const unit = medical ? 120 : definition.durations[0];
  const use = evaluateUse(wellbeing.saturations, family, start, start + minutes, minutes / unit);
  const competence = medical ? .55 + (personalDoctor(state)?.competence ?? 50) * .007 : 1;
  const healthNeed = medical ? Math.min(1, (100 - wellbeing.health) / 42) : 1;
  const stressNeed = medical ? Math.min(1, wellbeing.stress / 65) : 1;
  const crisis = wellbeing.crisis;
  const emergency = medical && subject.kind !== 'reconocimiento' && !!crisis && emergencyCareAvailable(state)
    && start < simulatedMinute(crisis.date) + 8 * MINUTES_PER_DAY;
  const efficiency = emergency ? Math.max(use.benefit, .72 * minutes / unit) : use.benefit;
  return { family, saturation: use.next, available: use.available, emergency, competence, healthNeed, stressNeed,
    crisis: emergency && crisis ? { ...crisis, emergencyUsed: true as const } : crisis,
    health: Math.min(100 - wellbeing.health, definition.health * efficiency * competence * healthNeed),
    stress: Math.min(wellbeing.stress, definition.relief * efficiency * competence * stressNeed) };
}

function settleActivity(state: GameState, event: ScheduledEvent, reason?: string): GameState {
  const activity = event.personalActivity!;
  const start = simulatedMinute(event.date, MEETING_SLOTS[activity.slot].minute);
  const minutes = event.status === 'active' ? Math.min(activity.duration, Math.max(0, simulatedMinute(state.currentDate, state.minutesOfDay) - start)) : 0;
  const wellbeing = playerWellbeing(state);
  const benefit = wellbeing && canUsePersonalTime(state) && activity.personId === state.constitution.playerPersonId
    ? activityBenefit(state, activity, start, minutes) : undefined;
  const nextEvent: ScheduledEvent = { ...event, closedOn: state.currentDate, status: !reason && benefit && minutes >= activity.duration ? 'completed' : 'cancelled',
    notes: reason ?? event.notes };
  let next: GameState = { ...state, agenda: state.agenda.map(row => row.id === event.id ? nextEvent : row) };
  if (!wellbeing || !benefit) return next;
  next = applyWellbeing(next, wellbeing.health + benefit.health, wellbeing.stress - benefit.stress,
    { crisis: benefit.crisis, saturations: { ...wellbeing.saturations, [benefit.family]: benefit.saturation } });
  const after = playerWellbeing(next)!;
  const result = { minutes, health: after.health - wellbeing.health, stress: wellbeing.stress - after.stress };
  nextEvent.personalActivity = { ...activity, result };
  if (activity.kind === 'reconocimiento' && minutes >= activity.duration) {
    const body = after.stress >= 65
      ? 'Le aconsejo reservar tiempo de descanso y una consulta para revisar el estrés.'
      : after.health <= 55 ? 'Quisiera valorar con usted un tratamiento de recuperación de salud.'
        : 'Por el momento basta con seguir la evolución habitual. Puede consultar las lecturas del reconocimiento en este informe.';
    next = notifyPersonal(next, event.id, 'Resultado del reconocimiento', body, false, undefined, {
      period: 'Al terminar el reconocimiento',
      facts: [communicationFact('health', after.health), communicationFact('stress', after.stress)],
    });
  }
  return next;
}

export function stopPersonalActivity(state: GameState, id: string, reason?: string) {
  const event = state.agenda.find(row => row.id === id && openActivity(row));
  if (!event || state.campaignEnd) return state;
  return settleActivity(state, event, reason ?? (event.status === 'active' ? 'Actividad interrumpida.' : 'Reserva cancelada.'));
}

export function interruptPersonalTime(state: GameState, reason: string) {
  const event = state.agenda.find(row => row.personalActivity && row.status === 'active');
  return event ? stopPersonalActivity(state, event.id, reason) : state;
}

export function propertyUnavailable(state: GameState, propertyId: string) {
  return state.agenda.reduce((next, event) => openActivity(event) && event.personalActivity?.kind === 'propiedad'
    && event.personalActivity.propertyId === propertyId ? stopPersonalActivity(next, event.id, 'El bien se ha vendido.') : next, state);
}

/** Timed agenda entries share the same minute boundaries for the real-time and accelerated clocks. */
export function advancePersonalActivities(state: GameState, throughMinute: number): GameState {
  const horizon = simulatedMinute(state.currentDate, throughMinute);
  const activities = state.agenda.filter(openActivity).sort((a, b) => a.date.localeCompare(b.date)
    || MEETING_SLOTS[a.personalActivity!.slot].minute - MEETING_SLOTS[b.personalActivity!.slot].minute);
  let next = state;
  for (const event of activities) {
    const activity = event.personalActivity!;
    const start = simulatedMinute(event.date, MEETING_SLOTS[activity.slot].minute);
    if (horizon < start) break;
    if (activity.personId !== state.constitution.playerPersonId || !canUsePersonalTime(next) || !activityDefinition(next, activity)
      || event.status === 'pending' && event.date < state.currentDate) {
      next = stopPersonalActivity(next, event.id, 'La actividad ha dejado de estar disponible.');
      continue;
    }
    const active: ScheduledEvent = event.status === 'active' ? event : { ...event, status: 'active' };
    if (active !== event) next = { ...next, agenda: next.agenda.map(row => row.id === event.id ? active : row) };
    const end = start + activity.duration;
    if (end > horizon) break;
    const endMinute = Math.max(0, end - simulatedMinute(state.currentDate));
    next = settleActivity({ ...next, minutesOfDay: endMinute }, active);
  }
  return next.minutesOfDay === throughMinute ? next : { ...next, minutesOfDay: throughMinute };
}

export function wellbeingTimeLabel(minutes: number) {
  const hours = minutes / 60;
  if (minutes % MINUTES_PER_DAY === 0) return `${minutes / MINUTES_PER_DAY} ${minutes === MINUTES_PER_DAY ? 'día' : 'días'}`;
  return Number.isInteger(hours) ? `${hours} h` : `${minutes} min`;
}
