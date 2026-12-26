import type { InitiativeObservation } from '../initiativeTypes';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { territorialNeeds } from './needs';
import { controlsServiceRegion, sameTerritorialTarget, territorialKey, territorialServiceIds, territorialServices,
  type TerritorialMinistry, type TerritorialTarget } from './orders';
import { territorialMeasure, territorialReferences } from './outcomes';

const warning = .22;

export function territorialInitiativeReview(state: GameState, target: TerritorialTarget, geography?: TransportGeography) {
  if (!controlsServiceRegion(state, target.regionId, geography)) return 'no disponible';
  const measure = territorialMeasure(state, target);
  if (!measure) return 'no disponible';
  if (measure.concern < warning) return 'resuelta';
  const active = state.territorialManagement?.reinforcements.find(order => sameTerritorialTarget(order, target));
  if (active && state.finance?.entries.some(entry => entry.kind === 'gasto' && !!entry.territorialPurchase && entry.amount > 0
    && entry.date === state.finance?.current.date && entry.ref === territorialKey(target) + '/' + active.startsOn)) return 'en ejecución';
  return 'pendiente';
}

/** The usual initiative ledger controls frequency and opening/closing; this holds no independent history. */
export function territorialObservations(state: GameState, ministry: TerritorialMinistry, geography?: TransportGeography): InitiativeObservation[] {
  const close = state.finance?.monthly.at(-1);
  if (!close) return [];
  return territorialServiceIds.filter(service => territorialServices[service].ministry === ministry)
    .flatMap(service => territorialNeeds(state, service, geography).flatMap(({ regionId }) => {
      const target = { service, regionId };
      const measure = territorialMeasure(state, target);
      if (!measure || measure.concern < warning || territorialInitiativeReview(state, target, geography) === 'en ejecución') return [];
      const name = territorialServices[service].name;
      const place = state.territorialEconomy!.regions[regionId].name;
      const references = territorialReferences(target);
      const formattedMeasure = measure.unit === '/100'
        ? `${Math.round(measure.value)}/100`
        : `${measure.value.toLocaleString('es-ES', { maximumFractionDigits: 1 })} ${measure.unit}`.trim();
      return [{
        situationId: 'servicio-territorial/' + territorialKey(target),
        objective: { kind: 'territorial-service', ...target }, kind: 'recomendación',
        title: place + ' · Refuerzo de ' + name.toLocaleLowerCase('es'),
        summary: `En ${place}, ${measure.label.toLocaleLowerCase('es')} se sitúa en ${formattedMeasure} según los datos del último mes. Desde la actuación territorial puede aprobar un refuerzo específico para esta región o mantener el reparto nacional automático.`,
        action: { kind: 'reference', reference: references[2] }, references,
        priority: Math.round(47 + 20 * measure.concern), persistence: 3,
        facts: [{ label: measure.label, value: measure.value, unit: measure.unit }],
      } satisfies InitiativeObservation];
    })).sort((a, b) => b.priority - a.priority || a.situationId.localeCompare(b.situationId)).slice(0, 2);
}
