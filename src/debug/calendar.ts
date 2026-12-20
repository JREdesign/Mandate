import { nextAppointment } from '../game/appointments';
import { addDays, addMonths, daysBetween, formatCalendarDateLong } from '../game/calendar';
import { judicialNoticePending } from '../game/justice/cases/queries';
import { plenaryOpen } from '../game/legislation';
import { advanceFastForwardTick } from '../game/simulation';
import type { GameState } from '../game/types';
import { done, option, select, unavailable, type DebugAction, type DebugContext, type DebugControls } from './types';

const yieldFrame = () => new Promise<void>(resolve => setTimeout(resolve, 0));

export function calendarBlock(state: GameState) {
  if (state.campaignEnd) return 'La campaña ha terminado.';
  if (judicialNoticePending(state)) return 'Hay un aviso judicial que requiere atención.';
  if (plenaryOpen(state)) return 'Hay una votación pendiente o un resultado del Parlamento por consultar.';
  if (nextAppointment(state)) return 'Hay una reunión que requiere atención.';
  if (state.stoppedEarlyForEvent && state.dueEventsToday.some(event => event.pauseOnReach))
    return 'Hay un compromiso de agenda que requiere atención.';
}

export const nextClosure = (date: string) => addMonths(date.slice(0, 7) + '-01', 1);

export async function advanceDebugCalendar(
  { state, geography }: DebugContext, target: string, controls: DebugControls = {},
  options: { singleDay?: boolean; until?: (state: GameState) => boolean } = {},
) {
  const total = daysBetween(state.currentDate, target);
  if (!Number.isInteger(total) || total < 1) return unavailable('La fecha de destino debe ser posterior.');
  const block = calendarBlock(state);
  if (block) return unavailable(block);

  let current = state;
  let reason: string | undefined;
  const report = () => controls.progress?.({ date: current.currentDate, elapsed: current.dayCount - state.dayCount, total });
  report();
  let achieved = false;
  while (current.currentDate < target && !reason && !achieved) {
    await yieldFrame();
    const deadline = performance.now() + 18;
    for (let count = 0; count < 4 && !reason; count++) {
      if (controls.signal?.aborted) {
        reason = 'Avance cancelado.';
        break;
      }
      const step = advanceFastForwardTick(current, target, options.singleDay ? 'day' : 'month', geography);
      current = step.nextState;
      if (step.shouldPause) reason = calendarBlock(current) ?? 'El reloj se ha detenido por un acontecimiento.';
      else if (step.hitElection) reason = 'Se han celebrado elecciones. Consulta el resultado antes de continuar.';
      achieved = options.until?.(current) ?? false;
      if (step.reachedTarget || achieved || performance.now() >= deadline) break;
    }
    report();
  }
  const date = formatCalendarDateLong(current.currentDate);
  return done(current, reason ? `${reason} Fecha de campaña: ${date}.` : `Avance completado hasta el ${date}.`);
}

const periods = {
  dia: ['Un día', 0], semana: ['Una semana', 0], mes: ['Un mes', 1], trimestre: ['Tres meses', 3],
  ano: ['Un año', 12], quinquenio: ['Cinco años', 60], cierre: ['Hasta el próximo cierre mensual', 0],
} as const;

export const calendarAction: DebugAction = {
  id: 'calendar.advance', category: 'Calendario', mode: 'Escenario', title: 'Avanzar la campaña',
  description: 'Procesa el calendario, los cierres y los acontecimientos. Se detiene ante avisos o decisiones pendientes.',
  unavailable: ({ state }) => calendarBlock(state),
  fields: () => [select('period', 'Intervalo', Object.entries(periods).map(([id, [label]]) => option(id, label)), 'mes')],
  run: (context, { period }, controls) => {
    const date = context.state.currentDate;
    const target = period === 'cierre' ? nextClosure(date)
      : period === 'dia' ? addDays(date, 1)
      : period === 'semana' ? addDays(date, 7) : addMonths(date, periods[period as keyof typeof periods][1]);
    return advanceDebugCalendar(context, target, controls, { singleDay: period === 'dia' });
  },
};
