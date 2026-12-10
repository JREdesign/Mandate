import { useRef, useState } from 'react';
import { Mail, Trash2, X } from 'lucide-react';
import { isMeetingSlotOpen, MEETING_SLOTS } from '../game/appointments';
import { formatCalendarDateShort } from '../game/calendar';
import { contactRole } from '../game/characters';
import { newsReferenceLabel } from '../game/news';
import { inboxMessages } from '../game/privateMessages';
import type { GameState, NewsReference } from '../game/types';
import { ContactPortrait } from './ContactPortrait';
import { EntityLinkedText } from './EntityLinkedText';
import { useDraggableWindow } from './useDraggableWindow';
import { InitiativeDetails, type InitiativeActions } from './InitiativeDetails';
import './presidency.css';

export function PrivateMessageNotice({ state, onOpen }: { state: GameState; onOpen: () => void }) {
  const unread = inboxMessages(state).filter(message => !message.read);
  const person = state.civic.contacts.find(contact => contact.id === unread[0]?.senderId);
  return <button type="button" className={'private-message-notice' + (person ? ' has-message' : '')} onClick={onOpen} data-map-ui="true"
    aria-label={unread.length ? 'Mensajes privados. ' + unread.length + ' pendientes' : 'Mensajes privados'}>
    {person ? <>
      <span className="agenda-avatar"><ContactPortrait person={person} state={state} /></span>
      <span><strong>{person.name}</strong><small>{unread.length === 1 ? 'Mensaje pendiente' : unread.length + ' mensajes pendientes'}</small></span>
    </> : <Mail size={17} aria-hidden="true" />}
  </button>;
}

export function PrivateInbox({ state, selectedId, onSelect, onDelete, onReference, onAccept, onRequestMeeting, onClose, ...initiativeActions }: InitiativeActions & {
  state: GameState; selectedId?: string; onSelect: (id: string) => void; onDelete: (id: string) => void;
  onReference: (reference: NewsReference) => void; onAccept: (id: string) => void; onRequestMeeting: (id: string) => void; onClose: () => void;
}) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [view, setView] = useState<'messages' | 'initiatives'>('messages');
  const [initiativeId, setInitiativeId] = useState<string>();
  const messages = inboxMessages(state);
  const message = messages.find(item => item.id === selectedId);
  const person = state.civic.contacts.find(contact => contact.id === message?.senderId);
  const entries = state.initiatives?.entries ?? [];
  const initiative = entries.find(entry => entry.id === message?.initiativeId);
  const selectedInitiative = entries.find(entry => entry.id === initiativeId) ?? entries[0];
  const invitation = message?.invitation;
  const appointment = state.agenda.find(event => event.id === invitation?.appointmentId);
  const alreadyBooked = state.agenda.some(event => event.status === 'pending' && event.meeting?.personId === person?.id);
  return <section ref={windowRef} className="civic private-inbox" role="dialog" aria-labelledby="private-inbox-title" data-map-ui="true" onWheel={event => event.stopPropagation()}>
    <header className="agenda-header" {...dragHandle}><h2 id="private-inbox-title"><Mail size={17} aria-hidden="true" /> Mensajes privados</h2>
      <button ref={closeRef} className="map-control" type="button" aria-label="Cerrar mensajes" onClick={onClose}><X size={18} /></button></header>
    <nav className="inbox-views" aria-label="Contenido de la bandeja">
      <button type="button" className="civic-link" aria-pressed={view === 'messages'} onClick={() => setView('messages')}>Bandeja</button>
      <button type="button" className="civic-link" aria-pressed={view === 'initiatives'} onClick={() => setView('initiatives')}>Iniciativas</button>
    </nav>
    {view === 'initiatives' ? !selectedInitiative ? <p className="civic-muted inbox-empty">Aún no hay iniciativas en seguimiento.</p> :
      <div className="inbox-columns">
        <ul className="inbox-list atlas-scroll" aria-label="Iniciativas">
          {entries.map(entry => <li key={entry.id}><button type="button" className="inbox-open-message"
            aria-pressed={entry.id === selectedInitiative.id} onClick={() => setInitiativeId(entry.id)}>
            <strong>{entry.title}</strong><span>{entry.status} · {formatCalendarDateShort(entry.date)}</span>
          </button></li>)}
        </ul>
        <article className="inbox-body atlas-scroll">
          <InitiativeDetails state={state} entry={selectedInitiative} full onReference={onReference} {...initiativeActions} />
        </article>
      </div>
    : !messages.length ? <p className="civic-muted inbox-empty">La bandeja está vacía.</p> : <div className="inbox-columns">
      <ul className="inbox-list atlas-scroll" aria-label="Mensajes recibidos">
        {messages.map(item => {
          const sender = state.civic.contacts.find(contact => contact.id === item.senderId);
          return <li key={item.id}>
            <button type="button" className="inbox-open-message" aria-pressed={item.id === selectedId} onClick={() => onSelect(item.id)}>
              <strong>{item.read ? '' : '● '}{item.title}</strong><span>{sender?.name} · {formatCalendarDateShort(item.date)}</span>
            </button>
            <button type="button" className="inbox-delete-message" aria-label={`Borrar mensaje «${item.title}»`} title="Borrar mensaje"
              onClick={event => {
                const row = event.currentTarget.parentElement;
                const adjacent = row?.nextElementSibling ?? row?.previousElementSibling;
                const nextFocus = adjacent?.querySelector<HTMLButtonElement>('.inbox-delete-message') ?? closeRef.current;
                nextFocus?.focus();
                onDelete(item.id);
              }}>
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </li>;
        })}
      </ul>
      {!message && <p className="civic-muted inbox-empty">Selecciona un mensaje.</p>}
      {message && person && <article className="inbox-body atlas-scroll">
        <button type="button" className="agenda-person" onClick={() => onReference({ kind: 'person', id: person.id })}>
          <span className="agenda-avatar"><ContactPortrait person={person} state={state} /></span>
          <span><strong>{person.name}</strong><small>{message.senderPost ?? contactRole(state.civic, person)} · {formatCalendarDateShort(message.date)}</small></span>
        </button>
        <h3>{message.title}</h3>
        {message.body.split('\n').map((line, index) => <p key={index}><EntityLinkedText state={state} value={line} references={message.references ?? []} onReference={onReference} /></p>)}
        {!!message.references?.length && <div className="private-references">
          {[...new Map(message.references.map(ref => [ref.kind + ':' + ref.id, ref])).values()].filter(ref =>
            !(ref.kind === 'person' && ref.id === person.id) && !!newsReferenceLabel(state, ref)).map(ref =>
            <button type="button" className="civic-link" key={ref.kind + ':' + ref.id} onClick={() => onReference(ref)}>{newsReferenceLabel(state, ref)}</button>)}
        </div>}
        {initiative && <InitiativeDetails state={state} entry={initiative} onReference={onReference} {...initiativeActions} />}
        {invitation && <div className="inbox-invitation">
          <p>Propuesta de reunión discreta · {formatCalendarDateShort(invitation.date)} · {MEETING_SLOTS[invitation.slot].label}</p>
          {appointment ? <p>{appointment.status === 'cancelled' ? 'Cita cancelada.' : 'Cita registrada en la agenda.'}</p>
            : <button type="button" className="civic-primary" disabled={alreadyBooked || !isMeetingSlotOpen(state, invitation.date, invitation.slot)}
              onClick={() => onAccept(message.id)}>Aceptar cita</button>}
          {!appointment && <button type="button" className="civic-link" onClick={() => onRequestMeeting(message.senderId)}>Solicitar otra fecha</button>}
        </div>}
      </article>}
    </div>}
  </section>;
}
