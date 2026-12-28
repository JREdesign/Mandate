import { addMonths } from './calendar';
import { post } from './finance/ledger';
import type { MinistryId } from './ministries';
import { professionalAssessmentDate, recordProfessionalAssessment } from './professionalService';
import type { GameState } from './types';

export interface ProfessionalSearch { orderedOn: string; readyOn: string }

export function professionalSearchDate(date: string, preparationMonths: number) {
  const first = `${date.slice(0, 7)}-01`;
  return addMonths(first, preparationMonths + Number(date !== first));
}

export function professionalExpenseQuote(state: GameState, baseUSD: number) {
  return Math.round(baseUSD * (state.territorialEconomy?.priceIndex ?? 1));
}

export function professionalExpenseCovered(state: GameState, costUSD: number) {
  return !!state.finance && (state.nations[state.playerNationId]?.treasury ?? 0) >= costUSD / 1e9;
}

export function payProfessionalExpense(state: GameState, terms: { costUSD: number; ministry: MinistryId; item: string; ref: string; entity?: string }) {
  if (!professionalExpenseCovered(state, terms.costUSD)) return state;
  return post(state, [{ kind: 'gasto', ministry: terms.ministry, item: terms.item, ref: terms.ref, entity: terms.entity, amount: terms.costUSD / 1e9 }]);
}

export function payProfessionalAssessment(state: GameState, personId: string, terms: Parameters<typeof payProfessionalExpense>[1]) {
  if (professionalAssessmentDate(state, personId)) return state;
  const paid = payProfessionalExpense(state, { ...terms, entity: personId });
  return paid !== state ? recordProfessionalAssessment(paid, personId) : state;
}
