import { useState } from 'react';
import { Archive, ArrowLeft, BriefcaseBusiness, Church, Compass, Factory, Handshake, House, Landmark, Network, Newspaper, Search, Vote } from 'lucide-react';
import { contactOrganization, contactRole } from '../game/characters';
import { GROUP_BY_ID, ORGANIZATION_CATEGORIES as names } from '../game/civicData';
import { relationshipExplanation } from '../game/opinions';
import type { OrganizationCategory } from '../game/organizations';
import { normalizeSearchText } from '../game/regions';
import type { GameState } from '../game/types';
import { ContactCard } from './ContactCard';

const categories = [
  ['sindicato', names.sindicato, Handshake], ['patronal', names.patronal, Factory],
  ['asociacion', names.asociacion, Network], ['medio', names.medio, Newspaper],
  ['religion', names.religion, Church], ['secta', names.secta, Compass],
  ['parlamentario', 'Grupos políticos', Vote], ['ministro', 'Gobierno', Landmark], ['familia', 'Familia y allegados', House],
  ['asesor', 'Asesores', BriefcaseBusiness], ['reserva', 'Antiguos cargos', Archive],
] as const;

interface PersonalityDirectoryProps {
  state: GameState;
  organizationCategory?: OrganizationCategory;
  onMeet: (id: string) => void;
}

export function PersonalityDirectory({ state, organizationCategory, onMeet }: PersonalityDirectoryProps) {
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('influencia');
  const groups = categories.map(([id, label, Icon]) => ({ id, label, Icon, people: state.civic.contacts.filter(c =>
    id === 'familia' ? !!c.familyRole : (c.kind === 'social' ? GROUP_BY_ID[c.affiliationId]?.category : c.kind) === id) }));
  const selected = groups.find(g => g.id === (organizationCategory ?? category));
  const normalizedQuery = normalizeSearchText(query);
  const browsingPeople = !!selected || !!normalizedQuery;
  const contacts = (selected?.people ?? state.civic.contacts).filter(c =>
    normalizeSearchText(`${c.name} ${contactRole(state.civic, c)} ${contactOrganization(c, state.politics)}`).includes(normalizedQuery)
  ).sort((a, b) => sort === 'relacion' ? relationshipExplanation(state, a).value - relationshipExplanation(state, b).value : b.influence - a.influence);
  return <section className="directory">
    <div className="directory-filters">{selected && !organizationCategory && <button className="directory-back" onClick={() => { setCategory(''); setQuery(''); }}><ArrowLeft size={15} /> Categorías</button>}
      <label className="directory-search"><Search size={14} /><input aria-label="Buscar personaje u organización" placeholder="Nombre u organización" value={query} onChange={e => setQuery(e.target.value)} /></label>
      {browsingPeople && <select aria-label="Ordenar personajes" className="civic-select" value={sort} onChange={e => setSort(e.target.value)}><option value="influencia">Más influyentes</option><option value="relacion">Relación más difícil</option></select>}
    </div>
    {!browsingPeople ? <div className="directory-categories">{groups.filter(g => g.id !== 'reserva' || g.people.length).map(({ id, label, Icon, people }) =>
      <button key={id} type="button" className="directory-category" onClick={() => setCategory(id)}><Icon size={25} aria-hidden="true" /><strong>{label}</strong><small>{people.length} {people.length === 1 ? 'persona' : 'personas'}</small></button>
    )}</div> : <><div className="directory-caption"><span>{selected?.label ?? 'Resultados'} · {contacts.length}</span><span>Relación con el Presidente</span></div>
      <div className="directory-grid">{contacts.map(c => <ContactCard key={c.id} state={state} contact={c} onMeet={onMeet} />)}</div>
      {!contacts.length && <p className="civic-muted">Ningún personaje coincide con la búsqueda.</p>}</>}
  </section>;
}
