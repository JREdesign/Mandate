import type { GameState, SimulatedNewsEvent } from './types';

export const MAX_NEWS_FEED_ITEMS = 80;

export function addNews(state: GameState, items: SimulatedNewsEvent[]): GameState {
  if (!items.length) return state;
  return {
    ...state,
    newsFeed: [...items, ...state.newsFeed].slice(0, MAX_NEWS_FEED_ITEMS),
    unreadNewsCount: state.unreadNewsCount + items.length,
  };
}
