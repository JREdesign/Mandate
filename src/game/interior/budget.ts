import { MIN_LEVEL, MAX_LEVEL, OPENING_LEVEL, levelFactor } from '../budgetLevels';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { latestEconomy } from '../economy/accounts';
import { ministryManagement } from '../policyExecution';
import { clamp, currentValue, sum } from '../policies';
import type { GameState } from '../types';
import { interiorUpkeep } from './inventory';
import { INTERIOR_AREAS, INTERIOR_AREA_WEIGHT, INTERIOR_BY_AREA, interiorProfile, type InteriorArea, type InteriorLevels } from './profile';

export const POLICE_PAY = 'Nómina policial';
export const CAMERA_ACQUISITION = 'Instalación de cámaras';
export const CAMERA_UPKEEP = 'Conservación de cámaras';
export const INTERIOR_UPKEEP = 'Conservación de ampliaciones';
export const INTERIOR_OPERATION = 'Operación de ampliaciones';
export const INTERIOR_PROTECTED = 'Servicios y obligaciones de seguridad';

export function areaName(s: GameState, id: InteriorArea) {
  if (id === 'institucional' && s.constitution.provisions['garantias-judiciales'] === 'suspendidas'
    && s.constitution.provisions.expresion === 'controlada') return 'Policía política · seguridad institucional';
  return INTERIOR_BY_AREA[id][1];
}

export function interiorLevel(state: GameState, id: InteriorArea) {
  const inherited = state.finance?.funding.interior ?? 100;
  return state.interior?.levels[id] ?? clamp(Math.round(OPENING_LEVEL + (inherited - 100) / 2), MIN_LEVEL, MAX_LEVEL);
}

export const officerTarget = (s: GameState, index = currentValue(s.civic, 'plantilla-policia')) =>
  Math.round((interiorProfile(s.playerNationId)?.officers ?? 0) * index / 100);

export function interiorBudgetPlan(state: GameState, inputs: {
  services: number; protectedServices: number; payroll: number; indexedPay: number; ceiling: number; prices: number;
}, draft?: InteriorLevels, closesOn?: string) {
  const profile = interiorProfile(state.playerNationId);
  if (!profile || !state.territorialEconomy) return;
  const { services, protectedServices, payroll, indexedPay, ceiling, prices } = inputs;
  const delivery = clamp(ceiling / Math.max(.001, services * .73), .15, 1.32);
  const existing = state.interior;
  const basePayroll = Math.min(payroll, profile.officers * profile.monthlyPayUSD * indexedPay / 1e9);
  const officerPay = basePayroll / profile.officers;
  const officers = existing?.officers ?? profile.officers;
  const cameraUnits = existing?.cameras ?? profile.cameras;
  const cameraPrice = profile.cameraUnitUSD * prices / 1e9;
  const cameraCost = profile.cameraUpkeepUSD * prices / 12e9;
  const publicLevel = draft?.publica ?? interiorLevel(state, 'publica');
  const waiting = (existing?.cameraInvoices ?? []).reduce((sum, record) => sum + record.units, existing?.cameraCredit ?? 0);
  const expansion = Math.max(0, currentValue(state.civic, 'camaras-publicas') - cameraUnits - waiting);
  const technology = state.nations[state.playerNationId].technology;
  const installCapacity = Math.floor(profile.installationMonthly * clamp(delivery, .18, 1.35)
    * clamp(levelFactor(publicLevel), .45, 1.4) * clamp(technology / 70, .5, 1.45));
  const purchase = Math.min(Math.ceil(expansion), installCapacity);
  const completed = interiorUpkeep(state, closesOn);
  const requirements = {
    Personal: payroll - basePayroll,
    [POLICE_PAY]: officers * officerPay,
    Mantenimiento: Math.max(0, services * .14 - profile.cameras * cameraCost),
    [CAMERA_UPKEEP]: cameraUnits * cameraCost,
    [CAMERA_ACQUISITION]: purchase * cameraPrice,
    [INTERIOR_UPKEEP]: completed.upkeep * prices,
    [INTERIOR_OPERATION]: completed.operation * prices,
    [INTERIOR_PROTECTED]: protectedServices,
  };
  const lines = INTERIOR_AREAS.map(([id, name, share]) => {
    const level = draft?.[id] ?? interiorLevel(state, id);
    const base = services * .35 * share / INTERIOR_AREA_WEIGHT;
    const planned = base * levelFactor(level);
    const capacity = base * delivery * 1.3;
    return { id, name: areaName(state, id), item: 'Interior · ' + name, level, base, planned, capacity, executable: Math.min(planned, capacity) };
  });
  return { lines, requirements, delivery, officerPay, cameraPrice, purchase, installCapacity, reference: services * .73,
    execution: sum(lines.map(line => line.executable)) + protectedServices,
    adjustable: sum(lines.map(line => line.planned)) };
}

export type InteriorBudgetPlan = NonNullable<ReturnType<typeof interiorBudgetPlan>>;

export function trainingCapacity(state: GameState, equipment: number) {
  const profile = interiorProfile(state.playerNationId);
  if (!profile || !state.territorialEconomy) return 0;
  const totals = latestEconomy(state.territorialEconomy).national;
  const qualified = Math.max(0, totals.active[1] + totals.active[2] - totals.employed[1] - totals.employed[2]);
  return Math.floor(Math.min(qualified * .012, profile.academyMonthly
    * clamp(equipment, 0, 1.25) * (.35 + ministryManagement(state.civic, 'interior').effectiveness / 100)));
}

export function budgetChangeAvailable(state: GameState, id: InteriorArea, level: number, allowCurrent = false) {
  return state.phase === 'playing' && !!state.finance && !!interiorProfile(state.playerNationId) && Object.hasOwn(INTERIOR_BY_AREA, id)
    && canTakeDirectExecutiveDecision(state) && Number.isInteger(level) && level >= MIN_LEVEL && level <= MAX_LEVEL
    && (allowCurrent || level !== interiorLevel(state, id));
}
