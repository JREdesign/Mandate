import type { ConstructionProposal, SiteKind } from './construction';
import type { MinistryId } from './ministries';
import type { CorridorKind, TransportPoint } from './transportInfrastructure';
import type { ResourceId } from './resources/catalog';
import type { NewsReference } from './types';
import type { TerritorialTarget } from './territory/orders';

export type InitiativeStatus = 'pendiente' | 'en consideración' | 'en ejecución' | 'resuelta' | 'rechazada' | 'retirada' | 'caducada';
export type InitiativeTone = 'técnico' | 'colaborador' | 'cordial' | 'preocupado' | 'crítico' | 'exigente' | 'confrontativo';
export type InitiativeKind = 'información' | 'advertencia' | 'oportunidad' | 'recomendación' | 'petición' | 'reivindicación' | 'negociación' | 'acuerdo' | 'exigencia' | 'ultimátum' | 'reconocimiento';
export interface InitiativeActor {
  personId: string;
  name: string;
  post: string;
  ministryId?: MinistryId;
  represented?: NewsReference;
}

export type InitiativeObjective =
  | { kind: 'interior'; topicId: string }
  | { kind: 'justicia'; topicId: string }
  | { kind: 'economic-advice'; id: string }
  | ({ kind: 'territorial-service' } & TerritorialTarget)
  | { kind: 'finance'; actor: string; id: string }
  | { kind: 'power'; measure: 'deficit' | 'dependence' | 'margin'; limit: number }
  | { kind: 'material'; resource: ResourceId; measure: 'deficit' | 'dependence'; limit: number }
  | { kind: 'market'; id:string; signal:'tourism'|'supply'|'export'|'technology'|'labor'|'discovery' }
  | { kind: 'reserve'; id: string }
  | { kind: 'facility' | 'transport'; id: string; measure: 'condition' | 'level' | 'saturation' | 'underuse' | 'unlinked'; limit: number }
  | { kind: 'connection'; mode: CorridorKind; from: TransportPoint; to: TransportPoint; savings: number }
  | { kind: 'project'; id: string }
  | { kind: 'constitutional-office'; office: 'state' | 'government' }
  | { kind: 'company'; id: string; signal: 'liquidity' | 'growth' | 'supply' | 'entry' | 'retention' }
  | { kind: 'sector-business'; activityId: string; regionId?: string; signal: 'employment' | 'investment' };

export type InitiativeAction =
  | { kind: 'evaluate'; proposal: ConstructionProposal }
  | { kind: 'site-planning'; technology: SiteKind; regionId: string; capacity: number }
  | { kind: 'power-balance' }
  | { kind: 'reference'; reference: NewsReference };

export interface InitiativeFact { label: string; value: number; unit: string; explanation?: string }
export interface InitiativeObservation {
  situationId: string;
  kind: InitiativeKind;
  objective: InitiativeObjective;
  title: string;
  summary: string;
  priority: number;
  persistence: number;
  facts: InitiativeFact[];
  references: NewsReference[];
  action: InitiativeAction;
}

export interface InitiativeAssessment extends InitiativeObservation {
  date: string;
  actor: InitiativeActor;
}

export interface Initiative extends InitiativeObservation {
  /** Opening observation and actor never change. The latest review can withdraw the action. */
  current?: InitiativeAssessment;
  changes?: InitiativeAssessment[];
  unavailable?: boolean;
  initialMessageId?: string;
  id: string;
  scopeId: string;
  actor: InitiativeActor;
  recipient: { kind: 'presidency'; nationId: string };
  date: string;
  lastReviewed: string;
  tone: InitiativeTone;
  status: InitiativeStatus;
  history: { date: string; status: InitiativeStatus }[];
  closedOn?: string;
  reason?: string;
  lastMessageOn: string;
  communicatedPriority: number;
  messageId: string;
  /** Soft-hides a terminal initiative from PrivateInbox while preserving all simulation history and cooldown memory. */
  hiddenFromInbox?: boolean;
}

export interface InitiativeState {
  lastReview?: string;
  entries: Initiative[];
  signals: Record<string, number>;
  recent: Record<string, string>;
  lastChannel: Record<string, string>;
}
