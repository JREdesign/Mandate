import { addDays } from './calendar';
import { LAW_BY_ID } from './civicData';
import { positionExplanation } from './opinions';
import { lawTitle, round1 } from './policies';
import { mapRelationshipModifiers, relationshipModifiers, relationshipRepresentatives, setRelationshipModifier } from './relationships';
import type { GameState, PendingBill } from './types';

export function recordBillDebate(state: GameState, bill: PendingBill, refresh = false): GameState {
  const id = `propuesta-${bill.id}`;
  return relationshipRepresentatives(state.civic).reduce((next, { contact, owner }) => {
    const previous = refresh && relationshipModifiers(state, owner).find(row => row.id === id);
    if (refresh && !previous) return next;
    const position = positionExplanation(contact, bill, state).value;
    return setRelationshipModifier(next, owner, id, { id, label: `Propuesta · ${LAW_BY_ID[bill.lawId].title}`,
      value: round1(position * .07), expiresOn: previous ? previous.expiresOn : addDays(state.currentDate, 21), detail: lawTitle(bill) });
  }, state);
}

export function closeBillDebate(state: GameState, bill: Pick<PendingBill, 'id' | 'lawId'>, withdrawnOn?: string): GameState {
  return mapRelationshipModifiers(state, rows => rows.flatMap(row => row.id !== `propuesta-${bill.id}` ? [row] : withdrawnOn ? [{
    ...row, id: `memoria-${bill.id}`, label: `Recuerda la propuesta · ${LAW_BY_ID[bill.lawId].title}`,
    value: Math.min(0, row.value), expiresOn: addDays(withdrawnOn, 30),
  }] : []));
}
