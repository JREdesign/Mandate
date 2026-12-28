import { blocked, suppliers } from '../exchange/policy';
import { nearby, shock } from '../exchange/world';
import { foreignDirectorPosts, ministryResponsibility } from '../ministryResponsibilities';
import { clamp, currentValue } from '../policies';
import type { GameState } from '../types';
import { activeCooperation } from './agreements';
import { activeAgreement, alliedTreaty, bilateralRelation } from './relations';
import { foreignMinisterEfficiency, foreignRepresentationContext, missionCountries, operationalPosts, tradeOutreachBonus } from './service';
import type { ForeignDirective, ForeignMissionKind, ForeignMissionTarget } from './types';

export function foreignWorkforceReading(state: GameState) {
  const office = state.exterior!;
  const training = office.workforce.training.reduce((sum, cohort) => sum + cohort.people, 0);
  const formation = currentValue(state.civic, 'formacion-exterior');
  const minister = foreignMinisterEfficiency(state);
  const fundedShare = Math.min(office.paid.payroll, office.paid.training);
  const trainingTime = [3, 5, 7][formation] ?? 5;
  const monthlyPlaces = [25, 38, 53][formation] ?? 38;
  return { trained: office.workforce.trained, training, trainingTime, monthlyPlaces, fundedShare, minister,
    representation: foreignRepresentationContext(state) };
}

export function ordinaryDiplomacyPlan(state: GameState, directive = state.exterior?.directive ?? 'equilibrada') {
  const office = state.exterior;
  const market = state.exchange;
  if (!office || !market) return undefined;
  const trade: Record<string, number> = {};
  const supplies: Record<string, number> = {};
  for (const product of market.products) for (const route of product.partners) {
    trade[route.partner] = (trade[route.partner] ?? 0) + route.imports + route.exports;
    if (product.unit) supplies[route.partner] = (supplies[route.partner] ?? 0) + route.imports * product.dependence;
  }
  const representation = foreignRepresentationContext(state);
  const cooperationManagement = ministryResponsibility(state, foreignDirectorPosts.cooperation)?.factor ?? 1;
  const countries = Object.keys(market.abroad).flatMap(id => {
    const relation = bilateralRelation(state, id);
    if (relation === undefined) return [];
    const presence = operationalPosts(state, id, representation);
    const link = Math.log1p(trade[id] ?? 0);
    const supplier = Math.log1p(supplies[id] ?? 0);
    const proximity = nearby(state, id);
    const ally = Boolean(alliedTreaty(state, id));
    const cooperation = activeCooperation(state, id);
    if (!presence && !link && !ally && !cooperation && proximity < .9) return [];
    const priority = directiveWeight(directive, relation, proximity, link, supplier, presence);
    const weight = priority * (.10 + presence + link + proximity * .24 + (ally ? .62 : 0) + (cooperation ? .45 * cooperationManagement : 0));
    const receptivity = clamp((state.nations[id].stability / 75) * (1 - shock(market, 'restriccion', id) * .7)
      * (1 - shock(market, 'interrupcion', id) * .65), .05, 1.2);
    return [{ id, relation, weight, presence, cooperation, ally, receptivity, link, supplier, proximity }];
  });
  const weighted = Math.max(1, countries.reduce((sum, row) => sum + row.weight, 0));
  const direction = ministryResponsibility(state, foreignDirectorPosts.diplomacy)?.factor ?? 1;
  const capacity = Math.min(7.5, 4.6 * Math.sqrt(office.workforce.trained / 4_100)) * Math.min(1.25, office.paid.service)
    * Math.min(1, office.paid.payroll) * foreignMinisterEfficiency(state) * direction;
  return { directive, countries: countries.map(row => {
    const ceiling = 73 + 12 * row.presence + (row.ally ? 5 : 0) + (row.cooperation ? 5 : 0);
    const share = row.weight / weighted;
    const points = capacity * share * row.receptivity * clamp((ceiling - row.relation) / 25, -.6, 1.4);
    return { ...row, share, points: Math.abs(points) >= .005 ? points : 0 };
  }) };
}

function directiveWeight(directive: ForeignDirective, relation: number, proximity: number, link: number, supplier: number, presence: number) {
  switch (directive) {
    case 'vecindad': return 1 + proximity * 3.2;
    case 'comercio': return 1 + link * 1.55;
    case 'suministros': return 1 + supplier * 4;
    case 'distension': return 1 + Math.max(0, 55 - relation) / 8;
    case 'presencia': return 1 + (1 - presence) * (link + proximity);
    case 'equilibrada': return 1;
  }
}

export function missionHasMatter(state: GameState, id: string, kind: ForeignMissionKind) {
  const market = state.exchange!;
  if (kind === 'presion' || kind === 'seguimiento') {
    const agreements = market.agreements.filter(deal => deal.partner === id && activeAgreement(deal, state.currentDate));
    return kind === 'seguimiento' ? agreements.some(deal => !!deal.signedBy)
      : !!shock(market, 'restriccion', id) || agreements.some(deal => deal.deliveries?.at(-1)?.reason);
  }
  if (kind === 'distension') return (bilateralRelation(state, id) ?? 100) < 70;
  if (kind === 'exportacion' || kind === 'suministro') return market.products.some(product => product.partners.some(route =>
    route.partner === id && !blocked(state, id, product.id) && (kind === 'exportacion' ? route.exports > 0 : product.unit && route.imports > 0)));
  if (kind === 'inversion') return market.abroad[id].capital > .03 && !shock(market, 'crisis', id);
  return true;
}

export function missionSupport(state: GameState, concurrent: number) {
  const office = state.exterior!;
  const missions = Math.min(1.25, office.paid.missions);
  const payroll = Math.min(1, office.paid.payroll);
  const staff = Math.min(1, office.workforce.trained / 2_400);
  const coordination = foreignMinisterEfficiency(state);
  return { missions, payroll, staff, coordination, concurrent,
    available: missions * payroll * staff * coordination / Math.max(1, Math.sqrt(concurrent / 3)) };
}

export const envoyMissionCapacity = (competence: number) => .44 + .56 * competence / 100;

export function missionReadingPlan(state: GameState, kind: ForeignMissionKind, target: ForeignMissionTarget, concurrent: number,
  months: number, competence: number | null, progress = 0) {
  const countries = missionCountries(state, target);
  const matched = countries.filter(id => missionHasMatter(state, id, kind)).length;
  const support = missionSupport(state, concurrent);
  const baseAdvance = support.available * matched / Math.max(1, countries.length) / months;
  const remaining = competence === null || baseAdvance <= 0 ? undefined : Math.ceil((1 - progress) / (baseAdvance * envoyMissionCapacity(competence)));
  return { ...support, destinations: countries.length, matched, remaining };
}

export function missionTradeBonus(state: GameState, country: string, kind: ForeignMissionKind) {
  if (kind !== 'exportacion' && kind !== 'suministro') return;
  const applies = state.exchange?.products.some(product => !blocked(state, country, product.id) && product.partners.some(route => route.partner === country
    && (kind === 'exportacion' ? route.exports > 0 : route.imports > 0 && !!suppliers(state, product.id)?.includes(country))));
  return applies ? tradeOutreachBonus(state, country, kind) : undefined;
}
