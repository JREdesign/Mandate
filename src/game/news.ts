import { daysBetween, formatClockTime } from './calendar';
import { formatSpanishNumber, presentEconomicText } from './concepts';
import { CIVIC_ISSUES, ISSUES, LAW_BY_ID } from './civicData';
import { internationalAgreementById } from './diplomacy/scenario';
import { productName } from './exchange/catalog';
import { organizationById, SOCIAL_GROUPS, type SocialGroup } from './organizations';
import { randomDraw } from './characters';
import { ACTIVITY_BY_ID, activityReferenceParts, SECTOR_LABELS } from './economy/activities';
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
import { availableNationSubjects, catalogueFocusSector } from './nationState';
import { creditors, type Creditor } from './finance/credit';
import { ministryBudgetAreaName, ministryTabReference, specializedMinistry } from './ministryCapabilities';

const NATION_SUBVIEW_LABELS: Record<string, (state: GameState) => string | undefined> = {
  'poblacion:inmigracion': state => state.interior && 'Inmigración',
  'seguridad:justicia': state => state.justice && 'Justicia',
  'sociedad:corrupcion': () => 'Corrupción percibida',
  'economia:comercio': state => state.exchange && 'Comercio',
  'economia:produccion-comercio': state => state.exchange && 'Producción y comercio',
  'economia:turismo': state => state.exchange?.tourism && 'Turismo',
  'economia:inversion': state => state.exchange && 'Inversión',
  'economia:empresas': state => state.enterprises && 'Empresas',
  'economia:desarrollo': state => state.territorialEconomy && 'Desarrollo',
  'economia:factores-desarrollo': state => state.territorialEconomy && 'Factores del desarrollo nacional',
};

export const TREASURY_REFERENCE_SECTIONS = {
  accounts: 'Cuentas públicas',
  income: 'Recaudación',
  expense: 'Desglose de gastos',
  'debt-calendar': 'Calendario de pagos',
  creditors: 'Entidades acreedoras',
  'credit-settings': 'Financiación automática',
} as const;
export type TreasuryReferenceSection = keyof typeof TREASURY_REFERENCE_SECTIONS;

export function legislativeReferenceRecord(state: GameState, id: string) {
  return state.civic.bills.find(bill => bill.id === id) ?? state.civic.history.find(bill => bill.id === id);
}

export function knownPresidentialCommitment(state: GameState, id: string) {
  return state.civic.interlocution?.commitments.find(row => row.id === id && row.presidentId === state.constitution.playerPersonId);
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
      'popularityChange' | 'popularityLimited' | 'revelation' | 'relatedNewsId' | 'certainty' | 'historical' | 'editorialTone' | 'priority' | 'editorial'>>,
): SimulatedNewsEvent {
  const nation = state.nations[state.playerNationId];
  return {
    date: state.currentDate, time: formatClockTime(state.minutesOfDay), scope: 'nacional',
    nationId: nation.id, nationName: nation.name, impacts: [], ...story,
  };
}

export const newsHeadline = (event: SimulatedNewsEvent) => presentEconomicText(event.editorial?.headline ?? event.headline);
export const newsLead = (event: SimulatedNewsEvent) => presentEconomicText(event.editorial?.lead ?? event.summary);

export function newsOutlet(civic: Pick<CivicState, 'seed'>, eventId: string, relevance: (group: SocialGroup) => number) {
  const outlets = SOCIAL_GROUPS.filter(group => group.category === 'medio');
  return outlets.map(group => ({ id: group.id, interest: group.reach * .15 + Math.log1p(group.members) * 3 +
    relevance(group) * 14 + randomDraw(civic.seed, eventId + '/' + group.id, 21) })).sort((a, b) => b.interest - a.interest)[0]?.id;
}

export function newsReferenceLabel(state: GameState, reference: NewsReference): string | undefined {
  switch (reference.kind) {
    case 'commitments': return 'Compromisos de Presidencia';
    case 'commitment': {
      const row = knownPresidentialCommitment(state, reference.id);
      if (!row) return;
      const { condition } = row;
      const subject = condition.kind === 'bill' ? LAW_BY_ID[condition.lawId]?.title
        : condition.kind === 'allocation' ? ministryBudgetAreaName(state, `${condition.ministryId}/${condition.area}`)?.name : undefined;
      return 'Compromiso · ' + (subject ?? row.topic.title);
    }
    case 'agenda-event': return state.agenda.find(event => event.id === reference.id)?.title;
    case 'interior-incident': {
      const incident = state.interior?.incident;
      if (incident?.id !== reference.id) return;
      const region = state.territorialEconomy?.regions[incident.regionId]?.name;
      return region ? `Expediente de emergencia · ${region}` : 'Expediente de emergencia';
    }
    case 'legislative-file': {
      const bill = legislativeReferenceRecord(state, reference.id);
      const law = bill && LAW_BY_ID[bill.lawId];
      return law && `Expediente · ${law.title}`;
    }
    case 'treasury-section':
      return specializedMinistry(state, 'hacienda') && Object.hasOwn(TREASURY_REFERENCE_SECTIONS, reference.id)
        ? TREASURY_REFERENCE_SECTIONS[reference.id as TreasuryReferenceSection] : undefined;
    case 'treasury-creditor':
      return state.finance && state.territorialEconomy && Object.hasOwn(creditors, reference.id)
        ? creditors[reference.id as Creditor].name : undefined;
    case 'treasury-spending': {
      const ministry = MINISTRIES.find(item => item.id === reference.id);
      return state.finance && state.territorialEconomy && ministry ? `Gasto de ${ministry.name}` : undefined;
    }
    case 'news-article': {
      const event = state.newsFeed.find(item => item.id === reference.id);
      return event && newsHeadline(event);
    }
    case 'trade-agreement': {
      const agreement = internationalAgreementById(state, reference.id);
      const nation = agreement && state.nations[agreement.partner];
      if (!nation || !agreement) return;
      const description = agreement.kind === 'alianza' ? 'Tratado de alianza' : agreement.contract ? 'Contrato comercial'
        : agreement.signedBy ? 'Acuerdo internacional' : 'Medida comercial';
      return `${description} con ${nation.name}`;
    }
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
      const target = activityReferenceParts(reference.id);
      if (!target || !state.territorialEconomy) return;
      const activity = ACTIVITY_BY_ID[target.activityId];
      const region = target.regionId && state.territorialEconomy.regions[target.regionId];
      return target.regionId ? (region ? `${activity.name} · ${region.name}` : undefined) : activity.name;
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
    case 'ministry-tab': return ministryTabReference(state, reference.id)?.label;
    case 'nation-subject': {
      const [subjectId, subView, itemId, ...details] = reference.id.split(':');
      const subject = availableNationSubjects(state).find(item => item.id === subjectId);
      if (!subject) return undefined;
      if (subView === undefined) return `${subject.label} · Estado de la nación`;
      if (subjectId === 'economia' && subView === 'produccion-comercio' && itemId) {
        const sector = catalogueFocusSector(itemId);
        if (sector) return !details.length && state.territorialEconomy && state.exchange ? `Actividades de ${SECTOR_LABELS[sector]}` : undefined;
        const [partner, direction] = details;
        if (details.length > 2 || partner && !state.exchange?.abroad[partner]
          || direction !== undefined && direction !== 'importacion' && direction !== 'exportacion') return;
        const product = state.exchange?.products.some(row => row.id === itemId) && productName(itemId);
        return product ? (partner && state.nations[partner] ? `${product} · ${state.nations[partner].name}` : product) : undefined;
      }
      if (details.length) return;
      if (itemId) {
        if (subjectId === 'economia' && subView === 'factores-desarrollo') {
          const region = state.territorialEconomy?.regions[itemId];
          return region && `Factores del desarrollo · ${region.name}`;
        }
        if (subjectId === 'economia' && subView === 'comercio' && state.exchange?.history.monthly.length &&
          state.exchange.products.some(product => product.id === itemId)) {
          const item = itemId.startsWith('act/') ? ACTIVITY_BY_ID[itemId.slice(4)]?.name : RESOURCES[itemId as ResourceId]?.name;
          return item ? `Comercio · ${item}` : undefined;
        }
        if (subjectId === 'economia' && subView === 'turismo' && state.exchange?.history.monthly.length &&
          Object.hasOwn(state.exchange.tourism?.regions ?? {}, itemId)) {
          const region = state.territorialEconomy?.regions[itemId];
          return region && `Turismo · ${region.name}`;
        }
        return;
      }
      const subLabel = Object.hasOwn(NATION_SUBVIEW_LABELS, reference.id) && NATION_SUBVIEW_LABELS[reference.id](state);
      return subLabel ? `${subLabel} · Estado de la nación` : undefined;
    }
    case 'nation': return state.nations[reference.id]?.name;
    case 'region': return state.territorialEconomy?.regions[reference.id]?.name;
    case 'region-employment': {
      const region = state.territorialEconomy?.regions[reference.id];
      return region && `Empleo · ${region.name}`;
    }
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
    case 'issue': return Object.hasOwn(ISSUES, reference.id) ? ISSUES[reference.id] : undefined;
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
    if (reference.kind === 'legislative-file') {
      const bill = legislativeReferenceRecord(state, reference.id);
      if (bill && LAW_BY_ID[bill.lawId]) labels.push(LAW_BY_ID[bill.lawId].title);
    }
    if (reference.kind === 'party') {
      const party = state.politics.parties.find(item => item.id === reference.id);
      if (party) labels.push(party.acronym);
    }
    if (reference.kind === 'ministry') labels.push(name.replace(/^Ministerio/, 'Ministro'), name.replace(/^Ministerio/, 'Ministra'));
    if (reference.kind === 'ministry-budget') {
      const target = ministryBudgetAreaName(state, reference.id);
      if (target) labels.push(target.name);
    }
    for (const label of labels.filter(Boolean)) {
      const key = collator(label);
      if (mentions.get(key)?.kind !== 'legislative-file') mentions.set(key, reference);
    }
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
  const topic = name.replace(/ \(política\)$/u, '');
  const measureName = attentionDominates ? 'preocupación' : 'satisfacción con el Gobierno';
  const related = attentionDominates ? 'satisfacción con el Gobierno' : 'preocupación';
  const otherBefore = attentionDominates ? before.satisfaction[issue] : before.attention[issue];
  const otherAfter = attentionDominates ? satisfaction[issue] : attention[issue];
  const mainBefore = attentionDominates ? before.attention[issue] : before.satisfaction[issue];
  const period = weekly ? 'En el último balance semanal' : 'Respecto al día anterior';
  return nationalNews(state, {
    id: `news-opinion-${issue}-${state.currentDate}`, category: 'sociedad', headline,
    summary: `${weekly ? 'Desde el anterior corte semanal' : 'En el último balance diario'}, la preocupación pasó de ${number(before.attention[issue])} a ${number(attention[issue])} y la satisfacción de ${number(before.satisfaction[issue])} a ${number(satisfaction[issue])}, ambas en una escala de 0 a 100.`,
    references: [{ kind: 'issue', id: issue }], issueChanges: [{ issue, ...deltas }],
    editorial: {
      headline: leading ? `«${topic}» pasa a ser la principal preocupación`
        : `${difference > 0 ? 'Sube' : 'Baja'} la ${measureName} en «${topic}»`,
      lead: `${period}, la ${measureName} en este asunto pasó de ${formatSpanishNumber(mainBefore)} a ${formatSpanishNumber(level)} puntos sobre 100.`,
      ...(round1(otherAfter - otherBefore) && {
        paragraphs: [`En la misma comparación, la ${related} pasó de ${formatSpanishNumber(otherBefore)} a ${formatSpanishNumber(otherAfter)} puntos sobre 100.`],
      }),
    },
  });
}
