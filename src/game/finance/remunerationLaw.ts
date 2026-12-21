import type { LawDefinition } from '../measures';
import { SPAIN } from './spain';

export const PRESIDENTIAL_REMUNERATION = 'remuneracion-presidencial';
export const SALARY_EDITOR_STEP = 1_000;

export function openingPresidentialPay(nationId?: string) {
  return nationId === '724' ? SPAIN.presidentialSalaryAnnualUSD : 0;
}

export const PRESIDENTIAL_REMUNERATION_LAW: LawDefinition = {
  id: PRESIDENTIAL_REMUNERATION, policyId: PRESIDENTIAL_REMUNERATION, ministry: 'hacienda', issue: 'fiscalidad',
  parliamentaryReservation: true, dimension: 'economica', axis: 0, budget: 0, growth: 0, inflation: 0, stability: 0,
  title: 'Remuneración presidencial',
  summary: 'Fija el sueldo anual en USD de la persona que ejerce la jefatura del Gobierno.',
  debate: ['Respalda la retribución propuesta.', 'Cuestiona la retribución propuesta.'],
  control: { min: 0, max: Number.MAX_SAFE_INTEGER, step: 1, unit: 'USD anuales',
    baseline: SPAIN.presidentialSalaryAnnualUSD, proposal: SPAIN.presidentialSalaryAnnualUSD + SALARY_EDITOR_STEP,
    effectUnit: SPAIN.presidentialSalaryAnnualUSD },
};
