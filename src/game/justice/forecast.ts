import { addMonths } from '../calendar';
import { ministryPlans } from '../finance/spending';
import type { GameState } from '../types';
import { PRISON_CUSTODY, type JusticeBudgetPlan } from './budget';
import { closeJustice, justiceCut, prisonOccupancy } from './model';

const MONTHS = 6;

function paymentReference(state: GameState, plan: JusticeBudgetPlan) {
  const prior = state.finance?.monthly.at(-1)?.paidLines;
  const scheduled = [
    ...Object.entries(plan.requirements),
    ...plan.lines.map(line => [line.item, line.executable] as const),
  ];
  return Object.fromEntries(scheduled.map(([id, amount]) => {
    const key = 'justicia/' + id;
    return [key, prior ? prior[key] ?? 0 : amount];
  }));
}

export function compareJusticeOutlook(state: GameState, proposed: GameState) {
  if (!state.justice || !state.territorialEconomy) return;
  const plan = ministryPlans(state).justicia.justice;
  if (!plan) return;
  const payments = paymentReference(state, plan);
  const project = (start: GameState) => {
    let snapshot = start;
    for (let month = 1; month <= MONTHS; month++) {
      const currentDate = addMonths(state.currentDate.slice(0, 7) + '-01', month);
      snapshot = closeJustice({ ...snapshot, currentDate }, plan, payments, undefined, false);
    }
    return { cut: justiceCut(snapshot)!, custody: ministryPlans(snapshot).justicia.justice?.requirements[PRISON_CUSTODY] ?? 0 };
  };
  const before = project(state);
  const after = project(proposed);
  return {
    delay: after.cut.days - before.cut.days,
    occupancy: (prisonOccupancy(after.cut) ?? 0) - (prisonOccupancy(before.cut) ?? 0),
    trust: after.cut.trust - before.cut.trust,
    rehabilitation: after.cut.rehabilitation - before.cut.rehabilitation,
    annualCustody: (after.custody - before.custody) * 12,
    months: MONTHS,
  };
}
