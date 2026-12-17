import { CIVIC_ISSUES, GROUP_BY_ID, SOCIAL_GROUPS } from './civicData';
import { INTERIOR_ORGANIZATIONS } from './organizations';
import { interiorProfile } from './interior/profile';
import { JUSTICE_POSTS, justiceProfile } from './justice/profile';
import { organizationById } from './organizations';
import { issueBaseline, issueContextPressure } from './issues';
import { PERSONALITY_POSTS } from './personalities';
import { getMinistryTitle, MINISTRIES } from './ministries';
import { directorPostId, MINISTRY_PROFILES } from './ministrySections';
import { initialIdeology } from './ideology';
import { randomDraw } from './random';
import { generatePersonName, leaderSurname } from './naming/people';
import { nameKey, nameRegistry } from './naming/validation';
import type { PersonContext } from './naming/types';
import { JANUARY_2026, JULY_2026 } from './foreignLeaderData';
import { clamp } from './policies';
import type { CivicIssue, CivicState, GameState, Nation, PoliticalContact, PoliticalSystemState } from './types';

export { randomDraw } from './random';

const FAITHS = ['Sin confesión', 'Católica', 'Sin confesión', 'Católica', 'Evangélica', 'Musulmana', 'Budista'];
const HAIR = ['#302821', '#684c39', '#9e8060', '#494349', '#968e89', '#754b3c'];
const TRAITS = ['pragmatismo', 'conviccion', 'orgullo', 'dialogo'] as const;

export const PLAYER_CHARACTER_NOTE = 'Este es tu personaje actual';

export function playerCharacter(state: Pick<GameState, 'civic' | 'constitution'>) {
  return state.civic.contacts.find(person => person.id === state.constitution.playerPersonId);
}

export function baselineAttention(nation: Pick<Nation, 'inflation' | 'gdpGrowth' | 'stability' | 'debtRatio'>): Record<CivicIssue, number> {
  return Object.fromEntries(CIVIC_ISSUES.map(issue => [issue, issueBaseline(issue, nation)])) as Record<CivicIssue, number>;
}

export function initialSocialOpinion(performance: CivicState['performance'], seed: number) {
  const attention = baselineAttention(performance);
  for (const issue of CIVIC_ISSUES) attention[issue] = clamp(Math.round(attention[issue]) + randomDraw(seed, issue, 11) - 5);
  const satisfaction = Object.fromEntries(CIVIC_ISSUES.map(issue => [
    issue, Math.round(50 + clamp(-issueContextPressure(issue, performance) * .65, -24, 24)),
  ])) as Record<CivicIssue, number>;
  const attentionTrend = Object.fromEntries(CIVIC_ISSUES.map(issue => [issue, 0])) as Record<CivicIssue, number>;
  return { attention, satisfaction, attentionTrend, opinionWeek: { attention, satisfaction } };
}

const officeNames = nameRegistry([JANUARY_2026, JULY_2026].flatMap(snapshot =>
  Object.values(snapshot).flatMap(offices => offices.map(([name]) => name))));
type CharacterNaming = Omit<PersonContext, 'seed' | 'id' | 'gender'> & { fixed?: string };

export function characterFactory(seed: number, names: Set<string>, nationId = '724') {
  let reserved: Set<string> | undefined;
  return (id: string, kind: PoliticalContact['kind'], affiliationId: string, role: string, axis: number, socialAxis: number,
    color: string, familyGender?: PoliticalContact['gender'], naming: CharacterNaming = {}): PoliticalContact => {
    const draw = (key: string, n: number) => randomDraw(seed, `${id}/${key}`, n);
    const gender = familyGender ?? (draw('gender', 2) ? 'f' : 'm');
    let name = naming.fixed;
    let nameParts: PoliticalContact['nameParts'];
    if (!name) {
      if (!reserved) {
        reserved = new Set(officeNames);
        for (const existing of names) reserved.add(nameKey(existing));
      }
      const generated = generatePersonName({ ...naming, seed, id, gender, nationId: naming.nationId ?? nationId }, reserved);
      if (!generated) throw new Error('No hay un nombre personal válido para ' + id);
      ({ name, ...nameParts } = generated);
    } else {
      reserved?.add(nameKey(name));
    }
    names.add(name);
    return {
      ...(nameParts && { nameParts }),
      id, postId: id, kind, affiliationId, role, name, gender, axis: clamp(axis + draw('axis', 31) - 15, -100, 100),
      ...(kind === 'parlamentario' ? { partyId: affiliationId } : {}),
      ...(kind === 'social' ? { organizationIds: [affiliationId], profession: role } : {}),
      ...(kind === 'personalidad' || kind === 'director' || kind === 'asesor' ? { profession: role } : {}),
      socialAxis: clamp(socialAxis + draw('values', 31) - 15, -100, 100),
      age: 33 + draw('age', 38), hairColor: HAIR[draw('hair', HAIR.length)], tieColor: color,
      complexion: draw('skin', 4), glasses: draw('glasses', 3) === 0, hairStyle: draw('hairStyle', 3),
      faith: GROUP_BY_ID[affiliationId]?.faith ?? FAITHS[draw('faith', FAITHS.length)], trait: TRAITS[draw('trait', 4)],
      influence: 38 + draw('influence', 53), trust: 49 + draw('trust', 19), charisma: 35 + draw('charisma', 58),
      competence: 35 + draw('competence', 58), ambition: 20 + draw('ambition', 76), integrity: 25 + draw('integrity', 71),
      modifiers: [], interactions: [],
    };
  };
}

interface CabinetPortfolio {
  id: string;
  name: string;
}

export function assignMinisterialPost(person: PoliticalContact, portfolio: CabinetPortfolio): PoliticalContact {
  return {
    ...person,
    kind: 'ministro',
    affiliationId: portfolio.id,
    postId: `ministro-${portfolio.id}`,
    portfolioId: portfolio.id,
    role: `Ministerio de ${portfolio.name}`,
    ...(person.kind === 'parlamentario' ? { partyId: person.affiliationId } : {}),
    ...(person.kind === 'asesor' ? { formerAdvisor: true } : {}),
  };
}

export function withPublicPersonalities(civic: CivicState): CivicState {
  const posts = new Set(civic.contacts.map(contact => contact.postId));
  const ids = new Set(civic.contacts.map(contact => contact.id));
  const make = characterFactory(civic.seed, new Set(civic.contacts.map(contact => contact.name)));
  const added: PoliticalContact[] = [];
  let nextPersonNumber = civic.nextPersonNumber;
  for (const profile of PERSONALITY_POSTS) {
    const postId = `personalidad-${profile.id}`;
    if (posts.has(postId)) continue;
    let id = postId;
    while (ids.has(id)) id = `relevo-${nextPersonNumber++}`;
    ids.add(id);
    const person = make(id, 'personalidad', profile.id, profile.role, profile.axis ?? 0, profile.socialAxis ?? 0, '#9aaab9',
      undefined, { nationId: profile.nationId });
    added.push({
      ...person, postId, nationId: profile.nationId,
      publicProfile: { categories: profile.categories, interests: profile.interests },
    });
  }
  return added.length ? { ...civic, contacts: [...civic.contacts, ...added], nextPersonNumber } : civic;
}

export function createMinister(
  make: ReturnType<typeof characterFactory>,
  portfolio: CabinetPortfolio,
  axis: number,
  id = `ministro-${portfolio.id}`,
): PoliticalContact {
  const person = make(id, 'ministro', portfolio.id, portfolio.name, axis, axis * 1.1, '#c2a069');
  return assignMinisterialPost(person, portfolio);
}

export function withInteriorRepresentatives(civic: CivicState, nationId: string): CivicState {
  if (!interiorProfile(nationId)) return civic;
  const missing = INTERIOR_ORGANIZATIONS.filter(group => !civic.organizations[group.id]
    || !civic.contacts.some(person => person.kind === 'social' && person.affiliationId === group.id));
  if (!missing.length) return civic;
  const make = characterFactory(civic.seed, new Set(civic.contacts.map(person => person.name)), nationId);
  const organizations = { ...civic.organizations };
  const contacts = [...civic.contacts];
  for (const group of missing) {
    organizations[group.id] ??= { mobilization: 'calma' };
    const id = 'social-' + group.id;
    if (!contacts.some(person => person.id === id || person.kind === 'social' && person.affiliationId === group.id))
      contacts.push(make(id, 'social', group.id, 'Representante', group.axis, group.socialAxis, group.color));
  }
  return { ...civic, organizations, contacts };
}

export function withJusticeContacts(civic: CivicState, nationId: string): CivicState {
  if (!justiceProfile(nationId)) return civic;
  const missing = Object.entries(JUSTICE_POSTS).filter(([id]) => !civic.vacantPosts?.[id]
    && !civic.contacts.some(person => person.postId === id || person.id === id));
  if (!missing.length) return civic;
  const make = characterFactory(civic.seed, new Set(civic.contacts.map(person => person.name)), nationId);
  const contacts = missing.map(([id, title]) => {
    const professional = id === 'representacion-justicia';
    const person = make(id, 'personalidad', professional ? 'publica' : 'justicia', title, 0, -8, '#bda375');
    return { ...person, competence: Math.max(61, person.competence), organizationIds: professional ? ['publica'] : undefined };
  });
  return { ...civic, contacts: [...civic.contacts, ...contacts] };
}

export function withSectionDirectors(civic: CivicState, politics: PoliticalSystemState): CivicState {
  const posts = new Set(civic.contacts.map(contact => contact.postId));
  const ids = new Set(civic.contacts.map(contact => contact.id));
  const make = characterFactory(civic.seed, new Set(civic.contacts.map(contact => contact.name)));
  const party = politics.parties.find(party => party.id === politics.rulingPartyId);
  const axis = party?.axis ?? 0;
  let nextPersonNumber = civic.nextPersonNumber;
  const directors: PoliticalContact[] = [];

  for (const { id: ministryId } of MINISTRIES) {
    for (const section of MINISTRY_PROFILES[ministryId].sections) {
      const postId = directorPostId(ministryId, section.id);
      if (posts.has(postId) || civic.vacantPosts?.[postId]) continue;
      let id = postId;
      while (ids.has(id)) id = `relevo-${nextPersonNumber++}`;
      ids.add(id);
      const person = make(id, 'director', ministryId, `Dirección · ${section.name}`, axis, axis, '#86a7a5');
      directors.push({ ...person, postId });
    }
  }

  return { ...civic, version: 5, contacts: [...civic.contacts, ...directors], nextPersonNumber };
}

export function createCivicState(
  politics: PoliticalSystemState,
  nation: Nation,
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
  portfolios: readonly CabinetPortfolio[] = MINISTRIES,
): CivicState {
  const make = characterFactory(seed, new Set(politics.parties.map(party => party.leaderName)), nation.id);
  const player = politics.parties.find(p => p.id === politics.playerPartyId)!;
  const foundingOrganizations = SOCIAL_GROUPS.filter(group => !INTERIOR_ORGANIZATIONS.includes(group));
  const contacts = foundingOrganizations.map(g => make(`social-${g.id}`, 'social', g.id, g.category === 'medio' ? 'Dirección editorial' : 'Representante', g.axis, g.socialAxis, g.color));
  for (const p of politics.parties) {
    contacts.push(make(`parlamentario-${p.id}`, 'parlamentario', p.id, 'Dirección del grupo parlamentario', p.axis, p.axis * 1.15, p.color));
    contacts.push(make(`diputado-${p.id}`, 'parlamentario', p.id, 'Diputado del grupo', p.axis, p.axis * 1.15, p.color));
  }
  const cabinet: Record<string, string> = {};
  for (const portfolio of portfolios) {
    const minister = createMinister(make, portfolio, player.axis);
    contacts.push(minister);
    cabinet[portfolio.id] = minister.id;
  }
  const family = [
    ['pareja', 'Cónyuge', 49], ['madre', 'Madre', 77], ['padre', 'Padre', 79],
    ['hermana', 'Hermana', 46], ['amistad', 'Amistad de la familia', 53],
  ] as const;
  const paternal = leaderSurname(player.leaderName);
  let maternal: string | undefined;
  for (const [id, role, age] of family) {
    const gender = id === 'madre' || id === 'hermana' ? 'f' : id === 'padre' ? 'm' : undefined;
    const inherited = id === 'padre' ? [paternal] : id === 'hermana' && maternal ? [paternal, maternal] : undefined;
    const naming = gender ? { culture: 'hispano' as const, inherited } : {};
    const c = make(`familia-${id}`, 'familia', id, role, player.axis, player.axis, '#9686ac', gender, naming);
    if (id === 'madre') maternal = c.nameParts?.surnames[0];
    c.age = age;
    c.familyRole = role;
    c.trust = 68 + randomDraw(seed, `${id}-trust`, 17);
    c.influence = 15 + randomDraw(seed, `${id}-influence`, 25);
    contacts.push(c);
  }
  for (const [id, role] of [['gabinete', 'Jefatura de gabinete'], ['medico', 'Médico personal'], ['seguridad', 'Jefatura de seguridad']] as const) {
    contacts.push(make(`asesor-${id}`, 'asesor', id, role, player.axis, player.axis, '#839c9a'));
  }
  const civic: CivicState = {
    version: 5, seed, nationId: nation.id, contacts, cabinet, bills: [], enacted: {}, history: [], billNumber: 0, dossiers: {},
    ...initialSocialOpinion(nation, seed), pendingRepercussions: [], recentRepercussions: [],
    messages: [], nextAppointmentNumber: 1, vacantPosts: {}, policyExecution: {},
    ideology: initialIdeology(politics, politics.legislatureStartDate), ideologyModifiers: [],
    nextPersonNumber: 1, corruption: { base: 12 + randomDraw(seed, 'corrupcion-inicial', 9), incidents: [] }, plenary: { queue: [], result: null },
    organizations: Object.fromEntries(foundingOrganizations.map(g => [g.id, { mobilization: 'calma' as const }])),
    performance: { inflation: nation.inflation, gdpGrowth: nation.gdpGrowth, stability: nation.stability, debtRatio: nation.debtRatio },
    president: { axis: player.axis, socialAxis: player.axis * 1.1, charisma: 65, health: 86, stress: 24, wealth: .8, modifiers: [] },
  };
  const staffed = withPublicPersonalities(civic);
  const complete = withJusticeContacts(withInteriorRepresentatives(portfolios === MINISTRIES ? withSectionDirectors(staffed, politics) : staffed, nation.id), nation.id);
  return { ...complete, contacts: complete.contacts.map(person => ({ ...person, nationId: person.nationId ?? nation.id })) };
}

export function contactOrganization(contact: PoliticalContact, politics: PoliticalSystemState, civic?: CivicState): string {
  if (contact.kind === 'social') return organizationById(civic ?? {}, contact.affiliationId)?.name ?? contact.affiliationId;
  if (contact.kind === 'parlamentario') return politics.parties.find(p => p.id === contact.affiliationId)?.acronym ?? contact.affiliationId;
  if (contact.kind === 'familia') return 'Familia y círculo cercano';
  if (contact.kind === 'director') {
    const ministry = MINISTRIES.find(item => item.id === contact.affiliationId);
    if (ministry) return getMinistryTitle(ministry.id);
  }
  return contact.role;
}

export function contactRole(civic: CivicState, contact: PoliticalContact): string {
  const ministry = MINISTRIES.find(m => civic.cabinet[m.id] === contact.id);
  if (ministry) return getMinistryTitle(ministry.id).replace(/^Ministerio/, contact.gender === 'f' ? 'Ministra' : 'Ministro');
  return contact.kind === 'ministro' ? 'Exmiembro del Gobierno' : contact.role;
}

/** A private priority can distinguish people in the same profession or parliamentary group. */
export function personalPriority(civic: CivicState, contact: PoliticalContact): CivicIssue {
  const interests = contact.kind === 'social' ? organizationById(civic, contact.affiliationId)?.interests : undefined;
  const priorities = contact.publicProfile?.interests
    ?? (interests ? CIVIC_ISSUES.filter(issue => Math.abs(interests[issue] ?? 0) >= .5) : CIVIC_ISSUES);
  const pool = priorities.length ? priorities : CIVIC_ISSUES;
  return pool[randomDraw(civic.seed, `${contact.id}/prioridad`, pool.length)];
}
