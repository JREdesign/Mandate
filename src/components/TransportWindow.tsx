import { useMemo, useState } from 'react';
import { ArrowRight, Coins, Gauge, HardHat, Wallet } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { ACTIVITY_BY_ID } from '../game/economy/activities';
import { TAX_BASES } from '../game/finance/catalog';
import { total } from '../game/finance/ledger';
import { TRANSPORT_LAWS } from '../game/transport/laws';
import { transportAreas } from '../game/transport/catalog';
import type { MinistryFocusTab } from '../game/navigation';
import { transportMoney, transportOverview, type TransportAdviceTarget } from '../game/transport/portfolio';
import type { AppointmentTarget } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import { ConstructionMetric } from './ConstructionAssessment';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { MinistryBusinesses, type BusinessNavigation } from './EnterprisePanels';
import { MinistryMarket } from './ExchangePanels';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { LawCatalogue } from './LawCatalogue';
import { LawHistoryWindow } from './LawHistoryWindow';
import { leadingMinisterAdvice, MinisterAdviceWindow } from './MinisterAdviceWindow';
import { ministerialTabs, ministerIdentity, MinisterialWindow } from './MinisterialWindow';
import { renderMinistryIcon } from './MinistryDock';
import type { FinanceUpdate } from './PublicFinance';
import { TransportBudget } from './TransportBudget';
import { TransportWorks } from './TransportWorks';
import { TerritorialBudgetLink } from './TerritorialBudgetLink';
import { incomeName } from './treasuryFigures';
import './transportPortfolio.css';

const tabs = ministerialTabs('transporte');
type Tab = typeof tabs[number][0];
const lawGroups = [
  { label: 'Control y seguridad vial', laws: TRANSPORT_LAWS.slice(0, 7) },
  { label: 'Tecnología y regulación', laws: TRANSPORT_LAWS.slice(7, 11) },
  { label: 'Fiscalidad y servicios', laws: [...TRANSPORT_LAWS.slice(11), LAW_BY_ID.carburantes] },
];

function TransportIndicators({ overview }: { overview: ReturnType<typeof transportOverview> }) {
  const { current, plan, currentReceipts, services } = overview;
  const recorded = current.months > 0 || current.expense > 0 || current.income > 0;
  const metrics = [
    { Icon: Wallet, label: 'Gasto propio', value: transportMoney(recorded ? current.expense : plan.monthly * 12),
      scope: recorded ? 'Ejercicio en curso' : 'Previsión anual de apertura', origin: recorded
        ? 'Gasto de Transporte registrado por Hacienda, incluidas las obras públicas.'
        : `Estimación con la actividad actual. Incluye ${transportMoney(total(plan.fixed) * 12)} al año de gastos fijos y protegidos por ley.` },
    { Icon: Coins, label: 'Ingresos públicos', value: transportMoney(recorded ? current.income : total(currentReceipts) * 12),
      scope: recorded ? 'Ejercicio en curso' : 'Previsión anual de apertura', origin: 'Ingresos que se atribuyen a Transporte por los peajes públicos y los impuestos de matriculación y circulación.' },
    { Icon: HardHat, label: 'Obras públicas', value: transportMoney(current.lines.Obras ?? 0), scope: 'Gasto contabilizado en el ejercicio',
      origin: `Registra el gasto de las obras de Transporte reconocidas por Hacienda. Quedan compromisos pendientes por ${transportMoney(overview.committed)}.` },
    { Icon: Gauge, label: 'Calidad del servicio', value: quantity(services.quality * 100, 1) + ' %', scope: 'Respecto al inicio de la campaña',
      origin: `Resume la capacidad de las distintas áreas del transporte. La seguridad vial está al ${quantity(services.safety * 100, 1)} % y la cobertura al ${quantity(services.access * 100, 1)} % de sus valores iniciales. Se actualiza con los pagos y los servicios prestados de cada mes.` },
  ];
  return <ul className="treasury-indicators" aria-label="Situación de Transporte">
    {metrics.map(({ label, Icon, value, scope, origin }) => <li key={label}>
      <Icon size={22} aria-hidden="true" /><span>{label}</span>
      <Explain title={label} content={<span className="tooltip-copy">{scope}. {origin}</span>}><strong className="treasury-indicator-value">{value}</strong></Explain>
      <small>{scope}</small>
    </li>)}
  </ul>;
}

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
  const { forecast } = overview;

  return <><MinisterialWindow state={state} ministry="transporte" icon={renderMinistryIcon('transporte', 'size-6')}
    brief={{ assessment: overview.assessment, advice: leadingMinisterAdvice(overview.advice[0], follow) }}
    onReference={businessNavigation?.reference}
    accounts={{ periods: overview, plan: overview.plan, openingReceipts: overview.currentReceipts, details: (_, current) => current && forecast && <>
      <ConstructionMetric label="Ingresos previstos al acabar el año" explanation={`Suma la recaudación de este año y la que se espera ingresar en los ${overview.upcoming} meses restantes según los peajes, los tributos y la actividad actuales.`}>{transportMoney(forecast.income)}</ConstructionMetric>
      <ConstructionMetric label="Gasto previsto al acabar el año" explanation={`Suma lo ya contabilizado y el coste previsto de servicios y obligaciones. Incluye hasta ${transportMoney(forecast.territorialExtra)} en refuerzos territoriales si hay fondos. ${forecast.workRate === undefined ? 'Para prever el gasto restante en obras hacen falta tres meses completos.' : `Las obras han absorbido ${transportMoney(forecast.workRate)} al mes durante el último trimestre. Su previsión se limita al dinero comprometido.`}`}>{transportMoney(forecast.expense)}</ConstructionMetric>
    </> }}
    tabs={tabs} active={tab} onTab={show}
    onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => setAdviceOpen(true)}
    summary={{ indicators: <TransportIndicators overview={overview} />, followUp: <>
      {businessNavigation && state.enterprises && <details className="treasury-detail" open={businessOpen} onToggle={event => setBusinessOpen(event.currentTarget.open)}>
        <summary>Empresas y operadores</summary>{businessOpen && <MinistryBusinesses state={state} ministry="transporte" focus={businessFocus} navigation={businessNavigation} />}
      </details>}
      {businessNavigation && state.exchange && <details className="treasury-detail" onToggle={event => setMarketsOpen(event.currentTarget.open)}>
        <summary>Mercados y logística</summary>{marketsOpen && <MinistryMarket state={state} ministry="transporte" navigation={businessNavigation} />}
      </details>}
    </>, related: <div className="treasury-actions">{Object.keys(overview.incomeLabels).map(id => <Explain key={id} title={incomeName(id)} focusable={false}
      content={<span className="tooltip-copy">{TAX_BASES[id]}</span>}>
      <button type="button" className="treasury-link" onClick={() => setHistoryLawId(id)}>{incomeName(id)} <ArrowRight size={14} aria-hidden="true" /></button>
    </Explain>)}</div> }}>
    {tab === 'legislacion' && <LawCatalogue {...actions} focusLawId={lawFocus} groups={lawGroups} ministry="transporte" onHistory={setHistoryLawId} />}
    {tab === 'presupuestos' && overview.plan.transport && <>
        <TransportBudget key={area ?? 'budget'} state={state} plan={overview.plan.transport} update={onFinanceAction} initialArea={area} />
        <TerritorialBudgetLink ministry="transporte" area={area} open={constructionControls?.openTerritorial} />
      </>}
    {tab === 'construccion' && constructionControls && <TransportWorks state={state} controls={constructionControls} focus={workFocus} />}
  </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver a Transporte" onProfile={onMeet}
      title={minister ? `Consejo ${minister.gender === 'f' ? 'de la ministra' : 'del ministro'}` : 'Valoración de Transporte'}
      assessment={overview.assessment} advice={overview.advice} onClose={() => setAdviceOpen(false)} onAction={follow} />}
    {historyLawId && <LawHistoryWindow state={state} lawId={historyLawId} onClose={() => setHistoryLawId(undefined)} />}
  </>;
}
