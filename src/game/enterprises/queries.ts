import { ACTIVITY_BY_ID } from '../economy/activities';
import type { GameState } from '../types';
import { activityFigures, addFigures, companyValue, emptyFigures } from './accounts';
import type { BusinessFigures, Company } from './types';

const DIRECTOR_POST_PREFIX = 'direccion-empresa-';
export const companyPost = (companyId: string) => DIRECTOR_POST_PREFIX + companyId;
export const companyDirectorTitle = (company: Pick<Company, 'name'>) => `Dirección general de ${company.name}`;
export const companyIdFromPost = (postId?: string | null) => postId?.startsWith(DIRECTOR_POST_PREFIX) ? postId.slice(DIRECTOR_POST_PREFIX.length) : undefined;
export const isFeatured = (company: Company) => company.status === 'activa' || company.status === 'en dificultades';
export const underPublicControl = (company: Pick<Company, 'publicShare'>) => company.publicShare > .5;

export function featuredCompanies(state: Pick<GameState, 'enterprises'>) {
  return Object.values(state.enterprises?.companies ?? {}).filter(isFeatured);
}

export function companyDirector(state: GameState, company: Company) {
  return state.civic.contacts.find(person => person.postId === companyPost(company.id) && !person.deceased && !person.retiredOn);
}

export function ownershipLabel(company: Company) {
  if (company.publicShare >= .999) return 'Pública';
  if (underPublicControl(company)) return 'Mixta de control público';
  if (company.publicShare > 0) return 'Mixta de control privado';
  return company.cooperative ? 'Cooperativa' : 'Privada';
}

export function companyPresence(state: Pick<GameState, 'territorialEconomy'>, company: Company) {
  const economy = state.territorialEconomy;
  if (!economy || company.status === 'cerrada') return [];
  return Object.entries(company.shares).flatMap(([regionId, share]) => {
    const region = economy.regions[regionId];
    const activity = region?.activities[company.activityId];
    if (!activity) return [];
    return [{ regionId, name: region.name, share, ...activityFigures(activity, company.activityId, economy.priceIndex, share) }];
  });
}

export function companyFigures(state: Pick<GameState, 'territorialEconomy'>, company: Company) {
  const figures = companyPresence(state, company).reduce<BusinessFigures>(addFigures, emptyFigures(company.balance));
  const physical = state.territorialEconomy?.resources;
  figures.facilities = company.facilityIds.filter(id => physical?.facilities[id]?.status !== 'cerrada' && !!physical?.facilities[id]).length;
  return { ...figures, valuation: companyValue(company.balance, figures.annualSales) };
}

export function companyOpeningDate(company: Company) {
  return company.origin === 'referencia' ? company.events[0]?.date : undefined;
}

export function latestCompanyStatement(company: Company) {
  const record = company.history.monthly.at(-1) ?? company.history.lastStatement;
  return record?.date === companyOpeningDate(company) ? undefined : record;
}

export function businessTerritory(state: GameState, filter: { regionId?: string; activityId?: string } = {}) {
  const economy = state.territorialEconomy;
  const enterprises = state.enterprises;
  const total = { ...emptyFigures(), firms: 0, births: 0, closures: 0, publicEmployment: 0 };
  if (!economy || !enterprises) return total;
  const recorded = Object.values(enterprises.companies).filter(company => company.status !== 'cerrada' && (!company.establishment || company.establishment.opened) && (!filter.activityId || company.activityId === filter.activityId));
  const byActivity: Record<string, Company[]> = {};
  for (const company of recorded) (byActivity[company.activityId] ??= []).push(company);
  for (const [regionId, region] of Object.entries(economy.regions)) {
    if (filter.regionId && filter.regionId !== regionId) continue;
    const cells = enterprises.cells[regionId] ?? {};
    for (const [id, row] of Object.entries(region.activities)) {
      if (filter.activityId && filter.activityId !== id) continue;
      const cell = cells[id];
      const figures = activityFigures(row, id, economy.priceIndex);
      if (cell) {
        Object.assign(figures, cell.balance);
        total.firms += cell.firms;
        total.births += cell.births;
        total.closures += cell.closures;
      }
      let featuredWorkers = 0;
      for (const company of byActivity[id] ?? []) {
        const share = company.shares[regionId] ?? 0;
        if (!share) continue;
        const jobs = Math.floor(figures.employment * share);
        featuredWorkers += jobs;
        total.publicEmployment += jobs * company.publicShare;
        const coverage = Object.values(company.shares).reduce((sum, value) => sum + value, 0);
        for (const key of ['assets', 'cash', 'debt', 'profit', 'revenue', 'investment'] as const) figures[key] += company.balance[key] * share / coverage;
      }
      total.publicEmployment += (figures.employment - featuredWorkers) * (cell?.publicShare ?? 0);
      addFigures(total, figures);
    }
    for (const [id, cell] of Object.entries(cells)) {
      if (Object.hasOwn(region.activities, id) || (filter.activityId && id !== filter.activityId)) continue;
      total.closures += cell.closures;
    }
  }
  // Work in progress is a funded asset even before it employs workers.
  for(const company of Object.values(enterprises.companies)) {
    if(!company.establishment || company.establishment.opened || company.status==='cerrada' ||
      (filter.regionId && company.headquarters.regionId!==filter.regionId) || (filter.activityId && company.activityId!==filter.activityId)) continue;
    for(const key of ['assets','cash','debt','investment'] as const) total[key]+=company.balance[key];
  }
  total.firms += recorded.filter(company => !filter.regionId || company.headquarters.regionId === filter.regionId).length;
  total.facilities = new Set(recorded.flatMap(company => company.facilityIds).filter(id => {
    const physical = economy.resources;
    return !!physical?.facilities[id] && physical.facilities[id].status !== 'cerrada' && (!filter.regionId ||
      recorded.some(company => company.facilityIds.includes(id) && !!company.shares[filter.regionId!]));
  })).size;
  return total;
}

export const businessActivity = (company: Company) => ACTIVITY_BY_ID[company.activityId];
