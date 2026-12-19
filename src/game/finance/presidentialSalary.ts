import { addMonths } from '../calendar';
import { currentGovernment, governmentTermEnd } from '../constitution/rules';
import type { GameState } from '../types';
import { PRESIDENTIAL_SALARY, usdToLedger } from './catalog';
import { SPAIN } from './spain';
import type { Posting } from './types';

export function presidentialSalaryAnnualUSD(state: GameState) {
  return state.playerNationId === '724' ? SPAIN.presidentialSalaryAnnualUSD : 0;
}

/** Pay complete months of government service. Allocation of mixed or partial months is pending design. */
export function presidentialSalaryBill(state: GameState, closesOn: string): Posting | undefined {
  const annualUSD = presidentialSalaryAnnualUSD(state);
  if (!annualUSD || !closesOn.endsWith('-01')) return;
  const from = addMonths(closesOn, -1);
  const current = currentGovernment(state);
  const expiry = governmentTermEnd(state);
  const terms = state.constitution.governmentTerms
    .filter(term => term.since < closesOn && (!term.endedOn || term.endedOn > from))
    .sort((a, b) => a.since.localeCompare(b.since));
  let through = from;
  let personId: string | undefined;
  for (const term of terms) {
    const end = term.endedOn ?? (term === current ? expiry ?? closesOn : closesOn);
    if (end <= through) continue;
    if (term.since > through || (personId && term.personId !== personId)) return;
    personId = term.personId;
    through = end;
    if (through >= closesOn) break;
  }
  if (!personId || through < closesOn) return;

  // Successive whole-dollar amounts sum to the configured amount over a complete calendar year.
  const month = Number(from.slice(5, 7));
  const monthlyUSD = Math.round(annualUSD * month / 12) - Math.round(annualUSD * (month - 1) / 12);
  return { kind: 'gasto', ministry: 'hacienda', item: PRESIDENTIAL_SALARY,
    amount: usdToLedger(monthlyUSD), entity: personId, ref: `sueldo-presidencial/${from.slice(0, 7)}/${personId}` };
}
