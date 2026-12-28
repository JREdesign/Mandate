import type { Counts, EconomicSector } from '../economy/types';
import type { NaturalPotential, ResourceId } from './catalog';

export const MODERNIZATION = { 1: 'Obsoleta', 2: 'Antigua', 3: 'Convencional', 4: 'Modernizada', 5: 'Avanzada' } as const;
export type ModernizationLevel = keyof typeof MODERNIZATION;
export type OperatingStatus = 'operativa' | 'parcial' | 'inactiva' | 'cerrada' | 'agotada';
export const STATUS_LABELS: Record<OperatingStatus, string> = {
  operativa: 'Operativa', parcial: 'Parcialmente operativa', inactiva: 'Temporalmente inactiva', cerrada: 'Cerrada', agotada: 'Agotada',
};

export type PowerSource = 'nuclear' | 'carbon' | 'fuel' | 'ciclo' | 'eolica' | 'fotovoltaica' | 'termosolar'
  | 'hidraulica' | 'biomasa' | 'geotermica' | 'cogeneracion' | 'vapor' | 'residuo-renovable' | 'residuo-no-renovable';

export interface Location {
  lon: number;
  lat: number;
  /** When an exact site point is unavailable, the marker represents the documented locality. */
  locality?: string;
  provinceId?: string;
}
export interface PhysicalTarget { kind: 'facility' | 'deposit'; id: string }

export type Reserve = { kind: 'unknown'; geologicalContext?: string } |
  { kind: 'estimated' | 'verified'; amount: number; geologicalContext?: string };

export interface Deposit {
  id: string;
  name: string;
  regionId: string;
  resource: ResourceId;
  reserve: Reserve;
  location?: Location;
  source: string;
  quality?: string;
  viability: number;
}

export interface FacilityState {
  level: ModernizationLevel;
  /** Equipment condition, independent of opening year and modernization level. */
  condition: number;
  status: OperatingStatus;
}

interface FacilityBase {
  id: string;
  name: string;
  regionId: string;
  capacity: number;
  initial: FacilityState;
  source: string;
  location?: Location;
  openingYear?: number;
  jobs?: number;
  notes?: string;
}

export type Facility =
  | (FacilityBase & { kind: 'power'; technology: PowerSource; maxFactor?: number })
  | (FacilityBase & { kind: 'extraction'; resource: ResourceId; depositId: string; subtype: 'mina' | 'cantera' | 'pozo' | 'salina'; coproductOf?: string })
  | (FacilityBase & { kind: 'refinery' });

export interface RenewableEndowment {
  /** Stocks and annual regeneration are expressed in the commodity's own units. */
  stock: number;
  regeneration: number;
  annualCapacity: number;
}

export interface ResourceTerritory {
  potentials: Record<NaturalPotential, number>;
  renewables: Partial<Record<ResourceId, RenewableEndowment>>;
  agriculturalLandHa: number;
  /** Annual water availability for the modeled uses. No reservoir is simulated. */
  waterM3: number;
}

export type Commodity = ResourceId | 'electricidad';
export interface ExternalMarket {
  annualImports: number;
  annualExports: number;
  price?: number;
  exportPrice?: number;
  priorityDeliveries?: readonly import('../exchange/deliveries').DeliveryLane[];
}

export interface ResourceProfile {
  id: string;
  nationId: string;
  territories: Record<string, ResourceTerritory>;
  deposits: Record<string, Deposit>;
  facilities: Record<string, Facility>;
  market: Partial<Record<Commodity, ExternalMarket>>;
}

export interface SupplyConditions {
  imports: Partial<Record<Commodity, number>>;
  hydro: number;
}

export interface MaterialBalance {
  production: number;
  demand: number;
  served: number;
  finalUse: number;
  imports: number;
  exports: number;
  deficit: number;
  unused: number;
  importCost: number;
  exportRevenue: number;
}

export const USES = {
  residential: 'Hogares', industry: 'Industria', agriculture: 'Agricultura y pesca',
  services: 'Comercio y servicios', transport: 'Transporte', public: 'Administraciones y servicios públicos', energy: 'Actividades energéticas',
} as const;
export type EnergyUse = keyof typeof USES;
export type EnergyUses = Record<EnergyUse, { demand: number; served: number }>;

export interface PowerBalance extends MaterialBalance {
  installedMW: number;
  mappedMW: number;
  availableMW: number;
  potential: number;
  renewables: number;
  bySource: Partial<Record<PowerSource, { installedMW: number; generated: number; co2: number }>>;
  uses: EnergyUses;
}

export interface EnergyBalance {
  domesticMWh: number;
  externalMWh: number;
  finalMWh: number;
}

export interface Environment {
  co2: number;
  biogenicCo2: number;
  water: number;
  pressure: number;
  bySector: Record<EconomicSector | 'hogares' | 'transporte', number>;
}

export interface FacilityMonth {
  output: number;
  potential: number;
  jobs: Counts;
  employed: Counts;
  vacancies: Counts;
  utilization: number;
  efficiency: number;
  safety: number;
  status: OperatingStatus;
  electricity: number;
  inputs: Partial<Record<ResourceId, number>>;
  operatingCost: number;
  co2: number;
  biogenicCo2: number;
  water: number;
  pressure: number;
}

export interface RegionalResources {
  power: PowerBalance;
  extracted: Partial<Record<ResourceId, number>>;
  environment: Environment;
  waterAvailable: number;
  renewableStocks: Partial<Record<ResourceId, number>>;
  population: number;
}

export interface ResourceRecord {
  /** The period includes 'from' and excludes 'to'. 'initial' is a projection for its first month. */
  from: string;
  to: string;
  months: number;
  power: PowerBalance;
  materials: Partial<Record<ResourceId, MaterialBalance>>;
  energy: EnergyBalance;
  environment: Environment;
  population: number;
  realGdp?: number;
  reserves: Record<string, number>;
  modernization: Record<ModernizationLevel, number>;
  regions: Record<string, {
    generated: number; consumed: number; co2: number; pressure: number; water: number;
  }>;
}

export interface ResourceEconomy {
  campaignDeposits?: Record<string, Deposit>;
  campaignFacilities?: Record<string, Facility>;
  campaignCapacities?: Record<string, number>;
  removedFacilities?: Record<string, true>;
  version: 1;
  profileId: string;
  facilities: Record<string, FacilityState>;
  reserves: Record<string, number>;
  renewableStocks: Record<string, Partial<Record<ResourceId, number>>>;
  /** Reference monetary yield by region and activity, calibrated against the first physical cut. */
  valuation: Record<string, Record<string, number>>;
  conditions: SupplyConditions;
  current: {
    facilities: Record<string, FacilityMonth>;
    regions: Record<string, RegionalResources>;
    constructionSupply?: Record<string, number>;
    constructionMaterials?: Record<string, number>;
  };
  history: { initial: ResourceRecord; monthly: ResourceRecord[]; annual: ResourceRecord[]; year?: ResourceRecord };
}
