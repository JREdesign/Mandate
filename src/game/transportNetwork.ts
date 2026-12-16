import type { EconomyFigures } from './economy/types';
import { SPAIN_PROVINCIAL_CAPITALS } from './spainCities';
import { SPAIN_REGION_PROFILES } from './regionProfiles';
import type { FacilityMonth } from './resources/types';
import {
  distanceKm, isCorridor, terminalUse, type CorridorKind, type TransportAsset, type TransportNode, type TransportPoint,
} from './transportInfrastructure';

type Accounts = Readonly<Record<string, EconomyFigures>>;
type IndustrialUse = Readonly<Record<string, FacilityMonth>>;
type Edge = { to: string; hours: number; capacity: number };
type Path = { hours: number; capacity: number };
export interface Access { passenger: number; freight: number }
export const NO_ACCESS: Access = { passenger: 0, freight: 0 };
export const TRANSPORT_MODES: readonly CorridorKind[] = ['autovia', 'alta-velocidad'];
const MODE = {
  autovia: { speed: 110, ordinary: 63, boarding: .12 },
  'alta-velocidad': { speed: 235, ordinary: 76, boarding: .45 },
};
const cityCensus = new Map(SPAIN_PROVINCIAL_CAPITALS.map(([, id, , population]) => [id, population]));

export function nodeKey(node: TransportNode): string {
  return node.kind === 'link' ? `link:${node.id}:${node.segment}:${node.fraction}` : `${node.kind}:${node.id}`;
}

/** Split existing edges at requested chainages without adding length or altering the original asset. */
export function buildTransportGraph(assets: readonly TransportAsset[], kind: CorridorKind, queryPoints: TransportPoint[] = []) {
  const routes = assets.filter(asset => asset.kind === kind && asset.status === 'operativa');
  const byId = new Map(routes.map(route => [route.id, route]));
  const cuts = new Map<string, Map<number, { fraction: number; key: string }[]>>();
  const nodes = new Map<string, TransportPoint>();
  const adjacency = new Map<string, Edge[]>();
  function register(point: TransportPoint) {
    const node = point.node!;
    const key = nodeKey(node);
    if (!nodes.has(key)) nodes.set(key, point);
    if (node.kind === 'link') {
      const target = byId.get(node.id);
      if (!target || node.segment < 0 || node.segment + 1 >= target.points.length || !(node.fraction >= 0 && node.fraction <= 1)) return;
      const segments = cuts.get(node.id) ?? new Map<number, { fraction: number; key: string }[]>();
      const segment = segments.get(node.segment) ?? [];
      if (!segment.some(cut => cut.key === key)) segment.push({ fraction: node.fraction, key });
      segments.set(node.segment, segment);
      cuts.set(node.id, segments);
    }
  }
  for (const route of routes) for (const point of route.points) if (point.node) register(point);
  for (const point of queryPoints) if (point.node?.kind === 'link') register(point);
  const addEdge = (a: string, b: string, hours: number, capacity: number) => {
    if (a === b) return;
    adjacency.set(a, [...(adjacency.get(a) ?? []), { to: b, hours, capacity }]);
    adjacency.set(b, [...(adjacency.get(b) ?? []), { to: a, hours, capacity }]);
  };
  for (const route of routes) {
    const quality = Math.max(.15, route.condition) * (.77 + .076 * route.level);
    const speed = MODE[kind].speed * (.60 + .40 * quality);
    const vertex = (i: number) => route.points[i].node ? nodeKey(route.points[i].node!) : `vertex:${route.id}:${i}`;
    for (let i = 0; i + 1 < route.points.length; i++) {
      const hours = distanceKm(route.points[i], route.points[i + 1]) / speed;
      const chain = [{ fraction: 0, key: vertex(i) },
        ...(cuts.get(route.id)?.get(i) ?? []).sort((a, b) => a.fraction - b.fraction),
        { fraction: 1, key: vertex(i + 1) }];
      chain.slice(1).forEach((to, step) => {
        const from = chain[step];
        addEdge(from.key, to.key, (to.fraction - from.fraction) * hours, quality);
      });
    }
  }
  const byOrigin = new Map<string, Map<string, Path>>();
  function paths(origin: string) {
    const cached = byOrigin.get(origin);
    if (cached) return cached;
    const result = new Map<string, Path>([[origin, { hours: 0, capacity: 1.15 }]]);
    const unvisited = new Set([origin]);
    while (unvisited.size) {
      let next = '';
      let best = Infinity;
      for (const id of unvisited) {
        const hours = result.get(id)!.hours;
        if (hours < best) { best = hours; next = id; }
      }
      unvisited.delete(next);
      const current = result.get(next)!;
      for (const edge of adjacency.get(next) ?? []) {
        const path = { hours: current.hours + edge.hours, capacity: Math.min(current.capacity, edge.capacity) };
        const previous = result.get(edge.to);
        if (previous && (previous.hours < path.hours || previous.hours === path.hours && previous.capacity >= path.capacity)) continue;
        result.set(edge.to, path);
        unvisited.add(edge.to);
      }
    }
    byOrigin.set(origin, result);
    return result;
  }
  return { kind, nodes, paths };
}

type Graph = ReturnType<typeof buildTransportGraph>;
type DemandAnchor = { key: string; point: TransportPoint; population: number; output: number; passenger: number; freight: number };

function demandAnchors(graph: Graph, assets: readonly TransportAsset[], accounts?: Accounts, industrial?: IndustrialUse) {
  const terminals = new Map(assets.filter(asset => !isCorridor(asset.kind) && asset.status === 'operativa').map(asset => [asset.id, asset]));
  const anchors: DemandAnchor[] = [];
  for (const [key, point] of graph.nodes) {
    const node = point.node!;
    const region = accounts?.[point.regionId];
    const reference = SPAIN_REGION_PROFILES[point.regionId]?.population ?? region?.population ?? 1;
    const terminal = node.kind === 'terminal' ? terminals.get(node.id) : undefined;
    if (node.kind === 'terminal' && !terminal || node.kind === 'link' || node.kind === 'junction') continue;
    const industry = node.kind === 'facility' ? industrial?.[node.id] : undefined;
    if (node.kind === 'facility' && industrial && (!industry || !['operativa', 'parcial'].includes(industry.status))) continue;
    const census = node.kind === 'city' ? cityCensus.get(node.id) ?? 18_000 : 0;
    const share = Math.min(1, census / reference);
    const population = share * (region?.population ?? reference);
    const output = share * (region?.realGdp ?? reference * .000026);
    // Terminals and mines are additional trip attractors; they do not have an attributed population or GDP.
    const utilization = terminal ? networkTerminalUse(assets, terminal, region?.population ?? reference, region?.realGdp ?? reference * .000026) : undefined;
    const tourism = region?.sectors.servicios?.realValueAdded ?? 0;
    const visitorWeight = Math.min(.25, tourism / Math.max(1, region?.realGdp ?? 1) * .28);
    const industrialUse = industry ? industry.utilization * (.10 + Math.min(1.4, industry.employed.reduce((a, b) => a + b, 0) / 550)) : .16;
    anchors.push({ key, point, population, output,
      passenger: population / 1e6 * (1 + visitorWeight) + (terminal?.kind === 'aeropuerto' ? (utilization?.served ?? 0) / 22e6 : 0),
      freight: output / 40 + (terminal?.kind === 'puerto' ? (utilization?.served ?? 0) / 40e6
        : node.kind === 'facility' ? industrialUse : 0) });
  }
  return anchors;
}

export function corridorConnection(graph: Graph, from: TransportPoint, to: TransportPoint) {
  const directKm = distanceKm(from, to);
  const conventional = MODE[graph.kind];
  const ordinaryHours = .18 + directKm * 1.36 / conventional.ordinary;
  const path = from.node && to.node ? graph.paths(nodeKey(from.node)).get(nodeKey(to.node)) : undefined;
  const strategicHours = path ? path.hours + conventional.boarding : undefined;
  const saved = strategicHours === undefined ? 0 : Math.max(0, 1 - strategicHours / ordinaryHours);
  return { hours: strategicHours, conventionalHours: ordinaryHours, savings: saved, capacity: path?.capacity ?? 0 };
}

export function networkTerminalUse(assets: readonly TransportAsset[], asset: TransportAsset, population: number, output: number) {
  const regionId = asset.points[0]?.regionId;
  const peerCapacity = assets.reduce((sum, peer) => sum + (peer.kind === asset.kind && peer.points[0]?.regionId === regionId
    && peer.status === 'operativa' ? peer.capacity : 0), 0);
  const share = peerCapacity > 0 ? Math.min(1, asset.capacity / peerCapacity) : 1;
  return terminalUse(asset, population * share, output * share);
}

/** Each origin/destination pair contributes once per mode, via its quickest explicit path. */
export function transportAccessibility(assets: readonly TransportAsset[], accounts?: Accounts, industrial?: IndustrialUse) {
  const raw: Record<string, Access> = {};
  const region = (id: string) => raw[id] ??= { ...NO_ACCESS };
  for (const asset of assets) {
    if (asset.status !== 'operativa' || isCorridor(asset.kind) || asset.kind === 'puerto-petrolero') continue;
    const id = asset.points[0].regionId;
    const population = accounts?.[id]?.population ?? SPAIN_REGION_PROFILES[id]?.population ?? 100_000;
    const use = networkTerminalUse(assets, asset, population, accounts?.[id]?.realGdp ?? population * .000026);
    if (asset.kind === 'puerto') region(id).freight += Math.log1p(use.served / 28e6) * .30;
    else region(id).passenger += Math.log1p(use.served / 8e6) * .28;
  }
  for (const mode of TRANSPORT_MODES) {
    const graph = buildTransportGraph(assets, mode);
    const anchors = demandAnchors(graph, assets, accounts, industrial);
    for (let i = 0; i < anchors.length; i++) for (let j = i + 1; j < anchors.length; j++) {
      const a = anchors[i], b = anchors[j];
      const connection = corridorConnection(graph, a.point, b.point);
      if (!connection.savings) continue;
      const distance = distanceKm(a.point, b.point);
      const viability = connection.savings * Math.min(1.05, connection.capacity) / (1 + distance / 280);
      const passenger = Math.sqrt(a.passenger * b.passenger) * viability * (mode === 'autovia' ? .67 : 1);
      const freight = mode === 'autovia' ? Math.sqrt(a.freight * b.freight) * viability * .80 : 0;
      const destinations = new Set([a.point.regionId, b.point.regionId]);
      for (const id of destinations) {
        region(id).passenger += passenger;
        region(id).freight += freight;
      }
    }
  }
  return Object.fromEntries(Object.entries(raw).map(([id, access]) => [
    id, { passenger: 1 - Math.exp(-access.passenger / 2.4), freight: 1 - Math.exp(-access.freight / 2.4) },
  ]));
}

export function accessScore(access = NO_ACCESS) {
  return access.passenger * .55 + access.freight * .45;
}

export function transportAccess(assets: readonly TransportAsset[], regionId: string, accounts?: Accounts, industrial?: IndustrialUse) {
  return accessScore(transportAccessibility(assets, accounts, industrial)[regionId]);
}

export function corridorDemand(assets: readonly TransportAsset[], proposal: TransportAsset & { kind: CorridorKind }, accounts?: Accounts, industrial?: IndustrialUse) {
  const existing = buildTransportGraph(assets, proposal.kind);
  const toBuild = [...assets, proposal];
  const extended = buildTransportGraph(toBuild, proposal.kind);
  const anchors = demandAnchors(extended, toBuild, accounts, industrial);
  let passenger = 0, freight = 0, beneficiaries = 0, improvedPairs = 0;
  const served = new Set<string>();
  for (let i = 0; i < anchors.length; i++) for (let j = i + 1; j < anchors.length; j++) {
    const a = anchors[i], b = anchors[j];
    const before = corridorConnection(existing, a.point, b.point);
    const after = corridorConnection(extended, a.point, b.point);
    const gain = Math.max(0, after.savings * Math.min(1.05, after.capacity) - before.savings * Math.min(1.05, before.capacity));
    if (gain < .002) continue;
    const distance = distanceKm(a.point, b.point);
    const weight = gain / (1 + distance / 280);
    passenger += 1e6 * Math.sqrt(a.passenger * b.passenger) * weight * (proposal.kind === 'autovia' ? .67 : 1);
    if (proposal.kind === 'autovia') freight += 1e6 * Math.sqrt(a.freight * b.freight) * weight * .80;
    for (const anchor of [a, b]) if (!served.has(anchor.key)) {
      served.add(anchor.key);
      beneficiaries += anchor.population;
    }
    improvedPairs++;
  }
  const from = proposal.points[0];
  const to = proposal.points.at(-1)!;
  const endpoints = corridorConnection(extended, from, to);
  return { passenger, freight, beneficiaries, improvedPairs, endpointSavings: endpoints.savings, endpointHours: endpoints.hours };
}
