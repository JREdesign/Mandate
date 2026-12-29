import type { Agreement, Exchange } from '../exchange/types';
import type { GameState } from '../types';

/** Shared membership in the North Atlantic Treaty at the 2027 scenario opening. */
export const ATLANTIC_TREATY_MEMBERS = new Set([
  '008', '056', '100', '124', '191', '203', '208', '233', '246', '250', '276', '300', '348', '352', '380', '428',
  '440', '442', '499', '528', '578', '616', '620', '642', '703', '705', '724', '752', '792', '807', '826', '840',
]);

export function inheritedAlliance(state: GameState, partner: string): Agreement | undefined {
  if (!state.exchange?.diplomaticSince || state.playerNationId === partner || !ATLANTIC_TREATY_MEMBERS.has(state.playerNationId)
    || !ATLANTIC_TREATY_MEMBERS.has(partner) || !state.exchange.abroad[partner] || !state.nations[partner]?.population) return;
  return { id: `tratado-atlantico/${state.playerNationId}/${partner}`, kind: 'alianza', partner, product: '*',
    announced: '2027-01-01', effective: '2027-01-01', end: '9999-12-31', inherited: 'tratado-atlantico', accepted: true, joint: true,
    reason: 'Los dos países forman parte del Tratado del Atlántico Norte en el escenario de inicio.' };
}

export function internationalAgreements(state: GameState) {
  if (!state.exchange) return [];
  const inherited = [...ATLANTIC_TREATY_MEMBERS].flatMap(partner => inheritedAlliance(state, partner) ?? []);
  return [...inherited, ...particularInternationalAgreements(state)];
}

export function particularInternationalAgreements(state: GameState) {
  return state.exchange?.agreements.filter(deal => !deal.inherited) ?? [];
}

export function internationalAgreementById(state: GameState, id: string) {
  const deal = state.exchange?.agreements.find(row => row.id === id);
  if (deal) return deal;
  const [origin, home, partner] = id.split('/');
  const inherited = origin === 'tratado-atlantico' && home === state.playerNationId ? inheritedAlliance(state, partner) : undefined;
  return inherited?.id === id ? inherited : undefined;
}

export function withInheritedAlliances(state: GameState, market: Exchange, opening: boolean): Exchange {
  if (market.diplomaticSince) return market;
  const date = state.currentDate;
  const abroad = { ...market.abroad };
  if (opening && ATLANTIC_TREATY_MEMBERS.has(state.playerNationId)) {
    for (const partner of ATLANTIC_TREATY_MEMBERS) {
      if (abroad[partner] && state.nations[partner]?.population) abroad[partner] = { ...abroad[partner], relation: 68 };
    }
  }
  return { ...market, abroad, diplomaticSince: date };
}
