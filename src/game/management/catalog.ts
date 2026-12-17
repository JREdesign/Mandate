import type { MinistryId } from '../ministries';
import type { CivicIssue } from '../types';

export const MANAGEMENT_AREAS = ['finance', 'employment', 'prices', 'activity', 'transport', 'interior', 'justice'] as const;
export type ManagementArea = typeof MANAGEMENT_AREAS[number];

type SituationProfile = {
  subject: string;
  ministry: MinistryId;
  issues: Partial<Record<CivicIssue, number>>;
  popularity: { loss: number; gain: number };
  advice: string;
};

export const MANAGEMENT_PROFILES: Record<ManagementArea, SituationProfile> = {
  finance: { subject: 'las cuentas públicas', ministry: 'hacienda', issues: { fiscalidad: 1, 'sector-publico': .55 }, popularity: { loss: 5.8, gain: 3.4 },
    advice: 'Conviene comprobar qué parte de la presión viene del saldo, los intereses y los próximos pagos en Hacienda.' },
  employment: { subject: 'el mercado laboral', ministry: 'trabajo', issues: { empleo: 1 }, popularity: { loss: 5.5, gain: 3.8 },
    advice: 'Conviene comparar los ocupados y los activos en el indicador de Empleo para ver si el cambio se mantiene.' },
  prices: { subject: 'los precios y el poder adquisitivo', ministry: 'economia', issues: { 'poder-adquisitivo': 1 }, popularity: { loss: 5, gain: 3.1 },
    advice: 'Conviene seguir la evolución de los precios y de la capacidad de compra antes de valorar nuevas medidas.' },
  activity: { subject: 'la actividad económica', ministry: 'economia', issues: { empresas: 1, industria: .55 }, popularity: { loss: 4.2, gain: 3.4 },
    advice: 'Conviene comparar la producción a precios constantes y ver qué sectores explican el cambio.' },
  transport: { subject: 'los servicios de transporte', ministry: 'transporte',
    issues: { transporte: .85, 'transporte-terrestre': .65, 'transporte-ferroviario': .55, discapacidad: .35 },
    popularity: { loss: 2.2, gain: 1.4 }, advice: 'Conviene revisar el servicio prestado, la cobertura y la conservación de las redes.' },
  interior: { subject: 'la seguridad ciudadana', ministry: 'interior',
    issues: { seguridad: .86, libertades: .37 }, popularity: { loss: 2.1, gain: 1.35 },
    advice: 'Conviene consultar la incidencia estimada, la confianza y la cobertura en el Ministerio del Interior.' },
  justice: { subject: 'la capacidad de la Justicia', ministry: 'justicia', issues: { justicia: 1, libertades: .20 },
    popularity: { loss: 1.8, gain: 1.15 }, advice: 'Conviene revisar la carga de tribunales, la dotación y las plazas penitenciarias.' },
};
