import { useState } from 'react';
import { Handshake, MessageSquareText } from 'lucide-react';
import { activeAppointment } from '../game/appointments';
import { canOfferCommitment } from '../game/commitments';
import { answerCommitment, contactCommitments, dialogueAvailable, dialogueLog, speakAbout, type DialogueAction, type DialogueTopic } from '../game/interlocution';
import { relationshipOwner } from '../game/relationships';
import type { GameState, PoliticalContact } from '../game/types';
import { CommitmentDetails } from './CommitmentsPanel';
import type { FinanceUpdate } from './PublicFinance';

const headings: Record<DialogueAction, string> = {
  explicacion: 'Pedir explicaciones', explicar: 'Explicar la decisión política', apoyo: 'Solicitar apoyo público', compromiso: 'Proponer compromiso',
};

export function InterlocutionMeeting({ state, person, update, topics, heading }: {
  state: GameState; person: PoliticalContact; update: FinanceUpdate; topics: DialogueTopic[]; heading: string;
}) {
  const [selectedId, select] = useState(topics[0]?.id);
  const topic = topics.find(row => row.id === selectedId) ?? topics[0];
  const extraordinary = activeAppointment(state, person.id)?.meeting?.extraordinary;
  const agreements = extraordinary ? [] : contactCommitments(state, person.id)
    .filter(row => row.status === 'aceptado' || row.status === 'ofrecido').sort((a, b) => a.deadline.localeCompare(b.deadline));
  const response = dialogueLog(state, person.id).filter(row => row.reply).at(-1)?.reply;
  return <section className="interior-interlocution" aria-label="Asuntos de la reunión">
    {topic && <>
      <header><MessageSquareText size={17} aria-hidden="true" /><h3>{heading}</h3></header>
      <label className="measure-field">Asunto de la reunión
        <select className="civic-select" value={topic.id} onChange={event => select(event.target.value)}>
          {topics.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}
        </select>
      </label>
      <p>{topic.summary}</p>
      <div className="agenda-options">{(Object.keys(headings) as DialogueAction[]).filter(action => dialogueAvailable(state, person, topic, action)).map(action =>
        <button key={action} type="button" className={action === 'compromiso' ? 'civic-primary' : 'civic-link'}
          onClick={() => update(current => speakAbout(current, person.id, topic.id, action))}>{headings[action]}</button>)}
      </div>
    </>}
    {response && <p className="audience-reply" role="status">«{response}»</p>}
    {!!agreements.length && <>
      <header><Handshake size={18} aria-hidden="true" /><h3>Compromisos</h3></header>
      <ul>{agreements.map(row => <li key={row.id}>
        <CommitmentDetails state={state} row={row} />
        {row.status === 'ofrecido' && <div className="agenda-options">
          <button type="button" className="civic-primary" disabled={!canOfferCommitment(state, relationshipOwner(state.civic, person), row.condition, row.id)}
            onClick={() => update(current => answerCommitment(current, row.id, 'aceptar'))}>Aceptar compromiso</button>
          <button type="button" className="civic-link" onClick={() => update(current => answerCommitment(current, row.id, 'rechazar'))}>Rechazar oferta</button>
        </div>}
        {row.status === 'aceptado' && !row.renegotiationAttempted && <div className="agenda-options">
          <button type="button" className="civic-link"
            onClick={() => update(current => answerCommitment(current, row.id, 'renegociar'))}>Pedir más plazo</button>
        </div>}
      </li>)}</ul>
    </>}
  </section>;
}
