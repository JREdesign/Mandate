import { useState } from 'react';
import { Gauge } from 'lucide-react';
import { MAX_LEVEL, MIN_LEVEL, OPENING_LEVEL } from '../game/budgetLevels';
import {
  ASYLUM_ADMIN_WEIGHTS_NOTE,
  INTERIOR_CONCEPTS,
  INTERIOR_FACTOR_BREAKDOWNS,
  formatSpanishInteger,
  type FactorBreakdown,
} from '../game/concepts';
import { budgetChangeAvailable, interiorLevel, type InteriorBudgetPlan } from '../game/interior/budget';
import { fiscalMonthLabel } from '../game/finance/history';
import { asylumAdminCapacity } from '../game/interior/migration';
import { interiorCut } from '../game/interior/model';
import { INTERIOR_SCOPE, quoteInteriorBudget, setInteriorBudget } from '../game/interior/portfolio';
import { INTERIOR_BY_AREA, type InteriorArea } from '../game/interior/profile';
import type { GameState } from '../game/types';
import { estimatedRate, presidentialProtection, serviceStaff, solvedShare } from '../game/interior/security';
import { BudgetAllocations, BudgetAssignmentDialog } from './BudgetAllocationControl';
import { referenceUnavailableReason } from '../game/navigation';
import { ConstructionMetric } from './ConstructionAssessment';
import { money } from './ConstructionEstimate';
import { Explain } from './Explain';
import { FactorBreakdownCard } from './FactorBreakdownCard';
import { LawConsequences } from './LawConsequences';
import type { FinanceUpdate } from './PublicFinance';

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
      note: 'Si desea modificar los requisitos de entrada, asilo o regularización, debe hacerlo en Legislación.',
    };
  }
  if (area === 'fronteras') {
    return {
      metrics: [
        { label: 'Entradas irregulares (mes)', value: formatSpanishInteger(mig.irregularEntries), help: 'Estimación del número de personas que entraron de forma irregular durante el último mes completo.' },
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
      breakdown: INTERIOR_FACTOR_BREAKDOWNS.emergencias,
      note: area === 'proteccion' ? 'Protección Civil también aporta medios para tramitar solicitudes de asilo.' : undefined,
    };
  }
  return undefined;
}

function InteriorBudgetDecision({ state, area, update, close }: {
  state: GameState; area: InteriorArea; update?: FinanceUpdate; close: () => void;
}) {
  const current = interiorLevel(state, area);
  const context = areaLiveContext(state, area);
  const editable = !!update && budgetChangeAvailable(state, area, current, true);

  return <BudgetAssignmentDialog name={INTERIOR_BY_AREA[area][1]} ministry="Interior" scope={INTERIOR_SCOPE[area]} current={current}
    editable={editable} reason={referenceUnavailableReason(state, { kind: 'ministry-budget', id: 'interior/' + area })}
    getQuote={level => {
      const quote = quoteInteriorBudget(state, area, level);
      return quote && { ...quote, change: quote.difference };
    }}
    canConfirm={level => budgetChangeAvailable(state, area, level)}
    onConfirm={level => update?.(previous => setInteriorBudget(previous, area, level))} onClose={close}
    context={context && <div className="interior-budget-context">
      <dl className="budget-costs">
        {context.metrics.map(item => (
          <ConstructionMetric key={item.label} label={item.label} explanation={item.help}>{item.value}</ConstructionMetric>
        ))}
      </dl>
      {context.breakdown && <FactorBreakdownCard breakdown={context.breakdown} variant="budget" showWhereToAct={false} />}
      {context.note && <p className="transport-caption">{context.note}</p>}
    </div>}
    consequences={editable ? ({ capability, scope }, level) => {
      const direction = Math.abs(capability) < .001 ? 'steady' : capability > 0 ? 'up' : 'down';
      return <LawConsequences title="Evolución prevista" items={[{ id: 'delivery', Icon: Gauge, title: 'Capacidad del servicio',
        tone: direction === 'up' ? 'favorable' : direction === 'down' ? 'unfavorable' : level === current ? 'neutral' : 'risk', direction,
        detail: direction === 'up' ? 'Si Hacienda puede pagar la nueva asignación, el servicio dispondría gradualmente de más medios.'
          : direction === 'down' ? 'El servicio podría perder capacidad de forma gradual si se mantiene el recorte.'
            : level === current ? 'Se mantiene la asignación vigente.' : 'Aunque cambie la asignación, el servicio tiene medios limitados para aprovecharla.',
        explanation: scope + ' El servicio se adapta cada mes a los pagos realizados y a los agentes de que dispone.',
      }]} />;
    } : undefined} />;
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
      Puede ajustar la financiación del nivel {MIN_LEVEL} al {MAX_LEVEL}; el nivel {OPENING_LEVEL} es la asignación ordinaria. Los servicios se adaptarán progresivamente a los fondos que reciban cada mes.
      {adminPct !== undefined && <> {INTERIOR_CONCEPTS.asylumAdminCapacity.label}:{' '}
        <Explain title={INTERIOR_CONCEPTS.asylumAdminCapacity.label} content={<span className="tooltip-copy">{INTERIOR_CONCEPTS.asylumAdminCapacity.definition} {ASYLUM_ADMIN_WEIGHTS_NOTE}</span>}>
          <strong>{adminPct} %</strong>
        </Explain>
        {' '}(puede abrir una partida para consultar qué factores influyen en la capacidad de su servicio).
      </>}
    </p>
    {ranges.map(([from, to, label]) => <section key={label} className="transport-section">
      <div className="treasury-section-head"><h3>{label}</h3></div>
      <BudgetAllocations lines={plan.lines.slice(from, to)} focusedArea={focusedArea} describe={line => ({ name: line.name, scope: INTERIOR_SCOPE[line.id], facts: <>
          {latest?.paidLines && `Pago de ${fiscalMonthLabel(latest.date).toLocaleLowerCase('es')}: ${money(latest.paidLines['interior/' + line.item] ?? 0)}.`}
          {staff?.[line.id] !== undefined && ' Agentes asignados a esta unidad: ' + formatSpanishInteger(staff[line.id]!) + '.'}
          {line.id === 'presidencia' && protection && ' Protección que recibe la Presidencia: ' + Math.round(protection.value) + '/100. Depende de los agentes y medios disponibles.'}
          {line.id === 'migratoria' && ' ' + ASYLUM_ADMIN_WEIGHTS_NOTE}
        </> })} canEdit={line => !!update && budgetChangeAvailable(state, line.id, line.level, true)} onOpen={setArea} />
    </section>)}
    <details className="treasury-detail"><summary>Nóminas, obligaciones fijas y mantenimiento</summary>
      <ul className="transport-fixed-lines">{Object.entries(plan.requirements).map(([name, value]) => <li key={name}>
        <span>{name}</span><Explain title={name} content={<span className="tooltip-copy">Importe que Hacienda prevé pagar el próximo mes. Los sueldos de la policía se registran por separado de los gastos generales de Interior.</span>}>
          {money(value)} / mes
        </Explain>
      </li>)}</ul>
    </details>
    {area && <InteriorBudgetDecision key={area} state={state} area={area} update={update} close={() => setArea(undefined)} />}
  </div>;
}
