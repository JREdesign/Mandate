import { useMemo, useState } from 'react';
import { ArrowUpRight, Flag, Globe2, Handshake, Landmark, MessageCircle, UsersRound } from 'lucide-react';
import { addMonths, formatCalendarDateShort } from '../game/calendar';
import { LAW_BY_ID } from '../game/civicData';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { FOREIGN_LAWS } from '../game/diplomacy/laws';
import { foreignAdviceReference, foreignRecommendations, type ForeignAdvice } from '../game/diplomacy/advice';
import type { ForeignAction } from '../game/diplomacy/actions';
import type { ForeignBudgetPlan } from '../game/diplomacy/budget';
import { activeAgreement, bilateralRelation } from '../game/diplomacy/relations';
import { internationalAgreements, particularInternationalAgreements } from '../game/diplomacy/scenario';
import { foreignSelectionExpenses } from '../game/diplomacy/selection';
import { activeForeignEnvoys, foreignAreas, foreignDirectives, setForeignFunding } from '../game/diplomacy/service';
import type { ForeignArea } from '../game/diplomacy/types';
import { openTradeAgreement } from '../game/exchange/agreementRecords';
import { agreementLabels } from '../game/exchange/policy';
import type { AgreementKind } from '../game/exchange/types';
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
import { DiplomaticRelation } from './DiplomaticRelation';
import type { BusinessNavigation } from './EnterprisePanels';
import { foreignAdviceActionLabel, ForeignMinisterAdvice } from './ForeignMinisterAdvice';
import { CountryChoice } from './CountryChoice';
import { ForeignNegotiationDialog } from './ForeignNegotiationDialog';
import { foreignRepresentationLabel } from './ForeignRepresentation';
import { ForeignServicePanel } from './ForeignServicePanel';
import { ForeignWorks } from './ForeignWorks';
import { InternationalAgreement, agreementName } from './InternationalAgreement';
import { LawCatalogue } from './LawCatalogue';
import { LawHistoryWindow } from './LawHistoryWindow';
import { MinisterialWindow, ministerialTabs, ministerIdentity } from './MinisterialWindow';
import { NationReference } from './NationReference';
import type { FinanceUpdate } from './PublicFinance';
import { TradeSanctionsDialog } from './TradeSanctionsDialog';
import { TreasuryDialog } from './TreasuryDialog';
import './transportPortfolio.css';
import './foreignAffairs.css';

const tabs = ministerialTabs('exteriores');
type Tab = (typeof tabs)[number][0];
const groups = [
  { label: 'Organización del servicio exterior', laws: FOREIGN_LAWS.slice(0, 3) },
  { label: 'Acuerdos y política comercial', laws: [FOREIGN_LAWS[3], LAW_BY_ID.arancel] },
];
const agreementTypes = Object.entries(agreementLabels).filter(([kind]) => kind !== 'embargo' && kind !== 'arancel')
  .sort((a, b) => a[1].localeCompare(b[1], 'es'));

function ForeignBudget({ state, plan, update, focused }: { state: GameState; plan: ForeignBudgetPlan; update?: FinanceUpdate; focused?: ForeignArea }) {
  const [dialog, open] = useState<ForeignArea>();
  const selected = plan.lines.find(line => line.id === dialog);
  const editable = !!update && canTakeDirectExecutiveDecision(state);
  const last = state.finance?.monthly.at(-1);
  const extraSelection = Object.values(foreignSelectionExpenses).reduce((sum, item) => sum + (state.finance?.current.paidLines?.[`exteriores/${item}`] ?? 0), 0);
  return <section className="transport-section foreign-section">
    <h3>Asignaciones del servicio exterior</h3>
    <dl className="construction-objective-totals">
      <ConstructionMetric label="Nómina estimada" explanation="Incluye los salarios de la plantilla y el complemento de los diplomáticos del Servicio Exterior. Cada persona cuenta una sola vez.">{money(plan.payroll)} al mes</ConstructionMetric>
      {last && <ConstructionMetric label="Último mes contabilizado" explanation="Gasto que ha registrado Hacienda en esta cartera. Incluye la nómina, las asignaciones ejecutadas y las obras realizadas durante el periodo.">
        {money(last.ministries.exteriores ?? 0)} · {constructionMonth(last.date)}
      </ConstructionMetric>}
    </dl>
    <p className="civic-muted">Las entrevistas y las búsquedas que ordenes se pagan al realizarlas, aparte de la formación ordinaria.{extraSelection > 0
      && ` Este mes Hacienda ha abonado ${money(extraSelection)} por estos procesos.`}</p>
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

type Props = LegislationActions & {
  focusLawId?: string; focusBudgetArea?: ForeignArea; focusTab?: MinistryFocusTab; focusForeignCountry?: string;
  focusForeignAction?: ForeignAction; prepareForeignAgreement?: boolean;
  onFinanceAction?: FinanceUpdate; onScheduleMeeting: (id: string, diplomaticPartner?: string) => void; onPickCandidate: (target: AppointmentTarget) => void;
  onClose: () => void; constructionControls?: ConstructionControls; constructionFocus?: ConstructionFocus; modal?: boolean;
  suspended?: boolean;
  businessNavigation?: BusinessNavigation; onThematic?: (id: ThematicLayerId) => void;
};

export function ForeignAffairsWindow({ focusLawId, focusBudgetArea, focusTab, focusForeignCountry, focusForeignAction, prepareForeignAgreement, onFinanceAction, onScheduleMeeting,
  onPickCandidate, onClose, constructionControls, constructionFocus, businessNavigation, modal, suspended, onThematic, ...actions }: Props) {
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
  const [tab, chooseTab] = useState<Tab>(initialTab);
  const financialTab = tab === 'resumen' || tab === 'presupuestos';
  const plan = useMemo(() => financialTab ? ministryPlans(state).exteriores : undefined, [financialTab, state]);
  const [visited, setVisited] = useState({ diplomacy: initialTab === 'diplomacia', works: initialTab === 'construccion' });
  const setTab = (next: Tab) => {
    chooseTab(next);
    if (next === 'diplomacia' && !visited.diplomacy) setVisited({ ...visited, diplomacy: true });
    if (next === 'construccion' && !visited.works) setVisited({ ...visited, works: true });
  };
  const [country, setCountry] = useState(defaultCountry);
  const [agreementCountry, setAgreementCountry] = useState(initialTab === 'acuerdos' ? focusForeignCountry ?? '' : '');
  const [negotiationPartner, setNegotiationPartner] = useState<string | undefined>(prepareForeignAgreement ? focusForeignCountry : undefined);
  const [agreementType, setAgreementType] = useState<AgreementKind | ''>('');
  const [restriction, setRestriction] = useState<string>();
  const [historyId, setHistoryId] = useState<string>();
  const [quickAdvice, showQuickAdvice] = useState(false);
  const { minister } = ministerIdentity(state, 'exteriores');
  const references = businessNavigation?.reference;
  const advice = useMemo(() => (tab === 'resumen' || quickAdvice) && !suspended ? foreignRecommendations(state, 5) : [],
    [state, tab, quickAdvice, suspended]);
  const directive = foreignDirectives[office.directive];
  const assessment = `La directriz vigente es «${directive.label.toLocaleLowerCase('es')}». ${directive.detail}`;
  const deals = particularInternationalAgreements(state)
    .filter(deal => deal.kind !== 'embargo' && deal.kind !== 'arancel' && openTradeAgreement(deal, state.currentDate));
  const current = deals.filter(deal => activeAgreement(deal, state.currentDate));
  const allies = new Set(internationalAgreements(state).filter(deal => deal.kind === 'alianza' && activeAgreement(deal, state.currentDate)).map(deal => deal.partner));
  const envoys = activeForeignEnvoys(state);
  const missions = office.missions.filter(mission => !mission.closed);
  const busy = new Set(missions.map(mission => mission.personId));
  const embassies = Object.values(office.posts).filter(post => post.embassy > 0).length;
  const consulates = Object.values(office.posts).reduce((sum, post) => sum + post.consulates, 0);
  const notable = current.filter(deal => deal.deliveries?.at(-1)?.reason || deal.end <= addMonths(state.currentDate, 6))
    .sort((a, b) => a.end.localeCompare(b.end));
  const standings = countries.map(nation => ({ nation, relation: bilateralRelation(state, nation.id)! }))
    .sort((a, b) => a.relation - b.relation);
  const filtered = deals.filter(deal => (!agreementCountry || deal.partner === agreementCountry) && (!agreementType || deal.kind === agreementType));

  const adviceProps = { state, minister, onProfile: onMeet, onReference: references,
    onAction: (item: ForeignAdvice) => references?.(foreignAdviceReference(item)) };
  const recommendation = advice[0];
  const lead = recommendation && {
    title: recommendation.title,
    finding: recommendation.text,
    action: references && { label: foreignAdviceActionLabel(recommendation), open: () => adviceProps.onAction(recommendation) },
  };
  return <>
    <MinisterialWindow state={state} ministry="exteriores" icon={<Globe2 size={23} />} modal={modal} tabs={tabs} active={tab} onTab={setTab}
      brief={{ assessment, advice: lead }} onReference={references}
      onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting}
      onAdvice={() => showQuickAdvice(true)}
      accounts={{ plan, details: (period, currentPeriod) => currentPeriod && !!(period.months || period.expense || period.income) &&
        <ConstructionMetric label="Obras diplomáticas pagadas" explanation={period.paidLines
          ? 'Pagos de obras en el extranjero realizados al contabilizar el gasto en el ejercicio en curso. Ya están incluidos en el importe abonado por la cartera.'
          : 'El libro de Hacienda no conserva un desglose completo de los pagos de Exteriores para este ejercicio.'}>
          {period.paidLines ? money(period.paidLines['Obras en el extranjero'] ?? 0) : 'Sin desglose'}
        </ConstructionMetric> }}
      summary={{ areas: <section className="transport-section foreign-section">
          <h3>Relaciones con el mundo</h3>
          <div className="foreign-overview">
            <button type="button" className="foreign-overview-item" onClick={() => { setAgreementCountry(''); setAgreementType(''); setTab('acuerdos'); }}>
              <Handshake size={20} /><span><b>{allies.size} países aliados</b><small>{current.length} acuerdos particulares en vigor</small></span>
            </button>
            <button type="button" className="foreign-overview-item" onClick={() => setTab('construccion')}>
              <Landmark size={20} /><span><b>{foreignRepresentationLabel(embassies, consulates)}</b><small>Incluye las sedes retiradas o en consultas</small></span>
            </button>
            <button type="button" className="foreign-overview-item" onClick={() => setTab('diplomacia')}>
              <UsersRound size={20} /><span><b>{quantity(office.workforce.trained, 0)} profesionales en el servicio exterior</b><small>{envoys.filter(person => !busy.has(person.id) && !person.custodyCaseId).length} diplomáticos disponibles · {missions.length} misiones en curso</small></span>
            </button>
          </div>
        </section>, followUp: <>
        {standings.length > 0 && <section className="transport-section foreign-section"><h3>Relaciones destacadas</h3>
          <div className="foreign-standings">
            {[...standings.filter(row => row.relation > 60).slice(-3).reverse(), ...standings.filter(row => row.relation < 45).slice(0, 3)]
              .map(({ nation }) => <div key={nation.id} className="foreign-country-title foreign-standing">
                <NationReference nation={nation} onReference={references} />
                <button type="button" className="civic-link" aria-label={`Ver diplomacia con ${nation.name}`}
                  onClick={() => { setCountry(nation.id); setTab('diplomacia'); }}><ArrowUpRight size={16} aria-hidden="true" /></button>
                <DiplomaticRelation state={state} nationId={nation.id} />
              </div>)}
            {!standings.some(row => row.relation > 60 || row.relation < 45) && <p className="civic-muted">Las relaciones se mantienen cerca de la neutralidad.</p>}
          </div>
        </section>}
        <section className="transport-section foreign-section"><h3>Acuerdos que requieren atención</h3>
          {notable.length ? <ul>{notable.slice(0, 4).map(deal => <li key={deal.id}>
            <div className="foreign-links"><button type="button" className="civic-link" onClick={() => references ? references({ kind: 'trade-agreement', id: deal.id })
              : (setAgreementCountry(deal.partner), setAgreementType(''), setTab('acuerdos'))}>{agreementName(deal)}</button>
              <NationReference nation={state.nations[deal.partner]} onReference={references} /></div>
            <p>{deal.deliveries?.at(-1)?.reason ? 'La última entrega fue incompleta.' : `Vence el ${formatCalendarDateShort(deal.end)}.`}</p>
          </li>)}</ul> : <p className="civic-muted">No hay vencimientos durante los próximos seis meses ni entregas incompletas en el último cierre.</p>}
        </section>
      </>, related: <div className="foreign-links">
        {onThematic && <button type="button" className="treasury-action" onClick={() => onThematic('relaciones-diplomaticas')}>Ver mapa diplomático</button>}
        <button type="button" className="treasury-action" onClick={() => setTab('presupuestos')}>Consultar financiación</button>
        {businessNavigation?.openProductionTrade && <button type="button" className="treasury-action"
          onClick={() => businessNavigation.openProductionTrade?.()}>Producción y comercio</button>}
      </div> }}>
      {tab === 'legislacion' && <LawCatalogue {...actions} groups={groups} focusLawId={focusLawId} ministry="exteriores" onHistory={setHistoryId} />}
      {tab === 'presupuestos' && plan?.exterior && <ForeignBudget state={state} plan={plan.exterior} update={onFinanceAction} focused={focusBudgetArea} />}
      {visited.works && <div hidden={tab !== 'construccion'} className="foreign-work-sections">
        <ForeignWorks state={state} countries={countries} country={country} setCountry={setCountry}
          controls={constructionControls} focus={constructionFocus} onSchedule={onScheduleMeeting} onReference={references} visible={!suspended && tab === 'construccion'} />
      </div>}
      {visited.diplomacy && <div hidden={tab !== 'diplomacia'} className="foreign-diplomacy-sections">
        <ForeignServicePanel state={state} countries={countries} country={country} setCountry={setCountry}
          onMeet={onMeet} onSchedule={onScheduleMeeting} update={onFinanceAction} onReference={references} visible={!suspended && tab === 'diplomacia'}
          initialAction={country === focusForeignCountry ? focusForeignAction : undefined}
          onWorks={() => setTab('construccion')} onAgreements={() => { setAgreementCountry(country); setAgreementType(''); setTab('acuerdos'); }}
          onRestrictions={businessNavigation && (() => { setRestriction(country); setTab('acuerdos'); })} />
      </div>}
      {tab === 'acuerdos' && <section className="transport-section foreign-section">
        <div className="foreign-agreements-heading">
          <h3>Acuerdos internacionales</h3>
          <div className="foreign-agreement-actions">
            <button type="button" className="treasury-action" aria-haspopup="dialog" disabled={!countries.length}
              onClick={() => setNegotiationPartner(agreementCountry || country)}><Handshake size={19} aria-hidden="true" /> Negociar un acuerdo</button>
            {businessNavigation && state.exchange && <button type="button" className="treasury-action" aria-haspopup="dialog"
              onClick={() => setRestriction(agreementCountry || country)}><Flag size={19} aria-hidden="true" /> Sanciones</button>}
          </div>
        </div>
        {businessNavigation?.openProductionTrade && <button type="button" className="civic-link justify-self-start"
          onClick={() => businessNavigation.openProductionTrade?.()}>Consultar Producción y comercio <ArrowUpRight size={14} aria-hidden="true" /></button>}
        <div className="foreign-fields">
          <CountryChoice label="País asociado" value={agreementCountry} onChange={setAgreementCountry}
            countries={countries} extra={[{ id: '', label: 'Todos los países' }]} />
          <label className="foreign-field">Tipo de acuerdo<select value={agreementType} onChange={event => setAgreementType(event.currentTarget.value as AgreementKind | '')}>
            <option value="">Todos los tipos de acuerdo</option>
            {agreementTypes.map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
          </select></label>
        </div>
        {filtered.length ? filtered.slice().reverse().map(deal => <InternationalAgreement key={deal.id} state={state} deal={deal} update={onFinanceAction}
          onReference={references} onSchedule={onScheduleMeeting} />) : <p className="civic-muted">No hay acuerdos vigentes ni pendientes para esta selección.</p>}
      </section>}
      {tab === 'organizaciones' && <section className="transport-section foreign-section">
        <h3>Organizaciones internacionales</h3>
        <p>La consulta de organizaciones y la gestión de la pertenencia se incorporarán en una fase futura.</p>
      </section>}
    </MinisterialWindow>
    {quickAdvice && <TreasuryDialog title="Consejo rápido" icon={MessageCircle} className="foreign-context-window" closeLabel="Cerrar consejo"
      onClose={() => showQuickAdvice(false)} suspended={suspended}
      footer={<button type="button" className="treasury-action" onClick={() => showQuickAdvice(false)}>Volver</button>}>
      <ForeignMinisterAdvice {...adviceProps} advice={advice} onNegotiate={businessNavigation?.negotiateTrade && ((country, intent) => {
        showQuickAdvice(false);
        businessNavigation.negotiateTrade?.(country, intent);
      })} />
    </TreasuryDialog>}
    {negotiationPartner !== undefined && <ForeignNegotiationDialog state={state} countries={countries} partner={negotiationPartner}
      choosePartner={setNegotiationPartner} onClose={() => setNegotiationPartner(undefined)} onMeet={onMeet} suspended={suspended || tab !== 'acuerdos'}
      onSchedule={(personId, partner) => { setCountry(partner); onScheduleMeeting(personId, partner); }} />}
    {restriction !== undefined && businessNavigation && state.exchange && <TradeSanctionsDialog state={state} navigation={businessNavigation}
      country={restriction} onClose={() => setRestriction(undefined)} suspended={suspended || tab !== 'acuerdos'} />}
    {historyId && <LawHistoryWindow state={state} lawId={historyId} onClose={() => setHistoryId(undefined)} />}
  </>;
}
