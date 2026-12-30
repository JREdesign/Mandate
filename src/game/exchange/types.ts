import type { EconomicSector } from '../economy/types';
import type { Commodity, ExternalMarket } from '../resources/types';
import type { Access } from '../transportNetwork';

export type Sectors = Record<EconomicSector, number>;
export interface EconomyAbroad {
  development: number;
  unemployment: number;
  employed: number; // millions
  logistics: number;
  appeal: number;
  capital: number;
  capacity: Sectors;
  energy: number;
  relation: number;
  resources: number;
}

export type PolicyKind = 'comercial' | 'suministro' | 'arancel' | 'embargo';
export interface Proposal { kind: PolicyKind; partner: string; product: string; rate?: number }
export type AgreementKind = PolicyKind | 'alianza' | 'cooperacion' | 'representacion' | 'promocion-inversion';
export type ContractPrice = { mode: 'mercado' } | { mode: 'fijo'; usd: number };
export interface DeliveryTerms {
  direction: 'importacion' | 'exportacion';
  quantity: number;
  price: ContractPrice;
  months: number;
  startsIn?: 1 | 2 | 3;
}
export interface TradeIntent {
  product: string;
  direction: DeliveryTerms['direction'];
}
export interface DeliveryReceipt {
  period: string;
  quantity: number;
  valueUSD: number;
  referenceUSD?: number;
  reason?: 'restriccion' | 'oferta' | 'demanda' | 'acceso';
}
export interface Agreement extends Omit<Proposal, 'kind'> {
  kind: AgreementKind;
  id: string;
  announced: string;
  effective: string;
  end: string;
  accepted: boolean;
  reason: string;
  joint: boolean;
  cancelled?: string;
  signedBy?: { domestic: string; foreign: string; negotiation: string };
  inherited?: 'tratado-atlantico';
  replaces?: string;
  termination?: 'unilateral' | 'mutua' | 'renovacion';
  contract?: DeliveryTerms;
  deliveries?: DeliveryReceipt[];
  partialMonths?: number;
  /** Points actually applied at the public decision, after the bilateral limits. */
  policyRelationChange?: number;
  withdrawalRelationChange?: number;
}

export type ShockKind = 'interrupcion' | 'crisis' | 'avance' | 'energia' | 'demanda' | 'recursos' | 'inversion' |
  'destino' | 'restriccion' | 'puerto' | 'averia' | 'sequia' | 'cosecha' | 'festival' | 'ciencia' | 'hallazgo' | 'incendio';
export interface Shock {
  kind: ShockKind;
  target: string;
  intensity: number;
  start: string;
  end: string;
}

export interface Visit {
  domestic: number;
  international: number;
  nights: number;
  domesticSpend: number;
  foreignSpend: number;
  beds: number;
  occupancy: number;
  saturation: number;
  appeal: number;
  season: number;
}
export interface Tourism {
  regions: Record<string, Visit>;
  sources: Record<string, number>;
  destinations: Record<string, number>;
  outgoing: number;
}

export interface PartnerFlow {
  partner: string;
  imports: number;
  exports: number;
  // Only for physical flows, in the unit of the product.
  bought?: number;
  sold?: number;
}
/** Flows at constant scenario prices in billions of USD for the elapsed month. */
export interface GoodsBalance {
  consumption: number;
  intermediate: number;
  output: number;
  domestic: number;
  unsold: number;
  imported: number;
  exported: number;
  orientation: number;
  marketLimit: number;
}
export interface Product {
  goods?: GoodsBalance;
  priceChange?: number;
  id: string;
  sector: EconomicSector;
  service: boolean;
  unit?: string;
  price: number;
  landed: number;
  sale: number;
  dependence: number;
  competitiveness?: number;
  backup: number;
  alternatives: number;
  concentration: number;
  shortage: number;
  tariff: number;
  partners: PartnerFlow[];
}
export interface Domestic {
  sent: number;
  received: number;
  shipping: number;
  freight: number;
  passenger: number;
  destinations: Record<string,number>;
}

export interface Capital {
  public: number;
  private: number;
  foreign: number;
  received: number;
  returned: number;
  regions: Record<string, number>;
  sectors: Sectors;
  origins: Record<string, number>;
}
export interface SectorFlows { investment:Sectors; imports:Sectors; exports:Sectors }
export interface Period {
  sectors?: SectorFlows;
  date: string;
  months: number;
  goodsIn: number;
  goodsOut: number;
  servicesIn: number;
  servicesOut: number;
  internal: number;
  tariffs: number;
  domestic: number;
  international: number;
  nights: number;
  bedNights: number;
  spending: number;
  foreignSpend: number;
  outgoing: number;
  public: number;
  private: number;
  foreign: number;
  received: number;
  returned: number;
  works: number;
  open: number;
  finished: number;
  corruption: number;
  approval: number;
  satisfaction: number;
  inflation: number;
  worldGrowth: number;
}

export interface Exchange {
  basket?: Record<string,number>;
  abroad: Record<string, EconomyAbroad>;
  agreements: Agreement[];
  diplomaticSince?: string;
  relationChanges?: Record<string, import('../diplomacy/types').RelationChange[]>;
  recentRelations?: { since: string; months: import('../diplomacy/types').RelationMonth[] };
  shocks: Shock[];
  last: Record<string, string>;
  landmarks: Record<string, number>;
  events: { date: string; title: string; target: string }[];
  products: Product[];
  domestic: Record<string, Domestic>;
  tourism?: Tourism;
  investment?: Capital;
  history: { monthly: Period[]; annual: Period[]; year?: Period };
}
export interface ProductionSignal { demand: number; cost: number; productivity: number; remove: number }
export interface EconomicContext {
  markets: Partial<Record<Commodity, ExternalMarket>>;
  access: Record<string, Access>;
  signals: Record<string, Record<string, ProductionSignal>>;
  priceShift: number;
  drought: Record<string, number>;
  roadFuel?: Record<string, number>;
}
