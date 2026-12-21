import { daysBetween, MINUTES_PER_DAY } from '../calendar';

const FAMILIES = {
  adquisiciones: { days: 42, use: .55 },
  ocio: { days: 3, use: .56 },
  atencion: { days: 9, use: .52 },
} as const;

export type SaturationFamily = keyof typeof FAMILIES;
export interface Saturation { load: number; minute: number }
export type Saturations = Partial<Record<SaturationFamily, Saturation>>;
const RECOVERED = .015;

export function simulatedMinute(date: string, minute = 0) {
  return daysBetween('2027-01-01', date) * MINUTES_PER_DAY + Math.floor(minute);
}

export function remainingSaturation(saturations: Saturations, family: SaturationFamily, minute: number) {
  const previous = saturations[family];
  if (!previous) return 0;
  const elapsedDays = Math.max(0, minute - previous.minute) / MINUTES_PER_DAY;
  const remaining = previous.load * 2 ** (-elapsedDays / FAMILIES[family].days);
  return remaining < RECOVERED ? 0 : remaining;
}

/** Time is available for recovery between uses. Splitting a use into adjacent intervals preserves its total. */
export function evaluateUse(saturations: Saturations, family: SaturationFamily, start: number, end: number, intensity: number) {
  const load = remainingSaturation(saturations, family, start);
  const coefficient = FAMILIES[family].use;
  const added = (1 - load) * (1 - (1 - coefficient) ** Math.max(0, intensity));
  return { available: 1 - load, benefit: added / coefficient, next: { load: load + added, minute: end } };
}
