import { addMonths, daysBetween } from './calendar';
import { evaluateConstruction, type ConstructionProject } from './construction';
import { latestEconomy } from './economy/accounts';
import type { InitiativeObservation, InitiativeObjective } from './initiativeTypes';
import { linkAnchor, routeOptions, type TransportGeography } from './transportGeography';
import { distanceKm, isCorridor, transportNetwork, type TransportAsset } from './transportInfrastructure';
import { buildTransportGraph, corridorConnection, networkTerminalUse, nodeKey, TRANSPORT_MODES } from './transportNetwork';
import type { GameState, NewsReference } from './types';

const pc = (share: number) => Math.round(share * 100);
const quotation = (cost: number, months: number) => ` La evaluación preliminar estima ${Math.round(cost * 1_000)} M USD y ${months} meses base.`;

export function projectProblem(project: ConstructionProject, date: string) {
  const age = daysBetween(project.approved, date);
  if (project.status === 'suspendido') return age >= 120 && project.cost >= .3;
  return age >= 90 && project.status === 'ralentizado'
    && (!project.due || project.due >= addMonths(project.baselineDue ?? addMonths(project.approved, project.months), 4));
}

export function observeProjects(state: GameState, ministry: ConstructionProject['ministry']): InitiativeObservation[] {
  return (state.construction?.projects ?? []).filter(project => project.ministry === ministry && projectProblem(project, state.currentDate)).map(project => ({
    situationId: `project:${project.id}:delay`, objective: { kind: 'project', id: project.id }, kind: 'advertencia', persistence: 2,
    title: `Seguimiento de la obra ${project.name}`,
    summary: `${project.name} está ${project.status}, con el ${pc(project.progress)} % ejecutado.`
      + (project.delays.length ? ` El último cierre señala ${project.delays.join(', ').toLowerCase()}.` : '')
      + (!project.due ? ' El ritmo actual impide estimar una fecha de finalización.' : ` La fecha prevista es ${project.due}.`),
    priority: project.due ? 63 : 76,
    facts: [{ label: 'Obra ejecutada', value: pc(project.progress), unit: '%' }, { label: 'Inversión acumulada', value: project.spent * 1000, unit: 'M USD' }],
    references: [{ kind: 'project', id: project.id }, { kind: 'region', id: project.regionId }],
    action: { kind: 'reference', reference: { kind: 'project', id: project.id } },
  }));
}

export function terminalMetrics(state: GameState, asset: TransportAsset) {
  const figures = state.territorialEconomy && latestEconomy(state.territorialEconomy).regions[asset.points[0]?.regionId];
  if (!figures || isCorridor(asset.kind) || asset.status !== 'operativa') return;
  const network = transportNetwork(state.construction?.transport);
  const { demand, capacity, served } = networkTerminalUse(network, asset, figures.population, figures.realGdp);
  const modes = asset.kind === 'puerto' ? ['autovia'] as const : TRANSPORT_MODES;
  const linked = modes.some(mode => {
    const graph = buildTransportGraph(network, mode);
    const paths = graph.paths(`terminal:${asset.id}`);
    return [...paths.keys()].some(key => key.startsWith('city:'));
  });
  return { demand, capacity, utilization: served / Math.max(1, capacity), unmet: Math.max(0, demand - served), linked };
}

function observeTransportAssets(state: GameState): InitiativeObservation[] {
  const observations: InitiativeObservation[] = [];
  for (const asset of transportNetwork(state.construction?.transport)) {
    if (asset.status !== 'operativa') continue;
    const terminal = terminalMetrics(state, asset);
    const impairment: Pick<InitiativeObservation, 'kind' | 'summary' | 'priority' | 'facts'> & {
      measure: Extract<InitiativeObjective, { kind: 'facility' | 'transport' }>['measure'];
      action?: 'ampliar' | 'rehabilitar' | 'modernizar';
      limit: number;
    } | undefined = asset.condition < .65 ? {
      kind: 'recomendación', measure: 'condition', action: 'rehabilitar', limit: .8, priority: 65,
      summary: `${asset.name} funciona con una conservación del ${pc(asset.condition)} %. Conviene evaluar una rehabilitación.`,
      facts: [{ label: 'Conservación', value: pc(asset.condition), unit: '%' }],
    } : asset.level <= 2 ? {
      kind: 'recomendación', measure: 'level', action: 'modernizar', limit: 3, priority: 57,
      summary: `${asset.name} opera en el nivel ${asset.level}. La modernización permite mejorar velocidad o capacidad efectiva, según el tipo de infraestructura.`,
      facts: [{ label: 'Nivel operativo', value: asset.level, unit: '/5' }],
    } : terminal && terminal.utilization >= .92 && terminal.unmet > terminal.capacity * .05 ? {
      kind: 'recomendación', measure: 'saturation', action: 'ampliar', limit: .95, priority: 59 + Math.min(13, 12 * terminal.unmet / Math.max(1, terminal.capacity)),
      summary: `${asset.name} utiliza el ${pc(terminal.utilization)} % de su capacidad efectiva y queda demanda sin atender. Conviene estudiar una ampliación.`,
      facts: [{ label: 'Utilización', value: pc(terminal.utilization), unit: '%' }, { label: 'Demanda anual sin cubrir', value: terminal.unmet, unit: asset.kind === 'puerto' ? 't' : 'viajes' }],
    } : terminal && terminal.utilization < .22 ? {
      kind: 'advertencia', measure: 'underuse', limit: .30, priority: 51,
      summary: `${asset.name} utiliza el ${pc(terminal.utilization)} % de su capacidad efectiva. Conviene revisar su utilización antes de ampliar.`,
      facts: [{ label: 'Utilización', value: pc(terminal.utilization), unit: '%' }],
    } : terminal && !terminal.linked && terminal.utilization > .55 ? {
      kind: 'oportunidad', measure: 'unlinked', limit: 1, priority: 50 + terminal.utilization * 7,
      summary: `${asset.name} tiene uso significativo y carece de un enlace explícito a la red estratégica del juego. Conviene estudiar la conexión de acceso a la terminal.`,
      facts: [{ label: 'Utilización', value: pc(terminal.utilization), unit: '%' }],
    } : undefined;
    if (!impairment) continue;
    const { measure, action, limit, ...details } = impairment;
    const proposal = action ? { action, transportId: asset.id } : undefined;
    const assessment = proposal && evaluateConstruction(state, proposal);
    const viable = assessment?.project && !!assessment.work?.rate;
    const reference = { kind: 'transport', id: asset.id } as const;
    observations.push({
      ...details, situationId: `transport:${asset.id}:${measure}`, kind: viable || !proposal ? details.kind : 'advertencia',
      summary: details.summary + (viable && assessment.project ? quotation(assessment.project.cost, assessment.project.months)
        : proposal ? ' La actuación no está disponible en las condiciones actuales.' : ''),
      objective: { kind: 'transport', id: asset.id, measure, limit },
      title: `${measure === 'unlinked' ? 'Acceso estratégico' : 'Capacidad y estado'} de ${asset.name}`,
      persistence: 2, references: [reference, { kind: 'issue', id: 'transporte' }, { kind: 'region', id: asset.points[0].regionId }],
      action: proposal && viable ? { kind: 'evaluate', proposal } : { kind: 'reference', reference },
    });
  }
  return observations;
}

function observeConnections(state: GameState, geography: TransportGeography): InitiativeObservation[] {
  const economy = state.territorialEconomy;
  if (!economy) return [];
  const network = transportNetwork(state.construction?.transport);
  const figures = latestEconomy(economy).regions;
  const result: InitiativeObservation[] = [];
  const cityData = new Map(geography.cities.map(city => [city.id, city]));
  for (const mode of TRANSPORT_MODES) {
    const graph = buildTransportGraph(network, mode);
    const cities = routeOptions(state, geography, mode).anchors.filter(({ point }) =>
      point.node?.kind === 'city' && (cityData.get(point.node.id)?.referencePopulation ?? 0) >= 75_000);
    const candidates = cities.flatMap((first, i) => cities.slice(i + 1).flatMap(second => {
      const { point: a } = first, { point: b } = second;
      const km = distanceKm(a, b);
      if (km < 25 || km > 180) return [];
      const current = corridorConnection(graph, a, b);
      if (current.savings > (mode === 'autovia' ? .40 : .61)) return [];
      const population = Math.sqrt(cityData.get(a.node!.id)!.referencePopulation! * cityData.get(b.node!.id)!.referencePopulation!);
      const output = Math.sqrt((figures[a.regionId]?.realGdp ?? 0) * (figures[b.regionId]?.realGdp ?? 0));
      const unites = current.hours === undefined && graph.nodes.has(nodeKey(a.node!)) && graph.nodes.has(nodeKey(b.node!));
      return [{ first, second, current, unites, score: (population / 100_000 + .012 * Math.min(output, 150))
        * (1 - current.savings) * (unites ? 2 : 1) / Math.sqrt(km) }];
    })).sort((a, b) => b.score - a.score || a.first.name.localeCompare(b.first.name, 'es'));
    for (const { first, second, current, unites } of candidates.slice(0, 9)) {
      const proposal = { transportKind: mode, capacity: 0, points: [first.point, second.point] };
      const candidate = evaluateConstruction(state, proposal, geography);
      const draft = candidate.project;
      const benefit = candidate.demand;
      if (!draft || !benefit || benefit.endpointSavings < current.savings + .035 || benefit.passenger < 37_000
        || benefit.passenger + benefit.freight * .35 < draft.cost * 56_000) continue;
      const name = `${first.name}–${second.name}`;
      const key = [first.point.node!.id, second.point.node!.id].sort().join(':');
      const references: NewsReference[] = [
        { kind: 'city', id: first.point.node!.id }, { kind: 'city', id: second.point.node!.id },
        { kind: 'issue', id: mode === 'autovia' ? 'transporte-terrestre' : 'transporte-ferroviario' },
      ];
      result.push({
        situationId: `connection:${mode}:${key}`, objective: { kind: 'connection', mode, from: first.point, to: second.point,
          savings: Math.max(current.savings + .02, benefit.endpointSavings * .82) }, kind: 'oportunidad', persistence: 1,
        title: `${mode === 'autovia' ? 'Conexión viaria' : 'Conexión de alta velocidad'} ${name}`,
        summary: `El ministerio ha evaluado un corredor entre ${first.name} y ${second.name}.`
          + (unites ? ' El trazado enlazaría dos redes estratégicas hoy separadas.'
            : current.hours !== undefined ? ' Mejoraría el tiempo frente a la conexión estratégica disponible.' : ' Ofrecería una alternativa estratégica a la conexión convencional.')
          + quotation(draft.cost, draft.months)
          + (!candidate.work?.rate ? ' En las condiciones actuales, la obra carece de ritmo de ejecución estimable.' : ''),
        priority: Math.min(71, 54 + Math.log1p(benefit.passenger / 100_000) * 5 + (unites ? 4 : 0)),
        facts: [{ label: 'Pares de destinos con mejora', value: benefit.improvedPairs, unit: '' },
          { label: 'Demanda anual equivalente adicional', value: benefit.passenger, unit: 'viajes' },
          ...(benefit.freight > 0 ? [{ label: 'Demanda anual equivalente de mercancías', value: benefit.freight, unit: 't' }] : []),
          { label: 'Longitud', value: distanceKm(first.point, second.point), unit: 'km' }],
        references, action: { kind: 'evaluate', proposal },
      });
      break;
    }
  }
  return result;
}

function observeNetworkLinks(state: GameState, geography: TransportGeography): InitiativeObservation[] {
  const network = transportNetwork(state.construction?.transport);
  const result: InitiativeObservation[] = [];
  for (const mode of TRANSPORT_MODES) {
    const graph = buildTransportGraph(network, mode);
    const routes = network.filter(asset => asset.status === 'operativa' && asset.kind === mode).flatMap(asset => {
      const first = asset.points.find(point => point.node)?.node;
      return first ? [{ asset, key: nodeKey(first) }] : [];
    });
    const detached = routes.flatMap((first, index) => routes.slice(index + 1).flatMap(second =>
      graph.paths(first.key).has(second.key) ? [] : [{ first: first.asset, second: second.asset }]));
    const cuts = new Map<string, NonNullable<ReturnType<typeof linkAnchor>>[]>();
    const anchors = (asset: TransportAsset) => {
      const existing = cuts.get(asset.id);
      if (existing) return existing;
      const options = asset.points.slice(1).flatMap((_, segment) => [0, .5, 1].flatMap(fraction => {
        const anchor = linkAnchor(state, geography, asset, segment, fraction);
        return anchor ? [anchor] : [];
      }));
      cuts.set(asset.id, options);
      return options;
    };
    const options = detached.flatMap(({ first, second }) => {
      const candidates = anchors(first).flatMap(a => anchors(second).map(b => ({ a, b, km: distanceKm(a.point, b.point) })))
        .filter(row => row.km >= 2 && row.km <= 100).sort((a, b) => a.km - b.km);
      return candidates.slice(0, 1).map(best => ({ ...best, first, second }));
    }).sort((a, b) => a.km - b.km).slice(0, 4);
    for (const { a, b, first, second, km } of options) {
      const proposal = { transportKind: mode, capacity: 0, points: [a.point, b.point] };
      const { project, demand, work } = evaluateConstruction(state, proposal, geography);
      if (!project || !demand || demand.passenger + demand.freight * .35 < Math.max(37_000, project.cost * 56_000)) continue;
      result.push({
        situationId: `junction:${mode}:${[first.id, second.id].sort().join(':')}`, kind: 'oportunidad', persistence: 1, priority: 68,
        title: `Enlace entre ${first.name} y ${second.name}`,
        summary: `El ministerio ha evaluado un enlace de ${Math.round(km)} km entre corredores que operan en redes separadas.`
          + quotation(project.cost, project.months)
          + (!work?.rate ? ' En las condiciones actuales, la obra carece de ritmo de ejecución estimable.' : ''),
        objective: { kind: 'connection', mode, from: a.point, to: b.point, savings: Math.max(.025, demand.endpointSavings * .80) },
        facts: [{ label: 'Longitud', value: km, unit: 'km' }, { label: 'Pares de destinos con mejora', value: demand.improvedPairs, unit: '' }],
        references: [{ kind: 'transport', id: first.id }, { kind: 'transport', id: second.id }],
        action: { kind: 'evaluate', proposal },
      });
      break;
    }
  }
  return result;
}

export function transportInitiatives(state: GameState, geography?: TransportGeography) {
  const quarterly = Number(state.currentDate.slice(5, 7)) % 3 === 2;
  return [...observeProjects(state, 'transporte'), ...observeTransportAssets(state),
    ...(geography && quarterly ? [...observeNetworkLinks(state, geography), ...observeConnections(state, geography)] : [])];
}
