import { CONVERSATION, isConversationAction } from '../game/conversationCatalog';
import { isFinanceAction } from '../game/finance/negotiation';
import { meetingTimeUsage, type MeetingTurn } from '../game/meetingSession';
import { MEETING_ACTIONS } from '../game/meetings';
import type { MeetingAction, ScheduledEvent } from '../game/types';
import { Explain } from './Explain';

function describeTurn(turn: MeetingTurn, custody: boolean) {
  const { action } = turn;
  const proposal = action === 'send' ? 'Enviar propuesta' : action === 'accept' ? 'Aceptar oferta'
    : action === 'refuse' ? turn.decision === 'retirada' ? 'Retirar propuesta' : 'Rechazar oferta' : undefined;
  if (proposal) return { title: turn.actionLabel ?? proposal, category: 'Propuestas y negociación' };
  if (!custody && isConversationAction(action)) return { title: CONVERSATION[action].title, category: CONVERSATION[action].family };
  const title = Object.hasOwn(MEETING_ACTIONS, action) ? MEETING_ACTIONS[action as MeetingAction].title : 'Intervención de la reunión';
  return { title, category: isFinanceAction(action) ? 'Propuestas y negociación' : 'Actuaciones directas o reservadas' };
}

function TimeSegment({ title, category, minutes, detail }: {
  title: string; category: string; minutes: number; detail?: string;
}) {
  return <span className="meeting-time-segment" data-category={category} style={{ flexGrow: minutes }}>
    <Explain title={title} preferAbove content={<span className="tooltip-copy">{detail ?? category} · {minutes} min</span>}>
      <span className="meeting-time-fill" aria-hidden="true" />
    </Explain>
  </span>;
}

export function MeetingTime({ appointment }: { appointment: ScheduledEvent }) {
  const { duration, used, remaining, inherited, turns } = meetingTimeUsage(appointment);
  return <div className="meeting-time">
    <div className="meeting-time-caption">
      <Explain title="Tiempo de la reunión" preferAbove content={<span className="tooltip-copy">Las intervenciones y las propuestas ocupan parte de la cita. Leer, consultar fichas y preparar borradores es gratis. El reloj está en pausa y, al terminar, transcurre toda la reserva, incluso si te queda tiempo.</span>}>
        {used} de {duration} min empleados
      </Explain>
      <strong aria-live="polite" aria-atomic="true">{remaining > 0 ? `Quedan ${remaining} min` : 'No queda tiempo'}</strong>
    </div>
    <div className="meeting-time-track" role="group" aria-label="Distribución del tiempo de la reunión">
      {inherited > 0 && <TimeSegment title="Intervenciones anteriores" category="Tiempo estimado" minutes={inherited}
        detail="Tiempo estimado a partir del guardado anterior" />}
      {turns.map(({ turn, minutes }) => <TimeSegment key={turn.id} {...describeTurn(turn, !!appointment.meeting?.custodyCaseId)} minutes={minutes} />)}
      {remaining > 0 && <TimeSegment title="Tiempo disponible" category="Tiempo disponible" minutes={remaining} detail="Para las intervenciones que quedan" />}
    </div>
  </div>;
}
