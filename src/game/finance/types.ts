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
  interest: number;
  interestPaid: number;
  issued: number;
  repaid: number;
  arrears: number;
  overdue: number;
  sources: Amounts;
  ministries: Amounts;
  lines: Amounts;
  regions: Amounts;
  works: Amounts;
  commitments: Amounts;
  planned: Amounts;
}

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

export interface Finance {
  sequence: number;
  current: Period;
  monthly: Period[];
  annual: Period[];
  entries: Entry[];
  archive: Entry[];
  funding: Amounts;
  capacity: Amounts;
  debts: Debt[];
  pending: Posting[];
  confidence: number;
  automatic: boolean;
  limit: number;
  distress: number;
  lastAssistance?: string;
  taxPrices: number;
  warning?: string;
  lastNotice?: string;
}
