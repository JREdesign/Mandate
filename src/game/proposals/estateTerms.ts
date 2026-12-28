import { addDays } from '../calendar';
import { addNegotiatedCommitment } from '../commitments';
import { personalExchangeProblem } from '../estate/transfers';
import { estateTotals, personalBalanceUSD } from '../personalFinances';
import { clamp } from '../policies';
import { personalRelationship } from '../socialInteractions';
import { personalGreed } from '../wellbeing/model';
import { partiesFor, type OperatingFamily, type ProposalContext } from './catalog';
import type { ProposalSide } from './model';

const usd = (amount: number) => `${amount.toLocaleString('es-ES')} USD`;
const personal = ({ person }: ProposalContext) => ({ kind: 'person' as const, id: person.id });

function valueToInterlocutor(context: ProposalContext, amount: number, side: ProposalSide, delay = 0) {
  const { state, person } = context;
  const { netUSD, cashUSD } = estateTotals(state, person.id);
  const greed = personalGreed(state, person);
  const incentive = 1 - Math.exp(-amount / Math.max(6_000, Math.sqrt(Math.max(0, netUSD)) * 90));
  const rapport = personalRelationship(state, person).value - 50;
  return side === 'offered' ? 63 + incentive * (18 + greed * .20) * (1 - delay / 240)
    : 46 + rapport * .43 - amount / Math.max(1, cashUSD) * (27 + greed * .19) - incentive * 8;
}

export const money: OperatingFamily<'money'> = {
  label: 'Transferencia de dinero', side: 'offered', bilateral: true,
  options: (context, _source, side = 'offered') => {
    const available = personalBalanceUSD(context.state, partiesFor(context, side).fromId) ?? 0;
    return [1, 1_000, 5_000, 15_000, 50_000].filter(amount => side === 'requested' || amount <= available).map(amountUSD => ({ kind: 'money', amountUSD }));
  },
  card: (_context, item) => ({ title: item.days ? 'Pago a plazo' : 'Transferencia personal', category: 'Dinero personal',
    amount: usd(item.amountUSD), detail: item.days ? `En un plazo de ${item.days} días` : 'Al cerrar el acuerdo',
    explanation: item.days ? 'El pago se anota como compromiso. Quien lo ofrece necesitará dinero disponible al pagarlo.'
      : 'El importe se descuenta de una cuenta personal y se abona en la otra al cumplirse las condiciones del intercambio.' }),
  unavailable: (context, item, _source, side = 'offered') => {
    if (!Number.isSafeInteger(item.amountUSD) || item.amountUSD <= 0) return 'Indica un importe positivo en dólares enteros.';
    if (item.days !== undefined && ![30, 60, 90].includes(item.days)) return 'Elige un plazo de 30, 60 o 90 días.';
    return side === 'offered' ? personalExchangeProblem(context.state, [{ ...item, ...partiesFor(context, side) }]) : undefined;
  },
  score: (context, item, _source, side = 'offered') => clamp(valueToInterlocutor(context, item.amountUSD, side, item.days), 2, 98),
  scope: personal,
  goal: item => String(item.days ?? 0),
  transfer: (context, item, side) => ({ kind: 'money', amountUSD: item.amountUSD, ...partiesFor(context, side) }),
  execute: (context, item, id, _source, side = 'offered') => {
    const { state, person } = context;
    if (!item.days) return { state };
    const condition = { kind: 'payment' as const, amountUSD: item.amountUSD, ...partiesFor(context, side) };
    const deadline = addDays(state.currentDate, item.days);
    const commitmentId = `${id}/pago/${side}/${item.days}`;
    return { commitmentId, state: addNegotiatedCommitment(state, {
      id: commitmentId, presidentId: state.constitution.playerPersonId, actorId: person.id, owner: personal(context),
      responsible: { kind: 'person', id: condition.fromId }, beneficiary: { kind: 'person', id: condition.toId },
      topic: { id: commitmentId, ministryId: 'hacienda', title: `Pago de ${usd(item.amountUSD)}`, issue: 'poder-adquisitivo', priority: 0,
        summary: 'Transferencia de dinero personal pactada en la reunión.', references: [], demand: condition },
      condition, date: state.currentDate, acceptedOn: state.currentDate, deadline, visibility: 'discreta', status: 'aceptado', proposalId: id,
    }) };
  },
};

export const asset: OperatingFamily<'asset'> = {
  label: 'Entrega de un bien', side: 'offered', bilateral: true,
  options: (context, _source, side = 'offered') => (context.state.personalFinances?.properties ?? [])
    .filter(row => row.ownerId === partiesFor(context, side).fromId).map(row => ({ kind: 'asset', propertyId: row.id })),
  card: ({ state }, item) => {
    const property = state.personalFinances?.properties.find(row => row.id === item.propertyId);
    return { title: property?.name ?? 'Bien personal', category: 'Bienes personales', detail: property?.location.name,
      amount: property && usd(property.valueUSD), explanation: 'La cifra es la última valoración del bien. Si se cumple el intercambio, cambia su titularidad. Cualquier precio se acuerda por separado.' };
  },
  unavailable: (context, item, _source, side = 'offered') => personalExchangeProblem(context.state, [{ kind: 'property', propertyId: item.propertyId, ...partiesFor(context, side) }]),
  score: (context, item, _source, side = 'offered') => {
    const amount = context.state.personalFinances?.properties.find(row => row.id === item.propertyId)?.valueUSD ?? 0;
    return clamp(valueToInterlocutor(context, amount * .72, side), 2, 98);
  },
  scope: personal, goal: item => item.propertyId,
  transfer: (context, item, side) => ({ kind: 'property', propertyId: item.propertyId, ...partiesFor(context, side) }),
  execute: ({ state }) => ({ state }), // The agreement posts all immediate transfers together.
};
