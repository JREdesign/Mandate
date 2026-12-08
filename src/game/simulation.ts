import {
  advanceCalendar,
  computeTargetDate,
  daysBetween,
  formatClockTime,
} from './calendar';
import {
  evolvePollingOverDays,
  normalizePartyShares,
  resolveGeneralElection,
} from './politics';
import { advanceCivicDay, plenaryOpen } from './legislation';
import { randomDraw } from './characters';
import { ISSUES, GROUP_BY_ID } from './civicData';
import { advanceConfidence } from './governance';
import { addNews } from './news';
import {
  CivicIssue,
  CivicState,
  GameState,
  Nation,
  SimulatedNewsEvent,
  TimeAdvanceStep,
  WorldEventCategory,
} from './types';

export const START_MINUTES_OF_DAY = 8 * 60; // 08:00
export const MINUTES_PER_DAY = 24 * 60; // 1440
export { MAX_NEWS_FEED_ITEMS } from './news';
export { formatClockTime } from './calendar';

export const EVENT_CATEGORY_LABELS: Record<WorldEventCategory, string> = {
  politica: 'Política',
  economia: 'Economía',
  diplomacia: 'Diplomacia',
  sociedad: 'Sociedad',
  seguridad: 'Seguridad',
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round1(value: number): number {
  return Number(value.toFixed(1));
}

export function computeFastForwardTarget(currentDate: string, step: TimeAdvanceStep): string {
  return computeTargetDate(currentDate, step);
}

/** Initial Day-1 national & international dispatches so the Noticias feed starts alive and grounded */
export function createOpeningNewsEvents(
  startDate: string,
  civic: CivicState,
  nations: Record<string, Nation>
): SimulatedNewsEvent[] {
  const national = domesticStory(civic, startDate);
  const world = internationalStory(civic.seed, nations, startDate);
  return [
    {
      id: `news-init-es-${startDate}`,
      date: startDate,
      time: '08:00',
      scope: 'nacional',
      category: national.category,
      headline: national.headline,
      summary: national.summary,
      nationId: '724',
      nationName: 'España',
      impacts: ['Primera agenda social'],
    },
    {
      id: `news-init-world-${startDate}`,
      date: startDate,
      time: '07:45',
      scope: 'mundial',
      category: world.category, headline: world.headline, summary: world.summary,
      nationId: world.nationId, nationName: nations[world.nationId].name,
      impacts: ['Apertura internacional'],
    },
  ];
}

interface NationalEventTemplate {
  issue?: CivicIssue;
  id: string;
  category: WorldEventCategory;
  headline: string;
  summary: string;
  stabilityDelta?: number;
  inflationDelta?: number;
  gdpGrowthDelta?: number;
  prestigeDelta?: number;
  technologyDelta?: number;
  popularityDelta?: number;
  rulingPollDelta?: number;
}

interface WorldEventTemplate {
  id: string;
  nationId: string;
  category: WorldEventCategory;
  headline: string;
  summary: string;
  targetStabilityDelta?: number;
  targetGdpGrowthDelta?: number;
  targetInflationDelta?: number;
  targetPrestigeDelta?: number;
  /** Optional spillover into Spain's macro indicators */
  spainInflationDelta?: number;
  spainGdpGrowthDelta?: number;
  spainPrestigeDelta?: number;
}

function domesticStory(civic: CivicState, date: string): NationalEventTemplate {
  const leaders = civic.contacts.filter(c => c.kind === 'social');
  const person = leaders[randomDraw(civic.seed, 'actor/' + date, leaders.length)];
  const group = GROUP_BY_ID[person.affiliationId];
  const topics = Object.keys(group.interests) as CivicIssue[];
  const issue = topics[randomDraw(civic.seed, 'asunto/' + date, topics.length)];
  const topic = ISSUES[issue].toLocaleLowerCase('es');
  const headlines = [`${group.name} solicita una audiencia sobre ${topic}`, `${person.name} abre el debate sobre ${topic}`, `${group.name} presenta sus propuestas sobre ${topic}`];
  return { id: 'sociedad-' + group.id, issue, category: 'sociedad', headline: headlines[randomDraw(civic.seed, 'gesto/' + date, headlines.length)],
    summary: `${person.name} traslada a Presidencia las prioridades de ${group.name}. El asunto vuelve a la agenda pública.` };
}

function internationalStory(seed: number, nations: Record<string, Nation>, date: string): WorldEventTemplate {
  const candidates = Object.values(nations).filter(n => n.id !== '724' && n.population >= 4 && n.gdp >= 40);
  const nation = candidates[randomDraw(seed, 'pais/' + date, candidates.length)];
  const stories = [
    { headline: `${nation.name} presenta nuevas previsiones de inversión`, summary: `En ${nation.capital}, los analistas revisan al alza las perspectivas de actividad del país.`, targetGdpGrowthDelta: .1 },
    { headline: `Repuntan los precios de importación en ${nation.name}`, summary: `Las empresas de ${nation.name} comunican un encarecimiento de sus suministros exteriores.`, targetInflationDelta: .15 },
    { headline: `${nation.name} amplía la cooperación comercial regional`, summary: `Una delegación en ${nation.capital} acuerda facilitar los intercambios con sus socios comerciales.`, targetPrestigeDelta: 1 },
    { headline: `Acuerdo salarial en ${nation.name}`, summary: `Sindicatos y empleadores cierran en ${nation.capital} una negociación sobre los salarios del próximo trimestre.`, targetStabilityDelta: 1 },
  ];
  return { ...stories[randomDraw(seed, 'actividad/' + date, stories.length)], id: 'exterior-' + nation.id, nationId: nation.id, category: 'economia' };
}

const NATIONAL_EVENT_TEMPLATES: NationalEventTemplate[] = [
  {
    id: 'es-turismo-record',
    category: 'economia',
    headline: 'El sector turístico y portuario marca un repunte de ingresos en España',
    summary:
      'Los datos adelantados del INE reflejan un alza de visitantes internacionales y mayor actividad en los puertos de Algeciras, Valencia y Barcelona.',
    gdpGrowthDelta: 0.2,
    popularityDelta: 1,
    rulingPollDelta: 0.3,
  },
  {
    id: 'es-renovables-grid',
    issue: 'energia',
    category: 'economia',
    headline: 'La generación solar y eólica cubre máximos de demanda eléctrica',
    summary:
      'La entrada en servicio de nuevos parques fotovoltaicos y almacenamiento reduce la factura mayorista y alivia los costes industriales.',
    inflationDelta: -0.2,
    technologyDelta: 1,
    popularityDelta: 1,
  },
  {
    id: 'es-ipc-alimentos',
    issue: 'vivienda',
    category: 'sociedad',
    headline: 'Presión en la cesta de la compra y el alquiler en grandes áreas urbanas',
    summary:
      'Las asociaciones de consumidores reclaman nuevas medidas frente al encarecimiento residencial en Madrid, Barcelona, Málaga y Palma.',
    inflationDelta: 0.2,
    stabilityDelta: -1,
    popularityDelta: -1,
    rulingPollDelta: -0.4,
  },
  {
    id: 'es-acuerdo-social',
    issue: 'empleo',
    category: 'sociedad',
    headline: 'Patronal y sindicatos acercan posturas sobre formación y empleo',
    summary:
      'La mesa de diálogo social desbloquea convenios clave en industria y servicios, reduciendo la conflictividad laboral prevista.',
    stabilityDelta: 1,
    popularityDelta: 1,
    rulingPollDelta: 0.25,
  },
  {
    id: 'es-debate-congreso',
    category: 'politica',
    headline: 'Intenso debate de control al Gobierno en el Congreso de los Diputados',
    summary:
      'Los grupos de la oposición endurecen sus preguntas sobre ejecución presupuestaria mientras los socios parlamentarios exigen avances en la agenda territorial.',
    stabilityDelta: -1,
    popularityDelta: -1,
    rulingPollDelta: -0.35,
  },
  {
    id: 'es-corredor-mediterraneo',
    category: 'economia',
    headline: 'Avanza la licitación de tramos estratégicos del Corredor Mediterráneo',
    summary:
      'Las cámaras de comercio valoran positivamente la aceleración de obras ferroviarias de mercancías hacia la frontera francesa.',
    gdpGrowthDelta: 0.1,
    prestigeDelta: 1,
    popularityDelta: 1,
  },
  {
    id: 'es-sequia-cuencas',
    category: 'sociedad',
    headline: 'Alerta hídrica en las cuencas del sur y levante preocupa al sector agrario',
    summary:
      'Las organizaciones agrarias solicitan planes de modernización de regadíos y apoyo ante el descenso de las reservas embalsadas.',
    stabilityDelta: -1,
    inflationDelta: 0.1,
    popularityDelta: -1,
  },
  {
    id: 'es-hub-semiconductores',
    category: 'economia',
    headline: 'Consorcio europeo anuncia inversión en fotónica y microchips en España',
    summary:
      'Centros de investigación y universidades españolas captan financiación comunitaria para laboratorios de diseño de chips.',
    technologyDelta: 1,
    gdpGrowthDelta: 0.1,
    prestigeDelta: 1,
  },
  {
    id: 'es-deuda-prima',
    issue: 'fiscalidad',
    category: 'economia',
    headline: 'El Tesoro coloca bonos con demanda sólida y prima de riesgo contenida',
    summary:
      'Los mercados internacionales mantienen la confianza en la solvencia financiera española pese a la volatilidad europea.',
    stabilityDelta: 1,
    prestigeDelta: 1,
  },
  {
    id: 'es-huelga-transporte',
    issue: 'empleo',
    category: 'sociedad',
    headline: 'Paros parciales en el transporte y logística generan retrasos regionales',
    summary:
      'Sindicatos del sector reclaman mejoras salariales y garantías de costes operativos ante las fluctuaciones del combustible.',
    stabilityDelta: -2,
    gdpGrowthDelta: -0.1,
    popularityDelta: -1,
    rulingPollDelta: -0.3,
  },
  {
    id: 'es-cumbre-iberoamericana',
    category: 'diplomacia',
    headline: 'España impulsa una agenda de inversión y energía con América Latina',
    summary:
      'Madrid refuerza su papel como puente económico entre la Unión Europea y las principales economías iberoamericanas.',
    prestigeDelta: 1,
    popularityDelta: 1,
    rulingPollDelta: 0.2,
  },
  {
    id: 'es-ceuta-melilla-frontera',
    category: 'seguridad',
    headline: 'Refuerzo de cooperación aduanera y vigilancia en Ceuta, Melilla y el Estrecho',
    summary:
      'El Ministerio del Interior coordina medios de control marítimo y protocolos fronterizos con socios europeos y magrebíes.',
    stabilityDelta: 1,
    prestigeDelta: 1,
  },
  {
    id: 'es-exportaciones-auto',
    category: 'economia',
    headline: 'Las plantas españolas aumentan la exportación de vehículos eléctricos',
    summary:
      'El ajuste de líneas de montaje en Zaragoza, Martorell, Vigo y Almussafes consolida la cuota industrial española en Europa.',
    gdpGrowthDelta: 0.2,
    technologyDelta: 1,
    rulingPollDelta: 0.25,
  },
  {
    id: 'es-barometro-cis',
    category: 'politica',
    headline: 'Un nuevo barómetro electoral refleja un electorado altamente polarizado',
    summary:
      'El sondeo mensual señala ligeros trasvases entre bloques y mantiene abierta la aritmética de futuras mayorías parlamentarias.',
    rulingPollDelta: -0.15,
  },
];

const WORLD_EVENT_TEMPLATES: WorldEventTemplate[] = [
  {
    id: 'w-bce-tipos',
    nationId: '276',
    category: 'economia',
    headline: 'El Banco Central Europeo revisa su orientación monetaria en Fráncfort',
    summary:
      'La autoridad monetaria vigila la evolución de los precios de los servicios en la eurozona y modula el ritmo de liquidez.',
    targetInflationDelta: -0.2,
    spainInflationDelta: -0.1,
  },
  {
    id: 'w-eeuu-aranceles',
    nationId: '840',
    category: 'economia',
    headline: 'Estados Unidos plantea nuevos ajustes arancelarios en tecnología e industria',
    summary:
      'Washington endurece condiciones comerciales para proteger manufacturas estratégicas, generando cautela en las bolsas europeas y asiáticas.',
    targetGdpGrowthDelta: 0.1,
    targetInflationDelta: 0.2,
    spainInflationDelta: 0.1,
    spainGdpGrowthDelta: -0.1,
  },
  {
    id: 'w-china-estimulo',
    nationId: '156',
    category: 'economia',
    headline: 'Pekín activa un paquete de estímulo industrial y consumo interno',
    summary:
      'El Consejo de Estado chino amplía líneas de crédito para manufactura avanzada e infraestructuras verdes con impacto en las materias primas.',
    targetGdpGrowthDelta: 0.3,
    targetStabilityDelta: 1,
    spainGdpGrowthDelta: 0.1,
  },
  {
    id: 'w-francia-reforma',
    nationId: '250',
    category: 'politica',
    headline: 'Debate fiscal y protestas sectoriales tensan la agenda en Francia',
    summary:
      'La Asamblea Nacional francesa negocia enmiendas presupuestarias mientras los sindicatos convocan movilizaciones en París y Lyon.',
    targetStabilityDelta: -2,
  },
  {
    id: 'w-marruecos-hidrogeno',
    nationId: '504',
    category: 'diplomacia',
    headline: 'Marruecos amplía proyectos portuarios y energéticos hacia Europa',
    summary:
      'Rabat firma acuerdos de interconexión logística y energías limpias en el eje Tánger-Med con empresas europeas.',
    targetGdpGrowthDelta: 0.2,
    targetPrestigeDelta: 1,
    spainPrestigeDelta: 1,
  },
  {
    id: 'w-opep-crudo',
    nationId: '682',
    category: 'economia',
    headline: 'Arabia Saudita y productores energéticos ajustan cuotas de exportación',
    summary:
      'La decisión de Riad introduce volatilidad moderada en el precio del barril y presiona los fletes energéticos hacia Europa.',
    targetGdpGrowthDelta: 0.2,
    spainInflationDelta: 0.2,
  },
  {
    id: 'w-brasil-mercosur',
    nationId: '076',
    category: 'diplomacia',
    headline: 'Brasil impulsa rondas técnicas para dinamizar el comercio UE-Mercosur',
    summary:
      'Brasilia coordina con capitales europeas nuevos capítulos agroindustriales y de transición energética.',
    targetPrestigeDelta: 1,
    targetGdpGrowthDelta: 0.2,
    spainGdpGrowthDelta: 0.1,
  },
  {
    id: 'w-uk-finanzas',
    nationId: '826',
    category: 'diplomacia',
    headline: 'Reino Unido negocia acuerdos de movilidad y servicios con la Unión Europea',
    summary:
      'Londres y Bruselas buscan fórmulas pragmáticas para facilitar el intercambio comercial, aéreo y financiero bilateral.',
    targetPrestigeDelta: 1,
    targetStabilityDelta: 1,
  },
  {
    id: 'w-india-tech',
    nationId: '356',
    category: 'economia',
    headline: 'India supera previsiones de crecimiento en servicios digitales y espacio',
    summary:
      'Nueva Delhi consolida polos tecnológicos en Bangalore y Hyderabad, atrayendo capital internacional.',
    targetGdpGrowthDelta: 0.3,
    targetPrestigeDelta: 1,
  },
  {
    id: 'w-italia-mediterraneo',
    nationId: '380',
    category: 'diplomacia',
    headline: 'Italia convoca una reunión ministerial sobre energía en el Mediterráneo',
    summary:
      'Roma promueve corredores de gas, electricidad y cableado submarino junto a socios del sur de Europa y el norte de África.',
    targetPrestigeDelta: 1,
    spainPrestigeDelta: 1,
  },
  {
    id: 'w-polonia-defensa',
    nationId: '616',
    category: 'seguridad',
    headline: 'Polonia refuerza su presupuesto de defensa e infraestructura oriental',
    summary:
      'Varsovia acelera programas de modernización militar e interoperabilidad logística dentro de la OTAN.',
    targetStabilityDelta: 1,
    targetPrestigeDelta: 1,
  },
  {
    id: 'w-japon-robotica',
    nationId: '392',
    category: 'economia',
    headline: 'Japón lanza un consorcio estatal de robótica industrial e IA',
    summary:
      'Tokio respalda a sus grandes fabricantes tecnológicos para contrarrestar el envejecimiento demográfico y elevar la productividad.',
    targetGdpGrowthDelta: 0.2,
  },
  {
    id: 'w-argelia-gas',
    nationId: '012',
    category: 'economia',
    headline: 'Argelia garantiza el suministro estable de gas hacia el sur de Europa',
    summary:
      'Argel actualiza contratos de suministro por gasoducto y buques metaneros, dando previsibilidad al mercado energético ibérico.',
    targetGdpGrowthDelta: 0.2,
    spainInflationDelta: -0.1,
  },
  {
    id: 'w-mexico-industria',
    nationId: '484',
    category: 'economia',
    headline: 'México capta nueva inversión manufacturera y corredores logísticos',
    summary:
      'El auge industrial en el norte mexicano fortalece los intercambios con firmas españolas de ingeniería y banca.',
    targetGdpGrowthDelta: 0.2,
    targetStabilityDelta: 1,
  },
  {
    id: 'w-mar-rojo-rutas',
    nationId: '818',
    category: 'seguridad',
    headline: 'Tensiones en rutas marítimas encarecen los seguros de transporte',
    summary:
      'Las navieras desvían parte del tráfico comercial en torno a Suez y el mar Rojo, afectando los plazos de entrega globales.',
    targetStabilityDelta: -1,
    spainInflationDelta: 0.1,
  },
  {
    id: 'w-portugal-iberico',
    nationId: '620',
    category: 'diplomacia',
    headline: 'Cumbre Ibérica: Portugal y España amplían proyectos ferroviarios transfronterizos',
    summary:
      'Lisboa y Madrid coordinan prioridades de alta velocidad y redes eléctricas compartidas ante los fondos europeos.',
    targetStabilityDelta: 1,
    targetPrestigeDelta: 1,
    spainPrestigeDelta: 1,
  },
];

function formatDeltaImpact(label: string, delta: number, suffix = ''): string {
  const sign = delta > 0 ? '+' : '';
  const formatted = Number.isInteger(delta) ? String(delta) : delta.toFixed(1);
  return `${label} ${sign}${formatted}${suffix}`;
}

function applyNationDeltas(
  nation: Nation,
  deltas: {
    stability?: number;
    inflation?: number;
    gdpGrowth?: number;
    prestige?: number;
    technology?: number;
  }
): Nation {
  return {
    ...nation,
    stability: clamp(Math.round(nation.stability + (deltas.stability ?? 0)), 15, 98),
    inflation: round1(clamp(nation.inflation + (deltas.inflation ?? 0), 0.2, 24.0)),
    gdpGrowth: round1(clamp(nation.gdpGrowth + (deltas.gdpGrowth ?? 0), -6.0, 10.0)),
    prestige: clamp(Math.round(nation.prestige + (deltas.prestige ?? 0)), 15, 99),
    technology: clamp(Math.round(nation.technology + (deltas.technology ?? 0)), 20, 99),
  };
}

export interface DaySimulationResult {
  nextState: GameState;
  hitBlockingEvent: boolean;
  hitElection: boolean;
  generatedEvents: SimulatedNewsEvent[];
}

/**
 * Simulates exactly 1 real Gregorian calendar day:
 * - Advances calendar and checks pending scheduled meetings, votes, and election dates
 * - Applies gentle daily economic/macro drift to Spain and major world nations
 * - Deterministically simulates National (Spain) and World (International) events with real bounded effects
 * - Evolves Spanish polling and leader popularity smoothly
 */
export function simulateSingleDayStep(state: GameState): DaySimulationResult {
  if (plenaryOpen(state)) return { nextState: state, hitBlockingEvent: true, hitElection: false, generatedEvents: [] };
  const effectiveAgenda = [...state.agenda];
  const scheduledElectionDate =
    state.politics.calledElectionDate ?? state.politics.nextScheduledElectionDate;

  const alreadyHasElectionEvent = effectiveAgenda.some(
    (ev) => ev.status === 'pending' && ev.kind === 'elecciones' && ev.date === scheduledElectionDate
  );

  if (!alreadyHasElectionEvent && daysBetween(state.currentDate, scheduledElectionDate) > 0) {
    effectiveAgenda.push({
      id: `elec-ord-${scheduledElectionDate}`,
      date: scheduledElectionDate,
      title: 'Elecciones Generales al Congreso de los Diputados',
      kind: 'elecciones',
      notes: 'Renovación ordinaria de las Cortes (350 escaños · Ley D’Hondt).',
      pauseOnReach: true,
      status: 'pending',
      linkedEntityId: 'elecciones-generales',
    });
  }

  const cal = advanceCalendar(state.currentDate, 'day', effectiveAgenda);
  const newDate = cal.newDate;
  const nextDayCount = state.dayCount + cal.daysAdvanced;

  let nextNations = state.nations;
  const spainBase = state.nations[state.playerNationId];
  let nextSpain = spainBase;
  let nextPolitics = state.politics;
  let nextPopularity = state.leader.popularity;
  const generatedEvents: SimulatedNewsEvent[] = [];
  let newsIssue: CivicIssue | undefined;

  // Subtle daily compounding of Spain's GDP based on annualized gdpGrowth
  if (nextSpain) {
    const dailyFactor = 1 + nextSpain.gdpGrowth / 100 / 365;
    nextSpain = {
      ...nextSpain,
      gdp: round1(clamp(nextSpain.gdp * dailyFactor, 100, 50_000)),
    };
  }

  // Deterministic event checks (calibrated: ~1 national event every ~4 days, ~1 world event every ~3-4 days)
  const draw = (key: string, count: number) => randomDraw(state.civic.seed, `${state.scenarioId}/${newDate}/${key}`, count);
  const natRoll = draw('nacional', 100);
  const worldRoll = draw('mundial', 100);
  const recentIds = new Set(state.newsFeed.slice(0, 12).map((item) => item.headline));

  // 1) National (Spain) simulated event
  if (nextSpain && natRoll < 26) {
    const startIdx = draw('noticia-nacional', NATIONAL_EVENT_TEMPLATES.length);
    let tpl = NATIONAL_EVENT_TEMPLATES[startIdx];
    for (let offset = 0; offset < NATIONAL_EVENT_TEMPLATES.length; offset++) {
      const candidate = NATIONAL_EVENT_TEMPLATES[(startIdx + offset) % NATIONAL_EVENT_TEMPLATES.length];
      if (!recentIds.has(candidate.headline)) {
        tpl = candidate;
        break;
      }
    }

    const local = domesticStory(state.civic, newDate);
    if (draw('actualidad-social', 100) < 50 && !recentIds.has(local.headline)) tpl = local;
    const impacts: string[] = [];
    newsIssue = tpl.issue;
    nextSpain = applyNationDeltas(nextSpain, {
      stability: tpl.stabilityDelta,
      inflation: tpl.inflationDelta,
      gdpGrowth: tpl.gdpGrowthDelta,
      prestige: tpl.prestigeDelta,
      technology: tpl.technologyDelta,
    });

    if (tpl.stabilityDelta) impacts.push(formatDeltaImpact('Estabilidad', tpl.stabilityDelta));
    if (tpl.inflationDelta) impacts.push(formatDeltaImpact('Inflación', tpl.inflationDelta, '%'));
    if (tpl.gdpGrowthDelta) impacts.push(formatDeltaImpact('Crec. PIB', tpl.gdpGrowthDelta, '%'));
    if (tpl.technologyDelta) impacts.push(formatDeltaImpact('Tecnología', tpl.technologyDelta));
    if (tpl.prestigeDelta) impacts.push(formatDeltaImpact('Prestigio', tpl.prestigeDelta));
    if (tpl.popularityDelta) {
      nextPopularity = clamp(Math.round(nextPopularity + tpl.popularityDelta), 14, 88);
      impacts.push(formatDeltaImpact('Popularidad', tpl.popularityDelta, '%'));
    }
    if (tpl.rulingPollDelta) {
      const adjusted = nextPolitics.parties.map((p) => {
        if (p.id === nextPolitics.rulingPartyId) {
          return { ...p, pollingShare: Math.max(4, p.pollingShare + tpl.rulingPollDelta!) };
        }
        if (p.id === 'pp' && p.id !== nextPolitics.rulingPartyId) {
          return { ...p, pollingShare: Math.max(4, p.pollingShare - tpl.rulingPollDelta! * 0.6) };
        }
        return p;
      });
      nextPolitics = {
        ...nextPolitics,
        parties: normalizePartyShares(adjusted),
      };
    }

    const hour = 9 + draw('hora-nacional', 10);
    const min = draw('minuto-nacional', 4) * 15;
    generatedEvents.push({
      id: `news-${newDate}-${tpl.id}-${nextDayCount}`,
      date: newDate,
      time: formatClockTime(hour * 60 + min),
      scope: 'nacional',
      category: tpl.category,
      headline: tpl.headline,
      summary: tpl.summary,
      nationId: nextSpain.id,
      nationName: nextSpain.name,
      impacts: impacts.length > 0 ? impacts : ['Actualidad parlamentaria'],
    });
  }

  // 2) World (International) simulated event
  if (worldRoll < 28) {
    const startIdx = draw('noticia-mundial', WORLD_EVENT_TEMPLATES.length);
    let tpl = WORLD_EVENT_TEMPLATES[startIdx];
    for (let offset = 0; offset < WORLD_EVENT_TEMPLATES.length; offset++) {
      const candidate = WORLD_EVENT_TEMPLATES[(startIdx + offset) % WORLD_EVENT_TEMPLATES.length];
      if (!recentIds.has(candidate.headline)) {
        tpl = candidate;
        break;
      }
    }

    const world = internationalStory(state.civic.seed, state.nations, newDate);
    if (draw('actualidad-internacional', 100) < 60 && !recentIds.has(world.headline)) tpl = world;
    const targetNation = state.nations[tpl.nationId];
    if (targetNation) {
      const updatedTarget = applyNationDeltas(targetNation, {
        stability: tpl.targetStabilityDelta,
        inflation: tpl.targetInflationDelta,
        gdpGrowth: tpl.targetGdpGrowthDelta,
        prestige: tpl.targetPrestigeDelta,
      });

      if (nextNations === state.nations) {
        nextNations = { ...state.nations };
      }
      nextNations[updatedTarget.id] = updatedTarget;

      const impacts: string[] = [];
      if (nextSpain && (tpl.spainInflationDelta || tpl.spainGdpGrowthDelta || tpl.spainPrestigeDelta)) {
        nextSpain = applyNationDeltas(nextSpain, {
          inflation: tpl.spainInflationDelta,
          gdpGrowth: tpl.spainGdpGrowthDelta,
          prestige: tpl.spainPrestigeDelta,
        });
        if (tpl.spainInflationDelta) {
          impacts.push(formatDeltaImpact('España · Inflación', tpl.spainInflationDelta, '%'));
        }
        if (tpl.spainGdpGrowthDelta) {
          impacts.push(formatDeltaImpact('España · PIB', tpl.spainGdpGrowthDelta, '%'));
        }
        if (tpl.spainPrestigeDelta) {
          impacts.push(formatDeltaImpact('España · Prestigio', tpl.spainPrestigeDelta));
        }
      } else {
        if (tpl.targetStabilityDelta) {
          impacts.push(formatDeltaImpact(`${updatedTarget.name} · Estabilidad`, tpl.targetStabilityDelta));
        }
        if (tpl.targetGdpGrowthDelta) {
          impacts.push(formatDeltaImpact(`${updatedTarget.name} · PIB`, tpl.targetGdpGrowthDelta, '%'));
        }
        if (tpl.targetPrestigeDelta) {
          impacts.push(formatDeltaImpact(`${updatedTarget.name} · Prestigio`, tpl.targetPrestigeDelta));
        }
      }

      const hour = 10 + draw('hora-mundial', 11);
      const min = draw('minuto-mundial', 4) * 15;
      generatedEvents.push({
        id: `news-${newDate}-${tpl.id}-${nextDayCount}`,
        date: newDate,
        time: formatClockTime(hour * 60 + min),
        scope: 'mundial',
        category: tpl.category,
        headline: tpl.headline,
        summary: tpl.summary,
        nationId: updatedTarget.id,
        nationName: updatedTarget.name,
        impacts: impacts.length > 0 ? impacts : [`Contexto ${updatedTarget.bloc}`],
      });
    }
  }

  if (nextSpain && nextSpain !== spainBase) {
    if (nextNations === state.nations) {
      nextNations = { ...state.nations };
    }
    nextNations[nextSpain.id] = nextSpain;
  }

  // Smooth daily evolution of voting intention & leader popularity
  if (nextSpain) {
    const evolved = evolvePollingOverDays(
      nextPolitics,
      nextSpain,
      nextPopularity,
      cal.daysAdvanced,
      newDate
    );
    nextPolitics = evolved.politics;
    nextPopularity = evolved.popularity;
  }

  const hitElection = cal.triggeredEvents.some((ev) => ev.kind === 'elecciones');
  if (hitElection) {
    const wasEarly = state.politics.calledElectionDate === newDate;
    nextPolitics = resolveGeneralElection(nextPolitics, newDate, wasEarly);
    const winner = nextPolitics.parties.find((p) => p.id === nextPolitics.lastElection.winningPartyId);
    generatedEvents.unshift({
      id: `news-election-${newDate}-${nextPolitics.legislatureNumber}`,
      date: newDate,
      time: '21:30',
      scope: 'nacional',
      category: 'politica',
      headline: `Resultados electorales: ${winner?.acronym ?? 'Congreso'} lidera con ${winner?.seats ?? 0} escaños`,
      summary: `Con una participación del ${nextPolitics.lastElection.turnoutPct.toFixed(1)}%, queda constituida la ${nextPolitics.legislatureNumber}.ª Legislatura del Congreso de los Diputados.`,
      nationId: '724',
      nationName: 'España',
      impacts: [`Participación ${nextPolitics.lastElection.turnoutPct.toFixed(1)}%`, 'Nueva investidura'],
    });
  }

  const cleanedAgenda = cal.updatedAgenda.filter(
    (ev) => !(ev.id.startsWith('elec-ord-') && ev.status === 'pending')
  );

  const nonElectionTriggered = hitElection
    ? cal.triggeredEvents.filter((ev) => ev.kind !== 'elecciones')
    : cal.triggeredEvents;

  const hitBlockingEvent =
    hitElection || cal.triggeredEvents.some((ev) => ev.pauseOnReach);

  const confidence = advanceConfidence({
    ...state,
    currentDate: newDate,
    dayCount: nextDayCount,
    leader: { ...state.leader, popularity: nextPopularity },
    politics: nextPolitics,
    nations: nextNations,
    agenda: cleanedAgenda,
    dueEventsToday: nonElectionTriggered.length > 0 ? nonElectionTriggered : state.dueEventsToday,
    stoppedEarlyForEvent: hitBlockingEvent && nonElectionTriggered.length > 0,
  });
  const day = advanceCivicDay(confidence.state, cal.triggeredEvents, newsIssue);
  // Keep the election result at the head of the bulletin when a personnel change falls on polling day.
  generatedEvents.splice(hitElection ? 1 : 0, 0, ...confidence.news, ...day.news);
  return {
    nextState: addNews(day.state, generatedEvents),
    hitBlockingEvent: hitBlockingEvent || plenaryOpen(day.state),
    hitElection,
    generatedEvents,
  };
}

export interface RealTimeTickResult {
  nextState: GameState;
  daysCrossed: number;
  shouldPause: boolean;
  hitElection: boolean;
  generatedEvents: SimulatedNewsEvent[];
}

/**
 * Advances the continuous Geopolitical Simulator-style clock by deltaMinutes.
 * Crosses midnight cleanly day-by-day, simulating national & world events and
 * auto-pausing whenever a blocking agenda appointment or General Election arrives.
 */
export function advanceRealTimeMinutes(
  state: GameState,
  deltaMinutes: number
): RealTimeTickResult {
  if (deltaMinutes <= 0 || plenaryOpen(state)) {
    return {
      nextState: state,
      daysCrossed: 0,
      shouldPause: plenaryOpen(state),
      hitElection: false,
      generatedEvents: [],
    };
  }

  let current = state;
  let totalMinutes = current.minutesOfDay + deltaMinutes;
  let daysCrossed = 0;
  let shouldPause = false;
  let hitElection = false;
  const allGenerated: SimulatedNewsEvent[] = [];

  while (totalMinutes >= MINUTES_PER_DAY) {
    totalMinutes -= MINUTES_PER_DAY;
    const dayRes = simulateSingleDayStep(current);
    current = dayRes.nextState;
    daysCrossed += 1;
    if (dayRes.generatedEvents.length > 0) {
      allGenerated.push(...dayRes.generatedEvents);
    }
    if (dayRes.hitBlockingEvent) {
      shouldPause = true;
      hitElection = dayRes.hitElection;
      // Snap cleanly to 09:00 on the day of the scheduled appointment or election
      totalMinutes = 9 * 60;
      break;
    }
  }

  return {
    nextState: {
      ...current,
      minutesOfDay: Math.floor(totalMinutes),
    },
    daysCrossed,
    shouldPause,
    hitElection,
    generatedEvents: allGenerated,
  };
}

export interface FastForwardTickResult {
  nextState: GameState;
  reachedTarget: boolean;
  shouldPause: boolean;
  hitElection: boolean;
  generatedEvents: SimulatedNewsEvent[];
}

/**
 * Advances one animated frame of a D (+1 día), S (+1 semana), or M (+1 mes) fast-forward.
 * Never teleports instantaneously; smoothly rolls hours (for 'day') or days (for 'week'/'month')
 * and stops automatically upon reaching targetDate or any blocking agenda/election date.
 */
export function advanceFastForwardTick(
  state: GameState,
  targetDate: string,
  stepKind: TimeAdvanceStep
): FastForwardTickResult {
  const remainingDays = daysBetween(state.currentDate, targetDate);
  if (plenaryOpen(state)) return { nextState: state, reachedTarget: true, shouldPause: true, hitElection: false, generatedEvents: [] };
  if (remainingDays <= 0) {
    return {
      nextState: state,
      reachedTarget: true,
      shouldPause: false,
      hitElection: false,
      generatedEvents: [],
    };
  }

  if (stepKind === 'day' && remainingDays === 1) {
    // Sweep smoothly across 4-hour increments until crossing into targetDate at 08:00
    const nextMinutes = state.minutesOfDay + 240;
    if (nextMinutes < MINUTES_PER_DAY) {
      return {
        nextState: {
          ...state,
          minutesOfDay: nextMinutes,
        },
        reachedTarget: false,
        shouldPause: false,
        hitElection: false,
        generatedEvents: [],
      };
    }

    const dayRes = simulateSingleDayStep(state);
    return {
      nextState: {
        ...dayRes.nextState,
        minutesOfDay: dayRes.hitBlockingEvent ? 9 * 60 : START_MINUTES_OF_DAY,
      },
      reachedTarget: true,
      shouldPause: dayRes.hitBlockingEvent,
      hitElection: dayRes.hitElection,
      generatedEvents: dayRes.generatedEvents,
    };
  }

  // Week / Month fast-forward: simulate 1 full calendar day per animated tick
  const dayRes = simulateSingleDayStep(state);
  const reached =
    dayRes.hitBlockingEvent || daysBetween(dayRes.nextState.currentDate, targetDate) <= 0;

  return {
    nextState: {
      ...dayRes.nextState,
      minutesOfDay: dayRes.hitBlockingEvent
        ? 9 * 60
        : reached
        ? START_MINUTES_OF_DAY
        : 12 * 60 + ((dayRes.nextState.dayCount * 3) % 6) * 30,
      stoppedEarlyForEvent:
        dayRes.hitBlockingEvent &&
        daysBetween(dayRes.nextState.currentDate, targetDate) > 0 &&
        dayRes.nextState.dueEventsToday.length > 0,
    },
    reachedTarget: reached,
    shouldPause: dayRes.hitBlockingEvent,
    hitElection: dayRes.hitElection,
    generatedEvents: dayRes.generatedEvents,
  };
}
