import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, BookOpen, BriefcaseBusiness, Building2, CalendarDays, Church, Compass, Crown, Flag, Gem, Handshake, House, Landmark, Network, Palette, Search, Shield, Trophy, Users, Vote, Wallet } from 'lucide-react';
import { contactOrganization, contactRole } from '../game/characters';
import { ACTIVITY_BY_ID } from '../game/economy/activities';
import { commitmentsForOwner } from '../game/commitments';
import { formatCalendarDateShort } from '../game/calendar';
import { formatSpanishInteger } from '../game/concepts';
import { CIVIC_ISSUES, ISSUES } from '../game/issues';
import { ORGANIZATION_CATEGORIES as names, organizationById, organizationsFor } from '../game/organizations';
import { groupExplanation, relationshipExplanation } from '../game/opinions';
import { formatIndexScore, MOBILIZATION_LABELS } from '../game/publicOpinion';
import type { OrganizationCategory } from '../game/organizations';
import { PERSONALITY_CATEGORIES, PERSONALITY_CATEGORY_IDS, personalityCategories, personalityDirectoryContext, type PersonalityCategory } from '../game/personalities';
import { normalizeSearchText } from '../game/regions';
import type { GameState, NewsReference } from '../game/types';
import { ContactCard } from './ContactCard';
import { AffiliationLogo } from './AffiliationLogo';
import { RelatedCommitments } from './CommitmentsPanel';
import { Explain, ModifierRows } from './Explain';
import { organizationMemberships } from '../game/affiliations';
import { canRequestAppointmentWith, isAvailableInterlocutor, isAvailablePerson } from '../game/appointments';
import { appointmentIncompatibility } from '../game/personnel';
import { knownPersonalityStats } from '../game/personality';
import type { AppointmentTarget } from '../game/types';

const CATEGORY_ICONS: Record<PersonalityCategory, typeof Crown> = {
  'jefes-estado': Crown, organizaciones: Network, acreedores: Wallet, gobierno: Landmark, instituciones: Building2,
  'partido-gobierno': Flag, 'otros-partidos': Vote, sindicatos: Handshake, asociaciones: Users, militares: Shield,
  religiosos: Church, sectas: Compass, multimillonarios: Gem, 'directores-generales': BriefcaseBusiness,
  artistas: Palette, intelectuales: BookOpen, deportistas: Trophy, parientes: House,
};
const ORGANIZATION_TYPES: Partial<Record<PersonalityCategory, OrganizationCategory>> = {
  sindicatos: 'sindicato', asociaciones: 'asociacion', religiosos: 'religion', sectas: 'secta',
};

export interface PersonalitySelectionMode {
  label: string;
  target?: AppointmentTarget;
}

interface PersonalityDirectoryProps {
  state: GameState;
  organizationCategory?: OrganizationCategory;
  organizationId?: string;
  onMeet: (id: string) => void;
  onSchedule?: (id: string) => void;
  onProfile?: (id: string) => void;
  onReference?: (reference: NewsReference) => void;
  selection?: PersonalitySelectionMode;
}

export function PersonalityDirectory({ state, organizationCategory, organizationId, onMeet, onSchedule, onProfile, onReference, selection }: PersonalityDirectoryProps) {
  const [category, setCategory] = useState<PersonalityCategory>();
  const [focusedOrganization, setFocusedOrganization] = useState(organizationId);
  const [query, setQuery] = useState('');
  const organizationSearch = useRef('');
  const [showAll, setShowAll] = useState(false);
  const [sort, setSort] = useState(selection?.target ? 'competencia' : 'influencia');
  const normalizedQuery = normalizeSearchText(query);
  const target = selection?.target;
  const selecting = !!selection;
  const directory = useMemo(() => {
    const context = personalityDirectoryContext(state);
    return state.civic.contacts.filter(contact => (selecting ? isAvailableInterlocutor(state, contact) : isAvailablePerson(contact))
      && (!target || (!appointmentIncompatibility(state, contact, target.postId)
        && (!target.portfolioId || contact.portfolioId !== target.portfolioId)))).map(contact => ({
      contact, categories: personalityCategories(contact, context),
    }));
  }, [state, target, selecting]);
  const organization = focusedOrganization ? organizationById(state.civic, focusedOrganization) : undefined;
  const representative = organization && !selecting ? state.civic.contacts.find(person =>
    person.kind === 'social' && person.affiliationId === organization.id && isAvailablePerson(person)) : undefined;
  const sectorUnion = focusedOrganization ? state.civic.sectorUnions?.[focusedOrganization] : undefined;
  const mobilization = organization ? state.civic.organizations[organization.id]?.mobilization ?? 'calma' : undefined;
  const opinion = organization && groupExplanation(state, organization.id);
  const interests = organization ? CIVIC_ISSUES.filter(issue => Math.abs(organization.interests[issue] ?? 0) > 0)
    .sort((a, b) => Math.abs(organization.interests[b] ?? 0) - Math.abs(organization.interests[a] ?? 0)).slice(0, 3) : [];
  const activeOrganizationType = organizationCategory ?? (category ? ORGANIZATION_TYPES[category] : undefined);
  const browsingOrganizations = !organization && (!!activeOrganizationType || category === 'organizaciones');
  const browsingPeople = !!(showAll || category || organizationCategory || organization || normalizedQuery);
  const organizations = browsingOrganizations ? organizationsFor(state.civic).filter(group => {
    if (activeOrganizationType && activeOrganizationType !== group.category) return false;
    const chair = directory.find(({ contact }) => contact.kind === 'social' && contact.affiliationId === group.id)?.contact;
    return normalizeSearchText(group.name + ' ' + group.description + ' ' + (chair?.name ?? '')).includes(normalizedQuery);
  }).sort((a, b) => b.reach - a.reach) : [];
  const contacts = browsingPeople ? directory.filter(({ contact, categories }) => {
    if (contact.id === representative?.id) return false;
    const memberships = organizationMemberships(contact, state.civic);
    if (organization && !memberships.includes(organization.id)) return false;
    if (organizationCategory && !memberships.some(id => organizationById(state.civic, id)?.category === organizationCategory)) return false;
    if (category && !categories.includes(category)) return false;
    const countries = contact.foreignOffice?.offices.map(office => state.nations[office.nationId]?.name).join(' ')
      ?? state.nations[contact.nationId ?? '']?.name ?? '';
    const text = `${contact.name} ${contactRole(state.civic, contact)} ${contactOrganization(contact, state.politics, state.civic)} ${countries} ${memberships.map(id => organizationById(state.civic, id)?.name).join(' ')}`;
    return normalizeSearchText(text).includes(normalizedQuery);
  }).map(({ contact }) => ({
    contact, rank: sort === 'competencia' ? knownPersonalityStats(state, contact).competence ?? -1
      : sort === 'relacion' ? -relationshipExplanation(state, contact).value : contact.influence,
  })).sort((a, b) => b.rank - a.rank) : [];
  const caption = organization?.name ?? (organizationCategory ? names[organizationCategory] : category ? PERSONALITY_CATEGORIES[category] : showAll ? 'Todas las personalidades' : 'Resultados');
  return <section className="directory">
    <div className="directory-filters">{(organization || category || showAll) && <button className="directory-back" onClick={() => {
      if (!organization) setCategory(undefined);
      setFocusedOrganization(undefined); setShowAll(false); setQuery(organization ? organizationSearch.current : '');
    }}><ArrowLeft size={15} aria-hidden="true" /> {organizationCategory ? names[organizationCategory] : 'Categorías'}</button>}
      <label className="directory-search"><Search size={14} /><input aria-label="Buscar personaje u organización" placeholder="Nombre, cargo, país u organización" value={query} onChange={e => setQuery(e.target.value)} /></label>
      {selection && !browsingPeople && <button className="civic-link" type="button" onClick={() => setShowAll(true)}>Ver todas las personalidades</button>}
      {browsingPeople && !browsingOrganizations && <select aria-label="Ordenar personajes" className="civic-select" value={sort} onChange={e => setSort(e.target.value)}>
        {target && <option value="competencia">Competencia conocida</option>}
        <option value="influencia">Más influyentes</option><option value="relacion">Relación más difícil</option>
      </select>}
    </div>
    {!selection && !organization && !category && !normalizedQuery && <p className="civic-muted">
      {organizationCategory ? 'Consulte a quién representa cada colectivo y cómo se sitúa ante la gestión del Gobierno.'
        : 'Explore quiénes marcan la vida pública del país y consulte su trayectoria, su cargo y su organización.'}
    </p>}
    {!browsingPeople ? <div className="directory-categories">{PERSONALITY_CATEGORY_IDS.map(id => {
      const Icon = CATEGORY_ICONS[id];
      const count = directory.filter(person => person.categories.includes(id)).length;
      return <button key={id} type="button" className="directory-category" onClick={() => setCategory(id)}><Icon size={25} aria-hidden="true" /><strong>{PERSONALITY_CATEGORIES[id]}</strong><small>{count} {count === 1 ? 'persona' : 'personas'}</small></button>;
    })}</div> : browsingOrganizations ? <>
      <div className="directory-grid">
        {organizations.map(group => {
          const position = groupExplanation(state, group.id);
          const activity = state.civic.organizations[group.id]?.mobilization ?? 'calma';
          return <button key={group.id} type="button" className="organization-directory-entry" onClick={() => {
            organizationSearch.current = query;
            setFocusedOrganization(group.id);
            setQuery('');
          }}>
            <AffiliationLogo {...group} /><span><strong>{group.name}</strong><small>{group.description}</small>
              <small><Explain title={`Valoración de ${group.name}`} focusable={false}
                content={<ModifierRows modifiers={position.modifiers} direction="higher-is-better" />}>
                Valoración {formatIndexScore(position.value, 1)}/100
              </Explain>{' · '}{MOBILIZATION_LABELS[activity]}</small></span>
          </button>;
        })}
      </div>
      {organizations.length === 0 && <p className="civic-muted">Ninguna organización coincide con la búsqueda.</p>}
    </> : <>
      {organization && <div className="organization-directory-entry">
        <AffiliationLogo {...organization} /><span><strong>{organization.name}</strong><small>{organization.description}</small></span>
        {opinion && <Explain title={`Valoración de ${organization.name}`} content={<>
          <span className="tooltip-copy">Valoración institucional sobre 100 en el contexto político y económico actual. Se comparte entre los representantes de la organización.</span>
          <ModifierRows modifiers={opinion.modifiers} direction="higher-is-better" onReference={onReference} />
        </>}><strong>{formatIndexScore(opinion.value, 1)}/100</strong></Explain>}
      </div>}
      {organization && !selecting && <>
        <section className="civic-panel my-2" aria-label="Actividad del colectivo">
          <h3>Actividad del colectivo</h3>
          {mobilization && <p className="civic-muted">{mobilization === 'calma'
            ? 'El colectivo se encuentra en calma.'
            : mobilization === 'huelga' ? 'El colectivo mantiene una huelga.' : 'El colectivo está movilizado en protesta.'}</p>}
          {interests.length > 0 && <div className="mt-2">
            <p className="text-sm">Asuntos que más le interesan</p>
            <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
              {interests.map(issue => <li key={issue}>{onReference
                ? <button type="button" className="civic-link" onClick={() => onReference({ kind: 'issue', id: issue })}>{ISSUES[issue]}</button>
                : ISSUES[issue]}</li>)}
            </ul>
          </div>}
        </section>
        <section className="civic-panel my-2" aria-label="Representante">
          <h3>Representante</h3>
          {representative ? <>
            <ContactCard state={state} contact={representative} onMeet={onMeet} />
            {onSchedule && canRequestAppointmentWith(state, representative) && <button className="civic-action mt-2 inline-flex items-center gap-1" type="button"
              onClick={() => onSchedule(representative.id)}><CalendarDays size={15} aria-hidden="true" />Solicitar reunión</button>}
          </> : <p className="civic-muted">Por ahora, la organización no tiene un representante disponible para una consulta.</p>}
        </section>
        <RelatedCommitments state={state} rows={commitmentsForOwner(state, { kind: 'organization', id: organization.id })} onReference={onReference} showEmpty />
      </>}
      {sectorUnion && <section className="civic-panel my-2"><h3>Actividad representada</h3>
        <button type="button" className="civic-link" onClick={() => onReference?.({ kind: 'economic-activity', id: sectorUnion.activityId })}>{ACTIVITY_BY_ID[sectorUnion.activityId].name}</button>
        <p className="civic-muted">Se estima que el sindicato reúne a {formatSpanishInteger(sectorUnion.members * 1_000_000)} afiliados. Su alcance es de {Math.round(sectorUnion.reach)} sobre 100.</p>
        <details><summary className="cursor-pointer text-sm">Historial sindical</summary><ul className="divide-y divide-mandate-border/60">
          {[...sectorUnion.history].reverse().map((entry, index) => <li key={entry.date + '-' + index} className="py-1 text-sm">
            {formatCalendarDateShort(entry.date)} · {entry.label}</li>)}</ul></details>
      </section>}
      {(!organization || !!contacts.length || !!normalizedQuery || selecting) && <div className="directory-caption">
        <span>{organization && !selecting ? 'Otros miembros' : caption} · {contacts.length}</span><span>Relación con el Presidente</span>
      </div>}
      <div className="directory-grid">{contacts.map(({ contact }) => {
        const stats = target && knownPersonalityStats(state, contact);
        const notes = stats && [stats.competence !== null && `Competencia ${stats.competence}/100`,
          stats.integrity !== null && `Integridad ${stats.integrity}/100`].filter(Boolean).join(' · ');
        return <ContactCard key={contact.id} state={state} contact={contact} onMeet={onMeet}
          onProfile={onProfile} selecting={selecting} note={notes || undefined} />;
      })}</div>
      {!contacts.length && (!organization || !!normalizedQuery || selecting) && <p className="civic-muted">Ningún personaje coincide con la búsqueda.</p>}</>}
  </section>;
}
