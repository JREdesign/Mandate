import { ACTIVITY_BY_ID } from '../economy/activities';
import { allocateGrades, allocatePeople, count, emptyStaff, employment, staffingRatio } from '../economy/labor';
import { GRADES, type Counts, type RegionEconomy, type Staffing } from '../economy/types';
import type { ResourceId } from './catalog';
import { activityForSite, facilityParameters, GENERATORS } from './technologies';
import type { Facility, FacilityState, ResourceEconomy, ResourceProfile } from './types';

export interface ActivityLabor { jobs: Counts }
export interface SiteLabor { jobs: Counts; staff: Staffing; employed: Counts; fill: number }
type LaborGroup = { site: Facility; jobs: Counts }[];

const noCounts = (): Counts => [0, 0, 0];

export function siteOperatingFactor(state: FacilityState, availableStock: number | undefined): number {
  if (state.status === 'cerrada' || state.status === 'agotada' || availableStock === 0) return 0;
  if (state.status === 'inactiva') return 0;
  return state.status === 'parcial' ? .74 : 1;
}

function siteJobs(site: Facility, state: FacilityState, availableStock: number | undefined): Counts {
  if (state.status === 'cerrada' || state.status === 'agotada' || availableStock === 0) return noCounts();
  const parameters = facilityParameters(site, state.level);
  const total = site.jobs ?? (site.kind === 'power' ? site.capacity * GENERATORS[site.technology].jobsPerMW
    : site.kind === 'refinery' ? site.capacity / 14_000 : 0);
  return allocateGrades(Math.round(total * parameters.workforce), parameters.skills);
}

export function figureForInstalledActivity(site: Facility): number {
  if (site.kind === 'power') {
    const profile = GENERATORS[site.technology];
    const utilization = site.technology === 'ciclo' ? .23 : Math.min(site.maxFactor ?? 1, profile.availability);
    return site.capacity * utilization * 8760 * .000045;
  }
  if (site.kind === 'refinery') return site.capacity * .000065;
  const addedPerUnit: Partial<Record<ResourceId, number>> = {
    petroleo: .00035, gas: .000017, cobre: .0038, zinc: .0012, plomo: .001,
    tungsteno: .015, oro: 46, plata: .48, potasa: .00012,
  };
  return site.capacity * (addedPerUnit[site.resource] ?? .000007);
}

export function groupSiteLabor(profile: ResourceProfile, economy?: Pick<ResourceEconomy, 'facilities' | 'reserves'>) {
  const groups: Record<string, Record<string, LaborGroup>> = {};
  for (const site of Object.values(profile.facilities)) {
    const state = economy?.facilities[site.id] ?? site.initial;
    const stock = site.kind === 'extraction' ? economy?.reserves[site.depositId] : undefined;
    const region = groups[site.regionId] ??= {};
    (region[activityForSite(site)] ??= []).push({ site, jobs: siteJobs(site, state, stock) });
  }
  return groups;
}

export function planSiteLabor(groups: Record<string, LaborGroup> | undefined): Record<string, ActivityLabor> {
  return Object.fromEntries(Object.entries(groups ?? {}).map(([id, sites]) => [id, {
    jobs: GRADES.map(rank => count(sites.map(site => site.jobs[rank]))) as Counts,
  }]));
}

export function seedSiteLabor(groups: Record<string, LaborGroup> | undefined) {
  const labor = planSiteLabor(groups);
  return Object.fromEntries(Object.entries(groups ?? {}).map(([id, sites]) => [id, {
    jobs: labor[id].jobs, weight: sites.reduce((sum, { site }) => sum + figureForInstalledActivity(site), 0),
    sector: ACTIVITY_BY_ID[id].sector,
  }]));
}

/** Partition the matched regional activity matrix by sites, preserving required and held qualifications. */
export function distributeSiteLabor(
  regions: Record<string, RegionEconomy>, groups: ReturnType<typeof groupSiteLabor>,
): Record<string, SiteLabor> {
  const result: Record<string, SiteLabor> = {};
  for (const [regionId, activities] of Object.entries(groups)) {
    for (const [id, sites] of Object.entries(activities)) {
      const pool = regions[regionId]?.activities[id]?.staff;
      const matrices = sites.map(emptyStaff);
      for (const required of GRADES) {
        const remaining = sites.map(({ jobs }) => jobs[required]);
        for (const held of GRADES.slice(required)) {
          const present = Math.min(pool?.[required][held] ?? 0, count(remaining));
          const placed = allocatePeople(present, remaining);
          for (let i = 0; i < sites.length; i++) {
            matrices[i][required][held] = placed[i];
            remaining[i] -= placed[i];
          }
        }
      }
      sites.forEach(({ site, jobs }, i) => {
        const labor = { jobs, staff: matrices[i] };
        result[site.id] = { jobs, staff: matrices[i], employed: employment(labor), fill: count(jobs) ? staffingRatio(labor) : 1 };
      });
    }
  }
  return result;
}
