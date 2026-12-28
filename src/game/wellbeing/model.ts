import { daysBetween, isValidIsoDate } from '../calendar';
import { endCampaign, type PersonalDeath } from '../campaignEnd';
import { playerCharacter } from '../characters';
import { queueCriticalNotice } from '../interruptions';
import { addNews, nationalNews } from '../news';
import { randomDraw } from '../random';
import type { GameState, PoliticalContact } from '../types';
import type { SaturationFamily, Saturations } from './saturation';

export interface PersonalWellbeing {
  health: number;
  stress: number;
  greed: number;
  openingIntegrity: number;
  saturations: Saturations;
  homeComfort: number;
  lastConductOn?: string;
  politicalDay?: { date: string; used: number };
  healthWarned?: true;
  stressWarned?: true;
  crisis?: { number: number; date: string; outcome: 'superada' | 'fatal'; recovered?: true; emergencyUsed?: true };
}

export const MAX_STRESS = 100;
const REARM_STRESS = 65;
export const normalizePoints = (value: number, fallback: number) => Number.isFinite(value)
  ? Math.round(Math.min(100, Math.max(0, value)) * 1000) / 1000 : fallback;

export function playerWellbeing(state: GameState) {
  return playerCharacter(state)?.wellbeing;
}

export function personalGreed(state: GameState, person: PoliticalContact) {
  return normalizePoints(person.wellbeing?.greed ?? 18 + randomDraw(state.civic.seed, `${person.id}/codicia`, 73), 50);
}

export function personalDoctor(state: GameState) {
  return state.civic.contacts.find(person => person.postId === 'asesor-medico'
    && !person.retiredOn && !person.deceased && !person.custodyCaseId);
}

export function replaceWellbeing(state: GameState, person: PoliticalContact, wellbeing: PersonalWellbeing, integrity = person.integrity): GameState {
  return { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(row => row.id === person.id ? { ...row, wellbeing, integrity } : row) } };
}

export function startPersonalWellbeing(state: GameState, homeComfort: number): GameState {
  const person = playerCharacter(state);
  if (!person) return state;
  const profile = state.civic.president as typeof state.civic.president & { health?: number; stress?: number };
  const { health, stress, ...president } = profile;
  const saved = person.wellbeing;
  const familyKeys: SaturationFamily[] = ['adquisiciones', 'ocio', 'atencion'];
  const saturations: Saturations = {};
  for (const key of familyKeys) {
    const entry = saved?.saturations?.[key];
    if (entry && Number.isFinite(entry.load) && Number.isSafeInteger(entry.minute)) {
      saturations[key] = { ...entry, load: Math.max(0, Math.min(1, entry.load)) };
    }
  }
  const crisis = saved?.crisis;
  const wellbeing: PersonalWellbeing = {
    ...saved, health: normalizePoints(saved?.health ?? health ?? 86, 86), stress: normalizePoints(saved?.stress ?? stress ?? 24, 24),
    greed: personalGreed(state, person),
    openingIntegrity: normalizePoints(saved?.openingIntegrity ?? person.integrity, 50), saturations, homeComfort,
    crisis: crisis && isValidIsoDate(crisis.date) && Number.isSafeInteger(crisis.number) && crisis.number > 0
      && (crisis.outcome === 'superada' || crisis.outcome === 'fatal') ? crisis : undefined,
  };
  const next = replaceWellbeing({ ...state, civic: { ...state.civic, president } }, person, wellbeing, normalizePoints(person.integrity, 50));
  return reviewPersonalWellbeing(next);
}

export function livingPlayer(state: GameState) {
  const person = playerCharacter(state);
  return state.phase === 'playing' && !state.campaignEnd && !!person?.wellbeing && person.wellbeing.health > 0
    && !person.deceased ? person : undefined;
}

export function canUsePersonalTime(state: GameState) {
  const person = livingPlayer(state);
  return !!person && !person.custodyCaseId;
}

export function notifyPersonal(state: GameState, id: string, title: string, body: string, important = false, sender?: PoliticalContact,
  briefing?: import('../types').PrivateMessage['briefing']): GameState {
  const person = playerCharacter(state);
  if (!person || state.civic.messages.some(row => row.id === id)) return state;
  const contact = sender ?? personalDoctor(state)
    ?? state.civic.contacts.find(row => row.postId === 'asesor-gabinete' && !row.deceased);
  return { ...state, civic: { ...state.civic, messages: [...state.civic.messages, { id, title, body,
    senderId: contact?.id ?? 'bienestar-personal', topic: 'Bienestar personal', date: state.currentDate, briefing,
    priority: important ? 'importante' : undefined, references: [
      { kind: 'person' as const, id: person.id },
      ...(state.agenda.some(event => event.id === id) ? [{ kind: 'agenda-event' as const, id }] : []),
    ],
  }] } };
}

function recordDeath(state: GameState, person: PoliticalContact, wellbeing: PersonalWellbeing, cause: PersonalDeath): GameState {
  const next = { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(row => row.id === person.id
    ? { ...row, deceased: true as const, wellbeing: { ...wellbeing, health: 0 } } : row) } };
  const title = `Fallece ${person.name}`;
  const references = [{ kind: 'person' as const, id: person.id }];
  const report = nationalNews(next, { id: `fallecimiento/${person.id}/${state.currentDate}`, headline: title,
    category: 'politica', summary: `Se ha confirmado el fallecimiento de ${person.name}.`, references,
    editorial: { headline: `Fallece ${person.name}`, protagonistId: person.id },
  });
  return endCampaign(addNews(next, [report]), cause, person.id);
}

export function reviewPersonalWellbeing(state: GameState): GameState {
  const person = playerCharacter(state);
  const current = person?.wellbeing;
  if (state.phase !== 'playing' || !person || !current || state.campaignEnd) return state;
  if (current.health <= 0 || person.deceased) return recordDeath(state, person, current, 'agotamiento-fisico');

  if (current.stress >= MAX_STRESS && (!current.crisis || current.crisis.recovered)) {
    const number = (current.crisis?.number ?? 0) + 1;
    const id = `crisis-personal/${person.id}/${number}`;
    const ageRisk = Math.max(0, person.age - 60) * .003;
    const risk = Math.min(.47, .035 + .34 * (1 - current.health / 100) ** 2 + ageRisk);
    const loss = 14 + (100 - current.health) * .12;
    const health = normalizePoints(current.health - loss, 0);
    const fatal = health === 0 || randomDraw(state.civic.seed, id, 10000) < risk * 10000;
    const wellbeing = { ...current, health, crisis: { number, date: state.currentDate, outcome: fatal ? 'fatal' as const : 'superada' as const } };
    if (fatal) return recordDeath(state, person, wellbeing, 'crisis-de-estres');
    const title = 'Crisis grave de estrés';
    const notes = 'La crisis ha deteriorado tu salud. Tu médico puede prestar atención urgente. El episodio se cierra al reducir el estrés a 65 %.';
    const updated = replaceWellbeing(state, person, { ...wellbeing, stressWarned: true, healthWarned: health <= 35 ? true : current.healthWarned });
    return queueCriticalNotice(notifyPersonal(updated, id, title, notes, true), { id, title, notes, linkedEntityId: person.id },
      { kind: 'person', id: person.id });
  }

  const stressWarned = current.stress >= 85 || current.stress > 72 && current.stressWarned ? true : undefined;
  const healthWarned = current.health <= 35 || current.health < 45 && current.healthWarned ? true : undefined;
  const crisis = current.crisis && !current.crisis.recovered && current.stress <= REARM_STRESS
    ? { ...current.crisis, recovered: true as const } : current.crisis;
  if (stressWarned === current.stressWarned && healthWarned === current.healthWarned && crisis === current.crisis) return state;
  let next = replaceWellbeing(state, person, { ...current, stressWarned, healthWarned, crisis });
  if (stressWarned && !current.stressWarned) next = notifyPersonal(next, `estres-grave/${state.currentDate}`, 'Estrés muy elevado',
    'La presión sostenida puede deteriorar tu salud. Si el estrés llega al 100 %, puedes sufrir una crisis grave.', true);
  if (healthWarned && !current.healthWarned) next = notifyPersonal(next, `salud-grave/${state.currentDate}`, 'Salud delicada',
    'Tu salud ha descendido al 35 % o menos. El descanso y la atención médica pueden ayudar. Llegar a cero termina la campaña.', true);
  return next;
}

export function applyWellbeing(state: GameState, health: number, stress: number, personal?: Partial<PersonalWellbeing>, integrity?: number): GameState {
  const person = playerCharacter(state);
  if (!person?.wellbeing || state.campaignEnd || person.deceased) return state;
  if (person.wellbeing.health <= 0) return reviewPersonalWellbeing(state);
  const next = { ...person.wellbeing, ...personal,
    health: normalizePoints(health, person.wellbeing.health), stress: normalizePoints(stress, person.wellbeing.stress) };
  return reviewPersonalWellbeing(replaceWellbeing(state, person, next, integrity));
}

export function recordCorruptConduct(state: GameState, severity: number): GameState {
  const person = playerCharacter(state);
  if (!person?.wellbeing || state.campaignEnd || person.deceased) return state;
  const { health, stress } = person.wellbeing;
  return applyWellbeing(state, health, stress + severity * (1 + person.integrity / 25),
    { lastConductOn: state.currentDate }, normalizePoints(person.integrity - severity * 1.8, person.integrity));
}

export function recordPoliticalPressure(state: GameState, points: number): GameState {
  const person = playerCharacter(state);
  if (!person?.wellbeing || state.campaignEnd || person.deceased || !points) return state;
  const { health, stress, politicalDay } = person.wellbeing;
  const used = politicalDay?.date === state.currentDate ? politicalDay.used : 0;
  const magnitude = Math.min(10 - used, Math.abs(points) * (.65 + person.ambition / 100));
  if (magnitude <= 0) return state;
  return applyWellbeing(state, health, stress + Math.sign(points) * magnitude, { politicalDay: { date: state.currentDate, used: used + magnitude } });
}

export function emergencyCareAvailable(state: GameState) {
  const wellbeing = playerWellbeing(state);
  const crisis = wellbeing?.crisis;
  return !!wellbeing && crisis?.outcome === 'superada' && !crisis.recovered && !crisis.emergencyUsed
    && daysBetween(crisis.date, state.currentDate) <= 7 && (wellbeing.health < 75 || wellbeing.stress >= 85);
}
