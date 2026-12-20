import type { GameState, NewsReference, ScheduledEvent } from './types';

export interface CriticalContext {
  minute: number;
  reference?: NewsReference;
}

export function isCriticalNotice(event: ScheduledEvent) {
  return event.pauseOnReach && !!(event.critical || event.judicialCaseId);
}

export function pendingCriticalNotice(state: Pick<GameState, 'dueEventsToday'>) {
  return state.dueEventsToday.find(isCriticalNotice);
}

export function queueCriticalNotice(state: GameState, event: Pick<ScheduledEvent, 'id' | 'title' | 'notes' | 'judicialCaseId' | 'linkedEntityId'>,
  reference?: NewsReference): GameState {
  if (state.agenda.some(row => row.id === event.id)) return state;
  const notice: ScheduledEvent = { ...event, kind: 'evento', date: state.currentDate, closedOn: state.currentDate,
    status: 'completed', pauseOnReach: true, critical: { minute: state.minutesOfDay, reference } };
  return { ...state, agenda: [...state.agenda, notice], dueEventsToday: [...state.dueEventsToday, notice], stoppedEarlyForEvent: true };
}

export function acknowledgeCriticalNotice(state: GameState, id: string): GameState {
  if (pendingCriticalNotice(state)?.id !== id) return state;
  const dueEventsToday = state.dueEventsToday.filter(event => event.id !== id);
  return { ...state, dueEventsToday, stoppedEarlyForEvent: dueEventsToday.some(event => event.pauseOnReach) };
}
