import { getGovernmentMajorityStatus, computeScheduledElectionDate, computeSnapElectionDate } from '../politics';
import { isForeignContact, partyMembership } from '../affiliations';
import { addNews, nationalNews } from '../news';
import { synchronizeManagement } from '../management/model';
import type { GameState, PoliticalContact, ScheduledEvent } from '../types';
import type { ConstitutionSetup } from './model';
import { institutionalGender } from './profiles';
import {
  canBeginMandate, canExerciseExecutive, currentGovernment, eligibleElectionParties, governmentTermEnd,
  hasExecutiveOffice, institutionalRules, partyRecognized, stateOfficeLabel,
} from './rules';

export function reconcileElectionCalendar(state: GameState, keepOrdinaryDate = false): GameState {
  const { politics } = state;
  const rules = institutionalRules(state.constitution.provisions);
  const canElect = politics.totalSeats > 0 && eligibleElectionParties(state).length > 0;
  const scheduled = canElect && rules.legislatureYears
    ? computeScheduledElectionDate(politics.legislatureStartDate, rules.legislatureYears) : null;
  const nextScheduledElectionDate = scheduled && keepOrdinaryDate && politics.nextScheduledElectionDate
    ? politics.nextScheduledElectionDate
    : scheduled && scheduled <= state.currentDate ? computeSnapElectionDate(state.currentDate) : scheduled;
  const calledElectionDate = canElect ? politics.calledElectionDate : null;
  const nextElection = calledElectionDate ?? nextScheduledElectionDate;
  const censure = rules.censure ? politics.censure : null;
  const compatible = (event: ScheduledEvent) => {
    if (event.kind === 'elecciones' && event.status === 'pending') return event.date === nextElection;
    if (event.linkedEntityId === 'mocion-censura' && event.status === 'pending') return event.date === censure?.date;
    return true;
  };
  const uniqueElectionEvents = (events: ScheduledEvent[]) => {
    let seenElection = false;
    return events.filter(event => {
      if (!compatible(event)) return false;
      if (event.kind !== 'elecciones' || event.status !== 'pending') return true;
      if (seenElection) return false;
      seenElection = true;
      return true;
    });
  };
  return {
    ...state,
    politics: {
      ...politics, mandateYears: rules.legislatureYears, nextScheduledElectionDate, calledElectionDate, censure,
    },
    agenda: uniqueElectionEvents(state.agenda),
    dueEventsToday: uniqueElectionEvents(state.dueEventsToday),
  };
}

export function applyInstitutionalTransition(state: GameState, setup: ConstitutionSetup): GameState {
  const before = state.constitution.provisions;
  const after = setup.provisions;
  const oldRules = institutionalRules(before);
  const nextRules = institutionalRules(after);
  let headOfState = state.constitution.headOfState;
  const headChanged = before['forma-estado'] !== after['forma-estado'] || before['designacion-estado'] !== after['designacion-estado'];
  const headOfGovernment = currentGovernment(state);
  if (headChanged || (oldRules.unified && !nextRules.unified)) headOfState = undefined;
  if (nextRules.unified && nextRules.designation !== 'hereditaria' && headOfGovernment && (!oldRules.unified || headChanged)) {
    headOfState = { personId: headOfGovernment.personId, since: state.currentDate, interim: true };
  }
  const currentHead = state.constitution.headOfState;
  const pastHeadsOfState = currentHead && currentHead !== headOfState
    ? [{ ...currentHead, endedOn: state.currentDate }, ...state.constitution.pastHeadsOfState] : state.constitution.pastHeadsOfState;
  const newElectionRules = before['duracion-legislatura'] !== after['duracion-legislatura']
    || before['regimen-electoral'] !== after['regimen-electoral'] || before.sufragio !== after.sufragio
    || before['pluralidad-politica'] !== after['pluralidad-politica']
    || (state.constitution.recognizedPartyIds ?? []).join(',') !== (setup.recognizedPartyIds ?? []).join(',');
  const leadership = headOfState?.personId === state.constitution.playerPersonId && nextRules.unified
    ? stateOfficeLabel(after, state.leader.gender)
    : state.politics.playerRole === 'gobierno'
      ? (state.leader.gender === 'f' ? 'Presidenta del Gobierno' : 'Presidente del Gobierno')
      : 'Sin cargo ejecutivo';
  return reconcileElectionCalendar({
    ...state,
    leader: { ...state.leader, title: leadership },
    constitution: { ...state.constitution, ...setup, headOfState, pastHeadsOfState, changedOn: state.currentDate },
    politics: {
      ...state.politics,
      brokenPactIds: nextRules.confidence ? state.politics.brokenPactIds : [],
    },
  }, !newElectionRules);
}

export function institutionalOfficeTitle(state: GameState, person: PoliticalContact) {
  const head = state.constitution.headOfState;
  const government = currentGovernment(state);
  const isStateHolder = head?.personId === person.id;
  const isGovernmentHolder = government?.personId === person.id;
  if (!isStateHolder && !isGovernmentHolder) {
    return state.constitution.pastHeadsOfState.some(term => term.personId === person.id)
      || state.constitution.governmentTerms.some(term => term.personId === person.id) ? 'Anterior titular' : undefined;
  }
  const gender = institutionalGender(state.playerNationId, person);
  const governmentTitle = gender === 'f' ? 'Presidenta del Gobierno' : 'Presidente del Gobierno';
  const stateTitle = stateOfficeLabel(state.constitution.provisions, gender);
  const interim = (isStateHolder && head.interim) || (isGovernmentHolder && government.interim);
  const title = isStateHolder && isGovernmentHolder ? `${stateTitle} y jefatura del Gobierno` : isStateHolder ? stateTitle : governmentTitle;
  return interim ? `${title} en funciones` : title;
}

function eligibleOfficePerson(state: GameState, person: PoliticalContact) {
  return !isForeignContact(state, person) && !person.retiredOn && !person.deceased && !person.custodyCaseId
    && (person.kind === 'personalidad' || person.kind === 'parlamentario');
}

export function interimStateCandidates(state: GameState): PoliticalContact[] {
  const p = state.constitution.provisions;
  if (state.constitution.headOfState || p['designacion-estado'] === 'hereditaria' || !canExerciseExecutive(state)) return [];
  const governmentId = currentGovernment(state)?.personId;
  return state.civic.contacts.filter(person => eligibleOfficePerson(state, person)
    && (p['designacion-gobierno'] === 'unificada' ? person.id === governmentId : person.id !== governmentId));
}

export function appointInterimStateHolder(state: GameState, personId: string): GameState {
  const candidate = interimStateCandidates(state).find(person => person.id === personId);
  if (!candidate) return state;
  const next: GameState = { ...state, constitution: { ...state.constitution, headOfState: { personId, since: state.currentDate, interim: true } } };
  return addNews(next, [nationalNews(next, {
    id: `jefatura-interina-${personId}-${state.currentDate}`, category: 'politica',
    headline: `${candidate.name} asume la jefatura del Estado en funciones`,
    summary: 'El nombramiento interino mantiene la continuidad hasta que se pueda ejecutar la designación prevista en la Constitución.',
    references: [{ kind: 'person', id: personId }, { kind: 'constitutional-article', id: 'designacion-estado' }],
    editorial: { lead: 'El nombramiento es provisional mientras se tramita la designación que establece la Constitución.', protagonistId: personId },
  })]);
}

function endedGovernmentTerms(state: GameState) {
  return state.constitution.governmentTerms.map(term => term.endedOn ? term : { ...term, endedOn: state.currentDate });
}

export function endGovernmentTerm(state: GameState): GameState {
  const head = state.constitution.headOfState;
  const unified = state.constitution.provisions['designacion-gobierno'] === 'unificada';
  return synchronizeManagement({
    ...state,
    leader: { ...state.leader, title: 'Sin cargo ejecutivo' },
    constitution: {
      ...state.constitution, governmentTerms: endedGovernmentTerms(state),
      headOfState: unified ? undefined : head,
      pastHeadsOfState: unified && head
        ? [{ ...head, endedOn: state.currentDate }, ...state.constitution.pastHeadsOfState] : state.constitution.pastHeadsOfState,
    },
    politics: { ...state.politics, playerRole: 'oposicion', coalitionPartyIds: [] },
  });
}

export function endIncompatibleOffices(state: GameState, personId: string) {
  const next = currentGovernment(state)?.personId === personId ? endGovernmentTerm(state) : state;
  const head = next.constitution.headOfState;
  if (head?.personId !== personId) return next;
  return { ...next, constitution: { ...next.constitution, headOfState: undefined,
    pastHeadsOfState: [{ ...head, endedOn: state.currentDate }, ...next.constitution.pastHeadsOfState] } };
}

export function startGovernmentTerm(state: GameState, personId: string, interim = false): GameState {
  const p = state.constitution.provisions;
  const head = state.constitution.headOfState;
  const headOfState = p['designacion-gobierno'] === 'unificada' && head?.personId !== personId
    ? { personId, since: state.currentDate, interim: true as const }
    : head;
  const player = personId === state.constitution.playerPersonId;
  const pastHeadsOfState = head && head !== headOfState
    ? [{ ...head, endedOn: state.currentDate }, ...state.constitution.pastHeadsOfState] : state.constitution.pastHeadsOfState;
  const governmentTerms = [{ personId, since: state.currentDate, interim: interim ? true as const : undefined },
    ...endedGovernmentTerms(state)];
  return synchronizeManagement({
    ...state,
    leader: { ...state.leader, title: player ? (headOfState?.personId === personId
      ? stateOfficeLabel(p, state.leader.gender) : state.leader.gender === 'f' ? 'Presidenta del Gobierno' : 'Presidente del Gobierno') : 'Sin cargo ejecutivo' },
    constitution: { ...state.constitution, governmentTerms, headOfState, pastHeadsOfState },
    politics: { ...state.politics, playerRole: player ? 'gobierno' : 'oposicion' },
  });
}

/** Electoral designations follow the effective winner under the provisional rules. */
export function applyElectionGovernment(state: GameState): GameState {
  const { constitution, politics } = state;
  const rules = institutionalRules(constitution.provisions);
  const stillRepresented = (id: string) => partyRecognized(constitution, id)
    && politics.parties.some(party => party.id === id && party.seats > 0);
  const survivingPacts = politics.coalitionPartyIds.filter(stillRepresented);
  if (!rules.parliamentaryDesignation && rules.designation !== 'popular') {
    return { ...state, politics: { ...politics, coalitionPartyIds: survivingPacts } };
  }

  const winner = politics.lastElection.winningPartyId;
  const sameGovernment = winner === politics.rulingPartyId;
  const expiry = governmentTermEnd(state);
  const incumbent = currentGovernment(state);
  const headId = constitution.headOfState?.personId;
  const eligible = (person: PoliticalContact) => eligibleOfficePerson(state, person)
    && (rules.unified || person.id !== headId);
  const candidate = (person: PoliticalContact) => eligible(person) && canBeginMandate(state, person.id);
  const holder = incumbent && state.civic.contacts.find(person => person.id === incumbent.personId);
  const continues = sameGovernment && holder && eligible(holder) && constitution.provisions['mandato-gobernante'] !== 'parlamentario'
    && (!expiry || expiry > state.currentDate);
  const player = winner === politics.playerPartyId
    ? state.civic.contacts.find(person => person.id === constitution.playerPersonId && candidate(person)) : undefined;
  const representatives = state.civic.contacts.filter(person => person.id !== constitution.playerPersonId
    && partyMembership(person) === winner && candidate(person));
  const successor = player ?? representatives.find(person => person.postId === `parlamentario-${winner}`) ?? representatives[0];
  const next = continues ? state : successor ? startGovernmentTerm(state, successor.id) : endGovernmentTerm(state);
  return {
    ...next,
    politics: {
      ...next.politics, rulingPartyId: winner,
      coalitionPartyIds: currentGovernment(next)
        ? [winner, ...(sameGovernment ? survivingPacts.filter(id => id !== winner) : [])] : [],
    },
  };
}

export function interimGovernmentCandidates(state: GameState): PoliticalContact[] {
  const p = state.constitution.provisions;
  const rules = institutionalRules(p);
  const head = state.constitution.headOfState;
  const term = currentGovernment(state);
  const expiry = governmentTermEnd(state);
  const hereditaryHandover = rules.unified && rules.designation === 'hereditaria' && head && head.personId !== term?.personId;
  const termExpired = !!expiry && expiry <= state.currentDate;
  if (!hasExecutiveOffice(state) || (!hereditaryHandover && !termExpired)) return [];
  if (rules.parliamentaryDesignation && getGovernmentMajorityStatus(state.politics).coalitionSeats < state.politics.absoluteMajority) return [];
  if (rules.designation === 'estado' && !head) return [];
  return state.civic.contacts.filter(person => eligibleOfficePerson(state, person) && canBeginMandate(state, person.id)
    && (rules.unified && rules.designation === 'hereditaria' ? person.id === head?.personId : rules.unified || person.id !== head?.personId));
}

export function confirmInterimGovernment(state: GameState, personId: string): GameState {
  const person = interimGovernmentCandidates(state).find(candidate => candidate.id === personId);
  if (!person) return state;
  const next = startGovernmentTerm(state, personId, true);
  return addNews(next, [nationalNews(next, {
    id: `gobierno-interino-${personId}-${state.currentDate}`, category: 'politica',
    headline: `${person.name} asume la jefatura del Gobierno en funciones`,
    summary: 'La transición conserva los mandatos anteriores y el estado de la campaña.',
    references: [{ kind: 'person', id: personId }, { kind: 'constitutional-article', id: 'mandato-gobernante' }],
    editorial: { lead: 'La jefatura del Gobierno queda cubierta de forma provisional hasta que se resuelva su designación.', protagonistId: personId },
  })]);
}
