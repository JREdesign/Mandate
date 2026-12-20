import { MEETING_SLOTS } from './appointments';
import { holdMeeting as performMeetingAction, type MeetingSubject } from './meetings';
import type { GameState, MeetingAction, ScheduledEvent } from './types';

/** Provides an active morning meeting for tests of the existing conversation rules. */
export function holdMeeting(state: GameState, contactId: string, action: MeetingAction, subject: MeetingSubject = {}): GameState {
  const appointment: ScheduledEvent = {
    id: `test-appointment/${state.currentDate}/${contactId}`, date: state.currentDate, title: 'Reunión de prueba',
    kind: 'reunion', status: 'active', pauseOnReach: true,
    meeting: { personId: contactId, slot: 'manana', visibility: 'discreta' },
  };
  const session = { ...state, minutesOfDay: Math.max(state.minutesOfDay, MEETING_SLOTS.manana.minute), agenda: [...state.agenda, appointment] };
  const next = performMeetingAction(session, contactId, action, subject);
  if (next === session) return state;
  return { ...next, minutesOfDay: state.minutesOfDay, agenda: next.agenda.filter(event => event.id !== appointment.id) };
}
