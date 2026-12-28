import { companyActions } from './actions/companies';
import { economyActions } from './actions/economy';
import { estateActions } from './actions/estate';
import { financeActions } from './actions/finance';
import { judicialActions } from './actions/judicial';
import { politicalActions } from './actions/politics';
import { proposalActions } from './actions/proposals';
import { societyActions } from './actions/society';
import { secretActions } from './actions/confidentialDocuments';
import { territorialActions } from './actions/territory';
import { wellbeingActions } from './actions/wellbeing';
import { calendarAction } from './calendar';
import { unavailable, type DebugAction, type DebugContext, type DebugControls, type DebugField, type DebugParams, type DebugResult } from './types';

export const debugActions: readonly DebugAction[] = [
  ...judicialActions, ...financeActions, ...estateActions, ...wellbeingActions, ...economyActions, ...politicalActions, ...societyActions,
  ...proposalActions, ...secretActions, ...territorialActions, ...companyActions, calendarAction,
];

export const debugFieldValue = (field: DebugField, values: DebugParams) => values[field.id] ?? field.initial ?? '';

function validateField(field: DebugField, value: string) {
  if (field.kind === 'select') {
    if (!field.options.length) return `No hay opciones disponibles para «${field.label}».`;
    if (!field.options.some(option => option.value === value)) return `Selecciona una opción vigente en «${field.label}».`;
    return;
  }
  const parsed = Number(value);
  if (!value.trim() || !Number.isFinite(parsed) || parsed < field.min || parsed > field.max
    || field.integer && !Number.isSafeInteger(parsed)) {
    return `«${field.label}» requiere un ${field.integer ? 'entero' : 'número'} entre ${field.min} y ${field.max}.`;
  }
}

export function debugAvailability(action: DebugAction, context: DebugContext) {
  if (context.state.phase !== 'playing') return 'Abre una campaña para usar la herramienta.';
  if (context.state.campaignEnd) return 'La campaña ya ha terminado.';
  return action.unavailable?.(context);
}

export async function runDebugAction(id: string, context: DebugContext, input: DebugParams, controls: DebugControls = {}): Promise<DebugResult> {
  const action = debugActions.find(action => action.id === id);
  if (!action) return unavailable('La actuación ya no existe.');
  try {
    const reason = debugAvailability(action, context);
    if (reason) return unavailable(reason);
    if (controls.signal?.aborted) return unavailable('La actuación se ha cancelado.');
    const fields = action.fields?.(context, input) ?? [];
    const values: Record<string, string> = {};
    for (const field of fields) {
      const value = debugFieldValue(field, input);
      const error = validateField(field, value);
      if (error) return unavailable(error);
      values[field.id] = value;
    }
    return await action.run(context, values, controls);
  } catch (error) {
    return { status: 'failed', message: error instanceof Error ? error.message : 'Error inesperado durante la actuación.' };
  }
}
