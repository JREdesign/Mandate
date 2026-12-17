import type { MinistryId } from '../ministries';

export type Amounts = Record<string, number>;
export type Movement = 'ingreso' | 'gasto' | 'emisión' | 'principal' | 'adquisición' | 'recuperación'
  | 'compromiso' | 'liberación' | 'reserva' | 'reintegro' | 'ejecución' | 'devengo' | 'atrasos' | 'exención';
export interface Posting {
  kind: Movement;
  amount: number;
  item: string;
  ministry?: MinistryId;
  region?: string;
  entity?: string;
  ref?: string;
  source?: string;
  destination?: string;
  milestone?: boolean;
  /** Current procurement split. Additional purchases are made only when paid. */
  territorialPurchase?: 'ordinaria' | 'adicional';
}
export interface Entry extends Posting {
  id: string;
  date: string;
  unit: 'mil millones USD';
  ministry: MinistryId;
  cash: number;
  status: 'pendiente' | 'liquidado' | 'liberado' | 'aplicado';
}

export interface Period {
  date: string;
  months: number;
  opening: number;
  cash: number;
  debt: number;
  nominal: number;
  receipts: number;
  payments: number;
  income: number;
  expense: number;
  balance: number;
  taxes: number;
  householdConsumption?: number; // Consumo servido a precios de referencia, en miles de millones USD.
  realTakeHomePay?: number; // Salario neto medio mensual por ocupado en USD a precios de referencia.
  interest: number;
  interestPaid: number;
  issued: number;
  repaid: number;
  arrears: number;
  overdue: number;
  sources: Amounts;
  ministryIncome?: Amounts;
  ministries: Amounts;
  lines: Amounts;
  paidLines?: Amounts;
  regions: Amounts;
  works: Amounts;
  commitments: Amounts;
  planned: Amounts;
}

export interface FinanceOpeningReference {
  profile: 'espana-2027';
  nominal: number;
  debt: number;
  cash: number;
}

export type InheritedFinancePeriod = Pick<Period, 'date' | 'months' | 'nominal' | 'debt' | 'income' | 'expense' |
  'balance' | 'taxes' | 'interest' | 'sources' | 'ministries'> & { inherited: true; cash?: number };

export type FinanceReportPeriod = Period | InheritedFinancePeriod;

export interface Debt {
  id: string;
  creditor: string;
  initial: number;
  principal: number;
  rate: number;
  start: string;
  due: string;
  installments?: { count: number; cadence: number };
  origin: 'heredada' | 'emisión' | 'refinanciación' | 'asistencia' | 'automática';
  paidInterest: number;
  unpaid: number;
  history: { date: string; interest: number; principal: number }[];
  status: 'vigente' | 'vencida' | 'liquidada';
}

export interface CreditAssessment {
  date: string;
  base: number;
  factors: { label: string; value: number }[];
  target: number;
  previous: number;
  targetWeight: number;
  value: number;
}

export interface Finance {
  sequence: number;
  current: Period;
  monthly: Period[];
  annual: Period[];
  openingReference?: FinanceOpeningReference;
  entries: Entry[];
  archive: Entry[];
  funding: Amounts;
  capacity: Amounts;
  debts: Debt[];
  pending: Posting[];
  confidence: number;
  creditAssessment?: CreditAssessment;
  automatic: boolean;
  limit: number;
  distress: number;
  lastAssistance?: string;
  taxPrices: number;
  warning?: string;
  lastNotice?: string;
}
