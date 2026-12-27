import { addDays, daysBetween, formatCalendarDateShort } from './calendar';
import { formatSpanishDateLong, formatSpanishInteger } from './concepts';
import { randomDraw } from './characters';
import { corruptionIndex } from './integrity';
import { closeParliamentaryBusiness } from './legislation';
import { addNews, nationalNews } from './news';
import { callSnapElections, getGovernmentMajorityStatus, toggleCoalitionPartner } from './politics';
import { partyPoliticalAlignment } from './relationships';
import { canTakeDirectExecutiveDecision, eligibleElectionParties, hasExecutiveOffice, institutionalRules, partyRecognized } from './constitution/rules';
import { endGovernmentTerm } from './constitution/transitions';
import type { GameState, NewsEditorialDetail, NewsReference, PoliticalSystemState, ScheduledEvent, SimulatedNewsEvent } from './types';

function dispatch(state: GameState, id: string, headline: string, summary: string, references: NewsReference[], editorial: NewsEditorialDetail): SimulatedNewsEvent {
  return nationalNews(state, { id: `${id}-${state.currentDate}`, category: 'politica', headline, summary, references, editorial });
}

export function canCallSnapElection(context: GameState | PoliticalSystemState): boolean {
  const state = 'constitution' in context ? context : undefined;
  const politics = state?.politics ?? context as PoliticalSystemState;
  return !politics.calledElectionDate && !politics.censure
    && (!state || canTakeDirectExecutiveDecision(state) && eligibleElectionParties(state).length > 0 && politics.totalSeats > 0);
}

export function dissolveParliament(state: GameState, afterCensure = false): GameState {
  if (afterCensure) {
    if (!institutionalRules(state.constitution.provisions).censure || !canCallSnapElection(state.politics)) return state;
  } else if (!canCallSnapElection(state)) return state;
  const reason = afterCensure ? 'La pérdida de confianza cierra la tramitación del Gobierno saliente.'
    : 'La disolución cierra la tramitación de la legislatura.';
  const closed = closeParliamentaryBusiness(state, reason);
  const fresh = afterCensure ? endGovernmentTerm(closed) : closed;
  if (!eligibleElectionParties(fresh).length) return fresh;
  const { politics, event } = callSnapElections(fresh.politics, fresh.currentDate);
  if (afterCensure) event.linkedEntityId = 'elecciones-por-censura';
  const agenda = [...fresh.agenda.filter(e => e.kind !== 'elecciones' || e.status !== 'pending'), event].sort((a, b) => a.date.localeCompare(b.date));
  const next = { ...fresh, politics: { ...politics, censure: null }, agenda };
  return addNews(next, [dispatch(next, 'news-disolucion', afterCensure ? 'La moción prospera y se convocan elecciones' : 'El Presidente convoca elecciones anticipadas',
    `Las elecciones se celebrarán el ${formatCalendarDateShort(event.date)}. Las iniciativas pendientes quedan retiradas.`,
    [{ kind: 'party', id: state.politics.rulingPartyId }], {
      headline: afterCensure ? 'La moción de censura desemboca en elecciones anticipadas' : 'El Gobierno convoca elecciones anticipadas',
      lead: `La cita electoral queda fijada para el ${formatSpanishDateLong(event.date)}. La disolución cierra los expedientes parlamentarios en trámite.`,
      context: [{ kind: 'agenda-event', id: event.id }],
    })]);
}

export function canChangeGovernmentPacts(state: GameState): boolean {
  return hasExecutiveOffice(state) && institutionalRules(state.constitution.provisions).confidence && !state.politics.calledElectionDate;
}

export function changeGovernmentPact(state: GameState, partyId: string): GameState {
  const previous = state.politics;
  if (!canChangeGovernmentPacts(state) || (!partyRecognized(state.constitution, partyId) && !previous.coalitionPartyIds.includes(partyId))) return state;
  const politics = toggleCoalitionPartner(previous, partyId, state.currentDate);
  if (politics === previous) return state;
  const party = previous.parties.find(p => p.id === partyId)!;
  const reference = { kind: 'party', id: party.id } as const;
  if (!previous.coalitionPartyIds.includes(partyId)) return addNews({ ...state, politics }, [dispatch(state, `news-apoyo-${partyId}`,
    `${party.acronym} se incorpora al bloque de Gobierno`, `El acuerdo añade ${party.seats} escaños al bloque parlamentario que respalda al Ejecutivo.`, [reference], {
      lead: `El pacto incorpora ${formatSpanishInteger(party.seats)} ${party.seats === 1 ? 'escaño' : 'escaños'} al respaldo parlamentario del Ejecutivo.`,
    })]);
  const delegates = new Set(state.civic.contacts.filter(c => c.kind === 'parlamentario' && c.affiliationId === partyId).map(c => c.id));
  const civic = { ...state.civic, bills: state.civic.bills.map(b => ({ ...b, pledges: b.pledges.filter(id => !delegates.has(id)) })) };
  const constitution = { ...state.constitution, pending: state.constitution.pending.map(reform => ({
    ...reform, pledges: reform.pledges.filter(id => !delegates.has(id)),
  })) };
  return addNews({ ...state, politics, civic, constitution }, [dispatch(state, `news-pacto-${partyId}`, `${party.acronym} abandona el bloque de Gobierno`,
    `Sus ${party.seats} diputados votarán contra los proyectos del Ejecutivo hasta el final de la legislatura.`, [reference], {
      lead: `El Ejecutivo pierde el respaldo de sus ${formatSpanishInteger(party.seats)} escaños. Los compromisos de voto del grupo quedan retirados de los expedientes en trámite.`,
    })]);
}

export function advanceConfidence(state: GameState): { state: GameState; news: SimulatedNewsEvent[] } {
  const pol = state.politics;
  const unchanged = { state, news: [] as SimulatedNewsEvent[] };
  if (!hasExecutiveOffice(state) || !institutionalRules(state.constitution.provisions).censure) return unchanged;
  if (pol.calledElectionDate || !pol.brokenPactIds.length) return unchanged;
  const { coalitionSeats, oppositionSeats } = getGovernmentMajorityStatus(pol);
  const motion = pol.censure;
  if (motion) {
    if (motion.date > state.currentDate) return unchanged;
    const yes = pol.parties.reduce((sum, p) => {
      if (pol.coalitionPartyIds.includes(p.id)) return sum;
      const supports = pol.brokenPactIds.includes(p.id) || p.id === motion.sponsorId || partyPoliticalAlignment(p, state.currentDate).value < 42 ||
        randomDraw(state.civic.seed, `censura-voto/${motion.date}/${p.id}`) < 68 + corruptionIndex(state.civic) * .25;
      return sum + (supports ? p.seats : 0);
    }, 0);
    let next: GameState = { ...state, politics: { ...pol, censure: null, lastCensureDate: state.currentDate } };
    const passed = yes >= pol.absoluteMajority;
    if (passed) next = dissolveParliament(next, true);
    const tally = `${yes} de ${pol.totalSeats} diputados respaldan la moción. Se requieren ${pol.absoluteMajority} votos.`;
    const record = (e: ScheduledEvent): ScheduledEvent => e.linkedEntityId === 'mocion-censura' && e.date === motion.date
      ? { ...e, notes: tally, title: `${passed ? 'Aprobada' : 'Rechazada'} · Moción de censura`,
        ...(passed && { critical: { minute: state.minutesOfDay, reference: { kind: 'party', id: motion.sponsorId } } }) } : e;
    next = { ...next, agenda: next.agenda.map(record), dueEventsToday: next.dueEventsToday.map(record) };
    return { state: next, news: [dispatch(next, 'news-censura-voto', passed ? 'El Congreso retira la confianza al Gobierno' : 'La moción de censura es rechazada', tally,
      [{ kind: 'party', id: motion.sponsorId }], {
        lead: passed && next.politics.calledElectionDate ? 'La moción reúne la mayoría exigida. Se convocan elecciones para renovar la cámara.'
          : passed ? 'La moción reúne la mayoría exigida.'
            : 'La moción se queda por debajo de la mayoría exigida. El Gobierno continúa en el cargo.',
        paragraphs: [tally],
        context: [{ kind: 'agenda-event', id: `censura-${motion.date}` }],
      })] };
  }
  if (coalitionSeats >= pol.absoluteMajority || oppositionSeats < pol.absoluteMajority
      || (pol.nextScheduledElectionDate && daysBetween(state.currentDate, pol.nextScheduledElectionDate) <= 7)) return unchanged;
  if (pol.lastCensureDate && daysBetween(pol.lastCensureDate, state.currentDate) < 90) return unchanged;
  const risk = 2 + Math.max(0, 55 - state.leader.popularity) * .12 + corruptionIndex(state.civic) * .05;
  if (randomDraw(state.civic.seed, `mocion/${state.currentDate}`, 1000) >= risk * 10) return unchanged;
  const sponsor = pol.parties.filter(p => pol.brokenPactIds.includes(p.id) && p.seats > 0).sort((a, b) => b.seats - a.seats)[0];
  if (!sponsor) return unchanged;
  const date = addDays(state.currentDate, 7);
  const event: ScheduledEvent = { id: `censura-${date}`, date, title: `Moción de censura de ${sponsor.acronym}`, kind: 'evento',
    notes: `Si reúne ${pol.absoluteMajority} votos, cesará el Gobierno${eligibleElectionParties(state).length ? ' y se convocarán elecciones' : ''}.`,
    linkedEntityId: 'mocion-censura', status: 'pending', pauseOnReach: true };
  return { state: { ...state, politics: { ...pol, censure: { sponsorId: sponsor.id, date } }, agenda: [...state.agenda, event].sort((a, b) => a.date.localeCompare(b.date)) },
    news: [dispatch(state, 'news-mocion', `${sponsor.acronym} presenta una moción de censura`, `El Congreso decidirá el ${formatCalendarDateShort(date)} si mantiene su confianza en el Ejecutivo.`,
      [{ kind: 'party', id: sponsor.id }], {
        lead: `El Congreso votará el ${formatSpanishDateLong(date)}. La moción requiere ${formatSpanishInteger(pol.absoluteMajority)} votos favorables.`,
        context: [{ kind: 'agenda-event', id: event.id }],
      })] };
}
