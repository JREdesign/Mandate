import { CalendarClock } from 'lucide-react';
import { legislativeWaitMessage, type LegislativeWait } from '../game/legislativeStability';
import './legislativeWait.css';

const reasons = {
  aprobada: 'Aprobación',
  rechazada: 'Rechazo',
  retirada: 'Retirada',
} as const;

export function LegislativeWaitNotice({ wait }: { wait: LegislativeWait }) {
  return <div className="legislative-wait" role="status">
    <CalendarClock size={20} aria-hidden="true" />
    <p>
      <strong>Plazo antes de presentar otra propuesta</strong>
      <span>{reasons[wait.status]}: {wait.months} {wait.months === 1 ? 'mes de espera' : 'meses de espera'}</span>
      <span>{legislativeWaitMessage(wait)}</span>
    </p>
  </div>;
}
