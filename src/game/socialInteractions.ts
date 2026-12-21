import { addDays } from './calendar';
import { playerWellbeing } from './wellbeing/model';
import { personalPriority } from './characters';
import { commitmentsForOwner } from './commitments';
import { organizationById } from './organizations';
import { relationshipExplanation } from './opinions';
import { clamp, round1 } from './policies';
import { randomDraw } from './random';
import { relationshipOwner, setRelationshipModifier } from './relationships';
import type { CivicIssue, GameState, MeetingAction, PoliticalContact } from './types';

const socialScales = {
  cafe: { favorable: [1, 3], adverse: [1, 2] },
  cordial: { favorable: [1, 4], adverse: [1, 3] },
  adular: { favorable: [2, 5], adverse: [2, 5] },
  escuchar: { favorable: [1, 4], adverse: [1, 3] },
  explicar: { favorable: [2, 6], adverse: [2, 6] },
} as const;
type SocialInteraction = keyof typeof socialScales;
const beneficialWeight = [1, .75, .5, .25] as const;

export const meetingSocialAction = (action: MeetingAction): SocialInteraction | undefined => action === 'familia' ? 'cordial'
  : action === 'cafe' || action === 'adular' || action === 'escuchar' ? action : undefined;

export function socialInteraction(state: GameState, person: PoliticalContact, meetingId: string, action: SocialInteraction,
  issue: CivicIssue = personalPriority(state.civic, person), preference = 0) {
  const { civic } = state;
  const owner = relationshipOwner(civic, person);
  const relation = relationshipExplanation(state, person).value;
  const recent = [...person.interactions, ...(civic.interlocution?.contacts[person.id] ?? [])];
  const beneficial = recent.filter(item => item.meetingId === meetingId && (item.socialChange ?? 0) > 0);
  const awarded = beneficial.reduce((sum, item) => sum + item.socialChange!, 0);
  const group = owner.kind === 'organization' && organizationById(civic, owner.id);
  const importance = group ? Math.abs(group.interests[issue] ?? 0) : .6;
  const confidence = commitmentsForOwner(state, owner)
    .reduce((sum, row) => sum + (row.status === 'cumplido' ? 3 : row.status === 'incumplido' ? -5 : 0), 0);
  const trait = action === 'adular' ? person.trait === 'orgullo' ? 18 : person.trait === 'conviccion' ? -18 : 0
    : person.trait === 'dialogo' ? 9 : 0;
  const distance = (Math.abs(person.axis - civic.president.axis) + Math.abs(person.socialAxis - civic.president.socialAxis)) / 2;
  const receptivity = clamp(44 + (relation - 50) * .46 + (civic.president.charisma - 50) * .25 + trait
    - (playerWellbeing(state)?.stress ?? 24) * .10 - distance * .12 + (civic.satisfaction[issue] - 50) * importance * .20
    + clamp(confidence, -12, 9) + (action === 'explicar' ? preference * .4 : 0), 8, 77);
  const key = `conversacion/${meetingId}/${person.id}/${action}`;
  const draw = randomDraw(civic.seed, key);
  const tone = draw < receptivity ? 'favorable' : draw < receptivity + 18 ? 'neutro' : 'desfavorable';
  const [min, max] = tone === 'favorable' ? socialScales[action].favorable : socialScales[action].adverse;
  const magnitude = min + randomDraw(civic.seed, key + '/magnitud', max - min + 1);
  const points = round1(tone === 'favorable' ? Math.min(Math.max(0, 8 - awarded), magnitude * beneficialWeight[Math.min(3, beneficial.length)])
    : tone === 'desfavorable' ? -magnitude : 0);
  return { tone, points, owner };
}

export function recordSocialChange(state: GameState, meetingId: string, action: SocialInteraction, label: string,
  result: ReturnType<typeof socialInteraction>) {
  if (!result.points) return state;
  const id = `conversacion-${meetingId}-${action}`;
  return setRelationshipModifier(state, result.owner, id, {
    id, label, value: result.points, fadesFrom: state.currentDate, expiresOn: addDays(state.currentDate, 90),
  });
}
