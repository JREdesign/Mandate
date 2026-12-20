import { daysBetween, formatCalendarDateShort } from './calendar';
import { clamp, round1, signedPoints, sum } from './policies';
import type { OpinionModifier } from './types';

export interface Explanation { value: number; modifiers: OpinionModifier[] }

export function explainTotal(modifiers: OpinionModifier[], min = 0, max = 100): Explanation {
  const result = modifiers.map(row => ({ ...row, value: round1(row.value) })).filter(row => row.value !== 0);
  const raw = round1(sum(result.map(row => row.value)));
  const value = round1(clamp(raw, min, max));
  if (raw !== value) result.push({ id: 'limite', label: 'Límite del indicador', value: round1(value - raw) });
  return { value, modifiers: result };
}

export function fadingModifierValue(modifier: OpinionModifier, date: string) {
  const { fadesFrom, expiresOn, value } = modifier;
  if (!fadesFrom || !expiresOn) return value;
  const duration = daysBetween(fadesFrom, expiresOn);
  return duration > 0 ? value * clamp(daysBetween(date, expiresOn) / duration, 0, 1) : 0;
}

export function activeOpinionModifiers(modifiers: readonly OpinionModifier[], date?: string) {
  if (!date) return [...modifiers];
  return modifiers.filter(row => (!row.expiresOn || row.expiresOn > date) && (!row.fadesFrom || row.fadesFrom <= date))
    .map(row => row.fadesFrom && row.expiresOn ? { ...row, value: fadingModifierValue(row, date),
      detail: [row.detail, `Efecto inicial ${signedPoints(row.value)} pp. Se atenúa hasta el ${formatCalendarDateShort(row.expiresOn)}.`].filter(Boolean).join(' '),
    } : row);
}
