import { budgetLineName, type BudgetCommitment } from './commitmentActions';
import { quoteInteriorBudget } from './interior/portfolio';
import { quoteJusticeBudget } from './justice/portfolio';
import { ministryPlans } from './finance/spending';
import type { GameState } from './types';

/** Use the same annual allocation comparison as the budget adjustment window. */
export function quoteCommitmentBudget(state: GameState, condition: BudgetCommitment) {
  if (!state.finance || !state.territorialEconomy || !budgetLineName(state, condition)) return;
  const { ministryId, area, threshold } = condition;
  if (ministryId === 'interior') {
    if (state.interior?.nationId !== state.playerNationId) return;
    const quote = quoteInteriorBudget(state, area, threshold);
    if (quote) return { before: quote.before, after: quote.after, annualChange: quote.difference };
  } else if (ministryId === 'justicia') {
    if (state.justice?.nationId !== state.playerNationId) return;
    const quote = quoteJusticeBudget(state, area, threshold);
    if (quote) return { before: quote.before, after: quote.after, annualChange: quote.change };
  } else if (state.exterior?.nationId === state.playerNationId) {
    const before = ministryPlans(state).exteriores.exterior?.lines.find(line => line.id === area);
    const after = ministryPlans(state, undefined, undefined, undefined, undefined, { [area]: threshold }).exteriores.exterior?.lines.find(line => line.id === area);
    if (before && after) return { before, after, annualChange: (after.planned - before.planned) * 12 };
  }
}
