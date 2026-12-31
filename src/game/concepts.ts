import { MONTHS_ES, addMonths, formatCalendarDateShort, formatMonthYear, parseIsoDate } from './calendar';
import { annualizedGrowth, economyGrowthReference } from './economy/accounts';
import type { EconomySnapshot, TerritorialEconomy } from './economy/types';
import { INTERIOR_BY_AREA, type InteriorArea } from './interior/profile';
import {
  ASYLUM_ADMIN_WEIGHTS as ENGINE_ASYLUM_ADMIN_WEIGHTS,
  CRIME_CLEARANCE_WEIGHTS as ENGINE_CRIME_CLEARANCE_WEIGHTS,
  EMERGENCY_FACILITY_WEIGHTS as ENGINE_EMERGENCY_FACILITY_WEIGHTS,
  EMERGENCY_SERVICE_WEIGHTS as ENGINE_EMERGENCY_SERVICE_WEIGHTS,
} from './interior/coefficients';
import type { NewsReference } from './types';

// ---------------------------------------------------------------------------
// Shared Spanish number & date formatting (4-digit grouping always active)
// ---------------------------------------------------------------------------

const spanishIntFmt = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 0,
  useGrouping: 'always' as unknown as boolean,
});
const spanishOneDecFmt = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 1,
  useGrouping: 'always' as unknown as boolean,
});

/** Formats an integer with Spanish thousands separator including 4-digit numbers (e.g. 6.221). */
export function formatSpanishInteger(value: number): string {
  return spanishIntFmt.format(Math.round(value));
}

/** Formats a decimal number with Spanish grouping including 4-digit numbers (e.g. 4.820,5). */
export function formatSpanishNumber(value: number, maximumFractionDigits = 1): string {
  if (maximumFractionDigits === 0) return spanishIntFmt.format(value);
  if (maximumFractionDigits === 1) return spanishOneDecFmt.format(value);
  return new Intl.NumberFormat('es-ES', {
    maximumFractionDigits,
    useGrouping: 'always' as unknown as boolean,
  }).format(value);
}

/** Long Spanish date for narrative prose and press summaries (e.g. "19 de abril de 2027"). */
export function formatSpanishDateLong(isoDate: string): string {
  const { day, month, year } = parseIsoDate(isoDate);
  return `${day} de ${MONTHS_ES[month - 1]} de ${year}`;
}

/** Compact Spanish date for dense labels, tables, and timelines (e.g. "19 abr 2027"). */
export const formatSpanishDateShort = formatCalendarDateShort;

export function formatSpanishMonth(isoDate: string): string {
  const { month, year } = parseIsoDate(isoDate);
  return formatMonthYear(year, month);
}

export function formatSpanishMonthLong(isoDate: string): string {
  const { month, year } = parseIsoDate(isoDate);
  return `${MONTHS_ES[month - 1]} de ${year}`;
}

export const economyBalancePeriod = (date?: string) => date
  ? `Balance de ${formatSpanishMonthLong(addMonths(date, -1))}` : 'Referencia de partida';

/**
 * Formats a snapshot date into natural Spanish without internal engine jargon ("corte", "cierre").
 */
export function formatDataPeriod(date: string, isOpening = false): string {
  return isOpening ? 'Referencia inicial de campaña' : `Datos a ${formatCalendarDateShort(date)}`;
}

export const JUSTICE_EFFICACY_EXPLANATION = {
  opening: 'La estimación inicial de 0 a 100 parte de los tiempos de espera al comienzo de la campaña.',
  monthly: 'Mide, sobre 100, la capacidad de la Justicia para atender los asuntos que recibe. Tiene en cuenta los casos resueltos, la independencia y las garantías judiciales, la asistencia jurídica y la atención a las víctimas. Una espera prolongada reduce la puntuación.',
} as const;

export const ECONOMY_CONCEPTS = {
  gdp: 'Valor de los bienes y servicios finales producidos durante el periodo indicado.',
  growth: 'Cuánto aumenta o disminuye la producción al descontar el efecto de los cambios de precios.',
  inflation: 'Evolución de los precios de los bienes y servicios que consumen los hogares.',
  unemployment: 'Porcentaje de la población activa que no tiene empleo.',
  activePopulation: 'Personas que trabajan y personas sin empleo que están disponibles en el mercado laboral.',
  vacancies: 'Puestos de trabajo que siguen sin cubrir. Puede haber vacantes y desempleo a la vez, porque contratar lleva tiempo y algunos puestos requieren perfiles que escasean.',
  perCapita: 'PIB dividido entre el número de habitantes. Mide la producción por persona, con independencia de lo que cobre cada hogar.',
  treasury: 'Dinero del que dispone hoy el Estado para afrontar sus pagos.',
  revenue: 'Recursos que obtiene el Estado mediante impuestos, cotizaciones y otras fuentes de ingresos públicos.',
  expense: 'Recursos destinados a servicios públicos, prestaciones, salarios, inversiones, intereses y otras obligaciones.',
  balance: 'Diferencia entre los ingresos y los gastos públicos del periodo. Hay déficit si se gasta más de lo que se ingresa y superávit si se ingresa más de lo que se gasta.',
  debt: 'Dinero que el Estado aún debe devolver a sus acreedores. Los intereses se contabilizan aparte.',
  debtRatio: 'Compara el importe de la deuda pública con el PIB a ritmo anual.',
  growthBasis: 'Cada balance compara la producción con la de doce meses antes. Si falta ese mes, el cambio desde el inicio se convierte a una tasa anual.',
  activity: 'Una actividad económica reúne el trabajo y la producción de empresas u organismos que realizan tareas semejantes.',
  product: 'Un producto es el bien o servicio que resulta de la actividad. El balance permite distinguir cuánto se produce y cuánto se vende.',
  valueAdded: 'Es el valor que genera una actividad después de descontar los bienes y servicios que utiliza para producir.',
  businessFabric: 'La mayoría de las empresas se contabilizan juntas en cada actividad y región. Las empresas destacadas tienen ficha y cuentas propias y ya forman parte del total.',
} as const;

export function economyGrowthHelp(economy?: TerritorialEconomy, snapshot?: EconomySnapshot, regionId?: string) {
  const definition = ECONOMY_CONCEPTS.growth;
  if (!economy || !snapshot || snapshot.date === economy.history.initial.date) {
    return `${definition} El crecimiento de partida es una referencia del escenario. Los balances mostrarán la evolución de la campaña.`;
  }
  const { from, months } = economyGrowthReference(economy.history, snapshot.date);
  const current = regionId ? snapshot.regions[regionId] : snapshot.national;
  const prior = regionId ? from.regions[regionId] : from.national;
  if (!current || !prior?.realGdp || months <= 0) return `${definition} ${ECONOMY_CONCEPTS.growthBasis}`;

  const period = economyBalancePeriod(snapshot.date);
  if (months === 12 && from === economy.history.initial) {
    return `${definition} ${period}. Compara el PIB real con la referencia al inicio de la campaña, doce meses antes.`;
  }
  if (months === 12) return `${definition} ${period}. Compara el PIB real con el de doce meses antes.`;

  const change = annualizedGrowth(prior.realGdp, current.realGdp, 12);
  const elapsed = months === 1 ? 'un mes' : `${formatSpanishInteger(months)} meses`;
  const observed = change < 0 ? `bajó un ${formatSpanishNumber(-change, 2)} %` : change > 0
    ? `subió un ${formatSpanishNumber(change, 2)} %` : 'se mantuvo estable';
  return `${period}. Desde el inicio de la campaña, el PIB real ${observed} en ${elapsed}. La cifra principal convierte ese cambio en una tasa a ritmo anual.`;
}

/** Presenta las expresiones económicas conservadas en despachos e informes guardados. */
export function presentEconomicText(text: string): string {
  return text
    .replace(/El PIB real descendió un (\d[\d.,]*\s*%) en tres meses simulados\./gu,
      'La producción descendió un $1 en tres meses, descontando el efecto de los precios.')
    .replaceAll(', medida por el PIB real,', ', descontado el efecto de los precios,')
    .replace(/Variación (?:anualizada del PIB real en|del PIB real de) los últimos tres meses ([+−-]?[\d.,]+\s*%)(?: anualizada)?\./gu,
      'El cambio de la producción en tres meses equivale a una tasa anual del $1, descontado el efecto de los precios.')
    .replaceAll('Crecimiento de referencia en la toma de posesión', 'Crecimiento económico de referencia al tomar posesión')
    .replaceAll('% del PIB nominal al mes', '% del PIB anual de referencia cada mes')
    .replace(/El límite mensual queda en el ([\d.,]+) % del PIB nominal\. Cada disposición depende de la oferta\./gu,
      (_, limit: string) => `El límite mensual es del ${limit.replace('.', ',')} % del PIB anual de referencia. El importe de cada préstamo depende del crédito disponible.`)
    .replaceAll('PIB real por habitante respecto al país', 'Producción por habitante frente a la media nacional, a precios comparables');
}

// ---------------------------------------------------------------------------
// Shared conceptual registry & engine-derived factor breakdowns
// ---------------------------------------------------------------------------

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

export interface WeightedFactorSegment {
  id: string;
  label: string;
  share: number;
  color: string;
  reference?: NewsReference;
}

export interface FactorBreakdown {
  id: string;
  question: string;
  summary: string;
  referenceNote?: string;
  segments?: readonly WeightedFactorSegment[];
  disclaimer?: string;
  whereToAct: readonly { label: string; detail: string; reference: NewsReference }[];
}

function areaLabel(area: InteriorArea): string {
  return INTERIOR_BY_AREA[area][1];
}

const weightShare = (weight: number) => Math.round(weight * 10_000) / 100;

/**
 * Pesos derivados de los coeficientes del motor.
 * Nunca se duplican a mano: cualquier cambio en el motor se refleja automáticamente aquí.
 */
export const ASYLUM_ADMIN_WEIGHTS = ENGINE_ASYLUM_ADMIN_WEIGHTS.map(row => ({
  area: row.area,
  label: areaLabel(row.area),
  weight: row.weight,
  share: weightShare(row.weight),
})) as readonly { area: InteriorArea; label: string; weight: number; share: number }[];

export const CRIME_CLEARANCE_WEIGHTS = ENGINE_CRIME_CLEARANCE_WEIGHTS.map(row => ({
  area: row.area,
  label: areaLabel(row.area),
  weight: row.weight,
  share: weightShare(row.weight),
})) as readonly { area: InteriorArea; label: string; weight: number; share: number }[];

export const EMERGENCY_SERVICE_WEIGHTS = ENGINE_EMERGENCY_SERVICE_WEIGHTS.map(row => ({
  area: row.area,
  label: areaLabel(row.area),
  weight: row.weight,
  share: weightShare(row.weight),
})) as readonly { area: InteriorArea; label: string; weight: number; share: number }[];

export const EMERGENCY_FACILITY_WEIGHTS = ENGINE_EMERGENCY_FACILITY_WEIGHTS.map(row => ({ ...row, share: weightShare(row.weight) }));

function formatWeightList(rows: readonly { label: string; share: number }[]): string {
  if (rows.length <= 1) return rows.map(r => `${r.label} (${r.share} %)`).join('');
  return `${rows.slice(0, -1).map(r => `${r.label} (${r.share} %)`).join(', ')} y ${rows.at(-1)!.label} (${rows.at(-1)!.share} %)`;
}

/**
 * Explicación técnica para la interfaz del videojuego (tooltips, paneles de ayuda y diagnósticos).
 * Reservada a la interfaz: los ministros y la prensa hablan de forma natural sin citar fórmulas.
 */
export const ASYLUM_ADMIN_WEIGHTS_NOTE =
  `En el cálculo de esta capacidad influyen ${formatWeightList(ASYLUM_ADMIN_WEIGHTS)}. Los porcentajes indican cuánto influye cada servicio en la capacidad de tramitación. No son un reparto de fondos ni garantizan que se resuelva una cantidad concreta de solicitudes.`;

export const ASYLUM_CAPACITY_REFERENCE_NOTE =
  'El 100 % corresponde al ritmo habitual de tramitación cuando los servicios cuentan con los medios previstos al comienzo de la campaña. Si se refuerzan, la capacidad puede llegar al 150 %.';

export const INTERIOR_FACTOR_BREAKDOWNS: Record<
  'tramitacion' | 'cobertura' | 'supervision' | 'investigacion' | 'emergencias',
  FactorBreakdown
> = {
  tramitacion: {
    id: 'tramitacion',
    question: '¿De qué depende la capacidad de tramitación?',
    summary: 'Compara el ritmo al que el Ministerio puede resolver solicitudes de asilo, regularización y nacionalidad con el habitual al inicio de la campaña (100 %).',
    referenceNote: ASYLUM_CAPACITY_REFERENCE_NOTE,
    segments: [
      { id: ASYLUM_ADMIN_WEIGHTS[0].area, label: ASYLUM_ADMIN_WEIGHTS[0].label, share: ASYLUM_ADMIN_WEIGHTS[0].share, color: '#7ea8be', reference: { kind: 'ministry-budget', id: 'interior/migratoria' } },
      { id: ASYLUM_ADMIN_WEIGHTS[1].area, label: ASYLUM_ADMIN_WEIGHTS[1].label, share: ASYLUM_ADMIN_WEIGHTS[1].share, color: '#c4a86e', reference: { kind: 'ministry-budget', id: 'interior/fronteras' } },
      { id: ASYLUM_ADMIN_WEIGHTS[2].area, label: ASYLUM_ADMIN_WEIGHTS[2].label, share: ASYLUM_ADMIN_WEIGHTS[2].share, color: '#8fa478', reference: { kind: 'ministry-budget', id: 'interior/proteccion' } },
    ],
    disclaimer: 'Estos pesos del cálculo indican cuánto influye cada servicio en la capacidad de tramitación. No representan porcentajes de gasto ni garantizan un número concreto de resoluciones.',
    whereToAct: [
      {
        label: 'Presupuestos · Policía migratoria',
        detail: 'Una mayor financiación puede acelerar poco a poco la resolución de solicitudes sin cambiar los requisitos legales.',
        reference: { kind: 'ministry-budget', id: 'interior/migratoria' },
      },
      {
        label: 'Legislación · Derecho de asilo y Extranjería',
        detail: 'Modifica las normas de acceso, concesión, regularización o nacionalidad.',
        reference: { kind: 'law', id: 'asilo' },
      },
    ],
  },
  investigacion: {
    id: 'investigacion',
    question: '¿De qué depende la resolución de delitos?',
    summary: 'Combina los agentes disponibles frente al objetivo de plantilla con el rendimiento de las unidades de investigación y la confianza ciudadana.',
    segments: [
      { id: CRIME_CLEARANCE_WEIGHTS[0].area, label: CRIME_CLEARANCE_WEIGHTS[0].label, share: CRIME_CLEARANCE_WEIGHTS[0].share, color: '#7ea8be', reference: { kind: 'ministry-budget', id: 'interior/investigacion' } },
      { id: CRIME_CLEARANCE_WEIGHTS[1].area, label: CRIME_CLEARANCE_WEIGHTS[1].label, share: CRIME_CLEARANCE_WEIGHTS[1].share, color: '#c4a86e', reference: { kind: 'ministry-budget', id: 'interior/financiera' } },
      { id: CRIME_CLEARANCE_WEIGHTS[2].area, label: CRIME_CLEARANCE_WEIGHTS[2].label, share: CRIME_CLEARANCE_WEIGHTS[2].share, color: '#9a8eb8', reference: { kind: 'ministry-budget', id: 'interior/ciberseguridad' } },
    ],
    disclaimer: 'Los porcentajes indican cuánto influye cada unidad en la capacidad de investigación, no cómo se reparte el presupuesto. Los delitos registrados también pueden aumentar cuando hay más denuncias o patrullas.',
    whereToAct: [
      {
        label: 'Presupuestos · Investigación criminal',
        detail: 'Más recursos pueden mejorar la capacidad para resolver delitos y ayudar a disuadir a quienes los cometen.',
        reference: { kind: 'ministry-budget', id: 'interior/investigacion' },
      },
      {
        label: 'Presupuestos · Ciberseguridad',
        detail: 'Contribuye a investigar delitos digitales y permite mantener las cámaras en funcionamiento.',
        reference: { kind: 'ministry-budget', id: 'interior/ciberseguridad' },
      },
    ],
  },
  emergencias: {
    id: 'emergencias',
    question: '¿De qué depende la respuesta ante emergencias?',
    summary: 'Mide de 0 a 100 cuánto pueden responder los servicios de emergencia con el personal y las instalaciones disponibles. La parte que disponga de menos medios limita la capacidad de respuesta del conjunto.',
    segments: [
      { id: EMERGENCY_SERVICE_WEIGHTS[0].area, label: EMERGENCY_SERVICE_WEIGHTS[0].label, share: EMERGENCY_SERVICE_WEIGHTS[0].share, color: '#d58a70', reference: { kind: 'ministry-budget', id: 'interior/bomberos' } },
      { id: EMERGENCY_SERVICE_WEIGHTS[1].area, label: EMERGENCY_SERVICE_WEIGHTS[1].label, share: EMERGENCY_SERVICE_WEIGHTS[1].share, color: '#c4a86e', reference: { kind: 'ministry-budget', id: 'interior/proteccion' } },
      { id: EMERGENCY_SERVICE_WEIGHTS[2].area, label: EMERGENCY_SERVICE_WEIGHTS[2].label, share: EMERGENCY_SERVICE_WEIGHTS[2].share, color: '#7ea8be', reference: { kind: 'ministry-budget', id: 'interior/112' } },
    ],
    disclaimer: `En cuanto a las instalaciones, influyen las ${EMERGENCY_FACILITY_WEIGHTS[0].label.toLocaleLowerCase('es')} (${EMERGENCY_FACILITY_WEIGHTS[0].share} %) y las ${EMERGENCY_FACILITY_WEIGHTS[1].label.toLocaleLowerCase('es')} (${EMERGENCY_FACILITY_WEIGHTS[1].share} %). Estos porcentajes expresan su influencia en la capacidad del servicio, no cómo se reparte el gasto.`,
    whereToAct: [
      {
        label: 'Presupuestos · Bomberos, Protección Civil y 112',
        detail: 'Una mayor asignación ayuda a reforzar los medios mes a mes, siempre que Hacienda pueda pagarla.',
        reference: { kind: 'ministry-budget', id: 'interior/112' },
      },
      {
        label: 'Construcción · Estaciones y centrales',
        detail: 'Permite ampliar la red de instalaciones en los territorios donde falten medios.',
        reference: { kind: 'ministry-tab', id: 'interior/construccion' },
      },
    ],
  },
  cobertura: {
    id: 'cobertura',
    question: '¿De qué depende la cobertura policial?',
    summary: 'Refleja la presencia en la calle y el apoyo de cámaras frente a las necesidades de la población (escala 0–100).',
    disclaimer: 'La plantilla de agentes cambia de forma progresiva con las promociones de academia y las bajas mensuales; la financiación puede mejorar las patrullas y los medios disponibles.',
    whereToAct: [
      {
        label: 'Presupuestos · Seguridad pública',
        detail: 'Sostiene el patrullaje preventivo y el equipamiento operativo.',
        reference: { kind: 'ministry-budget', id: 'interior/publica' },
      },
      {
        label: 'Legislación · Objetivo de plantilla policial',
        detail: 'Permite fijar el número de agentes que se quiere alcanzar a medio plazo.',
        reference: { kind: 'law', id: 'plantilla-policia' },
      },
    ],
  },
  supervision: {
    id: 'supervision',
    question: '¿De qué depende la confianza en la policía?',
    summary: 'Evoluciona mes a mes según el equilibrio entre supervisión interna, servicio en la calle y presión de controles o restricciones (escala 0–100).',
    disclaimer: 'Cuando la confianza cae, bajan las denuncias ciudadanas y empeora la colaboración en las investigaciones.',
    whereToAct: [
      {
        label: 'Presupuestos · Asuntos internos',
        detail: 'Refuerza la supervisión y ayuda a recuperar confianza progresivamente.',
        reference: { kind: 'ministry-budget', id: 'interior/asuntos-internos' },
      },
      {
        label: 'Legislación · Controles de identidad y Seguridad ciudadana',
        detail: 'Permite moderar controles y facultades si generan malestar social.',
        reference: { kind: 'law', id: 'controles-identidad' },
      },
    ],
  },
};

export const INTERIOR_CONCEPTS = {
  asylumPending: {
    id: 'asylumPending',
    label: 'Solicitudes de asilo pendientes',
    shortLabel: 'Asilo pendiente',
    domain: 'interior',
    definition: 'Solicitudes de asilo que siguen esperando respuesta administrativa al finalizar el mes.',
    distinction: 'No incluye las solicitudes resueltas. Es una acumulación de expedientes de varios meses, distinta de las nuevas solicitudes de un mes y de los datos sobre población extranjera o estancia irregular.',
    unit: 'solicitudes',
    period: 'Total pendiente al final del último mes completo',
    source: 'Registro migratorio del Ministerio del Interior',
    factors: [
      'Nuevas solicitudes que se reciben cada mes, según las llegadas al país y los criterios legales de asilo.',
      ASYLUM_ADMIN_WEIGHTS_NOTE,
    ],
    timeframe: 'Si aumenta la financiación y Hacienda puede pagarla, el ritmo de resolución mejorará poco a poco durante los meses siguientes.',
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
    definition: 'Solicitudes de protección internacional recibidas durante el último mes completo.',
    distinction: 'Mide las entradas de un solo mes, no el total acumulado pendiente de respuesta ni las concesiones aprobadas.',
    unit: 'solicitudes/mes',
    period: 'Último mes completo',
    source: 'Registro migratorio del Ministerio del Interior',
    factors: [
      'Llegadas de población extranjera al país.',
      'Criterios vigentes en Derecho de asilo.',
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
    definition: 'Solicitudes de asilo aprobadas durante el último mes completo.',
    distinction: 'Representan solo las solicitudes aprobadas, no el total de expedientes resueltos ese mes (que incluye también denegaciones) ni las regularizaciones ordinarias.',
    unit: 'concesiones/mes',
    period: 'Último mes completo',
    source: 'Registro migratorio del Ministerio del Interior',
    factors: [
      'Capacidad administrativa de tramitación del ministerio.',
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
    label: 'Capacidad de tramitación',
    shortLabel: 'Capacidad de tramitación',
    domain: 'interior',
    definition: `Ritmo al que el Ministerio puede tramitar expedientes de asilo, regularización y nacionalidad. ${ASYLUM_CAPACITY_REFERENCE_NOTE}`,
    distinction: 'Refleja los medios disponibles para tramitar solicitudes, no los criterios legales para entrar al país o recibir protección internacional.',
    unit: '%',
    period: 'Último mes completo',
    source: 'Cálculo operativo del Ministerio del Interior',
    factors: [
      ASYLUM_ADMIN_WEIGHTS_NOTE,
      'Fondos que Hacienda ha pagado realmente y personal disponible en el Ministerio.',
    ],
    timeframe: 'Después de ajustar el presupuesto, la capacidad cambia de forma gradual si hay personal y Hacienda puede realizar los pagos.',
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
    distinction: 'Incluye tanto a residentes con papeles en regla como a personas en estancia irregular; las nacionalizaciones reducen este grupo sin restar población total.',
    unit: 'personas',
    period: 'Total al final del último mes completo',
    source: 'Registro demográfico y migratorio',
    factors: ['Entradas y salidas migratorias.', 'Adquisiciones de nacionalidad.'],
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
    definition: 'Estimación de residentes extranjeros sin permiso de residencia en vigor al finalizar el mes.',
    distinction: 'Es un total acumulado de residentes; no equivale a las solicitudes de asilo pendientes ni a las entradas irregulares de un solo mes.',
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
    definition: 'Tasa de delitos denunciados o detectados por la policía por cada 100.000 habitantes, expresada como cifra anual.',
    distinction: 'No equivale a todos los delitos que se estima que ocurren. Más patrullas, cámaras o confianza ciudadana pueden hacer que se conozcan más delitos, aunque no haya aumentado la delincuencia estimada.',
    unit: 'por 100.000 hab./año',
    period: 'Último mes completo (tasa anual)',
    source: 'Estadística policial del Ministerio del Interior',
    factors: [
      'Delincuencia real estimada.',
      'Denuncia ciudadana y detección policial (patrullaje, confianza y cámaras).',
    ],
    timeframe: 'Evoluciona mes a mes con los servicios policiales, la situación económica y las leyes de seguridad.',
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
    definition: 'Estimación anual de la delincuencia total por cada 100.000 habitantes, incluidos los delitos que no se denuncian.',
    distinction: 'Refleja mejor la delincuencia real que los delitos registrados, que también cambian cuando varía el nivel de denuncia o detección.',
    unit: 'por 100.000 hab./año',
    period: 'Último mes completo (tasa anual)',
    source: 'Evaluación interna del Ministerio del Interior',
    factors: [
      'Cobertura policial, delitos resueltos y eficacia judicial.',
      'Situación económica y laboral (desempleo y condiciones sociales).',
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
    label: 'Delitos resueltos',
    shortLabel: 'Delitos resueltos',
    domain: 'interior',
    definition: 'Porcentaje de los delitos registrados que la policía consigue resolver tras investigarlos.',
    unit: '%',
    period: 'Último mes completo',
    source: 'Balances operativos de Interior',
    factors: [
      'Agentes disponibles frente al objetivo de plantilla.',
      `Influencia de las unidades de investigación: ${formatWeightList(CRIME_CLEARANCE_WEIGHTS)}, además de las unidades de estupefacientes y la confianza ciudadana.`,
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
      'Confianza en la policía y presencia en la calle.',
      'Malestar que pueden provocar los controles de identidad, la vigilancia o las restricciones públicas.',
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
      'Tensión derivada de controles de identidad, vigilancia, cámaras y restricciones de manifestación o Internet.',
      'Presencia policial en la calle y coordinación con Justicia.',
    ],
    timeframe: 'Mejora o se deteriora de forma progresiva mes a mes.',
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
    definition: 'Presencia y patrullaje policial disponibles en relación con las necesidades del país o de cada región (escala de 0 a 100).',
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
    definition: 'Número de policías activos en la actualidad, repartidos entre las regiones y unidades del ministerio.',
    unit: 'agentes',
    period: 'Último mes completo',
    source: 'Plantilla operativa del Ministerio del Interior',
    factors: [
      'Objetivo legal fijado en Objetivo de plantilla policial.',
      'Plazas disponibles en la academia, bajas de agentes, presupuesto y disponibilidad de aspirantes cualificados.',
    ],
    timeframe: 'La plantilla cambia de forma gradual a medida que se incorporan promociones nuevas y se producen bajas mensuales.',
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
    definition: 'Capacidad del sistema de emergencias para atender incendios, temporales y siniestros graves (escala de 0 a 100).',
    unit: '/100',
    period: 'Último mes completo',
    source: 'Red de emergencias del Ministerio del Interior',
    factors: [
      `Influencia de cada servicio de emergencia: ${formatWeightList(EMERGENCY_SERVICE_WEIGHTS)}, junto con la administración pública.`,
      `Instalaciones en servicio: ${EMERGENCY_FACILITY_WEIGHTS[0].label} (${EMERGENCY_FACILITY_WEIGHTS[0].share} %) y ${EMERGENCY_FACILITY_WEIGHTS[1].label} (${EMERGENCY_FACILITY_WEIGHTS[1].share} %), además de refuerzos territoriales.`,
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

/** Unidades y referencias que comparten los informes y los diagnósticos. Los valores vienen de cada registro. */
export const COMMUNICATION_CONCEPTS = {
  approval: ['Popularidad', '%', 'Apoyo al personaje del jugador según la opinión actual. Combina la situación del país, las organizaciones y las inquietudes ciudadanas.'],
  polling: ['Intención de voto', '%', 'Proporción estimada de voto del partido según el último sondeo. Sirve de referencia, pues el reparto de escaños se decide en las elecciones.'],
  concern: ['Preocupación', '/100', 'Importancia que la población concede a este asunto en el registro de opinión pública.'],
  satisfaction: ['Satisfacción', '/100', 'Valoración ciudadana de la respuesta en este asunto en el registro de opinión pública.'],
  projectedVotes: ['Apoyos previstos', 'votos', 'Estimación del expediente con la composición, posiciones y acuerdos vigentes. El pleno registra los votos efectivos.'],
  requiredVotes: ['Votos necesarios', 'votos', 'Umbral que fija el procedimiento aplicable según los escaños de la Cámara.'],
  ministerManagement: ['Capacidad de gestión', '%', 'Efectividad administrativa de la cartera. Depende de si hay titular y de sus aptitudes para el cargo.'],
  ministryFunding: ['Financiación ordinaria asignada', '%', 'Financiación general de la cartera comparada con su presupuesto ordinario de referencia. Los pagos efectivos se comprueban en Hacienda.'],
  fiscalBalance: ['Saldo de las cuentas públicas', 'mil M USD', 'Ingresos menos gastos del periodo. Un saldo negativo significa que el gasto supera a los ingresos.'],
  arrears: ['Pagos atrasados', 'mil M USD', 'Obligaciones vencidas aún pendientes en el registro de Hacienda.'],
  publicCash: ['Caja pública', 'mil M USD', 'Dinero disponible en Hacienda después de los cobros y pagos registrados.'],
  taxRate: ['Tipo general', '%', 'Porcentaje que establece la ley vigente sobre la base imponible. La recaudación efectiva se registra en Hacienda.'],
  importDependence: ['Dependencia de las importaciones', '%', 'Parte del suministro que procede de otros países en el balance de comercio.'],
  supplierShare: ['Cuota del proveedor principal', '%', 'Parte de las importaciones de este producto atribuida al proveedor principal en el balance comercial.'],
  tourismPressure: ['Saturación turística', '/100', 'Índice de presión sobre los servicios locales por la afluencia y la ocupación.'],
  valueAddedChange: ['Variación del valor añadido', '%', 'Cambio en lo que produce la empresa descontando lo que consume al producir, calculado a partir de sus cuentas.'],
  projectCompletion: ['Obra ejecutada', '%', 'Avance físico acumulado en el expediente de obra. Los pagos y el coste previsto figuran por separado.'],
  prisonOccupancy: ['Ocupación penitenciaria', '%', 'Personas recluidas en relación con las plazas físicas del último balance de Justicia. Puede superar el 100 %.'],
  judicialDelay: ['Espera estimada de la cola', 'días', 'Compara los asuntos pendientes al terminar el mes con el ritmo al que se resolvieron durante ese periodo. Cuando se vacía la cola, la espera estimada es de cero días. Cada expediente sigue sus propios plazos.'],
  health: ['Salud', '%', 'Estado de salud del personaje registrado en el reconocimiento. La evolución depende del descanso, la atención y la presión sostenida.'],
  stress: ['Estrés', '%', 'Estrés actual del personaje registrado al terminar el reconocimiento. Los cambios se reflejan en su ficha personal.'],
} as const;

export type CommunicationConceptId = keyof typeof COMMUNICATION_CONCEPTS;

export function communicationFact(concept: CommunicationConceptId, value: number, context?: string, label?: string) {
  const [name, unit, definition] = COMMUNICATION_CONCEPTS[concept];
  return { label: label ?? name, value, unit, explanation: context ? `${definition} ${context}` : definition };
}
