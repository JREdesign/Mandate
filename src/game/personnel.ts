import { addDays } from './calendar';
import { contactReferences, hasIndependentOffice, isForeignContact, organizationMemberships, partyMembership } from './affiliations';
import { assignMinisterialPost, characterFactory, randomDraw } from './characters';
import { organizationById } from './organizations';
import { companyDirector, companyDirectorTitle, companyIdFromPost, underPublicControl } from './enterprises/queries';
import { getMinistryTitle, MINISTRIES } from './ministries';
import { retiredMinistryPost } from './ministrySections';
import { corruptionIndex } from './integrity';
import { relationshipExplanation } from './opinions';
import { clamp, round1 } from './policies';
import { announcePublicRepercussion } from './repercussions';
import { canExerciseExecutive, canTakeDirectExecutiveDecision, currentGovernment } from './constitution/rules';
import type { CivicState, ContactPost, GameState, NewsEditorialDetail, NewsReference, PoliticalContact, PoliticalSystemState } from './types';

function postOf(person: PoliticalContact): ContactPost | undefined {
  const { postId, kind, affiliationId, role, portfolioId } = person;
  return postId ? { postId, kind, affiliationId, role, portfolioId } : undefined;
}

export const CHIEF_OF_STAFF_POST = 'asesor-gabinete';

export function postHolder(state: GameState, postId: string): PoliticalContact | undefined {
  return state.civic.contacts.find(person => person.postId === postId && !person.deceased && !person.retiredOn);
}

export function canDismiss(state: GameState, person: PoliticalContact): boolean {
  if (person.custodyCaseId) return false;
  const companyId = companyIdFromPost(person.postId);
  if (companyId) {
    const company = state.enterprises?.companies[companyId];
    return !!company && company.status !== 'cerrada' && !person.deceased && !person.retiredOn
      && underPublicControl(company) && canTakeDirectExecutiveDecision(state);
  }
  return canExerciseExecutive(state) && !person.deceased && !person.retiredOn && !isForeignContact(state, person)
    && (Object.values(state.civic.cabinet).includes(person.id) || !!person.postId && ['asesor', 'director'].includes(person.kind));
}

export function appointmentPost(state: GameState, postId: string): ContactPost | undefined {
  if (retiredMinistryPost(postId)) return;
  const companyId = companyIdFromPost(postId);
  if (!companyId) return state.civic.vacantPosts[postId];
  const company = state.enterprises?.companies[companyId];
  if (company && company.status !== 'cerrada' && underPublicControl(company) && !companyDirector(state, company) && canTakeDirectExecutiveDecision(state))
    return { postId, kind: 'personalidad', affiliationId: companyId, role: companyDirectorTitle(company) };
}

export function appointmentPostTitle(state: GameState, postId: string) {
  const retired = retiredMinistryPost(postId);
  if (retired) return retired;
  const ministry = MINISTRIES.find(item => `ministro-${item.id}` === postId);
  if (ministry) return getMinistryTitle(ministry.id);
  const companyId = companyIdFromPost(postId);
  const company = companyId && state.enterprises?.companies[companyId];
  if (company) return companyDirectorTitle(company);
  return appointmentPost(state, postId)?.role ?? postHolder(state, postId)?.role;
}

export function appointmentIncompatibility(state: GameState, person: PoliticalContact, postId?: string): string | undefined {
  if (!canExerciseExecutive(state)) return 'El nombramiento corresponde al Gobierno en ejercicio.';
  if (person.id === state.constitution.headOfState?.personId || person.id === currentGovernment(state)?.personId) return 'Su jefatura institucional es incompatible con el nombramiento.';
  if (person.deceased || person.retiredOn || person.custodyCaseId || isForeignContact(state, person) || hasIndependentOffice(person)) return 'Su situación es incompatible con un cargo del Ejecutivo.';
  if (postId) {
    if (retiredMinistryPost(postId)) return 'Este cargo ministerial se ha suprimido.';
    const holder = postId === CHIEF_OF_STAFF_POST ? postHolder(state, postId) : undefined;
    if (holder?.id === person.id) return 'Ya ocupa este puesto.';
    if (holder && !canDismiss(state, holder)) return 'El titular no puede ser relevado en este momento.';
    const vacancy = holder ? postOf(holder) : appointmentPost(state, postId);
    if (!vacancy || vacancy.kind === 'ministro') return 'El puesto de personal debe estar vacante.';
    if (person.competence < 42) return 'Su preparación es insuficiente para este puesto.';
    const previous = person.previousPost?.postId === postId || person.id === postId;
    if (!previous && postId === 'asesor-medico' && !/médic|medicin|sanidad|salud/i.test(person.profession ?? '')
      && person.portfolioId !== 'sanidad' && person.affiliationId !== 'sanidad') return 'Este puesto requiere experiencia sanitaria.';
    if (!previous && postId === 'asesor-seguridad' && !/seguridad|defensa/i.test(person.profession ?? '')
      && !['interior', 'defensa'].includes(person.portfolioId ?? person.affiliationId)) return 'Este puesto requiere experiencia en seguridad.';
  }
}

function successor(civic: CivicState, politics: PoliticalSystemState, post: PoliticalContact): PoliticalContact {
  const group = post.kind === 'social' ? organizationById(civic, post.affiliationId) : undefined;
  const party = politics.parties.find(p => p.id === (post.kind === 'parlamentario' ? post.affiliationId : politics.rulingPartyId));
  const axis = group?.axis ?? party?.axis ?? 0;
  const create = characterFactory(civic.seed, new Set(civic.contacts.map(c => c.name)), post.nationId);
  const person = create(`relevo-${civic.nextPersonNumber}`, post.kind, post.affiliationId, post.role, axis, group?.socialAxis ?? axis, group?.color ?? party?.color ?? post.tieColor);
  return {
    ...person, age: 30 + randomDraw(civic.seed, person.id + '/edad', 31), postId: post.postId,
    portfolioId: post.kind === 'ministro' ? post.portfolioId : undefined,
    nationId: post.nationId, publicProfile: post.kind === 'personalidad' ? post.publicProfile : undefined,
  };
}

function fillVacancy(civic: CivicState, politics: PoliticalSystemState, post: PoliticalContact): CivicState {
  // Private companies fill their own vacancies at the enterprise close. A public vacancy awaits an authorized appointment.
  if (!post.postId || post.kind === 'familia' || post.kind === 'reserva' || companyIdFromPost(post.postId) || retiredMinistryPost(post.postId)) return civic;
  const person = successor(civic, politics, post);
  return { ...civic, nextPersonNumber: civic.nextPersonNumber + 1, contacts: [...civic.contacts, person],
    cabinet: person.portfolioId ? { ...civic.cabinet, [person.portfolioId]: person.id } : civic.cabinet };
}

function prepareAppointment(person: PoliticalContact): PoliticalContact {
  const profile = person.publicProfile;
  return {
    ...person, previousPost: postOf(person) ?? person.previousPost,
    ...(companyIdFromPost(person.postId) && profile && {
      publicProfile: { ...profile, categories: profile.categories.filter(category => category !== 'directores-generales') },
    }),
  };
}

function releasePledges(civic: CivicState, personId: string): CivicState {
  return { ...civic, bills: civic.bills.map(b => b.pledges.includes(personId) ? { ...b, pledges: b.pledges.filter(id => id !== personId) } : b) };
}

export function appointMinister(civic: CivicState, politics: PoliticalSystemState, personId: string, portfolio: string, dismissalExpiry: string): CivicState {
  const person = civic.contacts.find(c => c.id === personId);
  const ministry = MINISTRIES.find(m => m.id === portfolio);
  if (!person || person.deceased || person.retiredOn || person.custodyCaseId || !ministry || civic.cabinet[portfolio] === personId) return civic;
  const formerId = civic.cabinet[portfolio];
  const formerTitle = `Extitular de ${ministry.name}`;
  let next = fillVacancy(releasePledges(civic, personId), politics, person);
  next = releasePledges(next, formerId);
  const vacantPosts = { ...next.vacantPosts };
  delete vacantPosts[`ministro-${portfolio}`];
  return {
    ...next, vacantPosts, cabinet: { ...next.cabinet, [portfolio]: personId },
    contacts: next.contacts.map(c => {
      if (c.id === personId) return assignMinisterialPost({ ...prepareAppointment(c), formerMinister: true, publicReserveSince: undefined }, ministry);
      if (c.id !== formerId) return c;
      return { ...c, kind: c.familyRole ? 'familia' : 'reserva', postId: null, affiliationId: '', portfolioId: undefined, role: c.familyRole ?? formerTitle, formerMinister: true,
        modifiers: [...c.modifiers.filter(m => m.id !== 'cese'), { id: 'cese', label: 'Cesado del ministerio', value: -18, expiresOn: dismissalExpiry }] };
    }),
  };
}

export function appointStaff(civic: CivicState, politics: PoliticalSystemState, personId: string, postId: string): CivicState {
  if (retiredMinistryPost(postId)) return civic;
  const vacancy = civic.vacantPosts[postId];
  const person = civic.contacts.find(item => item.id === personId);
  if (!vacancy || !person || person.deceased || person.retiredOn || person.custodyCaseId || vacancy.kind === 'ministro') return civic;
  const next = fillVacancy(releasePledges(civic, personId), politics, person);
  const vacantPosts = { ...next.vacantPosts };
  delete vacantPosts[postId];
  return { ...next, vacantPosts, contacts: next.contacts.map(item => item.id === personId
    ? { ...prepareAppointment(item), ...vacancy, dismissal: undefined } : item) };
}

export function appointToVacancy(state: GameState, personId: string, postId: string): CivicState {
  const vacancy = appointmentPost(state, postId);
  const person = state.civic.contacts.find(item => item.id === personId);
  if (!vacancy || !person || appointmentIncompatibility(state, person, postId)) return state.civic;
  if (!companyIdFromPost(postId)) return appointStaff(state.civic, state.politics, personId, postId);
  const form = person.gender === 'f' ? 'Directora general' : 'Director general';
  return appointStaff({ ...state.civic, vacantPosts: { ...state.civic.vacantPosts,
    [postId]: { ...vacancy, role: vacancy.role.replace('Dirección general', form) } } }, state.politics, personId, postId);
}

/** Formalize the ordinary appointment after its recipient accepts, including a possible staff handover. */
export function formalizeAppointment(state: GameState, person: PoliticalContact, postId: string): CivicState {
  const portfolio = MINISTRIES.find(item => `ministro-${item.id}` === postId)?.id;
  if (appointmentIncompatibility(state, person, portfolio ? undefined : postId)) return state.civic;
  if (!portfolio && postId !== CHIEF_OF_STAFF_POST) return appointToVacancy(state, person.id, postId);
  const incumbent = postHolder(state, postId);
  if (incumbent?.id === person.id || incumbent && !canDismiss(state, incumbent)) return state.civic;
  const separated = incumbent ? dismissContact(state, incumbent.id) : state;
  if (incumbent && separated === state) return state.civic;
  const civic = portfolio ? appointMinister(separated.civic, state.politics, person.id, portfolio, addDays(state.currentDate, 60))
    : appointToVacancy(separated, person.id, postId);
  return civic.contacts.some(row => row.id === person.id && row.postId === postId) ? civic : state.civic;
}

export function dismissContact(state: GameState, personId: string): GameState {
  const person = state.civic.contacts.find(item => item.id === personId);
  const post = person && postOf(person);
  if (!person || !post || !canDismiss(state, person)) return state;
  const companyId = companyIdFromPost(post.postId);
  const relation = relationshipExplanation(state, person).value;
  const response = relation > 67 && person.trait === 'dialogo' ? 'Agradezco la confianza que depositó en mí. Facilitaré el relevo.'
    : person.trait === 'orgullo' || relation < 40 ? 'Considero injusta esta decisión. Defenderé públicamente mi trabajo.'
      : person.trait === 'pragmatismo' ? 'Entiendo su decisión. Prepararé el traspaso de mis responsabilidades.'
        : 'Me decepciona la decisión, pero respetaré el cese.';
  const reaction = person.trait === 'orgullo' ? -22 : relation < 40 ? -17 : person.trait === 'dialogo' ? -7 : -12;
  const prior = person.previousPost;
  const canReturn = prior && prior.postId !== post.postId && prior.kind !== 'ministro' && !companyIdFromPost(prior.postId) && !retiredMinistryPost(prior.postId)
    && (!state.civic.vacantPosts[prior.postId] || ['director', 'asesor'].includes(prior.kind))
    && !state.civic.contacts.some(item => item.postId === prior.postId && item.id !== person.id && !item.deceased);
  const leavingParty = reaction <= -17 && Math.abs(state.civic.president.axis - person.axis) > 42
    && randomDraw(state.civic.seed, `baja-cese/${personId}/${state.currentDate}`) < 45 && !(canReturn && prior.kind === 'parlamentario');
  const retiring = !canReturn && person.age >= 65 && person.ambition < 45;
  const vacancy = { ...state.civic.vacantPosts, [post.postId]: post };
  if (canReturn) delete vacancy[prior.postId];
  if (companyId) delete vacancy[post.postId];
  const desk = releasePledges(state.civic, personId);
  const civic = {
    ...desk, vacantPosts: vacancy,
    cabinet: post.portfolioId ? { ...desk.cabinet, [post.portfolioId]: '' } : desk.cabinet,
    contacts: desk.contacts.map(item => item.id !== personId ? item : {
      ...item, ...(canReturn ? prior : { postId: null, kind: item.familyRole ? 'familia' as const : 'reserva' as const,
        affiliationId: '', portfolioId: undefined, role: item.familyRole ?? 'Sin cargo' }),
      previousPost: canReturn ? undefined : prior, retiredOn: retiring ? state.currentDate : undefined,
      formerMinister: person.kind === 'ministro' ? true : item.formerMinister,
      partyId: leavingParty ? undefined : partyMembership(item), organizationIds: organizationMemberships(item),
      dismissal: { date: state.currentDate, reply: response },
      modifiers: [...item.modifiers.filter(modifier => modifier.id !== 'cese'),
        { id: 'cese', label: 'Cesado del cargo', value: reaction, expiresOn: addDays(state.currentDate, 60) }],
    }),
  };
  const next = { ...state, civic };
  if (!companyId && !post.portfolioId && person.influence < 70) return next;
  const ministry = MINISTRIES.find(item => item.id === post.portfolioId);
  const issue = companyId ? 'empresas' : ministry?.id === 'trabajo' ? 'empleo' : ministry?.id === 'sanidad' ? 'sanidad' : 'sector-publico';
  const publicTone = round1(clamp((61 - person.competence) * .075 + (55 - person.integrity) * .034
    - organizationMemberships(person).length * .24 + (leavingParty ? -.45 : 0), -3, 3));
  const headline = `El Gobierno destituye a ${person.name}`;
  const references = contactReferences(person);
  if (ministry) references.push({ kind: 'ministry', id: ministry.id });
  const membership = partyMembership(person);
  const party = state.politics.parties.find(item => item.id === membership);
  const representative = civic.contacts.find(item => item.id !== person.id && item.postId === `parlamentario-${membership}`);
  const organizationId = organizationMemberships(person)[0];
  const organization = organizationId ? organizationById(civic, organizationId) : undefined;
  const spokesperson = civic.contacts.find(item => item.id !== person.id && item.kind === 'social' && item.affiliationId === organizationId);
  const responses = [];
  const statements: string[] = [];
  if (party && representative) {
    const value = round1(publicTone + (leavingParty ? -2 : 0));
    responses.push({ personId: representative.id, value, days: 16 });
    references.push({ kind: 'person', id: representative.id });
    statements.push(`${representative.name}, de ${party.acronym}, ${value < 0 ? 'cuestiona la decisión' : 'respalda el relevo'}.`);
  }
  if (organization && spokesperson) {
    const value = round1(publicTone - person.influence / 100);
    responses.push({ personId: spokesperson.id, value, days: 18 });
    references.push({ kind: 'person', id: spokesperson.id });
    statements.push(`${organization.name} ${value < 0 ? 'pide explicaciones por el cese' : 'valora el cambio'}.`);
  }
  return announcePublicRepercussion(next, {
    id: `cese-${personId}-${state.currentDate}`, kind: 'declaracion', title: headline, references,
    changes: [{ issue, attention: 1.4, satisfaction: publicTone }],
    publicity: { id: `cese-${personId}`, value: publicTone * .5, days: 12 }, relationships: responses,
    coverage: { headline, summary: [`${person.name} deja ${ministry ? `el Ministerio de ${ministry.name}` : 'su puesto en el Ejecutivo'}.`,
      ...(leavingParty ? ['También comunica su baja del partido.'] : []), ...statements].join(' '), category: 'politica', always: true },
  });
}

export function leaveOffice(civic: CivicState, politics: PoliticalSystemState, personId: string, deceased = false): CivicState {
  const person = civic.contacts.find(c => c.id === personId);
  if (!person || person.deceased) return civic;
  const next = fillVacancy(releasePledges(civic, personId), politics, person);
  const dossiers = { ...next.dossiers };
  if (person.familyRole && !deceased) return { ...next, contacts: next.contacts.map(c => c.id === personId ?
    { ...c, kind: 'familia', postId: null, portfolioId: undefined, affiliationId: '', role: person.familyRole! } : c) };
  delete dossiers[personId];
  const archived: PoliticalContact = {
    ...person,
    kind: 'reserva',
    role: deceased ? `${person.role} · Falleció` : `Anterior titular · ${person.role}`,
    ...(deceased ? { deceased: true } : {}),
    postId: null,
    affiliationId: '',
    partyId: person.kind === 'parlamentario' ? person.affiliationId : person.partyId,
    portfolioId: undefined,
    formerMinister: person.kind === 'ministro' ? true : person.formerMinister,
  };
  return { ...next, contacts: next.contacts.map(c => c.id === personId ? archived : c), dossiers };
}

/** A judicial vacancy uses regular succession for representative posts and preserves the Government's appointments. */
export function vacateJudicialPost(state: GameState, personId: string, deceased = false): CivicState {
  const person = state.civic.contacts.find(item => item.id === personId);
  if (!person || person.deceased) return state.civic;
  const post = postOf(person);
  const executive = post && (post.kind === 'ministro' || post.kind === 'director' || post.kind === 'asesor');
  const vacant = releasePledges(state.civic, personId);
  const civic = post && !executive ? fillVacancy(vacant, state.politics, person) : vacant;
  const cabinet = Object.fromEntries(Object.entries(civic.cabinet).map(([id, holder]) => [id, holder === personId ? '' : holder]));
  return { ...civic, cabinet,
    vacantPosts: executive ? { ...civic.vacantPosts, [post.postId]: post } : civic.vacantPosts,
    contacts: civic.contacts.map(item => item.id !== personId ? item : {
      ...item, postId: null, affiliationId: '', portfolioId: undefined, kind: item.familyRole ? 'familia' : 'reserva',
      role: item.familyRole ?? 'Sin cargo', previousPost: post ?? item.previousPost,
      formerMinister: item.kind === 'ministro' ? true : item.formerMinister,
      partyId: partyMembership(item), organizationIds: organizationMemberships(item, civic),
      ...(deceased ? { deceased: true, retiredOn: state.currentDate, custodyCaseId: undefined } : {}),
    }),
  };
}

export function canRestoreRepresentation(state: GameState, person: PoliticalContact) {
  const post = person.previousPost;
  return !person.formerMinister && !person.deceased && post?.kind === 'social' && !!organizationById(state.civic, post.affiliationId)
    && !state.civic.contacts.some(item => item.postId === post.postId && item.custodyCaseId);
}

export function restoreRepresentation(state: GameState, person: PoliticalContact): CivicState {
  if (!canRestoreRepresentation(state, person)) return state.civic;
  const post = person.previousPost!;
  return { ...state.civic, contacts: state.civic.contacts.map(item => {
    if (item.id === person.id) return { ...item, ...post, previousPost: undefined, retiredOn: undefined, publicReserveSince: undefined };
    if (item.postId !== post.postId) return item;
    return { ...item, postId: null, affiliationId: '', kind: 'reserva', role: 'Sin cargo', previousPost: post,
      partyId: partyMembership(item), organizationIds: organizationMemberships(item, state.civic), publicReserveSince: state.currentDate };
  }) };
}

/** Reconstruct unique office holders in saves made when a person could occupy two posts. */
export function migrateOffices(civic: CivicState, politics: PoliticalSystemState): CivicState {
  let next = civic;
  for (const [portfolio, id] of Object.entries(civic.cabinet)) {
    const person = next.contacts.find(c => c.id === id);
    if (!person || person.postId === `ministro-${portfolio}`) continue;
    const old = next.contacts.find(c => c.postId === `ministro-${portfolio}`);
    next = { ...next, cabinet: { ...next.cabinet, [portfolio]: old?.id ?? '' } };
    next = appointMinister(next, politics, id, portfolio, '');
    if (old) next = { ...next, contacts: next.contacts.map(c => c.id === old.id ? { ...c, modifiers: old.modifiers } : c) };
  }
  return next;
}

interface PersonnelReport {
  id: string;
  headline: string;
  summary: string;
  references: NewsReference[];
  editorial: NewsEditorialDetail;
}

export function advancePersonnel(state: GameState): { civic: CivicState; reports: PersonnelReport[] } {
  if (!state.currentDate.endsWith('-01')) return { civic: state.civic, reports: [] };
  const month = Number(state.currentDate.slice(5, 7));
  let civic = { ...state.civic, contacts: state.civic.contacts.map(c => !c.retiredOn && !c.deceased && randomDraw(state.civic.seed, c.id + '/cumple', 12) + 1 === month ? { ...c, age: c.age + 1 } : c) };
  const reports: PersonnelReport[] = [];
  const constitutionalHolders = new Set([state.constitution.playerPersonId, state.constitution.headOfState?.personId, currentGovernment(state)?.personId]);
  for (const person of civic.contacts) {
    if (person.deceased || person.retiredOn || person.foreignOffice || person.custodyCaseId) continue;
    if (constitutionalHolders.has(person.id)) continue;
    const roll = randomDraw(civic.seed, `salida/${person.id}/${state.currentDate}`, 10000);
    const mortality = person.age >= 90 ? 460 : person.age >= 78 ? 90 : person.age >= 65 ? 26 : 3;
    const publicFigure = !!person.publicProfile && !person.foreignOffice && person.kind==='personalidad';
    const retirement = person.age >= 65 && (person.postId || publicFigure) && person.kind !== 'familia' ? 135 : 0;
    const resignation = person.kind === 'ministro' && (state.leader.popularity < 40 || person.integrity > 75 && corruptionIndex(civic) > 45) ? 160 : 10;
    const reason = roll < mortality ? 'ha fallecido' : roll < mortality + retirement ? 'se ha jubilado'
      : person.postId && person.kind !== 'familia' && roll < mortality + retirement + resignation ? 'ha dimitido' : null;
    const membership = partyMembership(person);
    if (membership && person.kind !== 'parlamentario' && person.integrity >= 70 &&
      (corruptionIndex(civic) > 52 || membership === state.politics.rulingPartyId && state.leader.popularity < 25) &&
      randomDraw(civic.seed, `baja/${person.id}/${state.currentDate}`) < 15) {
      civic = { ...civic, contacts: civic.contacts.map(item => item.id === person.id ? { ...item, partyId: undefined } : item) };
    }
    if (!reason) continue;
    civic = leaveOffice(civic, state.politics, person.id, roll < mortality);
    if (reason !== 'ha dimitido') civic = { ...civic, contacts: civic.contacts.map(item => item.id === person.id
      ? { ...item, retiredOn: state.currentDate } : item) };
    const publicOffice = person.kind === 'ministro' || person.kind === 'parlamentario' || person.kind === 'social'
      || person.publicProfile?.categories.includes('jefes-estado');
    if ((!publicOffice || !person.postId) && !publicFigure) continue;
    const replacement = person.postId && civic.contacts.find(c => c.postId === person.postId);
    const references: NewsReference[] = [{ kind: 'person', id: person.id }];
    if (replacement) references.push({ kind: 'person', id: replacement.id });
    if (person.kind === 'parlamentario') references.push({ kind: 'party', id: person.affiliationId });
    if (person.kind === 'social') references.push({ kind: 'organization', id: person.affiliationId });
    if (person.portfolioId) references.push({ kind: 'ministry', id: person.portfolioId });
    if (person.nationId) references.push({ kind: 'nation', id: person.nationId });
    const headline = `${person.name} ${reason}`;
    reports.push({
      id: person.id, headline, summary: `${headline}.${replacement ? ` ${replacement.name} asume el cargo de ${person.role}.` : ''}`, references,
      editorial: {
        lead: replacement ? `${replacement.name} releva a ${person.name} en el cargo de ${person.role}.`
          : person.postId ? `Queda vacante el cargo de ${person.role}.`
            : `${person.name} ${reason === 'ha fallecido' ? 'era' : 'ha ejercido como'} ${person.role.toLocaleLowerCase('es')}.`,
        protagonistId: person.id,
      },
    });
  }
  return { civic, reports };
}
