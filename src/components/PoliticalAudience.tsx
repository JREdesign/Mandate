import { useState } from 'react';
import { CalendarClock, Handshake, MessageSquareText, ScrollText } from 'lucide-react';
import { contactCommitments } from '../game/commitments';
import { formatCalendarDateShort, formatClockTime, MEETING_SLOTS } from '../game/calendar';
import { openTradeAgreement } from '../game/exchange/agreementRecords';
import type { FinanceConfirmation } from '../game/finance/negotiation';
import type { TradeIntent } from '../game/exchange/types';
import { knownAppointmentControversy } from '../game/justice/cases/memory';
import { judicialPublicOutcomes } from '../game/justice/cases/types';
import { meetingDuration } from '../game/meetingSession';
import { appointmentPostTitle } from '../game/personnel';
import type { MeetingSubject } from '../game/meetings';
import { activeCommitmentExtension, activeCommitmentOffer } from '../game/interlocution';
import { negotiationFor, openCommitmentExtension, openCommitmentProposal, proposalContext } from '../game/proposals';
import type { GameState, MeetingAction, PoliticalContact, ScheduledEvent } from '../game/types';
import type { PersonalActivitySubject } from '../game/wellbeing/activityTypes';
import { CompactCommitments } from './CommitmentsPanel';
import { Explain } from './Explain';
import { InternationalAgreement } from './InternationalAgreement';
import { diplomaticMeetingPurpose, representedCountries } from '../game/diplomacy/agreements';
import { MeetingConversation } from './MeetingConversation';
import { MeetingTime } from './MeetingTime';
import { MeetingSummary, MeetingTranscript } from './MeetingTranscript';
import { PersonalityFrame, PersonalityTabs } from './PersonalityFrame';
import { PersonalityIdentity } from './PersonalityIdentity';
import { ProposalPanel } from './ProposalPanel';
import type { FinanceUpdate } from './PublicFinance';

const meetingTabs = [
  ['conversation', 'Conversación', MessageSquareText], ['proposals', 'Negociaciones', Handshake], ['commitments', 'Compromisos', ScrollText],
] as const;
type MeetingTab = typeof meetingTabs[number][0];
const completedTabs = [['conversation', 'Valoración', MessageSquareText], ['commitments', 'Compromisos', ScrollText]] as const;

export function PoliticalAudience({ state, contact, appointment, onAction, onFinanceConfirm, onClose, onFinish, onProfile, onPersonalActivity, update, profileOpen, suspended, onProduct }: {
  state: GameState; contact: PoliticalContact; appointment: ScheduledEvent;
  onAction: (action: MeetingAction, subject: MeetingSubject) => void; onFinanceConfirm: (confirmation: FinanceConfirmation) => string | undefined;
  onClose: () => void; onFinish: () => void; onProfile: (id: string) => void;
  onPersonalActivity: (subject: PersonalActivitySubject) => void; update: FinanceUpdate; profileOpen?: boolean; suspended?: boolean;
  onProduct?: (id: string, partner: string, direction: TradeIntent['direction']) => void;
}) {
  const partners = representedCountries(state, contact);
  const diplomaticPartner = appointment.meeting?.diplomaticPartner;
  const diplomaticNation = diplomaticPartner && partners.includes(diplomaticPartner) ? state.nations[diplomaticPartner] : undefined;
  const [selected, select] = useState<MeetingTab>(() => appointment.meeting?.target || appointment.meeting?.foreignOffer || diplomaticNation
    || state.civic.interlocution?.negotiations?.some(row => row.meetingId === appointment.id && !row.closedOn) ? 'proposals' : 'conversation');
  const [detail, setDetail] = useState<string>();
  const extraordinary = appointment.meeting?.extraordinary;
  const completed = appointment.status === 'completed';
  const restricted = !!(extraordinary || appointment.meeting?.custodyCaseId);
  const tab = restricted || completed && selected === 'proposals' ? 'conversation' : selected;
  const title = extraordinary ? 'Reunión extraordinaria' : appointment.meeting?.custodyCaseId ? 'Visita penitenciaria' : 'Reunión';
  const target = appointment.meeting?.target;
  const postId = target?.postId ?? (target?.portfolioId ? `ministro-${target.portfolioId}` : undefined);
  const postTitle = postId && appointmentPostTitle(state, postId);
  const intent = diplomaticNation ? appointment.meeting?.tradeIntent : undefined;
  const meetingContext = postTitle ? `Candidatura a ${postTitle}`
    : diplomaticNation ? diplomaticMeetingPurpose(state, diplomaticNation.id, intent) : appointment.notes;
  const duration = meetingDuration(appointment.meeting);
  const reservedTime = appointment.meeting && formatClockTime(MEETING_SLOTS[appointment.meeting.slot].minute);
  const controversy = tab === 'proposals' && knownAppointmentControversy(state, contact.id);
  const warning = controversy && <Explain title="Antecedentes públicos" content={<>
    <span className="tooltip-copy">{judicialPublicOutcomes[controversy.record.outcome]} · {formatCalendarDateShort(controversy.record.date)}</span>
    <span className="tooltip-copy">La reacción al nombramiento depende de la gravedad conocida, el tiempo transcurrido, la libertad de prensa y la atención a Justicia.</span>
  </>}>El nombramiento podría reabrir el debate sobre antecedentes públicos.</Explain>;
  const context = tab === 'commitments' ? proposalContext(state, contact.id) : undefined;
  const negotiation = context && negotiationFor(context);
  const canLoad = context && negotiation && !negotiation.counter
    && (!!negotiation.response || !negotiation.terms.offered.length && !negotiation.terms.requested.length);
  const commitments = detail ? state.civic.interlocution?.commitments.filter(row => row.id === detail) ?? [] : contactCommitments(state, contact.id);
  const international = state.exchange?.agreements.filter(deal => detail ? deal.id === detail : openTradeAgreement(deal, state.currentDate)
    && (deal.signedBy?.foreign === contact.id || partners.includes(deal.partner))) ?? [];
  const showFile = (id: string) => { setDetail(id); select('commitments'); };
  function chooseTab(next: MeetingTab) {
    setDetail(undefined);
    select(next);
  }

  return <PersonalityFrame title={title} icon={CalendarClock} meeting onClose={onClose} section={tab} suspended={suspended}
    identity={<PersonalityIdentity state={state} person={contact} onOpenProfile={onProfile} meetingContext={meetingContext} />}
    tabs={<PersonalityTabs label="Secciones de la reunión" tabs={completed ? completedTabs : meetingTabs} active={tab} onChange={chooseTab} restricted={restricted} />}
    footer={<><span className="personality-footer-context"><CalendarClock size={15} aria-hidden="true" />
      {extraordinary ? 'Convocatoria extraordinaria' : appointment.meeting?.visibility === 'publica' ? 'Reunión pública' : 'Reunión discreta'} · {formatCalendarDateShort(appointment.date)} · {reservedTime} · {duration} min
    </span>
      {!completed && <MeetingTime appointment={appointment} />}
      <button type="button" className="civic-primary" onClick={() => {
        if (completed) onClose();
        else { chooseTab('conversation'); onFinish(); }
      }}>{completed ? 'Cerrar valoración' : 'Terminar reunión'}</button>
    </>}>
    <div className="meeting-layout">
      <div className="meeting-controls atlas-scroll">
        {completed && tab === 'conversation' && <MeetingSummary appointment={appointment} />}
        {!completed && <div hidden={tab !== 'conversation'}>
          <MeetingConversation state={state} person={contact} appointment={appointment} onAction={onAction} onFinanceConfirm={onFinanceConfirm}
            onPersonalActivity={onPersonalActivity} onProfile={onProfile} profileOpen={profileOpen} update={update} />
        </div>}
        {!completed && tab === 'proposals' && <ProposalPanel state={state} person={contact} update={update} appointmentWarning={warning} tradeIntent={intent}
          suspended={suspended} openProduct={onProduct}
          showCommitments={showFile} />}
        {tab === 'commitments' && <>
          {detail && <button type="button" className="civic-action meeting-all-commitments" onClick={() => setDetail(undefined)}>Todos los compromisos</button>}
          {(!international.length || commitments.length > 0) && <CompactCommitments state={state} rows={commitments} actions={completed ? undefined : row => {
            const offer = row.status === 'ofrecido' && !!activeCommitmentOffer(state, contact, row.id);
            const extension = row.status === 'aceptado' && !!activeCommitmentExtension(state, contact, row.id);
            if (!offer && !extension) return null;
            return <button type="button" className="civic-action" disabled={!canLoad}
              title={!canLoad ? 'Resuelve o retira la propuesta actual para abrir este compromiso.' : undefined} onClick={() => {
                update(current => offer ? openCommitmentProposal(current, contact.id, row.id) : openCommitmentExtension(current, contact.id, row.id));
                chooseTab('proposals');
              }}><ScrollText size={15} aria-hidden="true" />{offer ? 'Ver propuesta' : 'Preparar solicitud de más plazo'}</button>;
          }} />}
          {international.map(deal => <InternationalAgreement key={deal.id} state={state} deal={deal} focused={detail === deal.id} />)}
        </>}
      </div>
      <MeetingTranscript state={state} person={contact} appointment={appointment} onCommitment={showFile} onAgreement={showFile} />
    </div>
  </PersonalityFrame>;
}
