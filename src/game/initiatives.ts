import { financeIssuers, fiscalSignalsForActors } from './finance/signals';
import { dossierSignals, marketSignals, stillRelevant } from './exchange/signals';
import { addDays, addMonths, daysBetween } from './calendar';
import { isAvailablePerson } from './appointments';
import { contactRole } from './characters';
import type { ConstructionProject } from './construction';
import { industryInitiatives, powerMetric, reserveYears, uncovered } from './industryInitiatives';
import { initiativeReading } from './initiativeReferences';
import type { Initiative, InitiativeActor, InitiativeObservation, InitiativeState, InitiativeStatus, InitiativeTone } from './initiativeTypes';
import type { MinistryId } from './ministries';
import { relationshipExplanation } from './opinions';
import { latestResources } from './resources/history';
import { foreignShare } from './resources/market';
import { resolveResourceProfile } from './resources/model';
import { groundPoint, type TransportGeography } from './transportGeography';
import { transportNetwork } from './transportInfrastructure';
import { buildTransportGraph, corridorConnection, nodeKey } from './transportNetwork';
import { projectProblem } from './constructionWork';
import { observeProjects, terminalMetrics, transportInitiatives } from './transportInitiatives';
import { interiorInitiatives } from './interior/initiatives';
import { interiorTopics } from './interior/interlocution';
import { justiceConcerns } from './justice/observations';
import { territorialInitiativeReview, territorialObservations } from './territory/initiatives';
import type { GameState, PoliticalContact, PrivateMessage } from './types';
import { constitutionArticle } from './constitution/model';
import { governmentTermEnd } from './constitution/rules';
import { businessInitiativeIssuers, businessInitiatives, reviewBusinessInitiative } from './enterprises/initiatives';
import { economicBriefing, economicInitiatives } from './economy/economicAdvice';

export const INITIATIVE_RULES = {
  minPriority: 49, minSecondPriority: 60, minChannelDays: 26, globalPerReview: 2, activePerActorScope: 4, activeLimit: 10,
  repeatMonths: 6, repeatPriorityGain: 10, opportunityMonths: 12, closedMonths: 36, maxClosed: 48, competenceWeight: .06,
} as const;
interface Detector {
  observe(state: GameState, geography?: TransportGeography): InitiativeObservation[];
  issuers(state: GameState, observation: InitiativeObservation): { scopeId: string; person: PoliticalContact; actor: InitiativeActor }[];
}

export function ministryInitiativeIssuers(state: GameState, scope: MinistryId): ReturnType<Detector['issuers']> {
  if (state.politics.playerRole !== 'gobierno') return [];
  const person = state.civic.contacts.find(person => person.id === state.civic.cabinet[scope] && isAvailablePerson(person));
  return person ? [{ scopeId: scope, person, actor: {
    personId: person.id, name: person.name, post: contactRole(state.civic, person),
    ministryId: scope, represented: { kind: 'ministry', id: scope },
  } }] : [];
}

const ministry = (scope: MinistryId, observe: Detector['observe']): Detector => ({
  observe, issuers: state => ministryInitiativeIssuers(state, scope),
});
function officeNeedsReview(state: GameState, office: 'state' | 'government') {
  if (office === 'state') return !state.constitution.headOfState;
  const expiry = governmentTermEnd(state);
  return !!expiry && expiry <= state.currentDate;
}

const institutional: Detector = {
  observe: state => (['state', 'government'] as const).filter(office => officeNeedsReview(state, office)).map(office => {
    const reference = constitutionArticle(office === 'state' ? 'designacion-estado' : 'mandato-gobernante');
    return {
      situationId: `constitucion:${office}`, objective: { kind: 'constitutional-office', office },
      kind: 'advertencia', priority: 76, persistence: 1, facts: [], references: [reference], action: { kind: 'reference', reference },
      title: office === 'state' ? 'Jefatura del Estado vacante' : 'Revisión del mandato del Gobierno',
      summary: office === 'state' ? 'La jefatura del Estado sigue vacante. La ficha constitucional recoge el cauce de designación y las opciones de continuidad.'
        : 'El mandato ha alcanzado su fecha de término. La Constitución y el historial de mandatos determinan las opciones de relevo.',
    };
  }),
  issuers: state => {
    if (state.politics.playerRole !== 'gobierno') return [];
    const person = state.civic.contacts.find(contact => contact.postId === 'asesor-gabinete' && isAvailablePerson(contact));
    return person ? [{ scopeId: 'presidencia', person, actor: { personId: person.id, name: person.name, post: contactRole(state.civic, person) } }] : [];
  },
};

const DETECTORS = [
  { observe: fiscalSignalsForActors, issuers: financeIssuers } satisfies Detector,
  ministry('trabajo', state => dossierSignals(state, 'labor')),
  ministry('ciencia', state => dossierSignals(state, 'technology')),
  ministry('economia', state => dossierSignals(state, 'export')),
  ministry('economia', (state, geography) => [...economicInitiatives(state), ...territorialObservations(state, 'economia', geography)]),
  ministry('industria', state => dossierSignals(state, 'discovery')),
  ministry('economia', state=>marketSignals(state,true)), ministry('exteriores',state=>marketSignals(state,false)), ministry('industria', industryInitiatives), ministry('transporte', (state, geography) => [
    ...transportInitiatives(state, geography), ...territorialObservations(state, 'transporte', geography),
  ]), institutional,
  ministry('interior', (state, geography) => [
    ...observeProjects(state, 'interior'), ...territorialObservations(state, 'interior', geography),
    ...interiorInitiatives(state),
  ]),
  ministry('justicia', (state, geography) => [
    ...observeProjects(state, 'justicia'), ...territorialObservations(state, 'justicia', geography),
    ...justiceConcerns(state).filter(topic => topic.priority >= 59).map((topic): InitiativeObservation => ({
      situationId: topic.id, kind: 'recomendación', objective: { kind: 'justicia', topicId: topic.id }, title: topic.title,
      summary: topic.summary, priority: topic.priority, persistence: 2, facts: topic.facts, references: [{ kind: 'ministry', id: 'justicia' }],
      action: { kind: 'reference', reference: { kind: 'ministry', id: 'justicia' } },
    })),
  ]),
  { observe: businessInitiatives, issuers: businessInitiativeIssuers } satisfies Detector];
const empty = (): InitiativeState => ({ entries: [], signals: {}, recent: {}, lastChannel: {} });
export const activeInitiative = (entry: Initiative) => !entry.closedOn;
export const terminalInitiative = (entry: Initiative) => !activeInitiative(entry);

/** Returns initiatives still visible in PrivateInbox, keeping their existing order. */
export function visibleInitiatives(state: GameState): Initiative[] {
  return (state.initiatives?.entries ?? []).filter(entry => !entry.hiddenFromInbox);
}

/**
 * Soft-hides a terminal initiative from PrivateInbox while preserving its full record,
 * status, history, resolution reason, references, and engine anti-duplication memory.
 * Active initiatives cannot be hidden with this action.
 */
export function hideTerminalInitiative(state: GameState, id: string): GameState {
  const ledger = state.initiatives;
  if (!ledger) return state;
  const entry = ledger.entries.find(candidate => candidate.id === id);
  if (!entry || activeInitiative(entry) || entry.hiddenFromInbox) return state;
  return {
    ...state,
    initiatives: {
      ...ledger,
      entries: ledger.entries.map(candidate =>
        candidate.id === id ? { ...candidate, hiddenFromInbox: true } : candidate,
      ),
    },
  };
}

function projectInProgress(project: ConstructionProject) {
  return ['planificado', 'en construcción', 'ralentizado'].includes(project.status);
}

function relatedWork(state: GameState, entry: Initiative) {
  const { objective, action } = entry.current ?? entry;
  return state.construction?.projects.some(project => {
    if (!projectInProgress(project)) return false;
    if (objective.kind === 'power') return project.ministry === 'industria' && project.site.kind === 'power' && project.action !== 'desmantelar';
    if (objective.kind === 'material') return project.ministry === 'industria' && project.site.kind === 'extraction'
      && project.site.resource === objective.resource && project.action !== 'desmantelar';
    if (objective.kind === 'connection') return project.ministry === 'transporte' && project.asset?.kind === objective.mode
      && [objective.from, objective.to].every(target => target.node && project.asset?.points.some(vertex => vertex.node
        && nodeKey(vertex.node) === nodeKey(target.node!)));
    if (action.kind !== 'evaluate' || !('action' in action.proposal) || project.action !== action.proposal.action) return false;
    const proposal = action.proposal;
    return project.ministry === 'industria' ? 'targetId' in proposal && project.site.id === proposal.targetId
      : 'transportId' in proposal && project.asset?.id === proposal.transportId;
  }) ?? false;
}

type ReviewResult = { status: InitiativeStatus; reason?: string };
const resolved = (reason: string): ReviewResult => ({ status: 'resuelta', reason });
const withdrawn = (reason: string): ReviewResult => ({ status: 'retirada', reason });

function review(state: GameState, entry: Initiative, geography?: TransportGeography): ReviewResult {
  const { objective } = entry;
  if (objective.kind === 'company' || objective.kind === 'sector-business') return reviewBusinessInitiative(state, entry, objective);
  const resources = state.territorialEconomy?.resources;
  const record = resources && latestResources(resources);
  const ongoing = relatedWork(state, entry);
  switch (objective.kind) {
    case 'economic-advice':
      if (!economicBriefing(state).advice.some(item => item.id === objective.id))
        return resolved('El último balance ya no presenta la situación que motivó el aviso.');
      break;
    case 'territorial-service': {
      const status = territorialInitiativeReview(state, objective, geography);
      if (status === 'no disponible') return withdrawn('El Gobierno ya no dispone de este servicio territorial.');
      if (status === 'resuelta') return resolved('El indicador del servicio ha vuelto por debajo del umbral de presión.');
      if (status === 'en ejecución') return { status };
      break;
    }
    case 'justicia':
      if (!justiceConcerns(state).some(topic => topic.id === objective.topicId && topic.priority >= 59))
        return resolved('El último cierre ya no registra la necesidad que motivó el aviso.');
      break;
    case 'interior':
      if (!interiorTopics(state).some(topic => topic.id === objective.topicId && topic.priority >= 59))
        return resolved('Los datos del último mes ya no muestran la presión que motivó esta recomendación.');
      break;
    case 'finance':
      if (!fiscalSignalsForActors(state).some(o=>o.situationId===entry.situationId))
        return resolved('El último cierre ya no reúne las condiciones de la solicitud.');
      break;
    case 'market': {
      const current = !['tourism','supply'].includes(objective.signal) ? !stillRelevant(state, objective)
        : objective.signal==='tourism' ? (state.exchange?.tourism?.regions[objective.id]?.saturation??0)<35 :
        !state.exchange?.products.some(p=>p.id===objective.id && p.dependence>.42 && (p.concentration>.42 || p.shortage>.025 || p.backup>0));
      if(current) return resolved('El último cierre ya no registra una presión significativa.');
      if(state.currentDate>=addMonths(entry.date,12)) return {status:'caducada',reason:'Finaliza el seguimiento anual.'};
      break;
    }
    case 'constitutional-office':
      if (!officeNeedsReview(state, objective.office)) return resolved('El puesto ha sido cubierto o el mandato vigente vuelve a estar dentro de su plazo.');
      break;
    case 'power':
      if (!record) return withdrawn('El balance de energía ha dejado de estar disponible.');
      if (powerMetric(record, objective.measure) <= objective.limit && uncovered(record.power) < .018) {
        return resolved('El balance actualizado registra una cobertura suficiente para la situación observada.');
      }
      break;
    case 'material': {
      const flow = record?.materials[objective.resource];
      if (!flow?.demand) return resolved('El balance actual carece de demanda material para esta observación.');
      const value = objective.measure === 'deficit' ? uncovered(flow) : foreignShare(flow);
      if (value <= objective.limit && uncovered(flow) < .075) return resolved('El último balance sitúa el riesgo por debajo del umbral de seguimiento.');
      break;
    }
    case 'reserve': {
      const profile = resources && resolveResourceProfile(resources);
      if (!resources || !profile?.deposits[objective.id]) return withdrawn('La reserva ha dejado de estar disponible.');
      if (!resources.reserves[objective.id]) return withdrawn('La reserva se ha agotado. El abastecimiento se evalúa en el balance de materiales.');
      const years = reserveYears(resources, profile, objective.id);
      if (years === undefined || years > 3.25) return resolved('La extracción ha bajado y ha desaparecido el riesgo de agotamiento inmediato.');
      break;
    }
    case 'facility': {
      const site = resources?.facilities[objective.id];
      if (!site || ['cerrada', 'agotada'].includes(site.status)) return withdrawn('La instalación ha dejado de operar.');
      if ((objective.measure === 'condition' ? site.condition : site.level) >= objective.limit) return resolved('La instalación alcanza el estado operativo solicitado.');
      break;
    }
    case 'transport': {
      const asset = transportNetwork(state.construction?.transport).find(asset => asset.id === objective.id);
      if (!asset || asset.status === 'cerrada') return withdrawn('La infraestructura ha dejado de operar.');
      if (objective.measure === 'condition' && asset.condition >= objective.limit || objective.measure === 'level' && asset.level >= objective.limit) {
        return resolved('La infraestructura alcanza el estado operativo recomendado.');
      }
      const metrics = terminalMetrics(state, asset);
      if (metrics && (objective.measure === 'saturation' && (metrics.utilization < objective.limit || metrics.unmet <= metrics.capacity * .025)
        || objective.measure === 'underuse' && metrics.utilization >= objective.limit || objective.measure === 'unlinked' && metrics.linked)) {
        return resolved('La utilización o conectividad medidas ya satisfacen la necesidad.');
      }
      break;
    }
    case 'connection': {
      const endpoints = [objective.from, objective.to];
      if (geography && endpoints.some(point => !groundPoint(state, geography, [point.lon, point.lat]))) {
        return withdrawn('Uno de los nodos ya no se encuentra en territorio disponible para la propuesta.');
      }
      const graph = buildTransportGraph(transportNetwork(state.construction?.transport), objective.mode, endpoints);
      if (corridorConnection(graph, objective.from, objective.to).savings >= objective.savings) {
        return resolved('El recorrido operativo entre los nodos ya alcanza el objetivo de accesibilidad.');
      }
      break;
    }
    case 'project': {
      const project = state.construction?.projects.find(item => item.id === objective.id);
      if (!project || project.status === 'cancelado') return withdrawn('La obra ha sido cancelada.');
      if (!projectProblem(project, state.currentDate)) return resolved('La obra ha finalizado o ha recuperado su ritmo.');
      break;
    }
  }
  if (ongoing) return { status: 'en ejecución' };
  if (entry.kind === 'oportunidad' && state.currentDate >= addMonths(entry.date, INITIATIVE_RULES.opportunityMonths)) {
    return { status: 'caducada', reason: 'Ha terminado el periodo de validez de la evaluación inicial.' };
  }
  return { status: entry.status === 'en ejecución' ? 'en consideración' : entry.status };
}

function transition(entry: Initiative, date: string, result: ReviewResult): Initiative {
  if (result.status === entry.status) return { ...entry, lastReviewed: date };
  return { ...entry, status: result.status, lastReviewed: date, reason: result.reason,
    closedOn: ['resuelta', 'rechazada', 'retirada', 'caducada'].includes(result.status) ? date : undefined,
    history: [...entry.history.slice(-11), { date, status: result.status }] };
}

export function updateInitiative(state: GameState, id: string, status: 'en consideración' | 'rechazada') {
  const ledger = state.initiatives;
  const entry = ledger?.entries.find(entry => entry.id === id);
  if (!ledger || !entry || !activeInitiative(entry) || entry.status === status || status === 'en consideración' && entry.status === 'en ejecución') return state;
  if(status==='rechazada' && entry.objective.kind==='company' && ['entry','retention'].includes(entry.objective.signal)) {
    const contacts=state.civic.contacts.map(person=>person.id===entry.actor.personId?{...person,modifiers:[...person.modifiers,{
      id:'respuesta-'+entry.id,label:'Petición empresarial rechazada',value:-2,expiresOn:addDays(state.currentDate,50),
      detail:entry.title,reference:entry.references[0]}]}:person);
    state={...state,civic:{...state.civic,contacts}};
  }
  return { ...state, initiatives: { ...ledger, entries: ledger.entries.map(candidate => candidate.id === id
    ? transition(candidate, state.currentDate, { status, reason: status === 'rechazada' ? 'La Presidencia rechazó esta recomendación.' : undefined }) : candidate) } };
}

function toneFor(state: GameState, actor: PoliticalContact, priority: number): InitiativeTone {
  const relationship = relationshipExplanation(state, actor).value;
  if (relationship < -18) return 'crítico';
  if (priority >= 74) return 'preocupado';
  if (relationship >= 24) return 'cordial';
  return actor.charisma > 67 ? 'colaborador' : 'técnico';
}

function privateAdvice(state: GameState, entry: Initiative, issuer: InitiativeActor): PrivateMessage {
  const reading = initiativeReading(entry, issuer);
  const references = [...(reading.action.kind === 'reference' ? [reading.action.reference] : []),
    ...reading.references, ...(issuer.represented ? [issuer.represented] : [])];
  return { id: entry.messageId, topic: `iniciativa-${entry.situationId}`, initiativeId: entry.id, senderId: issuer.personId,
    senderPost: issuer.post, date: state.currentDate, title: entry.title, body: entry.summary,
    references: [...new Map(references.map(reference => [`${reference.kind}:${reference.id}`, reference])).values()] };
}

function newInitiativeFile(state: GameState, observation: InitiativeObservation, actor: InitiativeActor,
  scopeId: string, priority: number, tone: InitiativeTone): Initiative {
  const date = state.currentDate;
  const id = `iniciativa-${scopeId}:${observation.situationId}-${date}`;
  return { ...observation, id, scopeId, actor, recipient: { kind: 'presidency', nationId: state.playerNationId },
    date, lastReviewed: date, priority, tone, status: 'pendiente', history: [{ date, status: 'pendiente' }],
    lastMessageOn: date, communicatedPriority: priority, messageId: `mensaje-${id}-${date}` };
}

function roomForNewInitiative(open: number, occupied: Initiative[], observation: InitiativeObservation, priority: number) {
  return open < INITIATIVE_RULES.activeLimit
    && (open < INITIATIVE_RULES.activeLimit - 2 || priority >= 73)
    && occupied.length < INITIATIVE_RULES.activePerActorScope + 1
    && (occupied.length < INITIATIVE_RULES.activePerActorScope || priority >= 78)
    && (observation.objective.kind !== 'territorial-service' || !occupied.some(entry => entry.objective.kind === 'territorial-service'));
}

function initiativePriority(observation: InitiativeObservation, { actor, person }: ReturnType<Detector['issuers']>[number]) {
  if (actor.ministryId || person.postId === 'asesor-gabinete') return observation.priority;
  return observation.priority + (person.competence - 50) * INITIATIVE_RULES.competenceWeight;
}

/** Register a newly communicated observation, preserving the channel's existing files and cooldowns. */
export function communicateObservedInitiative(state: GameState, observation: InitiativeObservation,
  issuer: ReturnType<Detector['issuers']>[number]) {
  const ledger = state.initiatives ?? empty();
  const date = state.currentDate;
  const { actor, person, scopeId } = issuer;
  const key = `${scopeId}:${observation.situationId}`;
  const priority = initiativePriority(observation, issuer);
  const active = ledger.entries.filter(activeInitiative);
  const occupied = active.filter(entry => (entry.scopeId ?? entry.actor.ministryId) === scopeId);
  const last = ledger.lastChannel[scopeId];
  if (!isAvailablePerson(person) || priority < INITIATIVE_RULES.minPriority || !roomForNewInitiative(active.length, occupied, observation, priority)
    || occupied.some(entry => entry.situationId === observation.situationId)
    || ledger.recent[key] && ledger.recent[key] > addMonths(date, -INITIATIVE_RULES.repeatMonths)
    || last && daysBetween(last, date) < INITIATIVE_RULES.minChannelDays) return state;
  const tone = toneFor(state, person, priority);
  const entry = newInitiativeFile(state, observation, actor, scopeId, priority, tone);
  if (ledger.entries.some(other => other.id === entry.id)) return state;
  return { ...state, initiatives: { ...ledger, entries: [entry, ...ledger.entries],
    recent: { ...ledger.recent, [key]: date }, lastChannel: { ...ledger.lastChannel, [scopeId]: date } },
    civic: { ...state.civic, messages: [privateAdvice(state, entry, actor), ...state.civic.messages] } };
}

/** Once per closed month, independent of how fast the game clock reached it. */
export function advanceInitiatives(state: GameState, geography?: TransportGeography): GameState {
  const date = state.currentDate;
  const ledger = state.initiatives ?? empty();
  if (!date.endsWith('-01') || ledger.lastReview === date || state.territorialEconomy?.history.monthly.at(-1)?.date !== date) return state;
  const keepSince = addMonths(date, -INITIATIVE_RULES.closedMonths);
  const repeatSince = addMonths(date, -INITIATIVE_RULES.repeatMonths);
  const entries = ledger.entries.map(entry => activeInitiative(entry) ? transition(entry, date, review(state, entry, geography)) : entry);
  const scopeOf = (entry: Initiative) => entry.scopeId ?? entry.actor.ministryId;
  const active = new Map(entries.filter(activeInitiative).map(entry => [`${scopeOf(entry)}:${entry.situationId}`, entry]));
  const signals: Record<string, number> = {};
  const recent = Object.fromEntries(Object.entries(ledger.recent).filter(([, last]) => last >= repeatSince));
  const lastChannel = { ...ledger.lastChannel };
  // Refresh the file even when a channel is silent, full or still in its cooldown.
  const refreshed = new Map<string, Initiative>();
  const candidates = DETECTORS.flatMap(detector => detector.observe(state, geography).flatMap(observation =>
    detector.issuers(state, observation).flatMap(issuer => {
      const { scopeId, person, actor } = issuer;
      const key = `${scopeId}:${observation.situationId}`;
      const priority = initiativePriority(observation, issuer);
      const original = active.get(key);
      const previous = original?.current ?? original;
      const changed = !!previous && (previous.actor.personId !== actor.personId || previous.title !== observation.title
        || previous.kind !== observation.kind || JSON.stringify(previous.action) !== JSON.stringify(observation.action));
      if (original && previous) {
        const current = { ...observation, actor, date, priority };
        const significant = changed || original.unavailable || Math.abs((original.changes?.at(-1)?.priority ?? original.priority) - priority) >= 5
          || date >= addMonths(original.changes?.at(-1)?.date ?? original.date, 6);
        refreshed.set(original.id, { ...original, current, unavailable: false, changes: significant
          ? [...(original.changes ?? []).slice(-11), current] : original.changes });
      }
      if (priority < INITIATIVE_RULES.minPriority) return [];
      signals[key] = Math.min(12, (ledger.signals[key] ?? 0) + 1);
      if (signals[key] < observation.persistence || original && (original.status === 'en ejecución' || original.lastMessageOn > repeatSince
        || !changed && priority < original.communicatedPriority + INITIATIVE_RULES.repeatPriorityGain)) return [];
      if (recent[key] && recent[key] > repeatSince || !original && entries.some(entry =>
        scopeOf(entry) === scopeId && entry.situationId === observation.situationId && entry.closedOn === date)) return [];
      return [{ actor, person, scopeId, key, observation, original, priority }];
    }))).sort((a, b) => Number(a.observation.objective.kind === 'territorial-service') - Number(b.observation.objective.kind === 'territorial-service')
      || b.priority - a.priority || a.key.localeCompare(b.key));
  for (const [index, entry] of entries.entries()) {
    if (activeInitiative(entry)) entries[index] = refreshed.get(entry.id) ?? { ...entry, unavailable: true };
  }
  const sent: PrivateMessage[] = [];
  let open=active.size;
  for (const { actor, person, key, scopeId, observation, original, priority } of candidates) {
    if (sent.length >= INITIATIVE_RULES.globalPerReview) break;
    if (lastChannel[scopeId] && daysBetween(lastChannel[scopeId], date) < INITIATIVE_RULES.minChannelDays) continue;
    if (sent.length && Math.round(priority) < INITIATIVE_RULES.minSecondPriority) continue;
    if (!original && !roomForNewInitiative(open, entries.filter(entry => scopeOf(entry) === scopeId && activeInitiative(entry)), observation, priority)) continue;
    const tone = toneFor(state, person, priority);
    const id = original?.id ?? `iniciativa-${key}-${date}`;
    const messageId = `mensaje-${id}-${date}`;
    const next: Initiative = original ? { ...refreshed.get(id)!, initialMessageId: original.initialMessageId ?? original.messageId, lastMessageOn: date, communicatedPriority: priority, messageId }
      : newInitiativeFile(state, observation, actor, scopeId, priority, tone);
    if (original) entries[entries.findIndex(entry => entry.id === id)] = next;
    else { entries.unshift(next); open++; }
    recent[key] = date;
    lastChannel[scopeId] = date;
    // The follow-up reports the new observation and the current signer. The initiative retains its original author.
    sent.push(privateAdvice(state, { ...next, ...observation, title: (original ? 'Seguimiento · ' : '') + observation.title }, actor));
  }
  const inactive = entries.filter(entry => !!entry.closedOn && entry.closedOn >= keepSince)
    .sort((a, b) => b.closedOn!.localeCompare(a.closedOn!)).slice(0, INITIATIVE_RULES.maxClosed);
  return {
    ...state, initiatives: { lastReview: date, entries: [...entries.filter(activeInitiative), ...inactive], signals, recent, lastChannel },
    civic: sent.length ? { ...state.civic, messages: [...sent, ...state.civic.messages] } : state.civic,
  };
}
