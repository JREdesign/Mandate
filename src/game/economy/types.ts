import type { ResourceEconomy } from '../resources/types';

export const ECONOMIC_SECTORS = ['agricultura', 'industria', 'tecnologia', 'servicios', 'energia', 'construccion'] as const;
export type EconomicSector = typeof ECONOMIC_SECTORS[number];

export const QUALIFICATIONS = ['Sin cualificación', 'Cualificación media', 'Cualificación alta'] as const;
export const GRADES = [0, 1, 2] as const;
export type Grade = typeof GRADES[number];
export type Counts = [number, number, number];
export type Staffing = [Counts, Counts, Counts];

export interface PopulationStock {
  children: number;
  adults: number;
  seniors: number;
}

export interface PopulationFlows {
  births: number;
  deaths: number;
  immigration: number;
  emigration: number;
  internalArrivals: number;
  internalDepartures: number;
}

export interface ActivityState {
  baseDemand?: number;
  inputPremium?: number;
  unsoldShare?: number;
  /** Annual billions of dollars at the campaign's initial prices, before productivity. */
  capacity: number;
  demand: number;
  productivity: number;
  workersPerUnit: number;
  jobs: Counts;
  /** Rows are qualifications required by the job. Columns are qualifications held by its worker. */
  staff: Staffing;
  growth: number;
  idleMonths: number;
  /** Fraction of ordinary production supported by physical inputs. */
  supplyFactor?: number;
  /** Annualized real value added of the output settled by the site's physical balance. */
  physicalValueAdded?: number;
}

export interface RegionEconomySeed {
  id: string;
  name: string;
  population: PopulationStock;
  active: number;
  employed: number;
  /** Relative weights. The start of the campaign provides the monetary total. */
  gdpWeight: number;
  sectorWeights: Record<EconomicSector, number>;
  potentials: Record<string, number>;
  /** Representative activities included in the opening distribution of this region's existing sector totals. */
  referenceActivities?: readonly string[];
  births: number;
  deaths: number;
  immigration: number;
  emigration: number;
}

export interface RegionEconomy {
  id: string;
  name: string;
  population: PopulationStock;
  active: Counts;
  flows: PopulationFlows;
  potentials: Record<string, number>;
  birthRate: number;
  mortalityScale: number;
  immigrationRate: number;
  emigrationRate: number;
  adultParticipation: number;
  development: number;
  growth: number;
  activities: Record<string, ActivityState>;
}

export interface SectorTotals {
  realValueAdded: number;
  employed: number;
}

export interface EconomyFigures {
  population: number;
  workingAge: number;
  active: Counts;
  employed: Counts;
  vacancies: Counts;
  flows: PopulationFlows;
  realGdp: number;
  nominalGdp: number;
  growth: number;
  development: number;
  sectors: Record<EconomicSector, SectorTotals>;
}

export interface EconomySnapshot {
  date: string;
  /** Technology used to set this balance's development target, before subsequent diffusion or events. */
  developmentTechnology?: number;
  /** Number of months covered by the demographic flows at an annual cutoff. */
  flowMonths?: number;
  national: EconomyFigures;
  regions: Record<string, EconomyFigures>;
}

export interface TerritorialEconomy {
  version: 1;
  nationId: string;
  regions: Record<string, RegionEconomy>;
  /** Net product taxes as a fraction of value added. This is separate from the public budget. */
  productTaxRate: number;
  trend: number;
  priceIndex: number;
  accruedPrices: number;
  priceImpulse: number;
  priceDrivers?: { tax?:number; persistence:number; scarcity:number; trade:number };
  demandImpulse: number;
  sectorImpulses: Partial<Record<EconomicSector, number>>;
  appliedPolicies: Record<string, number>;
  lastProcessedDate: string;
  resources?: ResourceEconomy;
  history: { initial: EconomySnapshot; monthly: EconomySnapshot[]; annual: EconomySnapshot[];
    yearFlows?: { year: string; months: number; regions: Record<string, PopulationFlows> } };
}
