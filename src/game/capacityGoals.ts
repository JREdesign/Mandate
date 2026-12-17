import { addMonths } from './calendar';

export interface TrainingCohort { graduatesOn: string; people: number }

/** Targets change the next intake. Mature cohorts and normal turnover govern service. */
export function advanceCapacity(date: string, count: number, goal: number, training: readonly TrainingCohort[],
  options: { monthlyIntake: number; deployable: number; trainingMonths: number; turnover: number }) {
  const exits = Math.min(count, Math.round(count * options.turnover));
  const mature = training.filter(row => row.graduatesOn <= date).reduce((sum, row) => sum + row.people, 0);
  const pending = training.filter(row => row.graduatesOn > date);
  const entries = Math.max(0, Math.min(mature, goal - count + exits, options.deployable));
  const active = count - exits + entries;
  const remaining = goal - active - pending.reduce((sum, row) => sum + row.people, 0) + exits * (options.trainingMonths + 1);
  const admitted = Math.max(0, Math.min(Math.floor(options.monthlyIntake), remaining));
  if (admitted) pending.push({ graduatesOn: addMonths(date, options.trainingMonths), people: admitted });
  return { active, pending, entries, exits, admitted };
}
