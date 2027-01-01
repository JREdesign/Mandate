import { useMemo, useState } from 'react';
import { Clock3, LockKeyhole, Scale, UsersRound } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { formatDataPeriod, formatSpanishInteger, formatSpanishNumber } from '../game/concepts';
import { formatCalendarDateShort } from '../game/calendar';
import { canExerciseExecutive } from '../game/constitution/rules';
import { ministryFiscalPeriods } from '../game/finance/reports';
import { commitments, ministryPlans, territorialExtraForecast } from '../game/finance/spending';
import type { MinisterAdvice } from '../game/finance/treasuryAdvice';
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
import type { BusinessNavigation } from './EnterprisePanels';
import { LawCatalogue } from './LawCatalogue';
import { JusticeBudget } from './JusticeBudget';
import { JusticeOperations } from './JusticeOperations';
import { JudicialDirectory, type JudicialNavigation } from './JudicialCases';
import { judicialDigits } from './JusticeIndicators';
import { LawHistoryWindow } from './LawHistoryWindow';
import { leadingMinisterAdvice, MinisterAdviceWindow } from './MinisterAdviceWindow';
import { MinisterialWindow, ministerialTabs, ministerIdentity } from './MinisterialWindow';
import type { FinanceUpdate } from './PublicFinance';
import { ServiceWorks } from './ServiceWorks';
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

function financeOverview(state: GameState) {
  const plans = ministryPlans(state);
  const plan = plans.justicia;
  const { current, history } = ministryFiscalPeriods(state, 'justicia');
  const months = Math.max(0, 12 - current.months);
  const committed = commitments(state).justicia ?? 0;
  const last = history.monthly.slice(-3);
  const rate = last.length === 3 ? sum(last.map(row => row.lines.Obras ?? 0)) / 3 : 0;
  const ordinary = sum(Object.values(plan.fixed)) + sum(plan.justice?.lines.map(line => line.executable) ?? []);
  const territorialExtra = territorialExtraForecast(state, months, plans).justicia ?? 0;
  const lastFees = last.at(-1)?.sources['tasas-judiciales'];
  return { plan, current, history, months, territorialExtra,
    expense: current.expense + months * ordinary + Math.min(committed, months * rate) + territorialExtra,
    fees: lastFees === undefined ? undefined : (current.sources['tasas-judiciales'] ?? 0) + lastFees * months };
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
  onPickCandidate: (target: AppointmentTarget) => void; onClose: () => void; constructionControls?: ConstructionControls; constructionFocus?: ConstructionFocus;
  businessNavigation?: BusinessNavigation };

export function JusticeWindow({ focusLawId, focusBudgetArea, focusTab, onFinanceAction, onScheduleMeeting, onPickCandidate, onClose, constructionControls,
  constructionFocus, judicialNavigation, businessNavigation, modal, ...actions }: Props) {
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
      brief={{ assessment, advice: leadingMinisterAdvice(advice[0], follow) }} tabs={tabs} active={tab} onTab={setTab}
      onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => setAdviceOpen(true)}
      onReference={businessNavigation?.reference}
      accounts={{ plan: accounts.plan, periods: accounts, details: (period, current) => <>
        <ConstructionMetric label="Gasto en obras" explanation="Gastos que Hacienda ha contabilizado en obras de Justicia durante el periodo elegido. Ya forman parte del gasto de la cartera.">{money(period.lines.Obras ?? 0)}</ConstructionMetric>
        {current && <ConstructionMetric label="Gasto previsto al acabar el año" explanation={`Suma el gasto registrado y el previsto para los ${accounts.months} meses que quedan. En obras, la previsión se limita a los compromisos pendientes. También incluye hasta ${money(accounts.territorialExtra)} en refuerzos territoriales si hay fondos.`}>{money(accounts.expense)}</ConstructionMetric>}
        {current && accounts.fees !== undefined && <ConstructionMetric label="Tasas previstas al acabar el año"
          explanation="Suma las tasas ya cobradas y una previsión para los meses restantes con el ritmo del último cierre. Las multas se contabilizan al cobrarse.">{money(accounts.fees)}</ConstructionMetric>}
      </> }}
      summary={{ indicators: <ul className="treasury-indicators" aria-label="Situación de Justicia">{judicialDigits(cut, !state.justice!.monthly.length).map((metric, index) => {
        const Icon = icons[index];
        return <li key={metric.key}><Icon size={20} aria-hidden="true" /><span>{metric.title}</span>
          <Explain title={metric.title} content={<span className="tooltip-copy">{displayPeriod}. {metric.explanation}</span>}>
            <strong className="treasury-indicator-value">{metric.label}</strong>
          </Explain>
          {metric.key === 'prisoners' && occupancy !== undefined ? <small>{quantity(occupancy)} % de {quantity(cut.places, 0)} plazas físicas</small> : <small>{displayPeriod}</small>}
        </li>;
      })}</ul>, areas: <JusticeOperations cut={cut} period={displayPeriod} goal={judgeTarget(state)} onBudget={area => follow({ tab: 'presupuestos', area })}
        onStaffing={() => { setLawId(JUDGE_GOAL); setTab('legislacion'); }} onWork={facility => follow({ tab: 'construccion', facility })} /> }}>
      {tab === 'legislacion' && <LawCatalogue key={lawId} {...actions} groups={groups} focusLawId={lawId} ministry="justicia" onHistory={setHistoryId} />}
      {tab === 'presupuestos' && accounts.plan.justice && <>
        <JusticeBudget key={area ?? 'budget'} state={state} plan={accounts.plan.justice} update={onFinanceAction} initialArea={area}
          focusedArea={area ? undefined : focusBudgetArea} />
        <TerritorialBudgetLink ministry="justicia" area={area ?? focusBudgetArea} open={constructionControls?.openTerritorial} />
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
