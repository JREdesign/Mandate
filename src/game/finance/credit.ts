import { relationshipExplanation } from '../opinions';
import { clamp, round2 } from '../policies';
import type { GameState } from '../types';
import { consolidate, nominalGDP, principal } from './ledger';
import { SPAIN } from './spain';
import type { CreditAssessment } from './types';

export const creditors = SPAIN.creditorIds;
export type Creditor = keyof typeof creditors;
export const creditorIds = Object.keys(creditors) as Creditor[];
export const isAid = (id: Creditor) => id === 'fondo' || id === 'bilateral';

export function representative(state: GameState, id: Creditor) {
  if (!Object.hasOwn(creditors, id)) return;
  const post = `personalidad-${creditors[id].post}`;
  return state.civic.contacts.find(person => person.postId === post && !person.deceased && !person.retiredOn);
}

export function representedCreditor(state: GameState, personId: string) {
  return creditorIds.find(id => representative(state, id)?.id === personId);
}

export function assessCredit(state: GameState): CreditAssessment | undefined {
  const finance = state.finance!;
  const year = consolidate(finance.monthly.slice(-12));
  if (!year) return;
  const nation = state.nations[state.playerNationId];
  const service = year.interest / Math.max(.001, year.income);
  const shortfall = -year.balance / Math.max(.001, year.income);
  const burden = year.debt / Math.max(.001, year.nominal);
  const defaults = finance.monthly.slice(-24).filter(period => period.arrears + period.overdue > .001).length;
  const base = 81;
  const factors = [
    { label: 'Estabilidad nacional', value: (nation.stability - 70) * .21 },
    { label: 'Crecimiento económico', value: clamp(nation.gdpGrowth, -8, 6) * 1.6 },
    { label: 'Deuda sobre el PIB', value: -13 * (burden - 1) },
    { label: 'Intereses sobre ingresos', value: -90 * service },
    { label: 'Saldo frente a ingresos', value: -80 * shortfall },
    { label: 'Cierres con impagos', value: -2 * defaults },
    { label: 'Tensión de pagos vigente', value: finance.distress ? -24 : 0 },
  ];
  const raw = factors.reduce((total, factor) => total + factor.value, base);
  const target = clamp(raw);
  const previous = finance.confidence;
  const targetWeight = .18;
  const value = round2(clamp(previous * .82 + target * targetWeight));
  return { date: year.date, base, factors, target, previous, targetWeight, value };
}

const negotiatedRateRange = .20; // percentage points at either end of the personal relationship scale

export function creditTerms(state: GameState, creditor: Creditor, representativeId?: string) {
  const finance = state.finance!;
  const gdp = nominalGDP(state);
  const confidence = finance.confidence;
  const aid = isAid(creditor);
  const holder = representativeId ? representative(state, creditor) : undefined;
  const relationship = holder && holder.id === representativeId ? relationshipExplanation(state, holder).value : undefined;
  const personal = relationship === undefined ? 0 : (50 - relationship) * negotiatedRateRange / 50;
  const base = 1.6;
  const confidencePremium = (100 - confidence) * .060;
  const spread = creditors[creditor].spread;
  const floor = .9;
  const rate = round2(Math.max(floor, base + confidencePremium + spread + personal));
  const term = aid ? 144 : confidence >= 65 ? 96 : confidence >= 42 ? 60 : 36;
  const revenues = consolidate(finance.monthly.slice(-12));
  const receipts = revenues ? revenues.income * 12 / Math.max(1, revenues.months) : .43 * gdp;
  const outstanding = principal(finance.debts);
  const headroom = receipts * (1.45 + confidence * .043) - outstanding;
  const issued = finance.current.issued;
  const liquidity = gdp * Math.max(0, confidence - 20) / 1350 - issued;
  const assistanceShare = aid ? creditor === 'fondo' ? .035 : .015 : undefined;
  const limit = assistanceShare === undefined ? Math.max(0, Math.min(liquidity, headroom)) : gdp * assistanceShare;
  return {
    rate, term, limit, gdp, confidence, issued, outstanding, headroom, liquidity, assistanceShare,
    receipts, sampleMonths: revenues?.months ?? 0,
    rateFactors: { base, confidencePremium, spread, personal, relationship, floor },
  };
}
