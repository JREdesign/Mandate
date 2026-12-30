import { useMemo, useState } from 'react';
import { Clock3, Landmark, LockKeyhole, Scale, UsersRound } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { formatDataPeriod, formatSpanishInteger, formatSpanishNumber } from '../game/concepts';
import { formatCalendarDateShort } from '../game/calendar';
import { canExerciseExecutive } from '../game/constitution/rules';
import { consolidate } from '../game/finance/ledger';
import { commitments, ministryPlans, territorialExtraForecast } from '../game/finance/spending';
import type { MinisterAdvice } from '../game/finance/treasuryAdvice';
import type { Period } from '../game/finance/types';
import { JUDGE_GOAL, JUSTICE_ADMINISTRATION, JUSTICE_CIVIL, JUSTICE_PENAL, JUSTICE_TRANSPARENCY, ORGANIZATION_REGULATION } from '../game/justice/laws';
import { judgeTarget } from '../game/justice/budget';
import { justiceCut, justiceService, prisonOccupancy } from '../game/justice/model';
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
  { label: 'Administración de Justicia', description: 'Consulte qué garantías protegen a quienes acuden a los tribunales y cómo se organiza el servicio judicial.', laws: [LAW_BY_ID['independencia-judicial'], ...JUSTICE_ADMINISTRATION] },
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
    <section className="transport-section">
      <h3>Cuentas del Ministerio de Justicia</h3>
      <p className="transport-caption">{opening ? 'Primer cierre pendiente' : 'Ejercicio en curso'}</p>
      <dl className="construction-objective-totals">
      <ConstructionMetric label="Gasto registrado" explanation="Reúne lo que Hacienda ha contabilizado este año en servicios y obras de Justicia.">{money(accounts.current.expense)}</ConstructionMetric>
      <ConstructionMetric label="Ingresos por tasas" explanation="Total que se ha cobrado este año en tasas judiciales. Los demás ingresos del Estado se consultan en Hacienda.">{money(accounts.current.income)}</ConstructionMetric>
      <ConstructionMetric label="Inversión en obras" explanation="Pagos que Hacienda ha contabilizado este año en las obras de Justicia. Ya forman parte del gasto registrado.">{money(accounts.current.lines.Obras ?? 0)}</ConstructionMetric>
      <ConstructionMetric label="Gasto previsto al cierre" explanation={`Suma lo ya registrado y el gasto que el Ministerio podría asumir en los ${accounts.months} meses por contabilizar. La previsión de obras se limita al dinero comprometido que queda por desembolsar e incluye hasta ${money(accounts.territorialExtra)} para refuerzos territoriales vigentes si hay dinero en caja.`}>{money(accounts.expense)}</ConstructionMetric>
      <ConstructionMetric label="Ingresos previstos al cierre" explanation="Proyecta lo que queda de año al ritmo de recaudación de tasas del último mes registrado y lo suma a lo ya recaudado.">{money(accounts.income)}</ConstructionMetric>
      <ConstructionMetric label="Compromisos de obra" explanation="Dinero que todavía queda por desembolsar en las obras de Justicia ya aprobadas y abiertas.">{money(accounts.committed)}</ConstructionMetric>
      </dl>
      <TreasuryDistribution title={opening ? 'Distribución de las asignaciones' : 'Distribución del gasto'} rows={expenses} total={sum(expenses.map(row => row.amount))} kind="expense"
      scope={{ label: opening ? 'Plan anual de apertura' : 'Ejercicio en curso', origin: opening ? 'Estimación de doce meses de gasto según las asignaciones iniciales.' : 'Proviene de las cuentas de Hacienda de este año.', inherited: false }}
        interactive totalOrigin={opening ? 'Suma estimada de las asignaciones y obligaciones ordinarias.' : 'Suma del gasto de las partidas de Justicia en las cuentas del Estado.'} />
    </section>
    <TreasuryTrend history={accounts.history} title="Evolución de las cuentas de Justicia" />
  </>;
}

type Destination = { tab: 'presupuestos'; area: JusticeArea } | { tab: 'construccion'; facility: JusticeFacilityId };

function justiceBriefing(state: GameState, cut: NonNullable<ReturnType<typeof justiceCut>>) {
  const occupancy = prisonOccupancy(cut);
  const previous = state.justice!.monthly.at(-4) ?? state.justice!.opening;
  const backlogGrowing = cut.pending / Math.max(1, previous.pending) > 1.04;
  const advice: MinisterAdvice<Destination>[] = justiceConcerns(state).slice(0, 4).map(item => {
    const prisonPressure = item.id === 'justicia-ocupacion';
    const details: Partial<Record<string, Pick<MinisterAdvice<Destination>, 'finding' | 'consequence' | 'recommendation'>>> = {
      'justicia-carga': {
        finding: backlogGrowing
          ? `Los tribunales acumulan ${formatSpanishInteger(cut.pending)} asuntos pendientes, frente a los ${formatSpanishInteger(previous.pending)} del ${formatCalendarDateShort(previous.date)}. La espera estimada es de ${formatSpanishInteger(cut.days)} días${cut.days > 225 ? ' y requiere atención' : ''}.`
          : `Nos preocupa la espera estimada de ${formatSpanishInteger(cut.days)} días por la acumulación de asuntos. Quedan ${formatSpanishInteger(cut.pending)} casos por resolver.`,
        consequence: 'Si entran más asuntos de los que los juzgados consiguen resolver, la espera puede alargarse.',
        recommendation: 'Puede revisar los medios de los tribunales y seguir la evolución de la cola en los próximos partes.',
      },
      'justicia-dotacion': {
        finding: `Hay ${formatSpanishInteger(cut.judges)} jueces en servicio para un objetivo de ${formatSpanishInteger(judgeTarget(state))}.`,
        consequence: 'Las nuevas plazas toman tiempo. Hace falta contar con profesionales cualificados, formar nuevas promociones y financiar las incorporaciones.',
        recommendation: 'Conviene consultar cuántas plazas faltan por cubrir y si los fondos previstos permitirán realizar las incorporaciones.',
      },
      'justicia-ocupacion': {
        finding: `Los centros alojan a ${formatSpanishInteger(cut.prisoners)} personas. La ocupación alcanza el ${formatSpanishNumber(occupancy ?? 0)} % de las plazas físicas.`,
        consequence: 'Si escasean las plazas que pueden utilizarse, los centros tienen más dificultades para sostener los programas de reinserción.',
        recommendation: 'Puede comparar las plazas físicas y operativas en el resumen y consultar dónde se concentran los centros en la ficha de construcción.',
      },
      'justicia-garantias': {
        finding: `La confianza en la Justicia ha bajado a ${formatSpanishNumber(cut.trust)} sobre 100, frente a ${formatSpanishNumber(state.justice!.opening.trust)} al comienzo de la campaña.`,
        consequence: 'La confianza refleja, entre otros factores, cómo funcionan los tribunales y la atención que reciben las víctimas.',
        recommendation: 'Conviene revisar los medios de atención a víctimas y seguir la confianza en los próximos meses.',
      },
      'justicia-acceso': {
        finding: `La capacidad actual de la asistencia jurídica equivale al ${formatSpanishNumber(justiceService(state, 'asistencia') * 100)} % de su nivel ordinario de referencia.`,
        consequence: 'Con menos medios, disminuye la capacidad de prestar asistencia a quienes la necesitan.',
        recommendation: 'Puede consultar qué fondos tiene asignados el servicio y qué parte se ha llegado a pagar.',
      },
      'justicia-reinsercion': {
        finding: `La capacidad estimada de reinserción está en ${formatSpanishNumber(cut.rehabilitation)} sobre 100.`,
        consequence: 'Los programas dependen de los medios con que cuentan y de la capacidad operativa de las prisiones.',
        recommendation: 'Conviene revisar cuánto se dedica a los programas y seguir su capacidad en los próximos meses.',
      },
    };
    const notes = details[item.id] ?? {
      finding: `Hacienda abonó el ${formatSpanishNumber(100 * (state.justice!.paidAreas?.[item.area] ?? 0))} % de la financiación ordinaria de esta partida en el último mes contabilizado.`,
      consequence: 'Una asignación presupuestaria no basta por sí sola para aumentar los medios del servicio: primero deben realizarse los pagos.',
      recommendation: 'Antes de contar con un refuerzo, compare la asignación vigente con el último pago.',
    };
    return {
      id: item.id, title: item.title, tone: item.priority >= 70 ? 'problem' : 'risk', ...notes,
      action: prisonPressure ? { label: 'Revisar el inventario penitenciario', target: { tab: 'construccion', facility: 'prisiones' } }
        : { label: 'Consultar financiación de ' + JUSTICE_BY_AREA[item.area][1].toLocaleLowerCase('es'), target: { tab: 'presupuestos', area: item.area } },
    };
  });
  const introduction = 'En este informe puede consultar con qué capacidad cuentan los tribunales y centros penitenciarios del país.';
  const assessment = advice[0]?.finding ?? (canExerciseExecutive(state) ? `El Ministerio pone a su disposición las cifras de Justicia. ${introduction}` : introduction);
  return { advice, assessment, occupancy };
}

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
  const { advice, assessment, occupancy } = justiceBriefing(state, cut);
  const displayPeriod = formatDataPeriod(cut.date, !state.justice!.monthly.length);
  function follow(target: Destination) {
    setAdviceOpen(false);
    if (target.tab === 'presupuestos') setArea(target.area);
    else setFacility(target.facility);
    setTab(target.tab);
  }
  return <>
    <MinisterialWindow state={state} ministry="justicia" icon={<Scale size={23} />} institutionalPosts={JUSTICE_POSTS} modal={modal}
      brief={{ assessment, indicators: <ul className="treasury-indicators interior-indicators">{judicialDigits(cut, !state.justice!.monthly.length).map((metric, index) => {
        const Icon = icons[index];
        return <li key={metric.key}><Icon size={20} aria-hidden="true" /><span>{metric.title}</span>
          <Explain title={metric.title} content={<span className="tooltip-copy">{displayPeriod}. {metric.explanation}</span>}>
            <strong className="treasury-indicator-value">{metric.label}</strong>
          </Explain>
          {metric.key === 'prisoners' && occupancy !== undefined ? <small>{quantity(occupancy)} % de {quantity(cut.places, 0)} plazas físicas</small> : <small>{displayPeriod}</small>}
        </li>;
      })}</ul> }} tabs={tabs} active={tab} onTab={setTab}
      onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => setAdviceOpen(true)}>
      {tab === 'resumen' && <>
        <JusticeOperations cut={cut} period={displayPeriod} goal={judgeTarget(state)} onBudget={area => follow({ tab: 'presupuestos', area })}
          onStaffing={() => { setLawId(JUDGE_GOAL); setTab('legislacion'); }} onWork={facility => follow({ tab: 'construccion', facility })} />
        {advice.length > 0 && <section className="transport-section"><h3>Asuntos que requieren atención</h3>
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
