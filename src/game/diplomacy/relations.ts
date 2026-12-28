import { clamp } from '../policies';
import type { GameState } from '../types';
import type { Agreement } from '../exchange/types';
import { inheritedAlliance } from './scenario';

export const RELATION_BANDS = [
  { until: 21, color: '#b44852', label: 'Hostil', range: '1–20' },
  { until: 41, color: '#cb7852', label: 'Tensa', range: '21–40' },
  { until: 61, color: '#bfa558', label: 'Neutral', range: '41–60' },
  { until: 81, color: '#88a96b', label: 'Cordial', range: '61–80' },
  { until: Infinity, color: '#41866a', label: 'Muy amistosa', range: '81–100' },
] as const;
export const ALLIANCE_COLOR = '#527fb8';
export const HOME_COUNTRY_COLOR = '#ded9ce';

export function activeAgreement(agreement: Agreement, date: string) {
  return agreement.accepted && !agreement.cancelled && agreement.effective <= date && date < agreement.end;
}

export function alliedTreaty(state: GameState, nationId: string) {
  return state.exchange?.agreements.find(agreement => agreement.partner === nationId
    && agreement.kind === 'alianza' && activeAgreement(agreement, state.currentDate)) ?? inheritedAlliance(state, nationId);
}

export function bilateralRelation(state: GameState, nationId: string) {
  const score = state.exchange?.abroad[nationId]?.relation;
  return nationId !== state.playerNationId && state.nations[nationId]?.population > 0 && Number.isFinite(score) ? clamp(score!, 1, 100) : undefined;
}

export function relationPresentation(state: GameState, nationId: string) {
  const value = bilateralRelation(state, nationId);
  if (value === undefined) return;
  const rounded = Math.round(value);
  const band = RELATION_BANDS.find(range => rounded < range.until)!;
  const alliance = alliedTreaty(state, nationId);
  return { value: rounded, label: band.label, color: alliance ? ALLIANCE_COLOR : band.color, alliance };
}

export const ORDINARY_DIPLOMACY = 'Trabajo ordinario del servicio exterior';

export function changeBilateralRelations(state: GameState, adjustments: readonly { nationId: string; points: number; reason: string }[]): GameState {
  const { exchange, currentDate: date } = state;
  if (!exchange || !adjustments.length) return state;
  const abroad = { ...exchange.abroad };
  const relationChanges = { ...exchange.relationChanges };
  let updated = false;
  for (const { nationId, points, reason } of adjustments) {
    if (bilateralRelation(state, nationId) === undefined || !Number.isFinite(points)) continue;
    const prior = abroad[nationId].relation;
    const relation = Math.round(clamp(prior + points, 1, 100) * 100) / 100;
    if (prior === relation) continue;
    const entries = relationChanges[nationId] ?? [];
    // Consolidate routine work within the calendar quarter and keep individual decisions traceable.
    const quarter = (day: string) => day.slice(0, 4) + Math.floor((Number(day.slice(5, 7)) - 1) / 3);
    const ordinary = reason === ORDINARY_DIPLOMACY
      ? entries.find(entry => entry.reason === reason && quarter(entry.date) === quarter(date)) : undefined;
    const changes = entries.filter(entry => entry !== ordinary);
    abroad[nationId] = { ...abroad[nationId], relation };
    relationChanges[nationId] = [...changes, { date, reason, points: Math.round((relation - prior + (ordinary?.points ?? 0)) * 100) / 100,
      ...(ordinary && { since: ordinary.since ?? ordinary.date }) }].slice(-6);
    updated = true;
  }
  return updated ? { ...state, exchange: { ...exchange, abroad, relationChanges } } : state;
}

export function changeBilateralRelation(state: GameState, nationId: string, points: number, reason: string): GameState {
  return changeBilateralRelations(state, [{ nationId, points, reason }]);
}
