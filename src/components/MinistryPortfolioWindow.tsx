import { Funding, type FinanceUpdate } from './PublicFinance';
import type { JudicialNavigation } from './JudicialCases';
import { economicPortfolios, MinistryMarket } from './ExchangePanels';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Briefcase, ChartColumn, ClipboardList, Cpu, Leaf, Zap } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { LAWS, LAW_BY_ID } from '../game/civicData';
import type { CommitmentDestination } from '../game/commitmentActions';
import type { MinistryNavigationFocus, MinistryFocusTab } from '../game/navigation';
import { getMinistryTitle, type MinistryId } from '../game/ministries';
import { lawMatchesMinistry, ministryActivity, ministryBudget } from '../game/ministryData';
import { newsHeadline, newsLead } from '../game/news';
import { ministryBudgetAreaName, PHYSICAL_SECTION_LABELS, specializedMinistry } from '../game/ministryCapabilities';
import { MINISTRY_PROFILES, sectionForLaw } from '../game/ministrySections';
import type { AppointmentTarget, BillRecord, GameState } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import { InteriorWindow } from './InteriorWindow';
import { JusticeWindow } from './JusticeWindow';
import { renderMinistryIcon } from './MinistryDock';
import { MinistryEconomyPanel, ministryEconomyLabel } from './EconomyPanels';
import { EnvironmentalIndicators, IndustryResources, TechnologyIndicators, type PhysicalNavigation } from './ResourcePanels';
import './ministryPortfolio.css';
import { ConstructionPanel, type ConstructionControls, type ConstructionFocus } from './ConstructionPanel';
import { MinistryBusinesses, type BusinessNavigation } from './EnterprisePanels';
import { ACTIVITIES, ACTIVITY_BY_ID } from '../game/economy/activities';
import { TransportStrategicChoices } from './TransportConstruction';
import { TransportOperations } from './TransportOperations';
import { ConstructionProjects } from './ConstructionProjects';
import { ConstructionSections } from './ConstructionSections';
import { Explain } from './Explain';
import { usd } from './IndicatorCharts';
import { LawCatalogue } from './LawCatalogue';
import { LawHistoryWindow } from './LawHistoryWindow';
import { MinisterAdviceWindow } from './MinisterAdviceWindow';
import { commonMinisterialTabs, ministerIdentity, MinisterialWindow } from './MinisterialWindow';
import { TreasuryWindow } from './TreasuryWindow';
import { TransportWindow } from './TransportWindow';
import { ForeignAffairsWindow } from './ForeignAffairsWindow';
import { EconomyMinistryWindow } from './EconomyMinistryWindow';

const TABS = [...commonMinisterialTabs, ['operaciones', 'Operaciones', ClipboardList]] as const;
type PortfolioTab = (typeof TABS)[number][0] | 'economia' | 'physical' | 'empresas' | 'mercados';
const PHYSICAL_TABS = {
  industria: { Icon: Zap, Panel: IndustryResources },
  'medio-ambiente': { Icon: Leaf, Panel: EnvironmentalIndicators },
  ciencia: { Icon: Cpu, Panel: TechnologyIndicators },
} as const;

const BILL_STATUS: Record<BillRecord['status'], string> = {
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
  retirada: 'Retirada',
};

const percent = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

function PortfolioBudgetShare({ state, ministryId, sectionId }: { state: GameState; ministryId: MinistryId; sectionId?: string }) {
  const budget = ministryBudget(state, ministryId);
  const selected = budget.sections.find(section => section.id === sectionId);
  const scopeAnnual = selected?.annual ?? budget.annual;
  const scopeShare = budget.stateAnnual > 0 ? 100 * scopeAnnual / budget.stateAnnual : 0;
  const ministryShare = budget.stateAnnual > 0 ? 100 * budget.annual / budget.stateAnnual : 0;
  const scopeName = selected?.name ?? getMinistryTitle(ministryId);
  return <details className="treasury-detail portfolio-budget-breakdown" open={selected ? true : undefined}>
    <summary>{selected ? `Previsión de ${scopeName}` : 'Reparto orientativo por sección'}</summary>
    <p className="treasury-caption"><Explain title="Previsión de gasto ordinario" content={<span className="tooltip-copy">
      Estima doce meses de gasto según las asignaciones y los costes vigentes. El reparto por sección sigue las proporciones de referencia de esta cartera. Hacienda conserva la ejecución de cada partida.
    </span>}>{usd(scopeAnnual)} al año · {percent.format(scopeShare)} % de la previsión ordinaria del Estado.</Explain>
      {selected && ` El conjunto de la cartera representa el ${percent.format(ministryShare)} %.`}</p>
    {!selected && <dl>{budget.sections.map(section => <div key={section.id}><dt>{section.name}</dt><dd><Explain title={section.name}
      content={<span className="tooltip-copy">Cuota orientativa del gasto ordinario anual de la cartera. Puede consultar las partidas pagadas en las cuentas ministeriales.</span>}>
      {usd(section.annual)}</Explain></dd></div>)}</dl>}
  </details>;
}

interface MinistryPortfolioProps extends LegislationActions {
  onFinanceAction?: FinanceUpdate;
  judicialNavigation?: JudicialNavigation;
  ministryId: MinistryId;
  focusTab?: MinistryFocusTab;
  focusLawId?: string;
  focusForeignCountry?: string;
  economicProgram?: string;
  economicActivity?: string;
  economicRegion?: string;
  focusForeignAction?: MinistryNavigationFocus['foreignAction'];
  prepareForeignAgreement?: boolean;
  onThematic?: (id: import('../game/thematicLayers').ThematicLayerId) => void;
  treasurySection?: MinistryNavigationFocus['treasurySection'];
  treasuryCreditor?: MinistryNavigationFocus['treasuryCreditor'];
  treasurySpending?: MinistryNavigationFocus['treasurySpending'];
  focusEmergency?: boolean;
  focusBudgetArea?: string;
  budgetFocus?: Extract<CommitmentDestination, { kind: 'allocation' }>;
  modal?: boolean;
  suspended?: boolean;
  onPickCandidate: (target: AppointmentTarget) => void;
  onScheduleMeeting: (id: string, diplomaticPartner?: string) => void;
  onClose: () => void;
  onOpenRegionEconomy?: (id: string) => void;
  physicalNavigation?: PhysicalNavigation;
  constructionControls?: ConstructionControls;
  constructionFocus?: ConstructionFocus;
  businessNavigation?: BusinessNavigation;
}

export function MinistryPortfolioWindow({ onScheduleMeeting, focusTab, treasurySection, treasuryCreditor, treasurySpending, focusBudgetArea, budgetFocus, modal, suspended, ...props }: MinistryPortfolioProps) {
  const requestedArea = budgetFocus?.ministryId === props.ministryId ? budgetFocus.area : focusBudgetArea;
  const area = requestedArea && ministryBudgetAreaName(props.state, `${props.ministryId}/${requestedArea}`);
  const shared = { ...props, focusTab, onScheduleMeeting };
  switch (specializedMinistry(props.state, props.ministryId)) {
    case 'economia': return <EconomyMinistryWindow {...shared} suspended={suspended} modal={modal}
      focusBudgetArea={area && area.ministryId === 'economia' ? area.area : undefined} />;
    case 'exteriores': return <ForeignAffairsWindow {...shared} modal={modal} suspended={suspended}
      focusBudgetArea={area && area.ministryId === 'exteriores' ? area.area : undefined} />;
    case 'hacienda': return <TreasuryWindow {...shared} treasurySection={treasurySection} treasuryCreditor={treasuryCreditor}
      treasurySpending={treasurySpending} />;
    case 'transporte': return <TransportWindow {...shared} focusBudgetArea={area && area.ministryId === 'transporte' ? area.area : undefined} />;
    case 'interior': return <InteriorWindow {...shared} modal={modal}
      focusBudgetArea={area && area.ministryId === 'interior' ? area.area : undefined} />;
    case 'justicia': return <JusticeWindow {...shared} modal={modal}
      focusBudgetArea={area && area.ministryId === 'justicia' ? area.area : undefined} />;
    default: return <GeneralPortfolioWindow {...shared} suspended={suspended} modal={modal} />;
  }
}

function GeneralPortfolioWindow({ ministryId, onFinanceAction, focusTab, focusLawId, onPickCandidate, onScheduleMeeting, onOpenRegionEconomy,
  physicalNavigation, constructionControls, constructionFocus, businessNavigation, onClose, modal, suspended, ...actions }: MinistryPortfolioProps) {
  const { state, onMeet } = actions;
  const [sectionId, setSectionId] = useState<string | undefined>(() => focusLawId ? sectionForLaw(ministryId, focusLawId)?.id : undefined);
  const businessFocus = focusLawId && ACTIVITY_BY_ID[focusLawId.split('/').at(-1)!]?.ministry === ministryId ? focusLawId : undefined;
  const hasBusinesses = state.enterprises && businessNavigation && ACTIVITIES.some(activity => activity.ministry === ministryId);
  const [tab, setTab] = useState<PortfolioTab>(constructionFocus?.tab
    ?? (businessFocus && hasBusinesses ? 'empresas' : focusLawId ? 'legislacion' : focusTab === 'legislacion' || focusTab === 'presupuestos' || focusTab === 'construccion' && ministryId !== 'hacienda' || focusTab === 'physical'
      ? focusTab : 'resumen'));
  const [historyLaw, showHistoryLaw] = useState<string>();
  const [adviceOpen, showAdvice] = useState(false);
  const economyLabel = state.territorialEconomy && ministryEconomyLabel(ministryId);
  const physical = state.territorialEconomy?.resources && physicalNavigation
    ? PHYSICAL_TABS[ministryId as keyof typeof PHYSICAL_TABS] : undefined;
  const tabs = [...TABS.filter(([id]) => id !== 'construccion' || ministryId !== 'hacienda'),
    ...(businessNavigation && economicPortfolios.includes(ministryId) ? [['mercados', 'Mercados', ChartColumn] as const] : []),
    ...(economyLabel ? [['economia', economyLabel, ChartColumn] as const] : []),
    ...(hasBusinesses ? [['empresas', 'Empresas', Briefcase] as const] : []),
    ...(physical ? [['physical', PHYSICAL_SECTION_LABELS[ministryId as keyof typeof PHYSICAL_SECTION_LABELS], physical.Icon] as const] : []),
  ];
  const sectionsId = useId();
  const content = useRef<HTMLDivElement>(null);
  const { sections } = MINISTRY_PROFILES[ministryId];
  const currentSection = sections.find(section => section.id === sectionId);
  const { minister, office, title } = ministerIdentity(state, ministryId);
  const scope = { ministryId, sectionId };
  const laws = LAWS.filter(law => (law.id === focusLawId || !law.legacy) && lawMatchesMinistry(law.id, scope));
  const pending = state.civic.bills.filter(bill => lawMatchesMinistry(bill.lawId, { ministryId })).length;
  const assessment = pending === 1 ? 'Hay una propuesta de esta cartera en trámite parlamentario.'
    : pending > 1 ? `Hay ${pending} propuestas de esta cartera en trámite parlamentario.`
    : 'En este momento no hay propuestas de esta cartera en trámite parlamentario.';
  const activities = useMemo(() => ministryActivity(state.newsFeed, { ministryId, sectionId }), [state.newsFeed, ministryId, sectionId]);
  const activityRows = activities.filter(activity => activity.kind === tab);
  const historyRows = [
    ...state.civic.history.filter(bill => lawMatchesMinistry(bill.lawId, scope)).map(bill => ({
      id: bill.id,
      date: bill.date,
      title: LAW_BY_ID[bill.lawId].title,
      status: BILL_STATUS[bill.status],
      tone: bill.status,
    })),
    ...activities.map(({ event, kind }) => ({
      id: event.id,
      date: event.date,
      title: newsHeadline(event),
      status: kind === 'construccion' ? 'Construcción' : 'Operación',
      tone: 'actividad',
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const sectionPicker = <section className="transport-section" aria-labelledby={sectionsId}>
    <h3 id={sectionsId}>Secciones principales</h3>
    <div className="treasury-periods" role="group" aria-label="Ámbito de la cartera">
      <button type="button" className="treasury-action" aria-pressed={!currentSection} onClick={() => setSectionId(undefined)}>Todo el ministerio</button>
      {sections.map(section => <button key={section.id} type="button" className="treasury-action" aria-pressed={sectionId === section.id}
        onClick={() => setSectionId(current => current === section.id ? undefined : section.id)}>{section.name}</button>)}
    </div>
  </section>;
  const budgetShare = state.territorialEconomy && <PortfolioBudgetShare state={state} ministryId={ministryId} sectionId={sectionId} />;
  const history = <details className="treasury-detail">
    <summary>Historial de la cartera</summary>
    {historyRows.length ? <ul className="portfolio-activity">
      {historyRows.map(row => <li key={row.id} data-tone={row.tone}><h4>{row.title}</h4>
        <div className="portfolio-activity-meta">{row.status} · <time dateTime={row.date}>{formatCalendarDateShort(row.date)}</time></div>
      </li>)}
    </ul> : <p className="treasury-quiet">{currentSection ? 'Esta sección aún no tiene historial.' : 'Todavía no hay actuaciones en el historial.'}</p>}
  </details>;

  useEffect(() => {
    if (tab !== 'construccion' || !constructionFocus?.projectId) return;
    const row = Array.from(content.current?.querySelectorAll<HTMLElement>('[data-project-id]') ?? [])
      .find(element => element.dataset.projectId === constructionFocus.projectId);
    row?.scrollIntoView({ block: 'center' });
  }, [tab, constructionFocus?.projectId]);

  return <>
    <MinisterialWindow state={state} ministry={ministryId} icon={renderMinistryIcon(ministryId, 'size-6')} modal={modal}
      brief={{ assessment }} tabs={tabs} active={tab} onTab={setTab} onClose={onClose} onMeet={onMeet}
      onScheduleMeeting={onScheduleMeeting} onPickCandidate={onPickCandidate} onAdvice={() => showAdvice(true)}
      onReference={businessNavigation?.reference}
      summary={{ areas: sectionPicker, followUp: <>{budgetShare}{history}</> }}>
      {tab !== 'resumen' && <div className="general-ministry-content" ref={content}>
        {tab === 'legislacion' && <>{sectionPicker}{laws.length ? <LawCatalogue key={sectionId ?? 'all'} {...actions} focusLawId={focusLawId}
          groups={[{ label: currentSection?.name ?? 'Leyes disponibles', laws }]} ministry={ministryId} onHistory={showHistoryLaw} />
          : <p className="treasury-quiet">{currentSection ? 'Esta sección aún no tiene leyes disponibles.' : 'Este ministerio aún no tiene leyes disponibles.'}</p>}</>}
        {tab === 'presupuestos' && <>
          {state.finance && state.territorialEconomy && <Funding state={state} id={ministryId} update={onFinanceAction} />}
          {sectionPicker}{budgetShare}
        </>}
        {tab === 'mercados' && businessNavigation && <MinistryMarket state={state} navigation={businessNavigation} ministry={ministryId} suspended={suspended} />}
        {tab === 'empresas' && businessNavigation && <MinistryBusinesses state={state} ministry={ministryId} focus={businessFocus} navigation={businessNavigation} />}
        {tab === 'economia' && state.territorialEconomy && <MinistryEconomyPanel economy={state.territorialEconomy}
          ministryId={ministryId} onOpenRegion={onOpenRegionEconomy} />}
        {tab === 'physical' && physical && state.territorialEconomy && physicalNavigation &&
          <physical.Panel territorial={state.territorialEconomy} navigation={physicalNavigation} />}
        {(tab === 'construccion' || tab === 'operaciones') && ministryId === 'industria' && constructionControls &&
          <ConstructionPanel state={state} controls={constructionControls} operations={tab === 'operaciones'} focus={constructionFocus} />}
        {(tab === 'construccion' || tab === 'operaciones') && ministryId === 'transporte' && constructionControls &&
          <ConstructionSections strategic={tab === 'construccion' && <TransportStrategicChoices state={state} controls={constructionControls} focus={constructionFocus} />}
            followUp={<>
              {tab === 'operaciones' && <TransportOperations state={state} controls={constructionControls} focus={constructionFocus} />}
              <ConstructionProjects state={state} update={constructionControls.update} ministry="transporte" focusedId={constructionFocus?.projectId} />
            </>} />}
        {(tab === 'construccion' || tab === 'operaciones') && (ministryId !== 'industria' && ministryId !== 'transporte' || !constructionControls) && <>
          {activityRows.length ? <ConstructionSections followUp={<>
            {sectionPicker}
            <ul className="portfolio-activity">
            {activityRows.map(({ event, sectionId: activitySectionId }) => <li key={event.id}>
              <div className="portfolio-activity-meta">
                <time dateTime={event.date}>{formatCalendarDateShort(event.date)}</time>
                {!currentSection && <span>{sections.find(section => section.id === activitySectionId)?.name}</span>}
              </div>
              <h4>{newsHeadline(event)}</h4><p>{newsLead(event)}</p>
            </li>)}
            </ul>
          </>} /> : <>
            {sectionPicker}
            <p className="treasury-quiet">Aún no hay {tab === 'construccion' ? 'obras' : 'operaciones'} registradas {currentSection ? 'en esta sección' : 'en este ministerio'}.</p>
          </>}
        </>}
        {history}
      </div>}
    </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver al ministerio"
      onProfile={onMeet} title={`Consejo rápido · ${title}`} assessment={assessment} advice={[]}
      onClose={() => showAdvice(false)} onAction={() => undefined} suspended={suspended} />}
    {historyLaw && <LawHistoryWindow state={state} lawId={historyLaw} onClose={() => showHistoryLaw(undefined)} />}
  </>;
}
