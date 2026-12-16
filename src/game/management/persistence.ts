import { clamp } from '../policies';

export interface SituationObservation {
  /** Current severity, excluding short-term changes. Used for the inherited baseline. */
  severity: number;
  adverse: number;
  favorable: number;
  adverseLabel: string;
  favorableLabel: string;
  detail: string;
}

export interface SituationMemory {
  level: number;
  responsibility: number;
  inherited?: number;
  observation?: SituationObservation;
  adverseLabel?: string;
  favorableLabel?: string;
}

export const unit = (value: number) => clamp(value, 0, 1);
export const ramp = (value: number, start: number, full: number) => unit((value - start) / (full - start));

export function fullMonthsSince(from: string, closedOn: string) {
  const first = from.slice(0, 7) + '-01';
  return Math.max(0, (Number(closedOn.slice(0, 4)) - Number(first.slice(0, 4))) * 12
    + Number(closedOn.slice(5, 7)) - Number(first.slice(5, 7)) - Number(from !== first));
}

function approach(current: number, target: number) {
  const easing = current * target < 0 || Math.abs(target) < Math.abs(current) ? .22 : .16;
  const next = current + (target - current) * easing;
  return Math.abs(next) < .005 ? 0 : next;
}

export function startSituation(previous?: SituationMemory, opening?: SituationObservation): SituationMemory {
  return {
    ...previous, level: previous?.level ?? 0, responsibility: 0,
    inherited: opening?.severity,
  };
}

/** Targets are bounded intensities. A closure approaches a target once, regardless of clock speed. */
export function reviewSituation(prior: SituationMemory, observation: SituationObservation | undefined, monthsInOffice: number): SituationMemory {
  if (!observation) return { ...prior, level: approach(prior.level, 0), responsibility: approach(prior.responsibility, 0), observation };
  const inherited = prior.inherited ?? observation.severity;
  const grace = 1 - ramp(monthsInOffice, 3, 12);
  const maturation = ramp(monthsInOffice, 1, 6);
  const adverse = Math.max(0, observation.adverse - inherited * grace);
  const recovery = .70 * ramp(inherited - observation.severity, .12, .70) * (1 - observation.adverse);
  const reward = Math.max(observation.favorable, recovery);
  return {
    inherited, observation,
    level: approach(prior.level, observation.favorable - observation.adverse),
    responsibility: approach(prior.responsibility, (reward - adverse) * maturation),
    adverseLabel: observation.adverse >= .08 ? observation.adverseLabel : prior.adverseLabel ?? observation.adverseLabel,
    favorableLabel: observation.favorable >= .08 || recovery >= .08
      ? observation.favorableLabel : prior.favorableLabel ?? observation.favorableLabel,
  };
}
