import { useRef } from 'react';
import { CalendarDays, Globe2, UserRound } from 'lucide-react';
import { canRequestAppointmentWith } from '../game/appointments';
import { ordinaryDiplomacyPlan } from '../game/diplomacy/planning';
import { bilateralRelation } from '../game/diplomacy/relations';
import { missionCountries } from '../game/diplomacy/service';
import { foreignExecutive } from '../game/foreignLeaders';
import type { GameState, Nation, NewsReference } from '../game/types';
import { CountryChoice } from './CountryChoice';
import { ForeignRepresentation } from './CountryDiplomacy';
import { DiplomaticRelation } from './DiplomaticRelation';
import { ForeignActions } from './ForeignActions';
import { ForeignDiplomats } from './ForeignDiplomats';
import { MissionReading } from './ForeignMissionReading';
import { ForeignPolicyPanel, ForeignRelationReport } from './ForeignPolicyPanel';
import { NationFlag } from './NationFlag';
import type { FinanceUpdate } from './PublicFinance';

type Props = {
  state: GameState; countries: Nation[]; country: string; setCountry: (id: string) => void; update?: FinanceUpdate;
  onMeet: (id: string) => void; onSchedule: (id: string) => void; onReference?: (reference: NewsReference) => void;
  onWorks: () => void; onAgreements: () => void; onRestrictions?: () => void; visible: boolean;
};

export function ForeignServicePanel({ state, countries, country, setCountry, update, onMeet, onSchedule, onReference,
  onWorks, onAgreements, onRestrictions, visible }: Props) {
  const office = state.exterior!;
  const nation = state.nations[country];
  const leader = nation && foreignExecutive(state.civic, country)?.person;
  const relations = useRef<HTMLDivElement>(null);
  const policy = useRef<HTMLDivElement>(null);
  const diplomats = useRef<HTMLDivElement>(null);
  const plan = visible ? ordinaryDiplomacyPlan(state) : undefined;
  const active = office.missions.filter(mission => !mission.closed && missionCountries(state, mission.target).includes(country));

  return <>
    <nav className="foreign-local-nav" aria-label="Consultas de Diplomacia">
      <button type="button" className="civic-link" onClick={() => relations.current?.scrollIntoView({ block: 'start' })}>Relaciones bilaterales</button>
      <button type="button" className="civic-link" onClick={() => policy.current?.scrollIntoView({ block: 'start' })}>Política exterior ordinaria</button>
      <button type="button" className="civic-link" onClick={() => diplomats.current?.scrollIntoView({ block: 'start' })}>Diplomáticos del Servicio Exterior</button>
    </nav>
    <div ref={relations} className="foreign-scroll-target">
      <section className="transport-section foreign-section" aria-label="Relaciones bilaterales">
        <h3>Relaciones bilaterales</h3>
        <CountryChoice label="Consultar un país" countries={countries} value={country} onChange={setCountry} />
        {nation && bilateralRelation(state, country) !== undefined && <>
          <div className="foreign-country-title">
            <NationFlag nation={nation} size="lg" showInfo={false} /><strong>{nation.name}</strong>
            <DiplomaticRelation state={state} nationId={country} />
          </div>
          <ForeignRelationReport state={state} country={country} plan={plan} />
          <ForeignRepresentation state={state} nationId={country} />
          {active.map(mission => <MissionReading key={mission.id} state={state} mission={mission} compact />)}
          <div className="foreign-links">
            {onReference && <button type="button" className="civic-link" onClick={() => onReference({ kind: 'nation', id: country })}><Globe2 size={15} aria-hidden="true" /> Ficha del país</button>}
            {leader && <button type="button" className="civic-link" onClick={() => onMeet(leader.id)}><UserRound size={15} aria-hidden="true" /> {leader.name}</button>}
            {canRequestAppointmentWith(state, leader) && <button type="button" className="civic-link" onClick={() => onSchedule(leader.id)}><CalendarDays size={15} aria-hidden="true" /> Solicitar reunión</button>}
            <button type="button" className="civic-link" onClick={onAgreements}>Acuerdos con {nation.name}</button>
            <button type="button" className="civic-link" onClick={onWorks}>Obras en {nation.name}</button>
            {onRestrictions && <button type="button" className="civic-link" onClick={onRestrictions}>Consultar restricciones comerciales</button>}
          </div>
          <ForeignActions key={country} state={state} country={country} update={update} />
        </>}
      </section>
    </div>
    <div ref={policy} className="foreign-scroll-target">
      <ForeignPolicyPanel state={state} current={plan} update={update}
        onCountry={id => { setCountry(id); relations.current?.scrollIntoView({ block: 'start' }); }} onReference={onReference} />
    </div>
    <div ref={diplomats} className="foreign-scroll-target">
      <ForeignDiplomats state={state} country={country} countries={countries} update={update} onMeet={onMeet} onSchedule={onSchedule} />
    </div>
  </>;
}
