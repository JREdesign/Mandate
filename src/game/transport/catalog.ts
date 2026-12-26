import type { CivicIssue } from '../types';

export const TRANSPORT_AREAS = {
  publico: { name: 'Subvenciones y financiación del transporte público', issue: 'transporte', scope: 'Financia la frecuencia y cobertura del transporte público.' },
  ciclista: { name: 'Movilidad ciclista', issue: 'medioambiente', scope: 'Ayuda a mantener conectados los itinerarios ciclistas y facilita su uso.' },
  carretera: { name: 'Transporte por carretera y rutas interurbanas', issue: 'transporte-terrestre', scope: 'Financia el funcionamiento de los servicios de transporte entre localidades por carretera.' },
  ferroviario: { name: 'Transporte ferroviario', issue: 'transporte-ferroviario', scope: 'Financia la frecuencia de los trenes y la oferta de servicios ferroviarios.' },
  aereo: { name: 'Transporte aéreo', issue: 'transporte-aereo', scope: 'Contribuye a mantener las conexiones aéreas disponibles.' },
  maritimo: { name: 'Transporte marítimo', issue: 'transporte', scope: 'Contribuye a mantener las conexiones por mar.' },
  accesibilidad: { name: 'Accesibilidad para personas con discapacidad', issue: 'discapacidad', scope: 'Facilita que una mayor parte de los servicios pueda utilizarse por personas con discapacidad.' },
  'conservacion-viaria': { name: 'Mantenimiento general de la red viaria', issue: 'transporte-terrestre', scope: 'Financia la conservación de carreteras y autovías.' },
  'conservacion-ferroviaria': { name: 'Mantenimiento de la red ferroviaria', issue: 'transporte-ferroviario', scope: 'Financia la conservación de las vías y otras infraestructuras ferroviarias.' },
  seguridad: { name: 'Seguridad vial', issue: 'seguridad', scope: 'Contribuye a la vigilancia de las vías y a que las medidas de seguridad sean eficaces.' },
  modernizacion: { name: 'Modernización del transporte', issue: 'digital', scope: 'Ayuda a incorporar nuevas tecnologías, puntos de recarga y mejoras en la gestión logística.' },
  rural: { name: 'Transporte rural', issue: 'transporte-terrestre', scope: 'Ayuda a mantener servicios de transporte en localidades con poca población.' },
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
