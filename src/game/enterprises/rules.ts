import type { GameState } from '../types';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { ECONOMY_LAWS } from '../economy/portfolioCatalog';
import { clamp, currentValue } from '../policies';
import type { BusinessDirection, BusinessTarget } from './types';

/** Simulation calibration, independent of the corporate reference data. */
export const BUSINESS_RULES = {
  activeLimit: 68, perActivity: 5, promotionInterval: 6, shareCeiling: .42, returnOnInvestment: .08, seedFundingShare: .12,
  emergence: { months: 10, minimumEmployment: 900, minimumNationalShare: .018, minimumAssets: .045 },
  downturn: { difficulties: 5, demotion: 14, closure: 26, recovery: 6 },
  union: { employment: 9_000, months: 6, discontent: 46 },
  laborPerBillion: [620, 1_840, 980] as const,
  modernizationCost: 1.65, expansionCost: 1.38, loanRate: .045,
  maxAidMonths: 36, maxMeasure: 20,
} as const;

export const DIRECTION_WEIGHTS = {
  rentabilidad: { expansion: .72, modernization: .28, payroll: .95, service: .94, employment: 0, reserve: .30 },
  produccion: { expansion: .93, modernization: .07, payroll: 1, service: 1, employment: .015, reserve: .17 },
  empleo: { expansion: .73, modernization: .27, payroll: 1.17, service: 1.02, employment: .14, reserve: .25 },
  modernizacion: { expansion: .27, modernization: .73, payroll: 1.03, service: 1.04, employment: .025, reserve: .22 },
  estrategica: { expansion: .82, modernization: .18, payroll: 1.04, service: 1.15, employment: .055, reserve: .15 },
} satisfies Record<BusinessDirection, { expansion: number; modernization: number; payroll: number; service: number; employment: number; reserve: number }>;

const STRATEGIC = new Set(['industria-defensa', 'tecnologia-defensa', 'operadores-telecom', 'agua', 'transporte-ferroviario']);
export const isStrategicActivity = (id: string) => STRATEGIC.has(id) || ACTIVITY_BY_ID[id]?.sector === 'energia';
export const isAdministration = (id: string) => id === 'administracion-publica';

export function privateFramework(state: GameState, activityId: string) {
  const p = state.constitution.provisions;
  const strategic = isStrategicActivity(activityId);
  const sectorEligible = !isAdministration(activityId) && !(strategic && p['sectores-estrategicos'] === 'estatal');
  const lawful = sectorEligible && p['propiedad-privada'] !== 'colectiva' && p['libertad-empresa'] !== 'prohibida'
    && (!strategic || (p['propiedad-privada'] !== 'limitada' && p['libertad-empresa'] !== 'limitada'));
  const economic = { libre: 1.22, mixta: 1, dirigida: .74, socialista_mercado: .66, planificada: .24 }[p['modelo-economico']];
  const permissions = { garantizada: 1, autorizada: .72, limitada: .42, prohibida: 0 }[p['libertad-empresa']];
  const title = { garantizada: 1, subordinada: .84, limitada: .58, colectiva: 0 }[p['propiedad-privada']];
  const regulation = currentValue(state.civic, ECONOMY_LAWS.regulation);
  const protection = currentValue(state.civic, ECONOMY_LAWS.strategic);
  const compliance = [1.12, 1.06, 1, .84, .64][regulation] ?? 1;
  const strategicEntry = strategic ? [1.08, 1, .82, .56, .28][protection] ?? 1 : 1;
  return { lawful, strategic, confidence: lawful ? economic * permissions * title * compliance * strategicEntry : 0 };
}

export const complianceCost = (state: GameState) => [ .955, .978, 1, 1.055, 1.12 ][currentValue(state.civic, ECONOMY_LAWS.regulation)] ?? 1;

export function initialPublicShare(id: string) {
  if (isAdministration(id)) return 1;
  if (id === 'servicios-educativos' || id === 'servicios-sanitarios') return .69;
  if (id === 'transporte-ferroviario') return .65;
  return isStrategicActivity(id) ? .13 : .025;
}

export const activityTargetKey = (regionId: string, activityId: string) => regionId + '/' + activityId;
export const targetKey = (target: BusinessTarget) => 'companyId' in target ? target.companyId : activityTargetKey(target.regionId, target.activityId);
export const recoveryDiscount = (demand: number, cash: number, value: number) => clamp(.54 + demand * .17 + cash / Math.max(.001, value) * .18, .4, .94);
