import { addMonths } from '../calendar';
import { controlsServiceRegion } from '../territory/orders';
import { ACTIVITIES, ACTIVITY_BY_ID, SECTOR_LABELS, activityPotential } from '../economy/activities';
import { latestEconomy } from '../economy/accounts';
import { count, employment } from '../economy/labor';
import { realValueAdded } from '../economy/production';
import { ECONOMY_LAWS } from '../economy/portfolioCatalog';
import { clamp, currentValue } from '../policies';
import { SITE_ACTIVITIES } from '../resources/technologies';
import type { GameState } from '../types';
import { isAdministration, privateFramework } from './rules';
import type { BusinessMeasure } from './types';
import type { EconomicProgram, EconomicScope, ProgramObservation } from './programTypes';

export const isEconomicProgram = (measure: BusinessMeasure | EconomicProgram): measure is EconomicProgram => 'scope' in measure;
export const economicPrograms = (state: GameState) => state.enterprises?.measures.filter(isEconomicProgram) ?? [];
export const nextProgramClose = (date: string) => addMonths(date.slice(0, 7) + '-01', 1);
export const scopeKey = ({ sector, activityId, regionId }: EconomicScope) =>
  `${activityId ? `actividad/${activityId}` : `sector/${sector}`}@${regionId ?? 'nacional'}`;

export function programInForce(program: EconomicProgram, close: string) {
  return !program.cancelled && !program.suspended && program.starts <= close && (!program.expires || program.expires >= close);
}

export function programStatus(state: GameState, program: EconomicProgram) {
  if (program.cancelled) return 'Cancelado';
  const closed = state.enterprises?.closedOn ?? state.currentDate;
  if (program.expires && program.expires <= closed) return 'Finalizado';
  if (program.suspended) return 'Suspendido';
  return closed < program.starts ? 'Previsto' : 'Vigente';
}

export const fundingCeiling = (state: GameState) => [0, 2, 4, 5, 6][currentValue(state.civic, ECONOMY_LAWS.aid)] ?? 0;
export const standardCompanyTax = (state: GameState) => clamp(currentValue(state.civic, 'sociedades'), 0, 50);
export const reliefCeiling = (state: GameState) => Math.min(standardCompanyTax(state), currentValue(state.civic, ECONOMY_LAWS.relief));
export const surchargeCeiling = (state: GameState) => Math.min(85 - standardCompanyTax(state), currentValue(state.civic, ECONOMY_LAWS.surcharge));

export function policyForClose(state: GameState, close: string) {
  const finance = new Map<string, EconomicProgram>();
  const fiscal = new Map<string, EconomicProgram>();
  const legacy = new Map<string, number>();
  const funding = fundingCeiling(state);
  const relief = reliefCeiling(state);
  const surcharge = surchargeCeiling(state);
  for (const measure of state.enterprises?.measures ?? []) {
    if (measure.instrument !== 'exencion' || !('regionId' in measure.target) || measure.cancelled || measure.date >= close
      || (measure.expires && measure.expires < close)) continue;
    const key = `${measure.target.regionId}/${measure.target.activityId}`;
    legacy.set(key, Math.max(legacy.get(key) ?? 0, Math.min(relief, measure.amount ?? 0)));
  }
  for (const program of economicPrograms(state)) {
    if (!programInForce(program, close)) continue;
    if (program.instrument === 'financiacion-selectiva') {
      if (program.intensity <= funding) finance.set(scopeKey(program.scope), program);
    } else if (program.instrument === 'exencion-selectiva' ? relief > 0 : surcharge > 0) {
      fiscal.set(scopeKey(program.scope), program);
    }
  }
  function choose(book: Map<string, EconomicProgram>, region: string, activity: string) {
    const sector = ACTIVITY_BY_ID[activity]?.sector;
    return book.get(`actividad/${activity}@${region}`) ?? book.get(`actividad/${activity}@nacional`)
      ?? book.get(`sector/${sector}@${region}`) ?? book.get(`sector/${sector}@nacional`);
  }
  const points = (program: EconomicProgram) => program.instrument === 'exencion-selectiva'
    ? Math.min(program.intensity, relief) : -Math.min(program.intensity, surcharge);
  function fiscalRule(region: string, activity: string) {
    if (isAdministration(activity) || (!fiscal.size && !legacy.size)) return { points: 0 };
    if (!controlsServiceRegion(state, region)) return { points: 0 };
    const program = choose(fiscal, region, activity);
    const prior = legacy.get(`${region}/${activity}`) ?? 0;
    if (prior > 0 && (program?.scope.regionId !== region || program?.scope.activityId !== activity)) return { points: prior };
    return program ? { program, points: points(program) } : { points: 0 };
  }
  return {
    funding: (region: string, activity: string) => choose(finance, region, activity),
    fiscal: (region: string, activity: string) => fiscalRule(region, activity).program,
    fiscalRule,
    /** Positive points reduce the levy. Negative points increase it. */
    points,
  };
}

export function economicScopeName(state: GameState, scope: EconomicScope) {
  const name = scope.activityId ? ACTIVITY_BY_ID[scope.activityId]?.name : SECTOR_LABELS[scope.sector];
  const region = scope.regionId && state.territorialEconomy?.regions[scope.regionId]?.name;
  if (!region) return name;
  const article = /^(Comunidad|Región|Ciudad Autónoma)\b/u.test(region) ? 'la '
    : /^(Principado|País Vasco)\b/u.test(region) ? 'el ' : /^Islas\b/u.test(region) ? 'las ' : '';
  return `${name} en ${article}${region}`;
}

export function scopeObservation(state: GameState, scope: EconomicScope): ProgramObservation {
  const economy = state.territorialEconomy;
  if (!economy) return { valueAdded: 0, employed: 0, date: state.currentDate };
  const snapshot = latestEconomy(economy);
  if (!scope.activityId) {
    const figures = scope.regionId ? snapshot.regions[scope.regionId] : snapshot.national;
    const sector = figures?.sectors[scope.sector];
    return { valueAdded: sector?.realValueAdded ?? 0, employed: sector?.employed ?? 0, date: snapshot.date };
  }
  let valueAdded = 0, employed = 0;
  for (const region of Object.values(economy.regions)) {
    if (scope.regionId && scope.regionId !== region.id) continue;
    const row = region.activities[scope.activityId];
    if (!row) continue;
    valueAdded += realValueAdded(row);
    employed += count(employment(row));
  }
  return { valueAdded, employed, date: snapshot.date };
}

export function financingTargets(state: GameState, scope: EconomicScope) {
  const economy = state.territorialEconomy;
  if (!economy) return [];
  const snapshot = latestEconomy(economy);
  const definitions = scope.activityId ? ACTIVITIES.filter(item => item.id === scope.activityId)
    : ACTIVITIES.filter(item => item.sector === scope.sector);
  const nation = state.nations[state.playerNationId];
  return Object.values(economy.regions).flatMap(region => {
    if (scope.regionId && scope.regionId !== region.id || !controlsServiceRegion(state, region.id)) return [];
    return definitions.flatMap(activity => {
      if (isAdministration(activity.id) || activity.minTechnology > nation.technology || !privateFramework(state, activity.id).lawful) return [];
      const row = region.activities[activity.id];
      const physical = SITE_ACTIVITIES.has(activity.id);
      if (physical && !row) return [];
      const potential = activityPotential(activity, region.potentials);
      const scale = row ? Math.max(.001, realValueAdded(row)) : Math.min(.38, snapshot.regions[region.id].realGdp * .0035) * clamp(potential, .35, 1.6);
      return [{ regionId: region.id, activityId: activity.id, scale, physical, potential }];
    });
  });
}

const aidRates = [.006, .015, .034, .065, .115, .19];
export function monthlyFundingLimit(state: GameState, scope: EconomicScope, intensity: number) {
  const scale = financingTargets(state, scope).reduce((sum, cell) => sum + cell.scale, 0);
  return scale * (state.territorialEconomy?.priceIndex ?? 1) * (aidRates[intensity - 1] ?? 0) / 12;
}
