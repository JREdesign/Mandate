import { ACTIVITY_BY_ID, type ActivityDefinition } from './activities';
import { allocatePeople, employment, vacancies } from './labor';
import { realValueAdded } from './production';
import { ECONOMIC_SECTORS, GRADES, type Counts, type EconomicSector, type EconomyFigures, type EconomySnapshot, type RegionEconomy } from './types';

export interface ActivityFigures {
  definition: ActivityDefinition;
  valueAdded: number;
  grossProduction: number;
  capacity: number;
  employed: Counts;
  vacancies: Counts;
  productivity: number;
  growth: number;
}

export function productionByActivity(regions: readonly RegionEconomy[], activityId?: string): ActivityFigures[] {
  const totals = new Map<string, ActivityFigures>();
  for (const region of regions) {
    const selected = activityId ? region.activities[activityId] : undefined;
    const entries = activityId ? selected ? [[activityId, selected] as const] : [] : Object.entries(region.activities);
    for (const [id, activity] of entries) {
      const definition = ACTIVITY_BY_ID[id];
      let row = totals.get(id);
      if (!row) {
        row = { definition, valueAdded: 0, grossProduction: 0, capacity: 0,
          employed: [0, 0, 0], vacancies: [0, 0, 0], productivity: 0, growth: 0 };
        totals.set(id, row);
      }
      const value = realValueAdded(activity);
      const workers = employment(activity);
      const open = vacancies(activity);
      row.valueAdded += value;
      row.grossProduction += value / definition.valueAddedShare;
      row.capacity += activity.capacity * activity.productivity;
      row.productivity += activity.productivity * value;
      row.growth += activity.growth * value;
      for (const grade of GRADES) {
        row.employed[grade] += workers[grade];
        row.vacancies[grade] += open[grade];
      }
    }
  }
  return [...totals.values()].map(row => ({ ...row,
    productivity: row.valueAdded ? row.productivity / row.valueAdded : 0,
    growth: row.valueAdded ? row.growth / row.valueAdded : 0,
  })).sort((a, b) => b.valueAdded - a.valueAdded);
}

export function shortageByGrade(figures: Pick<EconomyFigures, 'active' | 'employed' | 'vacancies'>): Counts {
  let availableHigher = 0;
  const shortages: Counts = [0, 0, 0];
  for (const grade of [2, 1, 0] as const) {
    const pool = availableHigher + figures.active[grade] - figures.employed[grade];
    shortages[grade] = Math.max(0, figures.vacancies[grade] - pool);
    availableHigher = Math.max(0, pool - figures.vacancies[grade]);
  }
  return shortages;
}

export function hiringNeedsBySector(regions: Record<string, RegionEconomy>, snapshot: EconomySnapshot) {
  type Needs = { vacancies: Counts; shortage: number };
  const sectors = Object.fromEntries(ECONOMIC_SECTORS.map(sector => [sector, { vacancies: [0, 0, 0], shortage: 0 }])) as Record<EconomicSector, Needs>;
  const shortage: Counts = [0, 0, 0];
  for (const [regionId, region] of Object.entries(regions)) {
    const from = shortageByGrade(snapshot.regions[regionId]);
    const openings = Object.fromEntries(ECONOMIC_SECTORS.map(sector => [sector, [0, 0, 0]])) as Record<EconomicSector, Counts>;
    for (const [id, activity] of Object.entries(region.activities)) {
      const byGrade = vacancies(activity);
      const sector = ACTIVITY_BY_ID[id].sector;
      for (const grade of GRADES) openings[sector][grade] += byGrade[grade];
    }
    for (const grade of GRADES) {
      // Attribute the region's shortage in this grade in proportion to each sector's vacancies.
      const shares = allocatePeople(from[grade], ECONOMIC_SECTORS.map(sector => openings[sector][grade]));
      shortage[grade] += from[grade];
      ECONOMIC_SECTORS.forEach((sector, i) => {
        sectors[sector].vacancies[grade] += openings[sector][grade];
        sectors[sector].shortage += shares[i];
      });
    }
  }
  return { sectors, shortage };
}

