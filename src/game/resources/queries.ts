import { RESOURCES, type ResourceId } from './catalog';
import { combineResourceRecords, latestResources } from './history';
import { resourceProfileById } from './model';
import { GENERATORS } from './technologies';
import type { Facility, PhysicalTarget, PowerBalance, ResourceEconomy, ResourceProfile } from './types';

export function facilityType(site: Facility): string {
  if (site.kind === 'power') return GENERATORS[site.technology].name;
  if (site.kind === 'refinery') return 'Refino';
  return ({ mina: 'Mina', cantera: 'Cantera', pozo: 'Explotación de hidrocarburos', salina: 'Salina' })[site.subtype];
}

export function facilityUnit(site: Facility) {
  return site.kind === 'power' ? 'MWh' : site.kind === 'refinery' ? 't' : RESOURCES[site.resource].unit;
}

export function physicalEntity(profile: ResourceProfile, target: PhysicalTarget) {
  const entries = target.kind === 'facility' ? profile.facilities : profile.deposits;
  return Object.hasOwn(entries, target.id) ? entries[target.id] : undefined;
}

export function facilitiesFor(profile: ResourceProfile, regionId?: string, resourceId?: ResourceId) {
  return Object.values(profile.facilities).filter(site => (!regionId || site.regionId === regionId)
    && (!resourceId || site.kind === 'extraction' && site.resource === resourceId));
}

export function depositsFor(profile: ResourceProfile, regionId?: string, resourceId?: ResourceId) {
  return Object.values(profile.deposits).filter(deposit => (!regionId || deposit.regionId === regionId)
    && (!resourceId || deposit.resource === resourceId));
}

export function resourceHistory(economy: ResourceEconomy) {
  const last = latestResources(economy);
  const year = last.from.slice(0, 4);
  return {
    last,
    currentYear: economy.history.year ?? economy.history.annual.find(record => record.from.startsWith(year)),
    trailing: combineResourceRecords(economy.history.monthly.slice(-12)),
    annual: economy.history.annual,
  };
}

export function electricityEmissionsPerMWh(power: PowerBalance): number {
  const supplied = power.production + power.imports;
  return supplied ? Object.values(power.bySource).reduce((sum, source) => sum + source.co2, 0) / supplied : 0;
}

export function currentGenerationEmployment(economy: ResourceEconomy, regionId: string): number {
  const profile = resourceProfileById(economy.profileId);
  return profile ? facilitiesFor(profile, regionId).reduce((sum, site) => {
    if (site.kind !== 'power') return sum;
    return sum + (economy.current.facilities[site.id]?.employed.reduce((a, b) => a + b, 0) ?? 0);
  }, 0) : 0;
}
