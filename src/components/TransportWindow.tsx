import { useMemo, useState } from 'react';
import { LAW_BY_ID } from '../game/civicData';
import { ACTIVITY_BY_ID } from '../game/economy/activities';
import { TRANSPORT_LAWS } from '../game/transport/laws';
import { transportAreas } from '../game/transport/catalog';
import type { MinistryFocusTab } from '../game/navigation';
import { transportOverview, type TransportAdviceTarget } from '../game/transport/portfolio';
import type { AppointmentTarget } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { MinistryBusinesses, type BusinessNavigation } from './EnterprisePanels';
import { MinistryMarket } from './ExchangePanels';
import { LawCatalogue } from './LawCatalogue';
import { LawHistoryWindow } from './LawHistoryWindow';
import { leadingMinisterAdvice, MinisterAdviceWindow } from './MinisterAdviceWindow';
import { ministerialTabs, ministerIdentity, MinisterialWindow } from './MinisterialWindow';
import { renderMinistryIcon } from './MinistryDock';
import type { FinanceUpdate } from './PublicFinance';
import { TransportBudget } from './TransportBudget';
import { TransportIndicators, TransportOverview } from './TransportOverview';
import { TransportWorks } from './TransportWorks';
import { TerritorialBudgetLink } from './TerritorialBudgetLink';
import './transportPortfolio.css';

const tabs = ministerialTabs('transporte');
type Tab = typeof tabs[number][0];
const lawGroups = [
  { label: 'Control y seguridad vial', laws: TRANSPORT_LAWS.slice(0, 7) },
  { label: 'Tecnología y regulación', laws: TRANSPORT_LAWS.slice(7, 11) },
  { label: 'Fiscalidad y servicios', laws: [...TRANSPORT_LAWS.slice(11), LAW_BY_ID.carburantes] },
];

type Props = LegislationActions & {
  focusLawId?: string;
  focusTab?: MinistryFocusTab;
  focusBudgetArea?: string;
  onFinanceAction?: FinanceUpdate;
  onScheduleMeeting: (id: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void;
  onClose: () => void;
  constructionControls?: ConstructionControls;
  constructionFocus?: ConstructionFocus;
  businessNavigation?: BusinessNavigation;
};

export function TransportWindow({ focusLawId, focusTab, focusBudgetArea, onFinanceAction, onScheduleMeeting, onPickCandidate, onClose, constructionControls,
  constructionFocus, businessNavigation, ...actions }: Props) {
  const { state, onMeet } = actions;
  const businessFocus = focusLawId && ACTIVITY_BY_ID[focusLawId.split('/').at(-1)!]?.ministry === 'transporte' ? focusLawId : undefined;
  const lawFocus = focusLawId && !businessFocus ? focusLawId : undefined;
  const [tab, setTab] = useState<Tab>(constructionFocus ? 'construccion' : lawFocus ? 'legislacion'
    : tabs.find(([id]) => id === focusTab)?.[0] ?? 'resumen');
  const [destination, setDestination] = useState<TransportAdviceTarget | undefined>(() => {
    const area = transportAreas.find(id => id === focusBudgetArea);
    return area && { tab: 'presupuestos', area };
  });
  const [historyLawId, setHistoryLawId] = useState<string>();
  const [adviceOpen, setAdviceOpen] = useState(false);
  const [businessOpen, setBusinessOpen] = useState(!!businessFocus);
  const [marketsOpen, setMarketsOpen] = useState(false);
  const { minister, office } = ministerIdentity(state, 'transporte');
  const overview = useMemo(() => transportOverview(state), [state.finance, state.construction, state.transport, state.territorialEconomy,
    state.civic, state.currentDate, state.nations, state.enterprises, state.exchange, state.territorialManagement, state.regionControllers, state.interior, state.justice]);
  function show(next: Tab, target?: TransportAdviceTarget) {
    setDestination(target);
    setTab(next);
  }
  function follow(target: TransportAdviceTarget) {
    setAdviceOpen(false);
    show(target.tab, target);
  }
  const area = destination?.tab === 'presupuestos' ? destination.area : undefined;
  const workFocus = destination?.tab === 'construccion' ? { tab: 'construccion' as const, projectId: destination.projectId } : constructionFocus;

  return <><MinisterialWindow state={state} ministry="transporte" icon={renderMinistryIcon('transporte', 'size-6')}
    brief={{ assessment: overview.assessment, advice: leadingMinisterAdvice(overview.advice[0], follow),
      indicators: <TransportIndicators overview={overview} /> }}
    tabs={tabs} active={tab} onTab={show}
    onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => setAdviceOpen(true)}>
    {tab === 'resumen' && <>
      <TransportOverview overview={overview} date={state.currentDate} onLaw={setHistoryLawId} />
      {businessNavigation && state.enterprises && <details className="treasury-detail" open={businessOpen} onToggle={event => setBusinessOpen(event.currentTarget.open)}>
        <summary>Empresas y operadores</summary>{businessOpen && <MinistryBusinesses state={state} ministry="transporte" focus={businessFocus} navigation={businessNavigation} />}
      </details>}
      {businessNavigation && state.exchange && <details className="treasury-detail" onToggle={event => setMarketsOpen(event.currentTarget.open)}>
        <summary>Mercados y logística</summary>{marketsOpen && <MinistryMarket state={state} ministry="transporte" navigation={businessNavigation} />}
      </details>}
    </>}
    {tab === 'legislacion' && <LawCatalogue {...actions} focusLawId={lawFocus} groups={lawGroups} ministry="transporte" onHistory={setHistoryLawId} />}
    {tab === 'presupuestos' && overview.plan.transport && <>
        <TerritorialBudgetLink ministry="transporte" area={area} open={constructionControls?.openTerritorial} />
        <TransportBudget key={area ?? 'budget'} state={state} plan={overview.plan.transport} update={onFinanceAction} initialArea={area} />
      </>}
    {tab === 'construccion' && constructionControls && <TransportWorks state={state} controls={constructionControls} focus={workFocus} />}
  </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver a Transporte" onProfile={onMeet}
      title={minister ? `Consejo ${minister.gender === 'f' ? 'de la ministra' : 'del ministro'}` : 'Valoración de Transporte'}
      assessment={overview.assessment} advice={overview.advice} onClose={() => setAdviceOpen(false)} onAction={follow} />}
    {historyLawId && <LawHistoryWindow state={state} lawId={historyLawId} onClose={() => setHistoryLawId(undefined)} />}
  </>;
}
