import type { GameState } from '../types';
import { isAid, representedCreditor, type Creditor } from './credit';
import { quoteDebt, type Operation, type Request } from './debt';
import { byDue, openObligation } from './maturities';

export const financeMeetingActions = {
  'solicitar-préstamo': { kind: 'emisión', title: 'Solicitar un préstamo', description: 'Consulta cuánto puede prestar la entidad y a qué tipo de interés.' },
  'devolver-parte': { kind: 'amortización', title: 'Devolver parte de la deuda', description: 'Devuelva por adelantado una parte del préstamo con dinero de las arcas públicas.' },
  'liquidar-préstamo': { kind: 'liquidación', title: 'Liquidar un préstamo', description: 'Devuelva el importe restante del préstamo y todos los intereses pendientes.' },
  'refinanciar-préstamo': { kind: 'refinanciación', title: 'Refinanciar una deuda', description: 'Compara el préstamo actual con el que ofrece esta entidad.' },
  'negociar-asistencia': { kind: 'asistencia', title: 'Negociar asistencia financiera', description: 'Consulte el apoyo que ofrece la entidad cuando el Estado tiene dificultades financieras.' },
} as const satisfies Record<string, { kind: Operation; title: string; description: string }>;

export type FinanceMeetingAction = keyof typeof financeMeetingActions;
export const financeActionIds = Object.keys(financeMeetingActions) as FinanceMeetingAction[];
export const isFinanceAction = (action: string): action is FinanceMeetingAction => Object.hasOwn(financeMeetingActions, action);

export function negotiableDebts(state: GameState, creditor: Creditor, action: FinanceMeetingAction) {
  const debts = state.finance?.debts ?? [];
  if (action === 'refinanciar-préstamo') return debts.filter(debt => debt.principal > 0).sort(byDue);
  if (action === 'devolver-parte' || action === 'liquidar-préstamo') {
    return debts.filter(debt => debt.creditor === creditor && (action === 'liquidar-préstamo' ? openObligation(debt) : debt.principal > 0)).sort(byDue);
  }
  return [];
}

export function financeActionOffered(state: GameState, personId: string, action: FinanceMeetingAction) {
  const creditor = representedCreditor(state, personId);
  if (!state.finance || !creditor) return false;
  switch (action) {
    case 'solicitar-préstamo': return !isAid(creditor);
    case 'negociar-asistencia': return isAid(creditor);
    case 'refinanciar-préstamo': return !isAid(creditor) && negotiableDebts(state, creditor, action).length > 0;
    case 'devolver-parte':
    case 'liquidar-préstamo': return negotiableDebts(state, creditor, action).length > 0;
  }
}

export type NegotiatedQuote = ReturnType<typeof quoteDebt>;
export interface FinanceConfirmation {
  action: FinanceMeetingAction;
  meetingId: string;
  request: Request;
  quote: NegotiatedQuote;
}

export function negotiationQuote(state: GameState, personId: string, action: FinanceMeetingAction, request: Request) {
  const creditor = representedCreditor(state, personId);
  if (!state.finance || !creditor || request.creditor !== creditor || request.kind !== financeMeetingActions[action].kind
    || !financeActionOffered(state, personId, action)) return;
  const quote = quoteDebt(state, request, personId);
  if (!quote.error && action === 'devolver-parte' && request.amount >= (quote.before?.principal ?? 0)) {
    return { ...quote, error: 'Para pagar todo el principal y dejar el préstamo liquidado, elige Liquidar un préstamo.' };
  }
  return quote;
}

export function sameNegotiatedQuote(reviewed: NegotiatedQuote, current: NegotiatedQuote) {
  const terms = ['rate', 'term', 'maturity', 'limit', 'interest', 'cost', 'cashAfter', 'debtAfter'] as const;
  const original = ['principal', 'unpaid', 'rate', 'due', 'status', 'creditor'] as const;
  return terms.every(key => reviewed[key] === current[key]) && original.every(key => reviewed.before?.[key] === current.before?.[key]);
}
