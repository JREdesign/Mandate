import { addDays } from './calendar';
import { personalPriority } from './characters';
import { commitmentsForOwner } from './commitments';
import { CONVERSATION, conversationLines, type ConversationAction } from './conversationCatalog';
import { foreignConversationContext, isForeignConversation } from './diplomacy/conversations';
import { changeBilateralRelation } from './diplomacy/relations';
import { meetingCostProblem, meetingDuration, meetingTone, meetingTurns, recordMeetingTurn, relationshipReading, type MeetingTone } from './meetingSession';
import { organizationById } from './organizations';
import { relationshipExplanation } from './opinions';
import { clamp, round1 } from './policies';
import { randomDraw } from './random';
import { consolidatePersonalTrust, consolidatedPersonalTrust, relationshipOwner, setRelationshipModifier } from './relationships';
import { playerWellbeing } from './wellbeing/model';
import type { CivicIssue, GameState, NewsReference, PoliticalContact, ScheduledEvent } from './types';

const effectRange: Record<ConversationAction, readonly [gain: number, loss: number]> = {
  respeto: [3, 1], trayectoria: [4, 2], 'puntos-comunes': [5, 2], 'limar-asperezas': [5, 2], adular: [5, 5],
  cafe: [3, 1], charla: [4, 2], humor: [5, 4], escuchar: [5, 2], debatir: [6, 5], actualidad: [4, 3], explicar: [6, 5],
  'vinculo-bilateral': [5, 2], 'cooperacion-economica': [5, 3], 'asuntos-exteriores': [4, 3],
  'diferencias-exteriores': [5, 4], 'preparar-acuerdos': [5, 2],
  bienestar: [4, 2], preocupaciones: [5, 4], consejo: [5, 3], amistad: [6, 4], familia: [5, 3],
};

const personOwner = (person: PoliticalContact) => ({ kind: 'person' as const, id: person.id });

export function personalRelationship(state: GameState, person: PoliticalContact) {
  return relationshipExplanation(state, person, personOwner(person));
}

export function conversationProblem(state: GameState, person: PoliticalContact, meeting: ScheduledEvent, action: ConversationAction) {
  const turns = meetingTurns(meeting);
  const repetitions = turns.filter(turn => turn.action === action).length;
  const previous = person.interactions.some(row => row.meetingId === meeting.id && row.action === action);
  if (isForeignConversation(action) && repetitions) return 'Ya habéis tratado este asunto diplomático durante la cita.';
  const relation = personalRelationship(state, person).value;
  if (action === 'cafe' && (repetitions || previous)) return 'Ya le has ofrecido un café en esta cita.';
  if (action === 'adular' && repetitions >= 2) return 'Ya has hecho varios elogios en esta cita.';
  if (action === 'limar-asperezas' && relation >= 70 && !turns.some(turn => turn.tone === 'desfavorable'))
    return 'No hay asperezas que limar en este momento.';
  if (action === 'preocupaciones' && relation < 38 && !person.familyRole)
    return 'Todavía hay poca confianza para hablar de algo tan personal.';
  if (action === 'amistad' && !person.familyRole && (relation < 75 || consolidatedPersonalTrust(state, person.id) < 12))
    return 'La amistad necesita tiempo y trato, además de una buena conversación.';
  return meetingCostProblem(meeting, CONVERSATION[action].cost);
}

export function socialInteraction(state: GameState, person: PoliticalContact, meeting: ScheduledEvent, action: ConversationAction,
  issue: CivicIssue = personalPriority(state.civic, person), preference = 0, subject?: string) {
  const { civic } = state;
  const family = CONVERSATION[action].family;
  const owner = action === 'explicar' ? relationshipOwner(civic, person) : personOwner(person);
  const relation = personalRelationship(state, person).value;
  const turns = meetingTurns(meeting);
  const similar = turns.filter(turn => turn.action === action).length;
  const last = turns.at(-1);
  const gained = turns.reduce((sum, turn) => sum + Math.max(0, turn.socialChange ?? 0), 0);
  const representative = relationshipOwner(civic, person);
  const group = representative.kind === 'organization' && organizationById(civic, representative.id);
  const salience = group ? Math.abs(group.interests[issue] ?? 0) : .6;
  const followThrough = commitmentsForOwner(state, owner).reduce((sum, row) =>
    sum + (row.status === 'cumplido' ? 3 : row.status === 'incumplido' ? -5 : 0), 0);
  const taste = action === 'adular' ? person.trait === 'orgullo' ? 17 : person.trait === 'conviccion' ? -18 : 0
    : person.trait === 'dialogo' ? 8 : 0;
  const distance = (Math.abs(person.axis - civic.president.axis) + Math.abs(person.socialAxis - civic.president.socialAxis)) / 2;
  const reparative = family === 'Acercamiento' && action !== 'adular';
  const context = (last?.tone === 'favorable' ? 6 : last?.tone === 'desfavorable' ? -8 : 0)
    + (reparative ? 12 + Math.max(0, 50 - relation) * .32 : 0)
    + (family === 'Política' ? (civic.satisfaction[issue] - 50) * salience * .26 - distance * .20 : 0)
    + (family === 'Personal' && person.familyRole ? 14 : 0)
    + (action === 'limar-asperezas' && last?.tone === 'desfavorable' ? 14 : 0);
  const foreign = isForeignConversation(action) ? foreignConversationContext(state, person, action) : undefined;
  const reception = clamp(44 + (relation - 50) * .40 + (civic.president.charisma - 50) * .22 + taste + context + (foreign?.preference ?? 0)
    - (playerWellbeing(state)?.stress ?? 24) * .10 + clamp(followThrough, -12, 9) + preference * .4 - similar * 5, 10, 87);
  const key = `conversacion/${meeting.id}/${turns.length + 1}/${person.id}/${action}`;
  const draw = randomDraw(civic.seed, key);
  const tone: MeetingTone = draw < reception ? 'favorable' : draw < reception + (reparative ? 26 : 20) ? 'neutro' : 'desfavorable';
  const [gain, loss] = effectRange[action];
  const magnitude = 1 + randomDraw(civic.seed, key + '/magnitud', tone === 'favorable' ? gain : loss);
  const room = Math.max(0, 6 + meetingDuration(meeting.meeting) * .24 - gained);
  const points = round1(tone === 'favorable' ? Math.min(room, magnitude / (1 + similar * .42))
    : tone === 'desfavorable' ? -magnitude : reparative && relation < 43 && similar === 0 ? .7 : 0);
  return { tone, points, owner, country: foreign?.country, ...conversationLines(state, person, action, issue, key, tone, relation, meeting, subject) };
}

export function recordSocialChange(next: GameState, before: GameState, person: PoliticalContact, meeting: ScheduledEvent, action: ConversationAction,
  result: ReturnType<typeof socialInteraction>, references?: NewsReference[]) {
  const id = `conversacion/${meeting.id}/${meetingTurns(meeting).length + 1}`;
  const label = CONVERSATION[action].title;
  const personal = result.owner.kind === 'person';
  const portion = result.tone === 'favorable' ? .32 : .18;
  const trusted = personal && result.points ? consolidatePersonalTrust(next, person.id, result.points * portion) : { state: next, change: 0 };
  const impression = round1(result.points - trusted.change);
  const state = impression ? setRelationshipModifier(trusted.state, result.owner, id, {
    id, label, value: impression, fadesFrom: next.currentDate, expiresOn: addDays(next.currentDate, 90),
    ...(personal && { relationshipPlayerId: before.constitution.playerPersonId }),
  }) : trusted.state;
  const diplomatic = result.country && !meetingTurns(meeting).some(turn => isForeignConversation(turn.action))
    ? changeBilateralRelation(state, result.country, result.tone === 'favorable' ? .85 : result.tone === 'desfavorable' ? -.3 : 0,
      'Conversación entre ambos gobiernos') : state;
  const updated = diplomatic.civic.contacts.find(row => row.id === person.id) ?? person;
  const change = round1(relationshipExplanation(state, updated, result.owner).value - relationshipExplanation(before, person, result.owner).value);
  const reading = personal ? relationshipReading(change)
    : change >= .2 ? 'Mejora la disposición de la entidad.' : change <= -.2 ? 'Se resiente la relación con la entidad.' : 'La posición de la entidad apenas cambia.';
  const reaction = result.tone === 'favorable' ? 'Ha acogido bien tu intervención.' : result.tone === 'desfavorable'
    ? 'Tu intervención no ha sido bien recibida.' : 'Ha respondido con cautela.';
  return recordMeetingTurn(diplomatic, meeting.id, { action, cost: CONVERSATION[action].cost, opening: result.opening, reply: result.reply,
    tone: meetingTone(change), responseTone: result.tone, reception: reaction + ' ' + reading, socialChange: result.points,
    ...(personal && { personalChange: change }), ...(references?.length && { references }) });
}
