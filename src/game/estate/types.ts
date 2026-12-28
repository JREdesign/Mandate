import type { Location } from '../resources/types';
import type { PropertyCategory, PropertyQuality, PropertyTypeId } from './catalog';

export interface PropertyLocation extends Location {
  id: string;
  name: string;
  nationId: string;
  kind: 'city' | 'terminal';
}

export interface PropertyDescription {
  id: string;
  typeId: PropertyTypeId;
  name: string;
  location: PropertyLocation;
  quality: PropertyQuality;
  builtYear: number;
  areaM2?: number;
}

export interface PropertyOffer extends PropertyDescription {
  slot: string;
  priceUSD: number;
  pricing: { baseUSD: number; economyFactor: number; locationWeight?: number };
}

export interface PropertyMarket {
  revisedOn: string;
  offers: PropertyOffer[];
}

export interface PropertyValuation {
  date: string;
  previousUSD: number;
  rate: number;
  fractionOfYear: number;
  inflation?: number;
  realGrowth?: number;
  residualUSD?: number;
}

export interface PersonalProperty extends PropertyDescription {
  ownerId: string;
  acquiredOn: string;
  acquisitionPriceUSD: number;
  acquisitionRef: string;
  valueUSD: number;
  ownership?: { date: string; fromId: string; agreementId: string };
  lastValuation?: PropertyValuation;
}

export interface PersonalPropertyMarker {
  id: string;
  name: string;
  category: PropertyCategory;
  lon: number;
  lat: number;
}
