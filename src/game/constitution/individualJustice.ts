import { currentValue } from '../policies';
import type { GameState } from '../types';
import type { JudicialCategory } from '../justice/cases/types';
import { constitutionalLawConflict } from './ordinaryLaw';
import { canTakeDirectExecutiveDecision } from './rules';

export function applicableJudicialLaw(state: GameState, lawId: string, fallback: number) {
  const value = currentValue(state.civic, lawId);
  return constitutionalLawConflict(state, { lawId, value, amended: false }) ? fallback : value;
}

export function capitalSentenceAllowed(state: GameState, category: JudicialCategory, severity: number) {
  const provision = state.constitution.provisions['pena-muerte'];
  return provision !== 'abolida' && applicableJudicialLaw(state, 'pena-capital', 0) === 1
    && (category === 'contra-personas' || category === 'terrorismo') && severity >= (provision === 'excepcional' ? .98 : .95);
}

export function provisionalDays(state: GameState, executiveOrder = false) {
  if (executiveOrder) return 7;
  return { plenas: 14, limitadas: 24, suspendidas: 36 }[state.constitution.provisions['garantias-judiciales']];
}

export function canOrderExecutiveDetention(state: GameState) {
  const p = state.constitution.provisions;
  return canTakeDirectExecutiveDecision(state) && p['garantias-judiciales'] === 'suspendidas'
    && p['independencia-judicial'] !== 'independiente' && applicableJudicialLaw(state, 'seguridad-ciudadana', 0) >= 2;
}

/** The regulated regime requires an institutional review. The broad variant delegates clemency to the competent executive. */
export function executiveClemencyAuthority(state: GameState): 'estado' | 'gobierno' | undefined {
  if (!canTakeDirectExecutiveDecision(state) || applicableJudicialLaw(state, 'regimen-indultos', 0) < 2) return;
  const { headOfState, provisions, playerPersonId } = state.constitution;
  return headOfState?.personId === playerPersonId && provisions['poderes-estado'] !== 'ceremonial' ? 'estado' : 'gobierno';
}
