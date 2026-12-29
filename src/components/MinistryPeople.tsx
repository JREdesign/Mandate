import { useId } from 'react';
import { isAvailablePerson } from '../game/appointments';
import type { GameState } from '../game/types';
import { ContactCard } from './ContactCard';
import { VacantPortrait } from './VacantPortrait';

type Props = {
  state: GameState;
  institutionalPosts: Readonly<Record<string, string>>;
  onMeet: (id: string) => void;
};

export function MinistryPeople({ state, institutionalPosts, onMeet }: Props) {
  const headingId = useId();

  return <section className="civic-panel ministry-people" aria-labelledby={headingId}>
    <h3 id={headingId}>Representantes institucionales</h3>
    <ul className="contact-card-grid">
      {Object.entries(institutionalPosts).map(([postId, role]) => {
        const person = state.civic.contacts.find(contact => contact.postId === postId && isAvailablePerson(contact));
        return <li key={postId}>
          {person ? <ContactCard state={state} contact={person} onMeet={onMeet} />
            : <div className="contact-row">
              <VacantPortrait className="contact-thumb" label={role} />
              <span className="contact-identity"><strong>{role}</strong><small>Vacante</small></span>
            </div>}
        </li>;
      })}
    </ul>
  </section>;
}
