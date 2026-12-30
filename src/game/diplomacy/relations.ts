import { addMonths } from '../calendar';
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
  return agreement.accepted && agreement.effective <= date && date < agreement.end
    && (!agreement.cancelled || date < agreement.cancelled);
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

export const RELATION_CAUSES = ['ordinaria', 'mision', 'actuacion', 'acuerdo', 'entrega', 'incumplimiento', 'incidencia'] as const;
export type RelationCause = typeof RELATION_CAUSES[number];
const roundedRelation = (prior: number, points: number) => Math.round(clamp(prior + points, 1, 100) * 100) / 100;

export function bilateralImpact(state: GameState, nationId: string, points: number) {
  const prior = bilateralRelation(state, nationId);
  return prior === undefined ? 0 : Math.round((roundedRelation(prior, points) - prior) * 100) / 100;
}

export function previousRelationMonth(state: GameState, nationId: string) {
  const month = addMonths(state.currentDate, -1).slice(0, 7);
  const trace = state.exchange?.recentRelations;
  const totals = trace?.months.find(row => row.month === month)?.points[nationId] ?? [];
  return {
    month,
    complete: !!trace && trace.since <= `${month}-01`,
    total: totals.reduce((sum, points) => sum + points, 0) / 100,
    contributions: RELATION_CAUSES.flatMap((cause, index) => totals[index] ? [{ cause, points: totals[index] / 100 }] : []),
  };
}

export function changeBilateralRelations(state: GameState, adjustments: readonly {
  nationId: string; points: number; reason: string; cause?: RelationCause;
}[]): GameState {
  const { exchange, currentDate: date } = state;
  if (!exchange || !adjustments.length) return state;
  const abroad = { ...exchange.abroad };
  const relationChanges = { ...exchange.relationChanges };
  const month = date.slice(0, 7);
  const monthPoints = { ...exchange.recentRelations?.months.find(row => row.month === month)?.points };
  let updated = false;
  for (const { nationId, points, reason, cause = reason === ORDINARY_DIPLOMACY ? 'ordinaria' : 'incidencia' } of adjustments) {
    if (bilateralRelation(state, nationId) === undefined || !Number.isFinite(points)) continue;
    const prior = abroad[nationId].relation;
    const relation = roundedRelation(prior, points);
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
    const source = RELATION_CAUSES.indexOf(cause);
    const totals = [...(monthPoints[nationId] ?? [])];
    while (totals.length <= source) totals.push(0);
    totals[source] += Math.round((relation - prior) * 100);
    monthPoints[nationId] = totals;
    updated = true;
  }
  if (!updated) return state;
  const previous = addMonths(date, -1).slice(0, 7);
  const recentRelations = { since: exchange.recentRelations?.since ?? date,
    months: [...(exchange.recentRelations?.months.filter(row => row.month === previous) ?? []), { month, points: monthPoints }] };
  return { ...state, exchange: { ...exchange, abroad, relationChanges, recentRelations } };
}

export function changeBilateralRelation(state: GameState, nationId: string, points: number, reason: string, cause?: RelationCause): GameState {
  return changeBilateralRelations(state, [{ nationId, points, reason, cause }]);
}
