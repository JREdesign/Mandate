import { addDays, formatCalendarDateShort } from '../calendar';
import { formatSpanishDateLong, formatSpanishInteger } from '../concepts';
import { constitutionalWait, legislativeWaitMessage, reformWaitUntil } from '../legislativeStability';
import { addNews, nationalNews } from '../news';
import { addParliamentEvent, leadingPartyVotes, parliamentUnavailable, recordParliamentEvent, recordVote } from '../parliament';
import { applyParliamentaryDefeat, organizationHasDefeatResponse } from '../parliamentaryDefeats';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, NewsReference } from '../types';
import { alternativeLabel, articleLabel, type ArticleId } from './catalog';
import {
  constitutionArticle, passesReformVote, reformTitle, requiredReformVotes, type ConstitutionSetup, type PendingReform, type ReformDraft,
  type ReformRecord,
} from './model';
import { reformIssue, reformOutlook, reformPersonalPreference, reformReactions, reformTopics } from './reformOpinions';
import { partyProhibitionImpact } from './partyProhibitions';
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

function reformReading(reform: Pick<ReformRecord, 'changes' | 'religion' | 'parties'>, approved = false) {
  const clauses = reform.changes.map(({ articleId, after }) => {
    const article = articleLabel(articleId);
    return `${article} ${approved ? 'pasa' : 'pasaría'} a regirse por «${alternativeLabel(articleId, after)}».`;
  });
  if (reform.religion) clauses.push(approved ? 'Cambia la confesión oficial.' : 'El texto también modifica la disposición sobre la confesión oficial.');
  if (reform.parties) clauses.push(approved ? 'Se actualiza el reconocimiento legal de los partidos.' : 'El texto propone modificar el reconocimiento legal de los partidos.');
  return clauses.join(' ');
}

export function reformUnavailable(state: GameState, articles: readonly ArticleId[] = []): string | undefined {
  if (!canExerciseExecutive(state)) return 'La presentación corresponde al Gobierno en ejercicio.';
  const wait = constitutionalWait(state, articles);
  if (wait) return legislativeWaitMessage(wait);
  if (articles.length && state.constitution.pending.some(item => affectedArticles(item).some(id => articles.includes(id)))) {
    return 'Ya se tramita una reforma de alguno de los artículos seleccionados.';
  }
  if (state.civic.plenary.queue.length || state.civic.plenary.result) return 'Hay una sesión de votación en curso.';
  if (state.constitution.provisions.reforma === 'ejecutiva') {
    if (!canTakeDirectExecutiveDecision(state)) return 'La potestad de decisión directa corresponde a la jefatura que dirige el Ejecutivo.';
    return;
  }
  if (state.constitution.pending.length >= 5) return 'Cierra una reforma en trámite para abrir otro expediente.';
  return parliamentUnavailable(state);
}

export function submitReform(state: GameState, draft: ReformDraft): GameState {
  const { constitution } = state;
  const { setup, errors, ...changes } = evaluateConstitutionDraft(constitution, draft, state.politics);
  const articles = affectedArticles(changes);
  if (errors.length || !articles.length || reformUnavailable(state, articles)) return state;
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
    editorial: {
      headline: `El Parlamento tramitará «${reformTitle(pending)}»`,
      lead: `La votación de la propuesta constitucional está prevista para el ${formatSpanishDateLong(pending.voteDate)}.`,
      paragraphs: [reformReading(pending)],
      protagonistId: null,
    },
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
    history: history.filter(item => item.status === 'aprobada' || ++other <= 48 || reformWaitUntil(item) > state.currentDate),
  } };
}

function concludeReform(state: GameState, record: ReformRecord, setup?: ConstitutionSetup): GameState {
  const filed = closeFile(state, record);
  const approved = !!setup && record.status === 'aprobada';
  const next = approved ? applyInstitutionalTransition(filed, setup) : filed;
  const reference = { kind: 'constitutional-reform', id: record.id } as const;
  const prohibition = approved ? partyProhibitionImpact(state, setup, reference) : undefined;
  const title = `${record.status === 'aprobada' ? 'Aprobación' : 'Rechazo'} · ${reformTitle(record)}`;
  const count = record.result ? ` ${record.result.yes} votos a favor, ${record.result.no} en contra y ${record.result.abstain} abstenciones. Umbral de ${record.requiredVotes}.` : '';
  const division = record.status === 'rechazada' && record.result ? leadingPartyVotes(state.politics.parties, record.result) : [];
  const leading = division.length ? ` Voto de los principales grupos: ${division.map(group => group.text).join(', ')}.` : '';
  const change = approved ? ' Las disposiciones entran en vigor.' : ' Se conservan las disposiciones vigentes.';
  const restrictions = prohibition ? ` Pierden su reconocimiento ${prohibition.parties.map(party => party.acronym).join(', ')}. Sus representantes conservan el mandato actual.` : '';
  const related = [...references(record), ...division.map(({ party }) => ({ kind: 'party' as const, id: party.id })),
    ...(prohibition?.parties ?? []).map(party => ({ kind: 'party' as const, id: party.id }))];
  const event = nationalNews(next, {
    id: `resultado-${record.id}`, category: 'politica', headline: title,
    summary: `${reformSummary(record)}${count}${leading}${change}${restrictions}`, references: related,
    ...(record.status === 'rechazada' ? { priority: 'alta', popularityChange: record.popularityChange } : {}),
    ...(prohibition ? { impacts: [`${prohibition.support.toLocaleString('es-ES')} % de intención de voto estimada en los partidos afectados`,
      `${prohibition.seats} escaños de esos partidos en la legislatura vigente`] } : {}),
    editorial: {
      headline: record.procedure === 'ejecutiva' ? `El Ejecutivo aprueba «${reformTitle(record)}»`
        : `El Parlamento ${approved ? 'aprueba' : 'rechaza'} «${reformTitle(record)}»`,
      lead: prohibition ? restrictions.trim() : approved ? 'Las nuevas disposiciones constitucionales entran en vigor.'
        : 'El texto no supera la votación y se mantienen las disposiciones vigentes.',
      paragraphs: [reformReading(record, approved), ...[count + leading].map(line => line.trim()).filter(Boolean)],
      ...(record.requiredVotes !== undefined && { facts: [{
        label: 'Votos favorables requeridos', value: formatSpanishInteger(record.requiredVotes),
        source: 'Umbral fijado por el procedimiento constitucional vigente para este expediente.',
      }] }),
      protagonistId: null,
    },
  });
  const updated = recordParliamentEvent(addNews(next, [event]), record.id, title, count.trim());
  const issue = prohibition ? 'libertades' : reformIssue(record);
  const { entries, signal } = reformReactions(state, record, prohibition);
  const response = approved ? entries : entries.filter(item => !organizationHasDefeatResponse(state, item.organizationId, record.id))
    .map(item => ({ ...item, value: -item.value * .45, reason: 'Valora el rechazo del texto según su posición en el debate.' }));
  return scheduleRepercussion(updated, {
    id: `repercusion-${record.id}`, kind: 'reforma', title: prohibition ? 'Reacción a la prohibición de partidos' : `Reacción social · ${reformTitle(record)}`, relatedNewsId: event.id,
    references: [...related, { kind: 'issue', id: issue }, ...response.map(({ organizationId }) => ({ kind: 'organization', id: organizationId } as const))],
    changes: [{ issue, attention: Math.min(7, 1 + affectedArticles(record).length + (prohibition ? prohibition.reach * 5 + prohibition.context * 3 : 0)),
      satisfaction: approved ? signal * 2 : -signal * .75 }],
    organizationReactions: response.length ? { id: record.id, days: 30, entries: response } : undefined,
    relationships: prohibition?.relationships,
  });
}

function reformRecord(reform: PendingReform, date: string, result: Pick<ReformRecord, 'status' | 'inForceOn' | 'result' | 'requiredVotes' | 'reason' | 'popularityChange'>) {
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
    editorial: {
      headline: `Se retira «${reformTitle(record)}»`,
      lead: reason ?? 'El Gobierno retira la propuesta antes del pleno.',
      paragraphs: [reformReading(record)],
      protagonistId: null,
    },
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
  const result = recordVote(reformOutlook(state, reform, true).result, state.politics.parties);
  const requiredVotes = requiredReformVotes(reform.procedure, state.politics.totalSeats);
  const passed = passesReformVote(reform.procedure, state.politics.totalSeats, result);
  const defeat = passed ? undefined : applyParliamentaryDefeat(state, {
    id: reform.id, kind: 'reforma', reference: { kind: 'constitutional-reform', id: reform.id },
    title: reformTitle(reform), newsId: `resultado-${reform.id}`, result, required: requiredVotes,
    importance: affectedArticles(reform).length / 6 + state.civic.attention[reformIssue(reform)] / 250,
    topics: reformTopics(reform), pledges: reform.pledges, preference: person => reformPersonalPreference(state, person.id, reform),
  });
  const record = reformRecord(reform, state.currentDate, {
    status: passed ? 'aprobada' : 'rechazada', inForceOn: passed ? state.currentDate : undefined, requiredVotes, result,
    ...(defeat ? { popularityChange: defeat.delta } : {}),
  });
  return { state: reconcileReforms(concludeReform(defeat?.state ?? state, record, passed ? setup : undefined)), record };
}

export function registerReformPledge(state: GameState, reformId: string, personId: string): GameState {
  return { ...state, constitution: { ...state.constitution, pending: state.constitution.pending.map(item =>
    item.id === reformId && !item.pledges.includes(personId) ? { ...item, pledges: [...item.pledges, personId] } : item) } };
}
