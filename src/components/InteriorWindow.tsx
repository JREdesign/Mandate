import { useMemo, useRef, useState } from 'react';
import { BookOpen, Fingerprint, HardHat, ScrollText, ShieldCheck, Siren, UsersRound, Wallet } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { LAW_BY_ID } from '../game/civicData';
import { officerTarget } from '../game/interior/budget';
import { activeEmergency, declareEmergency, emergencyDuration, emergencyExtensionUnavailable, emergencyStartUnavailable, endEmergency } from '../game/interior/emergency';
import { EMERGENCY_EXTENSION, INTERIOR_MIGRATION_LAWS, INTERIOR_PUBLIC_ORDER, INTERIOR_SOCIAL_LAWS } from '../game/interior/laws';
import { interiorOverview, type InteriorDestination } from '../game/interior/portfolio';
import { INTERIOR_BY_AREA, type InteriorArea } from '../game/interior/profile';
import { recordedRate } from '../game/interior/security';
import { sum } from '../game/policies';
import type { AppointmentTarget, GameState } from '../game/types';
import { quantity } from './IndicatorCharts';
import type { LegislationActions } from './CivicWorkspace';
import { ConstructionMetric } from './ConstructionAssessment';
import { money } from './ConstructionEstimate';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { Explain } from './Explain';
import { LawCatalogue } from './FinanceLegislation';
import { InteriorBudget } from './InteriorBudget';
import { JudicialDirectory, type JudicialNavigation } from './JudicialCases';
import { ServiceWorks } from './ServiceWorks';
import { LawDossier } from './LawDossier';
import { LawHistoryWindow } from './LawHistoryWindow';
import { AdviceIcon, MinisterAdviceWindow } from './MinisterAdviceWindow';
import { ministerIdentity, MinisterialWindow } from './MinisterialWindow';
import { renderMinistryIcon } from './MinistryDock';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';
import { TreasuryDistribution } from './TreasuryDistribution';
import { fiscalScope } from './treasuryFigures';
import { TreasuryTrend } from './TreasuryTrend';
import { isTerritorialService } from '../game/territory/orders';
import './transportPortfolio.css';
import './interior.css';

const tabs = [
  ['resumen', 'Resumen', BookOpen], ['legislacion', 'Legislación', ScrollText],
  ['presupuestos', 'Presupuestos', Wallet], ['construccion', 'Construcción', HardHat],
] as const;
type Tab = typeof tabs[number][0];
const groups = [
  { label: 'Seguridad y orden público', laws: [LAW_BY_ID['plantilla-policia'], ...INTERIOR_PUBLIC_ORDER, LAW_BY_ID.vigilancia] },
  { label: 'Regulación social y digital', laws: INTERIOR_SOCIAL_LAWS },
  { label: 'Inmigración y fronteras', laws: INTERIOR_MIGRATION_LAWS },
];

type Props = LegislationActions & {
  judicialNavigation?: JudicialNavigation;
  focusLawId?: string;
  focusBudgetArea?: InteriorArea;
  onFinanceAction?: FinanceUpdate;
  onScheduleMeeting: (id: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void;
  onClose: () => void;
  constructionControls?: ConstructionControls;
  constructionFocus?: ConstructionFocus;
};

function InteriorIndicators({ state, overview }: { state: GameState; overview: ReturnType<typeof interiorOverview> }) {
  const { cut } = overview;
  const previous = state.interior!.monthly.at(-2);
  const s = cut.security;
  const period = cut === state.interior!.opening ? 'Referencia de apertura' : 'Cierre del ' + formatCalendarDateShort(cut.date);
  const rows = [
    { Icon: Fingerprint, label: 'Criminalidad registrada', figure: recordedRate(s), before: previous && recordedRate(previous.security),
      unit: ' por 100.000 hab.', source: 'Hechos registrados en el corte, anualizados y divididos por la población. Dependen también de la denuncia y la detección.' },
    { Icon: ShieldCheck, label: 'Seguridad percibida', figure: s.safety, before: previous?.security.safety,
      unit: ' / 100', source: 'Estimación del motor a partir de la incidencia material, la confianza policial, el contexto y la presión de los controles.' },
    { Icon: UsersRound, label: 'Agentes en servicio', figure: s.officers, before: previous?.security.officers,
      unit: '', source: 'Efectivos distribuidos según población y necesidades. El objetivo es ' + quantity(officerTarget(state), 0) + '; requiere formación, financiación y disponibilidad de trabajadores.' },
    { Icon: ShieldCheck, label: 'Confianza policial', figure: s.trust, before: previous?.security.trust,
      unit: ' / 100', source: 'Índice de cooperación y confianza que responde gradualmente a la prestación, la supervisión y la presión policial.' },
  ];
  return <ul className="treasury-indicators interior-indicators" aria-label="Situación de Interior">
    {rows.map(({ Icon, label, figure, before, unit, source }) => <li key={label}>
      <Icon aria-hidden="true" size={22} /><span>{label}</span>
      <Explain title={label} content={<span className="tooltip-copy">{period}. {source}</span>}>
        <strong className="treasury-indicator-value">{quantity(figure, unit === ' / 100' ? 1 : 0)}{unit === ' / 100' && unit}</strong>
      </Explain>
      {unit.startsWith(' por') && <small className="interior-indicator-unit">Delitos anuales por 100.000 hab.</small>}
      <small>{before === undefined ? period : Math.abs(figure - before) < .05 ? 'Estable frente al cierre previo'
        : (figure >= before ? '+' : '') + quantity(figure - before, unit === ' / 100' ? 1 : 0) + ' desde el cierre previo'}</small>
    </li>)}
  </ul>;
}

function InteriorAccounts({ state, overview }: { state: GameState; overview: ReturnType<typeof interiorOverview> }) {
  const [cut, setCut] = useState('current');
  const years = overview.history.annual.filter(row => row.months === 12);
  const p = years.find(period => period.date === cut) ?? overview.current;
  const opening = p === overview.current && !p.months && !p.expense;
  const spending = opening ? Object.fromEntries(Object.entries(overview.plannedRows).map(([id, value]) => [id, value * 12])) : p.lines;
  const source = (items: Record<string, number>) =>
    Object.entries(items).map(([id, amount]) => ({ id, label: id, amount })).sort((a, b) => b.amount - a.amount);
  const allocations = new Map<string, string>([
    ...(['migratoria', 'fronteras'] as const).map(id => [INTERIOR_BY_AREA[id][1], 'Migración y fronteras'] as const),
    ...(['bomberos', 'proteccion', '112'] as const).map(id => [INTERIOR_BY_AREA[id][1], 'Emergencias'] as const),
  ]);
  const grouped = new Map<string, [string, number][]>();
  for (const [id, value] of Object.entries(spending)) {
    const destination = allocations.get(id) ?? (/Personal|Nómina|Administración/.test(id) ? 'Personal y administración'
      : /Obras|Mantenimiento|Conservación|ampliaciones/.test(id) ? 'Inversión y conservación' : 'Policía y seguridad');
    grouped.set(destination, [...(grouped.get(destination) ?? []), [id, value]]);
  }
  const expense = [...grouped].map(([label, parts]) => ({ id: label, label, amount: sum(parts.map(([, value]) => value)), parts }));
  const scope = opening ? { label: 'Apertura · estimación anual de gasto', origin: 'Plan de Interior en Hacienda, anualizado a precios de campaña.', inherited: false }
    : p === overview.current ? fiscalScope(p, 'current', state.currentDate) : fiscalScope(p, 'year');
  const forecast = overview.forecast;
  return <>
    <section className="transport-section">
      <div className="treasury-section-head"><h3>Cuentas del Ministerio del Interior</h3>
        {years.length > 0 && <label>Ejercicio <select value={cut} onChange={event => setCut(event.currentTarget.value)}>
          <option value="current">En curso</option>{[...years].reverse().map(row => <option key={row.date} value={row.date}>{row.date.slice(0, 4)}</option>)}
        </select></label>}
      </div>
      <p className="transport-caption">{scope.label}</p>
      <div className="treasury-budget-rings transport-rings">
        <TreasuryDistribution title="Gasto por áreas" rows={expense} total={sum(Object.values(spending))}
          scope={scope} kind="expense" interactive totalOrigin="Partidas de Interior registradas en el libro de Hacienda." />
        <TreasuryDistribution title="Ingresos de Interior" rows={source(p.sources)} total={p.income} scope={scope} kind="income"
          interactive totalOrigin="Tasas administrativas y licencias contabilizadas para Interior." />
      </div>
    </section>
    <TreasuryTrend history={overview.history} title="Evolución mensual de Interior" />
    <section className="transport-section">
      <h3>Informe financiero ministerial</h3>
      <dl className="transport-budget-costs">
        <ConstructionMetric label="Inversión ejecutada" explanation="Pagos de las obras de Interior en el periodo elegido.">{money(p.lines.Obras ?? 0)}</ConstructionMetric>
        <ConstructionMetric label="Comprometido en obras" explanation="Coste pendiente de las obras aprobadas que permanecen abiertas.">{money(overview.committed)}</ConstructionMetric>
        <ConstructionMetric label="Ingresos previstos al cierre" explanation={'Tasas y licencias al volumen del último cierre durante ' + overview.upcoming + ' meses restantes. Requiere un cierre comparable.'}>
          {forecast?.income === undefined ? '—' : money(forecast.income)}
        </ConstructionMetric>
        <ConstructionMetric label="Gasto previsto al cierre" explanation={'Devengado acumulado más ' + overview.upcoming + ' mensualidades al ritmo ejecutable. El ritmo de obra se estima tras tres cierres. Incluye hasta ' + money(forecast?.territorialExtra ?? 0) + ' de refuerzos adicionales según vigencia y capacidad actual, sujetos a caja.'}>
          {forecast ? money(forecast.expense) : '—'}
        </ConstructionMetric>
      </dl>
    </section>
  </>;
}

function EmergencyActions({ state, update, onExtension }: { state: GameState; update?: FinanceUpdate; onExtension: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const active = activeEmergency(state);
  const warning = active ? emergencyExtensionUnavailable(state) : emergencyStartUnavailable(state);
  return <section className="transport-section interior-powers">
    <h3><Siren size={19} aria-hidden="true" /> Potestades extraordinarias</h3>
    <p>{active ? 'Coordinación extraordinaria vigente hasta el ' + formatCalendarDateShort(active.endsOn) + '.'
      : 'Estado de emergencia · régimen ordinario vigente.'}</p>
    <div className="treasury-actions">
      {active ? <>
        <button type="button" className="treasury-action" disabled={!!warning} onClick={onExtension}>Estudiar prórroga</button>
        <button type="button" className="treasury-action treasury-action-quiet" disabled={!update} onClick={() => update?.(previous => endEmergency(previous))}>Finalizar declaración</button>
      </> : <button type="button" className="treasury-action" aria-haspopup="dialog" disabled={!update || !!warning} onClick={() => setConfirm(true)}>
        Declarar el estado de emergencia
      </button>}
    </div>
    {warning && <p className="transport-caption">{warning}</p>}
    {confirm && <TreasuryDialog title="Declarar el estado de emergencia" subtitle="Potestad extraordinaria" icon={Siren}
      closeLabel="Cerrar declaración de emergencia" onClose={() => setConfirm(false)} footer={<button type="button" className="treasury-action treasury-primary"
        disabled={!!emergencyStartUnavailable(state)} onClick={() => { update?.(declareEmergency); setConfirm(false); }}>Confirmar declaración</button>}>
      <p>Durante {emergencyDuration(state)} días se refuerza la coordinación de emergencias activas. Se mantienen los derechos y las garantías judiciales vigentes.</p>
      <p>La prórroga vuelve a evaluar la causa y requiere el procedimiento que marque la Constitución.</p>
    </TreasuryDialog>}
  </section>;
}

export function InteriorWindow({ focusLawId, focusBudgetArea, onFinanceAction, onScheduleMeeting, onPickCandidate, onClose,
  constructionControls, constructionFocus, judicialNavigation, ...actions }: Props) {
  const { state, onMeet } = actions;
  const [tab, setTab] = useState<Tab>(focusBudgetArea ? 'presupuestos' : constructionFocus ? 'construccion' : focusLawId ? 'legislacion' : 'resumen');
  const [destination, setDestination] = useState<InteriorDestination>();
  const [selectedLaw, setSelectedLaw] = useState(focusLawId);
  const [historyId, setHistoryId] = useState<string>();
  const [adviceOpen, setAdviceOpen] = useState(false);
  const scroll = useRef<HTMLDivElement>(null), tabsStart = useRef<HTMLDivElement>(null);
  const { minister, office } = ministerIdentity(state, 'interior');
  const overview = useMemo(() => interiorOverview(state), [state.finance, state.construction, state.interior, state.territorialEconomy,
    state.civic, state.currentDate, state.nations, state.enterprises, state.exchange, state.territorialManagement, state.regionControllers, state.justice, state.transport]);
  function show(next: Tab) {
    if (scroll.current && tabsStart.current && scroll.current.scrollTop > tabsStart.current.offsetTop)
      scroll.current.scrollTop = tabsStart.current.offsetTop;
    setTab(next);
  }
  function follow(target: InteriorDestination) {
    setAdviceOpen(false);
    setDestination(target);
    if (target.tab === 'legislacion') setSelectedLaw(target.lawId);
    show(target.tab);
  }
  const area = destination?.tab === 'presupuestos' ? destination.area : undefined;
  const workFocus = destination?.tab === 'construccion' ? { tab: 'construccion' as const, projectId: destination.projectId } : constructionFocus;
  return <>
    <MinisterialWindow state={state} ministry="interior" icon={renderMinistryIcon('interior', 'size-6')} modal={!!focusBudgetArea}
      brief={{ assessment: overview.assessment, indicators: <InteriorIndicators state={state} overview={overview} /> }}
      tabs={tabs} active={tab} onTab={show} scroll={scroll} tabsStart={tabsStart}
      onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => setAdviceOpen(true)}>
      {tab === 'resumen' && <>
        {overview.advice.length > 0 && <section className="transport-section">
          <div className="treasury-section-head"><h3>Asuntos que requieren tu atención</h3>
            <button type="button" className="treasury-link" onClick={() => setAdviceOpen(true)}>Consultar al ministerio</button></div>
          <ul className="transport-advice">{overview.advice.slice(0, 3).map(item => <li key={item.id} data-tone={item.tone}>
            <AdviceIcon item={item} /><div><h4>{item.title}</h4><p>{item.finding}</p>
              <button type="button" className="treasury-link" onClick={() => follow(item.action.target)}>{item.action.label}</button></div>
          </li>)}</ul>
        </section>}
        <InteriorAccounts state={state} overview={overview} />
      </>}
      {tab === 'legislacion' && <LawCatalogue {...actions} focusLawId={selectedLaw} groups={groups} ministry="interior" onHistory={setHistoryId}
        key={selectedLaw ?? 'catalogue'}>
        <EmergencyActions state={state} update={onFinanceAction} onExtension={() => setSelectedLaw(EMERGENCY_EXTENSION)} />
        {judicialNavigation && <details className="treasury-detail"><summary>Órdenes de detención</summary>
          <JudicialDirectory state={state} navigation={judicialNavigation} mode="detenciones" />
        </details>}
      </LawCatalogue>}
      {tab === 'legislacion' && selectedLaw === EMERGENCY_EXTENSION
        && <LawDossier {...actions} lawId={EMERGENCY_EXTENSION} onClose={() => setSelectedLaw(undefined)} />}
      {tab === 'presupuestos' && overview.plan.interior && <>
        {constructionControls?.openTerritorial && <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={() => {
          const scoped = 'interior/' + (area ?? focusBudgetArea ?? '');
          constructionControls.openTerritorial?.({ ministry: 'interior', service: isTerritorialService(scoped) ? scoped : undefined });
        }}>Actuación territorial</button>}
        <InteriorBudget key={area ?? 'budget'} state={state} plan={overview.plan.interior}
        update={onFinanceAction} initialArea={area} focusedArea={destination ? undefined : focusBudgetArea} />
      </>}
      {tab === 'construccion' && constructionControls && <ServiceWorks ministry="interior" state={state} controls={constructionControls} focus={workFocus} />}
    </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver a Interior" onProfile={onMeet}
      title={minister ? 'Consejo ' + (minister.gender === 'f' ? 'de la ministra' : 'del ministro') : 'Valoración de Interior'}
      assessment={overview.assessment} advice={overview.advice} onClose={() => setAdviceOpen(false)} onAction={follow} />}
    {historyId && <LawHistoryWindow state={state} lawId={historyId} onClose={() => setHistoryId(undefined)} />}
  </>;
}
