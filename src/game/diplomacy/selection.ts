import { addMonths, formatCalendarDateLong } from '../calendar';
import { startPersonalFinances } from '../personalFinances';
import { knownPersonalityStats } from '../personality';
import { payProfessionalAssessment, payProfessionalExpense, professionalExpenseCovered, professionalExpenseQuote,
  professionalSearchDate } from '../professionalSelection';
import type { GameState } from '../types';
import { activeForeignEnvoys, authorizedEnvoys, createForeignDiplomats, FOREIGN_SHORTLIST_SIZE, foreignCandidateRoster,
  foreignDiplomatPrefix, foreignRecruitmentProblem, selectableForeignCandidate } from './service';

export const foreignSelectionExpenses = { interview: 'Entrevistas del servicio exterior', search: 'Selección extraordinaria del servicio exterior' } as const;
const SEARCH_MONTHS = 2;
const SEARCH_INTERVAL = 12;
const MAX_LIVING_DIPLOMATS = 30;

const vacancies = (state: GameState) => authorizedEnvoys(state) - activeForeignEnvoys(state).length;

export function foreignInterviewQuote(state: GameState, personId: string) {
  const person = foreignCandidateRoster(state).find(row => row.id === personId);
  const costUSD = professionalExpenseQuote(state, 18_000);
  const known = !!person && knownPersonalityStats(state, person).competence !== null;
  const problem = !person ? 'Esta persona ya no está disponible en la selección actual.'
    : known ? 'La competencia de esta persona ya es conocida.'
      : foreignRecruitmentProblem(state) ?? (!professionalExpenseCovered(state, costUSD) ? 'Hacienda no dispone de fondos para pagar la entrevista.' : undefined);
  return { costUSD, problem, known };
}

export function interviewForeignCandidate(state: GameState, personId: string) {
  const quote = foreignInterviewQuote(state, personId);
  if (quote.problem) return state;
  return payProfessionalAssessment(state, personId, {
    ministry: 'exteriores', item: foreignSelectionExpenses.interview, costUSD: quote.costUSD,
    ref: `entrevista-exterior/${personId}`,
  });
}

function archivedCandidates(state: GameState, exclude: readonly string[]) {
  const ids = new Set([...(state.exterior?.envoys ?? []), ...exclude]);
  return state.civic.contacts.filter(person => person.id.startsWith(foreignDiplomatPrefix(state))
    && !ids.has(person.id) && selectableForeignCandidate(person));
}

function generationCapacity(state: GameState) {
  const count = state.civic.contacts.filter(person => person.id.startsWith(foreignDiplomatPrefix(state)) && !person.retiredOn && !person.deceased).length;
  return Math.max(0, MAX_LIVING_DIPLOMATS - count);
}

export function foreignSearchQuote(state: GameState) {
  const office = state.exterior;
  const costUSD = professionalExpenseQuote(state, 135_000);
  const readyOn = professionalSearchDate(state.currentDate, SEARCH_MONTHS);
  const nextAvailable = office?.lastSearchOn ? addMonths(office.lastSearchOn, SEARCH_INTERVAL) : undefined;
  const alternatives = foreignCandidateRoster(state).map(row => row.id);
  const problem = office?.search ? 'Exteriores ya tiene una búsqueda en curso.'
    : foreignRecruitmentProblem(state)
      ?? (nextAvailable && nextAvailable > state.currentDate ? `Podrás encargar otra búsqueda a partir del ${formatCalendarDateLong(nextAvailable)}.`
        : !generationCapacity(state) && !archivedCandidates(state, alternatives).length ? 'Por ahora no hay otros profesionales disponibles para la selección.'
          : !professionalExpenseCovered(state, costUSD) ? 'Hacienda no dispone de fondos para pagar una nueva búsqueda.' : undefined);
  return { costUSD, readyOn, problem, nextAvailable };
}

export function requestForeignCandidates(state: GameState): GameState {
  const quote = foreignSearchQuote(state);
  if (!state.exterior || quote.problem) return state;
  const paid = payProfessionalExpense(state, { ministry: 'exteriores', item: foreignSelectionExpenses.search, costUSD: quote.costUSD,
    ref: `seleccion-exterior/${state.currentDate}` });
  if (paid === state) return state;
  return { ...paid, exterior: { ...state.exterior, lastSearchOn: state.currentDate, search: { orderedOn: state.currentDate, readyOn: quote.readyOn } } };
}

function publishSelection(state: GameState, existing: string[], exclude: readonly string[], size: number) {
  const office = state.exterior!;
  const count = Math.min(size - existing.length, generationCapacity(state));
  const group = createForeignDiplomats(state, count, office.candidateSequence);
  const alternate = archivedCandidates(state, [...existing, ...exclude]).slice(0, size - existing.length - group.length);
  const candidates = [...existing, ...group.map(row => row.id), ...alternate.map(row => row.id)];
  if (!candidates.length) return state;
  const selected = { ...state, exterior: { ...office, candidates, candidateSequence: office.candidateSequence + group.length, lastIntake: state.currentDate } };
  return group.length ? startPersonalFinances({ ...selected, civic: { ...state.civic, contacts: [...state.civic.contacts, ...group] } }) : selected;
}

export function updateEnvoyCandidates(state: GameState): GameState {
  const office = state.exterior;
  if (!office) return state;
  const existing = foreignCandidateRoster(state).map(row => row.id);
  const openings = vacancies(state);
  const search = office.search;
  if (search) {
    if (search.readyOn > state.currentDate) return state;
    const review = openings > 0 ? publishSelection(state, [], existing, Math.min(FOREIGN_SHORTLIST_SIZE, openings + 1)) : state;
    const changed = review !== state;
    const body = changed ? 'La selección ha concluido. Ya puedes consultar a las personas propuestas en Diplomacia.'
      : 'La búsqueda ha terminado. Por el momento no hay otras candidaturas que ofrecer para las plazas disponibles.';
    return { ...review, exterior: { ...review.exterior!, search: undefined }, civic: { ...review.civic, messages: [{
      id: `seleccion-exterior/${search.orderedOn}/resultado`, senderId: state.civic.cabinet.exteriores, title: 'Resultado de la selección del servicio exterior',
      date: state.currentDate, body, topic: 'Asuntos Exteriores', references: [{ kind: 'ministry-tab', id: 'exteriores/diplomacia' }],
    }, ...review.civic.messages] } };
  }
  if (existing.length >= 2 || openings <= 0 || addMonths(office.lastIntake, 12) > state.currentDate) return state;
  if (!generationCapacity(state) && !archivedCandidates(state, existing).length) return state;
  return publishSelection(state, existing, [], FOREIGN_SHORTLIST_SIZE);
}
