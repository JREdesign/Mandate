import type { InteriorArea } from './profile';

type Weight = { area: InteriorArea; weight: number };

export const ASYLUM_ADMIN_WEIGHTS = [
  { area: 'migratoria', weight: .65 },
  { area: 'fronteras', weight: .21 },
  { area: 'proteccion', weight: .14 },
] as const satisfies readonly Weight[];

export const CRIME_CLEARANCE_WEIGHTS = [
  { area: 'investigacion', weight: .54 },
  { area: 'financiera', weight: .30 },
  { area: 'ciberseguridad', weight: .16 },
] as const satisfies readonly Weight[];

export const EMERGENCY_SERVICE_WEIGHTS = [
  { area: 'bomberos', weight: .55 },
  { area: 'proteccion', weight: .25 },
  { area: '112', weight: .20 },
] as const satisfies readonly Weight[];

export const EMERGENCY_FACILITY_WEIGHTS = [
  { key: 'parques', label: 'Estaciones de bomberos', weight: .53 },
  { key: 'centrales', label: 'Centrales de emergencias', weight: .47 },
] as const;
