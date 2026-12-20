import { controlsServiceRegion } from '../../game/territory/orders';
import type { GameState } from '../../game/types';
import { option, type DebugContext } from '../types';

export const forPlayerNation = (state: GameState) => state.nations[state.playerNationId];

export const controlledRegions = ({ state, geography }: DebugContext) =>
  Object.values(state.territorialEconomy?.regions ?? {}).filter(region => controlsServiceRegion(state, region.id, geography))
    .map(region => option(region.id, region.name));
