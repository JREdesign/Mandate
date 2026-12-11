import { getGovernmentMajorityStatus, computeScheduledElectionDate, computeSnapElectionDate } from '../politics';
import { addNews, nationalNews } from '../news';
import type { GameState, PoliticalContact, ScheduledEvent } from '../types';
import type { ConstitutionSetup } from './model';
import {
  canBeginMandate, canExerciseExecutive, currentGovernment, eligibleElectionParties, governmentTermEnd,
  hasExecutiveOffice, institutionalRules, stateOfficeLabel,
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
      pendingInvestiture: rules.investiture && politics.pendingInvestiture,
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
  const needsInvestiture = !oldRules.investiture && nextRules.investiture;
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
      pendingInvestiture: state.politics.pendingInvestiture || needsInvestiture,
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
  const governmentTitle = person.gender === 'f' ? 'Presidenta del Gobierno' : 'Presidente del Gobierno';
  const stateTitle = stateOfficeLabel(state.constitution.provisions, person.gender);
  const interim = (isStateHolder && head.interim) || (isGovernmentHolder && government.interim);
  const title = isStateHolder && isGovernmentHolder ? `${stateTitle} y jefatura del Gobierno` : isStateHolder ? stateTitle : governmentTitle;
  return interim ? `${title} en funciones` : title;
}

function eligibleOfficePerson(state: GameState, person: PoliticalContact) {
  return person.nationId === state.playerNationId && !person.retiredOn && !person.deceased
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
  })]);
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
    ...state.constitution.governmentTerms.map(term => term.endedOn ? term : { ...term, endedOn: state.currentDate })];
  return {
    ...state,
    leader: { ...state.leader, title: player ? (headOfState?.personId === personId
      ? stateOfficeLabel(p, state.leader.gender) : state.leader.gender === 'f' ? 'Presidenta del Gobierno' : 'Presidente del Gobierno') : 'Sin cargo ejecutivo' },
    constitution: { ...state.constitution, governmentTerms, headOfState, pastHeadsOfState },
    politics: { ...state.politics, playerRole: player ? 'gobierno' : 'oposicion', pendingInvestiture: false },
  };
}

export function investitureUnavailable(state: GameState): string | undefined {
  const rules = institutionalRules(state.constitution.provisions);
  const term = currentGovernment(state);
  if (!rules.investiture || (!state.politics.pendingInvestiture && !term?.interim) || !hasExecutiveOffice(state)) {
    return 'No hay una investidura disponible para este cargo.';
  }
  const expiry = governmentTermEnd(state);
  const newTerm = state.constitution.provisions['mandato-gobernante'] === 'parlamentario' || (expiry && expiry <= state.currentDate);
  if (newTerm && !canBeginMandate(state, state.constitution.playerPersonId)) return 'La persona ha alcanzado el límite constitucional de mandatos.';
  const support = getGovernmentMajorityStatus(state.politics).coalitionSeats;
  if (support < state.politics.absoluteMajority) return `La investidura provisional requiere ${state.politics.absoluteMajority} apoyos. El bloque dispone de ${support}.`;
}

export function confirmInvestiture(state: GameState): GameState {
  if (investitureUnavailable(state)) return state;
  const term = currentGovernment(state)!;
  const expiry = governmentTermEnd(state);
  if (state.constitution.provisions['mandato-gobernante'] === 'parlamentario' || (expiry && expiry <= state.currentDate)) {
    return startGovernmentTerm(state, term.personId);
  }
  const governmentTerms = state.constitution.governmentTerms.map(item => item === term ? { ...item, interim: undefined } : item);
  return { ...state, constitution: { ...state.constitution, governmentTerms }, politics: { ...state.politics, pendingInvestiture: false } };
}

export function continueCaretaker(state: GameState): GameState {
  if (!state.politics.pendingInvestiture || !hasExecutiveOffice(state)) return state;
  const term = currentGovernment(state);
  const governmentTerms = state.constitution.governmentTerms.map(item => item === term ? { ...item, interim: true as const } : item);
  return { ...state, constitution: { ...state.constitution, governmentTerms }, politics: { ...state.politics, pendingInvestiture: false } };
}

export function interimGovernmentCandidates(state: GameState): PoliticalContact[] {
  const p = state.constitution.provisions;
  const rules = institutionalRules(p);
  const head = state.constitution.headOfState;
  const term = currentGovernment(state);
  const expiry = governmentTermEnd(state);
  const hereditaryHandover = rules.unified && rules.designation === 'hereditaria' && head && head.personId !== term?.personId;
  const termExpired = !!expiry && expiry <= state.currentDate;
  const termLimitReached = !!term?.interim && !canBeginMandate(state, term.personId);
  if (!hasExecutiveOffice(state) || (!hereditaryHandover && !termExpired && !termLimitReached)) return [];
  if (rules.investiture && getGovernmentMajorityStatus(state.politics).coalitionSeats < state.politics.absoluteMajority) return [];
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
  })]);
}
