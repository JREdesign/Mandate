import { constitutionalLawConflict } from '../constitution/ordinaryLaw';
import { clamp, currentValue } from '../policies';
import type { PopulationFlows } from '../economy/types';
import type { GameState } from '../types';
import { interiorProfile, type InteriorArea } from './profile';
import type { InteriorState, MigrationCut } from './types';

/**
 * Single source of truth for administrative capacity weights used in migration & asylum processing.
 * Values are internal calculation weights (not budget percentages or guaranteed resolution counts).
 */
export const ASYLUM_ADMIN_WEIGHTS = [
  { area: 'migratoria' as const, weight: 0.65, share: 65 },
  { area: 'fronteras' as const, weight: 0.21, share: 21 },
  { area: 'proteccion' as const, weight: 0.14, share: 14 },
] as const satisfies readonly { area: InteriorArea; weight: number; share: number }[];

/**
 * Computes effective administrative capacity ratio for asylum, regularization, and naturalization.
 * Reference level 1.0 (100 %) corresponds to ordinary full funding and delivery across the three areas;
 * clamped to [0, 1.5] (0 %–150 %).
 */
export function asylumAdminCapacity(interior: Pick<InteriorState, 'delivered'>): number {
  const [migratoria, fronteras, proteccion] = ASYLUM_ADMIN_WEIGHTS;
  return clamp(
    migratoria.weight * (interior.delivered.migratoria ?? 1)
    + fronteras.weight * (interior.delivered.fronteras ?? 1)
    + proteccion.weight * (interior.delivered.proteccion ?? 1),
    0,
    1.5,
  );
}

const migrationLaws = ['extranjeria', 'asilo', 'regularizacion', 'nacionalidad'] as const;
export const interiorRegulations = [...migrationLaws, 'controles-identidad', 'seguridad-ciudadana', 'vigilancia', 'armas-civiles',
  'manifestaciones', 'prostitucion', 'acceso-internet', 'juegos-azar'] as const;

export function eligibleRegulation(state: GameState, lawId: string) {
  const enacted = currentValue(state.civic, lawId);
  for (let value = enacted; value > 0; value--) {
    if (!constitutionalLawConflict(state, { lawId, value, amended: false })) return value;
  }
  return 0;
}

export function nextRegulation(state: GameState, prior: InteriorState, delivery: number) {
  return Object.fromEntries(interiorRegulations.map(id => {
    const target = eligibleRegulation(state, id);
    const from = prior.regulations[id] ?? target;
    const reached = from + (target - from) * .28 * clamp(delivery, .18, 1.15);
    // A superior rule limits what can still be exercised during the transition.
    const conflict = constitutionalLawConflict(state, { lawId: id, value: Math.ceil(reached), amended: false });
    return [id, conflict ? target : reached];
  }));
}

export function migrationPolicy(state: GameState) {
  if (!interiorProfile(state.playerNationId)) return { entries: 1, exits: 1 };
  const applied = (id: typeof migrationLaws[number]) => state.interior?.regulations[id] ?? eligibleRegulation(state, id);
  const economy = state.nations[state.playerNationId];
  const foreignConditions = Object.values(state.nations).filter(country => country.id !== state.playerNationId);
  const external = foreignConditions.length ? foreignConditions.reduce((sum, country) => sum + country.gdpGrowth, 0) / foreignConditions.length : 2;
  const attractive = clamp((economy.gdpGrowth - external) * .018 + (economy.stability - 65) * .001, -.16, .15);
  return {
    entries: clamp(1 - (applied('extranjeria') - 1) * .16 + (applied('asilo') - 1) * .048 + attractive, .65, 1.32),
    exits: clamp(1 + (applied('extranjeria') - 1) * .042 - (applied('regularizacion') - 1) * .06 - attractive * .55, .76, 1.24),
  };
}

export function openingMigration(nationId: string, population: number): MigrationCut {
  const profile = interiorProfile(nationId)!;
  const foreignResidents = Math.round(population * profile.foreignShare);
  return { entries: 0, exits: 0, irregularEntries: 0, foreignResidents,
    irregularResidents: Math.round(foreignResidents * profile.irregularStockShare),
    asylumApplications: 0, asylumPending: Math.round(population * .002), asylumGranted: 0, regularized: 0, naturalized: 0 };
}

export function settleMigration(s: GameState, prior: MigrationCut, flows: PopulationFlows, population: number,
  regulation: Record<string, number>, admin: number, border: number): MigrationCut {
  const profile = interiorProfile(s.playerNationId)!;
  const { immigration: entries, emigration: exits } = flows;
  const foreignArrivals = Math.round(entries * profile.foreignArrivalShare);
  const share = prior.foreignResidents / Math.max(1, population);
  const foreignDepartures = Math.min(prior.foreignResidents,
    Math.round(exits * clamp(profile.foreignDepartureShare * (share / profile.foreignShare) ** .42, 0, .95)));
  const irregularEntries = Math.min(foreignArrivals, Math.round(foreignArrivals * clamp(profile.irregularArrivalShare
    + (regulation.extranjeria - 1) * .025 - (border - 1) * .033 - (regulation.asilo - 1) * .012, .012, .17)));
  const foreign = clamp(prior.foreignResidents + foreignArrivals - foreignDepartures
    + Math.round((flows.births - flows.deaths) * share), 0, population);
  const irregular = Math.max(0, Math.min(foreign, prior.irregularResidents + irregularEntries
    - Math.round(foreignDepartures * clamp(prior.irregularResidents / Math.max(1, prior.foreignResidents) * 1.55, 0, 1))));
  const asylumApplications = Math.round(foreignArrivals * profile.asylumShare * (.82 + regulation.asilo * .18));
  const applicants = prior.asylumPending + asylumApplications;
  const decisions = Math.min(applicants, Math.round(population * .00024 * clamp(admin, 0, 1.4)));
  const asylumGranted = Math.min(irregular, Math.round(decisions * (.12 + regulation.asilo * .18)));
  const regularized = Math.min(irregular - asylumGranted, Math.round((irregular - asylumGranted) * (.003 + regulation.regularizacion * .012) * admin));
  const irregularResidents = irregular - asylumGranted - regularized;
  const naturalized = Math.min(foreign - irregularResidents,
    Math.round((foreign - irregularResidents) * (.0036 - regulation.nacionalidad * .0008) * admin));
  return { entries, exits, irregularEntries, foreignResidents: foreign - naturalized, irregularResidents,
    asylumApplications, asylumPending: applicants - decisions, asylumGranted, regularized, naturalized };
}
