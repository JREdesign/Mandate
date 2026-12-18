import { cancelPersonAppointments } from '../../appointments';
import { addDays, addMonths } from '../../calendar';
import { endCampaign } from '../../campaignEnd';
import { endIncompatibleOffices } from '../../constitution/transitions';
import { relationshipExplanation } from '../../opinions';
import { canRestoreRepresentation, restoreRepresentation, vacateJudicialPost } from '../../personnel';
import { clamp } from '../../policies';
import type { GameState } from '../../types';
import { judicialDraw } from './origins';
import { currentCustody, writeJudicialCase } from './queries';
import type { JudicialCase, JudicialCustody } from './types';

function closeInterval(row: JudicialCase, date: string) {
  const custody = currentCustody(row);
  return custody ? [...row.custody.slice(0, -1), { ...custody, end: date }] : row.custody;
}

export function startJudicialCustody(state: GameState, row: JudicialCase, kind: JudicialCustody['kind'], expectedEnd?: string): GameState {
  const person = state.civic.contacts.find(item => item.id === row.lead.personId);
  if (!person || person.deceased || person.custodyCaseId && person.custodyCaseId !== row.id) return state;
  const start = state.currentDate;
  const detention = row.detention && (kind === 'provisional' ? { ...row.detention, effectiveOn: start }
    : { ...row.detention, endedOn: row.detention.endedOn ?? start });
  const record = { ...row, custody: [...closeInterval(row, start), { kind, start, expectedEnd }], detention,
    ...(kind !== 'provisional' ? { entryDue: undefined } : {}) };
  const permanentExit = kind !== 'provisional';
  const vacated = permanentExit ? endIncompatibleOffices({ ...state, civic: vacateJudicialPost(state, person.id) }, person.id) : state;
  const next = cancelPersonAppointments(writeJudicialCase({ ...vacated, civic: { ...vacated.civic,
    bills: vacated.civic.bills.map(bill => bill.pledges.includes(person.id) ? { ...bill, pledges: bill.pledges.filter(id => id !== person.id) } : bill),
    contacts: vacated.civic.contacts.map(item => item.id === person.id ? { ...item, custodyCaseId: row.id } : item),
  }, constitution: { ...vacated.constitution, pending: vacated.constitution.pending.map(reform => reform.pledges.includes(person.id)
    ? { ...reform, pledges: reform.pledges.filter(id => id !== person.id) } : reform) } }, record), person.id);
  return kind === 'prision' ? endCampaign(next, 'prision-judicial', person.id, row.id) : next;
}

export function releaseJudicialCustody(state: GameState, row: JudicialCase) {
  const interval = currentCustody(row);
  if (!interval) return state;
  const date = state.currentDate;
  const personId = row.lead.personId;
  const record = { ...row, custody: closeInterval(row, date),
    ...(interval.kind === 'provisional' ? {} : { entryDue: undefined, executionDue: undefined }),
    detention: row.detention && { ...row.detention, endedOn: row.detention.endedOn ?? date } };
  const civic = { ...state.civic, contacts: state.civic.contacts.map(person => person.id === personId
    ? { ...person, custodyCaseId: undefined } : person) };
  const next = cancelPersonAppointments(writeJudicialCase({ ...state, civic }, record), personId);
  const person = civic.contacts.find(item => item.id === personId);
  if (!person || person.deceased || interval.kind === 'provisional' || personId === state.constitution.playerPersonId || record.returnOutcome) return next;
  const agePressure = Math.max(0, person.age - 56) / 85;
  const relation = relationshipExplanation(next, person).value;
  const retirement = clamp(.50 + agePressure + row.lead.severity * .22 - (person.ambition - 50) / 240, .14, .92);
  const recovery = canRestoreRepresentation(next, person)
    ? clamp(.15 + (person.influence - 55) / 450 + (person.ambition - 50) / 550 + (relation - 50) / 1400 - row.lead.severity * .09, .03, .32) : 0;
  const reserve = .35;
  const roll = judicialDraw(state, row.id + '/retorno') * (retirement + reserve + recovery);
  const returnOutcome = roll < retirement ? 'retirada' : roll < retirement + reserve ? 'reserva' : 'representacion';
  const contacts = civic.contacts.map(item => item.id !== personId ? item : { ...item,
    ...(returnOutcome === 'retirada' ? { retiredOn: date } : { retiredOn: undefined, publicReserveSince: date }),
  });
  const returned = returnOutcome === 'representacion' ? restoreRepresentation(next, person) : { ...civic, contacts };
  return writeJudicialCase({ ...next, civic: returned }, { ...record, returnOutcome });
}

export function judicialExecution(state: GameState, row: JudicialCase): GameState {
  const person = state.civic.contacts.find(item => item.id === row.lead.personId);
  if (!person || person.deceased || currentCustody(row)?.kind !== 'capital') return state;
  const date = state.currentDate;
  const next = cancelPersonAppointments(writeJudicialCase(endIncompatibleOffices({ ...state, civic: vacateJudicialPost(state, person.id, true) }, person.id),
    { ...row, executionDue: undefined, executedOn: date, custody: closeInterval(row, date) }), person.id);
  return endCampaign(next, 'ejecucion-judicial', person.id, row.id);
}

export function closeCaseOnDeath(state: GameState, row: JudicialCase): GameState {
  return writeJudicialCase(state, { ...row, executionDue: undefined, entryDue: undefined,
    ...(row.verdict ? {} : { verdict: { kind: 'libertad', date: state.currentDate, reason: 'fallecimiento' }, phase: 'sentencia', phaseSince: state.currentDate }),
    custody: closeInterval(row, state.currentDate),
    detention: row.detention ? { ...row.detention, endedOn: state.currentDate } : undefined,
    petition: row.petition ? { ...row.petition, decidedOn: state.currentDate } : undefined,
  });
}

export function pruneJudicialReserve(state: GameState) {
  if (!state.currentDate.endsWith('-01')) return state;
  const cutoff = addMonths(state.currentDate, -24);
  const protectedPeople = new Set(state.judicialCases?.filter(row => !row.verdict || row.entryDue || row.executionDue || currentCustody(row)
    || row.verdict.kind === 'multa' && row.verdict.outstandingUSD > 0).map(row => row.lead.personId));
  const contacts = state.civic.contacts.map(person => person.publicReserveSince && person.publicReserveSince <= cutoff && !person.retiredOn
    && !person.postId && !person.familyRole && !protectedPeople.has(person.id) && person.id !== state.constitution.playerPersonId
    ? { ...person, retiredOn: state.currentDate, publicReserveSince: undefined } : person);
  return { ...state, civic: { ...state.civic, contacts } };
}

export const initialSentenceEntry = (date: string) => addDays(date, 3);
