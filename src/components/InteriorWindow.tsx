import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Fingerprint, HardHat, ScrollText, ShieldCheck, Siren, UsersRound, Wallet } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { ASYLUM_ADMIN_WEIGHTS_NOTE, INTERIOR_CONCEPTS, formatDataPeriod, formatSpanishDateLong } from '../game/concepts';
import { officerTarget } from '../game/interior/budget';
import { activeEmergency, declareEmergency, emergencyDuration, emergencyExtensionUnavailable, emergencyStartUnavailable, endEmergency } from '../game/interior/emergency';
import { EMERGENCY_EXTENSION, INTERIOR_MIGRATION_LAWS, INTERIOR_PUBLIC_ORDER, INTERIOR_SOCIAL_LAWS } from '../game/interior/laws';
import { asylumAdminCapacity } from '../game/interior/migration';
import { interiorOverview, type InteriorDestination } from '../game/interior/portfolio';
import { INTERIOR_BY_AREA, type InteriorArea } from '../game/interior/profile';
import { estimatedRate, recordedRate, solvedShare } from '../game/interior/security';
import type { MinistryFocusTab } from '../game/navigation';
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
  {
    label: 'Seguridad y orden público',
    description: 'Fija el tamaño objetivo de la policía, el despliegue de cámaras y las facultades de control e intervención en la vía pública.',
    laws: [LAW_BY_ID['plantilla-policia'], ...INTERIOR_PUBLIC_ORDER, LAW_BY_ID.vigilancia],
  },
  {
    label: 'Regulación social y digital',
    description: 'Establece el marco legal sobre acceso a Internet, sustancias reguladas, prostitución y juegos de azar.',
    laws: INTERIOR_SOCIAL_LAWS,
  },
  {
    label: 'Inmigración y fronteras',
    description: 'Define las reglas legales de entrada, concesión de asilo, regularización y nacionalidad. La velocidad para resolver solicitudes pendientes depende de la capacidad administrativa en Presupuestos (Policía migratoria).',
    laws: INTERIOR_MIGRATION_LAWS,
  },
];

type Props = LegislationActions & {
  judicialNavigation?: JudicialNavigation;
  focusTab?: Exclude<MinistryFocusTab, 'physical'>;
  focusEmergency?: boolean;
  focusLawId?: string;
  focusBudgetArea?: InteriorArea;
  modal?: boolean;
  onFinanceAction?: FinanceUpdate;
  onScheduleMeeting: (id: string) => void;
  onPickCandidate: (target: AppointmentTarget) => void;
  onClose: () => void;
  constructionControls?: ConstructionControls;
  constructionFocus?: ConstructionFocus;
};

function InteriorIndicators({ state, overview }: { state: GameState; overview: ReturnType<typeof interiorOverview> }) {
  const { cut } = overview;
  const isOpening = cut === state.interior!.opening;
  const previous = state.interior!.monthly.at(-2);
  const s = cut.security;
  const period = formatDataPeriod(cut.date, isOpening);
  const estimated = estimatedRate(s);
  const targetOfficers = officerTarget(state);
  const rows = [
    {
      Icon: Fingerprint,
      label: INTERIOR_CONCEPTS.recordedCrimeRate.label,
      figure: recordedRate(s),
      before: previous && recordedRate(previous.security),
      unit: ' por 100.000 hab.',
      subline: `Tasa estimada: ${quantity(estimated, 0)} / 100.000`,
      source: `${INTERIOR_CONCEPTS.recordedCrimeRate.definition} ${INTERIOR_CONCEPTS.recordedCrimeRate.distinction}`,
    },
    {
      Icon: ShieldCheck,
      label: INTERIOR_CONCEPTS.perceivedSafety.label,
      figure: s.safety,
      before: previous?.security.safety,
      unit: ' / 100',
      subline: undefined,
      source: `${INTERIOR_CONCEPTS.perceivedSafety.definition} ${INTERIOR_CONCEPTS.perceivedSafety.distinction}`,
    },
    {
      Icon: UsersRound,
      label: INTERIOR_CONCEPTS.policeOfficers.label,
      figure: s.officers,
      before: previous?.security.officers,
      unit: '',
      subline: `Objetivo legal: ${quantity(targetOfficers, 0)}`,
      source: `${INTERIOR_CONCEPTS.policeOfficers.definition} Objetivo actual: ${quantity(targetOfficers, 0)} agentes. ${INTERIOR_CONCEPTS.policeOfficers.timeframe}`,
    },
    {
      Icon: ShieldCheck,
      label: INTERIOR_CONCEPTS.policeTrust.label,
      figure: s.trust,
      before: previous?.security.trust,
      unit: ' / 100',
      subline: undefined,
      source: `${INTERIOR_CONCEPTS.policeTrust.definition} Factores: ${INTERIOR_CONCEPTS.policeTrust.factors.join(' ')}`,
    },
  ];
  return <ul className="treasury-indicators interior-indicators" aria-label="Situación de Interior">
    {rows.map(({ Icon, label, figure, before, unit, subline, source }) => <li key={label}>
      <Icon aria-hidden="true" size={22} /><span>{label}</span>
      <Explain title={label} content={<span className="tooltip-copy">{period}. {source}</span>}>
        <strong className="treasury-indicator-value">{quantity(figure, unit === ' / 100' ? 1 : 0)}{unit === ' / 100' && unit}</strong>
      </Explain>
      {unit.startsWith(' por') && <small className="interior-indicator-unit">Delitos anuales por 100.000 hab.</small>}
      {subline && <small className="interior-indicator-subline">{subline}</small>}
      <small>{before === undefined ? period : Math.abs(figure - before) < .05 ? 'Sin variación frente al mes anterior'
        : (figure >= before ? '+' : '') + quantity(figure - before, unit === ' / 100' ? 1 : 0) + ' frente al mes anterior'}</small>
    </li>)}
  </ul>;
}

function InteriorOperationsStrip({
  state,
  overview,
  onFollow,
}: {
  state: GameState;
  overview: ReturnType<typeof interiorOverview>;
  onFollow: (target: InteriorDestination) => void;
}) {
  const interior = state.interior!;
  const { cut } = overview;
  const sec = cut.security;
  const mig = cut.migration;
  const adminPct = Math.round(asylumAdminCapacity(interior) * 100);
  const clearancePct = solvedShare(sec);

  return (
    <section className="transport-section interior-operations" aria-label="Panorama operativo de Interior">
      <div className="treasury-section-head">
        <h3>Panorama operativo del ministerio</h3>
        <span className="transport-caption">{formatDataPeriod(cut.date, cut === interior.opening)}</span>
      </div>
      <div className="interior-ops-grid">
        <article className="interior-ops-card">
          <h4>Seguridad e investigación</h4>
          <dl>
            <div>
              <dt>Tasa estimada</dt>
              <dd>
                <Explain title={INTERIOR_CONCEPTS.estimatedCrimeRate.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.estimatedCrimeRate.definition} {INTERIOR_CONCEPTS.estimatedCrimeRate.distinction}</span>}>
                  {quantity(estimatedRate(sec), 0)} / 100.000
                </Explain>
              </dd>
            </div>
            <div>
              <dt>{INTERIOR_CONCEPTS.crimeClearance.label}</dt>
              <dd>
                <Explain title={INTERIOR_CONCEPTS.crimeClearance.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.crimeClearance.definition} {INTERIOR_CONCEPTS.crimeClearance.factors.join(' ')}</span>}>
                  {quantity(clearancePct, 1)} %
                </Explain>
              </dd>
            </div>
            <div>
              <dt>{INTERIOR_CONCEPTS.policeCoverage.label}</dt>
              <dd>
                <Explain title={INTERIOR_CONCEPTS.policeCoverage.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.policeCoverage.definition} {INTERIOR_CONCEPTS.policeCoverage.factors.join(' ')}</span>}>
                  {quantity(sec.coverage, 0)} / 100
                </Explain>
              </dd>
            </div>
          </dl>
          <div className="interior-ops-links">
            <button type="button" className="treasury-link" onClick={() => onFollow({ tab: 'presupuestos', area: 'publica' })}>Seguridad pública</button>
            <button type="button" className="treasury-link" onClick={() => onFollow({ tab: 'presupuestos', area: 'investigacion' })}>Investigación criminal</button>
          </div>
        </article>

        <article className="interior-ops-card">
          <h4>Inmigración y asilo</h4>
          <dl>
            <div>
              <dt>{INTERIOR_CONCEPTS.asylumPending.label}</dt>
              <dd>
                <Explain title={INTERIOR_CONCEPTS.asylumPending.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.asylumPending.definition} {INTERIOR_CONCEPTS.asylumPending.distinction}</span>}>
                  {quantity(mig.asylumPending, 0)}
                </Explain>
              </dd>
            </div>
            <div>
              <dt>{INTERIOR_CONCEPTS.asylumApplications.shortLabel} (mes)</dt>
              <dd>
                <Explain title={INTERIOR_CONCEPTS.asylumApplications.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.asylumApplications.definition} Concesiones aprobadas en el mes: {quantity(mig.asylumGranted, 0)}.</span>}>
                  {quantity(mig.asylumApplications, 0)}
                </Explain>
              </dd>
            </div>
            <div>
              <dt>{INTERIOR_CONCEPTS.asylumAdminCapacity.label}</dt>
              <dd>
                <Explain title={INTERIOR_CONCEPTS.asylumAdminCapacity.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.asylumAdminCapacity.definition} {ASYLUM_ADMIN_WEIGHTS_NOTE}</span>}>
                  {adminPct} %
                </Explain>
              </dd>
            </div>
          </dl>
          <div className="interior-ops-links">
            <button type="button" className="treasury-link" onClick={() => onFollow({ tab: 'presupuestos', area: 'migratoria' })}>Policía migratoria</button>
            <button type="button" className="treasury-link" onClick={() => onFollow({ tab: 'legislacion', lawId: 'asilo' })}>Derecho de asilo</button>
          </div>
        </article>

        <article className="interior-ops-card">
          <h4>Emergencias y despliegue</h4>
          <dl>
            <div>
              <dt>Respuesta ante emergencias</dt>
              <dd>
                <Explain title={INTERIOR_CONCEPTS.emergencyResponse.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.emergencyResponse.definition} {INTERIOR_CONCEPTS.emergencyResponse.factors.join(' ')}</span>}>
                  {quantity(sec.emergency, 0)} / 100
                </Explain>
              </dd>
            </div>
            <div>
              <dt>Cámaras instaladas</dt>
              <dd>
                <Explain title="Cámaras policiales" content={<span className="tooltip-copy">Operatividad técnica actual: {quantity(Math.round(interior.cameraReady * 1000) / 10, 1)} %. Depende del mantenimiento, Ciberseguridad y privacidad.</span>}>
                  {quantity(interior.cameras, 0)}
                </Explain>
              </dd>
            </div>
            <div>
              <dt>Estancia irregular estimada</dt>
              <dd>
                <Explain title={INTERIOR_CONCEPTS.irregularResidents.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.irregularResidents.definition} {INTERIOR_CONCEPTS.irregularResidents.distinction}</span>}>
                  {quantity(mig.irregularResidents, 0)}
                </Explain>
              </dd>
            </div>
          </dl>
          <div className="interior-ops-links">
            <button type="button" className="treasury-link" onClick={() => onFollow({ tab: 'presupuestos', area: '112' })}>Emergencias 112</button>
            <button type="button" className="treasury-link" onClick={() => onFollow({ tab: 'construccion' })}>Instalaciones</button>
          </div>
        </article>
      </div>
    </section>
  );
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
  const scope = opening ? { label: 'Previsión anual inicial de gasto', origin: 'Plan vigente de Interior en Hacienda, anualizado a precios actuales.', inherited: false }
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
          scope={scope} kind="expense" interactive totalOrigin="Partidas de Interior registradas en Hacienda." />
        <TreasuryDistribution title="Ingresos de Interior" rows={source(p.sources)} total={p.income} scope={scope} kind="income"
          interactive totalOrigin="Tasas administrativas de extranjería y licencias de mercados regulados." />
      </div>
    </section>
    <TreasuryTrend history={overview.history} title="Evolución mensual de Interior" />
    <section className="transport-section">
      <h3>Previsión financiera del ejercicio</h3>
      <dl className="transport-budget-costs">
        <ConstructionMetric label="Inversión ejecutada" explanation="Pagos realizados en obras de Interior durante el periodo seleccionado.">{money(p.lines.Obras ?? 0)}</ConstructionMetric>
        <ConstructionMetric label="Comprometido en obras" explanation="Coste pendiente de las obras de Interior ya aprobadas que siguen abiertas.">{money(overview.committed)}</ConstructionMetric>
        <ConstructionMetric label="Ingresos previstos en el año" explanation={'Tasas y licencias proyectadas al ritmo del último mes durante los ' + overview.upcoming + ' meses restantes del año. Requiere al menos un mes completo.'}>
          {forecast?.income === undefined ? '—' : money(forecast.income)}
        </ConstructionMetric>
        <ConstructionMetric label="Gasto previsto en el año" explanation={'Gasto ya contabilizado más ' + overview.upcoming + ' mensualidades al ritmo ejecutable. El ritmo de obra se estima tras tres meses completos. Incluye hasta ' + money(forecast?.territorialExtra ?? 0) + ' en refuerzos territoriales según vigencia y disponibilidad de caja.'}>
          {forecast ? money(forecast.expense) : '—'}
        </ConstructionMetric>
      </dl>
    </section>
  </>;
}

function EmergencyActions({ state, update, onExtension, focused }: { state: GameState; update?: FinanceUpdate; onExtension: () => void; focused?: boolean }) {
  const section = useRef<HTMLElement>(null);
  const [confirm, setConfirm] = useState(false);
  const active = activeEmergency(state);
  const warning = active ? emergencyExtensionUnavailable(state) : emergencyStartUnavailable(state);
  useEffect(() => {
    if (!focused) return;
    section.current?.scrollIntoView?.({ block: 'center' });
    section.current?.focus({ preventScroll: true });
  }, [focused]);
  return <section ref={section} tabIndex={focused ? -1 : undefined} className={'transport-section interior-powers' + (focused ? ' ns-subfocus-section' : '')}>
    <h3><Siren size={19} aria-hidden="true" /> Estado de emergencia</h3>
    <p>{active ? 'El estado de emergencia está activo hasta el ' + formatSpanishDateLong(active.endsOn) + ', reforzando la coordinación de los servicios ante el incidente.'
      : 'Funcionamiento habitual vigente. El estado de emergencia solo puede declararse ante una emergencia grave en curso para reforzar temporalmente la respuesta.'}</p>
    <div className="treasury-actions">
      {active ? <>
        <button type="button" className="treasury-action" disabled={!!warning} onClick={onExtension}>Estudiar prórroga</button>
        <button type="button" className="treasury-action treasury-action-quiet" disabled={!update} onClick={() => update?.(previous => endEmergency(previous))}>Finalizar declaración</button>
      </> : <button type="button" className="treasury-action" aria-haspopup="dialog" disabled={!update || !!warning} onClick={() => setConfirm(true)}>
        Declarar el estado de emergencia
      </button>}
    </div>
    {warning && <p className="transport-caption">{warning}</p>}
    {confirm && <TreasuryDialog title="Declarar el estado de emergencia" subtitle="Medidas excepcionales" icon={Siren}
      closeLabel="Cerrar declaración de emergencia" onClose={() => setConfirm(false)} footer={<button type="button" className="treasury-action treasury-primary"
        disabled={!!emergencyStartUnavailable(state)} onClick={() => { update?.(declareEmergency); setConfirm(false); }}>Confirmar declaración</button>}>
      <p>Durante {emergencyDuration(state)} días se refuerza la coordinación de las emergencias activas (+6 puntos de capacidad de respuesta). Se mantienen intactos los derechos y las garantías judiciales vigentes.</p>
      <p>Si necesitas prorrogarla, se volverá a evaluar la causa y se aplicará el procedimiento que fije la Constitución.</p>
    </TreasuryDialog>}
  </section>;
}

export function InteriorWindow({ focusTab, focusLawId, focusBudgetArea, focusEmergency, modal, onFinanceAction, onScheduleMeeting, onPickCandidate, onClose,
  constructionControls, constructionFocus, judicialNavigation, ...actions }: Props) {
  const { state, onMeet } = actions;
  const [tab, setTab] = useState<Tab>(
    focusBudgetArea ? 'presupuestos'
      : focusTab ? focusTab
        : constructionFocus ? 'construccion'
          : focusLawId ? 'legislacion'
            : 'resumen',
  );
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
  const focusedArea = destination ? (destination.tab === 'presupuestos' ? destination.area : undefined) : focusBudgetArea;
  const workFocus = destination?.tab === 'construccion' ? { tab: 'construccion' as const, projectId: destination.projectId } : constructionFocus;

  return <>
    <MinisterialWindow state={state} ministry="interior" icon={renderMinistryIcon('interior', 'size-6')} modal={Boolean(modal)}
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
        <InteriorOperationsStrip state={state} overview={overview} onFollow={follow} />
        <InteriorAccounts state={state} overview={overview} />
      </>}
      {tab === 'legislacion' && <LawCatalogue {...actions} focusLawId={selectedLaw} groups={groups} ministry="interior" onHistory={setHistoryId}
        key={selectedLaw ?? 'catalogue'}>
        <section className="transport-section interior-leg-callout">
          <p className="transport-caption">
            ¿Buscas agilizar las solicitudes de asilo pendientes sin cambiar las leyes? El ritmo de resolución administrativa se ajusta en <strong>Presupuestos → Policía migratoria</strong>.
          </p>
          <button type="button" className="treasury-link" onClick={() => follow({ tab: 'presupuestos', area: 'migratoria' })}>
            Ir a financiación de Policía migratoria
          </button>
        </section>
        <EmergencyActions state={state} update={onFinanceAction} focused={focusEmergency} onExtension={() => setSelectedLaw(EMERGENCY_EXTENSION)} />
        {judicialNavigation && <details className="treasury-detail"><summary>Órdenes de detención</summary>
          <JudicialDirectory state={state} navigation={judicialNavigation} mode="detenciones" />
        </details>}
      </LawCatalogue>}
      {tab === 'legislacion' && selectedLaw === EMERGENCY_EXTENSION
        && <LawDossier {...actions} lawId={EMERGENCY_EXTENSION} onClose={() => setSelectedLaw(undefined)} />}
      {tab === 'presupuestos' && overview.plan.interior && <>
        {constructionControls?.openTerritorial && <button type="button" className="treasury-action" aria-haspopup="dialog" onClick={() => {
          const scoped = 'interior/' + (focusedArea ?? '');
          constructionControls.openTerritorial?.({ ministry: 'interior', service: isTerritorialService(scoped) ? scoped : undefined });
        }}>Actuación territorial</button>}
        <InteriorBudget key={focusedArea ?? 'budget'} state={state} plan={overview.plan.interior}
          update={onFinanceAction} focusedArea={focusedArea} />
      </>}
      {tab === 'construccion' && constructionControls && <ServiceWorks ministry="interior" state={state} controls={constructionControls} focus={workFocus} />}
    </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver a Interior" onProfile={onMeet}
      title={minister ? 'Consejo ' + (minister.gender === 'f' ? 'de la ministra' : 'del ministro') : 'Valoración de Interior'}
      assessment={overview.assessment} advice={overview.advice} onClose={() => setAdviceOpen(false)} onAction={follow} />}
    {historyId && <LawHistoryWindow state={state} lawId={historyId} onClose={() => setHistoryId(undefined)} />}
  </>;
}
