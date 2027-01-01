import { useMemo, useState } from 'react';
import { ArrowRight, ChartNoAxesCombined, CircleDollarSign } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { ACTIVITY_BY_ID } from '../game/economy/activities';
import { economicBriefing } from '../game/economy/economicAdvice';
import { ECONOMY_LAWS, type EconomyArea } from '../game/economy/portfolioCatalog';
import type { EconomicSector } from '../game/economy/types';
import { reports } from '../game/finance/reports';
import type { MinistryFocusTab } from '../game/navigation';
import type { AppointmentTarget, NewsReference } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { EconomicPolicy, type EconomicPolicyFocus } from './EconomicPolicy';
import { EconomicWorks } from './EconomicWorks';
import { EconomyMinistryOverview } from './EconomyMinistryOverview';
import { EconomyAccounts, EconomyBudget } from './EconomyBudget';
import { MinistryBusinesses, type BusinessNavigation } from './EnterprisePanels';
import { MinistryMarket } from './ExchangePanels';
import { LawCatalogue } from './LawCatalogue';
import { LawHistoryWindow } from './LawHistoryWindow';
import { MinisterAdviceWindow } from './MinisterAdviceWindow';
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
    : tabs.find(([id]) => id === focusTab)?.[0] ?? 'resumen');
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
  const [marketsOpen, showMarkets] = useState(false);
  const accounts = useMemo(() => reports(state), [state]);
  const briefing = useMemo(() => economicBriefing(state), [state]);
  const { minister, office } = ministerIdentity(state, 'economia');
  const open = (reference: NewsReference) => businessNavigation?.reference(reference);
  const treasury = () => open({ kind: 'treasury-spending', id: 'economia' });
  const finance = (sector: EconomicSector) => { setPolicyFocus({ scope: { sector }, compose: true }); resetPolicy(key => key + 1); select('politica-economica'); };
  function showLaw(id: string) { focusLaw(id); select('legislacion'); }

  return <>
    <MinisterialWindow state={state} ministry="economia" icon={<ChartNoAxesCombined size={25} aria-hidden="true" />} modal={modal}
      brief={{ assessment: briefing.assessment }} tabs={tabs} active={tab} onTab={select}
      onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => showAdvice(true)}>
      {tab === 'resumen' && <>
        <EconomyMinistryOverview state={state} open={open} onProgram={finance} suspended={suspended}
          onBuild={() => { focusFacility('centros-apoyo-autonomos'); select('construccion'); }} />
        {briefing.advice.length > 0 && <section className="transport-section economy-advice-lead">
          <div className="treasury-section-head"><h3>{briefing.advice[0].title}</h3>
            <button type="button" className="treasury-link" onClick={() => showAdvice(true)}>Consultar al ministerio <ArrowRight size={14} aria-hidden="true" /></button>
          </div>
          <p>{briefing.advice[0].recommendation}</p>
        </section>}
        <EconomyAccounts state={state} accounts={accounts} treasury={treasury} />
        {businessNavigation && <>
          <details className="treasury-detail" open={businessesOpen} onToggle={event => showBusinesses(event.currentTarget.open)}>
            <summary>Actuaciones sobre empresas</summary>
            {businessesOpen && <MinistryBusinesses state={state} ministry="economia" focus={businessFocus} navigation={businessNavigation} />}
          </details>
          {state.exchange && <details className="treasury-detail" onToggle={event => showMarkets(event.currentTarget.open)}>
            <summary>Mercados y comercio</summary>{marketsOpen && <MinistryMarket state={state} ministry="economia" navigation={businessNavigation} />}
          </details>}
        </>}
      </>}
      {tab === 'legislacion' && <LawCatalogue key={law} {...actions} focusLawId={law} groups={lawGroups} ministry="economia" onHistory={showHistory} />}
      {tab === 'presupuestos' && <>
        <EconomyAccounts state={state} accounts={accounts} treasury={treasury} />
        <TerritorialBudgetLink ministry="economia" area={focusBudgetArea} open={constructionControls?.openTerritorial} />
        <EconomyBudget state={state} accounts={accounts} update={onFinanceAction} initialArea={focusBudgetArea} />
      </>}
      {tab === 'construccion' && constructionControls && <EconomicWorks state={state} controls={constructionControls} open={open}
        focus={facility ? { tab: 'construccion', facilityId: facility } : constructionFocus} />}
      <div hidden={tab !== 'politica-economica'}>
        <EconomicPolicy key={policyKey} state={state} update={onFinanceAction} focus={policyFocus} onLaw={showLaw} suspended={suspended || tab !== 'politica-economica'} />
      </div>
      {tab === 'legislacion' && law && <button type="button" className="treasury-link economy-law-return" onClick={() => select('politica-economica')}>
        <CircleDollarSign size={16} aria-hidden="true" /> Volver a Política económica
      </button>}
    </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver a Economía" onProfile={onMeet}
      title="Consejo de Economía" assessment={briefing.assessment} advice={briefing.advice} onClose={() => showAdvice(false)}
      onAction={target => { showAdvice(false); open(target); }} suspended={suspended} />}
    {history && <LawHistoryWindow state={state} lawId={history} onClose={() => showHistory(undefined)} />}
  </>;
}
