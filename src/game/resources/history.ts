import { recordMonth, retainAnnual, yearFromStart } from '../statisticalHistory';
import { count } from '../economy/labor';
import { ECONOMIC_SECTORS } from '../economy/types';
import { RESOURCE_IDS } from './catalog';
import { emptyBalance } from './market';
import { GENERATORS } from './technologies';
import { USES, type EnergyUse, type EnergyUses, type Environment, type MaterialBalance, type PowerBalance,
  type PowerSource, type ResourceEconomy, type ResourceRecord } from './types';

export const ENERGY_USES = Object.keys(USES) as EnergyUse[];
const POWER_SOURCES = Object.keys(GENERATORS) as PowerSource[];

export function emptyPower(): PowerBalance {
  const uses = Object.fromEntries(ENERGY_USES.map(id => [id, { demand: 0, served: 0 }])) as EnergyUses;
  return { ...emptyBalance(), installedMW: 0, mappedMW: 0, availableMW: 0, potential: 0, renewables: 0, bySource: {}, uses };
}

export function emptyEnvironment(): Environment {
  const sectors = [...ECONOMIC_SECTORS, 'hogares', 'transporte'] as const;
  const bySector = Object.fromEntries(sectors.map(sector => [sector, 0])) as Environment['bySector'];
  return { co2: 0, biogenicCo2: 0, water: 0, pressure: 0, bySector };
}

export function sumEnvironment(rows: readonly Environment[], pressure: number): Environment {
  const result = emptyEnvironment();
  for (const row of rows) {
    result.co2 += row.co2;
    result.biogenicCo2 += row.biogenicCo2;
    result.water += row.water;
    for (const id of Object.keys(result.bySector) as (keyof Environment['bySector'])[]) result.bySector[id] += row.bySector[id];
  }
  result.pressure = pressure;
  return result;
}

function sumBalances<T extends MaterialBalance>(rows: readonly T[]): MaterialBalance {
  const result = emptyBalance();
  for (const row of rows) {
    for (const key of Object.keys(result) as (keyof MaterialBalance)[]) result[key] += row[key];
  }
  return result;
}

export function sumPower(rows: readonly PowerBalance[], periodSeries = false): PowerBalance {
  const result = { ...emptyPower(), ...sumBalances(rows) };
  for (const row of rows) {
    for (const field of ['installedMW', 'mappedMW', 'availableMW', 'potential', 'renewables'] as const) {
      result[field] += row[field];
    }
    for (const id of ENERGY_USES) {
      result.uses[id].demand += row.uses[id].demand;
      result.uses[id].served += row.uses[id].served;
    }
    for (const id of POWER_SOURCES) {
      const source = row.bySource[id];
      if (!source) continue;
      const summary = result.bySource[id] ??= { installedMW: 0, generated: 0, co2: 0 };
      summary.installedMW += source.installedMW;
      summary.generated += source.generated;
      summary.co2 += source.co2;
    }
  }
  if (periodSeries) {
    const last = rows.at(-1)!;
    result.installedMW = last.installedMW;
    result.mappedMW = last.mappedMW;
    result.availableMW = last.availableMW;
    for (const id of POWER_SOURCES) {
      if (result.bySource[id]) result.bySource[id]!.installedMW = last.bySource[id]?.installedMW ?? 0;
    }
  }
  return result;
}

export function combineResourceRecords(rows: readonly ResourceRecord[]): ResourceRecord | undefined {
  const first = rows[0], last = rows.at(-1);
  if (!first || !last) return;
  const materials: ResourceRecord['materials'] = {};
  for (const id of RESOURCE_IDS) {
    const flows = rows.flatMap(row => row.materials[id] ? [row.materials[id]!] : []);
    if (flows.length) materials[id] = sumBalances(flows);
  }
  const regions: ResourceRecord['regions'] = {};
  for (const [region, closing] of Object.entries(last.regions)) {
    const values = rows.map(row => row.regions[region]).filter(Boolean);
    regions[region] = {
      generated: count(values.map(row => row.generated)), consumed: count(values.map(row => row.consumed)),
      co2: count(values.map(row => row.co2)), water: count(values.map(row => row.water)), pressure: closing.pressure,
    };
  }
  return {
    ...last, from: first.from, months: count(rows.map(row => row.months)),
    realGdp: count(rows.map(row => row.realGdp ?? 0)),
    power: sumPower(rows.map(row => row.power), true), materials,
    energy: { domesticMWh: count(rows.map(row => row.energy.domesticMWh)), externalMWh: count(rows.map(row => row.energy.externalMWh)),
      finalMWh: count(rows.map(row => row.energy.finalMWh)) },
    environment: sumEnvironment(rows.map(row => row.environment), last.environment.pressure), regions,
  };
}

export function recordResourceMonth(history: ResourceEconomy['history'], month: ResourceRecord): ResourceEconomy['history'] {
  const year = history.year?.from.slice(0, 4) === month.from.slice(0, 4)
    ? combineResourceRecords([history.year, month])! : month;
  const closesYear = month.to.slice(0, 4) > month.from.slice(0, 4);
  return {
    ...history, monthly: recordMonth(history.monthly, month),
    annual: closesYear ? retainAnnual([...history.annual, year], month.to, yearFromStart) : history.annual, year: closesYear ? undefined : year,
  };
}

export const latestResources = (economy: ResourceEconomy) => economy.history.monthly.at(-1) ?? economy.history.initial;
