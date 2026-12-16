import type { TransportArea, TransportInventory, TransportInventoryId } from './catalog';

const genericLaws = {
  radares: 0, 'velocidad-ciudad': 50, 'velocidad-carretera': 90, 'velocidad-autovia': 110,
  'edad-conduccion': 18, alcoholemia: .5, itv: 24, autonomos: 0, 'circulacion-ambiental': 0,
  'transporte-mercancias': 1, 'operadores-transporte': 1, peajes: 0, matriculacion: 0, circulacion: 0, 'tarifa-transporte': 1,
} as const;
export type TransportLawId = keyof typeof genericLaws;

const spanishLaws: Record<TransportLawId, number> = {
  ...genericLaws, radares: 2_000, 'velocidad-ciudad': 30, 'velocidad-autovia': 120,
  autonomos: 1, 'circulacion-ambiental': 1, matriculacion: 4, circulacion: 115,
};

/** Fictional January 2027 scenario references. Country profiles can override individual measures. */
const lawProfiles: Partial<Record<string, Partial<Record<TransportLawId, number>>>> = {
  '724': spanishLaws,
  '250': { 'velocidad-autovia': 130, 'edad-conduccion': 18, 'circulacion-ambiental': 1 },
  '620': { 'velocidad-autovia': 120, 'velocidad-carretera': 90 },
  '276': { 'velocidad-autovia': 0, 'velocidad-carretera': 100, autonomos: 1 },
  '840': { 'edad-conduccion': 16, alcoholemia: .8, 'velocidad-autovia': 110, 'operadores-transporte': 2 },
};

export function isTransportLaw(id: string): id is TransportLawId {
  return Object.hasOwn(genericLaws, id);
}

export function transportOpening(nationId: string | undefined, id: TransportLawId) {
  return lawProfiles[nationId ?? '724']?.[id] ?? genericLaws[id];
}

type AreaWeights = Record<TransportArea, number>;
export const SPAIN_TRANSPORT_BUDGET = {
  publico: .23, ciclista: .03, carretera: .10, ferroviario: .10, aereo: .035, maritimo: .035,
  accesibilidad: .03, 'conservacion-viaria': .15, 'conservacion-ferroviaria': .13, seguridad: .055,
  modernizacion: .065, rural: .04,
} satisfies AreaWeights;

/** Whole-country ordinary networks, exclusive of the strategic modes. Simulated regional allocations. */
export const SPAIN_ORDINARY_NETWORK = {
  'red-secundaria': 148_000, 'tren-convencional': 11_650, metro: 660, tranvia: 340,
  'carril-bici': 6_800, 'terminal-logistica': 46, recarga: 42_000,
} satisfies Required<TransportInventory>;

/** Separate coverage reference for the strategic categories, including the displayed selection. */
export const SPAIN_STRATEGIC_REFERENCE = { autovia: 17_850, 'alta-velocidad': 4_000, aeropuerto: 46, puerto: 28, 'puerto-petrolero': 0 };

export const SPAIN_TRANSPORT_BASES = {
  roadVehicles: 27_000_000, registrations: 1_060_000, vehicleValueEUR: 24_000,
  // Eligible share of annual strategic road vehicle-km, after exempt and concession use.
  publicTollVehicleKm: 16_000_000_000,
  publicFareGapEUR: 745_000_000,
  radarAnnualEUR: 25_000,
};

export const urbanNetworks: readonly TransportInventoryId[] = ['metro', 'tranvia', 'carril-bici', 'recarga'];
