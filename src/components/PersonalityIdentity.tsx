import { Compass, Crosshair, HeartHandshake, Landmark, Wallet } from 'lucide-react';
import { personalPriority, PLAYER_CHARACTER_NOTE } from '../game/characters';
import { axisLabel, ISSUES } from '../game/civicData';
import { formatSpanishNumber } from '../game/concepts';
import { relationshipExplanation } from '../game/opinions';
import { personalityLinks, personalityOffice } from '../game/personality';
import { relationshipOwner } from '../game/relationships';
import { personalRelationship } from '../game/socialInteractions';
import type { GameState, PoliticalContact } from '../game/types';
import { ContactPortrait, PersonalityPortraitButton } from './ContactPortrait';
import { Explain, ModifierRows } from './Explain';
import { EconomicPositionValue } from './PersonalAccount';
import { relationshipPercent } from './RelationshipValue';

export function PersonalityIdentity({ state, person, onOpenProfile, meetingContext }: {
  state: GameState; person: PoliticalContact; onOpenProfile?: (id: string) => void; meetingContext?: string;
}) {
  const meeting = !!onOpenProfile;
  const own = state.constitution.playerPersonId === person.id;
  const office = personalityOffice(state, person);
  const links = personalityLinks(state, person);
  const organization = links.find(link => link.role === 'Representación' || link.role === 'Representación financiera' || link.kind === 'company');
  const country = state.nations[person.nationId ?? '']?.name;
  const residence = person.residenceId !== person.nationId && state.nations[person.residenceId ?? '']?.name;
  const { axis, socialAxis } = own ? state.civic.president : person;
  const detail = organization && !office.includes(organization.name) ? `${office} · ${organization.name}` : office;
  const owner = relationshipOwner(state.civic, person);
  const institutional = own || owner.kind === 'person' ? undefined : relationshipExplanation(state, person);
  const opinion = own ? undefined : meeting ? personalRelationship(state, person) : institutional ?? personalRelationship(state, person);
  const represented = links.find(link => link.id === owner.id)?.name;
  const relationLabel = meeting || owner.kind === 'person' ? 'Relación personal'
    : owner.kind === 'organization' || owner.kind === 'party' ? 'Valoración de la entidad' : 'Relación institucional';
  const affiliations = links.filter(link => link !== organization && (link.kind === 'party' || link.kind === 'organization'));
  return <div className={`personality-identity${meeting ? '' : ' personality-identity--profile'}`}>
    {onOpenProfile ? <PersonalityPortraitButton className="personality-portrait" person={person} state={state} onOpen={onOpenProfile} />
      : <div className="personality-portrait"><ContactPortrait person={person} state={state} /></div>}
    <div className="personality-identity-text">
      <h3>{person.name}</h3>
      <strong className="personality-office">{meeting ? detail : office}</strong>
      {meetingContext && <span className="personality-profession">{meetingContext}</span>}
      {!meeting && <>
        {organization && !office.includes(organization.name) && <span className="personality-affiliation">{organization.name}</span>}
        {person.profession && person.profession !== office && <span className="personality-profession">{person.profession}</span>}
        <p className="personality-meta">{[!person.foreignOffice && `${person.age} años`, country, !person.foreignOffice && person.faith,
          residence && `Residencia en ${residence}`].filter(Boolean).join(' · ')}</p>
        <div className="personality-context">
          <span><Compass aria-hidden="true" size={14} /><Explain title="Orientación política" content="Posición en el eje político de la personalidad.">{axisLabel(axis)}</Explain></span>
          <span><HeartHandshake aria-hidden="true" size={14} /><Explain title="Valores sociales" content="Tendencia en cuestiones sociales e institucionales según la posición registrada.">
            {socialAxis < -20 ? 'Valores progresistas' : socialAxis > 20 ? 'Valores tradicionales' : 'Valores moderados'}
          </Explain></span>
          <span><Crosshair aria-hidden="true" size={14} /><Explain title="Prioridad personal" content="Asunto que prioriza esta personalidad según su perfil e intereses.">
            Prioridad · {ISSUES[personalPriority(state.civic, person)]}
          </Explain></span>
          {!own && <span><Wallet aria-hidden="true" size={14} />Posición económica · <EconomicPositionValue state={state} person={person} /></span>}
          {!!affiliations.length && <span><Landmark aria-hidden="true" size={14} />{affiliations.map(link => link.name).join(' · ')}</span>}
        </div>
      </>}
    </div>
    {opinion ? <Explain title={relationLabel} content={<>
      <span className="tooltip-copy">{meeting || owner.kind === 'person'
        ? `Cómo valora ${person.name} vuestra relación. La escala va de 0 a 100 y recoge el trato reciente y la confianza que habéis construido.`
        : `Valoración de ${represented ?? 'la entidad representada'} en una escala de 0 a 100. Sus representantes comparten esta valoración.`}</span>
      <ModifierRows modifiers={opinion.modifiers} />
      {meeting && institutional && <span className="tooltip-copy">La valoración de {represented ?? 'la entidad que representa'} es {relationshipPercent(institutional.value)}. Sus representantes consultan esa misma valoración.</span>}
    </>}>
      <div className="personality-relation" data-tone={opinion.value >= 60 ? 'positive' : opinion.value < 40 ? 'negative' : 'neutral'}>
        <span>{relationLabel}</span><b>{meeting ? relationshipPercent(opinion.value) : <>{formatSpanishNumber(opinion.value)} <small>/ 100</small></>}</b>
        <span className="personality-meter" aria-hidden="true"><span style={{ inlineSize: `${opinion.value}%` }} /></span>
      </div>
    </Explain> : own && <span className="personality-own-note">{PLAYER_CHARACTER_NOTE}</span>}
  </div>;
}
