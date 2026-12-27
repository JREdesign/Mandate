import { addDays, daysBetween } from '../calendar';
import { formatSpanishDateLong, formatSpanishInteger } from '../concepts';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { firstMeetingSlot, isAvailableInterlocutor } from '../appointments';
import { contactRole } from '../characters';
import { latestEconomy } from '../economy/accounts';
import { addNews, nationalNews } from '../news';
import { queueCriticalNotice } from '../interruptions';
import { clamp } from '../policies';
import { randomDraw } from '../random';
import { scheduleRepercussion } from '../repercussions';
import { transportServices } from '../transport/services';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';
import { interiorControl } from './inventory';
import { interiorRegions } from './security';
import type { InteriorIncident, SecurityMetrics } from './types';

export function emergencyDuration(state: GameState) {
  const power = state.constitution.provisions['poderes-extraordinarios'];
  return power === 'controlados' ? 15 : power === 'amplios' ? 24 : 30;
}

export function activeEmergency(state: GameState) {
  const mandate = state.interior?.emergency;
  return mandate && !mandate.endedOn && mandate.endsOn > state.currentDate ? mandate : undefined;
}

export function emergencyExtensionUnavailable(state: GameState) {
  const mandate = activeEmergency(state);
  if (!mandate || mandate.renewed) return 'Solo puede prorrogarse una declaración de emergencia que siga vigente y no haya sido prorrogada antes.';
  if (state.interior?.incident?.id !== mandate.incidentId || state.interior.incident.endsOn <= state.currentDate)
    return 'La emergencia que justificó la declaración ya no está activa.';
}

export function emergencyStartUnavailable(state: GameState) {
  if (state.phase !== 'playing' || !canTakeDirectExecutiveDecision(state)) return 'Solo el Gobierno con capacidad para ejercer el poder ejecutivo puede declarar el estado de emergencia.';
  if (!state.interior) return 'En este país aún no están disponibles los servicios de Interior.';
  if (activeEmergency(state)) return 'Ya hay una declaración vigente.';
  const event = state.interior.incident;
  if (!event || event.endsOn <= state.currentDate || event.severity < .68) return 'Solo puede declararse el estado de emergencia mientras haya una emergencia grave en curso.';
  if (state.interior.emergency?.incidentId === event.id) return 'Ya se declaró el estado de emergencia por este incidente. Solo se puede prorrogar una declaración mientras siga vigente.';
}

function emergencyNews(state: GameState, action: 'declaracion' | 'prorroga' | 'fin', label: string) {
  const record = state.interior!.emergency!;
  const id = 'interior-' + action + '-' + record.incidentId + '-' + state.currentDate;
  const incident = state.interior?.incident?.id === record.incidentId ? state.interior.incident : undefined;
  const regionName = incident ? state.territorialEconomy?.regions[incident.regionId]?.name : undefined;
  const regionClause = regionName ? ` en ${regionName}` : '';
  const references = [
    ...(incident ? [{ kind: 'region' as const, id: incident.regionId }] : []),
    { kind: 'ministry-tab' as const, id: 'interior/legislacion' },
    { kind: 'ministry-budget' as const, id: 'interior/proteccion' },
    { kind: 'ministry' as const, id: 'interior' },
    { kind: 'constitutional-article' as const, id: 'poderes-extraordinarios' },
  ];
  return addNews(state, [nationalNews(state, { id, headline: label, category: 'seguridad',
    summary: action === 'fin'
      ? `Concluye el estado de emergencia${regionClause}. Los servicios de rescate y seguridad retoman su funcionamiento habitual.`
      : `${action === 'prorroga' ? 'El Gobierno prorroga' : 'El Gobierno declara'} el estado de emergencia${regionClause} hasta el ${formatSpanishDateLong(record.endsOn)} para agilizar la respuesta operativa. Las libertades civiles y las garantías judiciales se mantienen intactas.`,
    references,
    editorial: {
      headline: label + regionClause,
      lead: action === 'fin' ? 'Termina la vigencia de las facultades extraordinarias. Los servicios ordinarios siguen a cargo de la respuesta.'
        : `La declaración estará vigente hasta el ${formatSpanishDateLong(record.endsOn)}. Las libertades civiles y las garantías judiciales se mantienen.`,
      context: [{ kind: 'interior-incident', id: record.incidentId }],
    },
  })]);
}

export function declareEmergency(state: GameState): GameState {
  if (emergencyStartUnavailable(state)) return state;
  const interior = state.interior!;
  const incident = interior.incident!;
  const emergency = { started: state.currentDate, endsOn: addDays(state.currentDate, emergencyDuration(state)), incidentId: incident.id, renewed: false };
  const next = emergencyNews({ ...state, interior: { ...interior, emergency } }, 'declaracion', 'El Gobierno declara el estado de emergencia');
  const need = incident.severity * (1 - incident.response / 100);
  const discretion = state.constitution.provisions['poderes-extraordinarios'] !== 'controlados';
  return scheduleRepercussion(next, { id: 'reaccion-' + incident.id, kind: 'declaracion', title: 'Reacción a la declaración de emergencia',
    references: [{ kind: 'ministry', id: 'interior' }],
    changes: [{ issue: 'seguridad', attention: 1.8, satisfaction: clamp(need * 5 - .7, -1.5, 2) },
      { issue: 'libertades', attention: discretion ? 2 : .8, satisfaction: discretion ? -1.8 : -.3 }],
  });
}

export function extendEmergency(state: GameState): GameState {
  if (emergencyExtensionUnavailable(state)) return state;
  const interior = state.interior!;
  const emergency = { ...interior.emergency!, endsOn: addDays(interior.emergency!.endsOn, 15), renewed: true };
  return emergencyNews({ ...state, interior: { ...interior, emergency } }, 'prorroga', 'El Gobierno prorroga el estado de emergencia');
}

export function endEmergency(state: GameState, voluntary = true): GameState {
  const previous = state.interior?.emergency;
  if (!previous || previous.endedOn || (voluntary && !canTakeDirectExecutiveDecision(state))) return state;
  if (!voluntary && previous.endsOn > state.currentDate) return state;
  const emergency = { ...previous, endedOn: state.currentDate };
  return emergencyNews({ ...state, interior: { ...state.interior!, emergency } }, 'fin', 'Termina el estado de emergencia');
}

export function emergencyDisruption(state: GameState, regionId: string, from: string, to: string) {
  const event = state.interior?.incident;
  if (!event || event.regionId !== regionId) return 0;
  if (event.date === to) return event.disruption;
  const start = event.date > from ? event.date : from;
  const finish = event.endsOn < to ? event.endsOn : to;
  const duration = Math.max(0, daysBetween(start, finish));
  const e = state.interior?.emergency;
  let mobilized = 0;
  if (e?.incidentId === event.id) {
    const begin = e.started > start ? e.started : start;
    const end = e.endedOn ?? e.endsOn;
    mobilized = Math.max(0, daysBetween(begin, end < finish ? end : finish));
  }
  // Initial damage and each following interval of recovery are accounted for separately.
  return event.disruption * .46 * (duration - mobilized * .32) / Math.max(1, daysBetween(from, to));
}

/** One opportunity per closed month. Damage is consumed by that month's territorial close. */
export function prepareInteriorIncident(state: GameState, geography?: TransportGeography): GameState {
  const { interior, territorialEconomy } = state;
  if (!interior || !territorialEconomy || !state.currentDate.endsWith('-01')) return state;
  if (interior.incident && interior.incident.endsOn > state.currentDate) return state;
  const month = Number(state.currentDate.slice(5, 7));
  const seed = state.civic.seed;
  const key = 'interior/incidente/' + state.currentDate;
  const hot = month >= 6 && month <= 9;
  const targets = Object.entries(interiorRegions(state)).filter(([id]) => interiorControl(state, id, geography));
  if (!targets.length || randomDraw(seed, key) > (hot ? 32 : 20)) return state;
  const risk = ([, row]: typeof targets[number]) => Math.sqrt(row.population) * (1.45 - row.emergency / 120);
  let draw = randomDraw(seed, key + '/region', 10_000) / 10_000 * targets.reduce((sum, row) => sum + risk(row), 0);
  const [regionId, regional] = targets.find(row => (draw -= risk(row)) <= 0) ?? targets[0];
  const kind = hot ? 'incendio' : randomDraw(seed, key + '/tipo') < 52 ? 'siniestro' : 'temporal';
  const severity = .38 + randomDraw(seed, key + '/gravedad', 61) / 100;
  return registerInteriorIncident(state, regionId, kind, severity, geography, regional);
}

/** Registers the material impact and coverage of an incident once a source has reported it. */
export function registerInteriorIncident(state: GameState, regionId: string, kind: InteriorIncident['kind'], severity: number,
  geography?: TransportGeography, recentSecurity?: SecurityMetrics): GameState {
  const { interior, territorialEconomy } = state;
  const regional = recentSecurity ?? interiorRegions(state)[regionId];
  if (!interior || !territorialEconomy || !regional || !interiorControl(state, regionId, geography)
    || !Number.isFinite(severity) || severity <= 0 || severity > 1
    || interior.incident && interior.incident.endsOn > state.currentDate) return state;
  const key = 'interior/incidente/' + state.currentDate;
  const safety = kind === 'siniestro' ? transportServices(state).safety * (.84 + .16 * (interior.delivered.carretera ?? 1)) : 1;
  const response = clamp(regional.emergency + (activeEmergency(state) ? 6 : 0), 0, 100);
  const residual = severity * (1 - response / 130) / Math.max(.62, safety);
  const inhabitants = latestEconomy(territorialEconomy).regions[regionId]?.population ?? 0;
  const incident = { id: key, date: state.currentDate, regionId, kind, severity, response, deaths: Math.ceil(inhabitants / 1e6 * residual * 3.8),
    disruption: Math.min(.38, residual * .55), endsOn: addDays(state.currentDate, 20 + Math.round(30 * severity)) } as const;
  const next = { ...state, interior: { ...interior, incident } };
  const name = territorialEconomy.regions[regionId]?.name ?? regionId;
  const victims = incident.deaths === 1 ? 'una víctima mortal' : `${formatSpanishInteger(incident.deaths)} víctimas mortales`;
  const kindLabel = kind === 'incendio' ? 'incendio' : kind === 'temporal' ? 'temporal severo' : 'siniestro grave';
  const story = nationalNews(next, { id: key, category: 'seguridad',
    headline: (kind === 'incendio' ? 'Un incendio moviliza a Protección Civil en ' : kind === 'temporal' ? 'El temporal activa a los servicios de emergencia en ' : 'Los servicios de emergencia intervienen en ') + name,
    summary: `El primer balance en ${name} cifra el suceso en ${victims} y prevé alteraciones en la actividad aproximadamente hasta el ${formatSpanishDateLong(incident.endsOn)}. Los servicios de emergencia respondieron con una capacidad de ${Math.round(response)} sobre 100.`,
    references: [{ kind: 'region', id: regionId }, { kind: 'ministry-budget', id: 'interior/bomberos' }, { kind: 'ministry-budget', id: 'interior/112' }, { kind: 'ministry', id: 'interior' }],
    editorial: {
      lead: `El primer parte de ${name} recoge ${victims}.`,
      paragraphs: [`El parte prevé alteraciones de la actividad aproximadamente hasta el ${formatSpanishDateLong(incident.endsOn)}.`],
      facts: [{ label: 'Capacidad de respuesta', value: `${formatSpanishInteger(response)} / 100`,
        source: 'Medida de la capacidad operativa de la región consignada en el parte inicial. Incluye los medios disponibles para responder al incidente.' }],
      context: [{ kind: 'interior-incident', id: key }],
    },
  });
  const published = addNews(next, [story]);
  if (severity < .68) return published;
  const minister = published.civic.contacts.find(person => person.id === published.civic.cabinet.interior);
  const turn = isAvailableInterlocutor(published, minister) ? firstMeetingSlot(published, published.currentDate, undefined, undefined, 30) : undefined;
  const office = minister && turn && turn.date < incident.endsOn ? {
    ...published, civic: { ...published.civic, messages: [{ id: `${key}/reunion`, senderId: minister.id, senderPost: contactRole(published.civic, minister),
      date: published.currentDate, topic: 'emergencias', title: `Emergencia grave en ${name} · petición de reunión`,
      body: `Necesito informarle de la respuesta al ${kindLabel} en ${name}. El parte estima alteraciones en la actividad hasta el ${formatSpanishDateLong(incident.endsOn)}. Quisiera valorar con usted si los servicios necesitan una declaración de emergencia.`, priority: 'importante' as const,
      references: [{ kind: 'interior-incident' as const, id: key }, ...(story.references ?? [])],
      publicNews: [story.id],
      briefing: { period: 'Primer parte del incidente', facts: [
        { label: 'Víctimas mortales', value: incident.deaths, unit: 'personas', explanation: 'Recuento del parte inicial registrado para este incidente.' },
        { label: 'Capacidad de respuesta', value: response, unit: '/100', explanation: 'Capacidad de los servicios de emergencia que recoge el parte para esta región.' },
      ] },
      invitation: { ...turn, visibility: 'discreta' as const, duration: 30 as const, extraordinary: { incidentId: key, topicId: 'emergencias' } },
    }, ...published.civic.messages] },
  } : published;
  return severity >= .95 && kind !== 'siniestro' ? queueCriticalNotice(office,
    { id: `${key}/aviso`, title: story.headline, notes: story.summary }, { kind: 'region', id: regionId }) : office;
}
