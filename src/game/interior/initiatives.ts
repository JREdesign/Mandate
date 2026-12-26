import { formatCalendarDateShort } from '../calendar';
import { ASYLUM_ADMIN_WEIGHTS_NOTE } from '../concepts';
import type { InitiativeFact, InitiativeObservation } from '../initiativeTypes';
import { clamp } from '../policies';
import type { GameState, NewsReference } from '../types';
import { officerTarget } from './budget';
import { interiorTopics } from './interlocution';
import { interiorCut } from './model';
import { effectiveService, estimatedRate, recordedRate, solvedShare } from './security';
import type { InteriorState } from './types';

const integer = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const fmt = (value: number) => integer.format(Math.round(value));

/**
 * Exact live administrative capacity ratio used by settleMigration in src/game/interior/model.ts:
 * clamp(0.65 * migratoria + 0.21 * fronteras + 0.14 * proteccion, 0, 1.5).
 */
export function asylumAdminCapacity(interior: InteriorState): number {
  return clamp(
    0.65 * effectiveService(interior, 'migratoria')
    + 0.21 * effectiveService(interior, 'fronteras')
    + 0.14 * effectiveService(interior, 'proteccion'),
    0,
    1.5,
  );
}

function buildAsylumObservation(state: GameState, priority: number): InitiativeObservation {
  const interior = state.interior!;
  const cut = interiorCut(state)!;
  const previous = interior.monthly.length >= 2 ? interior.monthly.at(-2) : interior.monthly.length === 1 ? interior.opening : undefined;
  const pending = cut.migration.asylumPending;
  const monthlyApps = cut.migration.asylumApplications;
  const granted = cut.migration.asylumGranted;
  const adminPct = Math.round(asylumAdminCapacity(interior) * 100);
  const backlogMonths = monthlyApps > 0 ? Math.round(pending / monthlyApps) : undefined;

  let trendSentence = '';
  if (previous) {
    const delta = pending - previous.migration.asylumPending;
    if (delta >= 500) {
      trendSentence = ` Respecto al mes anterior, el volumen acumulado ha aumentado en ${fmt(delta)} solicitudes.`;
    } else if (delta <= -500) {
      trendSentence = ` Aunque el volumen acumulado se ha reducido en ${fmt(Math.abs(delta))} solicitudes frente al mes anterior, sigue muy por encima de la capacidad ordinaria.`;
    } else {
      trendSentence = ' El volumen acumulado se mantiene prácticamente sin cambios respecto al mes anterior.';
    }
  }

  const flowNote = monthlyApps > 0
    ? ` En el último mes entraron ${fmt(monthlyApps)} nuevas solicitudes${backlogMonths ? ` (una bolsa equivalente a unos ${backlogMonths} meses de entrada)` : ''} y se concedieron ${fmt(granted)} resoluciones favorables.`
    : '';

  const summary =
    `El ministerio acumula ${fmt(pending)} solicitudes de asilo pendientes de resolución.${flowNote}${trendSentence}`
    + ` La capacidad administrativa actual se sitúa en el ${adminPct} % de la referencia ordinaria.`
    + ' Le recomiendo revisar la financiación de Policía migratoria para reforzar gradualmente el ritmo de resolución durante los próximos meses.'
    + ` ${ASYLUM_ADMIN_WEIGHTS_NOTE}`
    + ' Si además desea modificar los criterios de entrada, concesión o situación administrativa, puede revisar Derecho de asilo, Ley de extranjería, Regularización administrativa o Adquisición de nacionalidad en Legislación.';

  const facts: InitiativeFact[] = [
    { label: 'Solicitudes de asilo pendientes', value: pending, unit: 'solicitudes' },
    { label: 'Nuevas solicitudes del mes', value: monthlyApps, unit: 'solicitudes/mes' },
    { label: 'Concesiones de asilo del mes', value: granted, unit: 'concesiones/mes' },
    { label: 'Capacidad de tramitación', value: adminPct, unit: '%' },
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
    title: 'Solicitudes de asilo pendientes',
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
  const gapText = gap > 500
    ? ` Faltan unos ${fmt(gap)} agentes para alcanzar el objetivo legal de ${fmt(target)}, que se cubre de forma progresiva con la formación y las bajas mensuales.`
    : '';
  const summary =
    `La cobertura policial disponible se sitúa en ${coverage}/100 con ${fmt(sec.officers)} agentes en servicio.${gapText}`
    + ' Le recomiendo revisar la financiación de Seguridad pública para sostener el patrullaje y el equipamiento operativo.'
    + ' Si busca ampliar la plantilla a medio plazo o reforzar instalaciones, puede ajustar el Objetivo de plantilla policial en Legislación o revisar las comisarías en Construcción.';

  return {
    situationId: 'interior/cobertura',
    kind: 'recomendación',
    objective: { kind: 'interior', topicId: 'cobertura' },
    title: 'Cobertura policial y efectivos',
    summary,
    priority,
    persistence: 2,
    facts: [
      { label: 'Cobertura policial', value: coverage, unit: '/100' },
      { label: 'Agentes en servicio', value: sec.officers, unit: 'agentes' },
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
  const pressureNote = sec.pressure > 0.17
    ? ' La presión derivada de controles, vigilancia o restricciones operativas está erosionando la cooperación ciudadana.'
    : '';
  const summary =
    `La confianza ciudadana en la policía se sitúa en ${trust}/100 (seguridad percibida en ${safety}/100).${pressureNote}`
    + ' Le recomiendo reforzar la financiación de Asuntos internos para fortalecer la supervisión y recuperar confianza de forma progresiva en los próximos meses.'
    + ' También conviene revisar en Legislación el alcance de Controles de identidad y Seguridad ciudadana si desea reducir la fricción con la población.';

  return {
    situationId: 'interior/supervision',
    kind: 'recomendación',
    objective: { kind: 'interior', topicId: 'supervision' },
    title: 'Confianza policial y supervisión interna',
    summary,
    priority,
    persistence: 2,
    facts: [
      { label: 'Confianza policial', value: trust, unit: '/100' },
      { label: 'Seguridad percibida', value: safety, unit: '/100' },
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
  const summary =
    `La tasa estimada de delitos ha subido hasta ${fmt(estimated)} por 100.000 habitantes al año (frente a ${fmt(openingEstimated)} al inicio de la campaña), con ${fmt(recorded)} delitos registrados por 100.000 habitantes y un esclarecimiento del ${clearancePct} %.`
    + ' Le recomiendo revisar la financiación de Investigación criminal para reforzar la resolución de delitos y mejorar el efecto disuasorio en los próximos meses, complementándola si procede con Ciberseguridad y Policía financiera y económica.';

  return {
    situationId: 'interior/investigacion',
    kind: 'recomendación',
    objective: { kind: 'interior', topicId: 'investigacion' },
    title: 'Repunte de la delincuencia e investigación',
    summary,
    priority,
    persistence: 2,
    facts: [
      { label: 'Tasa estimada de delitos', value: estimated, unit: 'por 100.000 hab.' },
      { label: 'Delitos registrados', value: recorded, unit: 'por 100.000 hab.' },
      { label: 'Esclarecimiento de delitos', value: clearancePct, unit: '%' },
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
  const incidentLine = incident && regionName
    ? ` Sigue activo un episodio grave (${incidentKind}) en ${regionName} con seguimiento previsto hasta el ${formatCalendarDateShort(incident.endsOn)}.`
    : '';
  const summary =
    `La capacidad de respuesta ante emergencias se sitúa en ${emergency}/100.${incidentLine}`
    + ' Le recomiendo revisar la financiación de Servicios de emergencias 112 —junto con Bomberos y Protección Civil— para sostener la atención ante incidentes graves.'
    + ' También puede valorar nuevas estaciones de bomberos o centrales de emergencias en Construcción y, si existe un episodio activo, consultar la potestad extraordinaria en Legislación.';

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
 * Builds rich, grounded ministerial initiatives for Interior while preserving the exact same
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
