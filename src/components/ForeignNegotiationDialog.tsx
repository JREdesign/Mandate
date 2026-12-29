import { CalendarDays, Handshake } from 'lucide-react';
import { canRequestAppointmentWith, counterOfferUnavailable } from '../game/appointments';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { foreignExecutive } from '../game/foreignLeaders';
import type { GameState, Nation } from '../game/types';
import { CountryChoice } from './CountryChoice';
import { TreasuryDialog } from './TreasuryDialog';

export function ForeignNegotiationDialog({ state, countries, partner, choosePartner, onClose, onSchedule, onMeet, suspended }: {
  state: GameState; countries: Nation[]; partner: string; choosePartner: (id: string) => void; onClose: () => void;
  onSchedule: (personId: string, partner: string) => void; onMeet: (personId: string) => void; suspended?: boolean;
}) {
  const executive = foreignExecutive(state.civic, partner);
  const leader = executive?.person;
  const existing = leader && state.agenda.some(event => event.meeting?.personId === leader.id
    && (event.status === 'active' || event.status === 'pending' || event.status === 'proposed' && !counterOfferUnavailable(state, event)));
  const blocked = !canTakeDirectExecutiveDecision(state) ? 'Para negociar en nombre del Estado necesitas ejercer la autoridad ejecutiva.'
    : !leader ? 'En este país aún no hay un gobernante identificado con quien negociar.'
      : !canRequestAppointmentWith(state, leader) ? 'El gobernante no está disponible para una reunión.' : undefined;

  return <TreasuryDialog title="Negociar un acuerdo" icon={Handshake} className="foreign-context-window" onClose={onClose}
    closeLabel="Cerrar preparación del acuerdo" suspended={suspended} footer={<>
      <button type="button" className="treasury-action" onClick={onClose}>Volver</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!!blocked} onClick={() => {
        if (!leader || blocked) return;
        onClose();
        if (existing) onMeet(leader.id);
        else onSchedule(leader.id, partner);
      }}><CalendarDays size={16} aria-hidden="true" />{existing ? 'Consultar cita' : 'Solicitar reunión'}</button>
    </>}>
    <div className="foreign-negotiation-form">
      <CountryChoice label="País con el que negociar" countries={countries} value={partner} onChange={choosePartner} />
      {leader && <p><strong>{leader.name}</strong> · {executive.role}</p>}
      {blocked ? <p className="civic-muted" role="status">{blocked}</p> : <p>{existing
        ? 'Ya tienes una cita con este interlocutor. En la reunión, abre Negociaciones para preparar el acuerdo.'
        : 'Solicita una reunión con su gobernante. En Negociaciones podrás elegir entre Diplomacia y Acuerdo comercial.'}</p>}
      <p className="civic-muted">Puedes plantear acuerdos comerciales y de suministro, cooperación, promoción de inversiones, alianzas y autorizaciones de representación.</p>
    </div>
  </TreasuryDialog>;
}
