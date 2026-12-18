import { addMonths } from '../calendar';
import type { OrganizationCategory } from '../organizations';
import type { GameState } from '../types';
import { alternativeLabel, type Provisions } from './catalog';
import type { ConstitutionSetup } from './model';

const YEARS = { dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, diez: 10 } as const;
const TERM_LIMITS = { uno: 1, dos: 2, tres: 3, sin_limite: null } as const;

export function governmentDesignation(p: Provisions) {
  if (p['designacion-gobierno'] !== 'unificada') return p['designacion-gobierno'];
  return p['designacion-estado'] === 'parlamentaria' ? 'parlamento' : p['designacion-estado'];
}

export function institutionalRules(p: Provisions) {
  const designation = governmentDesignation(p);
  const parliamentaryDesignation = designation === 'parlamento';
  return {
    designation,
    unified: p['designacion-gobierno'] === 'unificada',
    parliamentaryDesignation,
    confidence: parliamentaryDesignation && p['control-parlamentario'] !== 'independiente',
    censure: parliamentaryDesignation && p['control-parlamentario'] === 'pleno',
    ordinaryPower: p['poder-legislativo'],
    statePowers: p['poderes-estado'],
    legislatureYears: p['duracion-legislatura'] === 'indefinida' ? null : YEARS[p['duracion-legislatura']],
    popularElections: p['regimen-electoral'] !== 'sin_elecciones' && p.sufragio !== 'ausente',
    reformProcedure: p.reforma,
  };
}

export function currentGovernment(state: Pick<GameState, 'constitution'>) {
  return state.constitution.governmentTerms.find(term => !term.endedOn);
}

export function governmentTermEnd(state: GameState): string | null {
  const term = currentGovernment(state);
  const duration = state.constitution.provisions['mandato-gobernante'];
  return term && duration in YEARS ? addMonths(term.since, YEARS[duration as keyof typeof YEARS] * 12) : null;
}

export function applicableTermLimit(p: Provisions) {
  const duration = p['mandato-gobernante'];
  return governmentDesignation(p) === 'hereditaria' || duration === 'vitalicio' || duration === 'indefinido'
    ? null : TERM_LIMITS[p['limite-mandatos']];
}

export function mandateLimitApplies(p: Provisions) {
  return governmentDesignation(p) !== 'hereditaria' && p['mandato-gobernante'] !== 'vitalicio' && p['mandato-gobernante'] !== 'indefinido';
}

export function canBeginMandate(state: GameState, personId: string): boolean {
  const limit = applicableTermLimit(state.constitution.provisions);
  return limit === null || state.constitution.governmentTerms.filter(term => term.personId === personId).length < limit;
}

export function hasExecutiveOffice(state: GameState): boolean {
  return state.phase === 'playing' && state.politics.playerRole === 'gobierno'
    && currentGovernment(state)?.personId === state.constitution.playerPersonId;
}

export function canExerciseExecutive(state: GameState): boolean {
  const expiry = governmentTermEnd(state);
  return hasExecutiveOffice(state) && !state.campaignEnd && (!expiry || expiry > state.currentDate)
    && !state.civic.contacts.some(person => person.id === state.constitution.playerPersonId && (person.deceased || person.custodyCaseId));
}

export function canExerciseHeadOfStatePowers(state: GameState): boolean {
  return canExerciseExecutive(state) && state.constitution.headOfState?.personId === state.constitution.playerPersonId
    && state.constitution.provisions['poderes-estado'] !== 'ceremonial';
}

function stateDirectsExecutive(p: Provisions) {
  return p['poderes-estado'] === 'direccion' || p['poderes-estado'] === 'plenos';
}

export function executiveOfficeId(state: GameState) {
  const { headOfState, provisions } = state.constitution;
  return headOfState && stateDirectsExecutive(provisions) ? headOfState.personId : currentGovernment(state)?.personId;
}

export function canTakeDirectExecutiveDecision(state: GameState): boolean {
  if (!canExerciseExecutive(state)) return false;
  const { headOfState, provisions } = state.constitution;
  return !stateDirectsExecutive(provisions) || !headOfState || canExerciseHeadOfStatePowers(state);
}

export function partyRecognized(setup: ConstitutionSetup, partyId: string): boolean {
  const plurality = setup.provisions['pluralidad-politica'];
  return plurality === 'libre' || (plurality !== 'prohibida' && !!setup.recognizedPartyIds?.includes(partyId));
}

export function eligibleElectionParties(state: GameState): string[] {
  const { constitution, politics } = state;
  const p = constitution.provisions;
  if (!institutionalRules(p).popularElections) return [];
  return politics.parties.filter(party => {
    if (!partyRecognized(constitution, party.id)) return false;
    if (p['regimen-electoral'] === 'no_competitivo') {
      return p['pluralidad-politica'] === 'unico' || party.id === politics.rulingPartyId;
    }
    return p['regimen-electoral'] !== 'restringido' || p['pluralidad-politica'] !== 'libre' || party.seats > 0;
  }).map(party => party.id);
}

export const ORGANIZATION_STATUS_LABELS = {
  libre: 'Actuación pública reconocida', autorizacion: 'Sujeta a autorización', estatal: 'Sometida a control estatal', prohibida: 'Actuación pública prohibida',
} as const;
export type OrganizationStatus = keyof typeof ORGANIZATION_STATUS_LABELS;

export function organizationStatus(p: Provisions, category: OrganizationCategory): OrganizationStatus {
  switch (category) {
    case 'medio': return p.prensa === 'garantizada' ? 'libre' : p.prensa === 'estatal' ? 'estatal' : 'autorizacion';
    case 'sindicato': return p.sindical === 'estatal' ? 'estatal' : p.sindical === 'prohibida' ? 'prohibida' : 'libre';
    case 'religion':
    case 'secta': return { garantizada: 'libre', restringida: 'autorizacion', estatal: 'estatal', prohibida: 'prohibida' }[p.religion] as OrganizationStatus;
    case 'asociacion':
    case 'patronal': return { garantizada: 'libre', autorizada: 'autorizacion', controlada: 'estatal', prohibida: 'prohibida' }[p.asociacion] as OrganizationStatus;
  }
}

export function canActPublicly(p: Provisions, category: OrganizationCategory): boolean {
  // Press status is juridical in this prototype. Public reporting still operates.
  return category === 'medio' || organizationStatus(p, category) === 'libre';
}

export function canHoldPrototypeMobilization(p: Provisions, category: OrganizationCategory): boolean {
  if (category === 'medio' || !canActPublicly(p, category)) return false;
  return category === 'sindicato' ? p.sindical === 'garantizada' : p.reunion === 'garantizado';
}

export const MOBILITY_FACTORS = {
  garantizada: { external: 1, internal: 1 },
  exterior: { external: .65, internal: 1 },
  autorizada: { external: .35, internal: .4 },
} as const satisfies Record<Provisions['circulacion'], { external: number; internal: number }>;

export function stateOfficeLabel(p: Provisions, gender?: 'm' | 'f') {
  return p['forma-estado'] === 'monarquia' ? (gender === 'f' ? 'Reina' : 'Rey') : (gender === 'f' ? 'Presidenta de la República' : 'Presidente de la República');
}

export function governmentFormLabel(p: Provisions) {
  const rules = institutionalRules(p);
  if (p['forma-estado'] === 'monarquia' && rules.parliamentaryDesignation && p['poderes-estado'] === 'ceremonial') return 'Monarquía parlamentaria';
  if (p['forma-estado'] === 'republica' && rules.unified && rules.designation === 'popular') return 'República presidencialista';
  return `${alternativeLabel('forma-estado', p['forma-estado'])} · ${alternativeLabel('designacion-gobierno', p['designacion-gobierno'])}`;
}
