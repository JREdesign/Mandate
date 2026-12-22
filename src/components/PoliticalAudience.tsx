import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { contactCommitments, dialogueActionsToday, topicsForContact } from '../game/interlocution';
import { formatCalendarDateShort, formatClockTime } from '../game/calendar';
import { contactOrganization, contactRole, personalPriority, PLAYER_CHARACTER_NOTE } from '../game/characters';
import { axisLabel, ISSUES, TRAITS } from '../game/civicData';
import { organizationById } from '../game/organizations';
import { companyIdFromPost } from '../game/enterprises/queries';
import { representedCreditor } from '../game/finance/credit';
import { financeActionIds, isFinanceAction, type FinanceConfirmation, type FinanceMeetingAction } from '../game/finance/negotiation';
import { MEETING_ACTIONS, meetingActionOffered, meetingUnavailable, type MeetingSubject } from '../game/meetings';
import { getMinistryTitle, MINISTRIES } from '../game/ministries';
import { activeAppointment, appointmentAvailabilityMessage, canRequestAppointmentWith, isMeetingSlotOpen, MEETING_SLOTS, nextAppointment } from '../game/appointments';
import { archivedJudicialCasesFor, knownAppointmentControversy } from '../game/justice/cases/memory';
import { knownCustody, knowsJudicialCase } from '../game/justice/cases/queries';
import { judicialPublicOutcomes } from '../game/justice/cases/types';
import { organizationMemberships, partyMembership } from '../game/affiliations';
import { appointmentIncompatibility, appointmentPost, canDismiss } from '../game/personnel';
import { relationshipExplanation } from '../game/opinions';
import { relationshipOwner } from '../game/relationships';
import { matterTitle, parliamentaryMatters, isReformMatter } from '../game/parliament';
import { institutionalOfficeTitle } from '../game/constitution/transitions';
import { corruptionFactors, corruptionIndex } from '../game/integrity';
import { explainTotal } from '../game/opinions';
import type { CivicIssue, GameState, MeetingAction, NewsReference, PoliticalContact, ScheduledEvent } from '../game/types';
import { Explain, ModifierRows } from './Explain';
import { ContactPortrait } from './ContactPortrait';
import { EconomicPositionValue, PersonalAccount, PersonalOverview } from './PersonalAccount';
import { PersonalPropertyList } from './PersonalPropertyList';
import { PersonalTrajectory } from './PersonalTrajectory';
import { DebtNegotiation, negotiationIcons } from './DebtNegotiation';
import { useDraggableWindow } from './useDraggableWindow';
import { MedicalAppointments, PlayerTraits, WellbeingReadings } from './PersonalWellbeing';
import { personalDoctor } from '../game/wellbeing/model';
import type { PersonalActivitySubject } from '../game/wellbeing/activityTypes';
import { InterlocutionMeeting } from './InterlocutionMeeting';
import { RelatedCommitments } from './CommitmentsPanel';
import { relationshipPercent } from './RelationshipValue';
import type { FinanceUpdate } from './PublicFinance';
import './presidency.css';

interface Props {
  state: GameState;
  contact: PoliticalContact;
  onAction: (action: MeetingAction, subject: MeetingSubject) => void;
  onFinanceConfirm: (confirmation: FinanceConfirmation) => string | undefined;
  onSchedule: (appointment?: ScheduledEvent) => void;
  onBegin: (id: string) => void;
  onAccept: (id: string) => void;
  onCancelMeeting: (id: string) => void;
  onDismiss: () => void;
  onClose: () => void;
  onReference: (reference: NewsReference) => void;
  onProperty: (id: string) => void;
  onPersonalActivity: (subject: PersonalActivitySubject) => void;
  update: FinanceUpdate;
}
type Topic = 'conversation' | 'legislation' | 'reserved' | 'government' | 'financing' | 'interlocucion';
const PERSONAL_TABS = ['Resumen', 'Finanzas', 'Propiedades', 'Trayectoria'] as const;

export function PoliticalAudience({ state, contact, onAction, onFinanceConfirm, onSchedule, onBegin, onAccept, onCancelMeeting, onDismiss, onClose, onReference, onProperty, onPersonalActivity, update }: Props) {
  const { windowRef: dialog, dragHandle } = useDraggableWindow<HTMLDialogElement>();
  const isPlayer = contact.id === state.constitution.playerPersonId;
  const active = activeAppointment(state, contact.id);
  const extraordinary = active?.meeting?.extraordinary;
  const custody = knownCustody(state, contact);
  const controversy = knownAppointmentControversy(state, contact.id);
  const cases = (state.judicialCases ?? []).filter(row => row.lead.personId === contact.id && knowsJudicialCase(state, row));
  const archivedCases = archivedJudicialCasesFor(state, contact.id);
  const appointmentWarning = controversy && <Explain title="Antecedente público y nombramiento" content={<>
    <span className="tooltip-copy">{judicialPublicOutcomes[controversy.record.outcome]} · {formatCalendarDateShort(controversy.record.date)}</span>
    <span className="tooltip-copy">La reacción depende de la gravedad conocida, el tiempo transcurrido, la libertad de prensa y la atención actual a Justicia.</span>
    {controversy.record.clemency && <span className="tooltip-copy">La clemencia posterior reduce el peso de la condena.</span>}
  </>}>El nombramiento podría reabrir el debate sobre sus antecedentes públicos.</Explain>;
  const creditor = representedCreditor(state, contact.id);
  const pending = state.agenda.find(event => event.meeting?.personId === contact.id && event.status === 'pending');
  const counterOffer = state.agenda.find(event => event.meeting?.personId === contact.id && event.status === 'proposed'
    && isMeetingSlotOpen(state, event.date, event.meeting.slot));
  const due = nextAppointment(state)?.id === pending?.id && !!pending;
  const target = active?.meeting?.target ?? pending?.meeting?.target;
  const [confirmDismissal, setConfirmDismissal] = useState(false);
  const [personalTab, setPersonalTab] = useState<typeof PERSONAL_TABS[number]>('Resumen');
  const [confirmReplacement, setConfirmReplacement] = useState(false);
  const [topic, setTopic] = useState<Topic>(target && active ? 'government' : creditor && active ? 'financing' : 'conversation');
  const [financeAction, setFinanceAction] = useState<FinanceMeetingAction>();
  const matters = parliamentaryMatters(state);
  const [billId, setBillId] = useState(matters[0]?.id ?? '');
  const [assignment, setAssignment] = useState(target?.postId ?? target?.portfolioId ?? 'hacienda');
  useEffect(() => {
    const node = dialog.current;
    node?.showModal();
    return () => node?.close();
  }, [dialog]);
  const org = contact.kind === 'social' ? organizationById(state.civic, contact.affiliationId) : undefined;
  const companyId = companyIdFromPost(contact.postId);
  const company = companyId ? state.enterprises?.companies[companyId] : undefined;
  const opinion = isPlayer ? undefined : relationshipExplanation(state, contact);
  const owner = relationshipOwner(state.civic, contact);
  const { axis, socialAxis, charisma } = isPlayer ? state.civic.president : contact;
  const duringMeeting = active ? contact.interactions.filter(i => i.meetingId === active.id).length : 0;
  const availability = appointmentAvailabilityMessage(state, contact);
  const ministry = MINISTRIES.find(item => item.id === assignment);
  const selectedMatter = matters.find(matter => matter.id === billId) ?? matters[0];
  const subject = {
    billId: selectedMatter?.id,
    portfolioId: ministry?.id,
    postId: ministry ? undefined : assignment,
  };
  const dossier = state.civic.dossiers[contact.id];
  const conversation: MeetingAction[] = ['escuchar', 'cafe', 'adular', 'condecorar', 'afiliar'];
  if (contact.familyRole) conversation.push('familia');
  if (org?.category === 'medio') conversation.push('entrevista');
  const portfolioTopics = active ? topicsForContact(state, contact) : [];
  const agreements = contactCommitments(state, contact.id);
  const portfolioAgreements = active ? agreements : [];
  const contextual = portfolioTopics.length > 0 || portfolioAgreements.length > 0;
  const areas = new Set([...portfolioTopics.map(item => item.ministryId), ...portfolioAgreements.map(item => item.topic.ministryId)]);
  const [soleArea] = areas;
  const subjectsLabel = areas.size === 1 ? getMinistryTitle(soleArea).replace(/^Ministerio (del?|de la) /, 'Asuntos $1 ') : 'Asuntos de gobierno';
  const allActions: Record<Topic, MeetingAction[]> = {
    conversation, legislation: ['pedir', 'negociar', 'calmar'], financing: creditor ? financeActionIds : [],
    reserved: ['investigar', 'chantajear', 'sobornar'], government: ['nombrar'], interlocucion: [],
  };
  const actions = Object.fromEntries(Object.entries(allActions).map(([id, entries]) =>
    [id, entries.filter(action => meetingActionOffered(state, contact, action))])) as Record<Topic, MeetingAction[]>;
  const currentTopic = extraordinary ? 'interlocucion' : actions[topic].length || topic === 'interlocucion' && contextual ? topic : 'conversation';
  const affiliations = organizationMemberships(contact, state.civic).map(id => organizationById(state.civic, id)?.name);
  const companyVacancy = target?.postId && companyIdFromPost(target.postId) ? appointmentPost(state, target.postId) : undefined;
  const party = state.politics.parties.find(item => item.id === partyMembership(contact));
  const country = state.nations[contact.nationId ?? ''];
  const priorities = org && Object.entries(org.interests).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([id]) => ISSUES[id as CivicIssue]).join(' · ');
  const doctor = personalDoctor(state);
  return <dialog ref={dialog} className={'civic audience-dialog game-window-frame' + (isPlayer ? ' personal-dialog' : '')} aria-labelledby="audience-name" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="audience-top" {...dragHandle}><span>{extraordinary ? 'Presidencia · Reunión extraordinaria' : active?.meeting?.custodyCaseId ? 'Visita penitenciaria' : active ? `Presidencia · Reunión ${active.meeting?.visibility === 'publica' ? 'pública' : 'discreta'}` : 'Ficha de personalidad'}</span><button type="button" aria-label="Cerrar ficha" onClick={onClose} autoFocus><X size={17} /></button></header>
      <div className="audience-identity"><Explain title={contact.name} content={<><span className="tooltip-copy">{contact.foreignOffice ? 'Atributos de simulación' : `${contact.age} años · ${contact.faith}`} · Influencia {contact.influence}/100</span>{opinion && <ModifierRows modifiers={opinion.modifiers} />}</>}>
        <span className="audience-portrait"><ContactPortrait person={contact} state={state} /></span></Explain>
        <div><div className="civic-kicker">{institutionalOfficeTitle(state, contact) ?? contactRole(state.civic, contact)}</div><h2 id="audience-name">{contact.name}</h2>
          {org && <strong>{contactOrganization(contact, state.politics, state.civic)}</strong>}
          {company && !active && <button className="civic-link" type="button" onClick={() => onReference({ kind: 'company', id: company.id })}>{company.name}</button>}
          {isPlayer && <p>{PLAYER_CHARACTER_NOTE}</p>}
          <p>{contact.foreignOffice ? state.nations[contact.nationId ?? '']?.name : TRAITS[contact.trait]}</p>
          {!isPlayer && <p className="personal-public-band">Posición económica · <strong><EconomicPositionValue state={state} person={contact} /></strong></p>}</div>
        {opinion && <Explain title={org ? `Apoyo de ${org.name}` : 'Relación con la Presidencia'} content={<ModifierRows modifiers={opinion.modifiers} onReference={active ? undefined : onReference} />}><span className="audience-relation"><b className={opinion.value >= 60 ? 'opinion-good' : opinion.value < 40 ? 'opinion-bad' : ''}>{relationshipPercent(opinion.value)}</b><small>{owner.kind === 'person' ? 'Relación personal' : owner.kind === 'organization' ? 'Apoyo político' : 'Relación institucional'}</small></span></Explain>}
      </div>
      {isPlayer && <nav className="personal-tabs" aria-label="Ficha personal">
        {PERSONAL_TABS.map(tab => <button key={tab} type="button" aria-pressed={tab === personalTab} onClick={() => setPersonalTab(tab)}>{tab}</button>)}
      </nav>}
      {active && <nav className="audience-topics" aria-label="Asunto de la conversación">{([['conversation', 'Conversación'], ['interlocucion', subjectsLabel], ['financing', 'Financiación'], ['legislation', 'Política'], ['reserved', 'Reservado'], ['government', 'Gobierno']] as const).filter(([id]) => id === 'interlocucion' ? contextual : actions[id].length).map(([id, label]) =>
        <button type="button" key={id} aria-pressed={currentTopic === id} onClick={() => setTopic(id)}>{label}</button>)}</nav>}
    <div className="audience-body game-window-scroll atlas-scroll" key={isPlayer ? personalTab : active ? currentTopic : 'perfil'}>
      {isPlayer && personalTab === 'Resumen' && <dl className="audience-facts personal-condition" aria-label="Bienestar y personalidad">
        <WellbeingReadings state={state} /><PlayerTraits person={contact} />
      </dl>}
      {isPlayer && personalTab === 'Resumen' && <PersonalOverview state={state} person={contact} />}
      {(!isPlayer || personalTab === 'Resumen') && (contact.foreignOffice ? <section className="appointment-form">
        <h3>Cargos registrados · {formatCalendarDateShort(contact.foreignOffice.asOf)}</h3>
        <ul>{contact.foreignOffice.offices.map(office => <li key={office.nationId}>{state.nations[office.nationId]?.name} · {[...new Set([office.headOfState, office.headOfGovernment].filter(Boolean))].join(' y ')}</li>)}</ul>
        <small>Retrato y atributos de simulación.</small>
      </section> : <dl className="audience-facts"><div><dt>Tendencia política</dt><dd>{axisLabel(axis)}</dd></div><div><dt>Valores</dt><dd>{socialAxis < -20 ? 'Progresistas' : socialAxis > 20 ? 'Tradicionales' : 'Moderados'}</dd></div>
        <div><dt>Edad y confesión</dt><dd>{contact.age} · {contact.faith}</dd></div><div><dt>Carisma / influencia</dt><dd>{charisma} / {contact.influence}</dd></div>
        <div><dt>Prioridad personal</dt><dd>{ISSUES[personalPriority(state.civic, contact)]}</dd></div>
        <div><dt>Corrupción que percibe</dt><dd><Explain title="Cómo valora la integridad del Gobierno" content={<ModifierRows modifiers={explainTotal(corruptionFactors(state.civic, contact)).modifiers} />}>{corruptionIndex(state.civic, contact)}/100</Explain></dd></div>
        {country && <div><dt>Nacionalidad</dt><dd>{country.name}</dd></div>}
        {contact.residenceId && <div><dt>Residencia</dt><dd>{state.nations[contact.residenceId]?.name}</dd></div>}
        {contact.profession && contact.profession !== contact.role && <div><dt>Profesión</dt><dd>{contact.profession}</dd></div>}
        {party && <div><dt>Partido</dt><dd>{party.name}</dd></div>}
        {affiliations.length > 0 && <div><dt>Organizaciones</dt><dd>{affiliations.join(' · ')}</dd></div>}
        {priorities && <div><dt>Prioridades de la organización</dt><dd>{priorities}</dd></div>}</dl>)}
      {isPlayer && personalTab === 'Finanzas' && <PersonalAccount state={state} onReference={onReference} onProperty={onProperty} />}
      {isPlayer && personalTab === 'Propiedades' && <PersonalPropertyList state={state} onOpen={onProperty} />}
      {isPlayer && personalTab === 'Trayectoria' && <PersonalTrajectory state={state} />}
      {doctor?.id === contact.id && !active && <MedicalAppointments state={state} doctor={doctor} onSchedule={onPersonalActivity} />}
      {!active && !isPlayer && <RelatedCommitments state={state} rows={agreements} onReference={onReference} />}
      {contact.dismissal && (!isPlayer || personalTab === 'Trayectoria') && <div className="audience-reply" aria-live="polite"><small>Respuesta al cese · {formatCalendarDateShort(contact.dismissal.date)}</small><p>«{contact.dismissal.reply}»</p></div>}
      {!active && (!isPlayer || personalTab === 'Trayectoria') && (cases.length > 0 || archivedCases.length > 0) && <section className="appointment-form"><h3>{cases.length ? 'Expedientes judiciales' : 'Antecedentes judiciales'}</h3>
        {custody && <p>{custody.kind === 'provisional' ? 'Detención provisional' : 'Bajo custodia por sentencia'}</p>}
        {appointmentWarning && <p>{appointmentWarning}</p>}
        <div className="agenda-options">{cases.map(row => <button key={row.id} type="button" className="civic-link"
          onClick={() => onReference({ kind: 'judicial-case', id: row.id })}>Consultar expediente · {formatCalendarDateShort(row.openedOn)}</button>)}
          {archivedCases.map(record => <button key={record.id} type="button" className="civic-link"
            onClick={() => onReference({ kind: 'judicial-case', id: record.id })}>{judicialPublicOutcomes[record.outcome]} · {formatCalendarDateShort(record.date)}</button>)}
        </div>
      </section>}
      {!active && canDismiss(state, contact) && <div className="staff-dismiss">
        {confirmDismissal ? <><p>¿Confirmas la destitución de {contact.name}? Su puesto queda vacante.</p>
          <button type="button" className="civic-primary" onClick={() => { onDismiss(); setConfirmDismissal(false); }}>Confirmar destitución</button>
          <button type="button" className="civic-link" onClick={() => setConfirmDismissal(false)}>Conservar el cargo</button></>
          : <button type="button" className="civic-link" onClick={() => setConfirmDismissal(true)}>Destituir del cargo</button>}
      </div>}
      {!active && canRequestAppointmentWith(state, contact) && <section className="appointment-form" aria-label={custody ? 'Visita penitenciaria' : 'Cita presidencial'}>
        {pending ? <>
          <h3>Cita confirmada</h3>
          <p>{formatCalendarDateShort(pending.date)} · {MEETING_SLOTS[pending.meeting!.slot].label} · {formatClockTime(MEETING_SLOTS[pending.meeting!.slot].minute)} · {pending.meeting?.visibility === 'publica' ? 'Pública' : 'Discreta'}</p>
          <p>{pending.notes}</p>
          <div className="agenda-options">
            {due ? <button className="civic-primary" type="button" disabled={state.civic.plenary.queue.length > 0 || !!state.civic.plenary.result} onClick={() => {
              if (target) setTopic('government');
              else if (creditor) setTopic('financing');
              onBegin(pending.id);
            }}>Iniciar reunión</button> : !pending.meeting?.extraordinary && <button className="civic-link" type="button" onClick={() => onSchedule(pending)}>Reprogramar</button>}
            <button type="button" className="civic-link" onClick={() => onCancelMeeting(pending.id)}>Cancelar cita</button>
          </div>
        </> : <>{availability && <p className="civic-muted">{availability}</p>}
          <button type="button" className="civic-primary" onClick={() => onSchedule()}>{custody ? 'Solicitar visita' : 'Solicitar cita'}</button></>}
        {counterOffer?.meeting && (!pending || counterOffer.meeting.replacesId === pending.id) && <div className="inbox-invitation">
          <p>Alternativa · {formatCalendarDateShort(counterOffer.date)} · {MEETING_SLOTS[counterOffer.meeting.slot].label}</p>
          <button type="button" className="civic-primary" onClick={() => onAccept(counterOffer.id)}>Aceptar alternativa</button>
          <button type="button" className="civic-link" onClick={() => onCancelMeeting(counterOffer.id)}>Rechazar alternativa</button>
        </div>}
      </section>}
      {active && <>
      {(currentTopic === 'legislation' || currentTopic === 'reserved' && actions.reserved.includes('sobornar')) && <label className="measure-field">Proyecto que deseas tratar<select className="civic-select" aria-label="Proyecto para negociar" value={subject.billId ?? ''} onChange={e => setBillId(e.target.value)}>
        {!matters.length && <option value="">Sin proyectos en tramitación</option>}{matters.map(matter => <option key={matter.id} value={matter.id}>{matterTitle(matter)}</option>)}</select></label>}
      {currentTopic === 'government' && <label className="measure-field">Puesto que deseas ofrecer<select aria-label="Puesto gubernamental" className="civic-select" value={assignment} onChange={e => { setAssignment(e.target.value); setConfirmReplacement(false); }}>
        <optgroup label="Ministerios">{MINISTRIES.map(m => <option key={m.id} value={m.id}>{m.name}{!state.civic.cabinet[m.id] ? ' · Vacante' : ''}</option>)}</optgroup>
        <optgroup label="Personal vacante">{[...Object.values(state.civic.vacantPosts), ...(companyVacancy ? [companyVacancy] : [])].filter(post => post.kind !== 'ministro' && !appointmentIncompatibility(state, contact, post.postId))
          .map(post => <option key={post.postId} value={post.postId}>{post.role}</option>)}</optgroup>
      </select></label>}
      {currentTopic === 'reserved' && <div className="dossier-summary"><h4>Expediente de inteligencia</h4>{dossier ? <><p>{dossier.status === 'pendiente' ? `Entrega prevista el ${formatCalendarDateShort(dossier.dueDate)}.` : dossier.finding}</p>
        {dossier.status === 'completo' && <small>Integridad {contact.integrity}/100 · Ambición {contact.ambition}/100 · Fuerza de las pruebas {dossier.leverage}/100</small>}</> : <p>Puedes encargar un informe sobre su perfil y posibles irregularidades.</p>}</div>}
      {currentTopic === 'government' && ministry && appointmentWarning && <p className="coalition-status">{appointmentWarning}</p>}
      {currentTopic === 'government' && contact.portfolioId !== subject.portfolioId && (contact.kind === 'asesor' || contact.formerAdvisor || contact.familyRole) && <p className="coalition-status">
        Si acepta, nombrar a alguien de tu círculo personal puede elevar la corrupción percibida hasta {contact.familyRole ? 18 : 12} puntos.
      </p>}
      {currentTopic === 'interlocucion' ? <InterlocutionMeeting state={state} person={contact} update={update} topics={portfolioTopics} heading={subjectsLabel} />
        : currentTopic === 'financing' ? <div className="audience-actions finance-meeting-actions">{actions.financing.filter(isFinanceAction).map(action => {
        const item = MEETING_ACTIONS[action];
        const Icon = negotiationIcons[action];
        const unavailable = meetingUnavailable(state, contact, action);
        return <button key={action} type="button" aria-haspopup="dialog" disabled={!!unavailable} onClick={() => setFinanceAction(action)}>
          <Icon size={20} aria-hidden="true" /><span><strong>{item.title}</strong><small>{unavailable ?? item.description}</small></span>
        </button>;
      })}</div> : <div className="audience-actions">{actions[currentTopic].map(action => {
        const item = action === 'negociar' && selectedMatter && isReformMatter(selectedMatter)
          ? { title: 'Negociar el respaldo', description: 'Dialogar sobre los artículos presentados y pedir el respaldo al texto completo.' } : MEETING_ACTIONS[action];
        const unavailable = meetingUnavailable(state, contact, action, subject);
        return <Explain key={action} title={item.title} content={<span className="tooltip-copy">{unavailable ?? item.description}</span>}>
          <button type="button" disabled={!!unavailable} onClick={() => {
            if (action === 'nombrar' && subject.portfolioId && state.civic.cabinet[subject.portfolioId]) setConfirmReplacement(true);
            else onAction(action, subject);
          }} className={action === 'chantajear' || action === 'sobornar' ? 'risky' : ''}>
            <span><strong>{action === 'pedir' && contact.kind === 'parlamentario' ? 'Pedir el voto' : action === 'nombrar' && subject.postId ? 'Ofrecer el puesto' : item.title}</strong><small>{unavailable ?? item.description}</small></span>
          </button></Explain>;
      })}</div>}
      {confirmReplacement && currentTopic === 'government' && <div className="staff-dismiss">
        <p>Si acepta la cartera, el titular actual será cesado.</p>
        <button type="button" className="civic-primary" onClick={() => { setConfirmReplacement(false); onAction('nombrar', subject); }}>Confirmar propuesta</button>
        <button type="button" className="civic-link" onClick={() => setConfirmReplacement(false)}>Cancelar</button>
      </div>}
      </>}
      {contact.interactions.length > 0 && <section className="conversation-log" aria-label="Respuestas de la audiencia" aria-live="polite">
        {contact.interactions.slice(-3).map((entry, i) => <div className="audience-reply" key={`${entry.date}-${entry.action}-${i}`}><small>{formatCalendarDateShort(entry.date)} · {MEETING_ACTIONS[entry.action].title}</small><p>«{entry.reply}»</p></div>)}
      </section>}
      {active && <div className="audience-footer"><small>{extraordinary ? 'Asunto de la convocatoria' : `${duringMeeting + dialogueActionsToday(state, contact.id)} de 6 intervenciones`}</small><button type="button" className="civic-primary" onClick={onClose}>Terminar reunión</button></div>}
    </div>
    {active && financeAction && <DebtNegotiation state={state} person={contact} action={financeAction} meetingId={active.id}
      confirm={onFinanceConfirm} onClose={() => setFinanceAction(undefined)} />}
  </dialog>;
}
