import { ARTICLE_IDS, isAlternative, isArticle, type ArticleId, type Provisions } from './catalog';
import type { VoteResult } from '../types';

export type ReformProcedure = Provisions['reforma'];
export type ParliamentaryProcedure = Exclude<ReformProcedure, 'ejecutiva'>;

export interface ConstitutionSetup {
  provisions: Provisions;
  officialReligionId?: string;
  recognizedPartyIds?: string[];
}

export interface ReformDraft {
  alternatives: Partial<Record<ArticleId, string>>;
  officialReligionId?: string;
  recognizedPartyIds?: string[];
}

export interface ArticleChange {
  articleId: ArticleId;
  before: string;
  after: string;
}

export interface ReformChanges {
  changes: ArticleChange[];
  religion?: { before?: string; after?: string };
  parties?: { before: string[]; after: string[] };
}

interface ReformFile extends ReformChanges {
  id: string;
  number: number;
  authorId: string;
  introduced: string;
  legislature: number;
}

export interface PendingReform extends ReformFile {
  procedure: ParliamentaryProcedure;
  voteDate: string;
  pledges: string[];
}

export interface ReformRecord extends ReformFile {
  procedure: ReformProcedure;
  date: string;
  status: 'aprobada' | 'rechazada' | 'retirada';
  inForceOn?: string;
  requiredVotes?: number;
  result?: VoteResult;
  popularityChange?: number;
  reason?: string;
}

export interface OfficeHolder {
  personId: string;
  since: string;
  interim?: true;
}

export interface GovernmentTerm extends OfficeHolder {
  endedOn?: string;
}

export interface ConstitutionState extends ConstitutionSetup {
  changedOn: string;
  nextNumber: number;
  pending: PendingReform[];
  history: ReformRecord[];
  playerPersonId: string;
  headOfState?: OfficeHolder;
  pastHeadsOfState: (OfficeHolder & { endedOn: string })[];
  governmentTerms: GovernmentTerm[];
}

export function reformTitle(reform: { number: number }) {
  return `Reforma constitucional n.º ${reform.number}`;
}

export function requiredReformVotes(procedure: ParliamentaryProcedure, totalSeats: number): number {
  return procedure === 'absoluta' ? Math.floor(totalSeats / 2) + 1 : Math.ceil(totalSeats * 2 / 3);
}

export function passesReformVote(procedure: ParliamentaryProcedure, totalSeats: number, vote: Pick<VoteResult, 'yes'>) {
  return totalSeats > 0 && vote.yes >= requiredReformVotes(procedure, totalSeats);
}

export function constitutionArticle(id: ArticleId) {
  return { kind: 'constitutional-article', id } as const;
}

export function findReform(constitution: ConstitutionState, id: string) {
  return constitution.pending.find(reform => reform.id === id) ?? constitution.history.find(reform => reform.id === id);
}

export function validProvisions(value: unknown): value is Provisions {
  if (!value || typeof value !== 'object') return false;
  const entries = Object.entries(value);
  return entries.length === ARTICLE_IDS.length && entries.every(([id, option]) =>
    isArticle(id) && typeof option === 'string' && isAlternative(id, option));
}
