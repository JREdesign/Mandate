import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { contactOrganization, contactRole, personalPriority } from '../game/characters';
import { axisLabel, GROUP_BY_ID, ISSUES, TRAITS } from '../game/civicData';
import { MEETING_ACTIONS, meetingAssessment, meetingUnavailable, type MeetingSubject } from '../game/meetings';
import { MINISTRIES } from '../game/ministries';
import { relationshipExplanation } from '../game/opinions';
import { lawTitle } from '../game/policies';
import { corruptionFactors, corruptionIndex } from '../game/integrity';
import { explainTotal } from '../game/opinions';
import type { CivicIssue, GameState, MeetingAction, PoliticalContact } from '../game/types';
import { Explain, ModifierRows } from './Explain';
import { CharacterPortrait } from './LeaderBadgeCard';

interface Props {
  state: GameState;
  contact: PoliticalContact;
  onAction: (action: MeetingAction, subject: MeetingSubject) => void;
  onClose: () => void;
}
type Topic = 'conversation' | 'legislation' | 'reserved' | 'government';

export function PoliticalAudience({ state, contact, onAction, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [topic, setTopic] = useState<Topic>('conversation');
  const [billId, setBillId] = useState(state.civic.bills[0]?.id ?? '');
  const [portfolioId, setPortfolioId] = useState('hacienda');
  useEffect(() => { dialog.current?.showModal(); return () => dialog.current?.close(); }, []);
  const org = contact.kind === 'social' ? GROUP_BY_ID[contact.affiliationId] : undefined;
  const opinion = relationshipExplanation(state, contact);
  const today = contact.interactions.filter(i => i.date === state.currentDate);
  const subject = { billId: state.civic.bills.some(b => b.id === billId) ? billId : state.civic.bills[0]?.id, portfolioId };
  const dossier = state.civic.dossiers[contact.id];
  const conversation: MeetingAction[] = ['escuchar', 'cafe', 'adular', 'condecorar'];
  if (contact.familyRole) conversation.push('familia');
  if (org?.category === 'medio') conversation.push('entrevista');
  const actions: Record<Topic, MeetingAction[]> = {
    conversation, legislation: ['pedir', 'negociar', 'calmar'],
    reserved: ['investigar', 'chantajear', 'sobornar'], government: ['nombrar'],
  };
  const priorities = org && Object.entries(org.interests).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 3).map(([id]) => ISSUES[id as CivicIssue]).join(' · ');
  return <dialog ref={dialog} className="civic audience-dialog" aria-labelledby="audience-name" onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="audience-top"><span>Presidencia · Audiencia privada</span><button type="button" aria-label="Cerrar audiencia" onClick={onClose} autoFocus><X size={17} /></button></header>
    <div className="audience-body">
      <div className="audience-identity"><Explain title={contact.name} content={<><span className="tooltip-copy">{contact.age} años · {contact.faith} · Influencia {contact.influence}/100</span><ModifierRows modifiers={opinion.modifiers} /></>}>
        <span className="audience-portrait"><CharacterPortrait person={contact} /></span></Explain>
        <div><div className="civic-kicker">{contactRole(state.civic, contact)}</div><h2 id="audience-name">{contact.name}</h2>{contact.kind !== 'ministro' && contact.kind !== 'asesor' && <strong>{contactOrganization(contact, state.politics)}</strong>}<p>{TRAITS[contact.trait]}</p></div>
        <Explain title="Relación contigo" content={<ModifierRows modifiers={opinion.modifiers} />}><span className="audience-relation"><b className={opinion.value >= 60 ? 'opinion-good' : opinion.value < 40 ? 'opinion-bad' : ''}>{Math.round(opinion.value)}</b><small>/100 contigo</small></span></Explain>
      </div>
      <dl className="audience-facts"><div><dt>Tendencia política</dt><dd>{axisLabel(contact.axis)}</dd></div><div><dt>Valores</dt><dd>{contact.socialAxis < -20 ? 'Progresistas' : contact.socialAxis > 20 ? 'Tradicionales' : 'Moderados'}</dd></div>
        <div><dt>Edad y confesión</dt><dd>{contact.age} · {contact.faith}</dd></div><div><dt>Carisma / influencia</dt><dd>{contact.charisma} / {contact.influence}</dd></div>
        <div><dt>Prioridad personal</dt><dd>{ISSUES[personalPriority(state.civic, contact)]}</dd></div>
        <div><dt>Corrupción que percibe</dt><dd><Explain title="Cómo valora la integridad del Gobierno" content={<ModifierRows modifiers={explainTotal(corruptionFactors(state.civic, contact)).modifiers} />}>{corruptionIndex(state.civic, contact)}/100</Explain></dd></div>
        {priorities && <div><dt>Prioridades de la organización</dt><dd>{priorities}</dd></div>}</dl>
      <nav className="audience-topics" aria-label="Asunto de la conversación">{([['conversation', 'Conversación'], ['legislation', 'Política'], ['reserved', 'Reservado'], ['government', 'Gobierno']] as const).map(([id, label]) =>
        <button type="button" key={id} aria-pressed={topic === id} onClick={() => setTopic(id)}>{label}</button>)}</nav>
      {(topic === 'legislation' || topic === 'reserved') && <label className="measure-field">Proyecto que deseas tratar<select className="civic-select" aria-label="Proyecto para negociar" value={subject.billId ?? ''} onChange={e => setBillId(e.target.value)}>
        {!state.civic.bills.length && <option value="">Sin proyectos en tramitación</option>}{state.civic.bills.map(b => <option key={b.id} value={b.id}>{lawTitle(b)}</option>)}</select></label>}
      {topic === 'government' && <label className="measure-field">Cartera que deseas ofrecer<select aria-label="Cartera ministerial" className="civic-select" value={portfolioId} onChange={e => setPortfolioId(e.target.value)}>{MINISTRIES.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>}
      {topic === 'reserved' && <div className="dossier-summary"><h4>Expediente de inteligencia</h4>{dossier ? <><p>{dossier.status === 'pendiente' ? `Entrega prevista el ${formatCalendarDateShort(dossier.dueDate)}.` : dossier.finding}</p>
        {dossier.status === 'completo' && <small>Integridad {contact.integrity}/100 · Ambición {contact.ambition}/100 · Fuerza de las pruebas {dossier.leverage}/100</small>}</> : <p>Puedes encargar un informe sobre su perfil y posibles irregularidades.</p>}</div>}
      {topic === 'government' && contact.portfolioId !== portfolioId && (contact.kind === 'asesor' || contact.formerAdvisor || contact.familyRole) && <p className="coalition-status">
        Si acepta, nombrar a alguien de tu círculo personal puede elevar la corrupción percibida hasta {contact.familyRole ? 18 : 12} puntos.
      </p>}
      <div className="audience-actions">{actions[topic].map(action => {
        const item = MEETING_ACTIONS[action];
        const unavailable = meetingUnavailable(state, contact, action, subject);
        const assessment = meetingAssessment(state, contact, action, subject);
        return <Explain key={action} title={item.title} content={<><span className="tooltip-copy">{unavailable ?? item.description}</span>{!unavailable && <><span className="tooltip-subtitle">Probabilidad de aceptación {assessment.value} %</span><ModifierRows modifiers={assessment.modifiers} /></>}</>}>
          <button type="button" disabled={!!unavailable} onClick={() => onAction(action, subject)} className={action === 'chantajear' || action === 'sobornar' ? 'risky' : ''}>
            <span><strong>{action === 'pedir' && contact.kind === 'parlamentario' ? 'Pedir el voto' : item.title}</strong><small>{unavailable ?? item.description}</small></span>{!unavailable && <b>{Math.round(assessment.value)} %</b>}
          </button></Explain>;
      })}</div>
      {contact.interactions.length > 0 && <section className="conversation-log" aria-label="Respuestas de la audiencia" aria-live="polite">
        {contact.interactions.slice(-3).map((entry, i) => <div className="audience-reply" key={`${entry.date}-${entry.action}-${i}`}><small>{formatCalendarDateShort(entry.date)} · {MEETING_ACTIONS[entry.action].title}</small><p>«{entry.reply}»</p></div>)}
      </section>}
      <div className="audience-footer"><small>{today.length} de 6 intervenciones hoy</small><button type="button" className="civic-primary" onClick={onClose}>Terminar audiencia</button></div>
    </div>
  </dialog>;
}
