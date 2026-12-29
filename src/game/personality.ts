import { organizationMemberships, partyMembership } from './affiliations';
import { contactRole } from './characters';
import { currentGovernment } from './constitution/rules';
import { institutionalOfficeTitle } from './constitution/transitions';
import { companyIdFromPost } from './enterprises/queries';
import { creditors, representedCreditor } from './finance/credit';
import { formatCalendarDateShort } from './calendar';
import { organizationById } from './organizations';
import { professionalAssessmentDate } from './professionalService';
import { personalDoctor } from './wellbeing/model';
import type { GameState, NewsReference, PoliticalContact } from './types';

export function knownPersonalityStats(state: GameState, person: PoliticalContact) {
  const own = state.constitution.playerPersonId === person.id;
  const cabinet = !!person.portfolioId && state.civic.cabinet[person.portfolioId] === person.id;
  const dossier = state.civic.dossiers[person.id]?.status === 'completo';
  return {
    charisma: own ? state.civic.president.charisma : person.charisma,
    influence: person.influence,
    competence: own || cabinet || professionalAssessmentDate(state, person.id)
      || person.postId === 'asesor-medico' && personalDoctor(state)?.id === person.id ? person.competence : null,
    integrity: own || cabinet || dossier ? person.integrity : null,
    ambition: own || dossier ? person.ambition : null,
    greed: own ? person.wellbeing?.greed ?? null : null,
  };
}

export function personalityOffice(state: GameState, person: PoliticalContact) {
  const title = institutionalOfficeTitle(state, person);
  return title && (title !== 'Anterior titular' || !person.postId) ? title : contactRole(state.civic, person);
}

/** Use the guest's current office, even when the booking predates a change of office. */
export function meetingGuestOffice(state: GameState, person: PoliticalContact) {
  const foreign = person.postId && person.foreignOffice && !person.retiredOn && !person.deceased
    ? person.foreignOffice.offices.find(office => office.nationId === person.nationId) ?? person.foreignOffice.offices[0] : undefined;
  const foreignRole = foreign && [...new Set([foreign.headOfState, foreign.headOfGovernment].filter(Boolean))].join(' · ');
  const role = foreignRole || personalityOffice(state, person);
  const companyId = companyIdFromPost(person.postId);
  const affiliation = foreign ? state.nations[foreign.nationId]?.name
    : person.kind === 'social' ? organizationById(state.civic, person.affiliationId)?.name
      : person.kind === 'parlamentario' ? state.politics.parties.find(party => party.id === person.affiliationId)?.name
        : companyId ? state.enterprises?.companies[companyId]?.name : undefined;
  return { role, affiliation: affiliation && !role.toLocaleLowerCase('es').includes(affiliation.toLocaleLowerCase('es')) ? affiliation : undefined };
}

type LinkKind = 'party' | 'organization' | 'company' | 'institution' | 'personal';
interface PersonalityLink {
  id: string;
  kind: LinkKind;
  name: string;
  role: string;
  reference?: NewsReference;
}

export function personalityLinks(state: GameState, person: PoliticalContact): PersonalityLink[] {
  const party = state.politics.parties.find(row => row.id === partyMembership(person));
  const companyId = companyIdFromPost(person.postId);
  const company = companyId ? state.enterprises?.companies[companyId] : undefined;
  const creditor = representedCreditor(state, person.id);
  const office = personalityOffice(state, person);
  const links: PersonalityLink[] = organizationMemberships(person, state.civic).flatMap(id => {
    const org = organizationById(state.civic, id);
    if (!org) return [];
    return [{ id, kind: 'organization', name: org.name, role: person.kind === 'social' && person.affiliationId === id ? 'Representación' : 'Afiliación',
      reference: { kind: 'organization', id } }];
  });
  if (party) links.push({ id: party.id, kind: 'party', name: party.name,
    role: person.kind === 'parlamentario' ? 'Grupo parlamentario' : 'Afiliación política', reference: { kind: 'party', id: party.id } });
  if (company) links.push({ id: company.id, kind: 'company', name: company.name, role: 'Dirección', reference: { kind: 'company', id: company.id } });
  if (creditor) links.push({ id: creditor, kind: 'institution', name: creditors[creditor].name, role: 'Representación financiera' });
  if (person.postId && person.portfolioId) links.push({ id: person.portfolioId, kind: 'institution', name: office, role: 'Cargo en el Gobierno',
    reference: { kind: 'ministry', id: person.portfolioId } });
  else if (person.postId && person.kind === 'director') links.push({ id: person.affiliationId, kind: 'institution', name: office,
    role: 'Cargo institucional', reference: { kind: 'ministry', id: person.affiliationId } });
  else if (!company && !creditor && !person.foreignOffice && person.postId && !['social', 'familia', 'parlamentario'].includes(person.kind))
    links.push({ id: person.postId, kind: 'institution', name: office, role: 'Responsabilidad actual' });
  for (const foreign of person.foreignOffice?.offices ?? []) {
    const nation = state.nations[foreign.nationId];
    if (nation) links.push({ id: nation.id, kind: 'institution', name: nation.name,
      role: [foreign.headOfState, foreign.headOfGovernment].filter(Boolean).join(' · '), reference: { kind: 'nation', id: nation.id } });
  }
  if (person.familyRole) links.push({ id: 'entorno', kind: 'personal', name: person.familyRole, role: 'Entorno cercano' });
  return links;
}

type CareerEntry = { id: string; label: string; context?: string; start?: string; end?: string; current?: boolean };

/** Project actual office, handover and constitutional records. Unknown dates remain undefined. */
export function personalityCareer(state: GameState, person: PoliticalContact): CareerEntry[] {
  const { governmentTerms, headOfState, pastHeadsOfState } = state.constitution;
  const government = currentGovernment(state);
  const currentHead = headOfState?.personId === person.id;
  const currentExecutive = government?.personId === person.id;
  const rows: CareerEntry[] = [
    ...governmentTerms.filter(row => row.personId === person.id).map(row => ({
      id: 'government/' + row.since, label: row.interim ? 'Jefatura del Gobierno en funciones' : 'Jefatura del Gobierno',
      start: row.since, end: row.endedOn, current: !row.endedOn && currentExecutive,
    })),
    ...pastHeadsOfState.filter(row => row.personId === person.id).map(row => ({
      id: 'state/' + row.since, label: 'Jefatura del Estado', start: row.since, end: row.endedOn,
    })),
  ];
  if (currentHead) rows.push({ id: 'current-head', label: 'Jefatura del Estado', start: headOfState.since, current: true });
  for (const recorded of person.foreignOffice?.offices ?? []) {
    const labels = new Set([recorded.headOfState, recorded.headOfGovernment]);
    for (const label of labels) if (label) rows.push({ id: recorded.nationId + '/' + label, label,
      context: [state.nations[recorded.nationId]?.name, person.foreignOffice && `Consta a ${formatCalendarDateShort(person.foreignOffice.asOf)}`]
        .filter(Boolean).join(' · '), current: true });
  }
  if (!person.foreignOffice && person.kind !== 'familia' && !currentExecutive && !currentHead && person.postId && !person.retiredOn && !person.deceased) {
    const latest = state.civic.interlocution?.negotiations?.filter(row => row.personId === person.id)
      .flatMap(row => row.agreements).filter(agreement => agreement.terms.offered.some(term =>
        term.kind === 'appointment' && term.postId === person.postId)
        && (!person.dismissal || agreement.date > person.dismissal.date)).at(-1);
    rows.push({ id: 'current-office', label: personalityOffice(state, person), start: latest?.date, current: true });
  }
  if (person.previousPost && person.previousPost.kind !== 'familia' && person.previousPost.postId !== person.postId)
    rows.push({ id: 'former', label: person.previousPost.role, context: 'Cargo anterior' });
  if (person.dismissal) rows.push({ id: 'dismissal', label: 'Cese de su cargo', end: person.dismissal.date });
  if (person.retiredOn) rows.push({ id: 'retirement', label: 'Retirada', end: person.retiredOn });
  rows.sort((a, b) => Number(!!b.current) - Number(!!a.current) || (b.end ?? b.start ?? '').localeCompare(a.end ?? a.start ?? ''));
  if (person.profession && person.profession !== personalityOffice(state, person) && !rows.some(row => row.label === person.profession))
    rows.push({ id: 'profession', label: person.profession, context: 'Profesión' });
  return rows;
}
