import type { ConstructionProject, ConstructionState } from './construction';
import { formatSpanishNumber } from './concepts';
import { formatUsdExact } from './nationState';
import { projectProblem } from './constructionWork';
import { latestEconomy } from './economy/accounts';
import { publicWorkRegions } from './infrastructureQueries';
import { getMinistryTitle } from './ministries';
import { addNews, nationalNews, newsOutlet } from './news';
import { organizationsWithVoice, type SocialGroup } from './organizations';
import { clamp, round1 } from './policies';
import { scheduleRepercussion } from './repercussions';
import { latestResources } from './resources/history';
import type { TransportGeography } from './transportGeography';
import { isCorridor, transportNetwork, type TransportKind } from './transportInfrastructure';
import { corridorDemand, networkTerminalUse } from './transportNetwork';
import type { CivicIssue, GameState, NewsReference, OrganizationReaction, SimulatedNewsEvent } from './types';

type Milestone = 'aprobacion' | 'inicio' | 'retraso' | 'finalizacion';
type ReactionMilestone = Exclude<Milestone, 'inicio'>;
type Topic = { issue: CivicIssue; environmental: number };

// Simulation coefficients for anticipated impacts and public reactions.
const TRANSPORT_TOPICS: Record<TransportKind, Topic> = {
  autovia: { issue: 'transporte-terrestre', environmental: -.65 },
  'alta-velocidad': { issue: 'transporte-ferroviario', environmental: .5 },
  puerto: { issue: 'transporte', environmental: -.7 },
  'puerto-petrolero': { issue: 'independencia-energetica', environmental: -.85 },
  aeropuerto: { issue: 'transporte-aereo', environmental: -1 },
};
const LOW_EMISSION_GENERATION = new Set(['eolica', 'fotovoltaica', 'termosolar', 'geotermica']);

function projectTopic(project: ConstructionProject): Topic {
  if (project.ministry === 'exteriores') return { issue: 'exteriores', environmental: 0 };
  if (project.ministry === 'interior') return { issue: 'seguridad', environmental: 0 };
  if (project.ministry === 'justicia') return { issue: 'justicia', environmental: 0 };
  if (project.ministry === 'economia') return { issue: 'empresas', environmental: 0 };
  if (project.ministry === 'transporte') {
    if (project.asset) return TRANSPORT_TOPICS[project.asset.kind];
    const id = project.aggregate.id;
    if (id === 'red-secundaria') return TRANSPORT_TOPICS.autovia;
    if (['metro', 'tranvia', 'tren-convencional'].includes(id)) return TRANSPORT_TOPICS['alta-velocidad'];
    return { issue: id === 'recarga' ? 'energia' : 'transporte', environmental: id === 'terminal-logistica' ? -.3 : .5 };
  }
  if (project.site.kind !== 'power') return { issue: 'industria', environmental: -.9 };
  const technology = project.site.technology;
  return { issue: 'energia', environmental: LOW_EMISSION_GENERATION.has(technology) ? .78 : technology === 'hidraulica' ? -.35 : -.8 };
}

/** A reversal is news, but repeatedly toggling the same service cannot stack a reaction. */
export function assessOperation(state:GameState, ref:NewsReference, name:string, status:string, issue:CivicIssue) {
  const opening=status==='operativa' || status==='planificado';
  const permanent=status==='cerrada'||status==='cancelado';
  const id=['operacion',ref.kind,ref.id,status,state.currentDate.slice(0,7)].join('-');
  const title=(status==='planificado'?'Se reanuda la obra':status==='operativa'?'Se recupera el servicio':
    permanent?'Cese definitivo':'Suspensión temporal')+' · '+name;
  const weight=permanent?1:opening?.45:.6;
  const sentiment=opening?weight:-weight;
  const reaction=scheduleRepercussion(state,{id,kind:'obra',title,references:[ref],relatedNewsId:id,
    changes:[{issue,attention:weight,satisfaction:sentiment*.55}],
    organizationReactions:{id,days:25,entries:[
      {organizationId:'empresas',value:sentiment,reason:title},
      {organizationId:'consumidores',value:sentiment*.6,reason:title},
    ]}});
  if(reaction===state) return state;
  return addNews(reaction,[nationalNews(state,{id,headline:title,category:'economia',references:[ref],
    summary:ref.kind==='project'? 'La decisión modifica el calendario de ejecución. El gasto realizado permanece registrado.'
      : 'La decisión afectará a la capacidad disponible en el próximo balance.',
    editorial: {
      headline: status === 'planificado' ? `Se reanuda la obra de «${name}»` : status === 'operativa' ? `«${name}» vuelve al servicio`
        : status === 'cancelado' ? `Se cancela la obra de «${name}»` : status === 'cerrada' ? `Se cierra «${name}»`
          : `Se suspende temporalmente ${ref.kind === 'project' ? 'la obra de ' : 'el servicio en '}«${name}»`,
      lead: ref.kind === 'project' ? permanent ? 'La decisión pone fin al proyecto. El gasto ejecutado hasta hoy queda registrado.'
        : opening ? 'El proyecto vuelve al calendario de ejecución con el avance que ya tenía.'
          : 'La obra queda suspendida y conserva el avance ejecutado hasta hoy.'
        : opening ? 'La instalación vuelve a estar disponible. El uso efectivo se reflejará en el próximo balance.'
          : 'La instalación queda fuera de servicio. El siguiente balance recogerá el cambio de capacidad disponible.',
    },
    sourceOrganizationId:newsOutlet(state.civic,id,g=>Math.abs(g.interests[issue]??0))})]);
}

function serviceSignal(state: GameState, project: ConstructionProject) {
  if (project.action === 'desmantelar') return -.55;
  if (project.ministry === 'exteriores') return Math.min(.38, .12 * project.foreignWork.units);
  if (project.ministry === 'economia') return clamp(project.cost * .8, 0, .45);
  if (project.ministry === 'justicia') {
    const need = project.aggregate.allocations.reduce((total, { regionId, amount }) => {
      const local = state.justice?.regions[regionId];
      const pressure = local ? project.aggregate!.id === 'prisiones' ? local.prisoners / Math.max(1, local.places) : local.days / 185 : .6;
      return total + Math.min(1.6, pressure) * amount;
    }, 0);
    return clamp(Math.log1p(need) * .32, 0, .85);
  }
  if (project.ministry === 'interior') {
    const coverage = project.aggregate.allocations.map(({ regionId, amount }) => {
      const local = state.interior?.regions[regionId];
      return amount * (1 - (project.aggregate.id === 'comisarias' ? local?.coverage ?? 76 : local?.emergency ?? 73) / 100);
    });
    return clamp(Math.log1p(coverage.reduce((total, value) => total + value, 0)) * .42, 0, .85);
  }
  if (project.ministry === 'transporte') {
    const { asset } = project;
    if (!asset) {
      const { allocations } = project.aggregate;
      return clamp(.25 + Math.log1p(allocations.reduce((total, row) => total + row.amount, 0)) * .095, .25, 1.05);
    }
    const economy = state.territorialEconomy;
    const accounts = economy && latestEconomy(economy).regions;
    const network = transportNetwork(state.construction?.transport);
    if (isCorridor(asset.kind)) {
      if (project.action !== 'construir') return .35 + (1 - asset.condition) * .8;
      const { passenger, freight } = corridorDemand(network.filter(item => item.id !== asset.id),
        { ...asset, kind: asset.kind }, accounts, economy?.resources?.current.facilities);
      return clamp(.85 * Math.log1p((passenger + freight * .65) / 60_000) - .45, -.45, 1.35);
    }
    const region = accounts?.[asset.points[0]?.regionId];
    if (!region) return 0;
    const scenario = project.action === 'construir' ? [...network.filter(item => item.id !== asset.id), asset] : network;
    const use = networkTerminalUse(scenario, asset, region.population, region.realGdp);
    return clamp(use.demand / Math.max(1, asset.capacity) - .4, -.4, 1.25);
  }
  const resources = state.territorialEconomy?.resources;
  const cut = resources && latestResources(resources);
  const market = project.site.kind === 'power' ? cut?.power
    : cut?.materials[project.site.kind === 'extraction' ? project.site.resource : 'derivados'];
  return .35 + (market?.demand ? clamp((market.deficit + market.imports * .5) / market.demand, 0, 1) : 0);
}

function topicInterest(group: SocialGroup, issue: CivicIssue, project: ConstructionProject) {
  const interests = group.interests;
  const specific = Math.abs(interests[issue] ?? 0);
  if (project.ministry !== 'transporte') return specific;
  return Math.max(specific, Math.abs(interests.transporte ?? 0) * .75);
}

function reactionTo(state: GameState, project: ConstructionProject, phase: ReactionMilestone, topic: Topic) {
  const delayed = phase === 'retraso';
  const completed = phase === 'finalizacion';
  const treasury = state.nations[state.playerNationId].treasury + project.spent;
  const scale = clamp(.8 + Math.log1p(project.cost * 10) * .46, .8, 2.4);
  const service = delayed ? -.9 : serviceSignal(state, project) * (completed ? 1.12 : 1);
  const pressure = delayed ? .85 : clamp(project.cost / Math.max(1, treasury) * 55, .08, 1.55) * (completed ? .45 : 1);
  const environmental = delayed ? 0 : topic.environmental * (project.action === 'construir' ? 1
    : project.action === 'desmantelar' && completed ? -.65 : .28);
  const work = delayed ? -.44 : project.action === 'desmantelar' ? -.28 : completed ? .22 : .64;
  const factors = [
    { value: service, weight: (group: SocialGroup) => topicInterest(group, topic.issue, project),
      for: 'Valora la mejora de servicio prevista.', against: delayed ? 'Señala que el retraso aplaza la mejora del servicio.'
        : project.action === 'desmantelar' ? 'Cuestiona la pérdida de capacidad.' : 'Cuestiona la utilidad de la inversión para la demanda estimada.' },
    { value: environmental, weight: (group: SocialGroup) => Math.abs(group.interests.medioambiente ?? 0),
      for: 'Valora el potencial de reducir emisiones.', against: 'Advierte de la presión ambiental asociada al proyecto.' },
    { value: work, weight: (group: SocialGroup) => Math.abs(group.interests.empleo ?? 0),
      for: 'Valora la actividad económica que moviliza la obra.', against: delayed ? 'Advierte de la menor actividad de obra por el retraso.' : 'Muestra preocupación por la pérdida de actividad local.' },
    { value: -pressure * .75, weight: (group: SocialGroup) => Math.max(Math.abs(group.interests.fiscalidad ?? 0), Math.abs(group.interests['sector-publico'] ?? 0)),
      for: '', against: delayed ? 'Cuestiona el compromiso de gasto ante el retraso.' : 'Cuestiona el coste y la presión sobre la tesorería.' },
  ];
  const reactions = organizationsWithVoice(state.civic, state.constitution.provisions)
    .filter(group => ['sindicato', 'patronal', 'asociacion'].includes(group.category)).flatMap(group => {
    const contributions = factors.map(factor => ({ ...factor, contribution: factor.value * factor.weight(group) }));
    const total = contributions.reduce((sum, factor) => sum + factor.contribution, 0);
    const value = round1(clamp(total * scale * 4.5, -12, 12));
    if (Math.abs(value) < 1) return [];
    const strongest = contributions.sort((a, b) => (b.contribution - a.contribution) * Math.sign(value))[0];
    return [{ organizationId: group.id, reach: group.reach, value, reason: value > 0 ? strongest.for : strongest.against }];
  });
  const highlights = [
    ...reactions.filter(row => row.value > 0).sort((a, b) => b.value * b.reach - a.value * a.reach).slice(0, 2),
    ...reactions.filter(row => row.value < 0).sort((a, b) => a.value * a.reach - b.value * b.reach).slice(0, 2),
  ];
  const entries: OrganizationReaction[] = highlights.map(({ organizationId, value, reason }) => ({ organizationId, value, reason }));
  const balance = highlights.reduce((sum, row) => sum + row.value * row.reach, 0)
    / Math.max(1, highlights.reduce((sum, row) => sum + row.reach, 0)) / 9;
  const salience = .8 + state.civic.attention[topic.issue] / 100;
  const changes = [
    { issue: topic.issue, attention: round1(scale * 1.7 * salience),
      satisfaction: round1(clamp(scale * salience * (1.5 * service - .6 * pressure + .45 * balance), -6, 6)) },
    { issue: 'medioambiente' as const, attention: round1(Math.abs(environmental) * scale),
      satisfaction: round1(environmental * scale * 1.3) },
  ];
  return { changes, entries };
}

const headlines: Record<Milestone, string> = {
  aprobacion: 'El Gobierno aprueba', inicio: 'Empiezan los trabajos de',
  retraso: 'Se retrasa la ejecución de', finalizacion: 'Terminan los trabajos de',
};
const actions: Record<ConstructionProject['action'], string> = {
  construir: 'la construcción', ampliar: 'la ampliación', modernizar: 'la modernización',
  rehabilitar: 'la rehabilitación', desmantelar: 'el desmantelamiento',
};
const finance = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const monetary = (billions: number) => finance.format(billions * 1_000) + ' M USD';

function prepareBulletin(state: GameState, project: ConstructionProject, phase: Milestone, geography?: TransportGeography) {
  const headline = headlines[phase] + ' «' + project.name + '»';
  const id = 'news-obra-' + phase + '-' + project.id + (phase === 'retraso' ? '-' + state.currentDate : '');
  const topic = projectTopic(project);
  const outlet = newsOutlet(state.civic, id, group => topicInterest(group, topic.issue, project));
  const regions = publicWorkRegions(project, geography).map(regionId => ({
    id: regionId, label: state.territorialEconomy?.regions[regionId]?.name,
  })).filter(region => region.label);
  const assetReference: NewsReference | undefined = project.ministry === 'transporte'
    ? project.asset && { kind: 'transport', id: project.asset.id } : project.ministry === 'industria' ? { kind: 'facility', id: project.site.id } : undefined;
  const siteAvailable = (phase === 'finalizacion' && project.action !== 'desmantelar') ||
    (phase !== 'finalizacion' && project.action !== 'construir');
  const references: NewsReference[] = [
    ...(siteAvailable && assetReference ? [assetReference] : []),
    { kind: 'project', id: project.id },
    { kind: 'ministry', id: project.ministry },
    { kind: 'issue', id: topic.issue },
    ...(project.ministry === 'exteriores' ? [{ kind: 'nation' as const, id: project.foreignWork.country }] : []),
    ...regions.map(({ id }) => ({ kind: 'region' as const, id })),
  ];
  const companyId = project.beneficiaryCompanyId;
  if (companyId) references.push({ kind: 'company', id: companyId });
  const territory = regions.length ? ' Territorio afectado · ' + regions.map(({ label }) => label).join(', ') + '.' : '';
  const ministry = getMinistryTitle(project.ministry);
  const summaries: Record<Milestone, string> = {
    aprobacion: `El ${ministry} ha autorizado ${actions[project.action]} con un presupuesto de ${monetary(project.cost)}.`,
    inicio: `El ${ministry} registra el primer avance de la obra.`,
    retraso: `La obra lleva un ${finance.format(project.progress * 100)} % ejecutado.` +
      (project.delays.length ? ' El último cierre señala ' + project.delays.join(', ').toLocaleLowerCase('es') + '.' : '') +
      (!project.due ? ' La fecha de finalización sigue sin confirmarse.' : ''),
    finalizacion: `El ${ministry} confirma que ha concluido ${actions[project.action]}. Se han desembolsado ${monetary(project.spent)}.`,
  };
  const sponsor = project.sponsorCompanyId && state.enterprises?.companies[project.sponsorCompanyId];
  const report = sponsor ? sponsor.name + ' informa de la evolución de la actuación, financiada con su tesorería empresarial.' : summaries[phase];
  const place = regions.map(({ label }) => label).join(', ');
  const location = place ? ` La actuación abarca ${place}.` : '';
  const stage = {
    aprobacion: `${ministry} ha autorizado ${actions[project.action]}.${location}`,
    inicio: `La obra registra su primer avance sobre el terreno.${location}`,
    retraso: `La obra acumula un ${formatSpanishNumber(project.progress * 100)} % de avance.` +
      (project.delays.length ? ` Las dificultades registradas incluyen ${project.delays.join(', ').toLocaleLowerCase('es')}.` : '') +
      (!project.due ? ' La fecha de finalización sigue pendiente.' : ''),
    finalizacion: `Ha concluido ${actions[project.action]}.${location}`,
  }[phase];
  const amount = phase === 'aprobacion' ? {
    label: 'Presupuesto previsto', value: formatUsdExact(project.cost),
    source: 'Estimación registrada al autorizar el proyecto. El gasto ejecutado se registra a medida que se pagan las obras.',
  } : phase === 'finalizacion' ? {
    label: 'Gasto ejecutado', value: formatUsdExact(project.spent),
    source: 'Desembolsos acumulados en el expediente de obra hasta su finalización.',
  } : undefined;
  const news = nationalNews(state, {
    id, headline, summary: report + territory, category: 'economia', sourceOrganizationId: outlet, references,
    editorial: {
      lead: stage,
      ...(sponsor && { paragraphs: [`${sponsor.name} financia la actuación con su tesorería empresarial.`],
        context: [{ kind: 'company', id: sponsor.id }] }),
      ...(amount && { facts: [amount] }),
    },
  });
  if (phase === 'inicio' || sponsor) return { state, news };
  const { entries, changes } = reactionTo(state, project, phase, topic);
  const reaction = scheduleRepercussion(state, {
    id: 'reaccion-' + id, title: headline, kind: 'obra', relatedNewsId: id,
    changes, organizationReactions: { id: project.id, days: 30, entries },
  });
  return { state: reaction, news };
}

export function announceConstruction(state: GameState, project: ConstructionProject, geography?: TransportGeography): GameState {
  const bulletin = prepareBulletin(state, project, 'aprobacion', geography);
  return addNews(bulletin.state, [bulletin.news]);
}

export function reportConstructionMilestones(state: GameState, previous?: ConstructionState, geography?: TransportGeography) {
  const news: SimulatedNewsEvent[] = [];
  const construction = state.construction;
  if (!construction?.lastMonth || construction.lastMonth === previous?.lastMonth) return { state, news };
  const former = new Map(previous?.projects.map(project => [project.id, project]));
  for (const project of construction.projects) {
    const old = former.get(project.id);
    if (!old || old.status === 'finalizado') continue;
    const delayed = projectProblem(project, state.currentDate) &&
      !projectProblem(old, (previous?.lastMonth ?? old.approved.slice(0, 7)) + '-01');
    const phase = project.status === 'finalizado' ? 'finalizacion' : delayed ? 'retraso'
      : project.started && !old.started && project.cost >= .08 ? 'inicio' : undefined;
    if (!phase) continue;
    const bulletin = prepareBulletin(state, project, phase, geography);
    state = bulletin.state;
    news.push(bulletin.news);
  }
  return { state, news };
}
