import { CalendarDays } from 'lucide-react';
import { agreementsWith } from '../game/diplomacy/agreements';
import { bilateralRelation } from '../game/diplomacy/relations';
import { missionCountries } from '../game/diplomacy/service';
import { openTradeAgreement } from '../game/exchange/agreementRecords';
import { foreignExecutive } from '../game/foreignLeaders';
import type { GameState, NewsReference } from '../game/types';
import { MissionReading } from './ForeignMissionReading';
import { ForeignRelationReport } from './ForeignPolicyPanel';
import { ForeignRepresentation } from './ForeignRepresentation';
import { InternationalAgreement } from './InternationalAgreement';
import './foreignAffairs.css';

export function CountryDiplomacy({ state, nationId, focusAgreement, onSchedule, onReference }: {
  state: GameState; nationId: string; focusAgreement?: string;
  onSchedule?: (id: string) => void; onReference?: (reference: NewsReference) => void;
}) {
  if (bilateralRelation(state, nationId) === undefined) return null;
  const leader = foreignExecutive(state.civic, nationId)?.person;
  const visible = agreementsWith(state, nationId).filter(deal => deal.id === focusAgreement
    || !deal.inherited && openTradeAgreement(deal, state.currentDate));
  const missions = state.exterior?.missions.filter(mission => !mission.closed && missionCountries(state, mission.target).includes(nationId)) ?? [];
  return <section className="civic-panel foreign-country">
    <h3>Diplomacia y acuerdos</h3>
    <ForeignRepresentation state={state} nationId={nationId} />
    <ForeignRelationReport state={state} country={nationId} />
    {missions.map(mission => <MissionReading key={mission.id} state={state} mission={mission} compact />)}
    {visible.length ? visible.map(deal => <InternationalAgreement key={deal.id} state={state} deal={deal} focused={focusAgreement === deal.id}
      onSchedule={onSchedule} onReference={onReference} />) : <p className="civic-muted">No hay acuerdos vigentes ni pendientes de entrar en vigor.</p>}
    <div className="foreign-links">
      {leader && onSchedule && <button className="civic-link" type="button" onClick={() => onSchedule(leader.id)}>
        <CalendarDays size={15} /> Solicitar reunión con {leader.name}
      </button>}
    </div>
  </section>;
}
