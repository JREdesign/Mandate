import { addMonths } from '../calendar';
import { clamp, currentValue, sum } from '../policies';
import { recordMonth, retainAnnual, yearAtClose } from '../statisticalHistory';
import type { LocalDelivery } from '../territory/budget';
import { regionalNetworkKm } from '../territory/needs';
import type { GameState } from '../types';
import type { TransportBudgetPlan } from './budget';
import { transportAreas, transportInventories, type TransportArea, type TransportInventory, type TransportLevels } from './catalog';
import { inventoryTotal, openingInventory, ordinaryInventory, regionDensity, strategicInventory, type TransportInventoryState } from './inventory';
import { SPAIN_TRANSPORT_BUDGET, transportOpening, type TransportLawId } from './profiles';
import { latestEconomy } from '../economy/accounts';
import { isPort, transportNetwork } from '../transportInfrastructure';
import type { SituationObservation } from '../management/persistence';

const regulatory = ['radares', 'velocidad-ciudad', 'velocidad-carretera', 'velocidad-autovia', 'edad-conduccion',
  'alcoholemia', 'itv', 'autonomos', 'circulacion-ambiental', 'transporte-mercancias', 'operadores-transporte'] as const;
type Regulation = typeof regulatory[number];
type Regulations = Partial<Record<Regulation, number>>;
type Conditions = { road: number; rail: number };
type ServiceCut = {
  date: string;
  quality: number;
  safety: number;
  access: number;
  condition: Conditions;
};
type InventoryCut = { date: string; regions: Record<string, TransportInventory>; strategic: ReturnType<typeof strategicInventory> };
export interface TransportState {
  nationId: string;
  levels: TransportLevels;
  effective: TransportLevels;
  regulation: Regulations;
  condition: Conditions;
  regionalCondition?: Record<string, Conditions>;
  monthly: ServiceCut[];
  annual: InventoryCut[];
  lastBudgetNotice?: string;
}

export function transportState(state: GameState): TransportState {
  return state.transport?.nationId === state.playerNationId ? state.transport : {
    nationId: state.playerNationId, levels: {}, effective: {}, regulation: {},
    condition: { road: 1, rail: 1 }, monthly: [], annual: [],
  };
}

function regulationValue(id: TransportLawId, value: number) {
  if (id === 'velocidad-autovia') return value || 155;
  if (id === 'itv') return value || 72;
  return value;
}

/** Ordinary condition is the fallback for regions without an override, not the national result. */
export function nationalTransportCondition(state: GameState, transport = transportState(state)): Conditions {
  if (!Object.keys(transport.regionalCondition ?? {}).length) return transport.condition;
  const km = Object.entries(regionalNetworkKm(state));
  const average = (mode: keyof Conditions) => {
    const total = sum(km.map(([, local]) => local[mode]));
    return total ? sum(km.map(([id, local]) => local[mode] *
      (transport.regionalCondition?.[id] ?? transport.condition)[mode])) / total : transport.condition[mode];
  };
  return { road: average('road'), rail: average('rail') };
}

/** Bounded service indices. Default to the national aggregate; explicit snapshots may represent a local region or a draft. */
export function transportServices(state: GameState,
  transport = { ...transportState(state), condition: nationalTransportCondition(state) }, regulations = transport.regulation) {
  const baseline = (id: TransportLawId) => regulationValue(id, transportOpening(state.playerNationId, id));
  const delta = (id: Regulation) => (regulations[id] ?? baseline(id)) - baseline(id);
  const service = (id: TransportArea) => transport.effective[id] ?? 1;
  const tech = state.nations[state.playerNationId]?.technology ?? 0;
  const readiness = clamp((tech - 55) / 35, 0, 1);
  const enforcement = clamp(service('seguridad'), .3, 1.35);
  const safety = clamp(1 + .19 * (enforcement - 1) + .075 * enforcement * (Math.sqrt(Math.max(0, baseline('radares') + delta('radares')) / 2_000)
      - Math.sqrt(baseline('radares') / 2_000)) - delta('velocidad-ciudad') * .0028 - delta('velocidad-carretera') * .0022
      - delta('velocidad-autovia') * .0014 + delta('edad-conduccion') * .018 - delta('alcoholemia') * .20 * enforcement
      - delta('itv') * .002 + delta('transporte-mercancias') * .012 + (transport.condition.road - 1) * .18, .62, 1.32);
  const automation = clamp(delta('autonomos') * readiness * Math.min(1.2, service('modernizacion')) * .025, -.08, .08);
  const operatorAccess = delta('operadores-transporte') * .035;
  const tariff = currentValue(state.civic, 'tarifa-transporte') - baseline('tarifa-transporte');
  const modes = {
    publico: clamp(service('publico') + operatorAccess - tariff * .045, .35, 1.45),
    ciclista: service('ciclista'),
    carretera: clamp(service('carretera') * transport.condition.road + delta('velocidad-carretera') * .003
      + delta('velocidad-autovia') * .002 + delta('velocidad-ciudad') * .0015 - delta('edad-conduccion') * .016
      + delta('alcoholemia') * .037 + delta('itv') * .0012 + automation, .35, 1.45),
    ferroviario: service('ferroviario') * transport.condition.rail + operatorAccess,
    aereo: service('aereo'),
    maritimo: service('maritimo'),
    accesibilidad: service('accesibilidad'),
    'conservacion-viaria': transport.condition.road,
    'conservacion-ferroviaria': transport.condition.rail,
    seguridad: safety,
    modernizacion: clamp(1 + (service('modernizacion') - 1) * (.35 + readiness * .65) + automation, .35, 1.45),
    rural: service('rural') * transport.condition.road,
  } satisfies Record<TransportArea, number>;
  const freight = clamp(modes.carretera * .53 + modes.ferroviario * .18 + modes.maritimo * .18 + modes.modernizacion * .11
    - delta('transporte-mercancias') * .028 - delta('circulacion-ambiental') * .016, .45, 1.45);
  const access = clamp(modes.publico * .42 + modes.accesibilidad * .28 + modes.rural * .30, .40, 1.45);
  const fuel = clamp(1 + delta('velocidad-ciudad') * .0007 + delta('velocidad-carretera') * .0018 + delta('velocidad-autovia') * .0013
    - delta('circulacion-ambiental') * .035 + delta('itv') * .00045 - automation * .25
    - (modes.ciclista - 1) * .022 - (modes.publico - 1) * .018, .80, 1.22);
  const quality = transportAreas.reduce((total, id) => total + clamp(modes[id], .35, 1.45) * SPAIN_TRANSPORT_BUDGET[id], 0);
  return { quality, safety, access, freight, fuel, modes, automation, readiness };
}

export function projectedRegulation(state: GameState) {
  return Object.fromEntries(regulatory.map(id => [id, regulationValue(id, currentValue(state.civic, id))])) as Regulations;
}

export function serviceTargets(plan: TransportBudgetPlan, paid: (item: string, amount: number) => number, deviations?: Conditions) {
  const targets = Object.fromEntries(plan.lines.map(line => {
    const effective = line.base > 0 ? paid(line.item, line.executable) / line.base : 0;
    return [line.id, clamp(effective, .35, 1.45)];
  })) as Record<TransportArea, number>;
  const upkeep = plan.upkeep;
  const maintenance = paid('Conservación ordinaria de referencia', plan.baseMaintenance) / Math.max(.001, plan.baseMaintenance);
  const network = (id: 'conservacion-viaria' | 'conservacion-ferroviaria', amount: number, item: string, deviation = 0) => {
    const coverage = (plan.baseMaintenance * .5 * maintenance + paid(item, amount)) / Math.max(.001, plan.baseMaintenance * .5 + amount);
    return clamp((coverage * .73 + clamp(targets[id] + deviation, .35, 1.45) * .27) * Math.min(1, plan.delivery / .9), .55, 1.08);
  };
  const legallyFunded = paid('Compensación de tarifas', plan.minimum['Compensación de tarifas']);
  const fareRequirement = plan.minimum['Compensación de tarifas'];
  if (fareRequirement > 0) targets.publico = Math.max(.35, targets.publico * (.55 + .45 * clamp(legallyFunded / fareRequirement, 0, 1)));
  const radarRequirement = plan.minimum['Dotación legal de radares'];
  if (radarRequirement > 0) targets.seguridad = Math.max(.35, targets.seguridad * (.65 + .35 * clamp(paid('Dotación legal de radares', radarRequirement) / radarRequirement, 0, 1)));
  return { effective: targets, condition: {
    road: network('conservacion-viaria', upkeep.road, 'Conservación viaria de ampliaciones', deviations?.road),
    rail: network('conservacion-ferroviaria', upkeep.rail, 'Conservación ferroviaria de ampliaciones', deviations?.rail),
  } };
}

export function closeTransportServices(state: GameState, plan: TransportBudgetPlan, paidLines: Record<string, number>, local: LocalDelivery = {}): GameState {
  if (state.playerNationId !== '724' || !state.territorialEconomy) return state;
  const prior = transportState(state);
  const date = state.currentDate;
  if ((prior.monthly.at(-1)?.date ?? '') >= date) return state;
  const paid = (item: string) => paidLines['transporte/' + item] ?? 0;
  const targets = serviceTargets(plan, paid);
  const easing = (from: number, to: number, speed: number) => from + (to - from) * speed;
  const effective = Object.fromEntries(transportAreas.map(id => [id, easing(prior.effective[id] ?? 1, targets.effective[id], .15)]));
  const condition = { road: easing(prior.condition.road, targets.condition.road, .055), rail: easing(prior.condition.rail, targets.condition.rail, .055) };
  const road = local['transporte/conservacion-viaria'], rail = local['transporte/conservacion-ferroviaria'];
  const regionalCondition: Record<string, Conditions> = {};
  for (const id of new Set([...Object.keys(prior.regionalCondition ?? {}), ...Object.keys(road ?? {}), ...Object.keys(rail ?? {})])) {
    const previous = prior.regionalCondition?.[id] ?? prior.condition;
    const target = serviceTargets(plan, paid, { road: road?.[id] ?? 0, rail: rail?.[id] ?? 0 }).condition;
    const regional = { road: easing(previous.road, target.road, .055), rail: easing(previous.rail, target.rail, .055) };
    if (Math.abs(regional.road - condition.road) >= .0001 || Math.abs(regional.rail - condition.rail) >= .0001) regionalCondition[id] = regional;
  }
  const aimed = projectedRegulation(state);
  const regulation = Object.fromEntries(regulatory.map(id => [id, easing(prior.regulation[id] ?? regulationValue(id, transportOpening(state.playerNationId, id)),
    aimed[id] ?? 0, .30 * Math.min(1, plan.delivery))]));
  const hasLocalConditions = Object.keys(regionalCondition).length > 0;
  const { regionalCondition: previousLocal, ...ordinary } = prior;
  const material = { ...ordinary, effective, condition, regulation, ...(hasLocalConditions && { regionalCondition }) };
  const national = nationalTransportCondition(state, material);
  const measured = transportServices(state, { ...material, condition: national });
  const monthly = recordMonth(prior.monthly, { date, quality: measured.quality, safety: measured.safety, access: measured.access, condition: national });
  const annual = date.endsWith('-01-01') ? retainAnnual([...prior.annual, {
    date, regions: ordinaryInventory(state), strategic: strategicInventory(state),
  }], date, yearAtClose) : prior.annual;
  return { ...state, transport: { ...material, monthly, annual } };
}

export function effectiveNetwork(state: GameState) {
  const network = transportNetwork(state.construction?.transport);
  const transport = state.transport;
  if (!transport) return network;
  return network.map(asset => {
    if (asset.kind !== 'autovia' && asset.kind !== 'alta-velocidad') return asset;
    const mode = asset.kind === 'autovia' ? 'road' : 'rail';
    const parts = asset.territory?.length ? asset.territory : asset.points.map(point => ({ regionId: point.regionId, km: 1 }));
    const weight = sum(parts.map(part => part.km));
    const condition = weight ? sum(parts.map(part => part.km * (transport.regionalCondition?.[part.regionId] ?? transport.condition)[mode])) / weight
      : transport.condition[mode];
    return { ...asset, condition: clamp(asset.condition * condition, 0, 1) };
  });
}

export function transportAccessChanges(state: GameState) {
  const economy = state.territorialEconomy;
  if (!economy || state.playerNationId !== '724') return {};
  const transport = transportState(state);
  // Regions without an override retain ordinary conservation, not the national weighted aggregate.
  const ordinaryServices = transportServices(state, transport);
  const stock = ordinaryInventory(state);
  const initial = openingInventory(state);
  const figures = latestEconomy(economy);
  const ratio = (region: string, id: keyof TransportInventory, buffer: number) =>
    clamp(Math.log(((stock[region]?.[id] ?? 0) + buffer) / ((initial[region]?.[id] ?? 0) + buffer)), 0, 1);
  const network = effectiveNetwork(state);
  const air = new Set(network.filter(asset => asset.status === 'operativa' && asset.kind === 'aeropuerto').map(asset => asset.points[0].regionId));
  const sea = new Set(network.filter(asset => asset.status === 'operativa' && isPort(asset.kind)).map(asset => asset.points[0].regionId));
  return Object.fromEntries(Object.entries(figures.regions).map(([id, f]) => {
    const local = transport.regionalCondition?.[id];
    const effects = local ? transportServices(state, { ...transport, condition: local }) : ordinaryServices;
    const urban = clamp(.25 + Math.log1p(regionDensity(id, f.population) / 80) * .45, .25, 1);
    const roads = ratio(id, 'red-secundaria', 500);
    const rail = ratio(id, 'tren-convencional', 80);
    const city = .6 * ratio(id, 'metro', 16) + .4 * ratio(id, 'tranvia', 12);
    const logistics = ratio(id, 'terminal-logistica', 2);
    const charging = ratio(id, 'recarga', 450);
    const bike = ratio(id, 'carril-bici', 120);
    const passenger = (effects.modes.publico - 1) * .10 * urban + (effects.modes.carretera - 1) * .05
      + (effects.modes.ferroviario - 1) * .06 + (effects.modes.rural - 1) * .10 * (1 - urban)
      + (effects.modes.accesibilidad - 1) * .025 + (effects.modes.ciclista - 1) * .025 * urban
      + (air.has(id) ? (effects.modes.aereo - 1) * .07 : 0) + roads * .045 + rail * .035 + city * .05 * urban + bike * .02;
    const freight = (effects.freight - 1) * .15 + (sea.has(id) ? (effects.modes.maritimo - 1) * .045 : 0)
      + roads * .06 + rail * .045 + logistics * .055 * Math.min(1.25, effects.modes.modernizacion);
    const fuel = effects.fuel * (1 - Math.min(.09, .018 * bike + .028 * city + .038 * charging * effects.modes.modernizacion));
    return [id, { passenger: clamp(passenger, -.15, .16), freight: clamp(freight, -.15, .17), fuel }];
  }));
}

export function transportObservation(state: GameState, closedOn?: string): SituationObservation | undefined {
  const records = state.transport?.monthly ?? [];
  const last = records.at(-1);
  if (!last || (closedOn && last.date !== closedOn) || records.length < 3) return;
  const recent = records.slice(-3);
  if (recent[0].date !== addMonths(last.date, -2)) return;
  const avg = (select: (cut: ServiceCut) => number) => recent.reduce((sum, cut) => sum + select(cut), 0) / 3;
  const safety = avg(cut => cut.safety), access = avg(cut => cut.access);
  const quality = avg(cut => cut.quality);
  const conservation = avg(cut => (cut.condition.road + cut.condition.rail) / 2);
  const values = [quality, safety, access, conservation];
  const labels = ['servicios', 'seguridad vial', 'cobertura', 'conservación'];
  const worst = Math.min(...values);
  const weak = labels[values.indexOf(worst)];
  const adverse = clamp((.91 - worst) / .30, 0, 1);
  const favorable = clamp((quality - 1.035) / .20, 0, .8) * (1 - adverse);
  const score = (number: number) => Math.round(number * 100);
  return { severity: adverse, adverse, favorable, adverseLabel: 'Deterioro del transporte · ' + weak,
    favorableLabel: 'Mejora sostenida de los servicios de transporte',
    detail: `Media de tres cierres sobre la referencia de apertura. Servicios ${score(quality)} %, seguridad ${score(safety)} %, cobertura ${score(access)} %, conservación ${score(conservation)} %.` };
}

export function inventoryCutRows(state: TransportInventoryState & Pick<GameState, 'transport'>, regionId?: string) {
  const latest = ordinaryInventory(state);
  const initial = openingInventory(state);
  const annual = state.transport?.annual ?? [];
  return transportInventories.map(id => {
    const value = (stock: typeof latest) => regionId ? stock[regionId]?.[id] ?? 0 : inventoryTotal(stock, id);
    return { id, current: value(latest), opening: value(initial), annual: annual.map(cut => ({ date: cut.date, amount: value(cut.regions) })) };
  });
}
