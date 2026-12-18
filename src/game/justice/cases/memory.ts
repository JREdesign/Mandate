import { addMonths, daysBetween } from '../../calendar';
import { clamp } from '../../policies';
import type { GameState } from '../../types';
import { activeJudicialCase, historicalJudicialCase, pendingFine } from './queries';
import type { JudicialCase, JudicialPublicRecord } from './types';

const DETAIL_MONTHS = 36;
const MEMORY_MONTHS = 96;
const NOTABLE_ALLEGATION = .72;
const outcomeWeight: Record<JudicialPublicRecord['outcome'], number> = {
  investigacion: .32, insuficiencia: .14, exoneracion: 0, multa: .55, prision: .95, 'pena de muerte': 1,
};

function publicRecord(row: JudicialCase): JudicialPublicRecord | undefined {
  if (!row.publicOn) return;
  const { verdict, clemency } = row;
  const outcome = !verdict ? 'investigacion' : verdict.kind === 'libertad' ? verdict.reason : verdict.kind;
  if (outcome === 'fallecimiento') return;
  if ((!verdict || verdict.kind === 'libertad') && row.lead.severity < NOTABLE_ALLEGATION) return;
  const date = verdict && verdict.date > row.publicOn ? verdict.date : row.publicOn;
  return { id: row.id, personId: row.lead.personId, category: row.lead.category, severity: row.lead.severity, outcome, date,
    ...(clemency && clemency.action !== 'liberar' ? { clemency: { action: clemency.action, date: clemency.date } } : {}) };
}

function memoryEnd(record: JudicialPublicRecord) {
  return addMonths(record.date, MEMORY_MONTHS);
}

function currentMemory(record: JudicialPublicRecord, date: string) {
  return record.date <= date && date < memoryEnd(record);
}

export function archivedJudicialCase(state: GameState, id: string) {
  return state.judicialMemory?.find(record => record.id === id && currentMemory(record, state.currentDate));
}

export function archivedJudicialCasesFor(state: GameState, personId: string) {
  return state.judicialMemory?.filter(record => record.personId === personId && currentMemory(record, state.currentDate)) ?? [];
}

export function retainJudicialHistory(state: GameState): Pick<GameState, 'judicialCases' | 'judicialMemory'> {
  const cutoff = addMonths(state.currentDate, -DETAIL_MONTHS);
  const memory = new Map(state.judicialMemory?.filter(record => currentMemory(record, state.currentDate)).map(record => [record.id, record]));
  const judicialCases = state.judicialCases?.filter(row => {
    const recent = [row.custody.at(-1)?.end, row.verdict?.date, row.clemency?.date, row.openedOn].some(date => date && date >= cutoff);
    if (recent || activeJudicialCase(row) || pendingFine(row) > 0 || historicalJudicialCase(row, state.constitution.playerPersonId)) {
      memory.delete(row.id);
      return true;
    }
    const record = publicRecord(row);
    if (record && currentMemory(record, state.currentDate)) memory.set(record.id, record);
    return false;
  });
  return { judicialCases, judicialMemory: memory.size ? [...memory.values()] : undefined };
}

export function judicialPublicContext(state: GameState) {
  const attention = clamp(state.civic.attention.justicia);
  const press = { garantizada: 1, restringida: .75, estatal: .45 }[state.constitution.provisions.prensa];
  return { attention, press, weight: (.65 + .35 * attention / 100) * press };
}

export function knownAppointmentControversy(state: GameState, personId: string) {
  const live = (state.judicialCases ?? []).filter(row => row.lead.personId === personId).map(publicRecord);
  const context = judicialPublicContext(state);
  let strongest: { record: JudicialPublicRecord; weight: number; context: typeof context } | undefined;
  for (const record of [...live, ...archivedJudicialCasesFor(state, personId)]) {
    if (!record || !currentMemory(record, state.currentDate)) continue;
    const remaining = daysBetween(state.currentDate, memoryEnd(record)) / daysBetween(record.date, memoryEnd(record));
    const weight = record.severity * outcomeWeight[record.outcome] * (record.clemency ? .65 : 1) * remaining * context.weight;
    if (weight > (strongest?.weight ?? 0)) strongest = { record, weight, context };
  }
  return strongest;
}
