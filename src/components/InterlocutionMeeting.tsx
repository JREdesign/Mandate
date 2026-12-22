import { useState } from 'react';
import { MessageSquareText, ScrollText } from 'lucide-react';
import type { Commitment } from '../game/commitments';
import { answerCommitment, dialogueAvailable, dialogueLog, speakAbout, type DialogueTopic } from '../game/interlocution';
import type { GameState, PoliticalContact } from '../game/types';
import { RelatedCommitments } from './CommitmentsPanel';
import type { FinanceUpdate } from './PublicFinance';

export function InterlocutionMeeting({ state, person, update, topics, heading }: {
  state: GameState; person: PoliticalContact; update: FinanceUpdate; topics: DialogueTopic[]; heading: string;
}) {
  const [selectedId, select] = useState(topics[0]?.id);
  const topic = topics.find(row => row.id === selectedId) ?? topics[0];
  const response = dialogueLog(state, person.id).filter(row => row.reply && (row.action === 'explicar' || row.action === 'explicacion')).at(-1)?.reply;
  return <section className="interior-interlocution" aria-label="Asuntos de la reunión">
    {topic && <>
      <header><MessageSquareText size={17} aria-hidden="true" /><h3>{heading}</h3></header>
      <label className="measure-field">Asunto de la reunión
        <select className="civic-select" value={topic.id} onChange={event => select(event.target.value)}>
          {topics.map(row => <option key={row.id} value={row.id}>{row.title}</option>)}
        </select>
      </label>
      <p>{topic.summary}</p>
      <div className="agenda-options">{(['explicacion', 'explicar'] as const).filter(action => dialogueAvailable(state, person, topic, action)).map(action =>
        <button key={action} type="button" className="civic-link" onClick={() => update(current => speakAbout(current, person.id, topic.id, action))}>
          {action === 'explicacion' ? 'Pedir explicaciones' : 'Explicar la decisión política'}
        </button>)}</div>
    </>}
    {response && <p className="audience-reply" role="status">«{response}»</p>}
  </section>;
}

export function MeetingCommitments({ state, rows, update, onOffer }: {
  state: GameState; rows: Commitment[]; update: FinanceUpdate; onOffer: (id: string) => void;
}) {
  if (!rows.length) return <p className="proposal-empty">Todavía no hay compromisos con esta contraparte.</p>;
  return <RelatedCommitments state={state} rows={rows} actions={row => <div className="agenda-options">
    {row.status === 'ofrecido' && <button type="button" className="civic-link" onClick={() => onOffer(row.id)}>
      <ScrollText size={15} aria-hidden="true" /> Ver en Propuestas
    </button>}
    {row.status === 'aceptado' && !row.renegotiationAttempted && <button type="button" className="civic-link"
      onClick={() => update(current => answerCommitment(current, row.id, 'renegociar'))}>Pedir más plazo</button>}
  </div>} />;
}
