import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, ScrollText } from 'lucide-react';
import { formatSpanishNumber } from '../game/concepts';
import { meetingDuration, meetingTone, meetingTurns, type MeetingTone, type MeetingTurn } from '../game/meetingSession';
import type { GameState, PoliticalContact, ScheduledEvent } from '../game/types';
import { Explain } from './Explain';

const toneIcons = { favorable: ArrowUpRight, neutro: ArrowRight, desfavorable: ArrowDownRight };
const speeds = ['Normal', 'Rápida', 'Instantánea'] as const;
type ReadingSpeed = typeof speeds[number];
const stepDelay: Record<ReadingSpeed, number> = { Normal: 22, Rápida: 9, Instantánea: 0 };
const decisions = { acuerdo: 'Acuerdo alcanzado', contraoferta: 'Ha hecho una contrapropuesta', rechazo: 'La propuesta queda sin acuerdo', retirada: 'Propuesta retirada' };

function Reading({ tone, children }: { tone: MeetingTone; children: string }) {
  const Icon = toneIcons[tone];
  return <span className="meeting-reading" data-tone={tone}><Icon size={16} aria-hidden="true" />{children}</span>;
}

function DialogueLine({ speaker, value, player, full }: { speaker: string; value: string; player?: boolean; full?: string }) {
  return <blockquote className="meeting-dialogue-line" data-player={!!player}>
    <cite>{speaker}</cite>
    <p aria-hidden={full ? true : undefined}>{value}</p>
    {full && <span className="sr-only">{full}</span>}
  </blockquote>;
}

export function MeetingTranscript({ state, person, appointment, onCommitment, onAgreement }: {
  state: GameState; person: PoliticalContact; appointment: ScheduledEvent; onCommitment: (id: string) => void;
  onAgreement?: (id: string) => void;
}) {
  const turns = meetingTurns(appointment);
  const meeting = appointment.meeting;
  const completed = appointment.status === 'completed';
  const newest = turns.at(-1);
  const [speed, setSpeed] = useState<ReadingSpeed>(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'Instantánea' : 'Normal');
  const [reveal, setReveal] = useState<{ id: string; chars: number }>();
  const lastSeen = useRef(newest?.id);
  const reader = useRef<HTMLDivElement>(null);
  const atEnd = useRef(!completed);
  const length = newest ? newest.opening.length + newest.reply.length : 0;
  const playing = !completed && reveal && reveal.id === newest?.id && reveal.chars < length && speed !== 'Instantánea';
  useLayoutEffect(() => {
    if (newest?.id === lastSeen.current) return;
    lastSeen.current = newest?.id;
    setReveal(newest && { id: newest.id, chars: 0 });
  }, [newest?.id]);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setReveal(previous => previous && { ...previous, chars: Math.min(length, previous.chars + 2) }), stepDelay[speed]);
    return () => window.clearInterval(timer);
  }, [playing, speed, length, newest?.id]);

  useLayoutEffect(() => {
    const node = reader.current;
    if (node && atEnd.current) node.scrollTop = node.scrollHeight;
  }, [newest?.id, reveal?.chars, speed, completed]);

  const legacy = meeting?.session?.inheritedReplies ?? [];
  const greeting = meeting?.session?.greeting;
  const farewell = meeting?.session?.farewell;
  const renderRecorded = (turn: MeetingTurn) => {
    const showing = playing && turn.id === newest?.id;
    const chars = showing ? reveal!.chars : turn.opening.length + turn.reply.length;
    const replying = chars >= turn.opening.length;
    const finished = chars >= turn.opening.length + turn.reply.length;
    const commitments = [...new Set((turn.references ?? []).filter(row => row.kind === 'commitment').map(row => row.id))]
      .filter(id => state.civic.interlocution?.commitments.some(row => row.id === id));
    return <li key={turn.id} className="meeting-exchange" data-turn={turn.action}>
      <DialogueLine speaker="Tú" value={turn.opening.slice(0, chars) || '…'} full={showing ? turn.opening : undefined} player />
      {replying && <DialogueLine speaker={person.name} value={turn.reply.slice(0, chars - turn.opening.length) || '…'} full={showing ? turn.reply : undefined} />}
      {finished && <div className="meeting-exchange-note">
        {turn.decision && <strong>{decisions[turn.decision]}</strong>}
        <Reading tone={turn.tone}>{turn.reception}</Reading>
        {commitments.map(id => <button key={id} type="button" className="civic-action" onClick={() => onCommitment(id)}>
          <ScrollText size={14} aria-hidden="true" />Ver compromiso
        </button>)}
        {onAgreement && turn.references?.filter(ref => ref.kind === 'trade-agreement' && state.exchange?.agreements.some(deal => deal.id === ref.id))
          .map(ref => <button key={ref.id} type="button" className="civic-action" onClick={() => onAgreement(ref.id)}>
            <ScrollText size={14} aria-hidden="true" />Ver acuerdo internacional
          </button>)}
      </div>}
    </li>;
  };
  return <section className="meeting-transcript" aria-label="Diálogo del encuentro">
    <header className="meeting-transcript-header">
      <h3>Diálogo</h3>
      <div className="meeting-playback">
        {playing && <button type="button" onClick={() => setReveal({ id: newest!.id, chars: length })}>Mostrar todo</button>}
        {completed && farewell && <button type="button" onClick={() => {
          if (reader.current) reader.current.scrollTop = reader.current.scrollHeight;
        }}>Ir a la despedida</button>}
        {!completed && <label><span>Lectura</span><select aria-label="Velocidad del diálogo" value={speed} onChange={event => {
          const value = event.target.value as ReadingSpeed;
          setSpeed(value);
          if (value === 'Instantánea' && newest) setReveal({ id: newest.id, chars: length });
        }}>{speeds.map(value => <option key={value}>{value}</option>)}</select></label>}
      </div>
    </header>
    <div ref={reader} className="meeting-transcript-scroll atlas-scroll" tabIndex={0} aria-label="Intervenciones del encuentro" onScroll={event => {
      const { scrollHeight, scrollTop, clientHeight } = event.currentTarget;
      atEnd.current = scrollHeight - scrollTop - clientHeight < 48;
    }}>
      {!turns.length && !greeting && !legacy.length && !farewell && <p className="meeting-transcript-context">
        {meeting?.extraordinary ? appointment.notes : meeting?.custodyCaseId ? 'La visita penitenciaria está en curso.' : 'La reunión acaba de comenzar.'}
      </p>}
      <ol className="meeting-transcript-lines">
        {greeting && <li className="meeting-exchange meeting-exchange--greeting">
          <DialogueLine speaker="Tú" value={greeting.opening} player /><DialogueLine speaker={person.name} value={greeting.reply} />
        </li>}
        {!!legacy.length && <li className="meeting-exchange">
          <strong className="meeting-transcript-context">Respuestas anteriores de esta cita</strong>
          {legacy.map(reply => <DialogueLine key={reply} speaker={person.name} value={reply} />)}
        </li>}
        {turns.map(renderRecorded)}
        {farewell && <li className="meeting-exchange meeting-exchange--farewell">
          <DialogueLine speaker="Tú" value={farewell.opening} player /><DialogueLine speaker={person.name} value={farewell.reply} />
        </li>}
      </ol>
    </div>
    <span className="sr-only" role="status">{!playing && newest && `${person.name} responde. ${newest.reply} ${newest.reception}`}</span>
  </section>;
}

export function MeetingSummary({ appointment }: { appointment: ScheduledEvent }) {
  const session = appointment.meeting?.session;
  if (!session) return null;
  const turns = meetingTurns(appointment);
  const change = (session.closingRelation ?? session.openingRelation) - session.openingRelation;
  const agreements = turns.filter(turn => turn.decision === 'acuerdo').length;
  const rejected = turns.filter(turn => turn.decision === 'rechazo').length;
  const lastReply = turns.filter(turn => turn.responseTone).at(-1)?.responseTone;
  const tone = meetingTone(change);
  const title = agreements && tone === 'desfavorable' ? 'Un acuerdo en una conversación difícil'
    : tone === 'favorable' ? 'Un acercamiento positivo' : tone === 'desfavorable' ? 'Una conversación difícil'
      : agreements ? 'La reunión termina con un acuerdo' : 'La relación apenas cambia';
  const relation = tone === 'favorable' ? 'El trato durante el encuentro ha ayudado a mejorar vuestra relación.'
    : tone === 'desfavorable' ? 'La relación se ha resentido durante la conversación.'
      : 'La relación personal se mantiene prácticamente igual.';
  const recorded = formatSpanishNumber(session.openingRelation);
  const closed = formatSpanishNumber(session.closingRelation ?? session.openingRelation);
  return <section className="meeting-summary">
    <h3>{title}</h3>
    <Explain title="Relación personal al terminar" content={<span className="tooltip-copy">La valoración personal pasó de {recorded} a {closed} sobre 100 durante la cita. Recoge el trato y las consecuencias personales de lo que se hizo durante la reunión.</span>}>
      <Reading tone={tone}>{relation}</Reading>
    </Explain>
    {lastReply === 'desfavorable' && <p>Tu último comentario fue mal recibido.</p>}
    {!!agreements && <p>{agreements === 1 ? 'Se alcanzó un acuerdo.' : `Se alcanzaron ${agreements} acuerdos.`} Puedes revisar los términos en el diálogo.</p>}
    {!!rejected && <p>{rejected === 1 ? 'Una propuesta quedó sin acuerdo.' : `${rejected} propuestas quedaron sin acuerdo.`}</p>}
    <p className="meeting-summary-duration">Duración reservada · {meetingDuration(appointment.meeting)} min</p>
  </section>;
}
