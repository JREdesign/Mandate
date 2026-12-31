import { GRADES, type ActivityState, type Counts, type Grade, type Staffing } from './types';

export function count(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** Largest remainders keep integer totals exact when allocating people. */
export function allocatePeople(total: number, weights: readonly number[]): number[] {
  const scale = count(weights);
  if (!scale || total <= 0) return weights.map(() => 0);
  const exact = weights.map(weight => total * weight / scale);
  const allocated = exact.map(Math.floor);
  const remainders = exact.map((value, i) => ({ index: i, remainder: value - allocated[i] }));
  remainders.sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let i = 0, left = total - count(allocated); i < left; i++) allocated[remainders[i].index]++;
  return allocated;
}

export function allocateGrades(total: number, weights: Readonly<Counts>): Counts {
  const [basic, medium, high] = allocatePeople(total, weights);
  return [basic, medium, high];
}

export function emptyStaff(): Staffing {
  return [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
}

export function employment(activity: Pick<ActivityState, 'staff'>): Counts {
  const { staff } = activity;
  return [staff[0][0], staff[0][1] + staff[1][1], staff[0][2] + staff[1][2] + staff[2][2]];
}

export function vacancies(activity: ActivityState): Counts {
  const { jobs, staff } = activity;
  return [jobs[0] - count(staff[0]), jobs[1] - count(staff[1]), jobs[2] - count(staff[2])];
}

const SPECIALIZED_FIRST = [2, 1, 0] as const;
const WORKFLOW_WEIGHTS: Counts = [1, 1.15, 1.35];
const MONTHLY_JOB_TURNOVER = .012;
const MONTHLY_VACANCY_FILL = .48;

/** With enough candidates, monthly hires into open posts replace the workers who leave. */
export function jobsWithReplacementVacancies(staff: Staffing): Counts {
  const vacanciesPerWorker = MONTHLY_JOB_TURNOVER / ((1 - MONTHLY_JOB_TURNOVER) * MONTHLY_VACANCY_FILL);
  return staff.map(row => {
    const employed = count(row);
    return employed + Math.round(employed * vacanciesPerWorker);
  }) as Counts;
}

export function staffingRatio(activity: Pick<ActivityState, 'jobs' | 'staff'>): number {
  const weightedJobs = GRADES.reduce<number>((sum, grade) => sum + activity.jobs[grade] * WORKFLOW_WEIGHTS[grade], 0);
  const filled = GRADES.reduce<number>((sum, grade) => sum + count(activity.staff[grade]) * WORKFLOW_WEIGHTS[grade], 0);
  return weightedJobs ? Math.min(1, filled / weightedJobs) : 0;
}

function removeWorkers(row: Counts, grade: Grade, limit: number): number {
  const removed = Math.min(row[grade], limit);
  row[grade] -= removed;
  return removed;
}

export function matchWorkers(active: Counts, activities: Record<string, ActivityState>): Record<string, ActivityState> {
  const result = Object.fromEntries(Object.entries(activities).map(([id, activity]) => [id, {
    ...activity, staff: activity.staff.map(row => [...row] as Counts) as Staffing,
  }]));
  const priority = (activity: ActivityState) => activity.demand * activity.productivity / Math.max(activity.capacity, .001);
  const hiringOrder = Object.values(result).sort((a, b) => priority(b) - priority(a));
  const reductionOrder = [...hiringOrder].reverse();
  const available: Counts = [...active];

  for (const activity of hiringOrder) {
    for (const required of GRADES) {
      const row = activity.staff[required];
      let extra = Math.max(0, count(row) - activity.jobs[required]);
      for (const grade of SPECIALIZED_FIRST) extra -= removeWorkers(row, grade, extra);
    }
    const workers = employment(activity);
    for (const grade of GRADES) available[grade] -= workers[grade];
  }

  for (const grade of GRADES) {
    for (const activity of reductionOrder) {
      if (available[grade] >= 0) break;
      for (const required of GRADES) {
        available[grade] += removeWorkers(activity.staff[required], grade, Math.max(0, -available[grade]));
      }
    }
  }

  for (const required of SPECIALIZED_FIRST) {
    // When the matching grade is scarce, some workers can move out of posts below their qualification.
    let unmet = hiringOrder.reduce((sum, activity) => sum + vacancies(activity)[required], 0) - available[required];
    for (const activity of reductionOrder) {
      if (unmet <= 0) break;
      for (const lower of GRADES.slice(0, required)) {
        const row = activity.staff[lower];
        const freed = removeWorkers(row, required, Math.min(unmet, Math.ceil(row[required] * .10)));
        available[required] += freed;
        unmet -= freed;
      }
    }

    for (const activity of hiringOrder) {
      const row = activity.staff[required];
      const open = activity.jobs[required] - count(row);
      let offers = Math.ceil(open * MONTHLY_VACANCY_FILL);
      for (const grade of GRADES.slice(required)) {
        const hires = Math.min(offers, available[grade]);
        row[grade] += hires;
        available[grade] -= hires;
        offers -= hires;
      }
    }
  }
  // Workers between jobs stay active and can be matched again at the next cutoff.
  for (const activity of hiringOrder) {
    for (const row of activity.staff) {
      for (const grade of GRADES) row[grade] -= Math.round(row[grade] * MONTHLY_JOB_TURNOVER);
    }
  }
  return result;
}
