import { LAW_BY_ID } from './civicData';
import type { CommitmentCondition } from './commitments';
import { canTakeDirectExecutiveDecision } from './constitution/rules';
import { foreignAreas } from './diplomacy/service';
import { areaName } from './interior/budget';
import { INTERIOR_BY_AREA } from './interior/profile';
import type { DialogueTopic } from './interlocution';
import { JUSTICE_BY_AREA } from './justice/profile';
import { getMinistryById, type MinistryId } from './ministries';
import type { GameState } from './types';

export type BudgetCommitment = Extract<CommitmentCondition, { kind: 'allocation' }>;
type LawCommitment = Extract<CommitmentCondition, { kind: 'bill' }>;
type AllocationTarget<T> = T extends BudgetCommitment ? Pick<T, 'kind' | 'ministryId' | 'area'> : never;
export type CommitmentDestination =
  | AllocationTarget<BudgetCommitment>
  | LawCommitment & { archived: boolean };

export function budgetLineName(state: GameState, target: Extract<CommitmentDestination, { kind: 'allocation' }>) {
  if (target.ministryId === 'interior') return Object.hasOwn(INTERIOR_BY_AREA, target.area) ? areaName(state, target.area) : undefined;
  if (target.ministryId === 'exteriores') return foreignAreas[target.area]?.item;
  return JUSTICE_BY_AREA[target.area]?.[1];
}

export const actionCategory = (category: string, ministryId?: MinistryId) =>
  ministryId ? `${getMinistryById(ministryId).name} · ${category}` : category;

export function commitmentAction(state: GameState, condition: CommitmentCondition) {
  if (condition.kind === 'payment') return { title: 'Pago acordado', category: 'Patrimonio', ministryId: undefined };
  if (condition.kind === 'bill') {
    const law = LAW_BY_ID[condition.lawId];
    return { title: law?.title, ministryId: law?.ministry, category: 'Leyes' };
  }
  return { title: budgetLineName(state, condition), ministryId: condition.ministryId, category: 'Presupuestos' };
}

export function commitmentActionLabel(state: GameState, topic: DialogueTopic, condition = topic.demand) {
  if (!condition) return topic.title;
  if (condition.kind === 'payment') return `Pago de ${condition.amountUSD.toLocaleString('es-ES')} USD`;
  const action = commitmentAction(state, condition);
  return `${actionCategory(action.category, action.ministryId ?? topic.ministryId)} · ${action.title ?? topic.title}`;
}

/** Resolve the exact line or legislative record without executing it. */
export function commitmentDestination(state: GameState, condition: CommitmentCondition): CommitmentDestination | undefined {
  if (condition.kind === 'payment') return;
  if (condition.kind === 'allocation') {
    const { ministryId } = condition;
    const model = { interior: state.interior, justicia: state.justice, exteriores: state.exterior }[ministryId];
    if (model?.nationId !== state.playerNationId || !state.finance || !state.territorialEconomy
        || !canTakeDirectExecutiveDecision(state) || !budgetLineName(state, condition)) return;
    switch (condition.ministryId) {
      case 'interior': return { kind: 'allocation', ministryId: condition.ministryId, area: condition.area };
      case 'justicia': return { kind: 'allocation', ministryId: condition.ministryId, area: condition.area };
      case 'exteriores': return { kind: 'allocation', ministryId: condition.ministryId, area: condition.area };
    }
  }
  if (!Object.hasOwn(LAW_BY_ID, condition.lawId)) return;
  const matches = (bill: { id: string; lawId: string }) => bill.id === condition.billId && bill.lawId === condition.lawId;
  if (state.civic.bills.some(matches)) return { ...condition, archived: false };
  if (state.civic.history.some(matches)) return { ...condition, archived: true };
}
