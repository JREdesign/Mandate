import { useState } from 'react';
import { Handshake, MessageSquareText } from 'lucide-react';
import { levelFactor } from '../game/budgetLevels';
import { formatCalendarDateShort } from '../game/calendar';
import { answerCommitment, contactCommitments, dialogueAvailable, dialogueLog, minimumCommitmentPayment, speakAbout, type DialogueAction, type DialogueTopic } from '../game/interlocution';
import type { GameState, PoliticalContact } from '../game/types';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';

const headings: Record<DialogueAction, string> = {
  explicacion: 'Pedir explicaciones', apoyo: 'Solicitar apoyo público', compromiso: 'Proponer compromiso',
};

export function InterlocutionMeeting({ state, person, update, topics, heading }: {
  state: GameState; person: PoliticalContact; update: FinanceUpdate; topics: DialogueTopic[]; heading: string;
}) {
  const [selectedId, select] = useState(topics[0]?.id);
  const topic = topics.find(row => row.id === selectedId) ?? topics[0];
  const agreements = contactCommitments(state, person.id).slice(0, 5);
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
        <strong>{row.topic.title}</strong>
        <p>{row.condition.kind === 'allocation'
          ? <Explain title="Condición presupuestaria" content={<span className="tooltip-copy">
            El cierre debe registrar una asignación de al menos {Math.round(levelFactor(row.condition.threshold) * 100)} % de la financiación ordinaria
            de la partida y un pago de al menos {Math.round(minimumCommitmentPayment(row.condition.threshold) * 100)} % de esa referencia.
            Puedes consultar el porcentaje al ajustar la asignación.
          </span>}>{row.condition.label}</Explain>
          : 'Aprobación del expediente propuesto.'}</p>
        <Explain title="Estado del compromiso" content={<span className="tooltip-copy">
          {row.result ?? 'Su resolución se comprueba en el expediente o en el cierre de Hacienda.'}
          {row.amendedFrom && ' Plazo anterior ' + formatCalendarDateShort(row.amendedFrom) + '.'}
        </span>}>
          <small>{row.status} · {row.visibility === 'publica' ? 'Público' : 'Discreto'} · hasta el {formatCalendarDateShort(row.deadline)}</small>
        </Explain>
        {row.status === 'ofrecido' && <div className="agenda-options">
          <button type="button" className="civic-primary" onClick={() => update(current => answerCommitment(current, row.id, 'aceptar'))}>Aceptar compromiso</button>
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
