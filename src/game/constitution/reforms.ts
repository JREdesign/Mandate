import { addDays, formatCalendarDateShort } from '../calendar';
import { addNews, nationalNews } from '../news';
import { addParliamentEvent, parliamentUnavailable, recordParliamentEvent } from '../parliament';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, NewsReference } from '../types';
import { alternativeLabel, articleLabel } from './catalog';
import {
  constitutionArticle, passesReformVote, reformTitle, requiredReformVotes, type ConstitutionSetup, type PendingReform, type ReformDraft,
  type ReformRecord,
} from './model';
import { reformIssue, reformOutlook, reformReactions } from './reformOpinions';
import { canExerciseExecutive, canTakeDirectExecutiveDecision } from './rules';
import { applyInstitutionalTransition } from './transitions';
import { affectedArticles, evaluateConstitutionDraft, reviewProposedChanges } from './validation';

function references(reform: Pick<ReformRecord, 'id' | 'changes' | 'religion' | 'parties' | 'authorId'>): NewsReference[] {
  return [{ kind: 'constitutional-reform', id: reform.id }, ...affectedArticles(reform).map(constitutionArticle), { kind: 'person', id: reform.authorId }];
}

function reformSummary(reform: Pick<ReformRecord, 'changes' | 'religion' | 'parties'>) {
  const changes = reform.changes.map(({ articleId, after }) => `${articleLabel(articleId)} → ${alternativeLabel(articleId, after)}.`);
  if (reform.religion) changes.push('Se modifica la confesión oficial.');
  if (reform.parties) changes.push('Se actualiza la lista de partidos reconocidos.');
  return changes.join(' ');
}

export function reformUnavailable(state: GameState): string | undefined {
  if (!canExerciseExecutive(state)) return 'La presentación corresponde al Gobierno en ejercicio.';
  if (state.civic.plenary.queue.length || state.civic.plenary.result) return 'Hay una sesión de votación en curso.';
  if (state.constitution.provisions.reforma === 'ejecutiva') {
    if (!canTakeDirectExecutiveDecision(state)) return 'La potestad de decisión directa corresponde a la jefatura que dirige el Ejecutivo.';
    return;
  }
  if (state.constitution.pending.length >= 5) return 'Cierra una reforma en trámite para abrir otro expediente.';
  return parliamentUnavailable(state);
}

export function submitReform(state: GameState, draft: ReformDraft): GameState {
  if (reformUnavailable(state)) return state;
  const { constitution } = state;
  const { setup, errors, ...changes } = evaluateConstitutionDraft(constitution, draft, state.politics);
  if (errors.length || !affectedArticles(changes).length) return state;
  if (constitution.pending.some(item => affectedArticles(item).some(id => affectedArticles(changes).includes(id)))) return state;
  const number = constitution.nextNumber;
  const file = {
    ...changes, id: `reforma-${number}`, number, authorId: constitution.playerPersonId,
    introduced: state.currentDate, legislature: state.politics.legislatureNumber,
  };
  const procedure = constitution.provisions.reforma;
  const next = { ...state, constitution: { ...constitution, nextNumber: number + 1 } };
  if (procedure === 'ejecutiva') {
    const record: ReformRecord = { ...file, procedure, date: state.currentDate, status: 'aprobada', inForceOn: state.currentDate };
    return concludeReform(next, record, setup);
  }
  const pending: PendingReform = { ...file, procedure, voteDate: addDays(state.currentDate, 7), pledges: [] };
  const scheduled = addParliamentEvent({ ...next, constitution: { ...next.constitution, pending: [...constitution.pending, pending] } }, {
    id: `pleno-${pending.id}`, linkedEntityId: pending.id, kind: 'votacion_constitucional', date: pending.voteDate,
    title: reformTitle(pending), notes: `Umbral constitucional de ${requiredReformVotes(procedure, state.politics.totalSeats)} votos favorables.`,
    status: 'pending', pauseOnReach: true,
  });
  return addNews(scheduled, [nationalNews(scheduled, {
    id: `presentacion-${pending.id}`, category: 'politica',
    headline: `El Parlamento tramitará la ${reformTitle(pending)}`,
    summary: `${reformSummary(pending)} La votación se ha programado para el ${formatCalendarDateShort(pending.voteDate)}.`,
    references: references(pending),
  })]);
}

export function pendingReformUnavailable(state: GameState, reform: PendingReform, checkCalendar = true): string | undefined {
  if (reform.procedure !== state.constitution.provisions.reforma) return 'Cambió el procedimiento de reforma vigente. Presenta de nuevo el texto conforme a la nueva disposición.';
  if (reform.legislature !== state.politics.legislatureNumber) return 'La composición parlamentaria cambió con la renovación de la legislatura.';
  if (checkCalendar) {
    const closed = parliamentUnavailable(state, reform.voteDate);
    if (closed) return closed;
  }
  return reviewProposedChanges(state.constitution, reform, state.politics).errors[0]?.message;
}

function closeFile(state: GameState, record: ReformRecord): GameState {
  const history = [record, ...state.constitution.history];
  let other = 0;
  return { ...state, constitution: {
    ...state.constitution, pending: state.constitution.pending.filter(item => item.id !== record.id),
    history: history.filter(item => item.status === 'aprobada' || ++other <= 48),
  } };
}

function concludeReform(state: GameState, record: ReformRecord, setup?: ConstitutionSetup): GameState {
  const filed = closeFile(state, record);
  const approved = !!setup && record.status === 'aprobada';
  const next = approved ? applyInstitutionalTransition(filed, setup) : filed;
  const title = `${record.status === 'aprobada' ? 'Aprobación' : 'Rechazo'} · ${reformTitle(record)}`;
  const count = record.result ? ` ${record.result.yes} votos a favor, ${record.result.no} en contra y ${record.result.abstain} abstenciones. Umbral de ${record.requiredVotes}.` : '';
  const change = approved ? ' Las disposiciones entran en vigor.' : ' Se conservan las disposiciones vigentes.';
  const event = nationalNews(next, {
    id: `resultado-${record.id}`, category: 'politica', headline: title,
    summary: `${reformSummary(record)}${count}${change}`, references: references(record),
  });
  const updated = recordParliamentEvent(addNews(next, [event]), record.id, title, count.trim());
  const issue = reformIssue(record);
  const { entries, signal } = reformReactions(state, record);
  const response = approved ? entries : entries.map(item => ({ ...item, value: -item.value * .45, reason: 'Valora el rechazo del texto según su posición en el debate.' }));
  return scheduleRepercussion(updated, {
    id: `repercusion-${record.id}`, kind: 'reforma', title, relatedNewsId: event.id,
    references: [...references(record), { kind: 'issue', id: issue }, ...response.map(({ organizationId }) => ({ kind: 'organization', id: organizationId } as const))],
    changes: [{ issue, attention: Math.min(7, 1 + affectedArticles(record).length), satisfaction: approved ? signal * 2 : -signal * .75 }],
    organizationReactions: response.length ? { id: record.id, days: 30, entries: response } : undefined,
  });
}

function reformRecord(reform: PendingReform, date: string, result: Pick<ReformRecord, 'status' | 'inForceOn' | 'result' | 'requiredVotes' | 'reason'>) {
  const { pledges: _pledges, voteDate: _voteDate, ...file } = reform;
  return { ...file, date, ...result };
}

export function withdrawReform(state: GameState, id: string, reason?: string): GameState {
  const reform = state.constitution.pending.find(item => item.id === id);
  if (!reform || (!reason && !canExerciseExecutive(state))) return state;
  const record = reformRecord(reform, state.currentDate, { status: 'retirada', reason });
  const next = recordParliamentEvent(closeFile(state, record), id);
  return addNews(next, [nationalNews(next, { id: `retirada-${id}`, category: 'politica',
    headline: `Retirada · ${reformTitle(record)}`, summary: `${reformSummary(record)} ${reason ?? 'El Gobierno retira la propuesta antes del pleno.'}`,
    references: references(record),
  })]);
}

export function reconcileReforms(state: GameState) {
  return state.constitution.pending.reduce((next, reform) => {
    const reason = pendingReformUnavailable(next, reform);
    return reason ? withdrawReform(next, reform.id, reason) : next;
  }, state);
}

export function countReformVote(state: GameState, reform: PendingReform) {
  if (state.currentDate < reform.voteDate || state.civic.plenary.queue[0] !== reform.id || state.civic.plenary.result) return { state };
  const reason = pendingReformUnavailable(state, reform);
  if (reason) return { state: withdrawReform(state, reform.id, reason) };
  const { setup } = reviewProposedChanges(state.constitution, reform, state.politics);
  const { result } = reformOutlook(state, reform, true);
  const requiredVotes = requiredReformVotes(reform.procedure, state.politics.totalSeats);
  const passed = passesReformVote(reform.procedure, state.politics.totalSeats, result);
  const record = reformRecord(reform, state.currentDate, {
    status: passed ? 'aprobada' : 'rechazada', inForceOn: passed ? state.currentDate : undefined, requiredVotes, result,
  });
  return { state: reconcileReforms(concludeReform(state, record, passed ? setup : undefined)), record };
}

export function registerReformPledge(state: GameState, reformId: string, personId: string): GameState {
  return { ...state, constitution: { ...state.constitution, pending: state.constitution.pending.map(item =>
    item.id === reformId && !item.pledges.includes(personId) ? { ...item, pledges: [...item.pledges, personId] } : item) } };
}
