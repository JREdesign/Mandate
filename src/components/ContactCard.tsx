import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { axisLabel } from '../game/civicData';
import { organizationById } from '../game/organizations';
import { contactOrganization, contactRole, PLAYER_CHARACTER_NOTE } from '../game/characters';
import { relationshipExplanation } from '../game/opinions';
import { relationshipOwner } from '../game/relationships';
import type { GameState, PoliticalContact } from '../game/types';
import { ContactPortrait, consultPersonality, PersonalityPortraitButton } from './ContactPortrait';
import { Explain, ModifierRows } from './Explain';
import { RelationshipValue, relationshipPercent } from './RelationshipValue';
import { institutionalOfficeTitle } from '../game/constitution/transitions';
import { ORGANIZATION_STATUS_LABELS, organizationStatus } from '../game/constitution/rules';

export function ContactCard({ state, contact, note, onMeet, onProfile, organizationFirst, selecting, selected, roleLabel }: {
  state: GameState; contact: PoliticalContact; note?: ReactNode; onMeet: (id: string) => void; onProfile?: (id: string) => void;
  organizationFirst?: boolean; selecting?: boolean; selected?: boolean; roleLabel?: string;
}) {
  const isPlayer = contact.id === state.constitution.playerPersonId;
  const opinion = isPlayer ? undefined : relationshipExplanation(state, contact);
  const { axis, charisma } = isPlayer ? state.civic.president : contact;
  const detail = isPlayer ? PLAYER_CHARACTER_NOTE : note;
  const organization = contact.kind === 'social' ? organizationById(state.civic, contact.affiliationId) : undefined;
  const affiliation = contactOrganization(contact, state.politics, state.civic);
  const owner = relationshipOwner(state.civic, contact);
  const relationLabel = owner.kind === 'organization' ? `Apoyo de ${organization?.name ?? affiliation}`
    : owner.kind === 'party' ? `Relación de ${affiliation} con la Presidencia`
      : owner.kind === 'person' ? `Relación con ${contact.name}` : `Relación con la entidad que representa ${contact.name}`;
  const role = roleLabel ?? institutionalOfficeTitle(state, contact) ?? contactRole(state.civic, contact);
  const legalStatus = organization && organizationStatus(state.constitution.provisions, organization.category);
  const info = <>
    <span className="tooltip-copy">{role}{contact.foreignOffice ? ` · ${state.nations[contact.nationId ?? '']?.name ?? ''}`
      : <> · {contact.age} años<br />{axisLabel(axis)} · {contact.faith}<br />Carisma {charisma} · Influencia {contact.influence}</>}</span>
    {opinion && <><span className="tooltip-subtitle">{relationLabel} · {relationshipPercent(opinion.value)}</span>
      <ModifierRows modifiers={opinion.modifiers} /></>}
  </>;
  return <div className="contact-row">
    <div className="contact-card-access">
      {selecting && onProfile && <PersonalityPortraitButton className="contact-thumb" state={state} person={contact} onOpen={onProfile} />}
      <Explain title={contact.name} content={info} focusable={false}>
        <button type="button" className="contact-open" aria-pressed={selected} onClick={() => onMeet(contact.id)} title={selecting ? undefined : consultPersonality}
          aria-label={`${selecting ? 'Seleccionar a' : 'Abrir ficha de'} ${organizationFirst && organization ? organization.name : contact.name}`}>
          {(!selecting || !onProfile) && <span className="contact-thumb"><ContactPortrait person={contact} state={state} /></span>}
          <span className="contact-identity"><strong>{organizationFirst && organization ? organization.name : contact.name}</strong>
            <small>{organizationFirst && organization ? contact.name : role}{contact.foreignOffice && ` · ${state.nations[contact.nationId ?? '']?.name ?? ''}`}
              {contact.kind === 'parlamentario' && ` · ${affiliation}`}</small></span>
          <ChevronRight className="contact-arrow" size={14} aria-hidden="true" />
        </button>
      </Explain>
    </div>
    {opinion && <RelationshipValue title={relationLabel} opinion={opinion} />}
    {(detail || legalStatus && legalStatus !== 'libre') && <small className="contact-note">{detail}{detail && legalStatus && legalStatus !== 'libre' && ' · '}
      {legalStatus && legalStatus !== 'libre' && ORGANIZATION_STATUS_LABELS[legalStatus]}</small>}
    {organization && !organizationFirst && <span className="organization-name">{organization.name}</span>}
  </div>;
}
