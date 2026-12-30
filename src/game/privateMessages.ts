import { addDays, daysBetween } from './calendar';
import { firstMeetingSlot, isAvailablePerson, suggestedMeetingDuration } from './appointments';
import { contactReferences } from './affiliations';
import { CIVIC_ISSUES, ISSUES, LAW_BY_ID } from './civicData';
import { communicationFact, formatSpanishDateLong, formatSpanishNumber } from './concepts';
import { contactRole } from './characters';
import { foreignAdviceDispatch } from './diplomacy/advice';
import { organizationById } from './organizations';
import { MINISTRIES, getMinistryTitle } from './ministries';
import { foreignExecutive } from './foreignLeaders';
import { ministryManagement } from './policyExecution';
import { getGovernmentMajorityStatus } from './politics';
import { managementMinisterNote } from './management/communication';
import { round1 } from './policies';
import type { GameState, NewsReference, PoliticalContact, PrivateMessage } from './types';

export function inboxMessages(state: GameState): PrivateMessage[] {
  return state.civic.messages.filter(message => !message.deleted);
}

export function readPrivateMessage(state: GameState, id: string): GameState {
  if (!state.civic.messages.some(message => message.id === id && !message.deleted && !message.read)) return state;
  return { ...state, civic: { ...state.civic, messages: state.civic.messages.map(message =>
    message.id === id ? { ...message, read: true } : message) } };
}

export function deletePrivateMessage(state: GameState, id: string): GameState {
  if (!state.civic.messages.some(message => message.id === id && !message.deleted)) return state;
  // Keep the record until it expires so removing it from the inbox cannot trigger a duplicate report.
  return { ...state, civic: { ...state.civic, messages: state.civic.messages.map(message =>
    message.id === id ? { ...message, deleted: true } : message) } };
}

export function advancePrivateMessages(state: GameState): GameState {
  if (state.dayCount < 3) return state;
  const { civic, currentDate } = state;
  const received = civic.messages;
  const sent: PrivateMessage[] = [];
  const last = (topic: string) => received.find(message => message.topic === topic);
  const recent = (topic: string, days: number) => {
    const message = last(topic);
    return !!message && daysBetween(message.date, currentDate) < days;
  };
  const send = (person: PoliticalContact | undefined, topic: string, title: string, body: string, references: NewsReference[] = [],
    meet = false, priority?: PrivateMessage['priority'], briefing?: PrivateMessage['briefing'], publicNews?: string[]) => {
    const duration = person && meet ? suggestedMeetingDuration(state, person) : undefined;
    const slot = person && duration && !state.agenda.some(event => event.meeting?.personId === person.id && event.status === 'pending')
      ? firstMeetingSlot(state, addDays(currentDate, 2), undefined, person, duration) : undefined;
    sent.push({
      id: `mensaje-${topic}-${currentDate}`, topic, senderId: person?.id ?? 'presidencia', senderPost: person ? contactRole(civic, person) : 'Presidencia', date: currentDate, title, body,
      references: [...(person ? contactReferences(person) : []), ...references], priority,
      invitation: slot ? { ...slot, visibility: 'discreta', duration } : undefined,
      briefing, ...(publicNews?.length && { publicNews }),
    });
  };
  const contacts = civic.contacts.filter(isAvailablePerson);
  const chief = contacts.find(person => person.postId === 'asesor-gabinete');
  const foreignAdvice = foreignAdviceDispatch(state);
  if (foreignAdvice) {
    const minister = contacts.find(person => person.id === civic.cabinet.exteriores) ?? chief;
    const { advice, references } = foreignAdvice;
    send(minister, foreignAdvice.topic, advice.title, advice.text, references, false,
      advice.tone === 'problem' ? 'importante' : undefined, { facts: advice.facts });
  }
  const managementNote = managementMinisterNote(state);
  if (managementNote && !recent(managementNote.topic, 90)) {
    const minister = contacts.find(person => person.id === civic.cabinet[managementNote.ministry]) ?? chief;
    send(minister, managementNote.topic, managementNote.title, managementNote.body, managementNote.references, false, 'importante');
  }
  const previous = last('gabinete');
  const since = previous?.date ?? addDays(currentDate, -7);
  const popularityDrop = previous?.approval === undefined ? 0 : round1(state.leader.popularity - previous.approval);
  const governing = state.politics.parties.find(party => party.id === state.politics.rulingPartyId);
  const pollDrop = previous?.polling === undefined || !governing ? 0 : round1(governing.pollingShare - previous.polling);
  const majority = getGovernmentMajorityStatus(state.politics);
  const concerns = [...CIVIC_ISSUES].sort((a, b) => (civic.attention[b] - civic.satisfaction[b] * .4) - (civic.attention[a] - civic.satisfaction[a] * .4));
  const top = concerns[0];
  const latestVote = civic.history.find(record => record.date > since && record.status !== 'retirada');
  const vacant = MINISTRIES.filter(ministry => !civic.cabinet[ministry.id]);
  const weak = MINISTRIES.filter(ministry => civic.cabinet[ministry.id]).map(ministry =>
    ({ ...ministry, effectiveness: ministryManagement(civic, ministry.id).effectiveness }))
    .sort((a, b) => a.effectiveness - b.effectiveness)[0];
  const agenda = state.agenda.filter(event => event.status === 'pending' && event.date <= addDays(currentDate, 7))
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const major = state.newsFeed.find(item => item.date > since && (item.id.startsWith('news-aplicacion-') || item.historical || Math.abs(item.popularityChange ?? 0) >= 1));
  const economicUpdate = state.newsFeed.find(item => item.date > since && item.id.startsWith('news-economia-'));
  const supplyUpdate = state.newsFeed.find(item => item.date === currentDate && item.id.startsWith('news-recursos-'));
  const initiatives = state.initiatives?.entries.filter(entry => !entry.closedOn) ?? [];
  const coveredByAdvice = supplyUpdate && initiatives.some(entry =>
    entry.objective.kind === 'power' && (supplyUpdate.id.startsWith('news-recursos-deficit-electrico-') || supplyUpdate.id.startsWith('news-recursos-dependencia-'))
    || entry.objective.kind === 'material' && supplyUpdate.id.startsWith(`news-recursos-escasez-${entry.objective.resource}-`));
  if (supplyUpdate && !coveredByAdvice && !recent('abastecimiento', 12)) {
    const minister = contacts.find(person => person.id === civic.cabinet.industria) ?? chief;
    send(minister, 'abastecimiento', supplyUpdate.headline,
      `${supplyUpdate.summary}\nLe dejo el balance de Industria para que pueda comprobar el suministro y su evolución tras el próximo cierre.`,
      [{ kind: 'ministry-tab', id: 'industria/physical' }, ...(supplyUpdate.references ?? [])], false, 'importante', undefined, [supplyUpdate.id]);
  }
  const reform = state.constitution.pending.find(item => !civic.messages.some(message =>
    message.topic === 'constitucion' && message.references?.some(reference => reference.kind === 'constitutional-reform' && reference.id === item.id)));
  if (reform && !recent('constitucion', 5)) {
    const required = requiredReformVotes(reform.procedure, state.politics.totalSeats);
    const estimate = reformOutlook(state, reform).result.yes;
    send(chief, 'constitucion', 'Apoyos para la reforma constitucional',
      `${reformTitle(reform)} ${estimate >= required
        ? 'reúne sobre el papel los apoyos necesarios. Conviene confirmar cómo votará cada grupo.'
        : 'aún queda por debajo de los apoyos necesarios. El expediente muestra la posición prevista de cada grupo antes del pleno.'}`,
      [{ kind: 'constitutional-reform', id: reform.id }], false, undefined, {
        period: `Previsión a ${formatSpanishDateLong(currentDate)}`,
        facts: [communicationFact('projectedVotes', estimate), communicationFact('requiredVotes', required, `Cámara de ${state.politics.totalSeats} escaños.`)],
      });
  }
  if (!recent('gabinete', 7) && (latestVote || vacant.length || popularityDrop <= -1.5 || Math.abs(pollDrop) >= 1.5
    || state.politics.censure || major || economicUpdate || agenda || !recent('gabinete', 14))) {
    const references: NewsReference[] = [{ kind: 'issue', id: top }];
    const lines = [`Le señalo «${ISSUES[top]}» entre las prioridades de este informe. En Opinión pública puede consultar cómo ha evolucionado y qué grupos le conceden más importancia.`];
    if (Math.abs(popularityDrop) >= 1.5) lines.push(
      `Su popularidad ${popularityDrop < 0 ? 'ha bajado' : 'ha subido'} ${formatSpanishNumber(Math.abs(popularityDrop))} puntos porcentuales desde el informe del ${formatSpanishDateLong(since)}.`);
    const facts = [
      communicationFact('concern', round1(civic.attention[top]), `Asunto: ${ISSUES[top]}.`),
      communicationFact('satisfaction', round1(civic.satisfaction[top]), `Asunto: ${ISSUES[top]}.`),
      communicationFact('approval', round1(state.leader.popularity)),
    ];
    const comparableLines: string[] = [];
    function append(text: string, comparable = text) {
      lines.push(text);
      comparableLines.push(comparable);
    }
    if (governing && Math.abs(pollDrop) >= 1.5) {
      append(`El sondeo de ${governing.acronym} ${pollDrop < 0 ? 'pierde' : 'gana'} ${formatSpanishNumber(Math.abs(pollDrop))} puntos porcentuales desde el informe anterior.`);
      facts.push(communicationFact('polling', round1(governing.pollingShare), `Partido: ${governing.name}.`));
      references.push({ kind: 'party', id: governing.id });
    }
    if (latestVote) {
      const law = LAW_BY_ID[latestVote.lawId];
      const execution = civic.policyExecution[law.policyId];
      append(`El expediente de «${law.title}» quedó ${latestVote.status === 'aprobada' ? 'aprobado' : 'rechazado'}.${latestVote.status === 'aprobada'
        ? execution ? ' Su aplicación sigue en curso.' : ' Puede consultar el resultado en el expediente.' : ''}`);
      references.push({ kind: 'legislative-file', id: latestVote.id }, { kind: 'law', id: law.id });
    }
    if (vacant.length) {
      append(vacant.length === 1 ? `La cartera de ${vacant[0].name} sigue vacante. Queda por nombrar a su titular.`
        : `Siguen vacantes ${vacant.length} carteras.`,
        `${vacant.length} ${vacant.length === 1 ? 'cartera vacante' : 'carteras vacantes'} con gestión al 50 %.`);
      references.push(...vacant.map(ministry => ({ kind: 'ministry' as const, id: ministry.id })));
    }
    if (weak && weak.effectiveness < 65) {
      append(`Conviene revisar las medidas en aplicación en el ${getMinistryTitle(weak.id)}.`,
        `${getMinistryTitle(weak.id)} registra una efectividad del ${weak.effectiveness} %.`);
      facts.push(communicationFact('ministerManagement', weak.effectiveness, getMinistryTitle(weak.id) + '.'));
      references.push({ kind: 'ministry', id: weak.id });
    }
    if (state.politics.brokenPactIds.length || state.politics.censure) {
      append(`El Gobierno cuenta con ${majority.coalitionSeats} escaños de apoyo${state.politics.censure ? ' y tiene una moción de censura en trámite' : ' tras la ruptura de un pacto'}.`);
      if (state.politics.censure) {
        references.push({ kind: 'party', id: state.politics.censure.sponsorId });
        const vote = state.agenda.find(event => event.linkedEntityId === 'mocion-censura' && event.status === 'pending');
        if (vote) references.push({ kind: 'agenda-event', id: vote.id });
      }
      references.push(...state.politics.brokenPactIds.map(id => ({ kind: 'party' as const, id })));
    }
    if (agenda) {
      append(`El siguiente asunto en agenda es «${agenda.title}», el ${formatSpanishDateLong(agenda.date)}.`);
      references.push({ kind: 'agenda-event', id: agenda.id });
    }
    if (economicUpdate) {
      append(economicUpdate.summary);
      references.push(...(economicUpdate.references ?? []));
    }
    if (major && !latestVote) {
      append(`En la crónica destaca «${major.headline}».`);
      references.push(...(major.references ?? []));
    }
    const body = lines.join('\n');
    // Los informes de partidas anteriores conservan la redacción usada para esta comparación.
    const comparison = { issue: `La prioridad ciudadana es «${ISSUES[top]}»`.split(' (')[0], otherLines: comparableLines.join('\n') };
    const previousComparison = previous?.briefing?.comparison ?? (previous && {
      issue: previous.body.split('\n')[0].split(' (')[0], otherLines: previous.body.split('\n').slice(2).join('\n'),
    });
    const samePriorities = previousComparison?.issue === comparison.issue
      && !latestVote && !major && !economicUpdate && !agenda && !state.politics.censure && popularityDrop > -1.5 && Math.abs(pollDrop) < 1.5
      && previousComparison.otherLines === comparison.otherLines;
    if (!samePriorities || !recent('gabinete', 21)) {
      const important = state.politics.censure || popularityDrop <= -1.5 || Math.abs(pollDrop) >= 1.5;
      send(chief, 'gabinete', chief ? 'Informe de Jefatura de Gabinete' : 'Informe de Presidencia', body, references, false, important ? 'importante' : undefined,
        { period: `Situación a ${formatSpanishDateLong(currentDate)}`, facts, comparison },
        [...(economicUpdate ? [economicUpdate.id] : []), ...(major && !latestVote ? [major.id] : [])]);
      sent.at(-1)!.approval = state.leader.popularity;
      sent.at(-1)!.polling = governing?.pollingShare;
    }
  }
  const group = contacts.find(person => person.kind === 'social' && ['sindicato', 'asociacion'].includes(organizationById(civic, person.affiliationId)?.category ?? '')
    && civic.organizations[person.affiliationId].mobilization !== 'calma' && !recent(`movilizacion-${person.affiliationId}`, 24));
  if (group) {
    const org = organizationById(civic, group.affiliationId)!;
    send(group, `movilizacion-${org.id}`, `Petición de ${org.name}`, org.category === 'sindicato'
      ? 'Seguimos movilizados. Quiero trasladarle en persona las reivindicaciones de quienes representamos y escuchar qué margen de respuesta tiene el Gobierno.'
      : 'Nuestra asociación sigue movilizada. Nos gustaría reunirnos con usted para explicar qué pedimos y qué respuesta esperamos.',
      [{ kind: 'organization', id: org.id }], true);
  } else if (latestVote && [ 'fiscalidad', 'empleo', 'industria' ].includes(LAW_BY_ID[latestVote.lawId].issue)) {
    const employer = contacts.find(person => person.kind === 'social' && organizationById(civic, person.affiliationId)?.category === 'patronal');
    if (employer && !recent(`economia-${latestVote.id}`, 90)) send(employer, `economia-${latestVote.id}`, 'Consulta sobre la reforma',
      `Tras la votación de «${LAW_BY_ID[latestVote.lawId].title}», queremos aclarar en qué situación quedan las empresas. Nos interesa saber cómo afectará el resultado a las decisiones de inversión.`,
      [{ kind: 'legislative-file', id: latestVote.id }, { kind: 'law', id: latestVote.lawId }], true);
  } else if (state.politics.brokenPactIds.length && !recent('pacto', 30)) {
    const delegate = contacts.find(person => person.postId === `parlamentario-${state.politics.brokenPactIds[0]}`);
    if (delegate) send(delegate, 'pacto', 'Conversación entre grupos',
      'El pacto ha terminado. Quisiera hablar con usted sobre la posición de mi grupo en el Parlamento tras la ruptura.',
      [{ kind: 'party', id: state.politics.brokenPactIds[0] }], true);
  } else if (weak && weak.effectiveness <= 60 && !recent(`cartera-${weak.id}`, 25) && state.dayCount % 7 === 0) {
    const minister = contacts.find(person => person.id === civic.cabinet[weak.id]);
    if (minister) send(minister, `cartera-${weak.id}`, 'Seguimiento de la cartera',
      `En ${weak.name} tenemos dificultades para sacar adelante las medidas. Quisiera revisar con usted cuáles conviene atender primero.`,
      [{ kind: 'ministry', id: weak.id }], true, 'importante', { facts: [communicationFact('ministerManagement', weak.effectiveness)] });
  } else if (state.dayCount % 7 === 0 && !recent('exteriores', 25)) {
    const dispatch = state.newsFeed.find(item => item.scope === 'mundial' && item.category === 'diplomacia' && daysBetween(item.date, currentDate) <= 7);
    const foreign = dispatch && foreignExecutive(civic, dispatch.nationId)?.person;
    if (foreign && dispatch) send(foreign, 'exteriores', 'Petición de conversación',
      `A raíz de lo sucedido estos días, quisiera hablar de la relación entre ${dispatch.nationName} y su país.`,
      [{ kind: 'nation', id: dispatch.nationId }], true, undefined, undefined, [dispatch.id]);
  }
  if (state.dayCount % 7 === 0 && !recent('familia', 30)) {
    const relative = contacts.find(person => person.familyRole && person.modifiers.some(item => item.id === 'ausencia-familiar' && item.value <= -3));
    if (relative) send(relative, 'familia', '¿Reservamos un rato?', 'Hace tiempo que no podemos hablar con calma. ¿Nos vemos esta semana?', [], true);
  }
  return sent.length ? { ...state, ...(foreignAdvice && { exchange: foreignAdvice.exchange }),
    civic: { ...civic, messages: [...sent, ...received] } } : state;
}
import { reformTitle, requiredReformVotes } from './constitution/model';
import { reformOutlook } from './constitution/reformOpinions';
