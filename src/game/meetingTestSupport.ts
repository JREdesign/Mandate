import { MEETING_SLOTS } from './appointments';
import { holdMeeting as performMeetingAction, resolveMeetingProposal, type AgreedMeetingAction, type MeetingSubject } from './meetings';
import type { GameState, MeetingAction, ScheduledEvent } from './types';

/** Provides an active morning meeting for tests of the existing conversation rules. */
export function holdMeeting(state: GameState, contactId: string, action: MeetingAction, subject: MeetingSubject = {}): GameState {
  return duringTestMeeting(state, contactId, session => performMeetingAction(session, contactId, action, subject));
}

export function resolvedMeetingAction(state: GameState, contactId: string, action: AgreedMeetingAction,
  subject: MeetingSubject, accepted: boolean): GameState {
  return duringTestMeeting(state, contactId, session => resolveMeetingProposal(session, contactId, action, subject, accepted));
}

function duringTestMeeting(state: GameState, contactId: string, perform: (s: GameState) => GameState) {
  const appointment: ScheduledEvent = {
    id: `test-appointment/${state.currentDate}/${contactId}`, date: state.currentDate, title: 'Reunión de prueba',
    kind: 'reunion', status: 'active', pauseOnReach: true,
    meeting: { personId: contactId, slot: 'manana', visibility: 'discreta' },
  };
  const session = { ...state, minutesOfDay: Math.max(state.minutesOfDay, MEETING_SLOTS.manana.minute), agenda: [...state.agenda, appointment] };
  const next = perform(session);
  if (next === session) return state;
  return { ...next, minutesOfDay: state.minutesOfDay, agenda: next.agenda.filter(event => event.id !== appointment.id) };
}
