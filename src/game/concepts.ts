import { formatCalendarDateShort } from './calendar';
import type { NewsReference } from './types';

export interface ConceptToolLink {
  label: string;
  reference: NewsReference;
}

export interface ConceptDefinition {
  id: string;
  label: string;
  shortLabel?: string;
  domain: 'interior';
  definition: string;
  distinction?: string;
  unit?: string;
  period?: string;
  source: string;
  factors: readonly string[];
  timeframe?: string;
  tools: readonly ConceptToolLink[];
  destination?: NewsReference;
}

/**
 * Pesos reales del cálculo de capacidad administrativa de tramitación en src/game/interior/model.ts:
 * admin = clamp(0.65 * migratoria + 0.21 * fronteras + 0.14 * proteccion, 0, 1.5).
 * Son ponderaciones internas del cálculo de capacidad efectiva, no cuotas presupuestarias ni
 * promesas directas de resoluciones.
 */
export const ASYLUM_ADMIN_WEIGHTS = [
  { area: 'migratoria' as const, label: 'Policía migratoria', share: 65 },
  { area: 'fronteras' as const, label: 'Vigilancia de fronteras y guardacostas', share: 21 },
  { area: 'proteccion' as const, label: 'Protección Civil', share: 14 },
] as const;

export const ASYLUM_ADMIN_WEIGHTS_NOTE =
  'En el cálculo de la capacidad administrativa intervienen Policía migratoria (65 %), Vigilancia de fronteras y guardacostas (21 %) y Protección Civil (14 %). Estos porcentajes son pesos del cálculo de capacidad de tramitación, no porcentajes del presupuesto ni garantías directas de un número concreto de resoluciones.';

export const INTERIOR_CONCEPTS = {
  asylumPending: {
    id: 'asylumPending',
    label: 'Solicitudes de asilo pendientes',
    shortLabel: 'Asilo pendiente',
    domain: 'interior',
    definition: 'Expedientes de asilo acumulados que siguen esperando una resolución administrativa al finalizar el mes.',
    distinction: 'No debe confundirse con las nuevas solicitudes presentadas ese mes, con las concesiones aprobadas ni con el total de población extranjera o en estancia irregular.',
    unit: 'solicitudes',
    period: 'Saldo acumulado al final del último mes completo',
    source: 'Registro migratorio del Ministerio del Interior',
    factors: [
      'Volumen mensual de nuevas solicitudes de asilo (entradas extranjeras y criterios de Derecho de asilo).',
      'Capacidad administrativa de tramitación (pesos del cálculo: 65 % Policía migratoria, 21 % Vigilancia de fronteras y guardacostas, 14 % Protección Civil).',
    ],
    timeframe: 'Los cambios presupuestarios aumentan la capacidad de resolución de forma gradual a medida que se ejecutan los pagos mensuales.',
    tools: [
      { label: 'Financiación de Policía migratoria', reference: { kind: 'ministry-budget', id: 'interior/migratoria' } },
      { label: 'Derecho de asilo', reference: { kind: 'law', id: 'asilo' } },
      { label: 'Ley de extranjería', reference: { kind: 'law', id: 'extranjeria' } },
      { label: 'Vigilancia de fronteras y guardacostas', reference: { kind: 'ministry-budget', id: 'interior/fronteras' } },
    ],
    destination: { kind: 'nation-subject', id: 'poblacion:inmigracion' },
  },
  asylumApplications: {
    id: 'asylumApplications',
    label: 'Nuevas solicitudes de asilo (mes)',
    shortLabel: 'Nuevas solicitudes',
    domain: 'interior',
    definition: 'Solicitudes de protección internacional registradas durante el último mes completo.',
    distinction: 'Representa el flujo mensual de entrada, distinto del total de solicitudes acumuladas pendientes y de las concesiones resueltas.',
    unit: 'solicitudes/mes',
    period: 'Último mes completo',
    source: 'Registro migratorio del Ministerio del Interior',
    factors: [
      'Llegadas de población extranjera al país.',
      'Marco vigente en Derecho de asilo.',
    ],
    tools: [
      { label: 'Derecho de asilo', reference: { kind: 'law', id: 'asilo' } },
      { label: 'Ley de extranjería', reference: { kind: 'law', id: 'extranjeria' } },
    ],
    destination: { kind: 'nation-subject', id: 'poblacion:inmigracion' },
  },
  asylumGranted: {
    id: 'asylumGranted',
    label: 'Concesiones de asilo (mes)',
    shortLabel: 'Concesiones de asilo',
    domain: 'interior',
    definition: 'Solicitudes resueltas favorablemente durante el último mes completo.',
    distinction: 'Son una parte de las resoluciones mensuales, no el total de expedientes resueltos ni las regularizaciones ordinarias.',
    unit: 'concesiones/mes',
    period: 'Último mes completo',
    source: 'Registro migratorio del Ministerio del Interior',
    factors: [
      'Número de resoluciones que permite la capacidad administrativa de tramitación.',
      'Criterios legales vigentes en Derecho de asilo.',
    ],
    tools: [
      { label: 'Derecho de asilo', reference: { kind: 'law', id: 'asilo' } },
      { label: 'Financiación de Policía migratoria', reference: { kind: 'ministry-budget', id: 'interior/migratoria' } },
    ],
    destination: { kind: 'nation-subject', id: 'poblacion:inmigracion' },
  },
  asylumAdminCapacity: {
    id: 'asylumAdminCapacity',
    label: 'Capacidad administrativa de tramitación',
    shortLabel: 'Capacidad de tramitación',
    domain: 'interior',
    definition: 'Ritmo efectivo del ministerio para resolver expedientes de asilo, regularización y nacionalidad en relación con su nivel ordinario (100 %).',
    distinction: 'Mide medios administrativos de gestión; las normas de acceso, concesión o requisitos dependen de las leyes de inmigración.',
    unit: '%',
    period: 'Último mes completo',
    source: 'Cálculo operativo del Ministerio del Interior',
    factors: [
      ASYLUM_ADMIN_WEIGHTS_NOTE,
      'Pagos efectivos ejecutados por Hacienda y personal disponible en Interior.',
    ],
    timeframe: 'Responde progresivamente en los meses siguientes a un ajuste presupuestario si hay caja y plantilla disponibles.',
    tools: [
      { label: 'Financiación de Policía migratoria', reference: { kind: 'ministry-budget', id: 'interior/migratoria' } },
      { label: 'Vigilancia de fronteras y guardacostas', reference: { kind: 'ministry-budget', id: 'interior/fronteras' } },
      { label: 'Protección Civil', reference: { kind: 'ministry-budget', id: 'interior/proteccion' } },
    ],
    destination: { kind: 'ministry-budget', id: 'interior/migratoria' },
  },
  foreignResidents: {
    id: 'foreignResidents',
    label: 'Población extranjera residente',
    domain: 'interior',
    definition: 'Total de personas extranjeras que residen en el país al finalizar el mes, con independencia de su situación administrativa.',
    distinction: 'Incluye tanto residentes con documentación en vigor como personas en estancia irregular; las nacionalizaciones reducen este grupo sin restar población total.',
    unit: 'personas',
    period: 'Saldo al final del último mes completo',
    source: 'Registro demográfico y migratorio',
    factors: ['Entradas y salidas migratorias.', 'Nacionalizaciones administrativas.'],
    tools: [
      { label: 'Ley de extranjería', reference: { kind: 'law', id: 'extranjeria' } },
      { label: 'Adquisición de nacionalidad', reference: { kind: 'law', id: 'nacionalidad' } },
    ],
    destination: { kind: 'nation-subject', id: 'poblacion:inmigracion' },
  },
  irregularResidents: {
    id: 'irregularResidents',
    label: 'Estancia irregular estimada',
    domain: 'interior',
    definition: 'Estimación de residentes extranjeros sin autorización administrativa regular al finalizar el mes.',
    distinction: 'Es un saldo acumulado de residentes; no equivale a las solicitudes de asilo pendientes ni a las entradas irregulares de un solo mes.',
    unit: 'personas',
    period: 'Estimación al final del último mes completo',
    source: 'Estimación migratoria del Ministerio del Interior',
    factors: [
      'Entradas irregulares (influenciadas por Ley de extranjería, Vigilancia de fronteras y Derecho de asilo).',
      'Regularizaciones administrativas y concesiones de asilo.',
    ],
    tools: [
      { label: 'Vigilancia de fronteras y guardacostas', reference: { kind: 'ministry-budget', id: 'interior/fronteras' } },
      { label: 'Regularización administrativa', reference: { kind: 'law', id: 'regularizacion' } },
      { label: 'Ley de extranjería', reference: { kind: 'law', id: 'extranjeria' } },
    ],
    destination: { kind: 'nation-subject', id: 'poblacion:inmigracion' },
  },
  recordedCrimeRate: {
    id: 'recordedCrimeRate',
    label: 'Delitos registrados',
    shortLabel: 'Delitos registrados',
    domain: 'interior',
    definition: 'Tasa anualizada de hechos delictivos denunciados o detectados por la policía por cada 100.000 habitantes.',
    distinction: 'No equivale a toda la delincuencia real: una mayor presencia policial, más confianza ciudadana o más denuncias pueden elevar los delitos registrados incluso si baja la delincuencia estimada.',
    unit: 'por 100.000 hab./año',
    period: 'Último mes completo (tasa anualizada)',
    source: 'Estadística policial del Ministerio del Interior',
    factors: [
      'Delincuencia real estimada.',
      'Nivel de denuncia ciudadana y capacidad de detección policial (patrullaje, confianza y cámaras).',
    ],
    timeframe: 'Evoluciona mensualmente con los servicios policiales, el contexto económico y las leyes de seguridad.',
    tools: [
      { label: 'Seguridad pública', reference: { kind: 'ministry-budget', id: 'interior/publica' } },
      { label: 'Investigación criminal', reference: { kind: 'ministry-budget', id: 'interior/investigacion' } },
      { label: 'Ciberseguridad', reference: { kind: 'ministry-budget', id: 'interior/ciberseguridad' } },
    ],
    destination: { kind: 'nation-subject', id: 'seguridad' },
  },
  estimatedCrimeRate: {
    id: 'estimatedCrimeRate',
    label: 'Tasa estimada de delitos',
    shortLabel: 'Delitos estimados',
    domain: 'interior',
    definition: 'Estimación anualizada de la delincuencia total por cada 100.000 habitantes, incluyendo los delitos que no llegan a denunciarse.',
    distinction: 'Es la referencia más fiel de la delincuencia real frente a los delitos registrados, que dependen además de las denuncias y de la detección.',
    unit: 'por 100.000 hab./año',
    period: 'Último mes completo (tasa anualizada)',
    source: 'Evaluación interna del Ministerio del Interior',
    factors: [
      'Cobertura policial, esclarecimiento de delitos y eficacia judicial.',
      'Situación económica y laboral (desempleo, precios y condiciones sociales).',
      'Regulación de drogas, armas, seguridad ciudadana y tráfico.',
    ],
    tools: [
      { label: 'Seguridad pública', reference: { kind: 'ministry-budget', id: 'interior/publica' } },
      { label: 'Investigación criminal', reference: { kind: 'ministry-budget', id: 'interior/investigacion' } },
      { label: 'Objetivo de plantilla policial', reference: { kind: 'law', id: 'plantilla-policia' } },
    ],
    destination: { kind: 'nation-subject', id: 'seguridad' },
  },
  crimeClearance: {
    id: 'crimeClearance',
    label: 'Esclarecimiento de delitos',
    domain: 'interior',
    definition: 'Porcentaje de los delitos registrados que la policía consigue esclarecer e investigar con resultado.',
    unit: '%',
    period: 'Último mes completo',
    source: 'Balances operativos de Interior',
    factors: [
      'Agentes disponibles frente al objetivo de plantilla.',
      'Financiación de Investigación criminal (54 %), Policía financiera y económica (30 %) y Ciberseguridad (16 %), junto con unidades de estupefacientes y confianza ciudadana.',
    ],
    tools: [
      { label: 'Investigación criminal', reference: { kind: 'ministry-budget', id: 'interior/investigacion' } },
      { label: 'Policía financiera y económica', reference: { kind: 'ministry-budget', id: 'interior/financiera' } },
      { label: 'Ciberseguridad', reference: { kind: 'ministry-budget', id: 'interior/ciberseguridad' } },
    ],
    destination: { kind: 'ministry-budget', id: 'interior/investigacion' },
  },
  perceivedSafety: {
    id: 'perceivedSafety',
    label: 'Seguridad percibida',
    domain: 'interior',
    definition: 'Sensación general de seguridad de la población en una escala de 0 a 100.',
    distinction: 'No depende solo del número de delitos: también refleja la confianza en la policía, la estabilidad y el impacto de controles o medidas restrictivas.',
    unit: '/100',
    period: 'Último mes completo',
    source: 'Estimación social y operativa de Interior',
    factors: [
      'Delincuencia estimada y tendencias recientes.',
      'Confianza policial y cobertura en la calle.',
      'Presión de controles de identidad, vigilancia o restricciones públicas.',
    ],
    tools: [
      { label: 'Seguridad pública', reference: { kind: 'ministry-budget', id: 'interior/publica' } },
      { label: 'Asuntos internos', reference: { kind: 'ministry-budget', id: 'interior/asuntos-internos' } },
    ],
    destination: { kind: 'nation-subject', id: 'seguridad' },
  },
  policeTrust: {
    id: 'policeTrust',
    label: 'Confianza policial',
    domain: 'interior',
    definition: 'Grado de confianza y colaboración ciudadana con las fuerzas de seguridad (escala de 0 a 100).',
    unit: '/100',
    period: 'Último mes completo',
    source: 'Evaluación social del Ministerio del Interior',
    factors: [
      'Supervisión de Asuntos internos y garantías en controles e investigaciones.',
      'Presión derivada de controles de identidad, vigilancia, cámaras y restricciones de manifestación o internet.',
      'Cobertura policial en la calle y coordinación con Justicia.',
    ],
    timeframe: 'Mejora o se erosiona de forma progresiva mes a mes.',
    tools: [
      { label: 'Asuntos internos', reference: { kind: 'ministry-budget', id: 'interior/asuntos-internos' } },
      { label: 'Controles de identidad', reference: { kind: 'law', id: 'controles-identidad' } },
      { label: 'Seguridad ciudadana', reference: { kind: 'law', id: 'seguridad-ciudadana' } },
    ],
    destination: { kind: 'ministry-budget', id: 'interior/asuntos-internos' },
  },
  policeCoverage: {
    id: 'policeCoverage',
    label: 'Cobertura policial',
    domain: 'interior',
    definition: 'Capacidad de presencia y patrullaje policial disponible en relación con las necesidades del país o de cada región (0 a 100).',
    unit: '/100',
    period: 'Último mes completo',
    source: 'Despliegue operativo de Interior',
    factors: [
      'Agentes en servicio frente al objetivo de plantilla.',
      'Financiación de Seguridad pública, Policía local y de proximidad, y refuerzos territoriales.',
      'Comisarías de policía en servicio.',
    ],
    tools: [
      { label: 'Seguridad pública', reference: { kind: 'ministry-budget', id: 'interior/publica' } },
      { label: 'Objetivo de plantilla policial', reference: { kind: 'law', id: 'plantilla-policia' } },
      { label: 'Construcción de comisarías', reference: { kind: 'ministry-tab', id: 'interior/construccion' } },
    ],
    destination: { kind: 'ministry-budget', id: 'interior/publica' },
  },
  policeOfficers: {
    id: 'policeOfficers',
    label: 'Agentes en servicio',
    domain: 'interior',
    definition: 'Número de policías actualmente activos, distribuidos entre las regiones y unidades del ministerio.',
    unit: 'agentes',
    period: 'Último mes completo',
    source: 'Plantilla operativa del Ministerio del Interior',
    factors: [
      'Objetivo legal fijado en Objetivo de plantilla policial.',
      'Capacidad mensual de formación (academia), bajas naturales, presupuesto y disponibilidad de trabajadores cualificados.',
    ],
    timeframe: 'La plantilla crece o se reduce progresivamente con cada promoción y rotación mensual.',
    tools: [
      { label: 'Objetivo de plantilla policial', reference: { kind: 'law', id: 'plantilla-policia' } },
      { label: 'Seguridad pública', reference: { kind: 'ministry-budget', id: 'interior/publica' } },
    ],
    destination: { kind: 'law', id: 'plantilla-policia' },
  },
  emergencyResponse: {
    id: 'emergencyResponse',
    label: 'Respuesta ante emergencias',
    domain: 'interior',
    definition: 'Capacidad del sistema de emergencias para atender incendios, catástrofes e incidentes graves (0 a 100).',
    unit: '/100',
    period: 'Último mes completo',
    source: 'Red de emergencias del Ministerio del Interior',
    factors: [
      'Financiación de Bomberos (55 %), Protección Civil (25 %) y Servicios de emergencias 112 (20 %), junto a la administración pública.',
      'Estaciones de bomberos (53 %) y centrales de emergencias (47 %) en servicio, más refuerzos territoriales.',
    ],
    tools: [
      { label: 'Servicios de emergencias 112', reference: { kind: 'ministry-budget', id: 'interior/112' } },
      { label: 'Bomberos', reference: { kind: 'ministry-budget', id: 'interior/bomberos' } },
      { label: 'Protección Civil', reference: { kind: 'ministry-budget', id: 'interior/proteccion' } },
      { label: 'Construcción de instalaciones', reference: { kind: 'ministry-tab', id: 'interior/construccion' } },
    ],
    destination: { kind: 'ministry-budget', id: 'interior/112' },
  },
} as const satisfies Record<string, ConceptDefinition>;

export type InteriorConceptId = keyof typeof INTERIOR_CONCEPTS;

/**
 * Formats a snapshot date into natural Spanish without internal engine jargon ("corte", "cierre").
 */
export function formatDataPeriod(date: string, isOpening = false): string {
  return isOpening ? 'Referencia inicial de campaña' : `Datos a ${formatCalendarDateShort(date)}`;
}
