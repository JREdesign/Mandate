import {
  INTERIOR_CONCEPTS,
  formatSpanishDateLong,
  formatSpanishInteger,
} from '../concepts';
import type { InitiativeFact, InitiativeObservation } from '../initiativeTypes';
import type { GameState, NewsReference } from '../types';
import { officerTarget } from './budget';
import { interiorTopics } from './interlocution';
import { asylumAdminCapacity } from './migration';
import { interiorCut } from './model';
import { estimatedRate, recordedRate, solvedShare } from './security';

export { asylumAdminCapacity };

const fmt = formatSpanishInteger;

function buildAsylumObservation(state: GameState, priority: number): InitiativeObservation {
  const interior = state.interior!;
  const cut = interiorCut(state)!;
  const previous = interior.monthly.length >= 2 ? interior.monthly.at(-2) : interior.monthly.length === 1 ? interior.opening : undefined;
  const pending = cut.migration.asylumPending;
  const monthlyApps = cut.migration.asylumApplications;
  const granted = cut.migration.asylumGranted;
  const adminPct = Math.round(asylumAdminCapacity(interior) * 100);
  const delta = previous ? pending - previous.migration.asylumPending : 0;

  let opening: string;
  if (previous && delta >= 500) {
    opening = delta >= 2_500
      ? `El retraso en las solicitudes de asilo sigue agravándose: ya son ${fmt(pending)} las que esperan respuesta, ${fmt(delta)} más que el mes pasado.`
      : `Las solicitudes de asilo pendientes siguen creciendo y ya alcanzan las ${fmt(pending)}, ${fmt(delta)} más que el mes pasado.`;
  } else if (previous && delta <= -500) {
    opening = `Aunque en el último mes hemos reducido en ${fmt(Math.abs(delta))} las solicitudes de asilo pendientes, todavía quedan ${fmt(pending)} a la espera de respuesta.`;
  } else {
    opening = `Mantenemos ${fmt(pending)} solicitudes de asilo pendientes de respuesta y el atasco apenas cede.`;
  }

  const rhythm = adminPct < 85
    ? ' Al ritmo actual de nuevas peticiones, el ministerio no consigue absorber el retraso acumulado con los medios disponibles.'
    : ' Incluso con la tramitación funcionando cerca de su ritmo habitual, la llegada constante de nuevas peticiones impide despejar el retraso.';

  const guidance =
    ' Si queremos agilizar la tramitación sin modificar las leyes, conviene reforzar la financiación de Policía migratoria.'
    + ' Si prefieres actuar sobre los criterios de entrada, concesión o regularización, podemos revisar Derecho de asilo o la Ley de extranjería.';

  const summary = opening + rhythm + guidance;

  const facts: InitiativeFact[] = [
    { label: INTERIOR_CONCEPTS.asylumPending.label, value: pending, unit: 'solicitudes' },
    { label: 'Nuevas solicitudes del mes', value: monthlyApps, unit: 'solicitudes/mes' },
    { label: 'Concesiones de asilo del mes', value: granted, unit: 'concesiones/mes' },
    { label: INTERIOR_CONCEPTS.asylumAdminCapacity.label, value: adminPct, unit: '%' },
  ];

  const references: NewsReference[] = [
    { kind: 'ministry-budget', id: 'interior/migratoria' },
    { kind: 'law', id: 'asilo' },
    { kind: 'law', id: 'extranjeria' },
    { kind: 'nation-subject', id: 'poblacion:inmigracion' },
    { kind: 'issue', id: 'integracion' },
  ];

  return {
    situationId: 'interior/tramitacion',
    kind: 'recomendación',
    objective: { kind: 'interior', topicId: 'tramitacion' },
    title: INTERIOR_CONCEPTS.asylumPending.label,
    summary,
    priority,
    persistence: 2,
    facts,
    references,
    action: { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/migratoria' } },
  };
}

function buildCoverageObservation(state: GameState, priority: number): InitiativeObservation {
  const cut = interiorCut(state)!;
  const sec = cut.security;
  const target = officerTarget(state);
  const gap = Math.max(0, target - sec.officers);
  const coverage = Math.round(sec.coverage);

  let opening: string;
  if (gap > 2_000) {
    opening = `El despliegue policial se está quedando corto para cubrir las necesidades del país y todavía faltan unos ${fmt(gap)} agentes para llegar a la plantilla fijada por ley.`;
  } else if (coverage < 55) {
    opening = 'La presencia policial en la calle ha caído a un nivel preocupante y limita nuestra capacidad de prevención.';
  } else {
    opening = 'La cobertura policial está perdiendo margen frente a las necesidades del país.';
  }

  const summary =
    opening
    + ' Conviene reforzar la financiación de Seguridad pública para sostener el patrullaje y los medios operativos.'
    + ' Si buscas ampliar el cuerpo a medio plazo o abrir nuevas comisarías, habrá que revisar el Objetivo de plantilla policial o valorar proyectos en Construcción.';

  return {
    situationId: 'interior/cobertura',
    kind: 'recomendación',
    objective: { kind: 'interior', topicId: 'cobertura' },
    title: 'Cobertura policial y efectivos',
    summary,
    priority,
    persistence: 2,
    facts: [
      { label: INTERIOR_CONCEPTS.policeCoverage.label, value: coverage, unit: '/100' },
      { label: INTERIOR_CONCEPTS.policeOfficers.label, value: sec.officers, unit: 'agentes' },
      { label: 'Objetivo de plantilla', value: target, unit: 'agentes' },
    ],
    references: [
      { kind: 'ministry-budget', id: 'interior/publica' },
      { kind: 'law', id: 'plantilla-policia' },
      { kind: 'ministry-tab', id: 'interior/construccion' },
      { kind: 'nation-subject', id: 'seguridad' },
      { kind: 'issue', id: 'seguridad' },
    ],
    action: { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/publica' } },
  };
}

function buildSupervisionObservation(state: GameState, priority: number): InitiativeObservation {
  const cut = interiorCut(state)!;
  const sec = cut.security;
  const trust = Math.round(sec.trust);
  const safety = Math.round(sec.safety);

  const opening = sec.pressure > 0.17
    ? 'La intensidad de los controles y la vigilancia está desgastando la confianza ciudadana en la policía y reduciendo la colaboración en la calle.'
    : 'La confianza ciudadana en la policía se ha resentido y, sin cooperación vecinal, resulta más difícil prevenir e investigar los delitos.';

  const summary =
    opening
    + ' Te recomiendo reforzar la financiación de Asuntos internos para mejorar la supervisión y recuperar crédito de forma progresiva.'
    + ' También podemos revisar Controles de identidad o la Ley de seguridad ciudadana si quieres aliviar la tensión con la población.';

  return {
    situationId: 'interior/supervision',
    kind: 'recomendación',
    objective: { kind: 'interior', topicId: 'supervision' },
    title: 'Confianza policial y supervisión interna',
    summary,
    priority,
    persistence: 2,
    facts: [
      { label: INTERIOR_CONCEPTS.policeTrust.label, value: trust, unit: '/100' },
      { label: INTERIOR_CONCEPTS.perceivedSafety.label, value: safety, unit: '/100' },
    ],
    references: [
      { kind: 'ministry-budget', id: 'interior/asuntos-internos' },
      { kind: 'law', id: 'controles-identidad' },
      { kind: 'law', id: 'seguridad-ciudadana' },
      { kind: 'nation-subject', id: 'seguridad' },
      { kind: 'issue', id: 'libertades' },
    ],
    action: { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/asuntos-internos' } },
  };
}

function buildInvestigationObservation(state: GameState, priority: number): InitiativeObservation {
  const cut = interiorCut(state)!;
  const sec = cut.security;
  const estimated = Math.round(estimatedRate(sec));
  const recorded = Math.round(recordedRate(sec));
  const openingEstimated = Math.round(estimatedRate(state.interior!.opening.security));
  const clearancePct = Math.round(solvedShare(sec));

  const opening = clearancePct < 38
    ? `La delincuencia estimada ha repuntado respecto al inicio de la legislatura (de ${fmt(openingEstimated)} a ${fmt(estimated)} delitos por 100.000 habitantes al año) y a la policía le cuesta resolver los casos denunciados.`
    : `La delincuencia estimada ha repuntado respecto al inicio de la legislatura (de ${fmt(openingEstimated)} a ${fmt(estimated)} delitos por 100.000 habitantes al año) y conviene reforzar nuestra capacidad de investigación.`;

  const summary =
    opening
    + ' Te propongo ampliar la financiación de Investigación criminal para mejorar la resolución de delitos y reforzar la disuasión, apoyándola si lo ves oportuno con Ciberseguridad y Policía financiera y económica.';

  return {
    situationId: 'interior/investigacion',
    kind: 'recomendación',
    objective: { kind: 'interior', topicId: 'investigacion' },
    title: 'Repunte de la delincuencia e investigación',
    summary,
    priority,
    persistence: 2,
    facts: [
      { label: INTERIOR_CONCEPTS.estimatedCrimeRate.label, value: estimated, unit: 'por 100.000 hab.' },
      { label: INTERIOR_CONCEPTS.recordedCrimeRate.label, value: recorded, unit: 'por 100.000 hab.' },
      { label: INTERIOR_CONCEPTS.crimeClearance.label, value: clearancePct, unit: '%' },
    ],
    references: [
      { kind: 'ministry-budget', id: 'interior/investigacion' },
      { kind: 'ministry-budget', id: 'interior/ciberseguridad' },
      { kind: 'nation-subject', id: 'seguridad' },
      { kind: 'issue', id: 'seguridad' },
    ],
    action: { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/investigacion' } },
  };
}

function buildEmergencyObservation(state: GameState, priority: number): InitiativeObservation {
  const interior = state.interior!;
  const cut = interiorCut(state)!;
  const emergency = Math.round(cut.security.emergency);
  const incident = interior.incident && interior.incident.endsOn > state.currentDate ? interior.incident : undefined;
  const regionName = incident ? state.territorialEconomy?.regions[incident.regionId]?.name : undefined;
  const incidentKind = incident?.kind === 'incendio' ? 'incendio' : incident?.kind === 'temporal' ? 'temporal severo' : 'siniestro grave';

  const opening = incident && regionName
    ? `El ${incidentKind} en ${regionName} mantiene bajo tensión a los equipos de emergencia y se prevé que la situación siga abierta hasta el ${formatSpanishDateLong(incident.endsOn)}.`
    : 'La red de emergencias dispone de poco margen para responder con rapidez si se produce un incendio o un temporal grave.';

  const emergencyOption = incident
    ? ' Al haber un episodio grave en curso, también puedes estudiar en Legislación si conviene declarar el estado de emergencia.'
    : '';

  const summary =
    opening
    + ' Conviene revisar la financiación de Servicios de emergencias 112 —junto con Bomberos y Protección Civil— y valorar nuevas estaciones o centrales en Construcción.'
    + emergencyOption;

  const references: NewsReference[] = [
    { kind: 'ministry-budget', id: 'interior/112' },
    { kind: 'ministry-budget', id: 'interior/bomberos' },
    { kind: 'ministry-tab', id: 'interior/construccion' },
    ...(incident ? [{ kind: 'region' as const, id: incident.regionId }] : []),
    { kind: 'issue', id: 'seguridad' },
  ];

  return {
    situationId: 'interior/emergencias',
    kind: incident ? 'advertencia' : 'recomendación',
    objective: { kind: 'interior', topicId: 'emergencias' },
    title: incident && regionName ? `Respuesta ante emergencias · ${regionName}` : 'Capacidad de respuesta ante emergencias',
    summary,
    priority,
    persistence: 2,
    facts: [
      { label: 'Respuesta emergencias', value: emergency, unit: '/100' },
    ],
    references,
    action: { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/112' } },
  };
}

/**
 * Builds natural, grounded ministerial initiatives for Interior while preserving the exact same
 * triggers, situationIds, objectives, priorities, and persistence rules as interiorTopics().
 */
export function interiorInitiatives(state: GameState): InitiativeObservation[] {
  if (!state.interior || !interiorCut(state)) return [];
  return interiorTopics(state)
    .filter(topic => topic.priority >= 59 && !topic.billId)
    .map((topic): InitiativeObservation => {
      switch (topic.id) {
        case 'tramitacion': return buildAsylumObservation(state, topic.priority);
        case 'cobertura': return buildCoverageObservation(state, topic.priority);
        case 'supervision': return buildSupervisionObservation(state, topic.priority);
        case 'investigacion': return buildInvestigationObservation(state, topic.priority);
        case 'emergencias': return buildEmergencyObservation(state, topic.priority);
        default:
          return {
            situationId: 'interior/' + topic.id,
            kind: 'recomendación',
            objective: { kind: 'interior', topicId: topic.id },
            title: topic.title,
            summary: topic.summary,
            priority: topic.priority,
            persistence: 2,
            facts: [],
            references: topic.references,
            action: { kind: 'reference', reference: topic.references[0] ?? { kind: 'ministry', id: 'interior' } },
          };
      }
    });
}
