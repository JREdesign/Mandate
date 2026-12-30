import { drawIncident } from './exchange/events';
import { tradeSanctionExpiryNews } from './exchange/policy';
import { MEETING_SLOTS, nextAppointment } from './appointments';
import {
  advanceCalendar,
  computeTargetDate,
  daysBetween,
  MINUTES_PER_DAY,
} from './calendar';
import { formatSpanishInteger } from './concepts';
import {
  evolvePollingOverDays,
  normalizePartyShares,
  resolveGeneralElection,
} from './politics';
import { advanceCivicDay, closeParliamentaryBusiness, plenaryOpen } from './legislation';
import { randomDraw } from './characters';
import { ISSUES } from './civicData';
import { organizationById } from './organizations';
import { advanceConfidence } from './governance';
import { canActPublicly, currentGovernment, eligibleElectionParties, partyRecognized } from './constitution/rules';
import { applyElectionGovernment } from './constitution/transitions';
import type { Provisions } from './constitution/catalog';
import { addNews, newsNationImpacts } from './news';
import { applyIssueChanges } from './opinions';
import { resolveRepercussions, scheduleRepercussion } from './repercussions';
import { advancePrivateMessages } from './privateMessages';
import { advanceInitiatives } from './initiatives';
import { advanceInterlocution } from './interlocution';
import type { TransportGeography } from './transportGeography';
import { expireTemporaryRecords } from './retention';
import { foreignExecutive } from './foreignLeaders';
import { addDemandImpulse } from './economy/model';
import { advanceJudicialCases } from './justice/cases/model';
import { pendingCriticalNotice, queueCriticalNotice } from './interruptions';
import { advancePersonalActivities, interruptPersonalTime } from './wellbeing/activities';
import { simulatedMinute } from './wellbeing/saturation';
import { recordPoliticalPressure } from './wellbeing/model';
import { advancePersonalWellbeing } from './wellbeing/pressure';
import { reportEconomy } from './economy/reporting';
import { reportResources } from './resources/reporting';
import type { EconomicSector } from './economy/types';
import { signedPoints } from './policies';
import {
  CivicIssue,
  CivicState,
  GameState,
  Nation,
  NewsEditorialDetail,
  NewsReference,
  SimulatedNewsEvent,
  TimeAdvanceStep,
  WorldEventCategory,
} from './types';

export const START_MINUTES_OF_DAY = 8 * 60; // 08:00
export { formatClockTime, MINUTES_PER_DAY } from './calendar';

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

function internationalParticipants(civic: CivicState, nation: Nation, story: WorldEventTemplate) {
  const references: NewsReference[] = [{ kind: 'nation', id: nation.id }];
  const leader = foreignExecutive(civic, nation.id);
  const summary = story.category === 'diplomacia' && leader
    ? `${story.summary} La ficha de ${nation.name} identifica a ${leader.person.name} como interlocutor ejecutivo.`
    : story.summary;
  if (summary !== story.summary && leader) references.push({ kind: 'person', id: leader.person.id });
  return {
    summary, references,
    editorial: { ...story.editorial, lead: story.editorial?.lead ?? story.summary, protagonistId: null },
  };
}

/** Initial Day-1 national & international dispatches so the Noticias feed starts alive and grounded */
export function createOpeningNewsEvents(
  startDate: string,
  civic: CivicState,
  nations: Record<string, Nation>, playerNationId: string
): SimulatedNewsEvent[] {
  const national = domesticStory(civic, startDate);
  const world = internationalStory(civic.seed, nations, startDate,playerNationId);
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
      impacts: [],
      references: national.references,
      editorial: national.editorial,
    },
    {
      id: `news-init-world-${startDate}`,
      date: startDate,
      time: '07:45',
      scope: 'mundial',
      category: world.category, headline: world.headline,
      nationId: world.nationId, nationName: nations[world.nationId].name,
      impacts: [],
      ...internationalParticipants(civic, nations[world.nationId], world),
    },
  ];
}

interface NationalEventTemplate {
  issue?: CivicIssue;
  attention?: number;
  references?: NewsReference[];
  id: string;
  category: WorldEventCategory;
  headline: string;
  summary: string;
  editorial?: NewsEditorialDetail;
  stabilityDelta?: number;
  inflationDelta?: number;
  gdpGrowthDelta?: number;
  prestigeDelta?: number;
  technologyDelta?: number;
  rulingPollDelta?: number;
}

interface WorldEventTemplate {
  id: string;
  nationId: string;
  category: WorldEventCategory;
  headline: string;
  summary: string;
  editorial?: NewsEditorialDetail;
  targetStabilityDelta?: number;
  targetGdpGrowthDelta?: number;
  targetInflationDelta?: number;
  targetPrestigeDelta?: number;
  /** Optional spillover into Spain's macro indicators */
  spainInflationDelta?: number;
  spainGdpGrowthDelta?: number;
  spainPrestigeDelta?: number;
}

function domesticStory(civic: CivicState, date: string, provisions?: Provisions): NationalEventTemplate {
  const voices = civic.contacts.filter(c => c.kind === 'social'
    ? !provisions || canActPublicly(provisions, organizationById(civic, c.affiliationId)?.category ?? 'asociacion')
    : c.kind === 'personalidad' && c.postId && !c.nationId && c.publicProfile?.interests.length);
  if (!voices.length) return NATIONAL_EVENT_TEMPLATES[0];
  const person = voices[randomDraw(civic.seed, 'actor/' + date, voices.length)];
  const group = person.kind === 'social' ? organizationById(civic, person.affiliationId) : undefined;
  const topics = group ? Object.keys(group.interests) as CivicIssue[] : person.publicProfile!.interests;
  const issue = topics[randomDraw(civic.seed, 'asunto/' + date, topics.length)];
  const topic = ISSUES[issue].toLocaleLowerCase('es');
  const voice = group?.name ?? person.name;
  const headlines = [`${voice} pide debatir sobre ${topic}`, `${person.name} interviene en el debate sobre ${topic}`, `${voice} sitúa ${topic} en el debate público`, `${person.name} reclama atención para ${topic}`, `${voice} abre una ronda de debate sobre ${topic}`, `${topic} centra la intervención de ${person.name}`.replace(/^./, c=>c.toUpperCase())];
  const references: NewsReference[] = [{ kind: 'person', id: person.id }, { kind: 'issue', id: issue }];
  if (group) references.push({ kind: 'organization', id: group.id });
  return {
    id: 'sociedad-' + (group?.id ?? person.id), issue, category: 'sociedad', references,
    headline: headlines[randomDraw(civic.seed, 'gesto/' + date, headlines.length)],
    summary: `${person.name}${group ? `, portavoz de ${group.name},` : ''} ha intervenido públicamente sobre una de sus prioridades.`,
    editorial: {
      headline: `${voice} pone el foco en ${topic.replace(/ \(política\)$/u, '')}`,
      lead: group
        ? `${person.name} intervino en nombre de ${group.name}. Su intervención se centró en ${topic.replace(/ \(política\)$/u, '')}.`
        : `${person.name} intervino públicamente sobre ${topic.replace(/ \(política\)$/u, '')}.`,
      protagonistId: group ? null : person.id,
    },
  };
}

function internationalStory(seed: number, nations: Record<string, Nation>, date: string,playerNationId:string): WorldEventTemplate {
  const candidates = Object.values(nations).filter(n => n.id !== playerNationId && n.population >= 4 && n.gdp >= 40);
  const nation = candidates[randomDraw(seed, 'pais/' + date, candidates.length)];
  const stories = [
    { headline: `La investigación de ${nation.name} gana proyección internacional`, summary: `Los centros de ${nation.capital} presentan una colaboración académica con equipos extranjeros.`, targetPrestigeDelta: 1 },
    { headline: `Las empresas de ${nation.name} revisan los costes de transporte`, summary: `Las dificultades para mover mercancías presionan los precios en ${nation.capital}.`, targetInflationDelta: .1 },
    { headline: `Mejoran las expectativas de consumo en ${nation.name}`, summary: `El comercio de ${nation.capital} espera un repunte de pedidos durante la próxima temporada.`, targetGdpGrowthDelta: .08 },
    { headline: `Acercamiento entre empresas y trabajadores en ${nation.capital}`, summary: `Los interlocutores sociales de ${nation.name} abren una mesa sobre condiciones laborales.`, targetStabilityDelta: 1 },
    { headline: `${nation.name} presenta nuevas previsiones de inversión`, summary: `En ${nation.capital}, los analistas revisan al alza las perspectivas de actividad del país.`, targetGdpGrowthDelta: .1 },
    { headline: `Repuntan los precios de importación en ${nation.name}`, summary: `Las empresas de ${nation.name} comunican un encarecimiento de sus suministros exteriores.`, targetInflationDelta: .15 },
    { headline: `${nation.name} amplía la cooperación comercial regional`, summary: `Una delegación en ${nation.capital} acuerda facilitar los intercambios con sus socios comerciales.`, targetPrestigeDelta: 1 },
    { headline: `Acuerdo salarial en ${nation.name}`, summary: `Sindicatos y empleadores cierran en ${nation.capital} una negociación sobre los salarios del próximo trimestre.`, targetStabilityDelta: 1 },
  ];
  return { ...stories[randomDraw(seed, 'actividad/' + date, stories.length)], id: 'exterior-' + nation.id, nationId: nation.id, category: 'economia' };
}

const alternateHeadlines:Record<string,string[]> = {
  'es-turismo-record':['Los puertos y el turismo animan las previsiones de actividad','El gasto de los viajeros impulsa las perspectivas del sector servicios'],
  'es-renovables-grid':['El viento y el sol alivian los costes eléctricos','El empuje renovable abarata la energía'],
  'es-ipc-alimentos':['Alimentos y vivienda presionan los presupuestos familiares','El coste de la compra vuelve al debate sobre el poder adquisitivo'],
  'es-acuerdo-social':['Avanza el diálogo entre sindicatos y empresarios','La formación acerca a los agentes sociales'],
  'es-corredor-mediterraneo':['La licitación ferroviaria gana protagonismo en el Mediterráneo','El sector sigue las licitaciones del Corredor Mediterráneo'],
  'es-sequia-cuencas':['El campo teme una reducción del agua disponible','La escasez de agua presiona los precios agrarios'],
  'es-hub-semiconductores':['La industria del chip atrae interés inversor','La fotónica española despierta el interés de un consorcio europeo'],
  'es-deuda-prima':['Los inversores respaldan la emisión del Tesoro','Buena acogida a la colocación de bonos españoles'],
  'es-huelga-transporte':['Continúan los paros del transporte','La movilización del transporte se prolonga'],
  'es-cumbre-iberoamericana':['Comercio y energía centran la cumbre iberoamericana','España busca socios energéticos en América Latina'],
  'es-ceuta-melilla-frontera':['Interior refuerza la coordinación aduanera','La cooperación fronteriza centra la agenda de Interior'],
  'es-exportaciones-auto':['La movilidad eléctrica abre mercados a la automoción','El sector del automóvil mira a los compradores exteriores'],
  'es-barometro-cis':['Los partidos analizan la última encuesta electoral','La intención de voto vuelve al centro del debate'],
  'w-bce-tipos':['Los precios de los servicios preocupan al BCE'],
  'w-eeuu-aranceles':['Washington revisa las condiciones para importar tecnología'],
  'w-china-estimulo':['Pekín amplía el crédito industrial'],
  'w-francia-reforma':['El debate presupuestario francés llega a las calles'],
  'w-marruecos-hidrogeno':['Tánger refuerza sus conexiones con Europa'],
  'w-opep-crudo':['Los fletes energéticos reaccionan a las decisiones de Riad'],
  'w-brasil-mercosur':['Brasilia plantea nuevas vías de cooperación agroindustrial'],
  'w-uk-finanzas':['Londres y Bruselas estudian facilitar los intercambios'],
  'w-india-tech':['La tecnología india atrae inversión internacional'],
  'w-italia-mediterraneo':['Roma busca socios para conectar las redes energéticas'],
  'w-polonia-defensa':['Varsovia acelera sus programas de modernización'],
  'w-japon-robotica':['La industria japonesa recurre a la robótica para mejorar su productividad'],
  'w-argelia-gas':['Argel revisa sus compromisos de suministro de gas'],
  'w-mexico-industria':['La expansión industrial mexicana acerca a las empresas españolas'],
  'w-mar-rojo-rutas':['Los desvíos en torno a Suez alargan los plazos de entrega'],
  'w-portugal-iberico':['Lisboa y Madrid coordinan sus prioridades de transporte y energía'],
};

const NATIONAL_EVENT_TEMPLATES: NationalEventTemplate[] = [
  {
    id: 'es-turismo-record',
    issue: 'turismo', attention: -1,
    category: 'economia',
    headline: 'El sector turístico y portuario marca un repunte de ingresos en España',
    summary:
      'El impulso del turismo y de la actividad portuaria mejora las perspectivas de crecimiento de la economía española.',
    editorial: { headline: 'El turismo y los puertos apuntalan las perspectivas de actividad', context: [{ kind: 'nation-subject', id: 'economia:turismo' }] },
    gdpGrowthDelta: 0.2,
    rulingPollDelta: 0.3,
  },
  {
    id: 'es-renovables-grid',
    issue: 'energia', attention: -3,
    category: 'economia',
    headline: 'La generación solar y eólica cubre máximos de demanda eléctrica',
    summary:
      'El escenario registra un abaratamiento energético y una mejora del indicador tecnológico.',
    editorial: { headline: 'La generación eólica y solar alivia los costes de la electricidad',
      lead: 'La aportación de las renovables coincide con un abaratamiento energético durante los picos de demanda.',
      context: [{ kind: 'ministry-tab', id: 'industria/physical' }] },
    inflationDelta: -0.2,
    technologyDelta: 1,
  },
  {
    id: 'es-ipc-alimentos',
    issue: 'poder-adquisitivo', attention: 5,
    category: 'sociedad',
    headline: 'Presión en la cesta de la compra y el alquiler en grandes áreas urbanas',
    summary:
      'El repunte de precios presiona la economía de los hogares y reabre el debate sobre la cesta de la compra y el alquiler.',
    editorial: { headline: 'La compra y el alquiler vuelven a presionar el presupuesto familiar',
      context: [{ kind: 'nation-subject', id: 'economia' }] },
    inflationDelta: 0.2,
    stabilityDelta: -1,
    rulingPollDelta: -0.4,
  },
  {
    id: 'es-acuerdo-social',
    issue: 'empleo', attention: -2,
    category: 'sociedad',
    headline: 'Patronal y sindicatos acercan posturas sobre formación y empleo',
    summary:
      'El diálogo entre patronal y sindicatos mejora la estabilidad del escenario.',
    editorial: { lead: 'Las conversaciones entre patronal y sindicatos avanzan en la formación de trabajadores y su acceso al empleo.',
      context: [{ kind: 'nation-subject', id: 'empleo' }] },
    stabilityDelta: 1,
    rulingPollDelta: 0.25,
  },
  {
    id: 'es-debate-congreso',
    issue: 'sector-publico', attention: 4,
    category: 'politica',
    headline: 'Intenso debate de control al Gobierno en el Congreso de los Diputados',
    summary:
      'El debate parlamentario se centra en las prioridades del gasto público.',
    editorial: { headline: 'El gasto público centra la sesión de control al Gobierno',
      context: [{ kind: 'treasury-section', id: 'expense' }] },
    stabilityDelta: -1,
    rulingPollDelta: -0.35,
  },
  {
    id: 'es-corredor-mediterraneo',
    issue: 'transporte-ferroviario', attention: 3,
    category: 'economia',
    headline: 'Avanza la licitación de tramos estratégicos del Corredor Mediterráneo',
    summary:
      'Las licitaciones del corredor ferroviario vuelven a la agenda económica. El escenario mejora sus previsiones de actividad.',
    editorial: { headline: 'Avanza la licitación del Corredor Mediterráneo',
      lead: 'La licitación de tramos ferroviarios vuelve a impulsar las perspectivas de actividad.',
      context: [{ kind: 'ministry-tab', id: 'transporte/resumen' }] },
    gdpGrowthDelta: 0.1,
    prestigeDelta: 1,
  },
  {
    id: 'es-sequia-cuencas',
    issue: 'agricultura', attention: 4,
    category: 'sociedad',
    headline: 'Alerta hídrica en las cuencas del sur y levante preocupa al sector agrario',
    summary:
      'La alerta sobre la disponibilidad de agua eleva la presión sobre el sector agrario y los precios.',
    editorial: { headline: 'La escasez de agua preocupa al campo del sur y el levante',
      lead: 'La alerta en las cuencas del sur y el levante agrava la presión sobre el sector agrario y los precios.' },
    stabilityDelta: -1,
    inflationDelta: 0.1,
  },
  {
    id: 'es-hub-semiconductores',
    issue: 'investigacion', attention: 3,
    category: 'economia',
    headline: 'Consorcio europeo anuncia inversión en fotónica y microchips en España',
    summary:
      'El anuncio de inversión en chips y fotónica mejora las perspectivas tecnológicas y económicas del escenario.',
    editorial: { headline: 'Un consorcio europeo anuncia una inversión en chips y fotónica',
      lead: 'El anuncio mejora las perspectivas del sector tecnológico español. La inversión anunciada queda pendiente de materializarse.',
      context: [{ kind: 'nation-subject', id: 'economia:inversion' }] },
    technologyDelta: 1,
    gdpGrowthDelta: 0.1,
    prestigeDelta: 1,
  },
  {
    id: 'es-deuda-prima',
    issue: 'fiscalidad', attention: -2,
    category: 'economia',
    headline: 'El Tesoro coloca bonos con demanda sólida y prima de riesgo contenida',
    summary:
      'La confianza en la colocación de bonos favorece la estabilidad y el prestigio del país.',
    editorial: { headline: 'El Tesoro encuentra demanda para sus bonos',
      lead: 'La colocación se produce con una prima de riesgo contenida.',
      context: [{ kind: 'treasury-section', id: 'creditors' }] },
    stabilityDelta: 1,
    prestigeDelta: 1,
  },
  {
    id: 'es-huelga-transporte',
    issue: 'transporte', attention: 5,
    category: 'sociedad',
    headline: 'La huelga del transporte sigue en la agenda pública',
    summary:
      'La Unión de Transportistas mantiene los paros convocados. La movilización sigue teniendo repercusiones en la actividad económica del escenario.',
    editorial: { headline: 'La Unión de Transportistas mantiene los paros',
      lead: 'La huelga continúa tras la convocatoria de la organización.',
      context: [{ kind: 'ministry-tab', id: 'transporte/resumen' }] },
    references: [{ kind: 'organization', id: 'transporte' }],
  },
  {
    id: 'es-cumbre-iberoamericana',
    issue: 'exteriores', attention: 3,
    category: 'diplomacia',
    headline: 'España impulsa una agenda de inversión y energía con América Latina',
    summary:
      'España impulsa una agenda comercial y energética en la cumbre y mejora su proyección internacional.',
    editorial: { headline: 'Comercio y energía centran la agenda española en la cumbre iberoamericana',
      lead: 'España plantea ampliar la cooperación comercial, energética y de inversión con América Latina.',
      context: [{ kind: 'nation-subject', id: 'economia:comercio' }] },
    prestigeDelta: 1,
    rulingPollDelta: 0.2,
  },
  {
    id: 'es-ceuta-melilla-frontera',
    issue: 'inmigracion-controlada', attention: 3,
    category: 'seguridad',
    headline: 'Refuerzo de cooperación aduanera y vigilancia en Ceuta, Melilla y el Estrecho',
    summary:
      'Interior anuncia una coordinación aduanera con sus socios. El asunto vuelve a la agenda pública.',
    editorial: { headline: 'Interior anuncia más cooperación aduanera en Ceuta, Melilla y el Estrecho',
      lead: 'La coordinación con sus socios se centra en la vigilancia y los controles fronterizos.',
      context: [{ kind: 'nation-subject', id: 'poblacion:inmigracion' }] },
    stabilityDelta: 1,
    prestigeDelta: 1,
  },
  {
    id: 'es-exportaciones-auto',
    issue: 'industria', attention: 2,
    category: 'economia',
    headline: 'Las plantas españolas aumentan la exportación de vehículos eléctricos',
    summary:
      'El sector eléctrico y de automoción mejora las perspectivas de actividad y el indicador tecnológico.',
    editorial: { headline: 'La automoción española impulsa las ventas de vehículos eléctricos al exterior',
      lead: 'El avance de las exportaciones mejora las perspectivas de actividad de la rama.',
      context: [{ kind: 'nation-subject', id: 'economia:comercio' }] },
    gdpGrowthDelta: 0.2,
    technologyDelta: 1,
    rulingPollDelta: 0.25,
  },
  {
    id: 'es-barometro-cis',
    issue: 'sector-publico', attention: 1,
    category: 'politica',
    headline: 'Un nuevo barómetro electoral refleja un electorado altamente polarizado',
    summary:
      'El barómetro de la simulación actualiza la intención de voto de los partidos.',
    editorial: { headline: 'Un nuevo barómetro actualiza la intención de voto',
      lead: 'El sondeo actualiza las estimaciones de respaldo electoral a los partidos.' },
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
    editorial: { headline: 'El BCE revisa su política monetaria con los precios de los servicios en el foco',
      lead: 'Desde Fráncfort, el banco central ajusta la liquidez mientras sigue los precios en la zona del euro.' },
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
    editorial: { headline: 'Washington revisa los aranceles a las importaciones tecnológicas',
      lead: 'Los ajustes se centran en las manufacturas estratégicas y en las condiciones de entrada al mercado estadounidense.' },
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
    editorial: { headline: 'China amplía el crédito a la industria avanzada y las infraestructuras verdes',
      lead: 'La ampliación de las líneas de crédito forma parte del programa de estímulo industrial y de consumo.' },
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
    editorial: { headline: 'Francia negocia su presupuesto entre movilizaciones sindicales' },
    targetStabilityDelta: -2,
  },
  {
    id: 'w-marruecos-hidrogeno',
    nationId: '504',
    category: 'diplomacia',
    headline: 'Marruecos amplía proyectos portuarios y energéticos hacia Europa',
    summary:
      'Rabat firma acuerdos de interconexión logística y energías limpias en el eje Tánger-Med con empresas europeas.',
    editorial: { headline: 'Marruecos firma acuerdos logísticos y de energía limpia con socios europeos' },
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
    editorial: { headline: 'Arabia Saudita y otros productores ajustan las cuotas de exportación de crudo' },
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
    editorial: { headline: 'Brasil plantea ampliar la cooperación agroindustrial con Europa' },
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
    editorial: { headline: 'Reino Unido negocia con la UE las condiciones de movilidad y servicios',
      lead: 'Las conversaciones de Londres y Bruselas abarcan el comercio, las conexiones aéreas y los servicios financieros.' },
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
    editorial: { headline: 'Los polos tecnológicos de India atraen inversión exterior' },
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
    editorial: { headline: 'Italia busca socios para conectar las redes energéticas del Mediterráneo' },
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
    editorial: { headline: 'Polonia refuerza su presupuesto de defensa',
      lead: 'Varsovia acelera la modernización militar y la coordinación logística con socios de la OTAN.' },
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
    editorial: { headline: 'Japón lanza un consorcio de robótica industrial',
      lead: 'El Gobierno apoya a sus fabricantes tecnológicos con el objetivo de elevar la productividad.' },
    targetGdpGrowthDelta: 0.2,
  },
  {
    id: 'w-argelia-gas',
    nationId: '012',
    category: 'economia',
    headline: 'Argelia garantiza el suministro estable de gas hacia el sur de Europa',
    summary:
      'Argel actualiza contratos de suministro por gasoducto y buques metaneros, dando previsibilidad al mercado energético ibérico.',
    editorial: { headline: 'Argelia revisa los contratos de gas con el sur de Europa',
      lead: 'La revisión abarca las entregas por gasoducto y por buque metanero.' },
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
    editorial: { headline: 'El norte de México atrae inversión manufacturera' },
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
    editorial: { headline: 'Los desvíos de buques en el mar Rojo alargan los plazos de entrega' },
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
    editorial: { headline: 'Portugal y España coordinan sus prioridades ferroviarias y eléctricas' },
    targetStabilityDelta: 1,
    targetPrestigeDelta: 1,
    spainPrestigeDelta: 1,
  },
];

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
    stability: deltas.stability ? clamp(nation.stability + deltas.stability, 15, 98) : nation.stability,
    inflation: deltas.inflation ? Number(clamp(nation.inflation + deltas.inflation, .2, 24).toFixed(3)) : nation.inflation,
    gdpGrowth: deltas.gdpGrowth ? Number(clamp(nation.gdpGrowth + deltas.gdpGrowth, -6, 10).toFixed(3)) : nation.gdpGrowth,
    prestige: deltas.prestige ? clamp(nation.prestige + deltas.prestige, 15, 99) : nation.prestige,
    technology: deltas.technology ? clamp(nation.technology + deltas.technology, 20, 99) : nation.technology,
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
function simulateCalendarDay(state: GameState, geography?: TransportGeography): DaySimulationResult {
  const eligible = eligibleElectionParties(state);
  const scheduledElectionDate = eligible.length > 0 && state.politics.totalSeats > 0
    ? state.politics.calledElectionDate ?? state.politics.nextScheduledElectionDate : null;
  let electionPending = false;
  const effectiveAgenda = state.agenda.filter(event => {
    if (event.kind !== 'elecciones' || event.status !== 'pending') return true;
    if (electionPending || event.date !== scheduledElectionDate) return false;
    electionPending = true;
    return true;
  });

  const alreadyHasElectionEvent = effectiveAgenda.some(
    (ev) => ev.status === 'pending' && ev.kind === 'elecciones' && ev.date === scheduledElectionDate
  );

  if (scheduledElectionDate && !alreadyHasElectionEvent && daysBetween(state.currentDate, scheduledElectionDate) > 0) {
    effectiveAgenda.push({
      id: `elec-ord-${scheduledElectionDate}`,
      date: scheduledElectionDate,
      title: 'Elecciones Generales al Congreso de los Diputados',
      kind: 'elecciones',
      notes: 'Renovación ordinaria de las Cortes (350 escaños · Ley D’Hondt).',
      pauseOnReach: false,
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
  let territorialEconomy = state.territorialEconomy;
  const applyPlayerDeltas = (nation: Nation, deltas: Parameters<typeof applyNationDeltas>[1], sector?: EconomicSector) => {
    if (!territorialEconomy) return applyNationDeltas(nation, deltas);
    territorialEconomy = addDemandImpulse(territorialEconomy, deltas.gdpGrowth ?? 0, sector);
    const updated = applyNationDeltas(nation, { ...deltas, gdpGrowth: undefined });
    if (updated.inflation !== nation.inflation) territorialEconomy = { ...territorialEconomy,
      priceImpulse: territorialEconomy.priceImpulse + updated.inflation - nation.inflation };
    return updated;
  };
  const activityImpact = (points = 0) => territorialEconomy && points ? [`Impulso sobre la actividad ${signedPoints(points)} pp`] : [];
  let nextPolitics = state.politics;
  const generatedEvents: SimulatedNewsEvent[] = [];
  const topicNotices: Array<{ event: SimulatedNewsEvent; issue: CivicIssue; attention: number }> = [];
  let oppositionStatement: { event: SimulatedNewsEvent; strength: number } | undefined;

  // Keep the aggregate model available in campaigns without a territorial profile.
  if (nextSpain && !territorialEconomy) {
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
  // Allocation announcements are already limited by their own publication rules.
  const recentIds = new Set(state.newsFeed.filter(item => !item.budgetAnnouncement).slice(0, 40).map(item => item.headline));

  const headlineFor=(tpl:NationalEventTemplate|WorldEventTemplate)=>{
    const versions=[tpl.headline,...(alternateHeadlines[tpl.id]??[])];
    const fresh=versions.filter(v=>!recentIds.has(v));
    const pool=fresh.length?fresh:versions;
    return pool[draw('edicion/'+tpl.id,pool.length)];
  };

  // 1) National (Spain) simulated event
  if (nextSpain && natRoll >= 2 && natRoll < 26) {
    const active = NATIONAL_EVENT_TEMPLATES.filter(template => {
      if (template.id === 'es-debate-congreso') return state.constitution.provisions.expresion !== 'controlada'
        && state.constitution.provisions['control-parlamentario'] !== 'independiente';
      if (template.id === 'es-huelga-transporte') return state.civic.organizations.transporte.mobilization === 'huelga'
        && (state.civic.organizations.transporte.until ?? newDate) > newDate;
      return true;
    });
    const startIdx = draw('noticia-nacional', active.length);
    let tpl = active[startIdx];
    for (let offset = 0; offset < active.length; offset++) {
      const candidate = active[(startIdx + offset) % active.length];
      if (!recentIds.has(candidate.headline)) {
        tpl = candidate;
        break;
      }
    }

    const local = domesticStory(state.civic, newDate, state.constitution.provisions);
    if (draw('actualidad-social', 100) < 65 && !recentIds.has(local.headline)) tpl = local;
    const before = nextSpain;
    const sector = tpl.issue === 'industria' || tpl.issue === 'agricultura' || tpl.issue === 'energia' ? tpl.issue : undefined;
    nextSpain = applyPlayerDeltas(nextSpain, {
      stability: tpl.stabilityDelta,
      inflation: tpl.inflationDelta,
      gdpGrowth: tpl.gdpGrowthDelta,
      prestige: tpl.prestigeDelta,
      technology: tpl.technologyDelta,
    }, sector);

    const impacts = [...newsNationImpacts(before, nextSpain), ...activityImpact(tpl.gdpGrowthDelta)];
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

    const references = [...(tpl.references ?? [])];
    if (tpl.issue && !references.some(ref => ref.kind === 'issue' && ref.id === tpl.issue)) references.push({ kind: 'issue', id: tpl.issue });
    if (tpl.id === 'es-ceuta-melilla-frontera') references.push({ kind: 'ministry', id: 'interior' });
    const event: SimulatedNewsEvent = {
      id: `news-${newDate}-${tpl.id}-${nextDayCount}`,
      date: newDate,
      time: '00:00',
      scope: 'nacional',
      category: tpl.category,
      headline: headlineFor(tpl),
      summary: tpl.summary,
      nationId: nextSpain.id,
      nationName: nextSpain.name,
      impacts,
      references,
      editorial: tpl.editorial,
    };
    if (tpl.id === 'es-debate-congreso') {
      const opposition = nextPolitics.parties.filter(party => party.seats > 0 && !nextPolitics.coalitionPartyIds.includes(party.id)
        && partyRecognized(state.constitution, party.id) && (state.constitution.provisions.expresion === 'garantizada' || party.pollingShare >= 8))
        .sort((a, b) => b.seats - a.seats)[0];
      const spokesperson = opposition && state.civic.contacts.find(contact => contact.postId === `parlamentario-${opposition.id}`);
      if (opposition && spokesperson) {
        event.headline = [`${spokesperson.name} cuestiona las prioridades del gasto público`, `${opposition.acronym} exige explicaciones sobre el presupuesto`, `El gasto del Gobierno centra el turno de ${spokesperson.name}`][draw('debate',3)];
        event.summary = `En el debate de control, la dirección del grupo de ${opposition.acronym} pide al Gobierno que explique sus prioridades presupuestarias.`;
        event.editorial = {
          ...event.editorial,
          headline: `${opposition.acronym} pide explicaciones sobre las prioridades de gasto del Gobierno`,
          lead: `${spokesperson.name} intervino en la sesión de control en nombre de ${opposition.name}. La petición se centra en el destino del gasto público.`,
          protagonistId: spokesperson.id,
        };
        references.push({ kind: 'person', id: spokesperson.id }, { kind: 'party', id: opposition.id });
        oppositionStatement = { event, strength: opposition.pollingShare / 14 };
      }
    }
    generatedEvents.push(event);
    if (tpl.issue) topicNotices.push({ event, issue: tpl.issue, attention: tpl.attention ?? 5 });
  }

  // 2) World (International) simulated event
  if (worldRoll >= 3 && worldRoll < 28) {
    const startIdx = draw('noticia-mundial', WORLD_EVENT_TEMPLATES.length);
    let tpl = WORLD_EVENT_TEMPLATES[startIdx];
    for (let offset = 0; offset < WORLD_EVENT_TEMPLATES.length; offset++) {
      const candidate = WORLD_EVENT_TEMPLATES[(startIdx + offset) % WORLD_EVENT_TEMPLATES.length];
      if (!recentIds.has(candidate.headline)) {
        tpl = candidate;
        break;
      }
    }

    const world = internationalStory(state.civic.seed, state.nations, newDate,state.playerNationId);
    if (draw('actualidad-internacional', 100) < 75 && !recentIds.has(world.headline)) tpl = world;
    const playerTarget = tpl.nationId === state.playerNationId;
    const targetNation = playerTarget ? nextSpain : state.nations[tpl.nationId];
    if (targetNation) {
      const applyTargetDeltas = playerTarget ? applyPlayerDeltas : applyNationDeltas;
      const updatedTarget = applyTargetDeltas(targetNation, {
        stability: tpl.targetStabilityDelta,
        inflation: tpl.targetInflationDelta,
        gdpGrowth: tpl.targetGdpGrowthDelta,
        prestige: tpl.targetPrestigeDelta,
      });

      if (playerTarget) {
        nextSpain = updatedTarget;
      } else {
        if (nextNations === state.nations) nextNations = { ...state.nations };
        nextNations[updatedTarget.id] = updatedTarget;
      }

      const impacts = newsNationImpacts(targetNation, updatedTarget, `${updatedTarget.name} · `);
      if (playerTarget) impacts.push(...activityImpact(tpl.targetGdpGrowthDelta));
      let spillover: { issue: CivicIssue; attention: number } | undefined;
      let marketContext: string | undefined;
      const exposed = state.exchange?.products.some(p=>p.partners.some(f=>f.partner===tpl.nationId && f.imports+f.exports>.2));
      if (nextSpain && exposed && (tpl.spainInflationDelta || tpl.spainGdpGrowthDelta || tpl.spainPrestigeDelta)) {
        const before = nextSpain;
        nextSpain = applyPlayerDeltas(nextSpain, {
          inflation: tpl.spainInflationDelta,
          gdpGrowth: tpl.spainGdpGrowthDelta,
          prestige: tpl.spainPrestigeDelta,
        });
        impacts.push(...newsNationImpacts(before, nextSpain, `${nextSpain.name} · `), ...activityImpact(tpl.spainGdpGrowthDelta));
        if (nextSpain.inflation !== before.inflation) {
          spillover = { issue: 'poder-adquisitivo', attention: clamp((nextSpain.inflation - before.inflation) * 16, -5, 5) };
          marketContext = `Los intercambios con ${updatedTarget.name} transmiten parte de la variación de precios a ${nextSpain.name}.`;
        } else if (tpl.spainGdpGrowthDelta) {
          spillover = { issue: 'empleo', attention: clamp(-tpl.spainGdpGrowthDelta * 16, -5, 5) };
          marketContext = `Los intercambios con ${updatedTarget.name} exponen a ${nextSpain.name} a este cambio de perspectivas.`;
        } else if (nextSpain.prestige !== before.prestige) {
          marketContext = `La noticia también afecta a la proyección exterior de ${nextSpain.name}, que mantiene intercambios con ${updatedTarget.name}.`;
        }
      }

      const participants = internationalParticipants(state.civic, updatedTarget, tpl);
      if (marketContext) {
        const tradeFocus = tpl.id === 'w-argelia-gas' && state.exchange?.products.some(product => product.id === 'gas'
          && product.partners.some(partner => partner.partner === tpl.nationId && partner.imports > 0))
          ? 'economia:comercio:gas' : 'economia:comercio';
        participants.editorial = {
          ...participants.editorial, paragraphs: [marketContext],
          context: [{ kind: 'nation', id: state.playerNationId }, { kind: 'nation-subject', id: tradeFocus }],
        };
      }
      const event: SimulatedNewsEvent = {
        id: `news-${newDate}-${tpl.id}-${nextDayCount}`,
        date: newDate,
        time: '00:00',
        scope: 'mundial',
        category: tpl.category,
        headline: headlineFor(tpl),
        nationId: updatedTarget.id,
        nationName: updatedTarget.name,
        impacts,
        ...participants,
      };
      generatedEvents.push(event);
      if (spillover) topicNotices.push({ event, ...spillover });
    }
  }

  if (nextSpain && nextSpain !== spainBase) {
    if (nextNations === state.nations) {
      nextNations = { ...state.nations };
    }
    nextNations[nextSpain.id] = nextSpain;
  }

  // The electoral model evolves voting intention. Civic opinion handles approval.
  if (nextSpain) {
    nextPolitics = evolvePollingOverDays(nextPolitics, nextSpain, cal.daysAdvanced, newDate, state.civic.ideology);
  }

  if (cal.triggeredEvents.some(ev => ev.kind === 'elecciones')) {
    const wasEarly = state.politics.calledElectionDate === newDate;
    nextPolitics = resolveGeneralElection(nextPolitics, newDate, wasEarly, eligible);
  }
  const hitElection = nextPolitics.lastElection !== state.politics.lastElection;

  const cleanedAgenda = cal.updatedAgenda.filter(
    (ev) => !(ev.id.startsWith('elec-ord-') && ev.status === 'pending')
  );

  const nonElectionTriggered = cal.triggeredEvents.filter(ev => ev.kind !== 'elecciones');
  let arrived: GameState = {
    ...state,
    currentDate: newDate,
    minutesOfDay: 0,
    dayCount: nextDayCount,
    politics: nextPolitics,
    nations: nextNations,
    territorialEconomy,
    agenda: cleanedAgenda,
    dueEventsToday: nonElectionTriggered,
    stoppedEarlyForEvent: false,
  };
  if(natRoll<2 || worldRoll<3) {
    const incident=drawIncident(arrived,natRoll>=2);
    if(incident) {
      arrived=incident.state;
      generatedEvents.push(incident.news);
    }
  }
  if (hitElection) {
    arrived = applyElectionGovernment(closeParliamentaryBusiness(arrived, 'La renovación de la cámara cierra los expedientes de la legislatura anterior.'));
    const winner = nextPolitics.parties.find(party => party.id === nextPolitics.lastElection.winningPartyId)!;
    const holder = currentGovernment(arrived);
    const person = arrived.civic.contacts.find(contact => contact.id === holder?.personId);
    const mandate = person ? `${person.name} ${currentGovernment(state)?.personId === person.id ? 'continúa al frente' : 'asume la jefatura'} del Gobierno.`
      : 'La jefatura del Gobierno queda vacante.';
    generatedEvents.unshift({
      id: `news-election-${newDate}-${nextPolitics.legislatureNumber}`,
      date: newDate,
      time: '00:00',
      scope: 'nacional',
      category: 'politica',
      headline: `Resultados electorales: ${winner.acronym} lidera con ${winner.seats} escaños`,
      summary: `Se constituye la ${nextPolitics.legislatureNumber}.ª legislatura. ${mandate}`,
      nationId: nextSpain.id,
      nationName: nextSpain.name,
      impacts: [`Participación ${nextPolitics.lastElection.turnoutPct.toFixed(1)} %`],
      references: [{ kind: 'party', id: winner.id }, ...(person ? [{ kind: 'person' as const, id: person.id }] : [])],
      historical: true,
      editorial: {
        headline: `${winner.acronym} encabeza las elecciones con ${formatSpanishInteger(winner.seats)} escaños`,
        lead: mandate,
        paragraphs: [`El resultado abre la ${nextPolitics.legislatureNumber}.ª legislatura.`],
        context: cal.triggeredEvents.filter(event => event.kind === 'elecciones').map(event => ({ kind: 'agenda-event', id: event.id })),
        protagonistId: null,
      },
    });
    if (holder?.personId !== currentGovernment(state)?.personId || arrived.politics.playerRole !== state.politics.playerRole) {
      const story = generatedEvents[0];
      arrived = queueCriticalNotice(arrived, { id: story.id, title: story.headline, notes: story.summary }, { kind: 'party', id: winner.id });
    }
  }
  const hitBlockingEvent = nonElectionTriggered.some(event => event.pauseOnReach
    && arrived.dueEventsToday.some(item => item.id === event.id));
  const confidence = advanceConfidence({ ...arrived, stoppedEarlyForEvent: hitBlockingEvent || !!pendingCriticalNotice(arrived) });
  const day = advanceCivicDay(confidence.state, nonElectionTriggered, geography);
  let civic = day.state.civic;
  for (const { event, issue, attention } of topicNotices) {
    const effect = applyIssueChanges(civic, [{ issue, attention, satisfaction: 0 }]);
    civic = effect.civic;
    event.issueChanges = effect.changes;
  }
  let next = { ...day.state, civic };
  if (oppositionStatement) {
    const { event, strength } = oppositionStatement;
    next = scheduleRepercussion(next, {
      id: `declaracion-${event.id}`, title: 'Declaración de la oposición sobre el gasto',
      kind: 'declaracion', relatedNewsId: event.id, references: event.references,
      changes: [{ issue: 'sector-publico', attention: 0, satisfaction: -strength }],
      coverage: {
        headline: 'El debate del gasto repercute en la valoración del Gobierno', category: 'politica',
        summary: 'La reacción a la intervención parlamentaria sigue el alcance de su grupo en la intención de voto.',
        editorial: {
          lead: 'La intervención de la oposición sobre el gasto público tiene eco en la valoración del Ejecutivo.',
          context: [{ kind: 'treasury-section', id: 'expense' }],
          protagonistId: null,
        },
      },
    });
  }
  // Keep the election result at the head of the bulletin when a personnel change falls on polling day.
  generatedEvents.splice(hitElection ? 1 : 0, 0, ...confidence.news, ...day.news);
  const economicReport = reportEconomy(state, next);
  if (economicReport) {
    next = economicReport.state;
    generatedEvents.push(economicReport.news);
  }
  const physicalReport = reportResources(state, next);
  if (physicalReport) {
    next = physicalReport.state;
    generatedEvents.push(...physicalReport.news);
  }
  generatedEvents.push(...tradeSanctionExpiryNews(next, state));
  next = advanceJudicialCases(addNews(next, generatedEvents), geography);
  if (next.campaignEnd) return { nextState: next, hitBlockingEvent: true, hitElection, generatedEvents };
  if (hitElection || hitBlockingEvent || plenaryOpen(next) || pendingCriticalNotice(next)) {
    next = interruptPersonalTime(next, 'Interrumpida por una obligación de la agenda.');
  }
  if (hitElection) {
    const won = next.politics.lastElection.winningPartyId === next.politics.playerPartyId;
    next = recordPoliticalPressure(next, won ? -5 : 6);
  } else if (next.politics.lastCensureDate === newDate && state.politics.lastCensureDate !== newDate) {
    next = recordPoliticalPressure(next, next.politics.playerRole === 'oposicion' ? 7 : -2);
  }
  next = advancePersonalWellbeing(next);
  if (next.campaignEnd) return { nextState: next, hitBlockingEvent: true, hitElection, generatedEvents };
  if (pendingCriticalNotice(next)) next = interruptPersonalTime(next, 'Interrumpida por un aviso crítico.');
  return {
    nextState: advancePrivateMessages(advanceInterlocution(advanceInitiatives(expireTemporaryRecords(next), geography))),
    hitBlockingEvent: hitBlockingEvent || plenaryOpen(day.state) || !!pendingCriticalNotice(next),
    hitElection,
    generatedEvents,
  };
}

function reachMinute(state: GameState, minute: number, runPersonalTime = true) {
  if (state.campaignEnd || pendingCriticalNotice(state)) return { state, news: [], shouldPause: true };
  const appointment = nextAppointment(state, minute);
  const actual = appointment?.meeting ? Math.max(state.minutesOfDay, MEETING_SLOTS[appointment.meeting.slot].minute) : minute;
  const updated = runPersonalTime ? advancePersonalActivities(state, actual) : { ...state, minutesOfDay: actual };
  const resolved = resolveRepercussions(updated);
  if (!appointment) return { ...resolved, shouldPause: !!pendingCriticalNotice(resolved.state) || !!resolved.state.campaignEnd };
  const attended = interruptPersonalTime(resolved.state, 'Interrumpida al llegar una cita de la agenda.');
  const notices = attended.dueEventsToday.some(item => item.id === appointment.id)
    ? attended.dueEventsToday : [...attended.dueEventsToday, appointment];
  return { ...resolved, state: { ...attended, dueEventsToday: notices, stoppedEarlyForEvent: true }, shouldPause: true };
}

function advanceCalendarStep(state: GameState, arrivalMinute: number, geography?: TransportGeography): DaySimulationResult {
  if (plenaryOpen(state) || state.campaignEnd || pendingCriticalNotice(state)) return { nextState: state, hitBlockingEvent: true, hitElection: false, generatedEvents: [] };
  const evening = reachMinute(state, MINUTES_PER_DAY - 1);
  if (evening.shouldPause) return { nextState: evening.state, hitBlockingEvent: true, hitElection: false, generatedEvents: evening.news };
  const day = simulateCalendarDay(evening.state, geography);
  const interruptedArrival = state.meetingTimeUntil === undefined ? 9 * 60 : 0;
  const morning = reachMinute(day.nextState, day.hitBlockingEvent ? interruptedArrival : arrivalMinute, !day.hitBlockingEvent);
  return { ...day, nextState: morning.state, hitBlockingEvent: day.hitBlockingEvent || morning.shouldPause,
    generatedEvents: [...evening.news, ...day.generatedEvents, ...morning.news] };
}

export function simulateSingleDayStep(state: GameState, arrivalMinute = state.minutesOfDay, geography?: TransportGeography): DaySimulationResult {
  const reserved = advanceMeetingTime(state, geography);
  if (!reserved) return advanceCalendarStep(state, arrivalMinute, geography);
  if (reserved.shouldPause || reserved.daysCrossed) return { nextState: reserved.nextState, hitBlockingEvent: reserved.shouldPause,
    hitElection: reserved.hitElection, generatedEvents: reserved.generatedEvents };
  const day = advanceCalendarStep(reserved.nextState, arrivalMinute, geography);
  return { ...day, hitElection: reserved.hitElection || day.hitElection, generatedEvents: [...reserved.generatedEvents, ...day.generatedEvents] };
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
 * auto-pausing at blocking agenda appointments and plenary sessions.
 */
export function advanceRealTimeMinutes(
  state: GameState,
  deltaMinutes: number,
  geography?: TransportGeography,
): RealTimeTickResult {
  const reserved = advanceMeetingTime(state, geography);
  if (!reserved) return advanceClockMinutes(state, deltaMinutes, geography);
  const end = reserved.nextState;
  const elapsed = simulatedMinute(end.currentDate, end.minutesOfDay) - simulatedMinute(state.currentDate, state.minutesOfDay);
  if (reserved.shouldPause || elapsed >= deltaMinutes) return reserved;
  const tick = advanceClockMinutes(end, deltaMinutes - elapsed, geography);
  return { ...tick, daysCrossed: reserved.daysCrossed + tick.daysCrossed, hitElection: reserved.hitElection || tick.hitElection,
    generatedEvents: [...reserved.generatedEvents, ...tick.generatedEvents] };
}

function advanceMeetingTime(state: GameState, geography?: TransportGeography): RealTimeTickResult | undefined {
  const end = state.meetingTimeUntil;
  if (end === undefined) return;
  let current = state;
  let daysCrossed = 0;
  let shouldPause = false;
  let hitElection = false;
  const generatedEvents: SimulatedNewsEvent[] = [];
  let remaining = end - simulatedMinute(current.currentDate, current.minutesOfDay);
  if (!Number.isFinite(remaining)) return { nextState: { ...state, meetingTimeUntil: undefined }, daysCrossed, shouldPause, hitElection, generatedEvents };
  while (remaining > 0) {
    const tick = advanceClockMinutes(current, Math.min(15, remaining), geography);
    current = tick.nextState;
    daysCrossed += tick.daysCrossed;
    hitElection ||= tick.hitElection;
    generatedEvents.push(...tick.generatedEvents);
    shouldPause = tick.shouldPause;
    if (shouldPause) break;
    remaining = end - simulatedMinute(current.currentDate, current.minutesOfDay);
  }
  if (current.campaignEnd || simulatedMinute(current.currentDate, current.minutesOfDay) >= end) {
    current = { ...current, meetingTimeUntil: undefined };
  }
  return { nextState: current, daysCrossed, shouldPause, hitElection, generatedEvents };
}

function advanceClockMinutes(
  state: GameState,
  deltaMinutes: number,
  geography?: TransportGeography,
): RealTimeTickResult {
  const paused = plenaryOpen(state) || !!state.campaignEnd || !!pendingCriticalNotice(state);
  if (deltaMinutes <= 0 || paused) {
    return {
      nextState: state,
      daysCrossed: 0,
      shouldPause: paused,
      hitElection: false,
      generatedEvents: [],
    };
  }

  let current = state;
  let totalMinutes = current.minutesOfDay + deltaMinutes;
  let daysCrossed = 0;
  let hitElection = false;
  const allGenerated: SimulatedNewsEvent[] = [];

  while (totalMinutes >= MINUTES_PER_DAY) {
    totalMinutes -= MINUTES_PER_DAY;
    const oldDate = current.currentDate;
    const dayRes = advanceCalendarStep(current, 0, geography);
    current = dayRes.nextState;
    hitElection ||= dayRes.hitElection;
    if (current.currentDate !== oldDate) daysCrossed += 1;
    if (dayRes.generatedEvents.length > 0) {
      allGenerated.push(...dayRes.generatedEvents);
    }
    if (dayRes.hitBlockingEvent) {
      return { nextState: current, daysCrossed, shouldPause: true, hitElection, generatedEvents: allGenerated };
    }
  }

  const resolved = reachMinute(current, Math.floor(totalMinutes));
  return {
    nextState: resolved.state,
    daysCrossed,
    shouldPause: resolved.shouldPause,
    hitElection,
    generatedEvents: [...allGenerated, ...resolved.news],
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
 * and stops automatically upon reaching targetDate or a blocking agenda event.
 */
export function advanceFastForwardTick(
  state: GameState,
  targetDate: string,
  stepKind: TimeAdvanceStep,
  geography?: TransportGeography,
): FastForwardTickResult {
  const reserved = advanceMeetingTime(state, geography);
  if (reserved) {
    const reachedTarget = reserved.shouldPause || reserved.nextState.currentDate >= targetDate;
    if (reachedTarget || reserved.daysCrossed) return { ...reserved, reachedTarget };
    const tick = advanceFastForwardTick(reserved.nextState, targetDate, stepKind, geography);
    return { ...tick, hitElection: reserved.hitElection || tick.hitElection, generatedEvents: [...reserved.generatedEvents, ...tick.generatedEvents] };
  }
  const remainingDays = daysBetween(state.currentDate, targetDate);
  if (plenaryOpen(state) || state.campaignEnd || pendingCriticalNotice(state)) return { nextState: state, reachedTarget: true, shouldPause: true, hitElection: false, generatedEvents: [] };
  if (nextAppointment(state)) {
    const reached = reachMinute(state, state.minutesOfDay);
    return { nextState: reached.state, reachedTarget: true, shouldPause: true, hitElection: false, generatedEvents: reached.news };
  }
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
      const tick = advanceRealTimeMinutes(state, 240, geography);
      return {
        nextState: tick.nextState,
        reachedTarget: tick.shouldPause,
        shouldPause: tick.shouldPause,
        hitElection: tick.hitElection,
        generatedEvents: tick.generatedEvents,
      };
    }

    const dayRes = simulateSingleDayStep(state, START_MINUTES_OF_DAY, geography);
    return {
      nextState: dayRes.nextState,
      reachedTarget: true,
      shouldPause: dayRes.hitBlockingEvent,
      hitElection: dayRes.hitElection,
      generatedEvents: dayRes.generatedEvents,
    };
  }

  // Week / Month fast-forward: simulate 1 full calendar day per animated tick
  const arrival = remainingDays === 1 ? START_MINUTES_OF_DAY : 12 * 60 + (((state.dayCount + 1) * 3) % 6) * 30;
  const dayRes = simulateSingleDayStep(state, arrival, geography);
  const reached =
    dayRes.hitBlockingEvent || daysBetween(dayRes.nextState.currentDate, targetDate) <= 0;

  return {
    nextState: {
      ...dayRes.nextState,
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
