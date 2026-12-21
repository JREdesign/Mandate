import { addDays } from '../../game/calendar';
import { activityDefinition, firstPersonalSlot, MEDICAL_ACTIVITIES, schedulePersonalActivity } from '../../game/wellbeing/activities';
import type { MedicalActivity, PersonalActivitySubject } from '../../game/wellbeing/activityTypes';
import { applyWellbeing, personalDoctor, playerWellbeing } from '../../game/wellbeing/model';
import { remainingSaturation, simulatedMinute, type SaturationFamily } from '../../game/wellbeing/saturation';
import { advanceDebugCalendar, calendarBlock } from '../calendar';
import { done, number, option, select, unavailable, type DebugAction } from '../types';

const families = [option('adquisiciones', 'Adquisiciones'), option('ocio', 'Ocio y descanso'), option('atencion', 'Atención médica')];

export const wellbeingActions: DebugAction[] = [
  {
    id: 'wellbeing.levels', category: 'Bienestar', mode: 'Preparación', title: 'Preparar salud y estrés',
    description: 'El motor normal evalúa los avisos, la crisis de estrés y el posible fin de campaña al aplicar los valores.',
    fields: ({ state }) => [number('health', 'Salud', 0, 100, playerWellbeing(state)?.health ?? 86),
      number('stress', 'Estrés', 0, 100, playerWellbeing(state)?.stress ?? 24)],
    run: ({ state }, { health, stress }) => {
      if (!playerWellbeing(state)) return unavailable('No hay un personaje jugable.');
      const next = applyWellbeing(state, Number(health), Number(stress));
      const profile = playerWellbeing(next)!;
      return done(next, `Salud ${profile.health} %, estrés ${profile.stress} %.${next.campaignEnd ? ' La campaña ha terminado.' : ''}`);
    },
  },
  {
    id: 'wellbeing.saturation', category: 'Bienestar', mode: 'Preparación', title: 'Preparar saturación de una familia',
    description: 'Fija el punto de partida de la familia. Su eficacia se recupera mediante el calendario ordinario.',
    fields: () => [select('family', 'Familia', families, 'ocio'), number('load', 'Saturación inicial (%)', 0, 100, 91)],
    run: ({ state }, { family, load }) => {
      const profile = playerWellbeing(state);
      if (!profile) return unavailable('No hay un personaje jugable.');
      const minute = simulatedMinute(state.currentDate, state.minutesOfDay);
      const saturations = { ...profile.saturations, [family]: { minute, load: Number(load) / 100 } };
      const next = applyWellbeing(state, profile.health, profile.stress, { saturations });
      return done(next, `Eficacia disponible: ${(100 * (1 - remainingSaturation(saturations, family as SaturationFamily, minute))).toFixed(1)} %.`);
    },
  },
  {
    id: 'wellbeing.activity', category: 'Bienestar', mode: 'Escenario', title: 'Reservar una actividad personal',
    description: 'Reserva un turno válido en la agenda. El beneficio se obtiene al dedicar el tiempo simulado.',
    fields: ({ state }) => {
      const properties = state.personalFinances?.properties.filter(item => item.ownerId === state.constitution.playerPersonId) ?? [];
      return [select('subject', 'Actividad', [
        ...(personalDoctor(state) ? Object.entries(MEDICAL_ACTIVITIES).map(([id, definition]) => option(id, definition.title)) : []),
        ...properties.map(property => option('propiedad/' + property.id, property.name)),
      ])];
    },
    run: ({ state }, { subject }) => {
      const doctor = personalDoctor(state);
      const context: PersonalActivitySubject | undefined = subject.startsWith('propiedad/') ? { kind: 'propiedad', propertyId: subject.slice(10) }
        : doctor && { kind: subject as MedicalActivity, doctorId: doctor.id };
      if (!context) return unavailable('La actividad no está disponible.');
      const definition = activityDefinition(state, context);
      const duration = definition?.durations[0];
      const slot = duration && firstPersonalSlot(state, context, duration);
      if (!duration || !slot) return unavailable('No hay un turno disponible.');
      const reserved = schedulePersonalActivity(state, context, slot.date, slot.slot, duration);
      return reserved.event ? done(reserved.state, `Actividad reservada para el ${reserved.event.date}.`) : unavailable(reserved.reason!);
    },
  },
  {
    id: 'wellbeing.recovery', category: 'Bienestar', mode: 'Escenario', title: 'Avanzar un periodo de recuperación',
    description: 'Comprueba la recuperación temporal hasta la fecha elegida. El reloj se detiene ante obligaciones y avisos.',
    unavailable: ({ state }) => calendarBlock(state),
    fields: () => [number('days', 'Días simulados', 1, 300, 21, true)],
    run: (context, { days }, controls) => advanceDebugCalendar(context, addDays(context.state.currentDate, Number(days)), controls),
  },
];
