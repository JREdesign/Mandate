import { LAW_BY_ID } from './civicData';
import { MINISTRIES, type MinistryId } from './ministries';
import { MINISTRY_PROFILES, sectionForLaw } from './ministrySections';
import { policyEffects, sum } from './policies';
import type { GameState, SimulatedNewsEvent } from './types';

export interface MinistryScope {
  ministryId: MinistryId;
  sectionId?: string;
}

export function lawMatchesMinistry(lawId: string, scope: MinistryScope): boolean {
  const law = LAW_BY_ID[lawId];
  if (law?.ministry !== scope.ministryId) return false;
  return !scope.sectionId || sectionForLaw(law.ministry, lawId)?.id === scope.sectionId;
}

export type MinistryActivityKind = 'construccion' | 'operaciones';

// Simulated reports retain the template id in their saved news id.
const ACTIVITY_BY_TEMPLATE: Record<string, Required<MinistryScope> & { kind: MinistryActivityKind }> = {
  'es-corredor-mediterraneo': { ministryId: 'transporte', sectionId: 'ferrocarril', kind: 'construccion' },
  'w-portugal-iberico': { ministryId: 'transporte', sectionId: 'ferrocarril', kind: 'construccion' },
  'es-ceuta-melilla-frontera': { ministryId: 'interior', sectionId: 'inmigracion', kind: 'operaciones' },
  'es-cumbre-iberoamericana': { ministryId: 'exteriores', sectionId: 'diplomacia', kind: 'operaciones' },
  'es-deuda-prima': { ministryId: 'hacienda', sectionId: 'tesoro', kind: 'operaciones' },
  'es-acuerdo-social': { ministryId: 'trabajo', sectionId: 'relaciones-laborales', kind: 'operaciones' },
};

export function ministryActivity(news: SimulatedNewsEvent[], scope: MinistryScope) {
  return news.flatMap(event => {
    const template = /^news-\d{4}-\d{2}-\d{2}-(.+)-\d+$/.exec(event.id)?.[1];
    const activity = template ? ACTIVITY_BY_TEMPLATE[template] : undefined;
    if (activity?.ministryId !== scope.ministryId || (scope.sectionId && activity.sectionId !== scope.sectionId)) return [];
    return [{ event, ...activity }];
  });
}

const BASE_SPENDING_SHARE_OF_GDP = .42;

/** Project annual spending in the same units as GDP, applying ongoing spending laws. */
export function ministryBudget(state: GameState, ministryId: MinistryId) {
  const baseSpending = state.nations[state.playerNationId].gdp * BASE_SPENDING_SHARE_OF_GDP;
  const adjustments = Object.values(state.civic.enacted).flatMap(text => {
    const law = LAW_BY_ID[text.lawId];
    if (!law || law.affectsRevenue) return [];
    return [{
      ministryId: law.ministry,
      sectionId: sectionForLaw(law.ministry, law.id)?.id,
      annual: -12 * policyEffects(text).budget,
    }];
  });

  const budgets = MINISTRIES.map(({ id }) => {
    const profile = MINISTRY_PROFILES[id];
    const applicable = adjustments.filter(adjustment => adjustment.ministryId === id);
    const unassigned = sum(applicable.filter(adjustment => !adjustment.sectionId).map(adjustment => adjustment.annual));
    const base = baseSpending * profile.spendingShare / 100;
    const sections = profile.sections.map(section => {
      const adjustment = sum(applicable.filter(item => item.sectionId === section.id).map(item => item.annual));
      const annual = Math.max(0, (base + unassigned) * section.spendingShare / 100 + adjustment);
      return { id: section.id, name: section.name, annual };
    });
    return { id, sections, annual: sum(sections.map(section => section.annual)) };
  });

  return {
    ...budgets.find(budget => budget.id === ministryId)!,
    stateAnnual: sum(budgets.map(budget => budget.annual)),
  };
}
