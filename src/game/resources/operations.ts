import { count } from '../economy/labor';
import { GRADES, type Counts } from '../economy/types';
import { clamp } from '../policies';
import { energyEquivalent, RESOURCES, type ResourceId } from './catalog';
import { balancedShare, marketPrice, type SupplyPool } from './market';
import { facilityParameters, GENERATORS, technologyReadiness } from './technologies';
import type { Facility, FacilityMonth, FacilityState, OperatingStatus, PowerSource, ResourceTerritory } from './types';
import { siteOperatingFactor, type SiteLabor } from './workforce';

type GeneratorSite = Extract<Facility, { kind: 'power' }>;
interface PlannedSite {
  site: Facility;
  observation: FacilityMonth;
  parameters: ReturnType<typeof facilityParameters>;
  state: FacilityState;
  /** MW × hours, or annual physical throughput prorated for this period. */
  capacityInPeriod: number;
}
type PeriodPlans = Record<string, PlannedSite>;
export type WaterRemaining = Record<string, number>;

const seasonalPatterns = {
  solar: [.71,.81,1.02,1.14,1.26,1.29,1.29,1.22,1.05,.89,.73,.60],
  eolico: [1.32,1.23,1.18,1.05,.92,.79,.79,.79,.87,.94,1.02,1.10],
  hidraulico: [1.22,1.28,1.29,1.27,1.2,.95,.64,.59,.63,.79,1.07,1.11],
};

/** Deterministic territorial weather. The date comes exclusively from the campaign clock. */
function weather(regionId: string, period: string, seed: number, tag: string) {
  const hash = [...regionId + period + tag].reduce((value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619), seed | 0);
  return .89 + (hash >>> 0) / 4294967296 * .22;
}

export function naturalConditions(regionId: string, territory: ResourceTerritory, period: string, seed: number, drought: number) {
  const month = Number(period.slice(5, 7)) - 1;
  const hydro = seasonalPatterns.hidraulico[month] * weather(regionId, period, seed, 'agua') * clamp(drought, 0, 1.4);
  return {
    solar: seasonalPatterns.solar[month] * territory.potentials.solar * weather(regionId, period, seed, 'sol'),
    eolico: seasonalPatterns.eolico[month] * territory.potentials.eolico * weather(regionId, period, seed, 'viento'),
    hidraulico: hydro * territory.potentials.hidraulico,
    geotermico: territory.potentials.geotermico, biomasa: territory.potentials.biomasa,
    water: clamp(hydro, 0, 1.6),
  };
}

export function emptyFacilityMonth(site: Facility, efficiencyFactor: number, status: OperatingStatus): FacilityMonth {
  const efficiency = site.kind === 'power' ? Math.min(1, GENERATORS[site.technology].efficiency * efficiencyFactor)
    : site.kind === 'refinery' ? clamp(.92 + (efficiencyFactor - 1) * .44, .78, .97) : efficiencyFactor;
  return {
    output: 0, potential: 0, jobs: [0, 0, 0], employed: [0, 0, 0], vacancies: [0, 0, 0], utilization: 0,
    efficiency, status, safety: 0, electricity: 0, inputs: {}, operatingCost: 0, co2: 0, biogenicCo2: 0, water: 0, pressure: 0,
  };
}

export function planFacility(site: Facility, state: FacilityState, labor: SiteLabor, technology: number, reserve: number | undefined,
  periodFraction: number, hours: number, nature: ReturnType<typeof naturalConditions>): PlannedSite {
  const parameters = facilityParameters(site, state.level);
  const capacityInPeriod = site.capacity * (site.kind === 'power' ? hours : periodFraction);
  const available = siteOperatingFactor(state, reserve) * (.64 + state.condition * .36)
    * parameters.productivity * parameters.reliability * labor.fill * technologyReadiness(technology, state.level);
  let factor = parameters.baseAvailability * available;
  if (site.kind === 'power') {
    const source = GENERATORS[site.technology];
    if (source.natural) factor *= nature[source.natural];
    factor = Math.min(factor, site.maxFactor ?? 1);
  }
  const status = site.kind === 'extraction' && reserve === 0 && state.status !== 'cerrada' ? 'agotada' : state.status;
  const observation: FacilityMonth = {
    ...emptyFacilityMonth(site, parameters.efficiency, status),
    potential: clamp(factor, 0, 1) * capacityInPeriod, jobs: labor.jobs, employed: labor.employed,
    vacancies: GRADES.map(rank => labor.jobs[rank] - count(labor.staff[rank])) as Counts,
    safety: parameters.safety * (.7 + state.condition * .3) * labor.fill,
  };
  return { site, observation, parameters, state, capacityInPeriod };
}

function waterLimit(plan: PlannedSite, water: WaterRemaining) {
  return plan.parameters.water ? water[plan.site.regionId] / plan.parameters.water : Infinity;
}

function recordOutput(plan: PlannedSite, quantity: number, water: WaterRemaining, throughput = quantity) {
  const { observation, parameters, site } = plan;
  const consumed = Math.min(water[site.regionId], throughput * parameters.water);
  water[site.regionId] -= consumed;
  observation.output += quantity;
  observation.water += consumed;
  observation.pressure += throughput * parameters.pressure;
  observation.operatingCost += throughput * parameters.cost;
}

export function plannedFuelDemand(plans: PeriodPlans): Partial<Record<ResourceId, number>> {
  const demand: Partial<Record<ResourceId, number>> = {};
  for (const { site, observation } of Object.values(plans)) {
    if (site.kind === 'refinery') demand.petroleo = (demand.petroleo ?? 0) + observation.potential;
    if (site.kind !== 'power') continue;
    const fuel = GENERATORS[site.technology].fuel;
    if (fuel) demand[fuel] = (demand[fuel] ?? 0) + fuelForPower(fuel, observation.potential, observation.efficiency);
  }
  return demand;
}

export function extractResources(plans: PeriodPlans, demand: Partial<Record<ResourceId, number>>, stock: Record<string, number>,
  markets: Record<ResourceId, SupplyPool>, water: WaterRemaining, gridReadiness: number) {
  const wanted = { ...demand };
  const extractors = Object.values(plans).filter(plan => plan.site.kind === 'extraction')
    .sort((a, b) => Number(!!(a.site as Extract<Facility,{ kind:'extraction' }>).coproductOf)
      - Number(!!(b.site as Extract<Facility,{ kind:'extraction' }>).coproductOf));
  const competition = new Set(extractors.flatMap(({ site }) =>
    site.kind === 'extraction' && site.source === 'Construcción durante la campaña' ? [site.resource] : []));
  const remainingPotential: Partial<Record<ResourceId, number>> = {};
  for (const { site, observation } of extractors) {
    if (site.kind !== 'extraction' || !competition.has(site.resource)) continue;
    const potential = Math.min(observation.potential, stock[site.depositId] ?? Infinity);
    remainingPotential[site.resource] = (remainingPotential[site.resource] ?? 0) + potential;
  }
  for (const plan of extractors) {
    const { site, observation, parameters } = plan;
    if (site.kind !== 'extraction') continue;
    const reserve = stock[site.depositId];
    const naturalFlow = site.subtype === 'salina';
    const external = markets[site.resource];
    const offtake = (wanted[site.resource] ?? 0) + external.exportLimit;
    let remaining = Math.max(0, offtake - external.balance.production);
    const competingPotential = remainingPotential[site.resource];
    if (competingPotential !== undefined) {
      const potential = Math.min(observation.potential, reserve ?? Infinity);
      remaining *= balancedShare(potential, competingPotential);
      remainingPotential[site.resource] = Math.max(0, competingPotential - potential);
    }
    const companion = site.coproductOf ? plans[site.coproductOf] : undefined;
    const laborAndInputs = companion ? balancedShare(companion.observation.output, companion.capacityInPeriod) : gridReadiness;
    const quantity = Math.min(observation.potential * laborAndInputs, reserve ?? (naturalFlow ? Infinity : 0), remaining, waterLimit(plan, water));
    if (!naturalFlow && reserve !== undefined) stock[site.depositId] = Math.max(0, reserve - quantity);
    external.produce(quantity);
    recordOutput(plan, quantity, water);
    const electricallyIntensive = site.subtype === 'mina' && RESOURCES[site.resource].category !== 'noMetalico';
    observation.electricity = quantity * (electricallyIntensive ? 1.8 : .047) / parameters.efficiency;
    observation.operatingCost += observation.electricity * marketPrice('electricidad');
    const directProcessRate = site.subtype === 'pozo' ? .005 : electricallyIntensive ? .07 : .005;
    observation.co2 = quantity * directProcessRate / parameters.efficiency;
  }
}

export function refineFuel(plans: PeriodPlans, markets: Record<ResourceId, SupplyPool>, water: WaterRemaining, gridReadiness: number,
  demand: number) {
  const refineries = Object.values(plans).filter(plan => plan.site.kind === 'refinery');
  const expected = refineries.reduce((sum, plan) => sum + plan.observation.potential * plan.observation.efficiency, 0);
  const utilization = balancedShare(demand + markets.derivados.exportLimit, expected);
  for (const plan of refineries) {
    const { observation, parameters } = plan;
    // Throughput is distinct from yield and bounded by crude, water and grid support.
    const requested = Math.min(plan.observation.potential * gridReadiness * utilization, waterLimit(plan, water));
    const crude = markets.petroleo.take(requested);
    const output = crude * observation.efficiency;
    markets.derivados.produce(output);
    recordOutput(plan, output, water, crude);
    observation.inputs.petroleo = crude;
    observation.electricity = crude * .092 / parameters.efficiency;
    observation.potential *= observation.efficiency;
    const heat = Math.max(0, energyEquivalent('petroleo', crude) - energyEquivalent('derivados', output)) * .64;
    observation.co2 = heat * RESOURCES.petroleo.co2PerUnit! / RESOURCES.petroleo.mwhPerUnit!;
    observation.operatingCost += crude * marketPrice('petroleo') + observation.electricity * marketPrice('electricidad');
  }
}

function fuelForPower(fuel: ResourceId, output: number, efficiency: number): number {
  return output / (efficiency * energyEquivalent(fuel, 1));
}

export function dispatchPower(plans: PeriodPlans, materials: Record<ResourceId, SupplyPool>, water: WaterRemaining, want: number, exports: number) {
  const generators = Object.values(plans).filter((plan): plan is PlannedSite & { site: GeneratorSite } => plan.site.kind === 'power');
  const types = Object.entries(GENERATORS).sort(([, a], [, b]) => a.order - b.order) as [PowerSource, typeof GENERATORS[PowerSource]][];
  const groups = new Map(types.map(([type]) => [type, generators.filter(plan => plan.site.technology === type)]));
  let generated = 0;
  for (const initial of [true, false]) {
    for (const [type, profile] of types) {
      const fuel = profile.fuel;
      const exportMargin = type === 'ciclo' ? exports * .60 : 0;
      const target = want + (initial ? exports : exportMargin);
      if (target <= generated) continue;
      const group = groups.get(type)!;
      const candidates = group.map(plan => {
        const quota = (initial ? plan.observation.potential * profile.committed : plan.observation.potential) - plan.observation.output;
        return { plan, quota: Math.min(Math.max(0, quota), waterLimit(plan, water)) };
      });
      const perRegion: Record<string, number> = {};
      for (const { plan, quota } of candidates) {
        perRegion[plan.site.regionId] = (perRegion[plan.site.regionId] ?? 0) + quota * plan.parameters.water;
      }
      for (const candidate of candidates) {
        const region = candidate.plan.site.regionId;
        candidate.quota *= balancedShare(water[region], perRegion[region]);
      }
      const total = count(candidates.map(candidate => candidate.quota));
      if (!total) continue;
      const utilization = balancedShare(target - generated, total);
      const fuelRequest = fuel ? candidates.reduce((sum, { plan, quota }) =>
        sum + fuelForPower(fuel, quota * utilization, plan.observation.efficiency), 0) : 0;
      const availableFuel = fuel ? materials[fuel].take(fuelRequest) : 0;
      const coverage = balancedShare(availableFuel, fuelRequest);
      for (const { plan, quota } of candidates) {
        const quantity = quota * utilization * coverage;
        if (!quantity) continue;
        recordOutput(plan, quantity, water);
        generated += quantity;
        if (fuel) {
          const used = fuelForPower(fuel, quantity, plan.observation.efficiency);
          plan.observation.inputs[fuel] = (plan.observation.inputs[fuel] ?? 0) + used;
          plan.observation.co2 += used * (RESOURCES[fuel].co2PerUnit ?? 0);
          plan.observation.biogenicCo2 += used * (profile.biogenic ?? 0);
          plan.observation.operatingCost += used * marketPrice(fuel);
        }
      }
    }
  }
  return generated;
}

export function finalizeSites(plans: PeriodPlans): Record<string, FacilityMonth> {
  return Object.fromEntries(Object.values(plans).map(({ site, observation, capacityInPeriod, state }) => {
    const yieldFactor = site.kind === 'refinery' ? observation.efficiency : 1;
    observation.utilization = capacityInPeriod > 0 ? observation.output / (capacityInPeriod * yieldFactor) : 0;
    if (observation.status === 'operativa' && observation.output === 0) observation.status = 'inactiva';
    else if (state.status === 'operativa' && observation.output < observation.potential * .49 && observation.output > 0) {
      observation.status = 'parcial';
    }
    return [site.id, observation];
  }));
}
