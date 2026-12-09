import { organizationMemberships, partyMembership } from '../game/affiliations';
import { GROUP_BY_ID } from '../game/organizations';
import type { GameState, PoliticalContact } from '../game/types';
import { AffiliationLogo } from './AffiliationLogo';
import { CharacterPortrait } from './LeaderBadgeCard';

export function ContactPortrait({ person, state }: { person: PoliticalContact; state: GameState }) {
  const party = state.politics.parties.find(item => item.id === partyMembership(person));
  const groups = organizationMemberships(person).slice(0, party ? 1 : 2);
  return <span className="contact-portrait">
    <CharacterPortrait person={person} />
    {(party || groups.length > 0) && <span className="portrait-affiliations">
      {party && <AffiliationLogo {...party} initials={party.acronym} />}
      {groups.map(id => <AffiliationLogo key={id} {...GROUP_BY_ID[id]} />)}
    </span>}
  </span>;
}
