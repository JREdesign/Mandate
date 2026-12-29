import { retainDebtPayments } from './finance/ledger';
import { retainInactiveBusinessHistory } from './enterprises/accounts';
import { retainExchangeAgreements } from './exchange/agreementRecords';
import { MAX_PERSONAL_MOVEMENTS, retainedPersonalMovements } from './personalFinances';
import { MONTHLY_HISTORY_LIMIT, retainAnnual, retainMonthly, yearAtClose, yearFromStart, yearInDate } from './statisticalHistory';
import { addMonths } from './calendar';
import { canAttendAppointment, MEETING_SLOTS } from './appointments';
import { retainJudicialHistory } from './justice/cases/memory';
import { partyMembership } from './affiliations';
import { retainInterlocutionHistory } from './interlocution';
import { retainNegotiations } from './proposals/model';
import { newsReferenceLabel } from './news';
import type { GameState, OpinionModifier, ScheduledEvent } from './types';

/** Normalize older campaigns once when loaded, using the same exercise boundary as the writers. */
export function normalizeSavedStatistics(state: GameState) {
  const { currentDate, territorialEconomy, exchange, enterprises, construction, finance } = state;
  if (territorialEconomy) {
    const { history, resources } = territorialEconomy;
    history.annual = retainAnnual(history.annual, currentDate, yearAtClose);
    if (resources) resources.history.annual = retainAnnual(resources.history.annual, currentDate, yearFromStart);
  }
  if (exchange) exchange.history.annual = retainAnnual(exchange.history.annual, currentDate, yearInDate);
  if (state.interior) state.interior = { ...state.interior,
    monthly: retainMonthly(state.interior.monthly, currentDate), annual: retainAnnual(state.interior.annual, currentDate, yearAtClose) };
  if (state.justice) state.justice = { ...state.justice,
    monthly: retainMonthly(state.justice.monthly, currentDate), annual: retainAnnual(state.justice.annual, currentDate, yearAtClose) };
  if (construction?.annual) construction.annual = retainAnnual(construction.annual, currentDate, yearAtClose);
  if (finance) {
    finance.annual = retainAnnual(finance.annual, currentDate, yearInDate);
    finance.debts = retainDebtPayments(finance.debts, currentDate);
  }
  if (enterprises) {
    enterprises.history.annual = retainAnnual(enterprises.history.annual, currentDate, yearAtClose);
    for (const history of Object.values(enterprises.regionalHistory ?? {}))
      history.annual = retainAnnual(history.annual, currentDate, yearAtClose);
    for (const company of Object.values(enterprises.companies)) {
      if (company.status === 'cerrada') company.history = retainInactiveBusinessHistory(company.history, currentDate);
      else company.history.annual = retainAnnual(company.history.annual, currentDate, yearAtClose);
    }
  }
  const ideology = state.civic.ideology;
  if (ideology.history.length > MONTHLY_HISTORY_LIMIT + 1)
    ideology.history = [ideology.history[0], ...ideology.history.slice(-MONTHLY_HISTORY_LIMIT)];
}

export function expireTemporaryRecords(state: GameState): GameState {
  const { currentDate, civic } = state;
  const cutoff = addMonths(currentDate, -3);
  const unexpired = (modifier: OpinionModifier) => !modifier.expiresOn || modifier.expiresOn > currentDate;
  const contactById = new Map(civic.contacts.map(person => [person.id, person]));
  const judicialHistory = retainJudicialHistory(state);
  const survivingConduct = new Set(judicialHistory.judicialCases?.flatMap(row => row.lead.conduct?.kind === 'negociacion' ? [row.lead.conduct.factId] : []));
  const facts = currentDate.endsWith('-01') && state.confidentialFacts ? Object.fromEntries(Object.entries(state.confidentialFacts)
    .filter(([id, fact]) => !fact.publicOn || fact.publicOn >= addMonths(currentDate, -60) || survivingConduct.has(id))) : state.confidentialFacts;
  const news = state.newsFeed.filter(event => event.historical || event.date >= cutoff);
  const newsIds = new Set(news.map(event => event.id));
  const historyReferences = new Set<string>();
  for (const row of judicialHistory.judicialCases ?? []) historyReferences.add(row.lead.personId);
  for (const record of judicialHistory.judicialMemory ?? []) historyReferences.add(record.personId);
  historyReferences.add(state.constitution.playerPersonId);
  if (state.constitution.headOfState) historyReferences.add(state.constitution.headOfState.personId);
  for (const term of state.constitution.pastHeadsOfState) historyReferences.add(term.personId);
  for (const term of state.constitution.governmentTerms) historyReferences.add(term.personId);
  for (const record of state.constitution.history) historyReferences.add(record.authorId);
  for (const row of civic.interlocution?.commitments ?? []) historyReferences.add(row.actorId);
  for (const fact of Object.values(facts ?? {})) {
    historyReferences.add(fact.subjectId);
    for (const [id, knowledge] of Object.entries(fact.knownBy)) {
      historyReferences.add(id);
      if (knowledge.sourceId) historyReferences.add(knowledge.sourceId);
    }
  }
  for (const property of state.personalFinances?.properties ?? []) historyReferences.add(property.ownerId);
  const retainedConducts = new Set(state.judicialCases?.flatMap(row => {
    const conduct = row.lead.conduct;
    if (row.verdict || !conduct || conduct.kind === 'negociacion') return [];
    return [conduct.kind === 'actuacion' ? conduct.eventId : conduct.meetingId];
  }));
  const savedAgenda = new Map(state.agenda.map(event => [event.id, event]));
  const agenda: ScheduledEvent[] = [];
  for (const event of state.agenda) {
    let updated = event;
    if (event.meeting && (event.status === 'pending' || event.status === 'proposed' || event.status === 'active')) {
      const missedOffer = event.status === 'proposed' && (event.date < currentDate ||
        event.date === currentDate && MEETING_SLOTS[event.meeting.slot].minute <= state.minutesOfDay);
      const superseded = event.status === 'proposed' && event.meeting.replacesId
        && savedAgenda.get(event.meeting.replacesId)?.status !== 'pending';
      if (!canAttendAppointment(state, event, contactById.get(event.meeting.personId)) || missedOffer || superseded) updated = { ...event, status: 'cancelled', closedOn: currentDate };
    }
    if (!['completed', 'cancelled'].includes(updated.status) || (updated.closedOn ?? updated.date) >= cutoff ||
      updated.kind === 'elecciones' || updated.linkedEntityId === 'mocion-censura' || retainedConducts.has(updated.id)) {
      agenda.push(updated);
      if (updated.meeting) historyReferences.add(updated.meeting.personId);
      if (updated.personalActivity && updated.personalActivity.kind !== 'propiedad') historyReferences.add(updated.personalActivity.doctorId);
    }
  }
  const negotiations = retainNegotiations(state, agenda);
  for (const row of negotiations ?? []) {
    historyReferences.add(row.personId);
    historyReferences.add(row.playerId);
  }
  const interlocution = retainInterlocutionHistory(state);
  const agendaById = new Map(agenda.map(event => [event.id, event]));
  const messages = civic.messages.filter(message => message.date >= cutoff).map(message => {
    if (message.invitation?.appointmentId && !agendaById.has(message.invitation.appointmentId)) {
      return { ...message, invitation: undefined };
    }
    return message;
  });
  const exchange = retainExchangeAgreements({ ...state, agenda, newsFeed: news, civic: {
    ...civic, messages, ...(interlocution && { interlocution: { ...interlocution, negotiations } }),
  } });
  for (const agreement of exchange?.agreements ?? []) {
    if (!agreement.signedBy) continue;
    historyReferences.add(agreement.signedBy.domestic);
    historyReferences.add(agreement.signedBy.foreign);
  }
  for (const item of [...news, ...messages, ...civic.pendingRepercussions]) {
    for (const reference of item.references ?? []) if (reference.kind === 'person') historyReferences.add(reference.id);
  }
  for (const message of messages) historyReferences.add(message.senderId);
  for (const entry of state.initiatives?.entries ?? []) {
    historyReferences.add(entry.actor.personId);
    for (const reference of entry.references) if (reference.kind === 'person') historyReferences.add(reference.id);
  }
  for (const item of civic.pendingRepercussions) for (const response of item.relationships ?? []) historyReferences.add(response.personId);
  for (const bill of civic.bills) for (const id of bill.pledges) historyReferences.add(id);
  for (const reform of state.constitution.pending) {
    historyReferences.add(reform.authorId);
    for (const id of reform.pledges) historyReferences.add(id);
  }
  for (const id of Object.keys(civic.dossiers)) historyReferences.add(id);
  const contacts = civic.contacts.filter(person => !person.retiredOn || person.retiredOn >= cutoff
    || historyReferences.has(person.id) || !!person.familyRole || !!person.foreignOffice || !!partyMembership(person)).map(person => ({
    ...person, modifiers: person.modifiers.filter(unexpired), interactions: person.interactions
      .filter(entry => entry.date >= cutoff || entry.meetingId && retainedConducts.has(entry.meetingId))
      .map(entry => entry.meetingId && !agendaById.has(entry.meetingId) ? { ...entry, meetingId: undefined } : entry),
    lastMeeting: person.lastMeeting && person.lastMeeting.date >= cutoff ? person.lastMeeting : undefined,
    dismissal: person.dismissal && person.dismissal.date >= cutoff ? person.dismissal : undefined,
  }));
  const dueEventsToday = state.dueEventsToday.map(event => agendaById.get(event.id)).filter((event): event is ScheduledEvent =>
    !!event && event.status !== 'cancelled' && (event.closedOn ?? event.date) >= cutoff);
  const finances = state.personalFinances;
  const next = {
    ...state, ...judicialHistory, agenda, dueEventsToday, stoppedEarlyForEvent: state.stoppedEarlyForEvent && dueEventsToday.length > 0,
    ...(exchange && { exchange }),
    ...(facts && { confidentialFacts: facts }),
    ...(finances && (currentDate.endsWith('-01') || finances.playerMovements.length > MAX_PERSONAL_MOVEMENTS)
      && { personalFinances: { ...finances, playerMovements: retainedPersonalMovements(finances.playerMovements, currentDate) } }),
    unreadNewsCount: Math.min(state.unreadNewsCount, news.length),
    politics: state.politics.parties.some(party => party.relationshipModifiers?.some(modifier => !unexpired(modifier)))
      ? { ...state.politics, parties: state.politics.parties.map(party => party.relationshipModifiers
        ? { ...party, relationshipModifiers: party.relationshipModifiers.filter(unexpired) } : party) } : state.politics,
    civic: {
      ...civic, contacts, messages, ideologyModifiers: civic.ideologyModifiers.filter(unexpired),
      ...(interlocution && { interlocution: interlocution.negotiations === negotiations ? interlocution : { ...interlocution, negotiations } }),
      ...(civic.institutionalRelationships && { institutionalRelationships: Object.fromEntries(Object.entries(civic.institutionalRelationships)
        .flatMap(([key, rows]) => {
          const active = rows.filter(unexpired);
          return active.length ? [[key, active]] : [];
        })) }),
      organizations: Object.fromEntries(Object.entries(civic.organizations).map(([id, organization]) => [
        id, organization.modifiers ? { ...organization, modifiers: organization.modifiers.filter(unexpired) } : organization,
      ])),
      president: { ...civic.president, modifiers: civic.president.modifiers.filter(unexpired) },
      recentRepercussions: civic.recentRepercussions.filter(item => item.date >= cutoff)
        .map(item => item.newsId && !newsIds.has(item.newsId) ? { ...item, newsId: undefined } : item),
    },
  };
  return {
    ...next,
    newsFeed: news.map(event => ({
      ...event, references: event.references?.filter(reference => !!newsReferenceLabel(next, reference)),
      relatedNewsId: event.relatedNewsId && newsIds.has(event.relatedNewsId) ? event.relatedNewsId : undefined,
      ...(event.historical && event.date < cutoff ? { reaction: undefined, issueChanges: undefined, organizationReactions: undefined } : {}),
    })),
  };
}
