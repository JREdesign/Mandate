import { addMonths } from '../../calendar';
import type { GameState, PoliticalContact } from '../../types';
import type { JudicialCase, JudicialCustody } from './types';

export const currentCustody = (row: JudicialCase): JudicialCustody | undefined => {
  const last = row.custody.at(-1);
  return last && !last.end ? last : undefined;
};

export const activeJudicialCase = (row: JudicialCase) => !row.verdict || !!row.entryDue || !!row.executionDue || !!currentCustody(row);

export function knowsJudicialCase(state: GameState, row: JudicialCase) {
  return !!row.publicOn || !!row.informedOn || row.lead.personId === state.constitution.playerPersonId;
}

export function knownJudicialCase(state: GameState, id: string) {
  return state.judicialCases?.find(row => row.id === id && knowsJudicialCase(state, row));
}

export function writeJudicialCase(state: GameState, row: JudicialCase): GameState {
  const rows = state.judicialCases ?? [];
  return { ...state, judicialCases: rows.some(item => item.id === row.id) ? rows.map(item => item.id === row.id ? row : item) : [...rows, row] };
}

export function knownCustody(state: GameState, person?: PoliticalContact) {
  const row = person?.custodyCaseId && knownJudicialCase(state, person.custodyCaseId);
  return row ? currentCustody(row) : undefined;
}

export function judicialNoticePending(state: GameState) {
  return state.dueEventsToday.some(event => !!event.judicialCaseId && event.pauseOnReach);
}

export function acknowledgeJudicialNotice(state: GameState, id: string): GameState {
  if (!state.dueEventsToday.some(event => event.id === id && event.judicialCaseId)) return state;
  const dueEventsToday = state.dueEventsToday.filter(event => event.id !== id);
  return { ...state, dueEventsToday, stoppedEarlyForEvent: dueEventsToday.some(event => event.pauseOnReach) };
}

export function pendingFine(row: JudicialCase) {
  return row.verdict?.kind === 'multa' ? row.verdict.outstandingUSD : 0;
}

export function historicalJudicialCase(row: JudicialCase, playerId: string) {
  return row.lead.personId === playerId || row.verdict?.kind === 'pena de muerte'
    || !!row.publicOn && row.accountableGovernment && row.lead.severity >= .77 && row.verdict?.kind !== 'libertad';
}

export function retainedJudicialCases(state: GameState) {
  const cutoff = addMonths(state.currentDate, -36);
  const rows = state.judicialCases;
  return rows?.filter(row => activeJudicialCase(row) || pendingFine(row) > 0 || historicalJudicialCase(row, state.constitution.playerPersonId)
    || (row.custody.at(-1)?.end ?? row.verdict?.date ?? row.openedOn) >= cutoff);
}

export function custodyMovement(rows: readonly JudicialCase[], from: string, to: string) {
  const movement: Record<string, { entries: number; exits: number; present: number; indefinite: number }> = {};
  for (const row of rows) {
    if (!row.custody.length) continue;
    const region = movement[row.lead.regionId] ??= { entries: 0, exits: 0, present: 0, indefinite: 0 };
    for (const [index, interval] of row.custody.entries()) {
      if (interval.start >= from && interval.start < to && row.custody[index - 1]?.end !== interval.start) region.entries++;
      if (interval.end && interval.end >= from && interval.end < to && row.custody[index + 1]?.start !== interval.end) region.exits++;
      if (interval.start < to && (!interval.end || interval.end >= to)) {
        region.present++;
        if (interval.kind === 'prision' && !interval.expectedEnd) region.indefinite++;
      }
    }
  }
  return movement;
}

export function knownAppointmentControversy(state: GameState, personId: string) {
  const cutoff = addMonths(state.currentDate, -96);
  return state.judicialCases?.filter(row => row.lead.personId === personId && row.publicOn && row.publicOn >= cutoff
    && (row.verdict ? row.verdict.kind !== 'libertad' : row.lead.severity >= .72 && !!row.accusationOn))
    .sort((a, b) => b.lead.severity - a.lead.severity)[0];
}
