import { ArrowDown } from 'lucide-react';
import { organizationMemberships, partyMembership } from '../game/affiliations';
import { partyRecognized } from '../game/constitution/rules';
import { GROUP_BY_ID } from '../game/organizations';
import { activeDefeatModifiers } from '../game/parliamentaryDefeats';
import type { GameState, PoliticalContact } from '../game/types';
import { AffiliationLogo } from './AffiliationLogo';
import { Explain, ModifierRows } from './Explain';
import { CharacterPortrait } from './LeaderBadgeCard';

export function ContactPortrait({ person, state }: { person: PoliticalContact; state: GameState }) {
  const party = state.politics.parties.find(item => item.id === partyMembership(person));
  const groups = organizationMemberships(person).slice(0, party ? 1 : 2);
  const setbacks = activeDefeatModifiers(person, state.currentDate).filter(modifier => modifier.value < 0);
  return <span className="contact-portrait">
    <CharacterPortrait person={person} />
    {setbacks.length > 0 && <span className="portrait-setback"><Explain title="Pérdida de confianza por derrota parlamentaria" compact focusable={false}
      content={<ModifierRows modifiers={setbacks} />}>
      <span className="portrait-setback-icon" role="img" aria-label="Pérdida de confianza por derrota parlamentaria"><ArrowDown size={12} aria-hidden="true" /></span>
    </Explain></span>}
    {(party || groups.length > 0) && <span className="portrait-affiliations">
      {party && <AffiliationLogo {...party} initials={party.acronym} prohibited={!partyRecognized(state.constitution, party.id)} />}
      {groups.map(id => <AffiliationLogo key={id} {...GROUP_BY_ID[id]} />)}
    </span>}
  </span>;
}
