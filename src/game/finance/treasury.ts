import { addMonths } from '../calendar';
import { LAWS, LAW_BY_ID } from '../civicData';
import { getMinistryById, MINISTRIES, type MinistryId } from '../ministries';
import type { GameState } from '../types';
import { TAX_BASES } from './catalog';
import { quoteDebt, type Creditor, type Request } from './debt';
import { consolidate } from './ledger';
import { dueTotal } from './maturities';
import { fiscalRatio, reports } from './reports';
import { hasRepaymentMargin, sustainedFiscalDeficit } from './signals';
import type { Amounts } from './types';

export const treasuryLaws = [
  ...Object.keys(TAX_BASES).map(id => LAW_BY_ID[id]),
  ...LAWS.filter(law => law.ministry === 'hacienda' && !law.legacy && !Object.hasOwn(TAX_BASES, law.id)),
];

const incomeGroups = [
  ['IRPF', ['irpf']],
  ['IVA', ['iva']],
  ['Sociedades', ['sociedades']],
  ['Cotizaciones', ['cotizacion-patronal', 'cotizacion-trabajador']],
] as const;
const expenseGroups = [
  ['Protección social y empleo', ['asuntos-sociales', 'trabajo']],
  ['Sanidad y educación', ['sanidad', 'educacion']],
  ['Transporte y vivienda', ['transporte', 'vivienda']],
  ['Defensa y seguridad', ['defensa', 'interior']],
] as const;

function groupAmounts(amounts: Amounts, groups: ReadonlyArray<readonly [string, readonly string[]]>, rest: string) {
  const grouped = groups.map(([name, keys]) => ({ name, amount: keys.reduce((sum, id) => sum + (amounts[id] ?? 0), 0) }));
  const other = Object.entries(amounts).reduce((sum, [id, value]) =>
    groups.some(([, keys]) => keys.includes(id)) ? sum : sum + value, 0);
  return [...grouped, { name: rest, amount: other }];
}

type DebtReview = { request: Request; rate: number };

function availableOperation(state: GameState, request: Request): DebtReview | undefined {
  const offer = quoteDebt(state, request);
  // The form accepts millions. Round the suggested amount down so it stays within the quote.
  const amount = Math.floor(Math.min(offer.limit, request.amount) * 1000) / 1000;
  if (amount <= 0) return;
  const revised = { ...request, amount };
  const quote = quoteDebt(state, revised);
  if (!quote.error) return { request: revised, rate: quote.rate };
}

function largestSpendingRise(latest: Amounts, previous: Amounts) {
  const changes = MINISTRIES.map(({ id }) => ({ id, increase: (latest[id] ?? 0) - (previous[id] ?? 0) }));
  const largest = changes.sort((a, b) => b.increase - a.increase)[0];
  if (largest.increase > 0) return { ...largest, name: getMinistryById(largest.id).name };
}

type TreasuryNotice =
  | { kind: 'overdue'; arrears: number; overdue: number; financing?: DebtReview }
  | { kind: 'coverage'; gap: number; financing?: DebtReview }
  | { kind: 'deficit'; balance: number; spendingRise?: { id: MinistryId; name: string; increase: number } }
  | { kind: 'repayment'; review: DebtReview; debtRate: number };

/** Read the accounts and existing fiscal signals for the minister's briefing. */
export function treasuryOverview(state: GameState) {
  const f = state.finance!;
  const { latest, recent, ytd, plans } = reports(state);
  const previous = f.monthly.at(-2);
  const comparable = latest && previous && latest.date === addMonths(previous.date, 1);
  const taxChange = comparable && previous.taxes > 0 ? (latest.taxes / previous.taxes - 1) * 100 : undefined;
  const { cash, debt, arrears, overdue, nominal } = f.current;
  const due = dueTotal(f.debts, addMonths(state.currentDate, 3));
  const gap = Math.max(0, due + arrears - cash);
  const notices: TreasuryNotice[] = [];

  if (arrears + overdue > 0.000001 || gap > 0.000001) {
    const financing = gap > 0 ? availableOperation(state, { kind: 'emisión', creditor: 'nacional', amount: gap }) : undefined;
    notices.push(arrears + overdue > 0.000001
      ? { kind: 'overdue', arrears, overdue, financing }
      : { kind: 'coverage', gap, financing });
  }

  const quarter = consolidate(f.monthly.slice(-3));
  if (quarter && sustainedFiscalDeficit(quarter)) {
    const spendingRise = comparable && latest.expense > previous.expense
      ? largestSpendingRise(latest.ministries, previous.ministries) : undefined;
    notices.push({ kind: 'deficit', balance: quarter.balance, spendingRise });
  }
  if (!notices.length && quarter && hasRepaymentMargin({ ...quarter, cash, debt }, due)) {
    const obligation = f.debts.filter(row => row.principal > 0 && row.rate > 0).sort((a, b) => b.rate - a.rate)[0];
    if (obligation) {
      const review = availableOperation(state, { kind: 'amortización', creditor: obligation.creditor as Creditor,
        debtId: obligation.id, amount: cash - due - quarter.expense });
      if (review) notices.push({ kind: 'repayment', review, debtRate: obligation.rate });
    }
  }

  const planned = !ytd.months && !ytd.expense;
  const expenses = planned ? Object.fromEntries(Object.entries(plans).map(([id, plan]) => [id, plan.monthly])) : ytd.ministries;
  return {
    cash, debt, due, debtRatio: nominal > 0 ? debt * 100 / nominal : undefined,
    latest, previous: comparable ? previous : undefined, taxChange, recent, balanceRatio: fiscalRatio(f),
    year: ytd.date.slice(0, 4), planned, notices,
    income: groupAmounts(ytd.sources, incomeGroups, 'Otros ingresos'),
    expenses: groupAmounts(expenses, expenseGroups, 'Resto de carteras'),
  };
}
