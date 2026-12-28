import { applyPersonalMovements, personalBalanceUSD, type PersonalMovement } from '../personalFinances';
import type { GameState } from '../types';
import { propertyUnavailable } from '../wellbeing/activities';
import { updateEstateComfort } from '../wellbeing/propertyBenefits';

export type PersonalTransfer = { fromId: string; toId: string } & (
  { kind: 'money'; amountUSD: number } | { kind: 'property'; propertyId: string }
);

export function canTransferPersonally(state: GameState, personId: string) {
  return state.civic.contacts.some(person => person.id === personId && person.age >= 18 && !person.deceased && !person.custodyCaseId);
}

/** Review the entire package before applying any movement. Receipts cannot finance its own payments. */
export function personalExchangeProblem(state: GameState, transfers: readonly PersonalTransfer[]) {
  const outgoing = new Map<string, number>();
  const incoming = new Map<string, number>();
  const assets = new Set<string>();
  for (const transfer of transfers) {
    const { fromId, toId } = transfer;
    if (fromId === toId || !canTransferPersonally(state, fromId) || !canTransferPersonally(state, toId))
      return 'Una de las partes no puede realizar esta operación personal.';
    if (transfer.kind === 'property') {
      if (assets.has(transfer.propertyId)) return 'Un mismo bien solo puede entregarse una vez.';
      if (!state.personalFinances?.properties.some(row => row.id === transfer.propertyId && row.ownerId === fromId))
        return 'Quien ofrece ese bien ya no es su titular.';
      assets.add(transfer.propertyId);
    } else {
      if (!Number.isSafeInteger(transfer.amountUSD) || transfer.amountUSD <= 0) return 'Indica un importe positivo en dólares enteros.';
      outgoing.set(fromId, (outgoing.get(fromId) ?? 0) + transfer.amountUSD);
      incoming.set(toId, (incoming.get(toId) ?? 0) + transfer.amountUSD);
    }
  }
  const playerId = state.constitution.playerPersonId;
  for (const [id, amount] of outgoing) {
    if (!Number.isSafeInteger(amount) || amount > (personalBalanceUSD(state, id) ?? 0))
      return id === playerId ? 'No tienes dinero disponible para todos los pagos acordados.' : 'La otra parte no dispone de ese importe en efectivo.';
  }
  for (const [id, amount] of incoming) {
    const aggregate = state.personalFinances?.balancesUSD[id];
    if (aggregate === undefined || !Number.isSafeInteger(aggregate - (outgoing.get(id) ?? 0) + amount))
      return 'No se puede registrar el importe resultante en una de las cuentas.';
  }
}

export function executePersonalExchange(state: GameState, transfers: readonly PersonalTransfer[], agreementId: string) {
  if (!transfers.length || personalExchangeProblem(state, transfers)) return state;
  const finances = state.personalFinances!;
  const ownerId = state.constitution.playerPersonId;
  const moves: PersonalMovement[] = [];
  const properties = new Map<string, { toId: string; fromId: string }>();
  const name = (id: string) => state.civic.contacts.find(person => person.id === id)?.name ?? 'la otra parte';
  let next = state;
  transfers.forEach((transfer, index) => {
    const { fromId, toId } = transfer;
    const id = `${agreementId}/${index + 1}`;
    const date = state.currentDate;
    if (transfer.kind === 'money') {
      moves.push({ id: `${id}/cargo`, ref: agreementId, personId: fromId, date, kind: 'transferencia',
        amountUSD: -transfer.amountUSD, description: `Pago a ${name(toId)}` });
      moves.push({ id: `${id}/abono`, ref: agreementId, personId: toId, date, kind: 'transferencia',
        amountUSD: transfer.amountUSD, description: `Ingreso de ${name(fromId)}` });
    } else {
      const property = finances.properties.find(row => row.id === transfer.propertyId)!;
      properties.set(property.id, transfer);
      if (fromId === ownerId) next = propertyUnavailable(next, property.id);
      const description = toId === ownerId ? `Recibes ${property.name} de ${name(fromId)}` : `Entregas ${property.name} a ${name(toId)}`;
      if (fromId === ownerId || toId === ownerId)
        moves.push({ id, ref: property.id, personId: ownerId, date, kind: 'cesion-propiedad', amountUSD: 0, description });
    }
  });
  // Post debits first so even exceptionally large reciprocal transfers have no transient overflow.
  next = applyPersonalMovements(next, moves.sort((a, b) => Math.sign(a.amountUSD) - Math.sign(b.amountUSD)));
  if (!properties.size) return next;
  return updateEstateComfort({ ...next, personalFinances: { ...next.personalFinances!, properties: finances.properties.map(property => {
    const transfer = properties.get(property.id);
    return transfer ? { ...property, ownerId: transfer.toId, ownership: { date: state.currentDate, fromId: transfer.fromId, agreementId } } : property;
  }) } });
}
