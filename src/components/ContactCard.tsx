import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { axisLabel } from '../game/civicData';
import { organizationById } from '../game/organizations';
import { contactOrganization, contactRole, PLAYER_CHARACTER_NOTE } from '../game/characters';
import { groupExplanation, relationshipExplanation } from '../game/opinions';
import type { GameState, PoliticalContact } from '../game/types';
import { ContactPortrait } from './ContactPortrait';
import { AffiliationLogo } from './AffiliationLogo';
import { Explain, ModifierRows } from './Explain';
import { institutionalOfficeTitle } from '../game/constitution/transitions';
import { ORGANIZATION_STATUS_LABELS, organizationStatus } from '../game/constitution/rules';

export function ContactCard({ state, contact, note, onMeet, organizationFirst, selecting, roleLabel }: {
  state: GameState; contact: PoliticalContact; note?: ReactNode; onMeet: (id: string) => void; organizationFirst?: boolean; selecting?: boolean; roleLabel?: string;
}) {
  const isPlayer = contact.id === state.constitution.playerPersonId;
  const opinion = isPlayer ? undefined : relationshipExplanation(state, contact);
  const { axis, charisma } = isPlayer ? state.civic.president : contact;
  const detail = isPlayer ? PLAYER_CHARACTER_NOTE : note;
  const organization = contact.kind === 'social' ? organizationById(state.civic, contact.affiliationId) : undefined;
  const groupOpinion = organization && groupExplanation(state, organization.id);
  const affiliation = contactOrganization(contact, state.politics, state.civic);
  const role = roleLabel ?? institutionalOfficeTitle(state, contact) ?? contactRole(state.civic, contact);
  const legalStatus = organization && organizationStatus(state.constitution.provisions, organization.category);
  const info = <>
    <span className="tooltip-copy">{role}{contact.foreignOffice ? ` · ${state.nations[contact.nationId ?? '']?.name ?? ''}`
      : <> · {contact.age} años<br />{axisLabel(axis)} · {contact.faith}<br />Carisma {charisma} · Influencia {contact.influence}</>}</span>
    {opinion && <><span className="tooltip-subtitle">Relación con {state.leader.name} · {opinion.value}/100</span>
      <ModifierRows modifiers={opinion.modifiers} /></>}
  </>;
  return <div className="contact-row">
    <Explain title={contact.name} content={info}>
      <button type="button" className="contact-open" onClick={() => onMeet(contact.id)} aria-label={`${selecting ? 'Seleccionar a' : 'Abrir ficha de'} ${organizationFirst && organization ? organization.name : contact.name}`}>
        <span className="contact-thumb">{organizationFirst && organization ? <AffiliationLogo {...organization} /> : <ContactPortrait person={contact} state={state} />}</span>
        <span className="contact-identity"><strong>{organizationFirst && organization ? organization.name : contact.name}</strong>
          <small>{organizationFirst && organization ? contact.name : role}{contact.foreignOffice && ` · ${state.nations[contact.nationId ?? '']?.name ?? ''}`}
            {contact.kind === 'parlamentario' && ` · ${affiliation}`}</small></span>
        <ChevronRight className="contact-arrow" size={14} aria-hidden="true" />
      </button>
    </Explain>
    {opinion && <Explain title={`Relación de ${contact.name} contigo`} content={<ModifierRows modifiers={opinion.modifiers} />}>
      <span className={`relation-value ${opinion.value >= 60 ? 'opinion-good' : opinion.value < 40 ? 'opinion-bad' : ''}`}>{Math.round(opinion.value)}</span>
    </Explain>}
    {(detail || legalStatus && legalStatus !== 'libre') && <small className="contact-note">{detail}{detail && legalStatus && legalStatus !== 'libre' && ' · '}
      {legalStatus && legalStatus !== 'libre' && ORGANIZATION_STATUS_LABELS[legalStatus]}</small>}
    {organization && groupOpinion && <Explain title={organization.name} content={<>
      <span className="tooltip-copy">{organization.description}<br />Implantación o audiencia de escenario {organization.members.toLocaleString('es-ES')} M · Alcance {organization.reach}/100</span>
      <span className="tooltip-subtitle">Opinión de la organización · {groupOpinion.value}/100</span>
      <ModifierRows modifiers={groupOpinion.modifiers} />
    </>}><span className="organization-name">{organization.name}</span></Explain>}
  </div>;
}
