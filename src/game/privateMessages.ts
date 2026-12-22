import { addDays, daysBetween } from './calendar';
import { firstMeetingSlot, isAvailablePerson } from './appointments';
import { contactReferences } from './affiliations';
import { CIVIC_ISSUES, ISSUES, LAW_BY_ID } from './civicData';
import { organizationById } from './organizations';
import { MINISTRIES, getMinistryTitle } from './ministries';
import { foreignExecutive } from './foreignLeaders';
import { ministryManagement } from './policyExecution';
import { getGovernmentMajorityStatus } from './politics';
import { managementMinisterNote } from './management/communication';
import { round1, signedPoints } from './policies';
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
    meet = false, priority?: PrivateMessage['priority']) => {
    const slot = person && meet && !state.agenda.some(event => event.meeting?.personId === person.id && event.status === 'pending')
      ? firstMeetingSlot(state, addDays(currentDate, 2), undefined, person) : undefined;
    sent.push({
      id: `mensaje-${topic}-${currentDate}`, topic, senderId: person?.id ?? 'presidencia', senderPost: person ? undefined : 'Presidencia', date: currentDate, title, body,
      references: [...(person ? contactReferences(person) : []), ...references], priority,
      invitation: slot ? { ...slot, visibility: 'discreta' } : undefined,
    });
  };
  const contacts = civic.contacts.filter(isAvailablePerson);
  const chief = contacts.find(person => person.postId === 'asesor-gabinete');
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
    send(minister, 'abastecimiento', supplyUpdate.headline, supplyUpdate.summary, supplyUpdate.references ?? [], false, 'importante');
  }
  const reform = state.constitution.pending.find(item => !civic.messages.some(message =>
    message.topic === 'constitucion' && message.references?.some(reference => reference.kind === 'constitutional-reform' && reference.id === item.id)));
  if (reform && !recent('constitucion', 5)) {
    const required = requiredReformVotes(reform.procedure, state.politics.totalSeats);
    const estimate = reformOutlook(state, reform).result.yes;
    send(chief, 'constitucion', 'Apoyos para la reforma constitucional',
      `${reformTitle(reform)} requiere ${required} votos de ${state.politics.totalSeats}. La previsión actual es de ${estimate} votos a favor. El pleno registrará los votos efectivos.`,
      [{ kind: 'constitutional-reform', id: reform.id }]);
  }
  if (!recent('gabinete', 7) && (latestVote || vacant.length || popularityDrop <= -1.5 || Math.abs(pollDrop) >= 1.5
    || state.politics.censure || major || economicUpdate || agenda || !recent('gabinete', 14))) {
    const references: NewsReference[] = [{ kind: 'issue', id: top }];
    const lines = [
      `La prioridad ciudadana es «${ISSUES[top]}» (preocupación ${round1(civic.attention[top])}/100, satisfacción ${round1(civic.satisfaction[top])}/100).`,
      `La popularidad está en ${round1(state.leader.popularity)} %${Math.abs(popularityDrop) >= 1.5 ? ` (${signedPoints(popularityDrop)} pp desde el último informe)` : ''}.`,
    ];
    if (governing && Math.abs(pollDrop) >= 1.5) {
      lines.push(`La intención de voto de ${governing.acronym} varió ${signedPoints(pollDrop)} pp.`);
      references.push({ kind: 'party', id: governing.id });
    }
    if (latestVote) {
      const law = LAW_BY_ID[latestVote.lawId];
      const execution = civic.policyExecution[law.policyId];
      lines.push(`«${law.title}» fue ${latestVote.status}.${latestVote.status === 'aprobada' ? execution
        ? ` Aplicación en curso (${Math.round(execution.progress * 100)} %).` : ' Su aplicación ha concluido.' : ''}`);
      references.push({ kind: 'law', id: law.id });
    }
    if (vacant.length) {
      lines.push(`${vacant.length} ${vacant.length === 1 ? 'cartera vacante' : 'carteras vacantes'} con gestión al 50 %.`);
      references.push(...vacant.map(ministry => ({ kind: 'ministry' as const, id: ministry.id })));
    }
    if (weak && weak.effectiveness < 65) {
      lines.push(`${getMinistryTitle(weak.id)} registra una efectividad del ${weak.effectiveness} %.`);
      references.push({ kind: 'ministry', id: weak.id });
    }
    if (state.politics.brokenPactIds.length || state.politics.censure) {
      lines.push(`El Gobierno cuenta con ${majority.coalitionSeats} escaños de apoyo${state.politics.censure ? ' y tiene una moción de censura en trámite' : ' tras la ruptura de un pacto'}.`);
      references.push(...state.politics.brokenPactIds.map(id => ({ kind: 'party' as const, id })));
    }
    if (agenda) lines.push(`Próximo compromiso: ${agenda.title}, el ${agenda.date}.`);
    if (economicUpdate) {
      lines.push(economicUpdate.summary);
      references.push(...(economicUpdate.references ?? []));
    }
    if (major && !latestVote) {
      lines.push(`En la crónica destaca «${major.headline}».`);
      references.push(...(major.references ?? []));
    }
    const body = lines.join('\n');
    const samePriorities = previous?.body.split('\n')[0].split(' (')[0] === lines[0].split(' (')[0]
      && !latestVote && !major && !economicUpdate && !agenda && !state.politics.censure && popularityDrop > -1.5 && Math.abs(pollDrop) < 1.5
      && previous?.body.split('\n').slice(2).join('\n') === lines.slice(2).join('\n');
    if (!samePriorities || !recent('gabinete', 21)) {
      const important = state.politics.censure || popularityDrop <= -1.5 || Math.abs(pollDrop) >= 1.5;
      send(chief, 'gabinete', chief ? 'Informe de Jefatura de Gabinete' : 'Informe de Presidencia', body, references, false, important ? 'importante' : undefined);
      sent.at(-1)!.approval = state.leader.popularity;
      sent.at(-1)!.polling = governing?.pollingShare;
    }
  }
  const group = contacts.find(person => person.kind === 'social' && ['sindicato', 'asociacion'].includes(organizationById(civic, person.affiliationId)?.category ?? '')
    && civic.organizations[person.affiliationId].mobilization !== 'calma' && !recent(`movilizacion-${person.affiliationId}`, 24));
  if (group) {
    const org = organizationById(civic, group.affiliationId)!;
    send(group, `movilizacion-${org.id}`, `Petición de ${org.name}`, `Nuestra organización mantiene una movilización. Quisiéramos exponerle nuestras peticiones en una reunión.`,
      [{ kind: 'organization', id: org.id }], true);
  } else if (latestVote && [ 'fiscalidad', 'empleo', 'industria' ].includes(LAW_BY_ID[latestVote.lawId].issue)) {
    const employer = contacts.find(person => person.kind === 'social' && organizationById(civic, person.affiliationId)?.category === 'patronal');
    if (employer && !recent(`economia-${latestVote.id}`, 90)) send(employer, `economia-${latestVote.id}`, 'Consulta sobre la reforma',
      `Tras la votación de «${LAW_BY_ID[latestVote.lawId].title}», queremos conocer los efectos previstos para las empresas.`, [{ kind: 'law', id: latestVote.lawId }], true);
  } else if (state.politics.brokenPactIds.length && !recent('pacto', 30)) {
    const delegate = contacts.find(person => person.postId === `parlamentario-${state.politics.brokenPactIds[0]}`);
    if (delegate) send(delegate, 'pacto', 'Conversación entre grupos', 'Quisiera aclarar la posición de mi grupo tras la ruptura del pacto.', [], true);
  } else if (weak && weak.effectiveness <= 60 && !recent(`cartera-${weak.id}`, 25) && state.dayCount % 7 === 0) {
    const minister = contacts.find(person => person.id === civic.cabinet[weak.id]);
    if (minister) send(minister, `cartera-${weak.id}`, 'Seguimiento de la cartera',
      `La capacidad de gestión de ${weak.name} está en el ${weak.effectiveness} %. Me gustaría revisar las medidas en curso con usted.`, [{ kind: 'ministry', id: weak.id }], true, 'importante');
  } else if (state.dayCount % 7 === 0 && !recent('exteriores', 25)) {
    const dispatch = state.newsFeed.find(item => item.scope === 'mundial' && item.category === 'diplomacia' && daysBetween(item.date, currentDate) <= 7);
    const foreign = dispatch && foreignExecutive(civic, dispatch.nationId)?.person;
    if (foreign) send(foreign, 'exteriores', 'Petición de conversación', 'Me gustaría conversar con usted acerca de nuestras relaciones bilaterales.', [], true);
  }
  if (state.dayCount % 7 === 0 && !recent('familia', 30)) {
    const relative = contacts.find(person => person.familyRole && person.modifiers.some(item => item.id === 'ausencia-familiar' && item.value <= -3));
    if (relative) send(relative, 'familia', '¿Reservamos un rato?', 'Hace tiempo que no podemos hablar con calma. ¿Nos vemos esta semana?', [], true);
  }
  return sent.length ? { ...state, civic: { ...civic, messages: [...sent, ...received] } } : state;
}
import { reformTitle, requiredReformVotes } from './constitution/model';
import { reformOutlook } from './constitution/reformOpinions';
