import { daysBetween, formatClockTime } from './calendar';
import { CIVIC_ISSUES, ISSUES, LAW_BY_ID } from './civicData';
import { organizationById, SOCIAL_GROUPS, type SocialGroup } from './organizations';
import { randomDraw } from './characters';
import { ACTIVITY_BY_ID } from './economy/activities';
import { MINISTRIES, getMinistryTitle } from './ministries';
import { round1, signedPoints } from './policies';
import type { CivicState, GameState, Nation, NewsReference, SimulatedNewsEvent } from './types';
import { RESOURCES, type ResourceId } from './resources/catalog';
import { resolveResourceProfile } from './resources/model';
import { SPAIN_PROVINCIAL_CAPITALS } from './spainCities';
import { MAP_CITIES } from './geography';
import { transportNetwork } from './transportInfrastructure';
import { articleLabel, isArticle } from './constitution/catalog';
import { findReform, reformTitle } from './constitution/model';
import { parseTerritorialKey, territorialServices } from './territory/orders';
import { archivedJudicialCase } from './justice/cases/memory';
import { knownJudicialCase } from './justice/cases/queries';
import { INTERIOR_BY_AREA, type InteriorArea } from './interior/profile';
import { JUSTICE_BY_AREA, type JusticeArea } from './justice/profile';
import { availableNationSubjects, parseNationStateFocus } from './nationState';

const MINISTRY_TAB_LABELS: Record<string, string> = {
  resumen: 'Resumen',
  legislacion: 'Legislación',
  presupuestos: 'Presupuestos',
  construccion: 'Construcción',
};

const NATION_SUBVIEW_LABELS: Record<string, string> = {
  inmigracion: 'Inmigración',
  justicia: 'Justicia',
  corrupcion: 'Corrupción percibida',
  comercio: 'Comercio',
  turismo: 'Turismo',
  inversion: 'Inversión',
  empresas: 'Empresas',
  desarrollo: 'Desarrollo',
};

export function ministryBudgetAreaName(state: GameState, id: string): { ministryId: 'interior' | 'justicia'; area: string; name: string } | undefined {
  const [ministryId, area] = id.split('/');
  if (!area) return undefined;
  if (ministryId === 'interior' && state.interior?.nationId === state.playerNationId && Object.hasOwn(INTERIOR_BY_AREA, area)) {
    return { ministryId: 'interior', area, name: INTERIOR_BY_AREA[area as InteriorArea][1] };
  }
  if (ministryId === 'justicia' && state.justice?.nationId === state.playerNationId && Object.hasOwn(JUSTICE_BY_AREA, area)) {
    return { ministryId: 'justicia', area, name: JUSTICE_BY_AREA[area as JusticeArea][1] };
  }
  return undefined;
}

export function addNews(state: GameState, items: SimulatedNewsEvent[]): GameState {
  if (!items.length) return state;
  const existing = new Set(state.newsFeed.map(item => item.id));
  const added = items.filter(item => {
    if (existing.has(item.id)) return false;
    existing.add(item.id);
    return true;
  });
  if (!added.length) return state;
  const sorted = [...added, ...state.newsFeed].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)
    || Number(b.priority === 'alta') - Number(a.priority === 'alta'));
  return {
    ...state,
    newsFeed: sorted,
    unreadNewsCount: state.unreadNewsCount + added.length,
  };
}

export function nationalNews(
  state: Pick<GameState, 'nations' | 'playerNationId' | 'currentDate' | 'minutesOfDay'>,
  story: Pick<SimulatedNewsEvent, 'id' | 'category' | 'headline' | 'summary'> &
    Partial<Pick<SimulatedNewsEvent, 'impacts' | 'sourceOrganizationId' | 'references' | 'issueChanges' | 'organizationReactions' |
      'popularityChange' | 'popularityLimited' | 'revelation' | 'relatedNewsId' | 'certainty' | 'historical' | 'editorialTone' | 'priority'>>,
): SimulatedNewsEvent {
  const nation = state.nations[state.playerNationId];
  return {
    date: state.currentDate, time: formatClockTime(state.minutesOfDay), scope: 'nacional',
    nationId: nation.id, nationName: nation.name, impacts: [], ...story,
  };
}

export function newsOutlet(civic: Pick<CivicState, 'seed'>, eventId: string, relevance: (group: SocialGroup) => number) {
  const outlets = SOCIAL_GROUPS.filter(group => group.category === 'medio');
  return outlets.map(group => ({ id: group.id, interest: group.reach * .15 + Math.log1p(group.members) * 3 +
    relevance(group) * 14 + randomDraw(civic.seed, eventId + '/' + group.id, 21) })).sort((a, b) => b.interest - a.interest)[0]?.id;
}

export function newsReferenceLabel(state: GameState, reference: NewsReference): string | undefined {
  switch (reference.kind) {
    case 'commitments': return 'Compromisos de Presidencia';
    case 'judicial-case': {
      const row = knownJudicialCase(state, reference.id);
      if (row) return 'Expediente de ' + row.personName;
      const record = archivedJudicialCase(state, reference.id);
      const person = record && state.civic.contacts.find(contact => contact.id === record.personId);
      return person && 'Antecedente judicial de ' + person.name;
    }
    case 'person': return state.civic.contacts.find(contact => contact.id === reference.id)?.name;
    case 'organization': return organizationById(state.civic, reference.id)?.name;
    case 'company': return state.enterprises?.companies[reference.id]?.name;
    case 'economic-activity': {
      const [regionId, activityId] = reference.id.split('/');
      const activity = ACTIVITY_BY_ID[activityId ?? regionId];
      const region = activityId ? state.territorialEconomy?.regions[regionId] : undefined;
      return activity && (region ? activity.name + ' · ' + region.name : activity.name);
    }
    case 'party': return state.politics.parties.find(party => party.id === reference.id)?.name;
    case 'ministry': {
      const ministry = MINISTRIES.find(item => item.id === reference.id);
      return ministry ? getMinistryTitle(ministry.id) : undefined;
    }
    case 'ministry-budget': {
      const target = ministryBudgetAreaName(state, reference.id);
      if (!target) return undefined;
      const ministry = MINISTRIES.find(item => item.id === target.ministryId);
      return ministry ? `${target.name} (${ministry.name})` : target.name;
    }
    case 'ministry-tab': {
      const [ministryId, tab] = reference.id.split('/');
      const ministry = MINISTRIES.find(item => item.id === ministryId);
      const tabLabel = tab && MINISTRY_TAB_LABELS[tab];
      return ministry && tabLabel ? `${tabLabel} de ${ministry.name}` : undefined;
    }
    case 'nation-subject': {
      const parsed = parseNationStateFocus(reference.id);
      const subject = availableNationSubjects(state).find(item => item.id === parsed.subject);
      if (!subject) return undefined;
      const subLabel = parsed.subView && NATION_SUBVIEW_LABELS[parsed.subView];
      return subLabel ? `${subLabel} · Estado de la nación` : `${subject.label} · Estado de la nación`;
    }
    case 'nation': return state.nations[reference.id]?.name;
    case 'region': return state.territorialEconomy?.regions[reference.id]?.name;
    case 'territorial-service': {
      const target = parseTerritorialKey(reference.id);
      const region = target && state.territorialEconomy?.regions[target.regionId];
      return target && region ? territorialServices[target.service].name + ' · ' + region.name : undefined;
    }
    case 'city': return SPAIN_PROVINCIAL_CAPITALS.find(([, id]) => id === reference.id)?.[2] ?? MAP_CITIES.find(city => city.id === reference.id)?.name;
    case 'transport': return transportNetwork(state.construction?.transport).find(asset => asset.id === reference.id)?.name;
    case 'project': return state.construction?.projects.find(project => project.id === reference.id)?.name;
    case 'law': return Object.hasOwn(LAW_BY_ID, reference.id) ? LAW_BY_ID[reference.id].title : undefined;
    case 'constitutional-article': return isArticle(reference.id) ? articleLabel(reference.id) : undefined;
    case 'constitutional-reform': {
      const reform = findReform(state.constitution, reference.id);
      return reform ? reformTitle(reform) : undefined;
    }
    case 'issue': return ISSUES[reference.id];
    case 'facility':
    case 'deposit': {
      const resources = state.territorialEconomy?.resources;
      const profile = resources && resolveResourceProfile(resources);
      const entities = reference.kind === 'facility' ? profile?.facilities : profile?.deposits;
      return entities && Object.hasOwn(entities, reference.id) ? entities[reference.id].name : undefined;
    }
    case 'resource': return Object.hasOwn(RESOURCES, reference.id) ? RESOURCES[reference.id as ResourceId].name : undefined;
  }
}

export function eventReferences(event: SimulatedNewsEvent): NewsReference[] {
  const references: NewsReference[] = [{ kind: 'nation', id: event.nationId }, ...(event.references ?? [])];
  for (const change of [...(event.issueChanges ?? []), ...(event.reaction?.issueChanges ?? [])]) {
    references.push({ kind: 'issue', id: change.issue });
  }
  return [...new Map(references.map(reference => [`${reference.kind}:${reference.id}`, reference])).values()];
}

export interface LinkedTextPart { text: string; reference?: NewsReference }

/** Match only the display names of entities explicitly identified by the author of the dispatch. */
export function linkEntityText(state: GameState, value: string, references: NewsReference[]): LinkedTextPart[] {
  const mentions = new Map<string, NewsReference>();
  const collator = (label: string) => label.toLocaleLowerCase('es');
  for (const reference of references) {
    const name = newsReferenceLabel(state, reference);
    if (!name) continue;
    const labels = [name];
    if (reference.kind === 'party') {
      const party = state.politics.parties.find(item => item.id === reference.id);
      if (party) labels.push(party.acronym);
    }
    if (reference.kind === 'ministry') labels.push(name.replace(/^Ministerio/, 'Ministro'), name.replace(/^Ministerio/, 'Ministra'));
    if (reference.kind === 'ministry-budget') {
      const target = ministryBudgetAreaName(state, reference.id);
      if (target) labels.push(target.name);
    }
    for (const label of labels.filter(Boolean)) mentions.set(collator(label), reference);
  }
  if (!mentions.size) return [{ text: value }];
  const escaped = [...mentions.keys()].sort((a, b) => b.length - a.length)
    .map(label => label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])(?:${escaped.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
  const result: LinkedTextPart[] = [];
  let written = 0;
  for (const match of value.matchAll(pattern)) {
    const index = match.index;
    if (index > written) result.push({ text: value.slice(written, index) });
    result.push({ text: match[0], reference: mentions.get(collator(match[0])) });
    written = index + match[0].length;
  }
  if (written < value.length) result.push({ text: value.slice(written) });
  return result;
}

export function newsNationImpacts(before: Nation, after: Nation, prefix = ''): string[] {
  const metrics = [['stability', 'Estabilidad'], ['inflation', 'Inflación'], ['gdpGrowth', 'Crec. PIB'],
    ['technology', 'Tecnología'], ['prestige', 'Prestigio']] as const;
  return metrics.flatMap(([metric, label]) => {
    const delta = round1(after[metric] - before[metric]);
    const points = metric === 'inflation' || metric === 'gdpGrowth' ? ' pp' : '';
    return delta ? [`${prefix}${label} ${signedPoints(delta)}${points}`] : [];
  });
}

export function opinionNews(state: GameState, before: CivicState['opinionWeek'], weekly: boolean): SimulatedNewsEvent | undefined {
  const { attention, satisfaction } = state.civic;
  const recent = state.newsFeed.filter(item => item.id.startsWith('news-opinion-') && daysBetween(item.date, state.currentDate) < 6);
  const first = (values: CivicState['attention']) => CIVIC_ISSUES.reduce((top, issue) => values[issue] > values[top] ? issue : top);
  const former = first(before.attention);
  const current = first(attention);
  const newPriority = current !== former && attention[current] >= attention[former] + 1.5;
  const minAttention = weekly ? 4 : 2.5;
  const minSatisfaction = weekly ? 4 : 2.5;
  const candidates = CIVIC_ISSUES
    .filter(issue => !recent.some(item => item.references?.some(ref => ref.kind === 'issue' && ref.id === issue)))
    .map(issue => ({
      issue, attention: round1(attention[issue] - before.attention[issue]),
      satisfaction: round1(satisfaction[issue] - before.satisfaction[issue]),
      leading: newPriority && issue === current,
    }))
    .filter(entry => entry.leading || Math.abs(entry.attention) >= minAttention || Math.abs(entry.satisfaction) >= minSatisfaction);
  const significance = (entry: typeof candidates[number]) => (entry.leading ? 10 : 0) +
    Math.max(Math.abs(entry.attention), Math.abs(entry.satisfaction)) * (.4 + attention[entry.issue] / 100);
  const change = candidates.sort((a, b) => significance(b) - significance(a))[0];
  if (!change) return;
  const { issue, leading, ...deltas } = change;
  const name = ISSUES[issue];
  const attentionDominates = Math.abs(change.attention) >= Math.abs(change.satisfaction);
  const standard = leading ? `«${name}» pasa a ser la principal preocupación`
    : attentionDominates ? `${change.attention > 0 ? 'Aumenta' : 'Baja'} la preocupación por «${name}»`
    : `${change.satisfaction > 0 ? 'Mejora' : 'Empeora'} la valoración del Gobierno en «${name}»`;
  const number = (value: number) => value.toLocaleString('es-ES', { maximumFractionDigits: 1 });
  const measure=attentionDominates?'La preocupación':'La satisfacción';
  const difference=attentionDominates?change.attention:change.satisfaction;
  const level=attentionDominates?attention[issue]:satisfaction[issue];
  const variants=[standard,
    `${measure} por «${name}» ${difference>0?'sube':'baja'} ${number(Math.abs(difference))} puntos`,
    `«${name}» · ${measure.toLowerCase()} ${difference>0?'alcanza':'desciende a'} ${number(level)} sobre 100`,
    `${difference>0?'Repunte':'Descenso'} de ${measure.toLowerCase()} en «${name}»`];
  const headline=leading?standard:variants[randomDraw(state.civic.seed,'opinion/'+issue+state.currentDate,variants.length)];
  return nationalNews(state, {
    id: `news-opinion-${issue}-${state.currentDate}`, category: 'sociedad', headline,
    summary: `${weekly ? 'Desde el anterior corte semanal' : 'En el último balance diario'}, la preocupación pasó de ${number(before.attention[issue])} a ${number(attention[issue])} y la satisfacción de ${number(before.satisfaction[issue])} a ${number(satisfaction[issue])}, ambas en una escala de 0 a 100.`,
    references: [{ kind: 'issue', id: issue }], issueChanges: [{ issue, ...deltas }],
  });
}
