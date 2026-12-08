import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { axisLabel, GROUP_BY_ID } from '../game/civicData';
import { contactOrganization, contactRole } from '../game/characters';
import { groupExplanation, relationshipExplanation } from '../game/opinions';
import type { GameState, PoliticalContact } from '../game/types';
import { CharacterPortrait } from './LeaderBadgeCard';
import { Explain, ModifierRows } from './Explain';

export function ContactCard({ state, contact, note, onMeet }: { state: GameState; contact: PoliticalContact; note?: ReactNode; onMeet: (id: string) => void }) {
  const opinion = relationshipExplanation(state, contact);
  const organization = GROUP_BY_ID[contact.affiliationId];
  const groupOpinion = organization && groupExplanation(state, organization.id);
  const affiliation = contactOrganization(contact, state.politics);
  const role = contactRole(state.civic, contact);
  const info = <>
    <span className="tooltip-copy">{role} · {contact.age} años<br />{axisLabel(contact.axis)} · {contact.faith}<br />Carisma {contact.charisma} · Influencia {contact.influence}</span>
    <span className="tooltip-subtitle">Relación con {state.leader.name} · {opinion.value}/100</span>
    <ModifierRows modifiers={opinion.modifiers} />
  </>;
  return <div className="contact-row">
    <Explain title={contact.name} content={info}>
      <button type="button" className="contact-open" onClick={() => onMeet(contact.id)} aria-label={`Recibir a ${contact.name}, ${contactOrganization(contact, state.politics)}`}>
        <span className="contact-thumb"><CharacterPortrait person={contact} /></span>
        <span className="contact-identity"><strong>{contact.name}</strong><small>{role}{contact.kind === 'parlamentario' && ` · ${affiliation}`}</small></span>
      </button>
    </Explain>
    <Explain title={`Relación de ${contact.name} contigo`} content={<ModifierRows modifiers={opinion.modifiers} />}>
      <span className={`relation-value ${opinion.value >= 60 ? 'opinion-good' : opinion.value < 40 ? 'opinion-bad' : ''}`}>{Math.round(opinion.value)}</span>
    </Explain>
    <button type="button" className="contact-arrow" onClick={() => onMeet(contact.id)} aria-label={`Abrir ficha de ${contact.name}`}><ChevronRight size={14} /></button>
    {note && <small className="contact-note">{note}</small>}
    {organization && <Explain title={organization.name} content={<>
      <span className="tooltip-copy">{organization.description}<br />Implantación o audiencia de escenario {organization.members.toLocaleString('es-ES')} M · Alcance {organization.reach}/100</span>
      <span className="tooltip-subtitle">Opinión de la organización · {groupOpinion.value}/100</span>
      <ModifierRows modifiers={groupOpinion.modifiers} />
    </>}><span className="organization-name">{organization.name}</span></Explain>}
  </div>;
}
