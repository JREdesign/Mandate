import type { GameState, NewsReference, ScheduledEvent } from './types';

export const MEETING_DURATIONS = [30, 60, 90] as const;
export type MeetingDuration = typeof MEETING_DURATIONS[number];
export const MEETING_DURATION_NAMES: Record<MeetingDuration, string> = { 30: 'Breve', 60: 'Ordinaria', 90: 'Prolongada' };

export type MeetingTone = 'favorable' | 'neutro' | 'desfavorable';
export interface MeetingTurn {
  id: string;
  action: string;
  actionLabel?: string;
  cost: number;
  opening: string;
  reply: string;
  tone: MeetingTone;
  responseTone?: MeetingTone;
  reception: string;
  personalChange?: number;
  socialChange?: number;
  decision?: 'acuerdo' | 'contraoferta' | 'rechazo' | 'retirada';
  references?: NewsReference[];
}

export interface MeetingSession {
  start: number;
  openingRelation: number;
  greeting?: { opening: string; reply: string };
  turns: MeetingTurn[];
  inheritedCost?: number;
  inheritedReplies?: string[];
  closingRelation?: number;
  farewell?: { opening: string; reply: string };
}

export function validMeetingDuration(value: unknown): value is MeetingDuration {
  return value === 30 || value === 60 || value === 90;
}

export function meetingDuration(meeting: Pick<NonNullable<ScheduledEvent['meeting']>, 'custodyCaseId' | 'extraordinary' | 'duration'> | undefined): MeetingDuration {
  if (meeting?.custodyCaseId || meeting?.extraordinary) return 30;
  return validMeetingDuration(meeting?.duration) ? meeting.duration : 60;
}

export function meetingTurns(event: ScheduledEvent | undefined): readonly MeetingTurn[] {
  return event?.meeting?.session?.turns ?? [];
}

export function meetingTimeLeft(event: ScheduledEvent): number {
  const spent = meetingTurns(event).reduce((sum, turn) => sum + turn.cost, event.meeting?.session?.inheritedCost ?? 0);
  return Math.max(0, meetingDuration(event.meeting) - spent);
}

export function meetingTimeUsage(event: ScheduledEvent) {
  const duration = meetingDuration(event.meeting);
  const remaining = meetingTimeLeft(event);
  const used = duration - remaining;
  let unshown = used;
  const allocate = (cost: number) => {
    const minutes = Math.min(unshown, cost);
    unshown -= minutes;
    return minutes;
  };
  const inherited = allocate(event.meeting?.session?.inheritedCost ?? 0);
  const turns = meetingTurns(event).flatMap(turn => {
    const minutes = allocate(turn.cost);
    return minutes > 0 ? [{ turn, minutes }] : [];
  });
  return { duration, used, remaining, inherited, turns };
}

export function meetingCostProblem(event: ScheduledEvent, cost: number) {
  return cost > meetingTimeLeft(event) ? 'No queda tiempo suficiente para esta intervención.' : undefined;
}

export function replaceAgendaEvent(state: GameState, event: ScheduledEvent): GameState {
  return { ...state,
    agenda: state.agenda.map(row => row.id === event.id ? event : row),
    dueEventsToday: state.dueEventsToday.map(row => row.id === event.id ? event : row),
  };
}

export function recordMeetingTurn(state: GameState, eventId: string, turn: Omit<MeetingTurn, 'id'>): GameState {
  const event = state.agenda.find(row => row.id === eventId);
  const meeting = event?.meeting;
  if (!event || !meeting?.session) return state;
  const session = meeting.session;
  const id = `${eventId}/${session.turns.length + 1}`;
  return replaceAgendaEvent(state, { ...event, meeting: { ...meeting, session: { ...session, turns: [...session.turns, { ...turn, id }] } } });
}

export function meetingTone(change: number): MeetingTone {
  return change >= .2 ? 'favorable' : change <= -.2 ? 'desfavorable' : 'neutro';
}

export function relationshipReading(change: number): string {
  switch (meetingTone(change)) {
    case 'favorable': return 'Mejora vuestra relación.';
    case 'desfavorable': return 'La relación se resiente.';
    case 'neutro': return 'La relación apenas cambia.';
  }
}
