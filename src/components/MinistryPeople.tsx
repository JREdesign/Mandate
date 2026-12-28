import { useId } from 'react';
import { isAvailablePerson } from '../game/appointments';
import { canExerciseExecutive } from '../game/constitution/rules';
import { directorPostId, MINISTRY_PROFILES } from '../game/ministrySections';
import { ministryResponsibility } from '../game/ministryResponsibilities';
import type { MinistryId } from '../game/ministries';
import type { AppointmentTarget, GameState } from '../game/types';
import { ContactCard } from './ContactCard';
import { MinistryResponsibilityReading } from './MinistryResponsibilityReading';
import { VacantPortrait } from './VacantPortrait';

type Props = {
  state: GameState;
  ministry: MinistryId;
  institutionalPosts?: Readonly<Record<string, string>>;
  onMeet: (id: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void;
};

export function MinistryPeople({ state, ministry, institutionalPosts = {}, onMeet, onPickCandidate }: Props) {
  const headingId = useId();
  const canAppoint = canExerciseExecutive(state);
  const posts = [
    ...Object.entries(institutionalPosts).map(([postId, role]) => ({ postId, role, executiveAppointment: false })),
    ...MINISTRY_PROFILES[ministry].sections.map(section => ({
      postId: directorPostId(ministry, section.id),
      role: `Dirección · ${section.name}`,
      executiveAppointment: true,
    })),
  ];

  return <section className="civic-panel ministry-people" aria-labelledby={headingId}>
    <h3 id={headingId}>Responsables y otras personalidades vinculadas</h3>
    <ul className="contact-card-grid">
      {posts.map(({ postId, role, executiveAppointment }) => {
        const responsibility = ministry === 'exteriores' && ministryResponsibility(state, postId);
        const person = responsibility ? responsibility.person : state.civic.contacts.find(contact => contact.postId === postId && isAvailablePerson(contact));
        const vacancy = executiveAppointment && canAppoint && state.civic.vacantPosts[postId];
        const reading = responsibility && <MinistryResponsibilityReading state={state} postId={postId} />;
        return <li key={postId}>
          {person ? <ContactCard state={state} contact={person} onMeet={onMeet}
            note={responsibility && <>{responsibility.status === 'no-disponible' && <strong>No disponible para ejercer el cargo. </strong>}{reading}</>} />
            : <div className="contact-row">
              <VacantPortrait className="contact-thumb" label={`Buscar candidato para ${role}`}
                onSelect={vacancy ? () => onPickCandidate({ postId }) : undefined} />
              <span className="contact-identity"><strong>{role}</strong><small>Vacante</small></span>
              {reading && <small className="contact-note">{reading}</small>}
            </div>}
        </li>;
      })}
    </ul>
  </section>;
}
