import { useRef } from 'react';
import { CalendarDays, Handshake, History, Landmark, Scale, UserRound } from 'lucide-react';
import { canRequestAppointmentWith } from '../game/appointments';
import type { ForeignAction } from '../game/diplomacy/actions';
import { ordinaryDiplomacyPlan } from '../game/diplomacy/planning';
import { alliedTreaty, bilateralRelation } from '../game/diplomacy/relations';
import { missionCountries } from '../game/diplomacy/service';
import { foreignExecutive } from '../game/foreignLeaders';
import type { GameState, Nation, NewsReference } from '../game/types';
import { CountryChoice } from './CountryChoice';
import { ForeignRepresentation } from './ForeignRepresentation';
import { DiplomaticAlly, DiplomaticRelation } from './DiplomaticRelation';
import { ForeignActions } from './ForeignActions';
import { ForeignDiplomats } from './ForeignDiplomats';
import { MissionReading } from './ForeignMissionReading';
import { ForeignMonthlyForecast, ForeignPolicyPanel, ForeignRelationReport } from './ForeignPolicyPanel';
import { NationReference } from './NationReference';
import type { FinanceUpdate } from './PublicFinance';

type Props = {
  state: GameState; countries: Nation[]; country: string; setCountry: (id: string) => void; update?: FinanceUpdate;
  onMeet: (id: string) => void; onSchedule: (id: string) => void; onReference?: (reference: NewsReference) => void;
  onWorks: () => void; onAgreements: () => void; onRestrictions?: () => void; visible: boolean;
  initialAction?: ForeignAction;
};

export function ForeignServicePanel({ state, countries, country, setCountry, update, onMeet, onSchedule, onReference,
  onWorks, onAgreements, onRestrictions, visible, initialAction }: Props) {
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
        {nation && bilateralRelation(state, country) !== undefined && <article key={country} className="foreign-bilateral" aria-label={`Diplomacia con ${nation.name}`}>
          <header className="foreign-bilateral-heading">
            <NationReference className="foreign-bilateral-identity" nation={nation} size="lg" onReference={onReference}
              note={alliedTreaty(state, country) && <DiplomaticAlly />} />
            <div className="foreign-bilateral-score"><DiplomaticRelation state={state} nationId={country} prominent showAlliance={false} /></div>
          </header>
          <div className="foreign-bilateral-indicators">
            <ForeignRepresentation state={state} nationId={country} compact />
            <ForeignMonthlyForecast state={state} country={country} plan={plan} />
          </div>
          <ForeignActions state={state} country={country} update={update} initialAction={initialAction} />
          <div className="foreign-country-tools" role="group" aria-label={`Herramientas para ${nation.name}`}>
            {leader && <button type="button" className="civic-link" title={leader.name} onClick={() => onMeet(leader.id)}><UserRound size={15} aria-hidden="true" /> Consultar gobernante</button>}
            {canRequestAppointmentWith(state, leader) && <button type="button" className="civic-link" onClick={() => onSchedule(leader.id)}><CalendarDays size={15} aria-hidden="true" /> Solicitar reunión</button>}
            <button type="button" className="civic-link" onClick={onAgreements}><Handshake size={15} aria-hidden="true" /> Consultar acuerdos</button>
            <button type="button" className="civic-link" onClick={onWorks}><Landmark size={15} aria-hidden="true" /> Gestionar representación</button>
            {onRestrictions && <button type="button" className="civic-link" onClick={onRestrictions}><Scale size={15} aria-hidden="true" /> Restricciones comerciales</button>}
            <details className="foreign-country-history">
              <summary className="civic-link"><History size={15} aria-hidden="true" /> Historial diplomático</summary>
              <ForeignRelationReport state={state} country={country} />
              {active.length > 0 && <div className="foreign-country-missions">
                <h4>Misiones en curso</h4>
                {active.map(mission => <MissionReading key={mission.id} state={state} mission={mission} compact onReference={onReference} />)}
              </div>}
            </details>
          </div>
        </article>}
      </section>
    </div>
    <div ref={policy} className="foreign-scroll-target">
      <ForeignPolicyPanel state={state} current={plan} update={update}
        onCountry={id => { setCountry(id); relations.current?.scrollIntoView({ block: 'start' }); }} onReference={onReference} />
    </div>
    <div ref={diplomats} className="foreign-scroll-target">
      <ForeignDiplomats state={state} country={country} countries={countries} update={update} onMeet={onMeet} onSchedule={onSchedule}
        onReference={onReference} visible={visible} />
    </div>
  </>;
}
