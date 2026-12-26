import { Funding, type FinanceUpdate } from './PublicFinance';
import type { JudicialNavigation } from './JudicialCases';
import { economicPortfolios, MinistryMarket } from './ExchangePanels';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Briefcase, ChartColumn, ChevronDown, ClipboardList, FileText, HardHat, Leaf, PieChart, X, Zap, Cpu } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { LAWS, LAW_BY_ID, TRAITS } from '../game/civicData';
import type { CommitmentDestination } from '../game/commitmentActions';
import type { MinistryNavigationFocus, MinistryFocusTab } from '../game/navigation';
import { getMinistryTitle, type MinistryId } from '../game/ministries';
import { lawMatchesMinistry, ministryActivity, ministryBudget } from '../game/ministryData';
import { newsHeadline, newsLead, PHYSICAL_SECTION_LABELS } from '../game/news';
import { directorPostId, MINISTRY_PROFILES, sectionForLaw } from '../game/ministrySections';
import type { AppointmentTarget, BillRecord, GameState } from '../game/types';
import { ministryManagement } from '../game/policyExecution';
import type { LegislationActions } from './CivicWorkspace';
import { InteriorWindow } from './InteriorWindow';
import { JusticeWindow } from './JusticeWindow';
import { PersonalityPortraitButton } from './ContactPortrait';
import { Explain } from './Explain';
import { renderMinistryIcon } from './MinistryDock';
import { VacantPortrait } from './VacantPortrait';
import { useDraggableWindow } from './useDraggableWindow';
import { MinistryEconomyPanel, ministryEconomyLabel } from './EconomyPanels';
import { EnvironmentalIndicators, IndustryResources, TechnologyIndicators, type PhysicalNavigation } from './ResourcePanels';
import './ministryPortfolio.css';
import { ConstructionPanel, type ConstructionControls, type ConstructionFocus } from './ConstructionPanel';
import { MinistryBusinesses, type BusinessNavigation } from './EnterprisePanels';
import { ACTIVITIES, ACTIVITY_BY_ID } from '../game/economy/activities';
import { TransportStrategicChoices } from './TransportConstruction';
import { TransportOperations } from './TransportOperations';
import { ConstructionProjects } from './ConstructionProjects';
import { LawDossier } from './LawDossier';
import { TreasuryWindow } from './TreasuryWindow';
import { TransportWindow } from './TransportWindow';

const TABS = [
  { id: 'legislacion', label: 'Legislación', Icon: FileText },
  { id: 'presupuesto', label: 'Presupuesto', Icon: PieChart },
  { id: 'construccion', label: 'Construcción', Icon: HardHat },
  { id: 'operaciones', label: 'Operaciones', Icon: ClipboardList },
] as const;
type PortfolioTab = (typeof TABS)[number]['id'] | 'economia' | 'physical' | 'empresas' | 'mercados';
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

const amount = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const percent = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const money = (annual: number) => `${amount.format(annual * 1000)} M$`;

function PortfolioBudget({ state, ministryId, sectionId }: { state: GameState; ministryId: MinistryId; sectionId?: string }) {
  const budget = ministryBudget(state, ministryId);
  const selected = budget.sections.find(section => section.id === sectionId);
  const scopeAnnual = selected?.annual ?? budget.annual;
  const scopeShare = budget.stateAnnual > 0 ? 100 * scopeAnnual / budget.stateAnnual : 0;
  const ministryShare = budget.stateAnnual > 0 ? 100 * budget.annual / budget.stateAnnual : 0;
  const scopeName = selected?.name ?? getMinistryTitle(ministryId);
  const rows = [
    { slice: 'scope', label: scopeName, value: scopeAnnual },
    ...(selected ? [{ slice: 'ministry', label: 'Resto del ministerio', value: budget.annual - scopeAnnual }] : []),
    { slice: 'state', label: 'Resto del Estado', value: budget.stateAnnual - budget.annual },
  ];

  return <>
    <h3>Gasto anual</h3>
    <div className="portfolio-budget-overview">
      <div
        className="portfolio-budget-chart"
        role="img"
        aria-label={`${scopeName} representa el ${percent.format(scopeShare)} % del gasto estatal${selected ? `. El conjunto del ministerio representa el ${percent.format(ministryShare)} %` : ''}.`}
        style={{ background: `conic-gradient(var(--budget-scope) 0% ${scopeShare}%, var(--budget-ministry) ${scopeShare}% ${ministryShare}%, var(--budget-state) ${ministryShare}% 100%)` }}
      >
        <div className="portfolio-budget-chart-center" aria-hidden="true">
          <strong>{percent.format(scopeShare)} %</strong>
          <span>del gasto estatal</span>
        </div>
      </div>
      <dl className="portfolio-budget-legend">
        {rows.map(row => <div data-slice={row.slice} key={row.slice}>
          <dt><i aria-hidden="true" />{row.label}</dt><dd>{money(row.value)}</dd>
        </div>)}
        <div className="portfolio-budget-total"><dt>Gasto total del Estado</dt><dd>{money(budget.stateAnnual)}</dd></div>
        {selected && <div className="portfolio-budget-context"><dt>Peso de toda la cartera</dt><dd>{percent.format(ministryShare)} %</dd></div>}
      </dl>
    </div>
    <p className="portfolio-note">Proyección ordinaria anual a costes actuales. Distribución orientativa por direcciones.</p>
    {!selected && <div className="portfolio-budget-breakdown">
      <h4>Reparto por sección</h4>
      <dl>{budget.sections.map(section => <div key={section.id}><dt>{section.name}</dt><dd>{money(section.annual)}</dd></div>)}</dl>
    </div>}
  </>;
}

interface MinistryPortfolioProps extends LegislationActions {
  onFinanceAction?: FinanceUpdate;
  judicialNavigation?: JudicialNavigation;
  ministryId: MinistryId;
  focusTab?: MinistryFocusTab;
  focusLawId?: string;
  treasurySection?: MinistryNavigationFocus['treasurySection'];
  treasuryCreditor?: MinistryNavigationFocus['treasuryCreditor'];
  treasurySpending?: MinistryNavigationFocus['treasurySpending'];
  focusEmergency?: boolean;
  transportBudgetArea?: string;
  budgetFocus?: Extract<CommitmentDestination, { kind: 'allocation' }>;
  modal?: boolean;
  onPickCandidate: (target: AppointmentTarget) => void;
  onScheduleMeeting: (id: string) => void;
  onClose: () => void;
  onOpenRegionEconomy?: (id: string) => void;
  physicalNavigation?: PhysicalNavigation;
  constructionControls?: ConstructionControls;
  constructionFocus?: ConstructionFocus;
  businessNavigation?: BusinessNavigation;
}

export function MinistryPortfolioWindow({ onScheduleMeeting, focusTab, treasurySection, treasuryCreditor, treasurySpending, transportBudgetArea, modal, ...props }: MinistryPortfolioProps) {
  if (props.ministryId === 'hacienda' && props.state.finance && props.state.territorialEconomy) {
    const { state, focusLawId, onFinanceAction, onPropose, onWithdraw, onMeet, onAdvance, onArticle, onPickCandidate, onClose, businessNavigation } = props;
    return <TreasuryWindow state={state} focusLawId={focusLawId} treasurySection={treasurySection} onFinanceAction={onFinanceAction}
      treasuryCreditor={treasuryCreditor} treasurySpending={treasurySpending}
      onPropose={onPropose} onWithdraw={onWithdraw} onMeet={onMeet} onAdvance={onAdvance} onArticle={onArticle}
      onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onClose={onClose} businessNavigation={businessNavigation} />;
  }
  if (props.ministryId === 'transporte' && props.state.playerNationId === '724' && props.state.finance && props.state.territorialEconomy)
    return <TransportWindow {...props} focusTab={focusTab} focusBudgetArea={transportBudgetArea} onScheduleMeeting={onScheduleMeeting} />;
  if (props.ministryId === 'interior' && props.state.interior?.nationId === props.state.playerNationId && props.state.finance && props.state.territorialEconomy)
    return <InteriorWindow {...props} onScheduleMeeting={onScheduleMeeting}
      focusTab={focusTab === 'physical' ? undefined : focusTab} modal={modal}
      focusBudgetArea={props.budgetFocus?.ministryId === 'interior' ? props.budgetFocus.area : undefined} />;
  if (props.ministryId === 'justicia' && props.state.justice?.nationId === props.state.playerNationId && props.state.finance && props.state.territorialEconomy)
    return <JusticeWindow {...props} onScheduleMeeting={onScheduleMeeting}
      focusTab={focusTab}
      focusBudgetArea={props.budgetFocus?.ministryId === 'justicia' ? props.budgetFocus.area : undefined} />;
  return <GeneralPortfolioWindow {...props} focusTab={focusTab} />;
}

function GeneralPortfolioWindow({ ministryId, onFinanceAction, focusTab, focusLawId, onPickCandidate, onOpenRegionEconomy, physicalNavigation, constructionControls, constructionFocus, businessNavigation, onClose, ...actions }: Omit<MinistryPortfolioProps, 'onScheduleMeeting'>) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const { state, onMeet } = actions;
  const [sectionId, setSectionId] = useState<string | undefined>(() => focusLawId ? sectionForLaw(ministryId, focusLawId)?.id : undefined);
  const businessFocus = focusLawId && ACTIVITY_BY_ID[focusLawId.split('/').at(-1)!]?.ministry === ministryId ? focusLawId : undefined;
  const hasBusinesses = state.enterprises && businessNavigation && ACTIVITIES.some(activity => activity.ministry === ministryId);
  const [tab, setTab] = useState<PortfolioTab>(constructionFocus?.tab
    ?? (businessFocus && hasBusinesses ? 'empresas' : focusTab === 'presupuestos' ? 'presupuesto'
      : focusTab === 'construccion' || focusTab === 'physical' ? focusTab : 'legislacion'));
  const economyLabel = state.territorialEconomy && ministryEconomyLabel(ministryId);
  const physical = state.territorialEconomy?.resources && physicalNavigation
    ? PHYSICAL_TABS[ministryId as keyof typeof PHYSICAL_TABS] : undefined;
  const tabs = [...TABS,
    ...(businessNavigation&&economicPortfolios.includes(ministryId)?[{id:'mercados' as const,label:'Mercados',Icon:ChartColumn}]:[]),
    ...(economyLabel ? [{ id: 'economia' as const, label: economyLabel, Icon: ChartColumn }] : []),
    ...(hasBusinesses ? [{ id: 'empresas' as const, label: 'Empresas', Icon: Briefcase }] : []),
    ...(physical ? [{ id: 'physical' as const, label: PHYSICAL_SECTION_LABELS[ministryId as keyof typeof PHYSICAL_SECTION_LABELS], Icon: physical.Icon }] : []),
  ];
  const [openLawId, setOpenLawId] = useState(focusLawId);
  const titleId = useId();
  const sectionsId = useId();
  const historyId = useId();
  const content = useRef<HTMLDivElement>(null);
  const history = useRef<HTMLElement>(null);
  const focusedLaw = useRef<HTMLLIElement>(null);
  const { sections } = MINISTRY_PROFILES[ministryId];
  const currentSection = sections.find(section => section.id === sectionId);
  const ministryTitle = getMinistryTitle(ministryId);
  const minister = state.civic.contacts.find(contact => contact.id === state.civic.cabinet[ministryId]);
  const management = ministryManagement(state.civic, ministryId);
  const scope = { ministryId, sectionId };
  const laws = LAWS.filter(law => (law.id === focusLawId || !law.legacy) && lawMatchesMinistry(law.id, scope));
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

  useEffect(() => { content.current?.scrollTo(0, 0); }, [tab, sectionId]);
  useEffect(() => {
    if (tab !== 'construccion' || !constructionFocus?.projectId) return;
    const row = Array.from(content.current?.querySelectorAll<HTMLElement>('[data-project-id]') ?? [])
      .find(element => element.dataset.projectId === constructionFocus.projectId);
    row?.scrollIntoView({ block: 'center' });
  }, [tab, constructionFocus?.projectId]);
  useEffect(() => { history.current?.scrollTo(0, 0); }, [sectionId]);
  useEffect(() => { if (focusLawId) focusedLaw.current?.scrollIntoView?.({ block: 'nearest' }); }, [focusLawId]);

  return (
    <div data-map-ui="true" className="portfolio-window-layer">
      <section
        ref={windowRef}
        role="dialog"
        aria-labelledby={titleId}
        data-testid="ministry-portfolio-window"
        onPointerDown={event => event.stopPropagation()}
        onWheel={event => event.stopPropagation()}
        className="civic portfolio-window"
      >
        <header className="portfolio-header" {...dragHandle}>
          <h2 id={titleId}>{renderMinistryIcon(ministryId, 'size-5')} {ministryTitle}</h2>
          <button type="button" className="map-control portfolio-close" aria-label="Cerrar cartera ministerial" onClick={onClose} autoFocus>
            <X size={19} aria-hidden="true" />
          </button>
          {minister ? <div className="portfolio-minister">
            <PersonalityPortraitButton className="portfolio-portrait portfolio-minister-portrait" person={minister} state={state} onOpen={onMeet}>
              <ArrowUpRight className="portfolio-portrait-link" size={14} aria-hidden="true" />
            </PersonalityPortraitButton>
            <div className="portfolio-minister-info">
              <span>{minister.gender === 'f' ? 'Ministra' : 'Ministro'}</span>
              <strong>{minister.name}</strong>
              <p>{TRAITS[minister.trait]}</p>
              <dl>
                <div><dt>Competencia</dt><dd>{minister.competence}/100</dd></div>
                <div><dt>Integridad</dt><dd>{minister.integrity}/100</dd></div>
              </dl>
            </div>
          </div> : <div className="portfolio-minister">
            <VacantPortrait className="portfolio-portrait portfolio-minister-portrait" label={`Buscar titular · ${ministryTitle}`}
              onSelect={() => onPickCandidate({ portfolioId: ministryId })} />
            <div className="portfolio-minister-info"><strong>Cartera vacante</strong></div>
          </div>}
          <Explain title="Efectividad de gestión" content={<><ul>{management.factors.map(factor => <li key={factor.label}>{factor.label} · {percent.format(factor.value)}</li>)}</ul>
            <span className="tooltip-copy">La capacidad de gestión determina el ritmo de aplicación de las nuevas medidas.</span></>}>
            <span className="portfolio-effectiveness">Efectividad de gestión · {management.effectiveness} %</span>
          </Explain>
        </header>

        <section className="portfolio-sections" aria-labelledby={sectionsId}>
          <div className="portfolio-sections-bar">
            <h3 id={sectionsId}>Secciones principales</h3>
            <button type="button" className="portfolio-all" aria-pressed={!currentSection} onClick={() => setSectionId(undefined)}>Todo el ministerio</button>
          </div>
          <ul className="portfolio-roster">
            {sections.map(section => {
              const postId = directorPostId(ministryId, section.id);
              const director = state.civic.contacts.find(contact => contact.postId === postId);
              const selected = sectionId === section.id;
              const toggle = () => setSectionId(current => current === section.id ? undefined : section.id);
              return <li key={section.id}>
                {director ? <>
                  <div className="portfolio-section-filter">
                    <PersonalityPortraitButton className="portfolio-portrait portfolio-director-portrait" person={director} state={state} onOpen={onMeet} />
                    <button type="button" className="portfolio-section-name" aria-pressed={selected} onClick={toggle}>{section.name}</button>
                  </div>
                  <span className="portfolio-director-name">{director.name}</span>
                </> : <>
                  <div className="portfolio-section-filter">
                    <VacantPortrait className="portfolio-portrait portfolio-director-portrait" label={`Buscar responsable · ${section.name}`}
                      onSelect={() => onPickCandidate({ postId })} />
                    <button type="button" className="portfolio-section-name" aria-pressed={selected} onClick={toggle}>{section.name}</button>
                  </div>
                  <span className="portfolio-director-name">Dirección vacante</span>
                </>}
              </li>;
            })}
          </ul>
        </section>

        <nav className="portfolio-tabs" aria-label="Contenido del ministerio">
          {tabs.map(({ id, label, Icon }) => <button key={id} type="button" aria-pressed={id === tab} onClick={() => setTab(id)}>
            <Icon size={16} aria-hidden="true" /> {label}
          </button>)}
        </nav>

        <div className="portfolio-body">
          <aside className="portfolio-history" aria-labelledby={historyId} ref={history}>
            <h3 id={historyId}>Historial</h3>
            {historyRows.length ? <ul>
              {historyRows.map(row => <li key={row.id} data-tone={row.tone}>
                <span>{row.title}</span>
                <small>{row.status} · <time dateTime={row.date}>{formatCalendarDateShort(row.date)}</time></small>
              </li>)}
            </ul> : <p className="portfolio-note">{currentSection ? 'Esta sección aún no tiene historial.' : 'Aún no hay registros.'}</p>}
          </aside>

          <div className="portfolio-content" ref={content} role="region" tabIndex={0} aria-label={tabs.find(item => item.id === tab)?.label}>
            {tab === 'legislacion' && <>
              <h3>Leyes disponibles</h3>
              {laws.length ? <ul className="portfolio-laws">
                {laws.map(law => {
                  const expanded = law.id === openLawId;
                  const pending = state.civic.bills.some(bill => LAW_BY_ID[bill.lawId]?.policyId === law.policyId);
                  const section = sectionForLaw(ministryId, law.id);
                  return <li key={law.id} ref={law.id === focusLawId ? focusedLaw : undefined}>
                    <button type="button" className="portfolio-law-button" aria-haspopup="dialog" onClick={() => setOpenLawId(law.id)}>
                      <FileText size={17} aria-hidden="true" />
                      <span>
                        <strong>{law.title}</strong>
                        {!currentSection && section && <small>{section.name}</small>}
                      </span>
                      {pending && <small className="portfolio-law-status">En trámite</small>}
                      <ChevronDown size={16} aria-hidden="true" />
                    </button>
                    {expanded &&
                      <LawDossier {...actions} lawId={law.id} onClose={() => setOpenLawId(undefined)} />
                    }
                  </li>;
                })}
              </ul> : <p className="portfolio-note">{currentSection ? 'Esta sección aún no tiene leyes disponibles.' : 'Este ministerio aún no tiene leyes disponibles.'}</p>}
            </>}
            {tab === 'presupuesto' && <>{state.finance && <Funding state={state} id={ministryId} update={onFinanceAction}/>}<PortfolioBudget state={state} ministryId={ministryId} sectionId={sectionId} /></>}
            {tab==='mercados'&&businessNavigation&&<MinistryMarket state={state} navigation={businessNavigation} ministry={ministryId}/>}
            {tab === 'empresas' && businessNavigation && <MinistryBusinesses state={state} ministry={ministryId} focus={businessFocus} navigation={businessNavigation} />}
            {tab === 'economia' && state.territorialEconomy && <MinistryEconomyPanel economy={state.territorialEconomy}
              ministryId={ministryId} onOpenRegion={onOpenRegionEconomy} />}
            {tab === 'physical' && physical && state.territorialEconomy && physicalNavigation &&
              <physical.Panel territorial={state.territorialEconomy} navigation={physicalNavigation} />}
            {(tab === 'construccion' || tab === 'operaciones') && ministryId === 'industria' && constructionControls &&
              <ConstructionPanel state={state} controls={constructionControls} operations={tab === 'operaciones'} focus={constructionFocus} />}
            {(tab === 'construccion' || tab === 'operaciones') && ministryId === 'transporte' && constructionControls && <>
              {tab === 'operaciones'
                ? <TransportOperations state={state} controls={constructionControls} focus={constructionFocus} />
                : <TransportStrategicChoices state={state} controls={constructionControls} focus={constructionFocus} />}
              <ConstructionProjects state={state} update={constructionControls.update} ministry="transporte" focusedId={constructionFocus?.projectId} />
            </>}
            {(tab === 'construccion' || tab === 'operaciones') && (ministryId !== 'industria' && ministryId !== 'transporte' || !constructionControls) && <>
              <h3>{tab === 'construccion' ? 'Obras registradas' : 'Operaciones registradas'}</h3>
              {activityRows.length ? <ul className="portfolio-activity">
                {activityRows.map(({ event, sectionId: activitySectionId }) => <li key={event.id}>
                  <div className="portfolio-activity-meta">
                    <time dateTime={event.date}>{formatCalendarDateShort(event.date)}</time>
                    {!currentSection && <span>{sections.find(section => section.id === activitySectionId)?.name}</span>}
                  </div>
                  <h4>{newsHeadline(event)}</h4>
                  <p>{newsLead(event)}</p>
                </li>)}
              </ul> : <p className="portfolio-note">Aún no hay {tab === 'construccion' ? 'obras' : 'operaciones'} registradas {currentSection ? 'en esta sección' : 'en este ministerio'}.</p>}
            </>}
          </div>
        </div>
      </section>
    </div>
  );
}
