import { inactiveAtStart, TAX_BASES } from './finance/catalog';
import { LAW_BY_ID } from './civicData';
import type { BillText, CivicState } from './types';
import { isTransportLaw, transportOpening } from './transport/profiles';
import { interiorOpening } from './interior/profile';
import { openingPresidentialPay, PRESIDENTIAL_REMUNERATION } from './finance/remunerationLaw';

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

export function taxActive(civic: CivicState, id: string) {
  return Object.hasOwn(TAX_BASES, id) && currentValue(civic, id) > 0;
}

export function taxProposal<T extends BillText>(civic: CivicState, text: T): T {
  if (!Object.hasOwn(TAX_BASES, text.lawId)) return text;
  const value = billValue(text);
  const taxAction = value === 0 ? 'suprimir' : taxActive(civic, text.lawId) ? 'modificar' : 'crear';
  return text.value === value && text.taxAction === taxAction ? text : { ...text, value, taxAction };
}

export function billValue(text: BillText): number {
  if (text.taxAction === 'suprimir') return 0;
  const control = LAW_BY_ID[text.lawId].control;
  return text.value ?? control?.proposal ?? (text.amended ? .6 : 1);
}

export function currentValue(civic: CivicState, lawId: string): number {
  const law = LAW_BY_ID[lawId];
  const text = civic.enacted[law.policyId];
  if (text) return text.lawId === lawId ? billValue(text) : 0;
  return openingLawValue(lawId, civic.nationId);
}

export function openingLawValue(lawId: string, nationId?: string): number {
  if (lawId === PRESIDENTIAL_REMUNERATION) return openingPresidentialPay(nationId ?? '724');
  if (isTransportLaw(lawId)) return transportOpening(nationId, lawId);
  return inactiveAtStart.includes(lawId) ? 0 : interiorOpening(nationId, lawId) ?? LAW_BY_ID[lawId].control?.baseline ?? 0;
}

export function currentProvisions(civic: CivicState, lawId: string): Record<string, number> {
  const law = LAW_BY_ID[lawId];
  return civic.enacted[law.policyId]?.provisions ?? Object.fromEntries((law.provisions ?? []).map(row => [row.id, row.baseline]));
}

export function validProvisions(lawId: string, values?: Record<string, number>) {
  const rows = LAW_BY_ID[lawId]?.provisions;
  if (!rows) return values === undefined;
  return !!values && Object.keys(values).length === rows.length && rows.every(row => Object.hasOwn(values, row.id)
    && Number.isInteger(values[row.id]) && values[row.id] >= 0 && values[row.id] < row.options.length);
}

export function changedProvisions(text: BillText) {
  return (LAW_BY_ID[text.lawId].provisions ?? []).filter(row => text.provisions
    && text.provisions[row.id] !== (text.previousProvisions?.[row.id] ?? row.baseline));
}

export function validValue(lawId: string, value: number): boolean {
  if (lawId === PRESIDENTIAL_REMUNERATION) return Number.isSafeInteger(value) && value >= 0;
  const control = LAW_BY_ID[lawId]?.control;
  if (!control || !Number.isFinite(value) || value < control.min || value > control.max) return false;
  if (value > 0 && control.minimumActive !== undefined && value < control.minimumActive) return false;
  return Math.abs((value - control.min) / control.step - Math.round((value - control.min) / control.step)) < 1e-6;
}

function policyScaleValue(lawId: string, value: number) {
  return value === 0 ? LAW_BY_ID[lawId].control?.zeroEquivalent ?? value : value;
}

export function policyMagnitude(text: BillText): number {
  const control = LAW_BY_ID[text.lawId].control;
  return control ? (billValue(text) - control.baseline) / control.effectUnit : billValue(text);
}

export function billAxis(text: BillText, civic?: CivicState): number {
  const law = LAW_BY_ID[text.lawId];
  const from = civic ? currentValue(civic, law.id) : law.control?.baseline ?? 0;
  const direction = policyDirection(text, from);
  return Math.round(law.axis * direction);
}

export function policyDirection(text: BillText, from?: number) {
  const law = LAW_BY_ID[text.lawId];
  if (text.provisions) {
    return Math.sign(sum(changedProvisions(text).map(row =>
      (text.provisions![row.id] - (text.previousProvisions?.[row.id] ?? row.baseline)) * row.weight)));
  }
  return Math.sign(policyScaleValue(law.id, billValue(text)) - policyScaleValue(law.id, from ?? law.control?.baseline ?? 0));
}

export function policyIntensity(text: BillText, fromValue?: number): number {
  const law = LAW_BY_ID[text.lawId];
  if (text.provisions) {
    return Math.min(2.5, Math.sqrt(sum(changedProvisions(text).map(row =>
      Math.abs(text.provisions![row.id] - (text.previousProvisions?.[row.id] ?? row.baseline)) * row.weight * 3))) * .75);
  }
  if (!law.control) return Math.min(1.5, billValue(text));
  const difference = Math.abs(policyScaleValue(law.id, billValue(text)) - policyScaleValue(law.id, fromValue ?? law.control.baseline)) / law.control.effectUnit;
  return Math.min(2.5, Math.sqrt(difference) * .55);
}

export function policyEffects(text: BillText) {
  const law = LAW_BY_ID[text.lawId];
  if (Object.hasOwn(TAX_BASES, text.lawId)) return { budget: 0, growth: 0, inflation: 0, stability: 0, technology: 0 };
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
  if (value === 0 && control.zeroEquivalent) return lawId === 'itv' ? 'Sin inspección obligatoria' : 'Sin límite general';
  return control.variants?.[value] ?? `${policyNumber.format(value)} ${control.unit}`;
}

export function lawTitle(text: BillText): string {
  if (text.provisions) return LAW_BY_ID[text.lawId].title;
  if (text.taxAction === 'suprimir' || Object.hasOwn(TAX_BASES, text.lawId) && billValue(text) === 0) {
    return 'Supresión · ' + LAW_BY_ID[text.lawId].title;
  }
  if (text.taxAction === 'crear') return 'Creación · ' + LAW_BY_ID[text.lawId].title + ' · ' + valueLabel(text.lawId, billValue(text));
  return `${LAW_BY_ID[text.lawId].title} · ${valueLabel(text.lawId, billValue(text))}`;
}
