import type { CivicIssue } from '../types';

export const TRANSPORT_AREAS = {
  publico: { name: 'Subvenciones y financiación del transporte público', issue: 'transporte', scope: 'Frecuencia y cobertura del servicio colectivo.' },
  ciclista: { name: 'Movilidad ciclista', issue: 'medioambiente', scope: 'Continuidad y uso de los itinerarios ciclistas.' },
  carretera: { name: 'Transporte por carretera y rutas interurbanas', issue: 'transporte-terrestre', scope: 'Operación de las rutas interurbanas por carretera.' },
  ferroviario: { name: 'Transporte ferroviario', issue: 'transporte-ferroviario', scope: 'Frecuencia y oferta de los servicios ferroviarios.' },
  aereo: { name: 'Transporte aéreo', issue: 'transporte-aereo', scope: 'Conectividad del servicio aéreo disponible.' },
  maritimo: { name: 'Transporte marítimo', issue: 'transporte', scope: 'Conectividad de los servicios marítimos.' },
  accesibilidad: { name: 'Accesibilidad para personas con discapacidad', issue: 'discapacidad', scope: 'Proporción de la oferta que puede utilizarse de forma accesible.' },
  'conservacion-viaria': { name: 'Mantenimiento general de la red viaria', issue: 'transporte-terrestre', scope: 'Conservación de carreteras y autovías.' },
  'conservacion-ferroviaria': { name: 'Mantenimiento de la red ferroviaria', issue: 'transporte-ferroviario', scope: 'Conservación de las vías y redes ferroviarias.' },
  seguridad: { name: 'Seguridad vial', issue: 'seguridad', scope: 'Supervisión de las vías y eficacia de las medidas de seguridad.' },
  modernizacion: { name: 'Modernización del transporte', issue: 'digital', scope: 'Uso efectivo de nuevas tecnologías, recarga y gestión logística.' },
  rural: { name: 'Transporte rural', issue: 'transporte-terrestre', scope: 'Cobertura de localidades de baja densidad.' },
} as const satisfies Record<string, { name: string; issue: CivicIssue; scope: string }>;

export type TransportArea = keyof typeof TRANSPORT_AREAS;
export const transportAreas = Object.keys(TRANSPORT_AREAS) as TransportArea[];

/** Million reference USD per unit, work-months per unit and annual upkeep as a share of investment. */
export const TRANSPORT_INVENTORIES = {
  'red-secundaria': { name: 'Red viaria secundaria', unit: 'km', cost: 1.8, work: 38, maintenance: .018 },
  'tren-convencional': { name: 'Red ferroviaria convencional', unit: 'km', cost: 6.5, work: 150, maintenance: .018 },
  metro: { name: 'Líneas de metro', unit: 'km', cost: 105, work: 1_900, maintenance: .022 },
  tranvia: { name: 'Red de tranvías', unit: 'km', cost: 18, work: 320, maintenance: .022 },
  'carril-bici': { name: 'Red de carriles bici', unit: 'km', cost: .34, work: 10, maintenance: .014 },
  'terminal-logistica': { name: 'Terminales logísticas de mercancías', unit: 'unidades', cost: 34, work: 610, maintenance: .020 },
  recarga: { name: 'Puntos de recarga eléctrica', unit: 'unidades', cost: .054, work: 1.1, maintenance: .035 },
} as const;

export type TransportInventoryId = keyof typeof TRANSPORT_INVENTORIES;
export const transportInventories = Object.keys(TRANSPORT_INVENTORIES) as TransportInventoryId[];

export type TransportInventory = Partial<Record<TransportInventoryId, number>>;
export type TransportLevels = Partial<Record<TransportArea, number>>;
export type TransportAllocation = { regionId: string; amount: number };
export interface AggregateTransportWork {
  id: TransportInventoryId;
  allocations: TransportAllocation[];
}
