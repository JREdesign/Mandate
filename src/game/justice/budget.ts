import { MAX_LEVEL, MIN_LEVEL, OPENING_LEVEL, levelFactor } from '../budgetLevels';
import { addMonths } from '../calendar';
import { advanceCapacity } from '../capacityGoals';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { latestEconomy } from '../economy/accounts';
import { clamp, currentValue, sum } from '../policies';
import type { GameState } from '../types';
import { justiceUpkeep } from './inventory';
import { JUDGE_GOAL } from './laws';
import { JUSTICE_AREAS, JUSTICE_BY_AREA, justiceProfile, type JusticeArea, type JusticeLevels } from './profile';

export const JUDGE_PAY = 'Nómina judicial';
export const JUSTICE_OPERATION = 'Operación de ampliaciones judiciales';
export const JUSTICE_UPKEEP = 'Conservación de ampliaciones judiciales';
export const PRISON_CUSTODY = 'Custodia penitenciaria';

export function justiceLevel(state: GameState, id: JusticeArea) {
  const inherited = state.finance?.funding.justicia ?? 100;
  return state.justice?.levels[id] ?? clamp(Math.round(OPENING_LEVEL + (inherited - 100) / 2), MIN_LEVEL, MAX_LEVEL);
}

export const judgeTarget = (state: GameState) => currentValue(state.civic, JUDGE_GOAL);

export function justiceBudgetPlan(state: GameState, input: {
  services: number; protectedServices: number; payroll: number; indexedPay: number; ceiling: number; prices: number;
}, draft?: JusticeLevels, closesOn?: string) {
  const profile = justiceProfile(state.playerNationId);
  if (!profile || !state.territorialEconomy) return;
  const { services, protectedServices, payroll, indexedPay, ceiling, prices } = input;
  const baseline = Math.min(payroll, profile.judges * profile.judgePayUSD * indexedPay / 1e9);
  const judgePay = baseline / profile.judges;
  const latest = state.justice?.monthly.at(-1) ?? state.justice?.opening;
  const judges = latest?.judges ?? profile.judges;
  const facilities = justiceUpkeep(state, closesOn);
  const reference = services * .73;
  const delivery = clamp(ceiling / Math.max(.001, reference), .15, 1.32);
  const lines = JUSTICE_AREAS.map(([id, name, weight]) => {
    const level = draft?.[id] ?? justiceLevel(state, id);
    const base = services * .35 * weight / 100;
    const planned = base * levelFactor(level);
    const capacity = base * delivery * 1.3;
    return { id, name, level, item: 'Justicia · ' + name, base, planned, capacity, executable: Math.min(planned, capacity) };
  });
  const custodyBase = protectedServices * .18;
  const custodyCost = custodyBase * (latest?.prisoners ?? profile.prisoners) / profile.prisoners;
  const requirements = { Personal: payroll - baseline, [JUDGE_PAY]: judges * judgePay, 'Servicios regulados': protectedServices - custodyBase,
    [PRISON_CUSTODY]: custodyCost,
    [JUSTICE_OPERATION]: facilities.operation * prices, [JUSTICE_UPKEEP]: facilities.upkeep * prices };
  return { lines, requirements, adjustable: sum(lines.map(line => line.planned)), judgePay,
    executed: sum(lines.map(line => line.executable)) + protectedServices - custodyBase + custodyCost, reference };
}

export type JusticeBudgetPlan = NonNullable<ReturnType<typeof justiceBudgetPlan>>;

export function qualifiedForJustice(state: GameState) {
  const national = state.territorialEconomy && latestEconomy(state.territorialEconomy).national;
  return national ? Math.max(0, national.active[2] - national.employed[2]) : 0;
}

export function judgeIntake(state: GameState, delivery: number, paidShare: number) {
  const capacity = justiceProfile(state.playerNationId)?.trainingMonthly ?? 0;
  return Math.floor(Math.min(qualifiedForJustice(state) * .006, capacity * clamp(delivery, 0, 1.35) * paidShare));
}

export function judgeStaffingOutlook(state: GameState, target: number, plan: JusticeBudgetPlan) {
  const justice = state.justice, profile = justiceProfile(state.playerNationId);
  if (!justice || !profile) return;
  let active = (justice.monthly.at(-1) ?? justice.opening).judges, pending = justice.training;
  if (active >= target) return;
  const actual = state.finance?.monthly.at(-1)?.paidLines;
  const wage = plan.requirements[JUDGE_PAY];
  const paidShare = actual && wage > 0 ? clamp((actual['justicia/' + JUDGE_PAY] ?? 0) / wage, 0, 1) : 1;
  const intake = judgeIntake(state, justice.delivered.tribunales ?? 1, paidShare);
  for (let month = 1; month <= 120; month++) {
    const date = addMonths(state.currentDate.slice(0, 7) + '-01', month);
    const step = advanceCapacity(date, active, target, pending, {
      monthlyIntake: intake, deployable: intake, trainingMonths: profile.trainingMonths, turnover: profile.turnover,
    });
    ({ active, pending } = step);
    if (active >= target) return date;
  }
}

export function justiceBudgetAvailable(state: GameState, id: JusticeArea, level: number, allowCurrent = false) {
  return state.phase === 'playing' && !!state.finance && !!state.justice && canTakeDirectExecutiveDecision(state)
    && Object.hasOwn(JUSTICE_BY_AREA, id) && Number.isInteger(level) && level >= MIN_LEVEL && level <= MAX_LEVEL
    && (allowCurrent || level !== justiceLevel(state, id));
}
