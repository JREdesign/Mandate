import { addMonths } from './calendar';
import { economicPositionFor, openingIlliquidUSD, openingPersonalBalanceUSD, PLAYER_OPENING_USD } from './estate/economics';
import { revisePropertyMarket } from './estate/offers';
import type { PersonalProperty, PropertyMarket } from './estate/types';
import { MONTHLY_HISTORY_LIMIT } from './statisticalHistory';
import type { GameState, PoliticalContact } from './types';

export interface PersonalMovement {
  id: string;
  ref: string;
  personId: string;
  date: string;
  kind: 'sueldo' | 'multa' | 'audiencia' | 'compra-propiedad' | 'venta-propiedad' | 'transferencia' | 'cesion-propiedad';
  amountUSD: number;
  description?: string;
}

export interface PersonalFinances {
  balancesUSD: Record<string, number>;
  /** Frozen at the first personal movement. Included in the aggregate balance. */
  illiquidUSD?: Record<string, number>;
  playerMovements: PersonalMovement[];
  properties: PersonalProperty[];
  market: PropertyMarket;
  lastAnnualClose?: string;
}

export function personalHistoryCutoff(date: string) {
  return addMonths(date.slice(0, 7) + '-01', -MONTHLY_HISTORY_LIMIT);
}

export const MAX_PERSONAL_MOVEMENTS = 30;

export function retainedPersonalMovements(rows: readonly PersonalMovement[], date: string) {
  const cutoff = personalHistoryCutoff(date);
  return rows.filter(row => row.date > cutoff).sort((a, b) => a.date.localeCompare(b.date)).slice(-MAX_PERSONAL_MOVEMENTS);
}

export function startPersonalFinances(state: GameState): GameState {
  const finances = state.personalFinances;
  const president: GameState['civic']['president'] & { wealth?: number } = state.civic.president;
  const { wealth, ...profile } = president;
  const playerId = state.constitution.playerPersonId;
  const savedBalances = finances?.balancesUSD ?? {};
  const missing = state.civic.contacts.filter(person => person.id !== playerId
    && !Object.hasOwn(savedBalances, person.id));
  const missingPlayer = !Object.hasOwn(savedBalances, playerId);
  const cutoff = personalHistoryCutoff(state.currentDate);
  const rows = finances?.playerMovements ?? [];
  const needsRetention = rows.length > MAX_PERSONAL_MOVEMENTS || rows.some((row, index) => row.date <= cutoff
    || index > 0 && rows[index - 1].date > row.date);
  if (finances?.market && finances.properties && !missingPlayer && !missing.length && !needsRetention && wealth === undefined) return state;

  const balancesUSD = { ...savedBalances };
  if (missingPlayer) {
    // Older test campaigns kept the player's opening money and audience debits in millions of USD.
    const inherited = Math.round((wealth ?? NaN) * 1_000_000);
    balancesUSD[playerId] = Number.isSafeInteger(inherited) && inherited >= 0 ? inherited : PLAYER_OPENING_USD;
  }
  for (const person of missing) balancesUSD[person.id] = openingPersonalBalanceUSD(state, person);
  return {
    ...state,
    civic: wealth === undefined ? state.civic : { ...state.civic, president: profile },
    personalFinances: { ...finances, balancesUSD,
      properties: finances?.properties ?? [], market: finances?.market ?? revisePropertyMarket(state),
      playerMovements: retainedPersonalMovements(rows, state.currentDate) },
  };
}

export function personalBalanceUSD(state: GameState, personId: string) {
  const aggregate = state.personalFinances?.balancesUSD[personId];
  return aggregate === undefined ? undefined : aggregate - illiquidPersonalAssetsUSD(state, personId, aggregate);
}

export function illiquidPersonalAssetsUSD(state: GameState, personId: string, aggregate = state.personalFinances?.balancesUSD[personId] ?? 0) {
  if (personId === state.constitution.playerPersonId) return 0;
  const fixed = state.personalFinances?.illiquidUSD?.[personId];
  if (fixed !== undefined) return Math.min(aggregate, fixed);
  const person = state.civic.contacts.find(row => row.id === personId);
  return person ? openingIlliquidUSD(person, aggregate) : 0;
}

export function personallyOwedFines(state: GameState, personId: string) {
  return (state.judicialCases ?? []).filter(row => row.lead.personId === personId && row.verdict?.kind === 'multa'
    && row.verdict.outstandingUSD > 0 && row.verdict.date <= state.currentDate);
}

export function estateTotals(state: GameState, personId: string) {
  const cashUSD = personalBalanceUSD(state, personId) ?? 0;
  const properties = state.personalFinances?.properties.filter(property => property.ownerId === personId) ?? [];
  const propertyUSD = properties.reduce((sum, property) => sum + property.valueUSD, 0);
  const obligationsUSD = personallyOwedFines(state, personId).reduce((sum, row) =>
    sum + (row.verdict?.kind === 'multa' ? row.verdict.outstandingUSD : 0), 0);
  const grossUSD = cashUSD + illiquidPersonalAssetsUSD(state, personId) + propertyUSD;
  return { cashUSD, propertyUSD, grossUSD, obligationsUSD, netUSD: grossUSD - obligationsUSD, propertyCount: properties.length };
}

/** The public view exposes only the band, including in its contextual explanation. */
export function economicPosition(state: GameState, person: PoliticalContact) {
  if (personalBalanceUSD(state, person.id) === undefined) return;
  return economicPositionFor(person.nationId ?? state.playerNationId, estateTotals(state, person.id).netUSD);
}

/** Apply counterparties together, using whole USD and preserving one aggregate balance per person. */
export function applyPersonalMovements(state: GameState, movements: PersonalMovement[]): GameState {
  if (!movements.length) return state;
  const finances = state.personalFinances!;
  const balancesUSD = { ...finances.balancesUSD };
  const illiquidUSD = { ...finances.illiquidUSD };
  const playerMovements = [...finances.playerMovements];
  for (const movement of movements) {
    const previous = balancesUSD[movement.personId];
    const balance = previous + movement.amountUSD;
    const fixed = illiquidUSD[movement.personId] ?? illiquidPersonalAssetsUSD(state, movement.personId, previous);
    if (!Number.isSafeInteger(movement.amountUSD) || !Number.isSafeInteger(balance) || balance < fixed) {
      throw new Error('Movimiento personal sin saldo válido · ' + movement.ref);
    }
    balancesUSD[movement.personId] = balance;
    if (movement.personId !== state.constitution.playerPersonId) illiquidUSD[movement.personId] = fixed;
    if (movement.personId === state.constitution.playerPersonId) playerMovements.push(movement);
  }
  return { ...state, personalFinances: { ...finances, balancesUSD, ...(Object.keys(illiquidUSD).length && { illiquidUSD }),
    playerMovements: retainedPersonalMovements(playerMovements, state.currentDate) } };
}
