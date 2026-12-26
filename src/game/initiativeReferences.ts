import { justiceConcernBudgetArea } from './justice/observations';
import type { InitiativeAction, InitiativeActor, InitiativeObservation } from './initiativeTypes';
import type { NewsReference } from './types';

type FiscalObjective = Extract<InitiativeObservation['objective'], { kind: 'finance' }>;

const treasury = (id: string): NewsReference => ({ kind: 'treasury-section', id });

function fiscalReference({ actor, id }: FiscalObjective, author: InitiativeActor): NewsReference | undefined {
  switch (id) {
    case 'liquidez':
    case 'vencimiento': return treasury('debt-calendar');
    case 'pago': return { kind: 'person', id: author.personId };
    case 'saldo':
    case 'ajuste': return treasury('expense');
    case 'amortizar': return treasury('creditors');
    case 'iva':
    case 'precios': return { kind: 'law', id: 'iva' };
    case 'sociedades': return { kind: 'law', id: 'sociedades' };
    case 'recursos': return actor === 'hacienda' ? treasury('expense') : { kind: 'ministry-tab', id: `${actor}/presupuestos` };
  }
}

/** Improve the destination of a recorded reference without changing the observation that the engine follows. */
export function initiativeReading(observation: InitiativeObservation, actor: InitiativeActor) {
  const { action, objective } = observation;
  let destination: NewsReference | undefined;
  const related: NewsReference[] = [];
  let note: string | undefined;
  if (objective.kind === 'finance') {
    destination = fiscalReference(objective, actor);
    if (objective.id === 'pago') {
      note = 'Las condiciones de financiación se comprueban con la entidad y se confirman en una reunión.';
      related.push(treasury('debt-calendar'));
    }
    if (objective.id === 'saldo' || objective.id === 'ajuste') {
      related.push(treasury('accounts'), { kind: 'law', id: 'iva' });
    }
    if (objective.id === 'recursos' && objective.actor === 'hacienda') {
      note = 'El informe muestra el gasto ejecutado. Esta consulta no ofrece un ajuste de financiación para la cartera.';
    }
  } else if (objective.kind === 'justicia') {
    const area = justiceConcernBudgetArea(objective.topicId);
    if (area) destination = { kind: 'ministry-budget', id: `justicia/${area}` };
    related.push({ kind: 'nation-subject', id: 'seguridad:justicia' });
  } else if (objective.kind === 'market') {
    const { id, signal } = objective;
    if (signal === 'labor') {
      destination = { kind: 'region-employment', id };
      note = 'El cuadro regional permite seguir la escasez por cualificación. La recomendación no incorpora una decisión directa de contratación.';
    } else if (signal === 'tourism') {
      destination = { kind: 'nation-subject', id: `economia:turismo:${id}` };
      note = 'Puedes consultar la presión turística y el acceso de la región. Esta ficha no permite fijar su afluencia.';
    } else if (signal !== 'discovery') {
      const product = signal === 'supply' ? id : `act/${id}`;
      destination = { kind: 'nation-subject', id: `economia:comercio:${product}` };
    }
  } else if (objective.kind === 'company' || objective.kind === 'sector-business' && objective.signal === 'employment') {
    note = 'Puedes consultar la situación y pedir una cita con la persona firmante si está disponible.';
  }
  const currentAction: InitiativeAction = action.kind === 'reference' && destination ? { kind: 'reference', reference: destination } : action;
  return { action: currentAction, references: [...related, ...observation.references], note };
}
