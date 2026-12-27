import { useState } from 'react';
import { CalendarClock, Handshake, MessageSquareText, ScrollText } from 'lucide-react';
import { dialogueActionsToday } from '../game/interlocution';
import { contactCommitments } from '../game/commitments';
import { formatCalendarDateShort } from '../game/calendar';
import type { FinanceConfirmation } from '../game/finance/negotiation';
import { knownAppointmentControversy } from '../game/justice/cases/memory';
import { judicialPublicOutcomes } from '../game/justice/cases/types';
import type { MeetingSubject } from '../game/meetings';
import { activeCommitmentExtension, activeCommitmentOffer } from '../game/interlocution';
import { negotiationFor, openCommitmentExtension, openCommitmentProposal, proposalContext, remainingTalk } from '../game/proposals';
import type { GameState, MeetingAction, PoliticalContact, ScheduledEvent } from '../game/types';
import type { PersonalActivitySubject } from '../game/wellbeing/activityTypes';
import { CompactCommitments } from './CommitmentsPanel';
import { Explain } from './Explain';
import { MeetingConversation } from './MeetingConversation';
import { PersonalityFrame, PersonalityTabs } from './PersonalityFrame';
import { PersonalityIdentity } from './PersonalityIdentity';
import { ProposalPanel } from './ProposalPanel';
import type { FinanceUpdate } from './PublicFinance';

const meetingTabs = [
  ['conversation', 'Conversación', MessageSquareText], ['proposals', 'Propuestas', Handshake], ['commitments', 'Compromisos', ScrollText],
] as const;
type MeetingTab = typeof meetingTabs[number][0];

export function PoliticalAudience({ state, contact, appointment, onAction, onFinanceConfirm, onClose, onFinish, onProfile, onPersonalActivity, update, profileOpen, suspended }: {
  state: GameState; contact: PoliticalContact; appointment: ScheduledEvent;
  onAction: (action: MeetingAction, subject: MeetingSubject) => void; onFinanceConfirm: (confirmation: FinanceConfirmation) => string | undefined;
  onClose: () => void; onFinish: () => void; onProfile: (id: string) => void;
  onPersonalActivity: (subject: PersonalActivitySubject) => void; update: FinanceUpdate; profileOpen?: boolean; suspended?: boolean;
}) {
  const [selected, select] = useState<MeetingTab>(() => appointment.meeting?.target
    || state.civic.interlocution?.negotiations?.some(row => row.meetingId === appointment.id && !row.closedOn) ? 'proposals' : 'conversation');
  const extraordinary = appointment.meeting?.extraordinary;
  const restricted = !!(extraordinary || appointment.meeting?.custodyCaseId);
  const tab = restricted ? 'conversation' : selected;
  const entries = contact.interactions.filter(row => row.meetingId === appointment.id);
  const interventions = entries.length + dialogueActionsToday(state, contact.id);
  const title = extraordinary ? 'Presidencia · Reunión extraordinaria' : appointment.meeting?.custodyCaseId
    ? 'Presidencia · Visita penitenciaria' : 'Presidencia · Reunión';
  const controversy = tab === 'proposals' && knownAppointmentControversy(state, contact.id);
  const warning = controversy && <Explain title="Antecedentes públicos" content={<>
    <span className="tooltip-copy">{judicialPublicOutcomes[controversy.record.outcome]} · {formatCalendarDateShort(controversy.record.date)}</span>
    <span className="tooltip-copy">La reacción al nombramiento depende de la gravedad conocida, el tiempo transcurrido, la libertad de prensa y la atención a Justicia.</span>
  </>}>El nombramiento podría reabrir el debate sobre antecedentes públicos.</Explain>;
  const context = tab === 'commitments' ? proposalContext(state, contact.id) : undefined;
  const negotiation = context && negotiationFor(context);
  const canLoad = context && negotiation && !remainingTalk(context, negotiation) && !negotiation.counter
    && (!!negotiation.response || !negotiation.terms.offered.length && !negotiation.terms.requested.length);

  return <PersonalityFrame title={title} icon={CalendarClock} meeting onClose={onClose} section={tab} suspended={suspended}
    identity={<PersonalityIdentity state={state} person={contact} onOpenProfile={onProfile} />}
    tabs={<PersonalityTabs label="Secciones de la reunión" tabs={meetingTabs} active={tab} onChange={select} restricted={restricted} />}
    footer={<><span className="personality-footer-context"><CalendarClock size={15} aria-hidden="true" />
      {extraordinary ? 'Convocatoria extraordinaria' : appointment.meeting?.visibility === 'publica' ? 'Reunión pública' : 'Reunión discreta'}
      {!extraordinary && <Explain title="Intervenciones de la reunión" content="Las intervenciones que has utilizado cuentan para el límite de esta cita.">
        <span className="meeting-interventions">{interventions}/6</span>
      </Explain>}
    </span><button type="button" className="civic-primary" onClick={onFinish}>Terminar reunión</button></>}>
    {tab === 'conversation' && <MeetingConversation state={state} person={contact} appointment={appointment}
      onAction={onAction} onFinanceConfirm={onFinanceConfirm} onPersonalActivity={onPersonalActivity} onProfile={onProfile} profileOpen={profileOpen} update={update} />}
    {tab === 'proposals' && <ProposalPanel state={state} person={contact} update={update} appointmentWarning={warning}
      showCommitments={() => select('commitments')} />}
    {tab === 'commitments' && <CompactCommitments state={state} rows={contactCommitments(state, contact.id)} actions={row => {
      const offer = row.status === 'ofrecido' && !!activeCommitmentOffer(state, contact, row.id);
      const extension = row.status === 'aceptado' && !!activeCommitmentExtension(state, contact, row.id);
      if (!offer && !extension) return null;
      return <button type="button" className="civic-action" disabled={!canLoad}
        title={!canLoad ? 'Resuelve o retira la propuesta actual para abrir este compromiso.' : undefined} onClick={() => {
          update(current => offer ? openCommitmentProposal(current, contact.id, row.id) : openCommitmentExtension(current, contact.id, row.id));
          select('proposals');
        }}><ScrollText size={15} aria-hidden="true" />{offer ? 'Ver propuesta' : 'Pedir más plazo'}</button>;
    }} />}
  </PersonalityFrame>;
}
