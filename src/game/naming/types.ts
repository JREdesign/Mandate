import type { Culture } from './profiles';

export interface NamingContext {
  seed: number;
  id: string;
}

export interface PersonContext extends NamingContext {
  gender: 'm' | 'f' | 'n';
  nationId?: string;
  residenceId?: string;
  culture?: Culture;
  /** A known family line may differ from the repertoire of given names. */
  familyCulture?: Culture;
  inherited?: readonly string[];
  patronymic?: string;
}

export interface PersonalName {
  name: string;
  culture: Culture;
  familyCulture?: Culture;
  given: string;
  surnames: string[];
  patronymic?: string;
}

export type BrandStyle = 'clasico' | 'tradicional' | 'moderno' | 'vanguardista';
export type BrandLength = 'corto' | 'medio' | 'largo';

export interface CompanyContext extends NamingContext {
  originId: string;
  activityId: string;
  locality?: string;
  stateControlled?: boolean;
  cooperative?: boolean;
  legalForm?: string;
  style?: BrandStyle;
  length?: BrandLength;
  ageYears?: number;
}
