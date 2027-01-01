import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, BriefcaseBusiness, ChartNoAxesCombined, Factory, Globe2 } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { ACTIVITY_BY_ID } from '../game/economy/activities';
import { economicBriefing } from '../game/economy/economicAdvice';
import { ECONOMY_LAWS, type EconomyArea } from '../game/economy/portfolioCatalog';
import type { EconomicSector } from '../game/economy/types';
import { PROGRAM_ACCOUNT } from '../game/enterprises/programs';
import { ministryPlans } from '../game/finance/spending';
import type { MinistryFocusTab } from '../game/navigation';
import type { AppointmentTarget, NewsReference } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import { ConstructionMetric } from './ConstructionAssessment';
import { money } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { EconomicPolicy, type EconomicPolicyFocus } from './EconomicPolicy';
import { EconomicWorks } from './EconomicWorks';
import { EconomyMinistryOverview } from './EconomyMinistryOverview';
import { EconomyBudget } from './EconomyBudget';
import { MinistryBusinesses, type BusinessNavigation } from './EnterprisePanels';
import { LawCatalogue } from './LawCatalogue';
import { LawHistoryWindow } from './LawHistoryWindow';
import { leadingMinisterAdvice, MinisterAdviceWindow } from './MinisterAdviceWindow';
import { MinisterialWindow, ministerialTabs, ministerIdentity } from './MinisterialWindow';
import type { FinanceUpdate } from './PublicFinance';
import { TerritorialBudgetLink } from './TerritorialBudgetLink';
import './economicMinistry.css';

const tabs = ministerialTabs('economia');
type Tab = typeof tabs[number][0];
const laws = (ids: readonly string[]) => ids.map(id => LAW_BY_ID[id]);
const lawGroups = [
  { label: 'Actividad empresarial', laws: laws([ECONOMY_LAWS.regulation, ECONOMY_LAWS.foreign, ECONOMY_LAWS.aid, ECONOMY_LAWS.competition,
    ECONOMY_LAWS.strategic, ECONOMY_LAWS.entrepreneurship]) },
  { label: 'Fiscalidad y comercio', laws: laws(['sociedades', ECONOMY_LAWS.relief, ECONOMY_LAWS.surcharge, 'arancel']) },
  { label: 'Trabajo por cuenta propia', laws: laws([ECONOMY_LAWS.contribution, ECONOMY_LAWS.entry, ECONOMY_LAWS.protection, ECONOMY_LAWS.startup]) },
];

type Props = LegislationActions & {
  onClose: () => void; onScheduleMeeting: (id: string) => void; onPickCandidate: (target: AppointmentTarget) => void;
  onFinanceAction?: FinanceUpdate; businessNavigation?: BusinessNavigation; constructionControls?: ConstructionControls;
  constructionFocus?: ConstructionFocus; focusTab?: MinistryFocusTab; focusLawId?: string; focusBudgetArea?: EconomyArea;
  economicProgram?: string; economicActivity?: string; economicRegion?: string; suspended?: boolean; modal?: boolean;
};

export function EconomyMinistryWindow({ onClose, onScheduleMeeting, onPickCandidate, onFinanceAction, businessNavigation,
  constructionControls, constructionFocus, focusTab, focusLawId, focusBudgetArea, economicProgram, economicActivity, economicRegion,
  suspended, modal, ...actions }: Props) {
  const { state, onMeet } = actions;
  const businessFocus = focusLawId && ACTIVITY_BY_ID[focusLawId.split('/').at(-1)!] ? focusLawId : undefined;
  const [law, focusLaw] = useState(!businessFocus ? focusLawId : undefined);
  const [tab, select] = useState<Tab>(constructionFocus ? 'construccion' : focusBudgetArea ? 'presupuestos' : law ? 'legislacion'
    : businessFocus ? 'politica-economica' : tabs.find(([id]) => id === focusTab)?.[0] ?? 'resumen');
  const [returnToProgram, setReturnToProgram] = useState(false);
  const [adviceOpen, showAdvice] = useState(false);
  const [history, showHistory] = useState<string>();
  const [facility, focusFacility] = useState<ConstructionFocus['facilityId']>();
  const [policyFocus, setPolicyFocus] = useState<EconomicPolicyFocus | undefined>(() => {
    if (economicProgram) return { program: economicProgram };
    const activity = economicActivity && ACTIVITY_BY_ID[economicActivity];
    return activity ? { scope: { sector: activity.sector, activityId: activity.id, regionId: economicRegion }, compose: true } : undefined;
  });
  const [policyKey, resetPolicy] = useState(0);
  const [businessesOpen, showBusinesses] = useState(!!businessFocus);
  const plan = useMemo(() => ministryPlans(state).economia, [state]);
  const briefing = useMemo(() => economicBriefing(state), [state]);
  const { minister, office } = ministerIdentity(state, 'economia');
  const open = (reference: NewsReference) => businessNavigation?.reference(reference);
  const finance = (sector: EconomicSector) => { setPolicyFocus({ scope: { sector }, compose: true }); resetPolicy(key => key + 1); select('politica-economica'); };
  function showLaw(id: string) {
    focusLaw(id);
    setReturnToProgram(true);
    select('legislacion');
  }

  return <>
    <MinisterialWindow state={state} ministry="economia" icon={<ChartNoAxesCombined size={25} aria-hidden="true" />} modal={modal}
      brief={{ assessment: briefing.assessment, advice: leadingMinisterAdvice(briefing.advice[0], open) }} tabs={tabs} active={tab} onTab={select}
      onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => showAdvice(true)}
      onReference={businessNavigation?.reference}
      accounts={{ plan, details: period => <ConstructionMetric label="Financiación ejecutada"
        explanation="Desembolsos de los programas de financiación selectiva en el periodo elegido. El importe ya está incluido en el gasto de Economía.">
        {money(period.lines[PROGRAM_ACCOUNT] ?? 0)}
      </ConstructionMetric> }}
      summary={{ areas: <EconomyMinistryOverview state={state} open={open} onProgram={finance} suspended={suspended}
        onBuild={() => { focusFacility('centros-apoyo-autonomos'); select('construccion'); }} />,
        related: businessNavigation && <section className="transport-section">
          <h3>Estado de la nación</h3>
          <div className="treasury-actions">
            <button type="button" className="treasury-action" onClick={() => open({ kind: 'nation-subject', id: 'economia' })}>
              <ChartNoAxesCombined size={17} aria-hidden="true" /> Evolución económica
            </button>
            {state.exchange && <button type="button" className="treasury-action" onClick={() => open({ kind: 'nation-subject', id: 'economia:produccion-comercio' })}>
              <Factory size={17} aria-hidden="true" /> Producción y comercio
            </button>}
            {state.exchange && <button type="button" className="treasury-action" onClick={() => open({ kind: 'nation-subject', id: 'economia:comercio' })}>
              <Globe2 size={17} aria-hidden="true" /> Comercio exterior
            </button>}
            <button type="button" className="treasury-action" onClick={() => open({ kind: 'nation-subject', id: 'economia:empresas' })}>
              <BriefcaseBusiness size={17} aria-hidden="true" /> Tejido empresarial
            </button>
          </div>
        </section> }}>
      {tab === 'legislacion' && <LawCatalogue key={law} {...actions} focusLawId={law} groups={lawGroups} ministry="economia" onHistory={showHistory} />}
      {tab === 'presupuestos' && <>
        <EconomyBudget state={state} plan={plan} update={onFinanceAction} initialArea={focusBudgetArea} />
        <TerritorialBudgetLink ministry="economia" area={focusBudgetArea} open={constructionControls?.openTerritorial} />
      </>}
      {tab === 'construccion' && constructionControls && <EconomicWorks state={state} controls={constructionControls} open={open}
        focus={facility ? { tab: 'construccion', facilityId: facility } : constructionFocus} />}
      <div hidden={tab !== 'politica-economica'}>
        <EconomicPolicy key={policyKey} state={state} update={onFinanceAction} focus={policyFocus} onLaw={showLaw} suspended={suspended || tab !== 'politica-economica'} />
        {businessNavigation && <>
          {businessNavigation.openCompanyInterventions && <section className="transport-section">
            <header className="treasury-section-head"><h3>Actuaciones sobre empresas</h3>
              <button type="button" className="treasury-link" onClick={businessNavigation.openCompanyInterventions}>
                Elegir una empresa <ArrowUpRight size={14} aria-hidden="true" />
              </button>
            </header>
            <p className="transport-caption">Consulta el expediente de una empresa para evaluar las intervenciones disponibles según su situación y su titularidad.</p>
          </section>}
          <details className="treasury-detail" open={businessesOpen} onToggle={event => showBusinesses(event.currentTarget.open)}>
            <summary>Intervenciones por actividad y región</summary>
            {businessesOpen && <MinistryBusinesses state={state} ministry="economia" focus={businessFocus} navigation={businessNavigation} />}
          </details>
        </>}
      </div>
      {tab === 'legislacion' && returnToProgram && <button type="button" className="treasury-link" onClick={() => { setReturnToProgram(false); select('politica-economica'); }}>
        <ArrowLeft size={16} aria-hidden="true" /> Volver a Política económica
      </button>}
    </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver a Economía" onProfile={onMeet}
      title="Consejo de Economía" assessment={briefing.assessment} advice={briefing.advice} onClose={() => showAdvice(false)}
      onAction={target => { showAdvice(false); open(target); }} suspended={suspended} />}
    {history && <LawHistoryWindow state={state} lawId={history} onClose={() => showHistory(undefined)} />}
  </>;
}
