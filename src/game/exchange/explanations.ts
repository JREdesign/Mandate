import { ECONOMIC_SECTORS } from '../economy/types';
import type { GameState } from '../types';

const count=(v:number[])=>v.reduce((sum,n)=>sum+n,0);

export function laborChanges(state:GameState) {
  const history=state.territorialEconomy?.history;
  const now=history?.monthly.at(-1)?.national, before=(history?.monthly.at(-2)??history?.initial)?.national;
  if(!now || !before) return;
  const active=count(now.active)-count(before.active);
  const employed=count(now.employed)-count(before.employed);
  return {active,employed,unemployed:active-employed,vacancies:count(now.vacancies)};
}

export function exportChanges(state:GameState) {
  const history=state.exchange?.history.monthly;
  const now=history?.at(-1)?.sectors, before=history?.at(-2)?.sectors;
  if(!now || !before) return [];
  return ECONOMIC_SECTORS.map(sector=>({sector,delta:now.exports[sector]-before.exports[sector]}))
    .sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));
}
