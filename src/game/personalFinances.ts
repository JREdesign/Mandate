import { addMonths } from './calendar';
import { randomDraw } from './random';
import { MONTHLY_HISTORY_LIMIT } from './statisticalHistory';
import type { GameState, PoliticalContact } from './types';

export interface PersonalMovement {
  id: string;
  ref: string;
  personId: string;
  date: string;
  kind: 'sueldo' | 'multa' | 'audiencia';
  amountUSD: number;
}

export interface PersonalFinances {
  balancesUSD: Record<string, number>;
  playerMovements: PersonalMovement[];
}

const PLAYER_OPENING_USD = 800_000;

/** Provisional opening cash. The draw is keyed to the person, and age is read only at initialization. */
function openingUSD(state: GameState, person: PoliticalContact) {
  const variation = randomDraw(state.civic.seed, `${state.scenarioId}/patrimonio/${person.id}`, 121) * 100;
  return 4_000 + Math.max(0, person.age - 18) * 500 + variation;
}

export function personalHistoryCutoff(date: string) {
  return addMonths(date.slice(0, 7) + '-01', -MONTHLY_HISTORY_LIMIT);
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
  const expired = finances?.playerMovements.some(movement => movement.date <= cutoff);
  if (finances && !missingPlayer && !missing.length && !expired && wealth === undefined) return state;

  const balancesUSD = { ...savedBalances };
  if (missingPlayer) {
    // Older test campaigns kept the player's opening money and audience debits in millions of USD.
    const inherited = Math.round((wealth ?? NaN) * 1_000_000);
    balancesUSD[playerId] = Number.isSafeInteger(inherited) && inherited >= 0 ? inherited : PLAYER_OPENING_USD;
  }
  for (const person of missing) balancesUSD[person.id] = openingUSD(state, person);
  return {
    ...state,
    civic: wealth === undefined ? state.civic : { ...state.civic, president: profile },
    personalFinances: { balancesUSD, playerMovements: finances?.playerMovements.filter(movement => movement.date > cutoff) ?? [] },
  };
}

export function personalBalanceUSD(state: GameState, personId: string) {
  return state.personalFinances?.balancesUSD[personId];
}

/** Apply counterparties together, using whole USD and preserving one aggregate balance per person. */
export function applyPersonalMovements(state: GameState, movements: PersonalMovement[]): GameState {
  if (!movements.length) return state;
  const finances = state.personalFinances!;
  const balancesUSD = { ...finances.balancesUSD };
  const playerMovements = [...finances.playerMovements];
  for (const movement of movements) {
    const balance = balancesUSD[movement.personId] + movement.amountUSD;
    if (!Number.isSafeInteger(movement.amountUSD) || !Number.isSafeInteger(balance) || balance < 0) {
      throw new Error('Movimiento personal sin saldo válido · ' + movement.ref);
    }
    balancesUSD[movement.personId] = balance;
    if (movement.personId === state.constitution.playerPersonId) playerMovements.push(movement);
  }
  return { ...state, personalFinances: { balancesUSD, playerMovements } };
}
