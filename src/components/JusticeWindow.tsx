import { useMemo, useState } from 'react';
import { Clock3, Landmark, LockKeyhole, Scale, UsersRound } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { formatDataPeriod } from '../game/concepts';
import { consolidate } from '../game/finance/ledger';
import { commitments, ministryPlans, territorialExtraForecast } from '../game/finance/spending';
import type { MinisterAdvice } from '../game/finance/treasuryAdvice';
import type { Period } from '../game/finance/types';
import { JUDGE_GOAL, JUSTICE_ADMINISTRATION, JUSTICE_CIVIL, JUSTICE_PENAL, JUSTICE_TRANSPARENCY, ORGANIZATION_REGULATION } from '../game/justice/laws';
import { judgeTarget } from '../game/justice/budget';
import { justiceCut, prisonOccupancy } from '../game/justice/model';
import { justiceConcerns } from '../game/justice/observations';
import { JUSTICE_BY_AREA, JUSTICE_FACILITIES, JUSTICE_POSTS, justiceFacilityIds, type JusticeArea, type JusticeFacilityId } from '../game/justice/profile';
import { sum } from '../game/policies';
import type { AppointmentTarget, GameState } from '../game/types';
import type { LegislationActions } from './CivicWorkspace';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { Explain } from './Explain';
import { LawCatalogue } from './LawCatalogue';
import { JusticeBudget } from './JusticeBudget';
import { JusticeOperations } from './JusticeOperations';
import { JudicialDirectory, type JudicialNavigation } from './JudicialCases';
import { judicialDigits } from './JusticeIndicators';
import { LawHistoryWindow } from './LawHistoryWindow';
import { MinisterAdviceWindow } from './MinisterAdviceWindow';
import { MinisterialWindow, ministerialTabs, ministerIdentity } from './MinisterialWindow';
import type { FinanceUpdate } from './PublicFinance';
import { ServiceWorks } from './ServiceWorks';
import { TreasuryDistribution } from './TreasuryDistribution';
import { TreasuryTrend } from './TreasuryTrend';
import { TerritorialBudgetLink } from './TerritorialBudgetLink';
import { justiceWorkIcons } from './transportWorksIcons';
import './transportPortfolio.css';

const tabs = ministerialTabs('justicia');
const facilities = justiceFacilityIds.map(id => ({ id, name: JUSTICE_FACILITIES[id].name, Icon: justiceWorkIcons[id] }));
type Tab = typeof tabs[number][0];
const groups = [
  { label: 'Administración de Justicia', laws: [LAW_BY_ID['independencia-judicial'], ...JUSTICE_ADMINISTRATION] },
  { label: 'Código Penal', laws: JUSTICE_PENAL },
  { label: 'Corrupción y transparencia', laws: JUSTICE_TRANSPARENCY },
  { label: 'Derechos civiles y religiosos', laws: [LAW_BY_ID.matrimonio, ...JUSTICE_CIVIL, LAW_BY_ID['regimen-cultos'], LAW_BY_ID['regulacion-cultos']] },
  { label: 'Regulación de organizaciones', laws: [ORGANIZATION_REGULATION] },
];
const icons = [Scale, Clock3, LockKeyhole, UsersRound];

function justicePeriod(period: Period): Period {
  const lines = Object.fromEntries(Object.entries(period.lines).filter(([id]) => id.startsWith('justicia/'))
    .map(([id, value]) => [id.replace(/^justicia\/(?:Justicia · )?/, ''), value]));
  const income = period.sources['tasas-judiciales'] ?? 0;
  const expense = period.ministries.justicia ?? 0;
  return { ...period, income, expense, balance: income - expense, lines, taxes: 0, interest: 0, sources: income ? { 'tasas-judiciales': income } : {} };
}

function financeOverview(state: GameState) {
  const finance = state.finance!;
  const plans = ministryPlans(state);
  const plan = plans.justicia;
  const closed = finance.monthly.filter(period => period.date.startsWith(state.currentDate.slice(0, 4)));
  const current = justicePeriod(consolidate([...closed, finance.current])!);
  const history = { monthly: finance.monthly.map(justicePeriod), annual: finance.annual.map(justicePeriod) };
  const months = Math.max(0, 12 - closed.length);
  const committed = commitments(state).justicia ?? 0;
  const last = history.monthly.slice(-3);
  const rate = last.length === 3 ? sum(last.map(row => row.lines.Obras ?? 0)) / 3 : 0;
  const ordinary = sum(Object.values(plan.fixed)) + sum(plan.justice?.lines.map(line => line.executable) ?? []);
  const territorialExtra = territorialExtraForecast(state, months, plans).justicia ?? 0;
  return { plan, current, history, committed, months, territorialExtra,
    expense: current.expense + months * ordinary + Math.min(committed, months * rate) + territorialExtra,
    income: current.income + (last.at(-1)?.income ?? 0) * months };
}

function JusticeAccounts({ accounts }: { accounts: ReturnType<typeof financeOverview> }) {
  const opening = !accounts.current.months && !accounts.current.expense;
  const items = opening ? { ...accounts.plan.fixed, ...Object.fromEntries(accounts.plan.justice?.lines.map(line => [line.name, line.planned]) ?? []) }
    : accounts.current.lines;
  const expenses = Object.entries(items).map(([label, amount]) => ({ id: label, label, amount: opening ? amount * 12 : amount }));
  return <>
    <dl className="construction-objective-totals">
      <ConstructionMetric label="Gasto registrado" explanation="Gastos y obras imputados a Justicia en el libro de Hacienda del ejercicio en curso.">{money(accounts.current.expense)}</ConstructionMetric>
      <ConstructionMetric label="Ingresos atribuidos" explanation="Cobros del ejercicio registrados como tasas judiciales. Los ingresos generales se consultan en Hacienda.">{money(accounts.current.income)}</ConstructionMetric>
      <ConstructionMetric label="Gasto previsto al cierre" explanation={`Gasto registrado más ${accounts.months} meses al ritmo ejecutable. La previsión acota la obra al saldo comprometido e incluye hasta ${money(accounts.territorialExtra)} de refuerzos adicionales vigentes según su duración y capacidad actual, sujetos a caja.`}>{money(accounts.expense)}</ConstructionMetric>
      <ConstructionMetric label="Ingresos previstos al cierre" explanation="Ingresos atribuidos más la recaudación del último mes al mismo ritmo.">{money(accounts.income)}</ConstructionMetric>
      <ConstructionMetric label="Compromisos de obra" explanation="Desembolsos pendientes de los proyectos vigentes de Justicia.">{money(accounts.committed)}</ConstructionMetric>
    </dl>
    <TreasuryDistribution title="Distribución del gasto" rows={expenses} total={sum(expenses.map(row => row.amount))} kind="expense"
      scope={{ label: opening ? 'Plan anual de apertura' : 'Ejercicio en curso', origin: opening ? 'Asignaciones ordinarias anualizadas del plan de Hacienda.' : 'Libro de Hacienda del ejercicio actual.', inherited: false }}
      interactive totalOrigin="Partidas de Justicia del libro compartido de Hacienda." />
    <TreasuryTrend history={accounts.history} title="Evolución de las cuentas de Justicia" />
  </>;
}

type Destination = { tab: 'presupuestos'; area: JusticeArea } | { tab: 'construccion'; facility: JusticeFacilityId };
type Props = LegislationActions & { focusLawId?: string; focusBudgetArea?: JusticeArea; focusTab?: import('../game/navigation').MinistryFocusTab; onFinanceAction?: FinanceUpdate; onScheduleMeeting: (id: string) => void; judicialNavigation?: JudicialNavigation; modal?: boolean;
  onPickCandidate: (target: AppointmentTarget) => void; onClose: () => void; constructionControls?: ConstructionControls; constructionFocus?: ConstructionFocus };

export function JusticeWindow({ focusLawId, focusBudgetArea, focusTab, onFinanceAction, onScheduleMeeting, onPickCandidate, onClose, constructionControls,
  constructionFocus, judicialNavigation, modal, ...actions }: Props) {
  const { state, onMeet } = actions;
  const { minister, office } = ministerIdentity(state, 'justicia');
  const [tab, setTab] = useState<Tab>(focusBudgetArea ? 'presupuestos' : constructionFocus ? 'construccion'
    : focusLawId ? 'legislacion' : tabs.find(([id]) => id === focusTab)?.[0] ?? 'resumen');
  const [area, setArea] = useState<JusticeArea>();
  const [lawId, setLawId] = useState(focusLawId);
  const [facility, setFacility] = useState<JusticeFacilityId>();
  const [historyId, setHistoryId] = useState<string>();
  const [adviceOpen, setAdviceOpen] = useState(false);
  const accounts = useMemo(() => financeOverview(state), [state.finance, state.justice, state.civic, state.currentDate,
    state.territorialEconomy, state.construction, state.enterprises, state.exchange, state.constitution, state.territorialManagement, state.regionControllers, state.interior, state.transport]);
  const cut = justiceCut(state)!;
  const concerns = justiceConcerns(state);
  const advice: MinisterAdvice<Destination>[] = concerns.slice(0, 4).map(item => {
    const prisonPressure = item.id === 'justicia-ocupacion';
    return {
      id: item.id, title: item.title, finding: item.summary, tone: item.priority >= 70 ? 'problem' : 'risk',
      consequence: prisonPressure ? 'Si escasean las plazas operativas, los centros tienen más dificultades para sostener la reinserción.'
        : 'El servicio se adapta de forma gradual según el personal, las instalaciones y los pagos que recibe.',
      recommendation: prisonPressure ? 'Compara las plazas que hay con las que pueden utilizarse.' : 'Consulta la asignación vigente y los últimos pagos.',
      action: prisonPressure ? { label: 'Revisar el inventario penitenciario', target: { tab: 'construccion', facility: 'prisiones' } }
        : { label: 'Consultar financiación de ' + JUSTICE_BY_AREA[item.area][1].toLocaleLowerCase('es'), target: { tab: 'presupuestos', area: item.area } },
    };
  });
  const assessment = advice[0]?.finding ?? 'El balance mensual recoge los asuntos pendientes, la dotación de los tribunales y las plazas que pueden utilizar las prisiones.';
  const occupancy = prisonOccupancy(cut);
  const displayPeriod = formatDataPeriod(cut.date, !state.justice!.monthly.length);
  function follow(target: Destination) {
    setAdviceOpen(false);
    if (target.tab === 'presupuestos') setArea(target.area);
    else setFacility(target.facility);
    setTab(target.tab);
  }
  return <>
    <MinisterialWindow state={state} ministry="justicia" icon={<Scale size={23} />} institutionalPosts={JUSTICE_POSTS} modal={modal}
      brief={{ assessment, indicators: <ul className="treasury-indicators interior-indicators">{judicialDigits(cut).map((metric, index) => {
        const Icon = icons[index];
        return <li key={metric.key}><Icon size={20} aria-hidden="true" /><span>{metric.title}</span>
          <Explain title={metric.title} content={<span className="tooltip-copy">{displayPeriod}. {metric.explanation}</span>}>
            <strong className="treasury-indicator-value">{metric.label}</strong>
          </Explain>
          {metric.key === 'prisoners' && occupancy !== undefined ? <small>{quantity(occupancy)} % de {quantity(cut.places, 0)} plazas</small> : <small>{displayPeriod}</small>}
        </li>;
      })}</ul> }} tabs={tabs} active={tab} onTab={setTab}
      onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => setAdviceOpen(true)}>
      {tab === 'resumen' && <>
        <JusticeOperations cut={cut} period={displayPeriod} goal={judgeTarget(state)} onBudget={area => follow({ tab: 'presupuestos', area })}
          onStaffing={() => { setLawId(JUDGE_GOAL); setTab('legislacion'); }} onWork={facility => follow({ tab: 'construccion', facility })} />
        {advice.length > 0 && <section className="transport-section"><h3>Asuntos que requieren tu atención</h3>
          <ul className="transport-advice">{advice.slice(0, 3).map(item => <li key={item.id}><Landmark size={17} />
            <div><h4>{item.title}</h4><p>{item.finding}</p><button type="button" className="treasury-link" onClick={() => follow(item.action.target)}>{item.action.label}</button></div>
          </li>)}</ul></section>}
        <JusticeAccounts accounts={accounts} />
      </>}
      {tab === 'legislacion' && <LawCatalogue key={lawId} {...actions} groups={groups} focusLawId={lawId} ministry="justicia" onHistory={setHistoryId} />}
      {tab === 'presupuestos' && accounts.plan.justice && <>
        <TerritorialBudgetLink ministry="justicia" area={area ?? focusBudgetArea} open={constructionControls?.openTerritorial} />
        <JusticeBudget key={area ?? 'budget'} state={state} plan={accounts.plan.justice} update={onFinanceAction} initialArea={area}
          focusedArea={area ? undefined : focusBudgetArea} />
      </>}
      {tab === 'construccion' && constructionControls && <ServiceWorks ministry="justicia" facilities={facilities} state={state} controls={constructionControls}
        focus={facility ? { tab: 'construccion', facilityId: facility } : constructionFocus} />}
      {(tab === 'casos' || tab === 'encarceladas') && judicialNavigation && <JudicialDirectory state={state} mode={tab} navigation={judicialNavigation} />}
    </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver a Justicia" onProfile={onMeet}
      title="Consejo de Justicia" assessment={assessment} advice={advice} onClose={() => setAdviceOpen(false)} onAction={follow} />}
    {historyId && <LawHistoryWindow state={state} lawId={historyId} onClose={() => setHistoryId(undefined)} />}
  </>;
}
