import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  Building2,
  Calendar,
  CalendarClock,
  CheckCircle2,
  CircleX,
  Clock,
  FileCheck2,
  Hammer,
  Inbox,
  Mail,
  MailOpen,
  MinusCircle,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { invitationUnavailable, MEETING_SLOTS } from '../game/appointments';
import { meetingDuration } from '../game/meetingSession';
import { formatCalendarDateShort } from '../game/calendar';
import { presentEconomicText } from '../game/concepts';
import { contactRole } from '../game/characters';
import { initiativeStatusLabel, isHighPriorityInitiative } from '../game/initiativeEditorial';
import { activeInitiative, terminalInitiative, visibleInitiatives } from '../game/initiatives';
import type { InitiativeStatus } from '../game/initiativeTypes';
import { newsReferenceLabel } from '../game/news';
import { referenceUnavailableReason } from '../game/navigation';
import { formatMagnitude } from '../game/initiativeEditorial';
import {
  calculateInboxSplit,
  clampInboxRect,
  clampInboxSplit,
  defaultInboxRect,
  filterInboxMessages,
  INBOX_DEFAULT_SPLIT_PCT,
  INBOX_DIVIDER_WIDTH,
  INBOX_MIN_LIST_WIDTH,
  INBOX_MIN_READER_WIDTH,
  INBOX_TABS,
  inboxSplitLimits,
  referenceTagTone,
  resizeInboxRect,
  selectInboxNoticeSummary,
  stepInboxSplit,
  type InboxRect,
  type InboxResizeEdge,
  type InboxTab,
} from '../game/privateInboxLayout';
import type { TransportGeography } from '../game/transportGeography';
import type { GameState, NewsReference } from '../game/types';
import { ContactPortrait, PersonalityPortraitButton } from './ContactPortrait';
import { EntityLinkedText } from './EntityLinkedText';
import { useDraggableWindow } from './useDraggableWindow';
import { InitiativeDetails, type InitiativeActions } from './InitiativeDetails';
import './privateInbox.css';

export interface InboxSessionLayout {
  tab: InboxTab;
  initiativeId?: string;
  rect?: InboxRect;
  splitPct: number;
}

const RESIZE_EDGES: readonly InboxResizeEdge[] = ['n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'];

function currentViewport() {
  return { width: window.innerWidth, height: window.innerHeight };
}

function RowStatusIcon({ status }: { status: InitiativeStatus }) {
  switch (status) {
    case 'pendiente': return <Clock size={11} aria-hidden="true" />;
    case 'en consideración': return <Search size={11} aria-hidden="true" />;
    case 'en ejecución': return <Hammer size={11} aria-hidden="true" />;
    case 'resuelta': return <CheckCircle2 size={11} aria-hidden="true" />;
    case 'rechazada': return <CircleX size={11} aria-hidden="true" />;
    case 'retirada': return <MinusCircle size={11} aria-hidden="true" />;
    case 'caducada': return <Clock size={11} aria-hidden="true" />;
  }
}

export function PrivateMessageNotice({ state, onOpen }: { state: GameState; onOpen: () => void }) {
  const { unreadCount, person } = selectInboxNoticeSummary(state);
  return <button
    type="button"
    className={'private-message-notice' + (unreadCount ? ' has-message' : '')}
    onClick={onOpen}
    data-map-ui="true"
    aria-label={unreadCount ? `Mensajes privados. ${unreadCount} ${unreadCount === 1 ? 'pendiente' : 'pendientes'}` : 'Mensajes privados'}
  >
    {unreadCount ? <>
      {person
        ? <span className="private-inbox-notice-portrait"><ContactPortrait person={person} state={state} /></span>
        : <Mail size={17} className="private-inbox-notice-mail" aria-hidden="true" />}
      <span className="private-inbox-notice-label">Tienes mensajes pendientes</span>
      <span className="private-inbox-notice-count" aria-hidden="true">{unreadCount}</span>
    </> : <Mail size={17} className="private-inbox-notice-mail" aria-hidden="true" />}
  </button>;
}

export function PrivateInbox({
  state,
  selectedId,
  hidden = false,
  geography,
  sessionLayout,
  onSessionLayoutChange,
  onSelect,
  onDelete,
  onHideInitiative,
  onReference,
  onOpenProfile,
  onAccept,
  onDeclineAlternative,
  onRequestMeeting,
  onClose,
  ...initiativeActions
}: InitiativeActions & {
  state: GameState;
  selectedId?: string;
  hidden?: boolean;
  geography?: TransportGeography;
  sessionLayout: InboxSessionLayout;
  onSessionLayoutChange: (patch: Partial<InboxSessionLayout>) => void;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onHideInitiative: (id: string) => void;
  onReference: (reference: NewsReference) => void;
  onOpenProfile: (id: string) => void;
  onAccept: (id: string) => void;
  onDeclineAlternative: (id: string) => void;
  onRequestMeeting: (id: string) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const columnsRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const readerRef = useRef<HTMLElement>(null);
  const lastFocusRef = useRef<HTMLElement>(null);
  const resumeFocusRef = useRef(false);
  const scrollMemoryRef = useRef({ list: 0, reader: 0 });
  const dividerDragRef = useRef<{ pointerId: number } | null>(null);
  const resizeDragRef = useRef<{ pointerId: number; edge: InboxResizeEdge; startX: number; startY: number; startRect: InboxRect } | null>(null);

  const [rect, setRect] = useState<InboxRect>(() =>
    clampInboxRect(sessionLayout.rect ?? defaultInboxRect(currentViewport()), currentViewport()),
  );
  const rectRef = useRef(rect);
  rectRef.current = rect;

  const [splitPct, setSplitPct] = useState<number>(sessionLayout.splitPct);
  const splitPctRef = useRef(splitPct);
  splitPctRef.current = splitPct;
  const [draggingDivider, setDraggingDivider] = useState(false);

  const view = sessionLayout.tab;
  const initiativeId = sessionLayout.initiativeId;

  const { windowRef, dragHandle, moveTo } = useDraggableWindow<HTMLElement>(!hidden, {
    onMoveEnd(domRect) {
      const next = clampInboxRect(
        { left: domRect.left, top: domRect.top, width: domRect.width, height: domRect.height },
        currentViewport(),
      );
      rectRef.current = next;
      setRect(next);
      onSessionLayoutChange({ rect: next });
    },
  });

  // Synchronize initial / restored position and keep dimensions clamped on viewport resize
  useLayoutEffect(() => {
    const node = windowRef.current;
    if (!node || hidden) {
      if (hidden) resumeFocusRef.current = true;
      return;
    }
    const clamped = clampInboxRect(rectRef.current, currentViewport());
    node.style.width = `${clamped.width}px`;
    node.style.height = `${clamped.height}px`;
    moveTo(clamped.left, clamped.top);
    if (
      clamped.left !== rectRef.current.left
      || clamped.top !== rectRef.current.top
      || clamped.width !== rectRef.current.width
      || clamped.height !== rectRef.current.height
    ) {
      rectRef.current = clamped;
      setRect(clamped);
    }
    if (listRef.current) listRef.current.scrollTop = scrollMemoryRef.current.list;
    if (readerRef.current) readerRef.current.scrollTop = scrollMemoryRef.current.reader;
    if (resumeFocusRef.current) {
      resumeFocusRef.current = false;
      const target = lastFocusRef.current;
      (target && node.contains(target) ? target : closeRef.current)?.focus({ preventScroll: true });
    }
  }, [hidden, moveTo, windowRef]);

  useEffect(() => {
    const onResize = () => {
      const node = windowRef.current;
      if (!node || hidden) return;
      const clamped = clampInboxRect(rectRef.current, currentViewport());
      node.style.width = `${clamped.width}px`;
      node.style.height = `${clamped.height}px`;
      moveTo(clamped.left, clamped.top);
      rectRef.current = clamped;
      setRect(clamped);
      onSessionLayoutChange({ rect: clamped });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [hidden, moveTo, onSessionLayoutChange, windowRef]);

  useEffect(() => () => {
    dividerDragRef.current = null;
    resizeDragRef.current = null;
  }, []);

  const messages = filterInboxMessages(state, view);
  const message = messages.find(item => item.id === selectedId);
  const person = state.civic.contacts.find(contact => contact.id === message?.senderId);
  const allInitiatives = state.initiatives?.entries ?? [];
  const entries = visibleInitiatives(state);
  const initiative = allInitiatives.find(entry => entry.id === message?.initiativeId);
  const selectedInitiative = entries.find(entry => entry.id === initiativeId) ?? entries[0];
  const invitation = message?.invitation;
  const appointment = state.agenda.find(event => event.id === invitation?.appointmentId
    || event.id === invitation?.proposalId && event.status === 'cancelled');
  const invitationReason = message && invitation && !appointment && invitationUnavailable(state, message);

  const effectiveSplitPct = clampInboxSplit(
    splitPct,
    rect.width,
    INBOX_DIVIDER_WIDTH,
    INBOX_MIN_LIST_WIDTH,
    INBOX_MIN_READER_WIDTH,
  );
  const splitLimits = inboxSplitLimits(rect.width, INBOX_DIVIDER_WIDTH, INBOX_MIN_LIST_WIDTH, INBOX_MIN_READER_WIDTH);

  const startResize = (edge: InboxResizeEdge) => (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || resizeDragRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    const node = windowRef.current;
    if (!node) return;
    const domRect = node.getBoundingClientRect();
    const startRect: InboxRect = {
      left: domRect.left,
      top: domRect.top,
      width: domRect.width,
      height: domRect.height,
    };
    resizeDragRef.current = {
      pointerId: event.pointerId,
      edge,
      startX: event.clientX,
      startY: event.clientY,
      startRect,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveResize = (event: PointerEvent<HTMLDivElement>) => {
    const active = resizeDragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    event.preventDefault();
    event.stopPropagation();
    const node = windowRef.current;
    if (!node) return;
    const next = resizeInboxRect(
      active.startRect,
      active.edge,
      event.clientX - active.startX,
      event.clientY - active.startY,
      currentViewport(),
    );
    node.style.width = `${next.width}px`;
    node.style.height = `${next.height}px`;
    moveTo(next.left, next.top);
    rectRef.current = next;
    setRect(next);
  };

  const stopResize = (event: PointerEvent<HTMLDivElement>) => {
    const active = resizeDragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    event.stopPropagation();
    resizeDragRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onSessionLayoutChange({ rect: rectRef.current });
  };

  const startDividerDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || dividerDragRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    dividerDragRef.current = { pointerId: event.pointerId };
    setDraggingDivider(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const moveDividerDrag = (event: PointerEvent<HTMLDivElement>) => {
    const active = dividerDragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    event.preventDefault();
    event.stopPropagation();
    const container = columnsRef.current;
    if (!container) return;
    const bounds = container.getBoundingClientRect();
    const next = calculateInboxSplit(
      event.clientX,
      bounds.left,
      bounds.width,
      INBOX_DIVIDER_WIDTH,
      INBOX_MIN_LIST_WIDTH,
      INBOX_MIN_READER_WIDTH,
    );
    splitPctRef.current = next;
    setSplitPct(next);
  };

  const stopDividerDrag = (event: PointerEvent<HTMLDivElement>) => {
    const active = dividerDragRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    event.stopPropagation();
    dividerDragRef.current = null;
    setDraggingDivider(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    onSessionLayoutChange({ splitPct: splitPctRef.current });
  };

  const handleDividerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const containerWidth = columnsRef.current?.getBoundingClientRect().width ?? rect.width;
    let next: number | undefined;
    if (event.key === 'ArrowLeft') {
      next = stepInboxSplit(effectiveSplitPct, event.shiftKey ? -48 : -24, containerWidth);
    } else if (event.key === 'ArrowRight') {
      next = stepInboxSplit(effectiveSplitPct, event.shiftKey ? 48 : 24, containerWidth);
    } else if (event.key === 'Home') {
      next = splitLimits.minPct;
    } else if (event.key === 'End') {
      next = splitLimits.maxPct;
    } else if (event.key === 'Enter' || event.key === ' ') {
      next = clampInboxSplit(INBOX_DEFAULT_SPLIT_PCT, containerWidth);
    }
    if (next === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    splitPctRef.current = next;
    setSplitPct(next);
    onSessionLayoutChange({ splitPct: next });
  };

  const resetDividerSplit = () => {
    const containerWidth = columnsRef.current?.getBoundingClientRect().width ?? rect.width;
    const next = clampInboxSplit(INBOX_DEFAULT_SPLIT_PCT, containerWidth);
    splitPctRef.current = next;
    setSplitPct(next);
    onSessionLayoutChange({ splitPct: next });
  };

  const dividerElement = (
    <div
      className="private-inbox-divider"
      role="separator"
      aria-orientation="vertical"
      aria-label="Ajustar anchura de las columnas"
      aria-valuemin={Math.round(splitLimits.minPct)}
      aria-valuemax={Math.round(splitLimits.maxPct)}
      aria-valuenow={Math.round(effectiveSplitPct)}
      tabIndex={0}
      data-dragging={draggingDivider ? 'true' : undefined}
      onPointerDown={startDividerDrag}
      onPointerMove={moveDividerDrag}
      onPointerUp={stopDividerDrag}
      onPointerCancel={stopDividerDrag}
      onLostPointerCapture={stopDividerDrag}
      onKeyDown={handleDividerKeyDown}
      onDoubleClick={resetDividerSplit}
    >
      <span aria-hidden="true" />
    </div>
  );

  const windowStyle = {
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    '--inbox-list-width': `${effectiveSplitPct.toFixed(2)}%`,
  } as CSSProperties;

  const uniqueReferences = message?.references?.length
    ? [...new Map(message.references.map(ref => [ref.kind + ':' + ref.id, ref])).values()].filter(
        ref => !(ref.kind === 'person' && ref.id === person?.id) && !!newsReferenceLabel(state, ref),
      )
    : [];
  const pressLinks = [...new Set(message?.publicNews ?? [])].map(id => ({
    reference: { kind: 'news-article', id } as const,
    title: newsReferenceLabel(state, { kind: 'news-article', id }),
  }));

  return <section
    ref={windowRef}
    hidden={hidden}
    className="private-inbox"
    style={windowStyle}
    role="dialog"
    aria-labelledby="private-inbox-title"
    data-map-ui="true"
    onFocusCapture={event => { lastFocusRef.current = event.target; }}
    onPointerDown={event => event.stopPropagation()}
    onWheel={event => event.stopPropagation()}
  >
    <header className="private-inbox-header" {...dragHandle}>
      <div className="private-inbox-heading">
        <Mail size={18} className="private-inbox-mail-icon" aria-hidden="true" />
        <h2 id="private-inbox-title">Mensajes privados</h2>
      </div>
      <button ref={closeRef} className="private-inbox-close" type="button" aria-label="Cerrar mensajes" onClick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>
    </header>

    <nav className="private-inbox-tabs" aria-label="Contenido de la bandeja">
      {INBOX_TABS.map(tab => (
        <button
          key={tab.id}
          type="button"
          className="private-inbox-tab"
          aria-pressed={view === tab.id}
          onClick={() => onSessionLayoutChange({ tab: tab.id })}
        >
          {tab.label}
        </button>
      ))}
    </nav>

    {view === 'initiatives' ? (
      !selectedInitiative ? (
        <div className="private-inbox-empty">
          <div className="private-inbox-empty-card">
            <span className="private-inbox-empty-icon" aria-hidden="true"><FileCheck2 size={22} /></span>
            <strong>Sin iniciativas en la bandeja</strong>
            <p>Las propuestas y advertencias de ministerios y actores aparecerán aquí al registrarse en el seguimiento mensual.</p>
          </div>
        </div>
      ) : (
        <div ref={columnsRef} className="private-inbox-columns">
          <ul
            ref={listRef}
            className="private-inbox-list"
            aria-label="Iniciativas"
            onScroll={event => { scrollMemoryRef.current.list = event.currentTarget.scrollTop; }}
          >
            {entries.map((entry, index) => {
              const selected = entry.id === selectedInitiative.id;
              const isTerminal = terminalInitiative(entry);
              const isActive = activeInitiative(entry);
              const latest = entry.current ?? entry;
              const highPriority = isActive && !entry.unavailable && isHighPriorityInitiative(latest.priority);
              const stateSlug = entry.status === 'en consideración'
                ? 'considering'
                : entry.status === 'en ejecución'
                  ? 'executing'
                  : entry.status === 'resuelta'
                    ? 'resolved'
                    : entry.status === 'rechazada'
                      ? 'rejected'
                      : entry.status === 'retirada'
                        ? 'withdrawn'
                        : entry.status === 'caducada'
                          ? 'expired'
                          : 'pending';

              return <li
                key={entry.id}
                className={
                  'private-inbox-row'
                  + (selected ? ' is-selected' : '')
                  + (isTerminal ? ' is-terminal' : ' is-active-initiative')
                }
              >
                <button
                  type="button"
                  className="private-inbox-entry"
                  aria-pressed={selected}
                  onClick={() => onSessionLayoutChange({ initiativeId: entry.id })}
                >
                  <strong className="private-inbox-entry-title">
                    {highPriority && (
                      <span className="private-inbox-priority-dot" title="Prioridad alta" aria-label="Prioridad alta" />
                    )}
                    {entry.title}
                  </strong>
                  <span className="private-inbox-row-meta">
                    <span className={`private-inbox-status-pill is-${stateSlug}`}>
                      <RowStatusIcon status={entry.status} />
                      {initiativeStatusLabel(entry.status)}
                    </span>
                    <time dateTime={entry.date}>{formatCalendarDateShort(entry.date)}</time>
                  </span>
                </button>
                {isTerminal && (
                  <button
                    type="button"
                    className="private-inbox-delete"
                    aria-label={`Retirar iniciativa «${entry.title}» de la bandeja`}
                    title="Retirar de la bandeja"
                    onClick={event => {
                      const row = event.currentTarget.parentElement;
                      const adjacent = row?.nextElementSibling ?? row?.previousElementSibling;
                      const nextFocus =
                        adjacent?.querySelector<HTMLButtonElement>('.private-inbox-delete')
                        ?? adjacent?.querySelector<HTMLButtonElement>('.private-inbox-entry')
                        ?? closeRef.current;
                      const nextEntry = entries[index + 1] ?? entries[index - 1];
                      nextFocus?.focus();
                      onHideInitiative(entry.id);
                      if (selected) {
                        onSessionLayoutChange({ initiativeId: nextEntry?.id });
                      }
                    }}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                )}
              </li>;
            })}
          </ul>
          {dividerElement}
          <article
            ref={readerRef}
            className="private-inbox-reader"
            onScroll={event => { scrollMemoryRef.current.reader = event.currentTarget.scrollTop; }}
          >
            <InitiativeDetails
              state={state}
              entry={selectedInitiative}
              full
              geography={geography}
              onReference={onReference}
              onOpenProfile={onOpenProfile}
              onRequestMeeting={onRequestMeeting}
              {...initiativeActions}
            />
          </article>
        </div>
      )
    ) : !messages.length ? (
      <div className="private-inbox-empty">
        <div className="private-inbox-empty-card">
          <span className="private-inbox-empty-icon" aria-hidden="true">
            {view === 'important' ? <BellOff size={22} /> : <Inbox size={22} />}
          </span>
          <strong>
            {view === 'important' ? 'Sin avisos importantes' : 'La bandeja está vacía'}
          </strong>
          <p>
            {view === 'important'
              ? 'No hay avisos de prioridad especial pendientes en este momento.'
              : 'Cuando recibas comunicaciones privadas, invitaciones o informes ministeriales aparecerán aquí.'}
          </p>
        </div>
      </div>
    ) : (
      <div ref={columnsRef} className="private-inbox-columns">
        <ul
          ref={listRef}
          className="private-inbox-list"
          aria-label="Mensajes recibidos"
          onScroll={event => { scrollMemoryRef.current.list = event.currentTarget.scrollTop; }}
        >
          {messages.map(item => {
            const sender = state.civic.contacts.find(contact => contact.id === item.senderId);
            const selected = item.id === selectedId;
            return <li key={item.id} className={'private-inbox-row' + (selected ? ' is-selected' : '') + (item.read ? '' : ' is-unread')}>
              <button
                type="button"
                className="private-inbox-entry"
                aria-pressed={selected}
                onClick={() => onSelect(item.id)}
              >
                <strong>
                  {item.priority === 'importante' && <Bell size={13} className="private-inbox-important-bell" aria-label="Aviso importante" />}
                  {!item.read && <>
                    <span className="private-inbox-unread-dot" aria-hidden="true" />
                    <span className="sr-only">No leído. </span>
                  </>}
                  {presentEconomicText(item.title)}
                </strong>
                <small>{sender?.name ?? item.senderPost ?? 'Presidencia'} · {formatCalendarDateShort(item.date)}</small>
              </button>
              <button
                type="button"
                className="private-inbox-delete"
                aria-label={`Borrar mensaje «${item.title}»`}
                title="Borrar mensaje"
                onClick={event => {
                  const row = event.currentTarget.parentElement;
                  const adjacent = row?.nextElementSibling ?? row?.previousElementSibling;
                  const nextFocus = adjacent?.querySelector<HTMLButtonElement>('.private-inbox-delete') ?? closeRef.current;
                  nextFocus?.focus();
                  onDelete(item.id);
                }}
              >
                <Trash2 size={15} aria-hidden="true" />
              </button>
            </li>;
          })}
        </ul>
        {dividerElement}
        {!message ? (
          <div className="private-inbox-empty">
            <div className="private-inbox-empty-card">
              <span className="private-inbox-empty-icon" aria-hidden="true"><MailOpen size={22} /></span>
              <strong>Selecciona una comunicación</strong>
              <p>Elige un mensaje de la lista para consultar su contenido completo y las actuaciones disponibles.</p>
            </div>
          </div>
        ) : (
          <article
            ref={readerRef}
            className="private-inbox-reader"
            onScroll={event => { scrollMemoryRef.current.reader = event.currentTarget.scrollTop; }}
          >
            <div className="private-inbox-message-shell">
              <header className="private-inbox-sender-header">
                {person ? <>
                  <PersonalityPortraitButton
                    className="private-inbox-reader-portrait"
                    person={person}
                    state={state}
                    onOpen={onOpenProfile}
                  />
                  <div className="private-inbox-sender-info">
                    <button
                      type="button"
                      className="private-inbox-sender-name"
                      onClick={() => onOpenProfile(person.id)}
                    >
                      {person.name}
                    </button>
                    <small>{message.senderPost ?? contactRole(state.civic, person)}</small>
                  </div>
                </> : (
                  <>
                    <div className="private-inbox-institutional-icon" aria-hidden="true">
                      <Building2 size={20} />
                    </div>
                    <div className="private-inbox-sender-info">
                      <strong className="private-inbox-sender-institutional">{message.senderPost ?? 'Presidencia'}</strong>
                      <small>Comunicación institucional</small>
                    </div>
                  </>
                )}
                <div className="private-inbox-sender-meta">
                  {message.priority === 'importante' && (
                    <span className="private-inbox-important-badge">
                      <Bell size={11} aria-hidden="true" />
                      Importante
                    </span>
                  )}
                  <time dateTime={message.date}>{formatCalendarDateShort(message.date)}</time>
                </div>
              </header>

              <h3 className="private-inbox-message-title">{presentEconomicText(message.title)}</h3>

              <div className="private-inbox-message-body">
                {presentEconomicText(message.body).split('\n').map((line, index) => (
                  <p key={index}>
                    <EntityLinkedText state={state} value={line} references={message.references ?? []} onReference={onReference} />
                  </p>
                ))}
              </div>

              {message.briefing?.facts?.length ? (
                <section className="private-inbox-brief" aria-label="Datos del informe">
                  {message.briefing.period && <p>{message.briefing.period}</p>}
                  <dl>
                    {message.briefing.facts.map(fact => {
                      const amount = formatMagnitude(fact.value, fact.unit);
                      return <div key={fact.label} title={[fact.explanation, amount.exact].filter(Boolean).join(' · ')}>
                        <dt>{fact.label}</dt>
                        <dd>{amount.main}{amount.unitLabel && <small>{amount.unitLabel}</small>}</dd>
                      </div>;
                    })}
                  </dl>
                </section>
              ) : null}

              {!!uniqueReferences.length && (
                <nav className="private-inbox-references" aria-label="Referencias del mensaje">
                  {uniqueReferences.map(ref => (
                    <button
                      type="button"
                      key={ref.kind + ':' + ref.id}
                      className={`private-inbox-ref-tag private-inbox-ref-tag--${referenceTagTone(ref)}`}
                      title={referenceUnavailableReason(state, ref)}
                      onClick={() => onReference(ref)}
                    >
                      {newsReferenceLabel(state, ref)}
                    </button>
                  ))}
                </nav>
              )}

              {pressLinks.length > 0 && (
                <nav className="private-inbox-references" aria-label="Despachos citados">
                  {pressLinks.map(({ reference, title }) => title
                    ? <button type="button" className="private-inbox-ref-tag" key={reference.id} onClick={() => onReference(reference)}>
                      Crónica · {title}
                    </button>
                    : <small key={reference.id}>El despacho citado ya no se conserva.</small>)}
                </nav>
              )}

              {initiative && (
                <>{!initiative.hiddenFromInbox && <button type="button" className="private-inbox-btn-secondary" onClick={() =>
                  onSessionLayoutChange({ tab: 'initiatives', initiativeId: initiative.id })}>Abrir seguimiento de la iniciativa</button>}
                <InitiativeDetails
                  state={state}
                  entry={initiative}
                  geography={geography}
                  onReference={onReference}
                  onOpenProfile={onOpenProfile}
                  onRequestMeeting={onRequestMeeting}
                  {...initiativeActions}
                />
                </>
              )}

              {invitation && (
                <section className="private-inbox-invitation" aria-label="Invitación de reunión">
                  <header className="private-inbox-invitation-head">
                    <span className="private-inbox-invitation-icon" aria-hidden="true">
                      <CalendarClock size={18} />
                    </span>
                    <div className="private-inbox-invitation-title">
                      <small>{invitation.extraordinary ? 'CONVOCATORIA EXTRAORDINARIA' : 'SOLICITUD DE ENCUENTRO'}</small>
                      <strong>{invitation.extraordinary ? 'Reunión extraordinaria' : 'Propuesta de reunión discreta'}</strong>
                    </div>
                    {appointment && (
                      <span className={'private-inbox-invitation-status' + (appointment.status === 'cancelled' ? ' is-cancelled' : ' is-scheduled')}>
                        {appointment.status === 'cancelled' ? 'Cancelada' : appointment.status === 'completed' ? 'Celebrada'
                          : appointment.status === 'active' ? 'En curso' : 'En agenda'}
                      </span>
                    )}
                  </header>

                  <div className="private-inbox-invitation-details">
                    <span className="private-inbox-invitation-chip">
                      <Calendar size={13} aria-hidden="true" />
                      {formatCalendarDateShort(invitation.date)}
                    </span>
                    <span className="private-inbox-invitation-chip">
                      <Clock size={13} aria-hidden="true" />
                      {MEETING_SLOTS[invitation.slot].label}
                    </span>
                    <span className="private-inbox-invitation-chip">{appointment?.meeting?.duration
                      ?? meetingDuration(invitation)} min</span>
                  </div>

                  {appointment ? (
                    <><p className="private-inbox-invitation-note">
                      {appointment.status === 'cancelled'
                        ? 'Esta cita figura como cancelada en la agenda presidencial.'
                        : appointment.status === 'completed' ? 'La cita ya se ha celebrado.' : 'La cita ya está registrada en la agenda presidencial.'}
                    </p><button type="button" className="private-inbox-btn-secondary"
                      onClick={() => onReference({ kind: 'agenda-event', id: appointment.id })}>Ver cita en la agenda</button></>
                  ) : (
                    <>
                      {invitationReason && (
                        <p className="private-inbox-invitation-reason">
                          <AlertCircle size={14} aria-hidden="true" />
                          <span>{invitationReason}</span>
                        </p>
                      )}
                      <div className="private-inbox-invitation-actions">
                        <button
                          type="button"
                          className="private-inbox-btn-primary"
                          disabled={!!invitationReason}
                          onClick={() => onAccept(message.id)}
                        >
                          {invitation.proposalId ? 'Aceptar alternativa' : 'Aceptar cita'}
                        </button>
                        {invitation.proposalId ? <button type="button" className="private-inbox-btn-secondary" disabled={!!invitationReason}
                          onClick={() => onDeclineAlternative(invitation.proposalId!)}>Rechazar alternativa</button> : !invitation.extraordinary && person && (
                          <button
                            type="button"
                            className="private-inbox-btn-secondary"
                            onClick={() => onRequestMeeting(message.senderId)}
                          >
                            Solicitar otra fecha
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </section>
              )}
            </div>
          </article>
        )}
      </div>
    )}

    {RESIZE_EDGES.map(edge => (
      <div
        key={edge}
        className={`private-inbox-resize private-inbox-resize--${edge}`}
        aria-hidden="true"
        onPointerDown={startResize(edge)}
        onPointerMove={moveResize}
        onPointerUp={stopResize}
        onPointerCancel={stopResize}
        onLostPointerCapture={stopResize}
      />
    ))}
  </section>;
}
