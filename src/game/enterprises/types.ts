export const BUSINESS_DIRECTIONS = {
  rentabilidad: 'Maximizar rentabilidad',
  produccion: 'Expandir producción',
  empleo: 'Fomentar el empleo',
  modernizacion: 'Modernización tecnológica',
  estrategica: 'Servicio estratégico nacional',
} as const;

export type BusinessDirection = keyof typeof BUSINESS_DIRECTIONS;
export type BusinessStatus = 'activa' | 'en dificultades' | 'agregada' | 'cerrada';

/** Monetary stocks and flows are in nominal billions of USD. VAB and capacity use base prices. */
export interface BusinessBalance {
  /** Previous month's tax reduction still included in the firm's cash and profit. */
  retainedTax?: number;
  cash: number;
  assets: number;
  debt: number;
  revenue: number;
  profit: number;
  investment: number;
  /** Operating loss left without liquidity or credit at this closing. */
  uncovered?: number;
}

export interface BusinessCell {
  /** Subset of existing private firms and occupied posts, one owner per own-account business. */
  selfEmployed?: number;
  /** Funded capacity of a new branch that has not yet reached viable scale. */
  entryCapital?: ProductiveInvestment;
  firms: number;
  publicShare: number;
  balance: BusinessBalance;
  publicLiquidity: number;
  growthMonths: number;
  births: number;
  closures: number;
}

export interface BusinessPlace {
  regionId: string;
  locality: string;
  lon: number;
  lat: number;
}

export interface Company {
  id: string;
  name: string;
  mark: string;
  originNationId?: string;
  establishment?: {
    stage: 'interés'|'decisión'|'ejecución'|'apertura'|'operativa'|'desistida'|'salida'|'deslocalizada';
    budget: number;
    received: number;
    spent: number;
    capacity: number;
    returned: number;
    delays: number;
    since: string;
    opened?: string;
    reason?: string;
  };
  legalName?: string;
  activityId: string;
  headquarters: BusinessPlace;
  /** Allocation of each region's existing activity, including any residual capacity. */
  shares: Record<string, number>;
  facilityIds: string[];
  sources: string[];
  origin: 'referencia' | 'simulacion';
  publicShare: number;
  cooperative?: boolean;
  status: BusinessStatus;
  direction: BusinessDirection;
  balance: BusinessBalance;
  badMonths: number;
  fundingFailures?: number;
  recoveryMonths: number;
  history: BusinessHistory;
  events: { date: string; label: string }[];
}

export interface BusinessFigures extends BusinessBalance {
  inputPremium?: number;
  unsold?: number;
  valueAdded: number;
  annualSales: number;
  employment: number;
  capacity: number;
  productivity: number;
  availableInputs: number;
  staffing: number;
  facilities: number;
}

export interface BusinessRecord extends BusinessFigures {
  date: string;
  firms: number;
  births: number;
  closures: number;
  publicEmployment: number;
  fiscal: BusinessFiscal;
}

export interface BusinessHistory {
  monthly: BusinessRecord[];
  annual: BusinessRecord[];
  /** Final position of an inactive company, once its monthly series expires. */
  lastStatement?: BusinessRecord;
  year?: BusinessRecord & { months: number };
}

export interface BusinessFiscal {
  tax: number;
  relief: number;
  dividends: number;
  loanPrincipal: number;
  interest: number;
  sales: number;
  spending: number;
}

export type BusinessInstrument = 'subsidio' | 'incentivo' | 'exencion' | 'capacidad' | 'modernizacion' |
  'aportacion' | 'comprar' | 'vender' | 'nacionalizar' | 'privatizar' | 'prestamo' | 'rescate' | 'orientacion';

export type BusinessTarget = { companyId: string } | { regionId: string; activityId: string };

export interface BusinessRequest {
  target: BusinessTarget;
  instrument: BusinessInstrument;
  /** Billions of USD, percentage points for share transactions and relief. */
  amount?: number;
  months?: number;
  direction?: BusinessDirection;
}

export interface BusinessCommitment {
  ministry?: import('../ministries').MinistryId;
  region?: string;
  id: string;
  date: string;
  label: string;
  expires?: string;
  cancelled?: string;
  paid: number;
  remaining: number;
  delivered?: number;
}

export interface BusinessMeasure extends BusinessRequest, BusinessCommitment {
  blocked?: string;
  projectIds?: string[];
}

export interface BusinessCredit {
  id: string;
  companyId: string;
  balance: number;
  monthsLeft: number;
  nextPayment: string;
  defaultedOn?: string;
}

export interface ProductiveInvestment {
  retired?: number;
  capacity: number;
  productivity: number;
  demand: number;
  employment: number;
}

export interface EnterpriseState {
  version: 1;
  nationId: string;
  closedOn: string;
  cells: Record<string, Record<string, BusinessCell>>;
  companies: Record<string, Company>;
  measures: (BusinessMeasure | import('./programTypes').EconomicProgram)[];
  credits: BusinessCredit[];
  directions: Record<string, BusinessDirection>;
  unionSignals: Record<string, number>;
  investment: Record<string, Record<string, ProductiveInvestment>>;
  nextMeasure: number;
  fiscal: BusinessFiscal;
  history: BusinessHistory;
  regionalHistory?: Record<string, BusinessHistory>;
  economicServices?: import('../economy/economicServices').EconomicServices;
}
