import { ArrowDown } from 'lucide-react';
import { organizationMemberships, partyMembership } from '../game/affiliations';
import { institutionalGender } from '../game/constitution/profiles';
import { partyRecognized } from '../game/constitution/rules';
import { organizationById } from '../game/organizations';
import { companyIdFromPost, ownershipLabel } from '../game/enterprises/queries';
import { ACTIVITY_BY_ID } from '../game/economy/activities';
import { activeDefeatModifiers } from '../game/parliamentaryDefeats';
import type { GameState, PoliticalContact } from '../game/types';
import { AffiliationLogo } from './AffiliationLogo';
import { Explain, ModifierRows } from './Explain';
import { CharacterPortrait } from './LeaderBadgeCard';
import type { ReactNode } from 'react';

export const consultPersonality = 'Consultar ficha de personalidad';

export function PersonalityPortraitButton({ person, state, onOpen, className = '', children }: {
  person: PoliticalContact; state: GameState; onOpen: (id: string) => void; className?: string; children?: ReactNode;
}) {
  return <button type="button" className={`personality-portrait-button ${className}`} aria-label={`Abrir ficha de ${person.name}`}
    title={consultPersonality} onClick={() => onOpen(person.id)}>
    <ContactPortrait person={person} state={state} />{children}
  </button>;
}

export function ContactPortrait({ person, state }: { person: PoliticalContact; state: GameState }) {
  const party = state.politics.parties.find(item => item.id === partyMembership(person));
  const companyId = companyIdFromPost(person.postId);
  const company = companyId ? state.enterprises?.companies[companyId] : undefined;
  const groups = organizationMemberships(person, state.civic).slice(0, party || company ? 1 : 2);
  const setbacks = activeDefeatModifiers(person, state.currentDate, state).filter(modifier => modifier.value < 0);
  return <span className="contact-portrait">
    <CharacterPortrait person={{ ...person, gender: institutionalGender(state.playerNationId, person) }} />
    {setbacks.length > 0 && <span className="portrait-setback"><Explain title="Pérdida de confianza por derrota parlamentaria" compact focusable={false}
      content={<ModifierRows modifiers={setbacks} />}>
      <span className="portrait-setback-icon" role="img" aria-label="Pérdida de confianza por derrota parlamentaria"><ArrowDown size={12} aria-hidden="true" /></span>
    </Explain></span>}
    {(party || company || groups.length > 0) && <span className="portrait-affiliations">
      {party && <AffiliationLogo {...party} initials={party.acronym} prohibited={!partyRecognized(state.constitution, party.id)} />}
      {company && <AffiliationLogo name={company.name} initials={company.mark} color="#9b6bd3" kind={ACTIVITY_BY_ID[company.activityId].name}
        description={ownershipLabel(company) + ' · ' + company.headquarters.locality} />}
      {groups.map(id => <AffiliationLogo key={id} {...organizationById(state.civic, id)!} />)}
    </span>}
  </span>;
}
