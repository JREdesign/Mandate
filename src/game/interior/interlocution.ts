import { LAW_BY_ID } from '../civicData';
import { MAX_LEVEL, requestedFundingLevel } from '../budgetLevels';
import { INTERIOR_CONCEPTS, formatSpanishInteger } from '../concepts';
import type { DialogueTopic } from '../interlocution';
import { interiorLevel, officerTarget } from './budget';
import { interiorCut } from './model';
import { INTERIOR_BY_AREA, type InteriorArea } from './profile';
import { estimatedRate } from './security';
import type { CivicIssue, GameState } from '../types';

export function interiorTopics(state: GameState): DialogueTopic[] {
  const cut = interiorCut(state);
  const interior = state.interior;
  if (!cut || !interior) return [];
  const topics: DialogueTopic[] = state.civic.bills.flatMap(bill => {
    const law = LAW_BY_ID[bill.lawId];
    if (law?.ministry !== 'interior') return [];
    return [{ id: 'medida-' + bill.id, title: law.title, issue: law.issue, summary: law.summary,
      priority: 58 + state.civic.attention[law.issue] * .33, ministryId: 'interior', billId: bill.id,
      references: [{ kind: 'law', id: law.id }], demand: { kind: 'bill', billId: bill.id, lawId: law.id } }];
  });
  const add = (id: string, title: string, issue: CivicIssue, area: InteriorArea, priority: number, summary: string) => {
    const current = interiorLevel(state, area);
    topics.push({
      id, title, issue, priority, summary, ministryId: 'interior',
      references: [{ kind: 'ministry-budget', id: 'interior/' + area }, { kind: 'ministry', id: 'interior' }],
      demand: current < MAX_LEVEL ? {
        kind: 'allocation', ministryId: 'interior', area, baseline: current, threshold: requestedFundingLevel(current, priority),
        label: 'Mantener el refuerzo de ' + INTERIOR_BY_AREA[area][1].toLocaleLowerCase('es') + ' hasta consolidar la financiación mensual.',
      } : undefined,
    });
  };
  const sec = cut.security;
  const pressure = estimatedRate(sec) / Math.max(1, estimatedRate(interior.opening.security));
  add('cobertura', 'Cobertura policial y efectivos', 'seguridad', 'publica',
    39 + Math.max(0, 76 - sec.coverage) * 1.8 + Math.max(0, (officerTarget(state) - sec.officers) / 3000),
    'La cobertura policial se sitúa en ' + Math.round(sec.coverage) + '/100 con ' + formatSpanishInteger(sec.officers) + ' agentes en servicio.');
  if (sec.trust < 65 || sec.pressure > .17) add('supervision', 'Supervisión de actuaciones policiales', 'libertades', 'asuntos-internos',
    40 + Math.max(0, 65 - sec.trust) * 1.6 + sec.pressure * 21, 'La confianza ciudadana en la policía se sitúa en ' + Math.round(sec.trust) + '/100.');
  if (pressure > 1.025) add('investigacion', 'Investigación y repunte de la delincuencia', 'seguridad', 'investigacion',
    56 + Math.min(20, (pressure - 1) * 100), 'La tasa estimada de delitos sube hasta ' + formatSpanishInteger(estimatedRate(sec)) + ' por 100.000 habitantes al año.');
  if (interior.incident && interior.incident.endsOn > state.currentDate || sec.emergency < 65) {
    add('emergencias', 'Capacidad de respuesta ante emergencias', 'seguridad', '112', 55 + Math.max(0, 72 - sec.emergency),
      'La capacidad de respuesta ante emergencias se sitúa en ' + Math.round(sec.emergency) + '/100.');
    if (interior.incident) topics.at(-1)?.references.push({ kind: 'region', id: interior.incident.regionId });
  }
  if (cut.migration.asylumPending > (cut.migration.asylumApplications || 12_000) * 12)
    add('tramitacion', INTERIOR_CONCEPTS.asylumPending.label, 'integracion', 'migratoria', 68,
      'Hay ' + formatSpanishInteger(cut.migration.asylumPending) + ' solicitudes de asilo pendientes de respuesta.');
  return topics;
}
