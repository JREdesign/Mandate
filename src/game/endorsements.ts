import { addDays } from './calendar';
import type { DialogueTopic } from './interlocution';
import { addNews, nationalNews } from './news';
import { fadingModifierValue } from './opinionModifiers';
import { organizationById } from './organizations';
import { clamp, round1 } from './policies';
import { applyImmediateRepercussion } from './repercussions';
import { relationshipLeader, relationshipOwner, setRelationshipModifier } from './relationships';
import type { GameState, NewsReference, PoliticalContact } from './types';

export const isNegotiatedEndorsement = (id: string) => id.startsWith('interlocucion-acuerdo/');

export function publishEndorsement(state: GameState, speaker: PoliticalContact, beneficiaryId: string, topic: DialogueTopic,
  id: string, relevance: number, recentStatements: number, withdrawal?: { previousId: string; breach?: boolean }, foreignReach?: number) {
  const playerId = state.constitution.playerPersonId;
  const beneficiary = state.civic.contacts.find(person => person.id === beneficiaryId);
  if (!beneficiary) return state;
  const owner = relationshipOwner(state.civic, speaker);
  const group = owner.kind === 'organization' && relationshipLeader(state.civic, 'organization', owner.id)?.id === speaker.id
    ? organizationById(state.civic, owner.id) : undefined;
  const publicReach = clamp((speaker.influence * .70 + (group?.reach ?? speaker.influence) * .30) / 100 * (foreignReach ?? 1), 0, 1);
  const credibility = .60 + .40 * clamp((speaker.integrity + speaker.competence) / 200, 0, 1);
  const importance = .40 + .60 * clamp(topic.priority / 100, 0, 1);
  const dedication = .59 + .41 * clamp(relevance, 0, 1);
  const novelty = 1 / (1 + recentStatements * 1.15);
  const potential = round1(16.2 * publicReach ** 1.85 * credibility * importance * dedication * novelty);
  const title = topic.title;
  const name = group?.name ?? speaker.name;
  const headline = `${name} ${withdrawal ? 'retira su apoyo a' : 'respalda'} «${title}»`;
  const allegiance = group ? `${speaker.name} habló en nombre de ${group.name}. ` : '';
  const summary = withdrawal?.breach ? `${allegiance}La decisión llega tras vencer el plazo del compromiso público.`
    : withdrawal ? `${allegiance}La retirada pone fin al respaldo expresado anteriormente en público.`
      : `${allegiance}${speaker.id === playerId ? 'La Presidencia defiende la posición que llevó su interlocutor a la reunión.'
        : 'El respaldo público surge del acuerdo alcanzado en la reunión con la Presidencia.'}`;
  const references: NewsReference[] = [{ kind: 'person', id: speaker.id }, ...topic.references,
    ...(group ? [{ kind: 'organization' as const, id: group.id }] : [])];
  const story = nationalNews(state, { id, headline, summary, category: foreignReach === undefined ? 'politica' : 'diplomacia', references,
    editorial: { headline, lead: summary, protagonistId: speaker.id,
      context: topic.billId ? [{ kind: 'legislative-file', id: topic.billId }]
        : topic.demand?.kind === 'allocation' ? [{ kind: 'ministry-budget', id: `${topic.demand.ministryId}/${topic.demand.area}` }] : undefined } });
  const days = Math.round(44 + 41 * publicReach + 20 * clamp(relevance, 0, 1));
  if (beneficiaryId !== playerId) {
    const recipient = relationshipOwner(state.civic, beneficiary);
    const modifierId = `posicion-presidencia/${topic.id}/${recipient.id}`;
    const next = setRelationshipModifier(state, recipient, modifierId, { id: modifierId, label: headline,
      value: round1(Math.max(1.5, potential * .49) * (withdrawal ? -1 : 1)), fadesFrom: state.currentDate,
      expiresOn: addDays(state.currentDate, days), detail: 'La Presidencia adoptó una posición pública sobre una actuación que importa a esta contraparte.',
      ...(recipient.kind === 'person' && { relationshipPlayerId: playerId }) });
    return addNews(next, [story]);
  }
  const replace = withdrawal ? state.civic.president.modifiers.filter(row => row.id === withdrawal.previousId) : [];
  const withdrawn = replace.reduce((sum, row) => sum + fadingModifierValue(row, state.currentDate), 0);
  const points = withdrawal ? -round1(withdrawn + potential * (withdrawal.breach ? .74 : .53)) : potential;
  const audience = foreignReach !== undefined ? 'el peso del socio comercial y el alcance de quien se pronuncia'
    : group ? 'el alcance de su organización' : 'el alcance público de quien se pronuncia';
  const detail = withdrawal ? 'La retirada hace perder el apoyo que aún conservaba esta declaración y puede provocar un retroceso adicional.'
    : `El apoyo depende de ${audience}, de la importancia del asunto y de la novedad de la declaración. Su efecto se atenúa a lo largo de ${days} días.`;
  return applyImmediateRepercussion(state, { story, points, days, replace, detail, reference: { kind: 'person', id: speaker.id } });
}
