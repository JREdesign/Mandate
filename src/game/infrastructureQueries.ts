import type { ConstructionProject } from './construction';
import { transportTerritory, type TransportGeography } from './transportGeography';
import type { TransportAsset } from './transportInfrastructure';

export function transportRegionLengths(asset: TransportAsset, geography?: TransportGeography) {
  const regions = new Map<string, number>();
  for (const unit of transportTerritory(asset, geography)) {
    regions.set(unit.regionId, (regions.get(unit.regionId) ?? 0) + unit.km);
  }
  return [...regions].map(([regionId, km]) => ({ regionId, km }));
}

export function publicWorkRegions(project: ConstructionProject, geography?: TransportGeography) {
  if (project.ministry === 'exteriores') return [];
  return project.ministry === 'interior' || project.ministry === 'justicia' ? project.aggregate.allocations.map(region => region.regionId) : project.ministry === 'transporte'
    ? project.aggregate?.allocations.map(region => region.regionId) ?? transportRegionLengths(project.asset!, geography).map(region => region.regionId)
    : [project.regionId];
}
