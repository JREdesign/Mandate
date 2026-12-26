import { useEffect, useId, useMemo, useState } from 'react';
import { Landmark } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import type { Creditor } from '../game/finance/credit';
import { treasuryOverview } from '../game/finance/treasury';
import type { TreasuryAdviceTarget } from '../game/finance/treasuryAdvice';
import type { TreasuryReferenceSection } from '../game/news';
import type { AppointmentTarget } from '../game/types';
import type { MinistryId } from '../game/ministries';
import type { MinistryFocusTab } from '../game/ministryCapabilities';
import type { LegislationActions } from './CivicWorkspace';
import { DebtPanel } from './DebtPanel';
import type { BusinessNavigation } from './EnterprisePanels';
import { FinanceLegislation } from './FinanceLegislation';
import { LawHistoryWindow } from './LawHistoryWindow';
import { MinisterAdviceWindow } from './MinisterAdviceWindow';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryAttention, TreasuryBudget, TreasuryCash, TreasuryIndicators } from './TreasuryOverview';
import { TreasuryReport, type TreasuryReportSection } from './TreasuryReport';
import { TreasuryTrend } from './TreasuryTrend';
import { ministerialTabs, ministerIdentity, MinisterialWindow } from './MinisterialWindow';
import './treasuryExecutive.css';

const tabs = ministerialTabs('hacienda');
type View =
  | { tab: 'resumen'; jump?: 'report' }
  | { tab: 'legislacion'; lawId?: string }
  | { tab: 'financiacion'; focus?: Creditor | 'creditors'; dialog?: 'calendar' | 'configuration'; visit?: number };

interface Props extends LegislationActions {
  focusTab?: MinistryFocusTab;
  focusLawId?: string;
  treasurySection?: TreasuryReferenceSection;
  treasuryCreditor?: Creditor;
  treasurySpending?: MinistryId;
  onFinanceAction?: FinanceUpdate;
  onScheduleMeeting: (id: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void;
  onClose: () => void;
  businessNavigation?: BusinessNavigation;
}

export function TreasuryWindow({ focusTab, focusLawId, treasurySection, treasuryCreditor, treasurySpending, onFinanceAction, onScheduleMeeting, onPickCandidate, onClose, businessNavigation, ...actions }: Props) {
  const { state, onMeet } = actions;
  const reportId = useId();
  const creditorsId = useId();
  const [view, setView] = useState<View>(() => {
    if (focusLawId && LAW_BY_ID[focusLawId]?.ministry === 'hacienda') return { tab: 'legislacion', lawId: focusLawId };
    if (treasurySection === 'debt-calendar') return { tab: 'financiacion', dialog: 'calendar' };
    if (treasurySection === 'credit-settings') return { tab: 'financiacion', dialog: 'configuration' };
    if (treasuryCreditor || treasurySection === 'creditors') return { tab: 'financiacion', focus: treasuryCreditor ?? 'creditors' };
    if (treasurySection) return { tab: 'resumen', jump: 'report' };
    return { tab: tabs.find(([id]) => id === focusTab)?.[0] ?? 'resumen' };
  });
  const [adviceOpen, setAdviceOpen] = useState(false);
  const [reportSection, setReportSection] = useState<TreasuryReportSection>(treasurySection === 'income' || treasurySection === 'expense'
    ? treasurySection : 'accounts');
  const [spendingFocus, setSpendingFocus] = useState(treasurySpending);
  const [historyLawId, setHistoryLawId] = useState<string>();
  const { finance, currentDate, civic, constitution, politics, territorialEconomy, nations, construction, enterprises, exchange } = state;
  const overview = useMemo(() => treasuryOverview(state),
    [finance, currentDate, civic, constitution, politics, territorialEconomy, nations, construction, enterprises, exchange, state.phase, state.playerNationId, state.territorialManagement, state.regionControllers, state.transport, state.interior, state.justice]);
  const { minister, office } = ministerIdentity(state, 'hacienda');

  useEffect(() => {
    const destination = view.tab === 'resumen' && view.jump ? reportId : view.tab === 'financiacion' && view.focus
      ? view.focus === 'creditors' ? creditorsId : `${creditorsId}-${view.focus}` : undefined;
    if (!destination) return;
    const target = document.getElementById(destination);
    target?.scrollIntoView({ block: 'start' });
    target?.focus({ preventScroll: true });
  }, [view, reportId, creditorsId]);

  function showReport(section: TreasuryReportSection, ministry?: MinistryId) {
    setSpendingFocus(ministry);
    setReportSection(section);
    setView({ tab: 'resumen', jump: 'report' });
  }

  function followAdvice(target: TreasuryAdviceTarget) {
    setAdviceOpen(false);
    const visit = view.tab === 'financiacion' ? (view.visit ?? 0) + 1 : 1;
    switch (target.kind) {
      case 'debt': setView({ tab: 'financiacion', focus: target.calendar ? undefined : target.request?.creditor ?? 'creditors', dialog: target.calendar ? 'calendar' : undefined, visit }); break;
      case 'spending': showReport('expense', target.ministry); break;
      case 'law': setView({ tab: 'legislacion', lawId: target.lawId }); break;
      case 'report': showReport(target.report); break;
    }
  }

  return <><MinisterialWindow state={state} ministry="hacienda" icon={<Landmark size={26} aria-hidden="true" />}
    brief={{ assessment: overview.assessment, indicators: <TreasuryIndicators overview={overview} date={currentDate} /> }}
    tabs={tabs} active={view.tab} onTab={tab => setView({ tab })}
    onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => setAdviceOpen(true)}>
          <div hidden={view.tab !== 'resumen'} className="treasury-summary-content">
            <TreasuryCash current={overview.current} today={currentDate} onAccounts={() => showReport('accounts')}
              onPayments={() => setView({ tab: 'financiacion', dialog: 'calendar' })} />
            <TreasuryAttention overview={overview} onAdvice={() => setAdviceOpen(true)} advisorLabel={minister
              ? `Consultar ${minister.gender === 'f' ? 'a la ministra' : 'al ministro'}` : 'Consultar valoración de Hacienda'} onAction={followAdvice} />
            <TreasuryTrend history={overview.history} />
            <TreasuryBudget overview={overview} date={currentDate} />
            <TreasuryReport id={reportId} state={state} overview={overview} section={reportSection} spendingFocus={spendingFocus}
              onSection={setReportSection} onLaw={setHistoryLawId} onNews={businessNavigation?.openNews} />
          </div>
          {view.tab === 'legislacion' && <FinanceLegislation key={view.lawId ?? 'catalogue'} {...actions} focusLawId={view.lawId}
            businessNavigation={businessNavigation} onHistory={setHistoryLawId} />}
          {view.tab === 'financiacion' && <DebtPanel key={view.visit ?? 0} state={state} meet={onMeet} update={onFinanceAction}
            schedule={onScheduleMeeting} anchor={creditorsId} initialDialog={view.dialog} />}
  </MinisterialWindow>{adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver a Hacienda" onProfile={onMeet}
    title={minister ? `Consejo ${minister.gender === 'f' ? 'de la ministra' : 'del ministro'}` : 'Valoración de Hacienda'}
    assessment={overview.assessment} advice={overview.advice} onClose={() => setAdviceOpen(false)} onAction={followAdvice} />}
    {historyLawId && <LawHistoryWindow state={state} lawId={historyLawId} onClose={() => setHistoryLawId(undefined)} />}
  </>;
}
