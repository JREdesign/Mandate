import { useEffect, useMemo, useRef, useState } from 'react';
import { Fingerprint, ShieldCheck, Siren, UsersRound } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { ASYLUM_ADMIN_WEIGHTS_NOTE, INTERIOR_CONCEPTS, formatDataPeriod, formatSpanishDateLong } from '../game/concepts';
import type { Amounts } from '../game/finance/types';
import { officerTarget } from '../game/interior/budget';
import { activeEmergency, declareEmergency, emergencyDuration, emergencyExtensionUnavailable, emergencyStartUnavailable, endEmergency } from '../game/interior/emergency';
import { EMERGENCY_EXTENSION, INTERIOR_MIGRATION_LAWS, INTERIOR_PUBLIC_ORDER, INTERIOR_SOCIAL_LAWS } from '../game/interior/laws';
import { asylumAdminCapacity } from '../game/interior/migration';
import { interiorOverview, type InteriorDestination } from '../game/interior/portfolio';
import { INTERIOR_BY_AREA, INTERIOR_INFRASTRUCTURES, interiorInventoryIds, type InteriorArea } from '../game/interior/profile';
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
import type { BusinessNavigation } from './EnterprisePanels';
import { LawCatalogue } from './LawCatalogue';
import { InteriorBudget } from './InteriorBudget';
import { JudicialDirectory, type JudicialNavigation } from './JudicialCases';
import { ServiceWorks } from './ServiceWorks';
import { LawDossier } from './LawDossier';
import { LawHistoryWindow } from './LawHistoryWindow';
import { leadingMinisterAdvice, MinisterAdviceWindow } from './MinisterAdviceWindow';
import { ministerialTabs, ministerIdentity, MinisterialWindow } from './MinisterialWindow';
import { renderMinistryIcon } from './MinistryDock';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';
import { interiorWorkIcons } from './transportWorksIcons';
import { TerritorialBudgetLink } from './TerritorialBudgetLink';
import './transportPortfolio.css';
import './interior.css';

const tabs = ministerialTabs('interior');
type Tab = (typeof tabs)[number][0];
const facilities = interiorInventoryIds.map(id => ({ id, name: INTERIOR_INFRASTRUCTURES[id].name, Icon: interiorWorkIcons[id] }));

const groups = [
  {
    label: 'Seguridad y orden público',
    description: 'Aquí puede revisar cuántos agentes y cámaras debe tener la policía y qué facultades tiene para intervenir en la vía pública.',
    laws: [LAW_BY_ID['plantilla-policia'], ...INTERIOR_PUBLIC_ORDER, LAW_BY_ID.vigilancia],
  },
  {
    label: 'Regulación social y digital',
    description: 'Estas leyes regulan el acceso a Internet, el consumo y venta de sustancias, la prostitución y el juego.',
    laws: INTERIOR_SOCIAL_LAWS,
  },
  {
    label: 'Inmigración y fronteras',
    description: 'Estas leyes determinan quién puede entrar en el país, recibir asilo, regularizar su residencia u obtener la nacionalidad. El ritmo de resolución de las solicitudes depende de los medios de la Policía migratoria, que puede revisar en Presupuestos.',
    laws: INTERIOR_MIGRATION_LAWS,
  },
];

type Props = LegislationActions & {
  businessNavigation?: BusinessNavigation;
  judicialNavigation?: JudicialNavigation;
  focusTab?: MinistryFocusTab;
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
  return <ul className="treasury-indicators" aria-label="Situación de Interior">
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
        <h3>Situación de los servicios del ministerio</h3>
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
                <Explain title="Cámaras policiales" content={<span className="tooltip-copy">Las cámaras funcionan al {quantity(Math.round(interior.cameraReady * 1000) / 10, 1)} % de su capacidad habitual. Influyen el mantenimiento, los medios de Ciberseguridad y las garantías de privacidad.</span>}>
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

function interiorExpenseRows(spending: Amounts) {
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
  return [...grouped].map(([label, parts]) => ({ id: label, label, amount: sum(parts.map(([, value]) => value)), parts }));
}

function EmergencyActions({ state, update, onExtension, focused }: { state: GameState; update?: FinanceUpdate; onExtension: () => void; focused?: boolean }) {
  const section = useRef<HTMLElement>(null);
  const [confirm, setConfirm] = useState(false);
  const active = activeEmergency(state);
  const warning = active ? emergencyExtensionUnavailable(state) : emergencyStartUnavailable(state);
  const canEnd = !!update && canTakeDirectExecutiveDecision(state);
  useEffect(() => {
    if (!focused) return;
    section.current?.scrollIntoView?.({ block: 'center' });
    section.current?.focus({ preventScroll: true });
  }, [focused]);
  return <section ref={section} tabIndex={focused ? -1 : undefined} className={'transport-section interior-powers' + (focused ? ' ns-subfocus-section' : '')}>
    <h3><Siren size={19} aria-hidden="true" /> Estado de emergencia</h3>
    <p>{active ? 'El estado de emergencia está activo hasta el ' + formatSpanishDateLong(active.endsOn) + ', reforzando la coordinación de los servicios ante el incidente.'
      : 'En estos momentos no hay un estado de emergencia declarado. Esta medida solo puede adoptarse ante una emergencia grave en curso para reforzar temporalmente la respuesta de los servicios.'}</p>
    <div className="treasury-actions">
      {active ? <>
        <button type="button" className="treasury-action" disabled={!!warning} onClick={onExtension}>Estudiar prórroga</button>
        <button type="button" className="treasury-action treasury-action-quiet" disabled={!canEnd} onClick={() => update?.(previous => endEmergency(previous))}>Finalizar declaración</button>
      </> : <button type="button" className="treasury-action" aria-haspopup="dialog" disabled={!update || !!warning} onClick={() => setConfirm(true)}>
        Declarar el estado de emergencia
      </button>}
    </div>
    {warning && <p className="transport-caption">{warning}</p>}
    {active && !canEnd && <p className="transport-caption">Solo el Gobierno en ejercicio puede dar por terminada la declaración.</p>}
    {confirm && <TreasuryDialog title="Declarar el estado de emergencia" subtitle="Medidas excepcionales" icon={Siren}
      closeLabel="Cerrar declaración de emergencia" onClose={() => setConfirm(false)} footer={<button type="button" className="treasury-action treasury-primary"
        disabled={!!emergencyStartUnavailable(state)} onClick={() => { update?.(declareEmergency); setConfirm(false); }}>Confirmar declaración</button>}>
      <p>Durante {emergencyDuration(state)} días, los servicios recibirán apoyo adicional para coordinar la respuesta a las emergencias activas (+6 puntos en el indicador de capacidad de respuesta). Los derechos y las garantías judiciales vigentes seguirán intactos.</p>
      <p>Si necesita prolongar la declaración, habrá que comprobar que la emergencia sigue activa y seguir el procedimiento establecido por la Constitución.</p>
    </TreasuryDialog>}
  </section>;
}

export function InteriorWindow({ focusTab, focusLawId, focusBudgetArea, focusEmergency, modal, onFinanceAction, onScheduleMeeting, onPickCandidate, onClose,
  constructionControls, constructionFocus, judicialNavigation, businessNavigation, ...actions }: Props) {
  const { state, onMeet } = actions;
  const [tab, setTab] = useState<Tab>(
    focusBudgetArea ? 'presupuestos'
      : constructionFocus ? 'construccion'
        : focusLawId ? 'legislacion'
          : tabs.find(([id]) => id === focusTab)?.[0] ?? 'resumen',
  );
  const [destination, setDestination] = useState<InteriorDestination>();
  const [selectedLaw, setSelectedLaw] = useState(focusLawId);
  const [historyId, setHistoryId] = useState<string>();
  const [adviceOpen, setAdviceOpen] = useState(false);
  const { minister, office } = ministerIdentity(state, 'interior');
  const overview = useMemo(() => interiorOverview(state), [state.finance, state.construction, state.interior, state.territorialEconomy,
    state.civic, state.currentDate, state.nations, state.enterprises, state.exchange, state.territorialManagement, state.regionControllers, state.justice, state.transport]);

  function follow(target: InteriorDestination) {
    setAdviceOpen(false);
    setDestination(target);
    if (target.tab === 'legislacion') setSelectedLaw(target.lawId);
    setTab(target.tab);
  }
  const focusedArea = destination ? (destination.tab === 'presupuestos' ? destination.area : undefined) : focusBudgetArea;
  const workFocus = destination?.tab === 'construccion' ? { tab: 'construccion' as const, projectId: destination.projectId } : constructionFocus;
  const { forecast } = overview;

  return <>
    <MinisterialWindow state={state} ministry="interior" icon={renderMinistryIcon('interior', 'size-6')} modal={Boolean(modal)}
      brief={{ assessment: overview.assessment, advice: leadingMinisterAdvice(overview.advice[0], follow) }}
      onReference={businessNavigation?.reference}
      accounts={{ plan: overview.plan, periods: overview, expenseRows: interiorExpenseRows, details: (period, current) => <>
        <ConstructionMetric label="Gasto en obras" explanation="Importe que Hacienda ha contabilizado en obras de Interior durante el periodo seleccionado. Ya forma parte del gasto de la cartera.">{money(period.lines.Obras ?? 0)}</ConstructionMetric>
        {current && forecast && <>
          <ConstructionMetric label="Ingresos previstos al acabar el año" explanation={forecast.income === undefined
            ? 'La previsión de tasas y licencias estará disponible con el primer cierre mensual.'
            : `Suma lo ya ingresado y la recaudación que se espera por tasas y licencias en los ${overview.upcoming} meses que quedan, con la actividad actual.`}>
            {forecast.income === undefined ? 'Sin previsión' : money(forecast.income)}
          </ConstructionMetric>
          <ConstructionMetric label="Gasto previsto al acabar el año" explanation={`Suma el gasto registrado y el previsto para los ${overview.upcoming} meses restantes. Incluye hasta ${money(forecast.territorialExtra)} en refuerzos territoriales si hay fondos para pagarlos. ${forecast.workRate === undefined ? 'Para prever el gasto restante en obras hacen falta tres meses completos.' : 'La previsión de obras se calcula con el ritmo de gasto de los últimos tres meses y se limita a los compromisos pendientes.'}`}>
            {money(forecast.expense)}
          </ConstructionMetric>
        </>}
      </> }}
      summary={{ indicators: <InteriorIndicators state={state} overview={overview} />,
        areas: <InteriorOperationsStrip state={state} overview={overview} onFollow={follow} /> }}
      tabs={tabs} active={tab} onTab={setTab}
      onClose={onClose} onMeet={onMeet} onPickCandidate={onPickCandidate} onScheduleMeeting={onScheduleMeeting} onAdvice={() => setAdviceOpen(true)}>
      {tab === 'legislacion' && <LawCatalogue {...actions} focusLawId={selectedLaw} groups={groups} ministry="interior" onHistory={setHistoryId}
        key={selectedLaw ?? 'catalogue'}>
        <section className="transport-section interior-leg-callout">
          <p className="transport-caption">
            Para agilizar las solicitudes de asilo sin modificar la ley, puede estudiar los medios disponibles en <strong>Presupuestos → Policía migratoria</strong>.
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
        <InteriorBudget key={focusedArea ?? 'budget'} state={state} plan={overview.plan.interior}
          update={onFinanceAction} focusedArea={focusedArea} />
        <TerritorialBudgetLink ministry="interior" area={focusedArea} open={constructionControls?.openTerritorial} />
      </>}
      {tab === 'construccion' && constructionControls && <ServiceWorks ministry="interior" facilities={facilities} state={state} controls={constructionControls} focus={workFocus} />}
    </MinisterialWindow>
    {adviceOpen && <MinisterAdviceWindow state={state} minister={minister} office={office} returnLabel="Volver a Interior" onProfile={onMeet}
      title={minister ? 'Consejo ' + (minister.gender === 'f' ? 'de la ministra' : 'del ministro') : 'Valoración de Interior'}
      assessment={overview.assessment} advice={overview.advice} onClose={() => setAdviceOpen(false)} onAction={follow} />}
    {historyId && <LawHistoryWindow state={state} lawId={historyId} onClose={() => setHistoryId(undefined)} />}
  </>;
}
