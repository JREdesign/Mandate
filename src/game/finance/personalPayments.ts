import { applyPersonalMovements, personalBalanceUSD, type PersonalMovement } from '../personalFinances';
import type { GameState } from '../types';
import type { JudicialCase } from '../justice/cases/types';
import { JUDICIAL_FINES, PRESIDENTIAL_SALARY, ledgerToUSD, usdToLedger } from './catalog';
import { post } from './ledger';
import type { Entry, Posting } from './types';

function personalMovement(entry: Entry, kind: 'sueldo' | 'multa'): PersonalMovement {
  return {
    id: entry.id, ref: entry.ref!, personId: entry.entity!, date: entry.date,
    kind, amountUSD: ledgerToUSD(-entry.cash),
  };
}

/** Match cash movements only. Arrears still belong to the person identified when they accrued. */
export function creditPresidentialSalary(state: GameState, newEntries: Entry[]): GameState {
  const paid = newEntries.filter(entry => entry.item === PRESIDENTIAL_SALARY && entry.entity && entry.ref && entry.cash < 0);
  return applyPersonalMovements(state, paid.map(entry => personalMovement(entry, 'sueldo')));
}

type FineCase = JudicialCase & { verdict: Extract<NonNullable<JudicialCase['verdict']>, { kind: 'multa' }> };

export function collectJudicialFines(state: GameState): GameState {
  const cases = state.judicialCases;
  if (!cases?.length) return state;
  const living = new Set(state.civic.contacts.filter(person => !person.deceased).map(person => person.id));
  const byPerson = new Map<string, FineCase[]>();
  for (const row of cases) {
    const { verdict, lead } = row;
    if (verdict?.kind !== 'multa' || verdict.outstandingUSD <= 0 || verdict.date > state.currentDate || !living.has(lead.personId)) continue;
    const group = byPerson.get(lead.personId) ?? [];
    group.push({ ...row, verdict });
    byPerson.set(lead.personId, group);
  }

  const postings: Posting[] = [];
  for (const [personId, group] of byPerson) {
    // Collect complete obligations. When obligations compete for insufficient funds, leave priority undecided.
    const due = group.reduce((total, row) => total + row.verdict.outstandingUSD, 0);
    if (due > (personalBalanceUSD(state, personId) ?? 0)) continue;
    for (const row of group) postings.push({
      kind: 'ingreso', ministry: 'justicia', item: JUDICIAL_FINES,
      ref: row.id, entity: personId, amount: usdToLedger(row.verdict.outstandingUSD), milestone: true,
    });
  }
  if (!postings.length) return state;

  const next = post(state, postings);
  const receipts = next.finance!.entries.slice(state.finance!.entries.length);
  const amounts = new Map(receipts.map(entry => [entry.ref, ledgerToUSD(entry.cash)]));
  return applyPersonalMovements({
    ...next,
    judicialCases: cases.map(row => {
      const collected = amounts.get(row.id);
      return collected && row.verdict?.kind === 'multa'
        ? { ...row, verdict: { ...row.verdict, outstandingUSD: row.verdict.outstandingUSD - collected } }
        : row;
    }),
  }, receipts.map(entry => personalMovement(entry, 'multa')));
}
