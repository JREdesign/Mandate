import { CalendarDays, Landmark } from 'lucide-react';
import { agreementsWith } from '../game/diplomacy/agreements';
import { bilateralRelation } from '../game/diplomacy/relations';
import { foreignRepresentationContext, missionCountries, operationalPosts } from '../game/diplomacy/service';
import { foreignExecutive } from '../game/foreignLeaders';
import type { GameState, NewsReference } from '../game/types';
import { Explain } from './Explain';
import { MissionReading } from './ForeignMissionReading';
import { ForeignRelationReport } from './ForeignPolicyPanel';
import { quantity } from './IndicatorCharts';
import { InternationalAgreement } from './InternationalAgreement';
import './foreignAffairs.css';

export function ForeignRepresentation({ state, nationId }: { state: GameState; nationId: string }) {
  const post = state.exterior?.posts[nationId];
  if (!post) return <p className="civic-muted">No hay embajada ni consulados propios en este país.</p>;
  const status = post.recall === 'retirada' ? 'Representación retirada' : post.recall === 'consultas' ? 'Representación en consultas' : 'Representación en servicio';
  const context = foreignRepresentationContext(state);
  const actual = operationalPosts(state, nationId, context);
  return <div className="foreign-representation">
    <Landmark size={20} aria-hidden="true" />
    <div><strong>{status}</strong>
      <p>{post.embassy > 1 ? 'Una embajada ampliada' : post.embassy ? 'Una embajada' : 'Sin embajada'} · {post.consulates === 1 ? 'Un consulado' : `${post.consulates} consulados`}</p>
      <Explain title="Funcionamiento de la representación" content={`La embajada dispone de ${post.embassy} unidades de capacidad instalada y los consulados suman ${post.consularCapacity}. La cifra compara el funcionamiento actual con el máximo que el servicio exterior puede aprovechar en un país. La plantilla, el mantenimiento, el estado de las sedes y la coordinación consular influyen en lo que aporta la red.`}>
        <span>{quantity(actual * 100, 0)} % de capacidad operativa respecto al máximo de referencia</span>
      </Explain>
      {post.recall === 'retirada' ? <p>Las sedes siguen en el inventario y ahora están fuera de servicio.</p>
        : <p>{context.staffing < 1 ? 'La plantilla disponible limita la actividad de la red. ' : ''}
          {context.maintenance < .9 ? 'Los pagos de mantenimiento resultan insuficientes para sostener su funcionamiento habitual.' : ''}</p>}
    </div>
  </div>;
}

export function CountryDiplomacy({ state, nationId, focusAgreement, onSchedule, onReference }: {
  state: GameState; nationId: string; focusAgreement?: string;
  onSchedule?: (id: string) => void; onReference?: (reference: NewsReference) => void;
}) {
  if (bilateralRelation(state, nationId) === undefined) return null;
  const leader = foreignExecutive(state.civic, nationId)?.person;
  const visible = agreementsWith(state, nationId).filter(deal => deal.id === focusAgreement || deal.accepted && !deal.cancelled && deal.end > state.currentDate);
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
