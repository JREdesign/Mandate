import { useMemo, useState } from 'react';
import { Globe2, Handshake, Landmark, UsersRound } from 'lucide-react';
import { addMonths, formatCalendarDateShort } from '../game/calendar';
import { LAW_BY_ID } from '../game/civicData';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { evaluateConstruction, proposeConstruction } from '../game/construction';
import { FOREIGN_LAWS } from '../game/diplomacy/laws';
import { foreignAdvice } from '../game/diplomacy/operations';
import { activeAgreement, bilateralRelation } from '../game/diplomacy/relations';
import { internationalAgreements } from '../game/diplomacy/scenario';
import { activeForeignEnvoys, foreignAreas, foreignDirectives, setForeignFunding } from '../game/diplomacy/service';
import type { ForeignArea, ForeignFacility } from '../game/diplomacy/types';
import { ministryPlans } from '../game/finance/spending';
import { foreignExecutive } from '../game/foreignLeaders';
import type { MinistryFocusTab } from '../game/navigation';
import type { ThematicLayerId } from '../game/thematicLayers';
import type { AppointmentTarget, GameState, Nation } from '../game/types';
import { BudgetAllocations, BudgetAssignmentDialog } from './BudgetAllocationControl';
import type { LegislationActions } from './CivicWorkspace';
import { ConstructionMetric } from './ConstructionAssessment';
import { constructionMonth, money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { ConstructionProjects } from './ConstructionProjects';
import { DiplomaticRelation } from './DiplomaticRelation';
import type { BusinessNavigation } from './EnterprisePanels';
import { CountryChoice, ForeignServicePanel } from './ForeignServicePanel';
import { InternationalAgreement, agreementName, agreementStatus } from './InternationalAgreement';
import { LawCatalogue } from './LawCatalogue';
import { LawHistoryWindow } from './LawHistoryWindow';
import { MinisterAdviceWindow } from './MinisterAdviceWindow';
import { MinisterialWindow, ministerialTabs, ministerIdentity } from './MinisterialWindow';
import { NationFlag } from './NationFlag';
import type { FinanceUpdate } from './PublicFinance';
import { Agreements } from './TradePanel';
import './transportPortfolio.css';
import './foreignAffairs.css';

const tabs = ministerialTabs('exteriores');
type Tab = (typeof tabs)[number][0];
const groups = [
  { label: 'Organización del servicio exterior', laws: FOREIGN_LAWS.slice(0, 3) },
  { label: 'Acuerdos y política comercial', laws: [FOREIGN_LAWS[3], LAW_BY_ID.arancel] },
];

function ForeignBudget({ state, update, focused }: { state: GameState; update?: FinanceUpdate; focused?: ForeignArea }) {
  const [dialog, open] = useState<ForeignArea>();
  const plan = ministryPlans(state).exteriores.exterior!;
  const selected = plan.lines.find(line => line.id === dialog);
  const editable = !!update && canTakeDirectExecutiveDecision(state);
  const last = state.finance?.monthly.at(-1);
  return <section className="transport-section foreign-section">
    <h3>Asignaciones del servicio exterior</h3>
    <dl className="construction-objective-totals">
      <ConstructionMetric label="Gasto ordinario previsto" explanation="Suma doce asignaciones mensuales y doce nóminas con la plantilla y los precios actuales. Las obras se aprueban y contabilizan por separado.">{money(plan.monthly * 12)} al año</ConstructionMetric>
      <ConstructionMetric label="Nómina estimada" explanation="Incluye el salario del personal en servicio y el complemento de los enviados especiales. Los enviados ya cuentan en la plantilla total.">{money(plan.payroll)} al mes</ConstructionMetric>
      {last && <ConstructionMetric label="Último mes contabilizado" explanation="Gasto que ha registrado Hacienda en esta cartera. Incluye la nómina, las asignaciones ejecutadas y las obras realizadas durante el periodo.">
        {money(last.ministries.exteriores ?? 0)} · {constructionMonth(last.date)}
      </ConstructionMetric>}
    </dl>
    <BudgetAllocations lines={plan.lines} focusedArea={focused} canEdit={() => editable} onOpen={open}
      describe={line => ({ name: line.item, scope: foreignAreas[line.id].description })} />
    {dialog && selected && <BudgetAssignmentDialog name={selected.item} ministry="Asuntos Exteriores" scope={foreignAreas[dialog].description}
      current={selected.level} editable={editable} canConfirm={level => level !== selected.level} onClose={() => open(undefined)}
      getQuote={level => {
        const after = ministryPlans(state, undefined, undefined, undefined, undefined, { [dialog]: level }).exteriores.exterior?.lines.find(line => line.id === dialog);
        return after && { before: selected, after, change: (after.planned - selected.planned) * 12 };
      }}
      onConfirm={level => update?.(current => setForeignFunding(current, dialog, level))}
      context={<p>La asignación se aplica en los siguientes cierres mensuales. Hacienda realiza los pagos con los fondos disponibles.</p>} />}
  </section>;
}

function ForeignWorks({ state, countries, country, setCountry, controls, focus, onSchedule }: {
  state: GameState; countries: Nation[]; country: string; setCountry: (id: string) => void; controls?: ConstructionControls;
  focus?: ConstructionFocus; onSchedule: (id: string) => void;
}) {
  const post = state.exterior?.posts[country];
  const [facility, setFacility] = useState<ForeignFacility>('embajada');
  const [action, setAction] = useState<'construir' | 'ampliar'>(post?.embassy ? 'ampliar' : 'construir');
  const [units, setUnits] = useState(1);
  const proposal = { foreignCountry: country, facility, action, units };
  const assessment = evaluateConstruction(state, proposal);
  const { project, work } = assessment;
  const leader = foreignExecutive(state.civic, country)?.person;
  const changeCountry = (id: string) => {
    setCountry(id);
    setAction(facility === 'embajada' && state.exterior?.posts[id]?.embassy ? 'ampliar' : 'construir');
  };
  return <>
    <section className="transport-section foreign-section">
      <h3>Representación en el extranjero</h3>
      <div className="foreign-fields">
        <CountryChoice countries={countries} value={country} onChange={changeCountry} />
        <label className="foreign-field">Instalación<select value={facility} onChange={event => {
          const next = event.currentTarget.value as ForeignFacility;
          setFacility(next);
          setAction(next === 'embajada' && post?.embassy ? 'ampliar' : 'construir');
        }}><option value="embajada">Embajada</option><option value="consulado">Consulado</option></select></label>
        <label className="foreign-field">Actuación<select value={action} onChange={event => setAction(event.currentTarget.value as typeof action)}>
          <option value="construir">Construir</option><option value="ampliar">Ampliar</option>
        </select></label>
        <label className="foreign-field">{facility === 'consulado' && action === 'construir' ? 'Nuevos consulados' : 'Capacidad que se añade'}<select value={units}
          onChange={event => setUnits(Number(event.currentTarget.value))}>
          {[1, 2, 3].map(n => <option key={n} value={n}>{n} {facility === 'consulado' && action === 'construir' ? n === 1 ? 'sede' : 'sedes' : n === 1 ? 'unidad' : 'unidades'}</option>)}
        </select></label>
      </div>
      <p className="civic-muted">El personal y el mantenimiento determinan cuánto podrá funcionar la instalación cuando se entregue. La ejecución se contrata en el país receptor.</p>
      {assessment.error && <p role="status">{assessment.error}</p>}
      {assessment.error?.includes('autorización') && leader && <button type="button" className="civic-link" onClick={() => onSchedule(leader.id)}>Solicitar reunión para negociar la autorización</button>}
      {project?.ministry === 'exteriores' && work && <dl className="construction-objective-totals">
        <ConstructionMetric label="Coste comprometido" explanation="Importe que Hacienda reserva para pagar la obra según se realice. La estimación usa los precios del país receptor y la dimensión de la actuación.">{money(project.cost)}</ConstructionMetric>
        <ConstructionMetric label="Entrega estimada" explanation="Se calcula con los recursos del contratista local, la capacidad de gestión del ministerio y la tesorería actual. Se actualiza a medida que avanza la obra.">{project.due ? constructionMonth(project.due) : 'Sin fecha fiable'}</ConstructionMetric>
        <ConstructionMetric label="Capacidad adicional" explanation="Capacidad instalada que se incorporará cuando se complete la actuación. Ampliar una embajada conserva una sola sede.">{units} {units === 1 ? 'unidad' : 'unidades'}</ConstructionMetric>
        <ConstructionMetric label="Mantenimiento ordinario" explanation="Gasto anual de referencia que se añadirá a la partida de embajadas y consulados, antes de aplicar su asignación y según los precios actuales.">
          {money(units * (facility === 'embajada' ? .00029 : .00013) * (state.territorialEconomy?.priceIndex ?? 1) * 12)} al año
        </ConstructionMetric>
      </dl>}
      <button type="button" className="treasury-action treasury-primary" disabled={!project || !controls} onClick={() =>
        controls?.update(current => proposeConstruction(current, proposal))}>Aprobar y comprometer fondos</button>
    </section>
    {controls && <ConstructionProjects state={state} ministry="exteriores" update={controls.update} focusedId={focus?.projectId} />}
  </>;
}

type Props = LegislationActions & {
  focusLawId?: string; focusBudgetArea?: ForeignArea; focusTab?: MinistryFocusTab; focusForeignCountry?: string;
  onFinanceAction?: FinanceUpdate; onScheduleMeeting: (id: string) => void; onPickCandidate: (target: AppointmentTarget) => void;
  onClose: () => void; constructionControls?: ConstructionControls; constructionFocus?: ConstructionFocus; modal?: boolean;
  businessNavigation?: BusinessNavigation; onThematic?: (id: ThematicLayerId) => void;
};

export function ForeignAffairsWindow({ focusLawId, focusBudgetArea, focusTab, focusForeignCountry, onFinanceAction, onScheduleMeeting,
  onPickCandidate, onClose, constructionControls, constructionFocus, businessNavigation, modal, onThematic, ...actions }: Props) {
  const { state, onMeet } = actions;
  const office = state.exterior!;
  const countries = useMemo(() => Object.values(state.nations).filter(nation => bilateralRelation(state, nation.id) !== undefined)
    .sort((a, b) => a.name.localeCompare(b.name, 'es')), [state.nations, state.exchange?.abroad, state.playerNationId]);
  const targetProject = state.construction?.projects.find(project => project.id === constructionFocus?.projectId);
  const defaultCountry = countries.find(nation => nation.id === focusForeignCountry)?.id
    ?? (targetProject?.ministry === 'exteriores' ? targetProject.foreignWork.country : undefined)
    ?? countries.find(nation => foreignExecutive(state.civic, nation.id) && office.posts[nation.id])?.id ?? countries[0]?.id ?? '';
  const initialTab = focusBudgetArea ? 'presupuestos' : constructionFocus ? 'construccion'
    : focusLawId ? 'legislacion' : tabs.find(([id]) => id === focusTab)?.[0] ?? 'resumen';
  const [tab, setTab] = useState<Tab>(initialTab);
  const [country, setCountry] = useState(defaultCountry);
  const [agreementCountry, setAgreementCountry] = useState('');
  const [agreementFilter, setAgreementFilter] = useState('vigentes');
  const [restriction, setRestriction] = useState<string>();
  const [historyId, setHistoryId] = useState<string>();
  const [adviceOpen, setAdviceOpen] = useState(false);
  const { minister, office: officeTitle } = ministerIdentity(state, 'exteriores');
  const assessment = foreignAdvice(state);
  const references = businessNavigation?.reference;
  const deals = internationalAgreements(state);
  const current = deals.filter(deal => activeAgreement(deal, state.currentDate));
  const allies = current.filter(deal => deal.kind === 'alianza');
  const envoys = activeForeignEnvoys(state);
  const missions = office.missions.filter(mission => !mission.closed);
  const busy = new Set(missions.map(mission => mission.personId));
  const embassies = Object.values(office.posts).filter(post => post.embassy > 0).length;
  const consulates = Object.values(office.posts).reduce((sum, post) => sum + post.consulates, 0);
  const notable = current.filter(deal => deal.deliveries?.at(-1)?.reason || deal.end <= addMonths(state.currentDate, 6))
    .sort((a, b) => a.end.localeCompare(b.end));
  const standings = countries.map(nation => ({ nation, relation: bilateralRelation(state, nation.id)! }))
    .sort((a, b) => a.relation - b.relation);
  const filtered = deals.filter(deal => (!agreementCountry || deal.partner === agreementCountry) && (agreementFilter === 'todos'
    || agreementFilter === 'vigentes' && activeAgreement(deal, state.currentDate)
    || agreementFilter === 'pendientes' && agreementStatus(state, deal) === 'Pendiente de entrada en vigor'
    || agreementFilter === 'incidencias' && activeAgreement(deal, state.currentDate) && !!deal.deliveries?.at(-1)?.reason));
  return <>
    <MinisterialWindow state={state} ministry="exteriores" icon={<Globe2 size={23} />} modal={modal} tabs={tabs} active={tab} onTab={setTab}
      brief={{ assessment }} onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting}
      onAdvice={() => setAdviceOpen(true)}>
      {tab === 'resumen' && <>
        <section className="transport-section foreign-section">
          <h3>Relaciones con el mundo</h3>
          <p>La directriz vigente es «{foreignDirectives[office.directive].label.toLocaleLowerCase('es')}». {foreignDirectives[office.directive].detail}</p>
          <div className="foreign-overview">
            <button type="button" className="foreign-overview-item" onClick={() => { setAgreementCountry(''); setTab('acuerdos'); }}>
              <Handshake size={20} /><span><b>{allies.length} tratados de alianza vigentes</b><small>{current.length} acuerdos y medidas vigentes en total</small></span>
            </button>
            <button type="button" className="foreign-overview-item" onClick={() => setTab('construccion')}>
              <Landmark size={20} /><span><b>{embassies} embajadas y {consulates} consulados</b><small>Incluye las sedes retiradas o en consultas</small></span>
            </button>
            <button type="button" className="foreign-overview-item" onClick={() => setTab('diplomacia')}>
              <UsersRound size={20} /><span><b>{quantity(office.workforce.trained, 0)} profesionales en el servicio exterior</b><small>{envoys.filter(person => !busy.has(person.id) && !person.custodyCaseId).length} enviados disponibles · {missions.length} misiones en curso</small></span>
            </button>
          </div>
          <div className="foreign-links">
            {onThematic && <button type="button" className="treasury-action" onClick={() => onThematic('relaciones-diplomaticas')}>Ver mapa diplomático</button>}
            <button type="button" className="treasury-action" onClick={() => setTab('presupuestos')}>Consultar financiación</button>
          </div>
        </section>
        {standings.length > 0 && <section className="transport-section foreign-section"><h3>Relaciones destacadas</h3>
          <div className="foreign-standings">
            {[...standings.filter(row => row.relation > 60).slice(-3).reverse(), ...standings.filter(row => row.relation < 45).slice(0, 3)]
              .map(({ nation }) => <button type="button" key={nation.id} className="foreign-country-title" onClick={() => { setCountry(nation.id); setTab('diplomacia'); }}>
                <NationFlag nation={nation} showInfo={false} /><span>{nation.name}</span><DiplomaticRelation state={state} nationId={nation.id} />
              </button>)}
            {!standings.some(row => row.relation > 60 || row.relation < 45) && <p className="civic-muted">Las relaciones se mantienen cerca de la neutralidad.</p>}
          </div>
        </section>}
        <section className="transport-section foreign-section"><h3>Acuerdos que requieren atención</h3>
          {notable.length ? <ul>{notable.slice(0, 4).map(deal => <li key={deal.id}>
            <button type="button" className="civic-link" onClick={() => references ? references({ kind: 'trade-agreement', id: deal.id })
              : (setAgreementCountry(deal.partner), setTab('acuerdos'))}>{agreementName(deal)} · {state.nations[deal.partner].name}</button>
            <p>{deal.deliveries?.at(-1)?.reason ? 'La última entrega fue incompleta.' : `Vence el ${formatCalendarDateShort(deal.end)}.`}</p>
          </li>)}</ul> : <p className="civic-muted">No hay vencimientos durante los próximos seis meses ni entregas incompletas en el último cierre.</p>}
        </section>
      </>}
      {tab === 'legislacion' && <LawCatalogue {...actions} groups={groups} focusLawId={focusLawId} ministry="exteriores" onHistory={setHistoryId} />}
      {tab === 'presupuestos' && <ForeignBudget state={state} update={onFinanceAction} focused={focusBudgetArea} />}
      {tab === 'construccion' && <ForeignWorks state={state} countries={countries} country={country} setCountry={setCountry}
        controls={constructionControls} focus={constructionFocus} onSchedule={onScheduleMeeting} />}
      {tab === 'diplomacia' && <ForeignServicePanel state={state} countries={countries} country={country} setCountry={setCountry}
        onMeet={onMeet} onSchedule={onScheduleMeeting} update={onFinanceAction} onReference={references}
        onWorks={() => setTab('construccion')} onAgreements={() => { setAgreementCountry(country); setAgreementFilter('todos'); setTab('acuerdos'); }}
        onRestrictions={businessNavigation && (() => { setRestriction(country); setTab('acuerdos'); })} />}
      {tab === 'acuerdos' && <section className="transport-section foreign-section">
        <h3>Acuerdos internacionales</h3>
        {businessNavigation && <details open={!!restriction} className="foreign-action-picker">
          <summary>Tramitar o revisar una restricción comercial</summary>
          <Agreements key={restriction ?? 'restricciones'} state={state} navigation={businessNavigation} focusCountry={restriction} />
        </details>}
        <div className="foreign-fields">
          <label className="foreign-field">País asociado<select value={agreementCountry} onChange={event => setAgreementCountry(event.currentTarget.value)}>
            <option value="">Todos los países</option>{countries.filter(nation => deals.some(deal => deal.partner === nation.id))
              .map(nation => <option key={nation.id} value={nation.id}>{nation.name}</option>)}
          </select></label>
          <label className="foreign-field">Situación<select value={agreementFilter} onChange={event => setAgreementFilter(event.currentTarget.value)}>
            <option value="vigentes">Vigentes</option><option value="pendientes">Pendientes de entrada en vigor</option>
            <option value="incidencias">Con entregas incompletas</option><option value="todos">Todos, incluido el historial</option>
          </select></label>
        </div>
        {filtered.length ? filtered.slice().reverse().map(deal => <InternationalAgreement key={deal.id} state={state} deal={deal} update={onFinanceAction}
          onReference={references} onSchedule={onScheduleMeeting} />) : <p className="civic-muted">No hay acuerdos que coincidan con la consulta.</p>}
      </section>}
      {tab === 'organizaciones' && <section className="transport-section foreign-section">
        <h3>Organizaciones internacionales</h3>
        <p>La gestión de la pertenencia a organizaciones internacionales se incorporará en una fase futura. Los compromisos de alianza existentes se pueden consultar en Acuerdos internacionales.</p>
        <button type="button" className="civic-link" onClick={() => setTab('acuerdos')}>Consultar los compromisos vigentes</button>
      </section>}
    </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={officeTitle} returnLabel="Volver a Exteriores"
      title="Consejo de Asuntos Exteriores" assessment={assessment} advice={[]} onAction={() => undefined} onProfile={onMeet} onClose={() => setAdviceOpen(false)} />}
    {historyId && <LawHistoryWindow state={state} lawId={historyId} onClose={() => setHistoryId(undefined)} />}
  </>;
}
