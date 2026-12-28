import { levelFactor } from '../budgetLevels';
import { clamp } from '../policies';
import type { GameState } from '../types';
import { activeForeignEnvoys, authorizedForeignStaff, foreignAreas, foreignMinisterEfficiency } from './service';
import type { ForeignArea, ForeignFacility } from './types';

export const foreignAreaIds = Object.keys(foreignAreas) as ForeignArea[];
export const foreignMaintenancePerUnit = (facility: ForeignFacility) => facility === 'embajada' ? .00029 : .00013;

export function foreignBudgetPlan(state: GameState, serviceReference: number, prices: number, indexedPay: number,
  draft?: Partial<Record<ForeignArea, number>>) {
  const office = state.exterior!;
  const staff = office.workforce.trained;
  const envoys = activeForeignEnvoys(state).length;
  const payroll = (staff * 5_800 + envoys * 2_500) * indexedPay / 1e9;
  const representation = Object.values(office.posts).reduce((sum, post) => sum
    + (post.embassy * foreignMaintenancePerUnit('embajada') + post.consularCapacity * foreignMaintenancePerUnit('consulado'))
      * (post.recall === 'retirada' ? .35 : 1), 0) * prices;
  const trainees = office.workforce.training.reduce((sum, cohort) => sum + cohort.people, 0);
  const training = (Math.min(560, trainees + Math.max(0, authorizedForeignStaff(state) - staff) * .12) * 2_750) / 1e9 * prices;
  const missions = office.missions.filter(mission => !mission.closed).length;
  const need = { servicio: serviceReference, representacion: representation, formacion: training, misiones: (.00030 * missions + .0007) * prices };
  const efficiency = foreignMinisterEfficiency(state);
  const lines = foreignAreaIds.map(id => {
    const level = draft?.[id] ?? office.levels[id];
    const baseline = need[id];
    const planned = baseline * levelFactor(level);
    const capacity = baseline * (id === 'servicio' ? .75 + efficiency * .9 : 1.28 + efficiency * .26);
    const executable = Math.min(planned, capacity);
    return { id, item: foreignAreas[id].item, level, planned, executable, baseline, base: baseline, capacity };
  });
  const monthly = payroll + lines.reduce((sum, line) => sum + line.planned, 0);
  return { payroll, lines, monthly, reference: serviceReference, efficiency };
}

export type ForeignBudgetPlan = ReturnType<typeof foreignBudgetPlan>;

export function executionFraction(plan: ForeignBudgetPlan, area: ForeignArea, payments: Readonly<Record<string, number>>) {
  const base = plan.lines.find(line => line.id === area)!;
  return base.baseline ? clamp((payments[base.item] ?? 0) / base.baseline, 0, 1.5) : 1;
}
