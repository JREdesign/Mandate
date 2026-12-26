import { useState } from 'react';
import { Gauge, Wallet } from 'lucide-react';
import {
  ASYLUM_ADMIN_WEIGHTS_NOTE,
  INTERIOR_CONCEPTS,
  INTERIOR_FACTOR_BREAKDOWNS,
  formatSpanishInteger,
  type FactorBreakdown,
} from '../game/concepts';
import { budgetChangeAvailable, interiorLevel, type InteriorBudgetPlan } from '../game/interior/budget';
import { asylumAdminCapacity } from '../game/interior/migration';
import { interiorCut } from '../game/interior/model';
import { INTERIOR_SCOPE, quoteInteriorBudget, setInteriorBudget } from '../game/interior/portfolio';
import type { InteriorArea } from '../game/interior/profile';
import type { GameState } from '../game/types';
import { estimatedRate, presidentialProtection, serviceStaff, solvedShare } from '../game/interior/security';
import { BudgetAllocationAmount, BudgetAllocationControl, BudgetAllocationEntry, BudgetAllocationReadout, BudgetAllocationRow } from './BudgetAllocationControl';
import { referenceUnavailableReason } from '../game/navigation';
import { ConstructionMetric } from './ConstructionAssessment';
import { money } from './ConstructionEstimate';
import { Explain } from './Explain';
import { FactorBreakdownCard } from './FactorBreakdownCard';
import { LawConsequences } from './LawConsequences';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';

function areaLiveContext(
  state: GameState,
  area: InteriorArea,
): { metrics: { label: string; value: string; help: string }[]; breakdown?: FactorBreakdown; note?: string } | undefined {
  const interior = state.interior;
  const cut = interiorCut(state);
  if (!interior || !cut) return undefined;
  const sec = cut.security;
  const mig = cut.migration;
  const adminPct = Math.round(asylumAdminCapacity(interior) * 100);

  if (area === 'migratoria') {
    return {
      metrics: [
        { label: INTERIOR_CONCEPTS.asylumPending.label, value: formatSpanishInteger(mig.asylumPending), help: INTERIOR_CONCEPTS.asylumPending.definition },
        { label: INTERIOR_CONCEPTS.asylumApplications.label, value: formatSpanishInteger(mig.asylumApplications), help: INTERIOR_CONCEPTS.asylumApplications.definition },
        { label: INTERIOR_CONCEPTS.asylumAdminCapacity.label, value: `${adminPct} %`, help: `${INTERIOR_CONCEPTS.asylumAdminCapacity.definition} ${ASYLUM_ADMIN_WEIGHTS_NOTE}` },
      ],
      breakdown: INTERIOR_FACTOR_BREAKDOWNS.tramitacion,
      note: 'Las normas sobre entrada, concesión de asilo o regularización se ajustan aparte en Legislación.',
    };
  }
  if (area === 'fronteras') {
    return {
      metrics: [
        { label: 'Entradas irregulares (mes)', value: formatSpanishInteger(mig.irregularEntries), help: 'Entradas irregulares estimadas en el último mes completo.' },
        { label: INTERIOR_CONCEPTS.asylumAdminCapacity.label, value: `${adminPct} %`, help: `${INTERIOR_CONCEPTS.asylumAdminCapacity.definition} ${ASYLUM_ADMIN_WEIGHTS_NOTE}` },
      ],
      breakdown: INTERIOR_FACTOR_BREAKDOWNS.tramitacion,
    };
  }
  if (area === 'publica' || area === 'local') {
    return {
      metrics: [
        { label: INTERIOR_CONCEPTS.policeCoverage.label, value: `${Math.round(sec.coverage)} / 100`, help: INTERIOR_CONCEPTS.policeCoverage.definition },
        { label: INTERIOR_CONCEPTS.policeOfficers.label, value: formatSpanishInteger(sec.officers), help: INTERIOR_CONCEPTS.policeOfficers.definition },
      ],
      breakdown: INTERIOR_FACTOR_BREAKDOWNS.cobertura,
    };
  }
  if (area === 'investigacion' || area === 'ciberseguridad' || area === 'financiera') {
    return {
      metrics: [
        { label: INTERIOR_CONCEPTS.crimeClearance.label, value: `${Math.round(solvedShare(sec))} %`, help: INTERIOR_CONCEPTS.crimeClearance.definition },
        { label: INTERIOR_CONCEPTS.estimatedCrimeRate.label, value: `${formatSpanishInteger(estimatedRate(sec))} / 100.000`, help: INTERIOR_CONCEPTS.estimatedCrimeRate.definition },
      ],
      breakdown: INTERIOR_FACTOR_BREAKDOWNS.investigacion,
    };
  }
  if (area === 'asuntos-internos') {
    return {
      metrics: [
        { label: INTERIOR_CONCEPTS.policeTrust.label, value: `${Math.round(sec.trust)} / 100`, help: INTERIOR_CONCEPTS.policeTrust.definition },
        { label: INTERIOR_CONCEPTS.perceivedSafety.label, value: `${Math.round(sec.safety)} / 100`, help: INTERIOR_CONCEPTS.perceivedSafety.definition },
      ],
      breakdown: INTERIOR_FACTOR_BREAKDOWNS.supervision,
    };
  }
  if (area === 'bomberos' || area === 'proteccion' || area === '112') {
    return {
      metrics: [
        { label: INTERIOR_CONCEPTS.emergencyResponse.label, value: `${Math.round(sec.emergency)} / 100`, help: INTERIOR_CONCEPTS.emergencyResponse.definition },
        ...(area === 'proteccion'
          ? [{ label: INTERIOR_CONCEPTS.asylumAdminCapacity.label, value: `${adminPct} %`, help: `${INTERIOR_CONCEPTS.asylumAdminCapacity.definition} ${ASYLUM_ADMIN_WEIGHTS_NOTE}` }]
          : []),
      ],
      breakdown: area === 'proteccion' ? INTERIOR_FACTOR_BREAKDOWNS.emergencias : INTERIOR_FACTOR_BREAKDOWNS.emergencias,
      note: area === 'proteccion' ? 'Protección Civil también aporta un 14 % del peso en el cálculo de la capacidad de tramitación migratoria.' : undefined,
    };
  }
  return undefined;
}

function InteriorBudgetDecision({ state, area, update, close }: {
  state: GameState; area: InteriorArea; update?: FinanceUpdate; close: () => void;
}) {
  const current = interiorLevel(state, area);
  const [level, setLevel] = useState(current);
  const quote = quoteInteriorBudget(state, area, level);
  if (!quote) return null;
  const { before, after, scope, capability, difference } = quote;
  const direction = Math.abs(capability) < .001 ? 'steady' : capability > 0 ? 'up' : 'down';
  const context = areaLiveContext(state, area);
  const editable = !!update && budgetChangeAvailable(state, area, current, true);
  const canConfirm = Boolean(update) && budgetChangeAvailable(state, area, level);

  return <TreasuryDialog title={after.name} subtitle="Presupuestos · Interior" icon={Wallet} className="transport-budget-dialog"
    closeLabel="Cerrar asignación" onClose={close} footer={editable && <>
      <button type="button" className="treasury-action treasury-action-quiet" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!canConfirm}
        onClick={() => { update?.(previous => setInteriorBudget(previous, area, level)); close(); }}>Confirmar financiación</button>
    </>}>
    <p>{scope}</p>
    {context && <div className="interior-budget-context">
      <dl className="transport-budget-costs">
        {context.metrics.map(item => (
          <ConstructionMetric key={item.label} label={item.label} explanation={item.help}>{item.value}</ConstructionMetric>
        ))}
      </dl>
      {context.breakdown && <FactorBreakdownCard breakdown={context.breakdown} variant="budget" showWhereToAct={false} />}
      {context.note && <p className="transport-caption">{context.note}</p>}
    </div>}
    {editable ? <><BudgetAllocationControl current={current} level={level} annual={money(after.planned * 12)} onChange={setLevel} />
    <dl className="transport-budget-costs">
      <ConstructionMetric label="Coste anual vigente" explanation="Doce mensualidades del plan actual a los precios y necesidades vigentes.">{money(before.planned * 12)}</ConstructionMetric>
      <ConstructionMetric label="Coste anual propuesto" explanation={'Doce mensualidades con el nivel elegido. Con la plantilla y los medios actuales podrían utilizarse efectivamente ' + money(after.executable * 12) + ' al año; el pago real se ejecuta cada mes en Hacienda.'}>{money(after.planned * 12)}</ConstructionMetric>
      <ConstructionMetric label="Variación anual" explanation="Diferencia entre el gasto anual vigente y el propuesto antes de límites de ejecución o caja.">{difference > 0 ? '+' : ''}{money(difference)}</ConstructionMetric>
    </dl>
    <LawConsequences title="Evolución prevista" items={[{ id: 'delivery', Icon: Gauge, title: 'Capacidad real del servicio',
      tone: direction === 'up' ? 'favorable' : direction === 'down' ? 'unfavorable' : level === current ? 'neutral' : 'risk', direction,
      detail: direction === 'up' ? 'La capacidad del servicio crecerá de forma progresiva en los próximos meses si Hacienda cubre los pagos.'
        : direction === 'down' ? 'La capacidad del servicio irá bajando de forma progresiva si se mantiene el recorte.'
          : level === current ? 'Se mantiene la asignación vigente.' : 'La plantilla o los medios disponibles limitan por ahora el aumento utilizable.',
      explanation: scope + ' El rendimiento evoluciona mes a mes con los pagos efectivos y los agentes disponibles.',
    }]} />
    {level === current && <p className="transport-caption">Mueve el control para proponer un nivel distinto al vigente.</p>}
    </> : <BudgetAllocationReadout level={current} annual={money(before.planned * 12)}
      reason={referenceUnavailableReason(state, { kind: 'ministry-budget', id: 'interior/' + area })} />}
  </TreasuryDialog>;
}

export function InteriorBudget({ state, plan, update, initialArea, focusedArea }: {
  state: GameState; plan: InteriorBudgetPlan; update?: FinanceUpdate; initialArea?: InteriorArea; focusedArea?: InteriorArea;
}) {
  const [area, setArea] = useState(initialArea);
  const latest = state.finance?.monthly.at(-1);
  const staff = state.interior && serviceStaff(state.interior);
  const protection = presidentialProtection(state);
  const adminPct = state.interior ? Math.round(asylumAdminCapacity(state.interior) * 100) : undefined;
  const ranges = [[0, 7, 'Servicios policiales'], [7, 15, 'Unidades territoriales y especializadas'], [15, 18, 'Emergencias']] as const;

  return <div className="interior-budget">
    <p className="transport-caption interior-budget-guide">
      Cada servicio se ajusta en una escala de 0 a 50 (25 representa el nivel habitual de partida). Los cambios se notan de forma gradual tras cada pago mensual en Hacienda.
      {adminPct !== undefined && <> {INTERIOR_CONCEPTS.asylumAdminCapacity.label}:{' '}
        <Explain title={INTERIOR_CONCEPTS.asylumAdminCapacity.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.asylumAdminCapacity.definition} {ASYLUM_ADMIN_WEIGHTS_NOTE}</span>}>
          <strong>{adminPct} %</strong>
        </Explain>
        {' '}— abre una partida para consultar de qué depende su capacidad.
      </>}
    </p>
    {ranges.map(([from, to, label]) => <section key={label} className="transport-section">
      <div className="treasury-section-head"><h3>{label}</h3></div>
      <ul className="transport-ledger-list">{plan.lines.slice(from, to).map(line => <BudgetAllocationRow key={line.id} focused={line.id === focusedArea}>
        <div><strong>{line.name}</strong><small>{INTERIOR_SCOPE[line.id]}</small></div>
        <BudgetAllocationAmount level={line.level} annual={money(line.planned * 12)} explanation={<>Plan anual a precios actuales. Financiación realmente utilizable estimada: {money(line.executable * 12)}.
          {latest && ' Pago efectivo del último mes: ' + money(latest.paidLines?.['interior/' + line.item] ?? 0) + '.'}
          {staff?.[line.id] !== undefined && ' Agentes asignados a esta unidad: ' + formatSpanishInteger(staff[line.id]!) + '.'}
          {line.id === 'presidencia' && protection && ' Protección presidencial actual: ' + Math.round(protection.value) + '/100 según agentes y medios.'}
          {line.id === 'migratoria' && ' ' + ASYLUM_ADMIN_WEIGHTS_NOTE}
        </>} />
        <BudgetAllocationEntry name={line.name} editable={!!update && budgetChangeAvailable(state, line.id, line.level, true)} onOpen={() => setArea(line.id)} />
      </BudgetAllocationRow>)}</ul>
    </section>)}
    <details className="treasury-detail"><summary>Nóminas, obligaciones fijas y mantenimiento</summary>
      <ul className="transport-fixed-lines">{Object.entries(plan.requirements).map(([name, value]) => <li key={name}>
        <span>{name}</span><Explain title={name} content={<span className="tooltip-copy">Importe mensual previsto en Hacienda para el próximo mes. La nómina policial se contabiliza aparte de la administración general de Interior.</span>}>
          {money(value)} / mes
        </Explain>
      </li>)}</ul>
    </details>
    {area && <InteriorBudgetDecision key={area} state={state} area={area} update={update} close={() => setArea(undefined)} />}
  </div>;
}
