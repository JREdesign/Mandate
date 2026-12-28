import { addDays } from './calendar';
import { clamp, round1 } from './policies';
import type { CivicState, OpinionModifier, PoliticalContact } from './types';

export function corruptionFactors(civic: CivicState, person?: PoliticalContact): OpinionModifier[] {
  const { base, incidents } = civic.corruption;
  const rows: OpinionModifier[] = [{ id: 'base', label: 'Percepción de partida', value: base }, ...incidents.filter(row => !row.id.startsWith('sospecha/'))];
  const suspicions = round1(incidents.filter(row => row.id.startsWith('sospecha/')).reduce((sum, row) => sum + row.value, 0));
  if (suspicions) rows.push({ id: 'sospechas', label: 'Sospechas de trato de favor', value: suspicions,
    detail: 'Recoge sospechas acumuladas que pierden peso con el tiempo. Una sospecha no identifica por sí sola un hecho probado.' });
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
  if (!date.endsWith('-01')) return { ...civic.corruption, incidents: active };
  const real = civic.corruption.realByPerson;
  return { ...civic.corruption, incidents: active.map(m => ({ ...m, value: round1(m.value * .94) })),
    ...(real && { realByPerson: Object.fromEntries(Object.entries(real).flatMap(([id, value]) => {
      const after = round1(Math.max(0, value * .91 - .15));
      return after ? [[id, after]] : [];
    })) }) };
}

export const realCorruptionIndex = (civic: CivicState, personId: string) => civic.corruption.realByPerson?.[personId] ?? 0;

export function increaseRealCorruption(civic: CivicState, personId: string, points: number): CivicState {
  const value = round1(clamp(realCorruptionIndex(civic, personId) + points));
  return { ...civic, corruption: { ...civic.corruption, realByPerson: { ...civic.corruption.realByPerson, [personId]: value } } };
}
