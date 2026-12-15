import { addMonths, formatCalendarDateLong } from './calendar';
import { LAW_BY_ID } from './civicData';
import type { ReformRecord } from './constitution/model';
import { affectedArticles } from './constitution/validation';
import type { ArticleId } from './constitution/catalog';
import type { BillRecord, GameState } from './types';

type Resolution = Pick<BillRecord, 'date' | 'status'>;

export interface LegislativeWait {
  until: string;
  months: number;
  status: Resolution['status'];
}

function waitAfter(record: Resolution, approvedMonths: 6 | 12): LegislativeWait {
  const months = record.status === 'aprobada' ? approvedMonths : record.status === 'rechazada' ? 3 : 1;
  return { until: addMonths(record.date, months), months, status: record.status };
}

function activeWait<T extends Resolution>(records: readonly T[], date: string, matches: (record: T) => boolean, approvedMonths: 6 | 12) {
  let latest: LegislativeWait | undefined;
  for (const record of records) {
    if (record.date > date || !matches(record)) continue;
    const wait = waitAfter(record, approvedMonths);
    if (wait.until > date && (!latest || wait.until > latest.until)) latest = wait;
  }
  return latest;
}

export function ordinaryLawWait(state: Pick<GameState, 'civic' | 'currentDate'>, lawId: string) {
  const policyId = LAW_BY_ID[lawId]?.policyId;
  if (policyId) return activeWait(state.civic.history, state.currentDate, record => LAW_BY_ID[record.lawId]?.policyId === policyId, 6);
}

export function constitutionalWait(state: Pick<GameState, 'constitution' | 'currentDate'>, articles: readonly ArticleId[]) {
  if (articles.length) return activeWait(state.constitution.history, state.currentDate,
    record => affectedArticles(record).some(id => articles.includes(id)), 12);
}

export function reformWaitUntil(record: ReformRecord) {
  return waitAfter(record, 12).until;
}

export function legislativeWaitMessage({ until }: LegislativeWait) {
  return `Podrás presentar otra propuesta a partir del ${formatCalendarDateLong(until).toLocaleLowerCase('es')}.`;
}
