import { CIVIC_ISSUES, GROUP_BY_ID, SOCIAL_GROUPS } from './civicData';
import { getMinistryTitle, MINISTRIES } from './ministries';
import { directorPostId, MINISTRY_PROFILES } from './ministrySections';
import { hashSeed } from './politics';
import { clamp } from './policies';
import type { CivicIssue, CivicState, Nation, PoliticalContact, PoliticalSystemState } from './types';

const NAMES = {
  f: ['Celia', 'Marta', 'Nuria', 'Inés', 'Amalia', 'Alba', 'Leire', 'Irene', 'Carla', 'Sara', 'Jimena', 'Nadia', 'Teresa', 'Elvira'],
  m: ['Bruno', 'Andrés', 'Mateo', 'Hugo', 'Héctor', 'Tomás', 'Eloy', 'Gabriel', 'Luis', 'Iván', 'Darío', 'Rafael', 'Pablo', 'Manuel'],
};
const SURNAMES = ['Vidal', 'Romero', 'Ferrer', 'Domínguez', 'Medina', 'Pardo', 'Marín', 'Gil', 'Soler', 'Beltrán', 'Castro', 'León', 'Ribas', 'Sierra', 'Lozano', 'Sáez', 'Ramos', 'Benítez', 'Rey', 'Acosta', 'Peña', 'Cuesta', 'Funes', 'Gálvez'];
const FAITHS = ['Sin confesión', 'Católica', 'Sin confesión', 'Católica', 'Evangélica', 'Musulmana', 'Budista'];
const HAIR = ['#302821', '#684c39', '#9e8060', '#494349', '#968e89', '#754b3c'];
const TRAITS = ['pragmatismo', 'conviccion', 'orgullo', 'dialogo'] as const;

export function randomDraw(seed: number, key: string, count = 100): number {
  const hash = hashSeed(`${seed}/${key}`);
  const mixed = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b);
  return ((mixed ^ (mixed >>> 16)) >>> 0) % count;
}

export function baselineAttention(nation: Pick<Nation, 'inflation' | 'gdpGrowth' | 'stability' | 'debtRatio'>): Record<CivicIssue, number> {
  return {
    vivienda: 50 + nation.inflation * 2.4, empleo: 56 + (3 - nation.gdpGrowth) * 6,
    fiscalidad: 31 + nation.debtRatio * .22, energia: 26 + nation.inflation * 6.8,
    educacion: 37 + (80 - nation.stability) * .5, pensiones: 41 + nation.inflation * 2.5,
    sanidad: 45 + (80 - nation.stability) * .5, seguridad: 38 + (80 - nation.stability),
    libertades: 36, religion: 24, medios: 32, cultura: 22, defensa: 28,
  };
}

export function characterFactory(seed: number, names: Set<string>) {
  return (id: string, kind: PoliticalContact['kind'], affiliationId: string, role: string, axis: number, socialAxis: number, color: string, familyGender?: PoliticalContact['gender'], familySurname?: string): PoliticalContact => {
    const draw = (key: string, n: number) => randomDraw(seed, `${id}/${key}`, n);
    const gender = familyGender ?? (draw('gender', 2) ? 'f' : 'm');
    let first = draw('name', NAMES[gender].length);
    let last = draw('surname', SURNAMES.length);
    const combinations = NAMES[gender].length * (familySurname ? 1 : SURNAMES.length);
    let remaining = combinations;
    let secondSurname = '';
    const fullName = () => `${NAMES[gender][first]} ${familySurname || SURNAMES[last]}${secondSurname}`;
    while (names.has(fullName())) {
      if (familySurname || last === SURNAMES.length - 1) first = (first + 1) % NAMES[gender].length;
      last = (last + 1) % SURNAMES.length;
      if (--remaining === 0) {
        secondSurname += ' ' + SURNAMES[draw('apellido-adicional' + secondSurname.length, SURNAMES.length)];
        remaining = combinations;
      }
    }
    const name = fullName();
    names.add(name);
    return {
      id, postId: id, kind, affiliationId, role, name, gender, axis: clamp(axis + draw('axis', 31) - 15, -100, 100),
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
    ...(person.kind === 'asesor' ? { formerAdvisor: true } : {}),
  };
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
      if (posts.has(postId)) continue;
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
  seed = Math.floor(Math.random() * 0x100000000),
  portfolios: readonly CabinetPortfolio[] = MINISTRIES,
): CivicState {
  const make = characterFactory(seed, new Set());
  const player = politics.parties.find(p => p.id === politics.playerPartyId)!;
  const contacts = SOCIAL_GROUPS.map(g => make(`social-${g.id}`, 'social', g.id, g.category === 'medio' ? 'Dirección editorial' : 'Representante', g.axis, g.socialAxis, g.color));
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
  for (const [id, role, age] of family) {
    const gender = id === 'madre' || id === 'hermana' ? 'f' : id === 'padre' ? 'm' : undefined;
    const surname = id === 'padre' || id === 'hermana' ? player.leaderName.split(' ').slice(1).join(' ') : undefined;
    const c = make(`familia-${id}`, 'familia', id, role, player.axis, player.axis, '#9686ac', gender, surname);
    c.age = age;
    c.familyRole = role;
    c.trust = 68 + randomDraw(seed, `${id}-trust`, 17);
    c.influence = 15 + randomDraw(seed, `${id}-influence`, 25);
    contacts.push(c);
  }
  for (const [id, role] of [['gabinete', 'Jefatura de gabinete'], ['medico', 'Médico personal'], ['seguridad', 'Jefatura de seguridad']] as const) {
    contacts.push(make(`asesor-${id}`, 'asesor', id, role, player.axis, player.axis, '#839c9a'));
  }
  const attention = baselineAttention(nation);
  for (const issue of CIVIC_ISSUES) attention[issue] = clamp(Math.round(attention[issue]) + randomDraw(seed, issue, 11) - 5);
  const civic: CivicState = {
    version: 5, seed, contacts, attention, cabinet, bills: [], enacted: {}, history: [], billNumber: 0, dossiers: {},
    nextPersonNumber: 1, corruption: { base: 12 + randomDraw(seed, 'corrupcion-inicial', 9), incidents: [] }, plenary: { queue: [], result: null },
    organizations: Object.fromEntries(SOCIAL_GROUPS.map(g => [g.id, { mobilization: 'calma' as const }])),
    performance: { inflation: nation.inflation, gdpGrowth: nation.gdpGrowth, stability: nation.stability, debtRatio: nation.debtRatio },
    president: { axis: player.axis, socialAxis: player.axis * 1.1, charisma: 65, health: 86, stress: 24, wealth: .8, modifiers: [] },
  };
  return portfolios === MINISTRIES ? withSectionDirectors(civic, politics) : civic;
}

export function contactOrganization(contact: PoliticalContact, politics: PoliticalSystemState): string {
  if (contact.kind === 'social') return GROUP_BY_ID[contact.affiliationId]?.name ?? contact.affiliationId;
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
  const interests = GROUP_BY_ID[contact.affiliationId]?.interests;
  const priorities = interests ? CIVIC_ISSUES.filter(issue => Math.abs(interests[issue] ?? 0) >= .5) : CIVIC_ISSUES;
  const pool = priorities.length ? priorities : CIVIC_ISSUES;
  return pool[randomDraw(civic.seed, `${contact.id}/prioridad`, pool.length)];
}
