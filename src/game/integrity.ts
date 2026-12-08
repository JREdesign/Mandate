import { addDays } from './calendar';
import { clamp, round1 } from './policies';
import type { CivicState, OpinionModifier, PoliticalContact } from './types';

export function corruptionFactors(civic: CivicState, person?: PoliticalContact): OpinionModifier[] {
  const { base, incidents } = civic.corruption;
  const rows = [{ id: 'base', label: 'Percepción de partida', value: base }, ...incidents];
  if (person) {
    const level = corruptionIndex(civic);
    rows.push({ id: 'exigencia', label: 'Exigencia personal de integridad', value: round1(level * (person.integrity - 55) / 160) },
      { id: 'distancia', label: 'Distancia con el Gobierno', value: round1(Math.abs(person.axis - civic.president.axis) * .035) });
  }
  return rows;
}

export function corruptionIndex(civic: CivicState, person?: PoliticalContact): number {
  return round1(clamp(corruptionFactors(civic, person).reduce((sum, m) => sum + m.value, 0)));
}

export function recordCorruption(civic: CivicState, date: string, id: string, label: string, points: number): CivicState {
  const previous = civic.corruption.incidents.find(m => m.id === id);
  const effect = { id, label, value: Math.min(40, points + (previous?.value ?? 0)), expiresOn: addDays(date, 365),
    detail: 'Su peso disminuye cada mes y desaparece tras un año sin nuevos incidentes de este origen.' };
  return { ...civic, corruption: { ...civic.corruption, incidents: [...civic.corruption.incidents.filter(m => m.id !== id), effect] } };
}

export function ageCorruption(civic: CivicState, date: string): CivicState['corruption'] {
  const active = civic.corruption.incidents.filter(m => !m.expiresOn || m.expiresOn > date);
  return { ...civic.corruption, incidents: date.endsWith('-01') ? active.map(m => ({ ...m, value: round1(m.value * .94) })) : active };
}
