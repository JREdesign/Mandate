import { LAW_BY_ID } from './civicData';
import type { BillText, CivicState } from './types';

export const clamp = (n: number, min = 0, max = 100) => Math.min(max, Math.max(min, n));
export const round1 = (n: number) => (Math.round(n * 10) + 0) / 10;
export const round2 = (n: number) => (Math.round(n * 100) + 0) / 100;
export const round3 = (n: number) => (Math.round(n * 1000) + 0) / 1000;
export const sum = (values: number[]) => values.reduce((total, n) => total + n, 0);
const policyNumber = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const pointsNumber = new Intl.NumberFormat('es-ES', { minimumFractionDigits: 1, maximumFractionDigits: 1, signDisplay: 'exceptZero' });

export function signedPoints(value: number): string {
  return pointsNumber.format(value).replace('-', '−');
}

export function billValue(text: BillText): number {
  const control = LAW_BY_ID[text.lawId].control;
  return text.value ?? control?.proposal ?? (text.amended ? .6 : 1);
}

export function currentValue(civic: CivicState, lawId: string): number {
  const law = LAW_BY_ID[lawId];
  const text = civic.enacted[law.policyId];
  if (text) return text.lawId === lawId ? billValue(text) : 0;
  return law.control?.baseline ?? 0;
}

export function validValue(lawId: string, value: number): boolean {
  const control = LAW_BY_ID[lawId]?.control;
  if (!control || !Number.isFinite(value) || value < control.min || value > control.max) return false;
  return Math.abs((value - control.min) / control.step - Math.round((value - control.min) / control.step)) < 1e-6;
}

export function policyMagnitude(text: BillText): number {
  const control = LAW_BY_ID[text.lawId].control;
  return control ? (billValue(text) - control.baseline) / control.effectUnit : billValue(text);
}

export function billAxis(text: BillText, civic?: CivicState): number {
  const law = LAW_BY_ID[text.lawId];
  const from = civic ? currentValue(civic, law.id) : law.control?.baseline ?? 0;
  const direction = Math.sign(billValue(text) - from);
  return Math.round(law.axis * direction);
}

export function policyIntensity(text: BillText, fromValue?: number): number {
  const law = LAW_BY_ID[text.lawId];
  if (!law.control) return Math.min(1.5, billValue(text));
  const difference = Math.abs(billValue(text) - (fromValue ?? law.control.baseline)) / law.control.effectUnit;
  return Math.min(2.5, Math.sqrt(difference) * .55);
}

export function policyEffects(text: BillText) {
  const law = LAW_BY_ID[text.lawId];
  const magnitude = policyMagnitude(text);
  return {
    budget: round3(law.budget * magnitude), growth: round3(law.growth * magnitude),
    inflation: round3(law.inflation * magnitude), stability: round2(law.stability * magnitude),
    technology: round2((law.technology ?? 0) * magnitude),
  };
}

export function policyChange(text: BillText, previous?: BillText) {
  const next = policyEffects(text);
  if (!previous) return next;
  const old = policyEffects(previous);
  return {
    budget: round3(next.budget - old.budget), growth: round3(next.growth - old.growth),
    inflation: round3(next.inflation - old.inflation), stability: round2(next.stability - old.stability),
    technology: round2(next.technology - old.technology),
  };
}

export function valueLabel(lawId: string, value: number): string {
  const control = LAW_BY_ID[lawId].control;
  if (!control) return value < 1 ? 'Aplicación parcial' : 'Aplicación completa';
  return control.variants?.[value] ?? `${policyNumber.format(value)} ${control.unit}`;
}

export function lawTitle(text: BillText): string {
  return `${LAW_BY_ID[text.lawId].title} · ${valueLabel(text.lawId, billValue(text))}`;
}
