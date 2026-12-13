import { LAW_BY_ID } from './civicData';
import { MINISTRIES, type MinistryId } from './ministries';
import { MINISTRY_PROFILES, sectionForLaw } from './ministrySections';
import { ministryPlans } from './finance/spending';
import { sum } from './policies';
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

export function ministryBudget(state: GameState, ministryId: MinistryId) {
  const planned = ministryPlans(state);
  const budgets = MINISTRIES.map(({id}) => {
    const annual = planned[id].monthly * 12;
    const sections = MINISTRY_PROFILES[id].sections.map(section => ({
      id: section.id, name: section.name, annual: annual * section.spendingShare / 100,
    }));
    return { id, sections, annual };
  });
  return {
    ...budgets.find(budget => budget.id === ministryId)!,
    stateAnnual: sum(budgets.map(budget => budget.annual)),
  };
}
