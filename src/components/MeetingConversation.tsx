import { useState } from 'react';
import { BriefcaseBusiness, Coffee, Ear, Heart, Medal, MessageSquareText, Mic, Shield, type LucideIcon } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { financeActionIds, type FinanceConfirmation, type FinanceMeetingAction } from '../game/finance/negotiation';
import { dialogueAvailable, dialogueLog, speakAbout, topicsForContact } from '../game/interlocution';
import { MEETING_ACTIONS, meetingActionOffered, meetingUnavailable, type MeetingSubject } from '../game/meetings';
import { matterTitle, parliamentaryMatters } from '../game/parliament';
import type { GameState, MeetingAction, PoliticalContact, ScheduledEvent } from '../game/types';
import { personalDoctor } from '../game/wellbeing/model';
import type { PersonalActivitySubject } from '../game/wellbeing/activityTypes';
import { DebtNegotiation, negotiationIcons } from './DebtNegotiation';
import { Explain } from './Explain';
import { MedicalAppointments } from './PersonalWellbeing';
import type { FinanceUpdate } from './PublicFinance';

const socialActions = [
  ['cafe', 'Tomar un café', Coffee], ['escuchar', 'Escuchar', Ear], ['adular', 'Adular', Heart], ['familia', 'Dedicarle tiempo', Heart],
] as const;
const directActions = [['entrevista', 'Proponer entrevista', Mic], ['condecorar', 'Conceder condecoración', Medal]] as const;
const reservedActions = ['investigar', 'chantajear', 'sobornar'] as const;
const conversationIds = new Set<string>([...socialActions.map(([id]) => id), ...directActions.map(([id]) => id), ...reservedActions,
  ...financeActionIds, 'explicar', 'explicacion']);

function ActionButton({ label, icon: Icon, help, unavailable, onClick }: {
  label: string; icon: LucideIcon; help: string; unavailable?: string; onClick: () => void;
}) {
  return <Explain title={label} content={unavailable ?? help} focusable={!!unavailable}>
    <button className="meeting-action" type="button" disabled={!!unavailable} onClick={onClick}>
      <Icon aria-hidden="true" size={22} />{label}
    </button>
  </Explain>;
}

export function MeetingConversation({ state, person, appointment, update, onAction, onFinanceConfirm, onPersonalActivity, onProfile, profileOpen }: {
  state: GameState; person: PoliticalContact; appointment: ScheduledEvent; update: FinanceUpdate;
  onAction: (action: MeetingAction, subject: MeetingSubject) => void; onFinanceConfirm: (confirmation: FinanceConfirmation) => string | undefined;
  onPersonalActivity: (subject: PersonalActivitySubject) => void; onProfile: (id: string) => void; profileOpen?: boolean;
}) {
  const [professional, setProfessional] = useState<FinanceMeetingAction>();
  const [reserved, setReserved] = useState(false);
  const [subjectId, setSubjectId] = useState('');
  const [explainId, setExplainId] = useState<string>();
  const extraordinary = appointment.meeting?.extraordinary;
  const custody = appointment.meeting?.custodyCaseId;
  const topics = custody ? [] : topicsForContact(state, person);
  const emergency = extraordinary && topics.find(topic => topic.id === extraordinary.topicId);
  const explanations = topics.filter(topic => dialogueAvailable(state, person, topic, 'explicar'));
  const explanation = explanations.find(topic => topic.id === explainId) ?? explanations[0];
  const direct = directActions.filter(([id]) => meetingActionOffered(state, person, id));
  const financing = financeActionIds.filter(id => meetingActionOffered(state, person, id));
  const availableReserved = reservedActions.filter(id => meetingActionOffered(state, person, id));
  const doctor = personalDoctor(state);
  const dossier = state.civic.dossiers[person.id];
  const matters = reserved && availableReserved.some(id => id !== 'investigar') ? parliamentaryMatters(state) : [];
  const matter = matters.find(row => row.id === subjectId) ?? matters[0];
  const subject = { billId: matter?.id };
  const last = person.lastMeeting;
  const recent = last?.meetingId === appointment.id && last.action && conversationIds.has(last.action) ? last.reply
    : person.interactions.filter(row => row.meetingId === appointment.id && conversationIds.has(row.action)).at(-1)?.reply
      ?? dialogueLog(state, person.id).filter(row => row.meetingId === appointment.id && (row.action === 'explicar' || row.action === 'explicacion')).at(-1)?.reply;
  function directButton([action, label, icon]: readonly [MeetingAction, string, LucideIcon]) {
    return <ActionButton key={action} label={label} icon={icon} help={MEETING_ACTIONS[action].description}
      unavailable={meetingUnavailable(state, person, action)} onClick={() => onAction(action, {})} />;
  }
  const explain = (id: string, kind: 'explicar' | 'explicacion') => update(current => speakAbout(current, person.id, id, kind));

  return <div className="meeting-conversation">
    <blockquote className="meeting-quote" role="status"><MessageSquareText size={21} aria-hidden="true" />
      <span>{recent ? `«${recent}»` : extraordinary ? appointment.notes : custody ? 'Visita penitenciaria en curso.' : 'La reunión acaba de comenzar.'}</span>
    </blockquote>
    {extraordinary ? emergency && <div className="personality-specialty">
      <h4>{emergency.title}</h4>
      <button className="civic-action" type="button" disabled={!dialogueAvailable(state, person, emergency, 'explicacion')}
        onClick={() => explain(emergency.id, 'explicacion')}>Solicitar parte de situación</button>
    </div> : <>
      <div className="meeting-actions-grid">
        {socialActions.filter(([id]) => meetingActionOffered(state, person, id)).map(directButton)}
        {explanation && <ActionButton label="Dar explicaciones" icon={MessageSquareText}
          help={`Explicar la decisión política · ${explanation.title}`} onClick={() => explain(explanation.id, 'explicar')} />}
      </div>
      {explanations.length > 1 && <label className="meeting-subject">Decisión que quieres explicar
        <select className="civic-select" value={explanation?.id} onChange={event => setExplainId(event.target.value)}>
          {explanations.map(topic => <option key={topic.id} value={topic.id}>{topic.title}</option>)}
        </select>
      </label>}
      {!!direct.length && <section className="personality-specialty"><h4>Actuaciones directas</h4>
        <div className="meeting-actions-grid">{direct.map(directButton)}</div>
      </section>}
      {!custody && doctor?.id === person.id && <MedicalAppointments state={state} doctor={doctor} onSchedule={onPersonalActivity} />}
      {!!financing.length && <section className="personality-specialty"><h4><BriefcaseBusiness size={17} aria-hidden="true" /> Operaciones financieras</h4>
        <div className="meeting-actions-grid">{financing.map(id => <ActionButton key={id} label={MEETING_ACTIONS[id].title} icon={negotiationIcons[id]}
          help={MEETING_ACTIONS[id].description} unavailable={meetingUnavailable(state, person, id)} onClick={() => setProfessional(id)} />)}</div>
      </section>}
      {!!availableReserved.length && <section className="meeting-reserved">
        <button type="button" className="civic-action" aria-expanded={reserved} onClick={() => setReserved(!reserved)}>
          <Shield size={15} aria-hidden="true" /> Actuaciones reservadas
        </button>
        {reserved && <div className="meeting-reserved-body">
          {dossier && <small>{dossier.status === 'pendiente' ? `Informe previsto · ${formatCalendarDateShort(dossier.dueDate)}` : <>
            {dossier.finding}{' '}<Explain title="Fuerza del expediente" content="Indicios recogidos por la investigación reservada completada.">
              Pruebas · {dossier.leverage}/100
            </Explain>
          </>}</small>}
          {!!matters.length && <label className="meeting-subject">Expediente legislativo
            <select className="civic-select" value={subject.billId} onChange={event => setSubjectId(event.target.value)}>
              {matters.map(row => <option key={row.id} value={row.id}>{matterTitle(row)}</option>)}
            </select>
          </label>}
          <div className="meeting-reserved-options">{availableReserved.map(id => {
            const reason = meetingUnavailable(state, person, id, subject);
            return <Explain key={id} title={MEETING_ACTIONS[id].title} content={reason ?? MEETING_ACTIONS[id].description} focusable={!!reason}>
              <button type="button" className="civic-action" disabled={!!reason} onClick={() => onAction(id, subject)}>{MEETING_ACTIONS[id].title}</button>
            </Explain>;
          })}</div>
        </div>}
      </section>}
    </>}
    {professional && <DebtNegotiation state={state} person={person} action={professional} meetingId={appointment.id}
      confirm={onFinanceConfirm} onProfile={onProfile} profileOpen={profileOpen} onClose={() => setProfessional(undefined)} />}
  </div>;
}
