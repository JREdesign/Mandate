import { addDays, formatCalendarDateShort } from '../../calendar';
import { contactRole } from '../../characters';
import { addNews, nationalNews, newsOutlet } from '../../news';
import { queueCriticalNotice } from '../../interruptions';
import { canActPublicly } from '../../constitution/rules';
import { organizationById } from '../../organizations';
import { makeNegotiationConductPublic } from '../../proposals/conduct';
import { applyImmediateRepercussion, scheduleRepercussion } from '../../repercussions';
import type { GameState, NewsReference, PoliticalContact, SimulatedNewsEvent } from '../../types';
import { knownAppointmentControversy } from './memory';
import { judicialDraw } from './origins';
import { judicialPoliticalImpact, type JudicialPoliticalStage } from './politicalImpact';
import { judicialPublicOutcomes, type JudicialCase } from './types';

interface CaseSubject { id: string; personId: string }
const caseSubject = (row: JudicialCase): CaseSubject => ({ id: row.id, personId: row.lead.personId });

function caseReferences(subject: CaseSubject): NewsReference[] {
  return [{ kind: 'judicial-case', id: subject.id }, { kind: 'person', id: subject.personId }, { kind: 'ministry', id: 'justicia' }];
}

function sendJudicialNotice(state: GameState, subject: CaseSubject, stage: string, title: string, body: string, pause: boolean, senderId?: string) {
  const id = `${subject.id}/${stage}`;
  const sender = senderId ?? state.civic.contacts.find(person => person.postId === 'fiscalia-general')?.id
    ?? state.civic.contacts.find(person => person.postId === 'asesor-gabinete')?.id ?? 'justicia';
  const contact = state.civic.contacts.find(person => person.id === sender);
  const message = { id, senderId: sender, senderPost: contact ? contactRole(state.civic, contact) : 'Justicia',
    topic: 'Justicia', date: state.currentDate, title,
    body: stage === 'apertura' ? body + '\nEn el expediente puede consultar qué se ha comunicado y en qué punto están las diligencias.' : body,
    references: caseReferences(subject) };
  const next = state.civic.messages.some(item => item.id === id) ? state : { ...state,
    civic: { ...state.civic, messages: [message, ...state.civic.messages] } };
  return pause ? queueCriticalNotice(next, { id, title, judicialCaseId: subject.id, linkedEntityId: subject.id, notes: body },
    { kind: 'judicial-case', id: subject.id }) : next;
}

export function notifyJudicial(state: GameState, row: JudicialCase, stage: string, title: string, body: string, pause: boolean, senderId?: string) {
  return sendJudicialNotice(state, caseSubject(row), stage, title, body, pause, senderId);
}

interface JudicialCoverage {
  historical?: boolean;
  critical?: boolean;
  governmentDelta?: number;
  attention?: number;
  outlet?: string;
  politicalStage?: JudicialPoliticalStage;
  revelation?: SimulatedNewsEvent['revelation'];
}

function publishJudicialStage(state: GameState, subject: CaseSubject, stage: string, headline: string, summary: string,
  options: JudicialCoverage, row?: JudicialCase) {
  const id = `noticia-${subject.id}-${stage}`;
  const references = caseReferences(subject);
  const editorial = {
    protagonistId: subject.personId,
    ...(stage === 'apertura' && {
      lead: 'Las diligencias están abiertas y la Fiscalía sigue examinando los hechos.',
      paragraphs: [summary.replace(/^La información conocida confirma la apertura de diligencias\. /u, '')],
    }),
    ...(stage === 'indicios' && {
      headline: row ? `La Fiscalía formaliza la acusación en la causa de ${row.personName}` : headline,
      lead: 'La acusación incorpora indicios de la investigación. Sigue pendiente la decisión del tribunal.',
    }),
    ...(stage === 'sentencia' && row?.verdict?.kind === 'multa' && {
      headline: `El tribunal impone una multa a ${row.personName}`,
      lead: 'La sentencia fija una obligación de pago pendiente de liquidación.',
    }),
  };
  const story = nationalNews(state, { id, category: 'seguridad', headline, summary, references,
    sourceOrganizationId: options.outlet,
    priority: options.critical ? 'alta' : undefined, historical: options.historical, revelation: options.revelation, editorial });
  const impact = row && options.politicalStage && judicialPoliticalImpact(state, row, options.politicalStage);
  if (impact) return applyImmediateRepercussion(state, { story, ...impact });
  const next = addNews(state, [story]);
  if (next === state || !options.governmentDelta || state.politics.playerRole !== 'gobierno') return next;
  return scheduleRepercussion(next, { id, relatedNewsId: id, title: headline, kind: 'escandalo', references,
    changes: [{ issue: 'justicia', attention: options.attention ?? 1.2, satisfaction: options.governmentDelta }],
    publicity: { id: subject.id, value: options.governmentDelta * .45, days: 45 } });
}

export function reportJudicialStage(state: GameState, row: JudicialCase, stage: string, headline: string, summary: string,
  options: JudicialCoverage = {}) {
  if (!row.publicOn) return state;
  const conduct = row.lead.conduct;
  const next = conduct?.kind === 'negociacion' ? makeNegotiationConductPublic(state, conduct.factId) : state;
  return publishJudicialStage(next, caseSubject(row), stage, headline, summary, { ...options, outlet: options.outlet ?? row.pressSourceId }, row);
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

export function reappointmentReaction(state: GameState, person: PoliticalContact) {
  const controversy = knownAppointmentControversy(state, person.id);
  if (!controversy) return state;
  const { record, weight } = controversy;
  const stage = `nuevo-cargo-${state.currentDate}`;
  const returnToGovernment = person.formerMinister || person.kind === 'ministro';
  const title = returnToGovernment ? `El regreso de ${person.name} al Gobierno reabre el debate`
    : `El nombramiento de ${person.name} reaviva un asunto judicial`;
  const summary = record.outcome === 'investigacion' ? 'El nombramiento vuelve a poner en el debate público una investigación todavía abierta.'
    : `El nombramiento vuelve a poner en el debate público la resolución del ${formatCalendarDateShort(record.date)}. ${judicialPublicOutcomes[record.outcome]}.`;
  const correction = record.clemency ? ` Posteriormente se publicó ${record.clemency.action === 'indultar' ? 'un indulto' : 'una conmutación'}.` : '';
  const critical = weight > .55;
  const next = publishJudicialStage(state, record, stage, title, summary + correction,
    { critical, governmentDelta: -weight * 2.2, attention: weight * 1.2 });
  return critical && next !== state ? sendJudicialNotice(next, record, stage, title, summary + correction, true) : next;
}
