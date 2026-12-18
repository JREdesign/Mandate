import { addDays, daysBetween } from '../../calendar';
import { addNews, nationalNews, newsOutlet } from '../../news';
import { canActPublicly } from '../../constitution/rules';
import { organizationById } from '../../organizations';
import { scheduleRepercussion } from '../../repercussions';
import type { GameState, NewsReference, ScheduledEvent } from '../../types';
import { judicialDraw } from './origins';
import { knowsJudicialCase } from './queries';
import type { JudicialCase } from './types';

export function caseReferences(row: JudicialCase): NewsReference[] {
  return [{ kind: 'judicial-case', id: row.id }, { kind: 'person', id: row.lead.personId }, { kind: 'ministry', id: 'justicia' }];
}

export function notifyJudicial(state: GameState, row: JudicialCase, stage: string, title: string, body: string, pause: boolean, senderId?: string) {
  const id = `${row.id}/${stage}`;
  const sender = senderId ?? state.civic.contacts.find(person => person.postId === 'fiscalia-general')?.id
    ?? state.civic.contacts.find(person => person.postId === 'asesor-gabinete')?.id ?? 'justicia';
  const message = { id, senderId: sender, topic: 'Justicia', date: state.currentDate, title, body, references: caseReferences(row) };
  const next = state.civic.messages.some(item => item.id === id) ? state : { ...state,
    civic: { ...state.civic, messages: [message, ...state.civic.messages] } };
  if (!pause || next.agenda.some(event => event.id === id)) return next;
  const notice: ScheduledEvent = { id, title, kind: 'evento', judicialCaseId: row.id, linkedEntityId: row.id, notes: body,
    date: state.currentDate, pauseOnReach: true, status: 'completed', closedOn: state.currentDate };
  return { ...next, agenda: [...next.agenda, notice], dueEventsToday: [...next.dueEventsToday, notice], stoppedEarlyForEvent: true };
}

export function reportJudicialStage(state: GameState, row: JudicialCase, stage: string, headline: string, summary: string,
  options: { historical?: boolean; critical?: boolean; governmentDelta?: number; outlet?: string } = {}) {
  if (!row.publicOn) return state;
  const id = `noticia-${row.id}-${stage}`;
  const references = caseReferences(row);
  const story = nationalNews(state, { id, category: 'seguridad', headline, summary, references,
    sourceOrganizationId: options.outlet ?? row.pressSourceId,
    priority: options.critical ? 'alta' : undefined, historical: options.historical });
  const next = addNews(state, [story]);
  if (next === state || !options.governmentDelta || state.politics.playerRole !== 'gobierno') return next;
  return scheduleRepercussion(next, { id, relatedNewsId: id, title: headline, kind: 'escandalo', references,
    changes: [{ issue: 'justicia', attention: 1.2, satisfaction: options.governmentDelta }],
    publicity: { id: row.id, value: options.governmentDelta * .45, days: 45 } });
}

export function pressDiscoversCase(state: GameState, row: JudicialCase) {
  if (row.publicOn || !row.work && row.phase === 'instruccion') return;
  const press = state.constitution.provisions.prensa;
  const access = { garantizada: .60, restringida: .30, estatal: .07 }[press];
  const exposure = row.accountableGovernment ? .18 : 0;
  if (state.currentDate !== addDays(row.openedOn, 5) && state.currentDate !== addDays(row.openedOn, 18)) return;
  if (judicialDraw(state, row.id + `/prensa/${state.currentDate}`) >= access * (.35 + .65 * row.lead.trace) + exposure * access) return;
  return newsOutlet(state.civic, row.id + '/redaccion', group => Math.abs(group.interests.justicia ?? 0));
}

export function publicClemencyAdvocate(state: GameState) {
  const advocate = state.civic.contacts.find(person => person.affiliationId === 'derechos' && !person.retiredOn && !person.deceased && !person.custodyCaseId);
  const organization = organizationById(state.civic, 'derechos');
  return { senderId: advocate?.id, canPublish: !!organization && canActPublicly(state.constitution.provisions, organization.category)
    && state.constitution.provisions.prensa !== 'estatal' };
}

export function reappointmentReaction(state: GameState, former: JudicialCase, name: string) {
  if (!knowsJudicialCase(state, former) || !former.publicOn) return state;
  const age = daysBetween(former.verdict?.date ?? former.publicOn, state.currentDate);
  const weight = former.lead.severity * Math.max(.18, 1 - age / (7 * 365));
  const title = `El regreso de ${name} al Gobierno abre un debate`;
  const next = reportJudicialStage(state, former, `nuevo-cargo-${state.currentDate}`, title,
    'La oposición y las organizaciones piden explicaciones por los antecedentes públicos del nuevo titular.',
    { critical: weight > .55, governmentDelta: -weight * 2.2 });
  return weight > .55 ? notifyJudicial(next, former, 'nuevo-cargo-' + next.currentDate, title, 'La polémica se refiere al expediente conocido y al nuevo nombramiento.', true) : next;
}
