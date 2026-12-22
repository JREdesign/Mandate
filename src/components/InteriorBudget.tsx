import { useState } from 'react';
import { Gauge, Wallet } from 'lucide-react';
import { budgetChangeAvailable, interiorLevel, type InteriorBudgetPlan } from '../game/interior/budget';
import { INTERIOR_SCOPE, quoteInteriorBudget, setInteriorBudget } from '../game/interior/portfolio';
import type { InteriorArea } from '../game/interior/profile';
import type { GameState } from '../game/types';
import { presidentialProtection, serviceStaff } from '../game/interior/security';
import { BudgetAllocationAmount, BudgetAllocationControl, BudgetAllocationRow } from './BudgetAllocationControl';
import { ConstructionMetric } from './ConstructionAssessment';
import { money } from './ConstructionEstimate';
import { Explain } from './Explain';
import { LawConsequences } from './LawConsequences';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';

function InteriorBudgetDecision({ state, area, update, close }: {
  state: GameState; area: InteriorArea; update?: FinanceUpdate; close: () => void;
}) {
  const current = interiorLevel(state, area);
  const [level, setLevel] = useState(current);
  const quote = quoteInteriorBudget(state, area, level);
  if (!quote) return null;
  const { before, after, scope, capability, difference } = quote;
  const direction = Math.abs(capability) < .001 ? 'steady' : capability > 0 ? 'up' : 'down';
  return <TreasuryDialog title={after.name} subtitle="Presupuestos · Interior" icon={Wallet} className="transport-budget-dialog"
    closeLabel="Cerrar asignación" onClose={close} footer={<>
      <button type="button" className="treasury-action treasury-action-quiet" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!update || !budgetChangeAvailable(state, area, level)}
        onClick={() => { update?.(previous => setInteriorBudget(previous, area, level)); close(); }}>Confirmar financiación</button>
    </>}>
    <p>{scope}</p>
    <BudgetAllocationControl current={current} level={level} annual={money(after.planned * 12)} onChange={setLevel} />
    <dl className="transport-budget-costs">
      <ConstructionMetric label="Coste anual vigente" explanation="Doce mensualidades del plan ordinario con los precios y necesidades actuales.">{money(before.planned * 12)}</ConstructionMetric>
      <ConstructionMetric label="Coste anual propuesto" explanation={'Doce mensualidades aprobadas. A capacidad actual se podrían ejecutar ' + money(after.executable * 12) + '. Los pagos efectivos se deciden en el cierre de Hacienda.'}>{money(after.planned * 12)}</ConstructionMetric>
      <ConstructionMetric label="Variación anual" explanation="Diferencia entre ambas asignaciones, antes de restricciones de ejecución.">{difference > 0 ? '+' : ''}{money(difference)}</ConstructionMetric>
    </dl>
    <LawConsequences title="Consecuencias previstas" items={[{ id: 'delivery', Icon: Gauge, title: 'Capacidad del servicio',
      tone: direction === 'up' ? 'favorable' : direction === 'down' ? 'unfavorable' : level === current ? 'neutral' : 'risk', direction,
      detail: direction === 'up' ? 'Los recursos podrían ampliar la prestación en los próximos cierres.'
        : direction === 'down' ? 'La prestación podría perder capacidad si se mantiene el ajuste.'
          : level === current ? 'Se mantiene la asignación vigente.' : 'La capacidad disponible limita el cambio ejecutable.',
      explanation: scope + ' Los servicios siguen los pagos efectivos y la plantilla. Los resultados se ajustan gradualmente.',
    }]} />
  </TreasuryDialog>;
}

export function InteriorBudget({ state, plan, update, initialArea, focusedArea }: {
  state: GameState; plan: InteriorBudgetPlan; update?: FinanceUpdate; initialArea?: InteriorArea; focusedArea?: InteriorArea;
}) {
  const [area, setArea] = useState(initialArea);
  const latest = state.finance?.monthly.at(-1);
  const staff = state.interior && serviceStaff(state.interior);
  const protection = presidentialProtection(state);
  const ranges = [[0, 7, 'Servicios policiales'], [7, 15, 'Unidades territoriales y especializadas'], [15, 18, 'Emergencias']] as const;
  return <div className="interior-budget">
    {ranges.map(([from, to, label]) => <section key={label} className="transport-section">
      <div className="treasury-section-head"><h3>{label}</h3></div>
      <ul className="transport-ledger-list">{plan.lines.slice(from, to).map(line => <BudgetAllocationRow key={line.id} focused={line.id === focusedArea}>
        <div><strong>{line.name}</strong><small>{INTERIOR_SCOPE[line.id]}</small></div>
        <BudgetAllocationAmount level={line.level} annual={money(line.planned * 12)} explanation={<>Plan anual a precios actuales. Capacidad ejecutable estimada {money(line.executable * 12)}.
          {latest && ' Pago ordinario del último cierre ' + money(latest.paidLines?.['interior/' + line.item] ?? 0) + '.'}
          {staff?.[line.id] !== undefined && ' Dotación imputada ' + staff[line.id]?.toLocaleString('es-ES') + ' agentes del servicio compartido.'}
          {line.id === 'presidencia' && protection && ' Capacidad agregada de protección ' + Math.round(protection.value) + '/100 según dotación y recursos.'}
        </>} />
        <button type="button" className="treasury-action" aria-label={'Ajustar ' + line.name} aria-haspopup="dialog" onClick={() => setArea(line.id)}>Ajustar</button>
      </BudgetAllocationRow>)}</ul>
    </section>)}
    <details className="treasury-detail"><summary>Nóminas, obligaciones y conservación</summary>
      <ul className="transport-fixed-lines">{Object.entries(plan.requirements).map(([name, value]) => <li key={name}>
        <span>{name}</span><Explain title={name} content={<span className="tooltip-copy">Importe previsto para el próximo cierre en el libro de Hacienda. La nómina policial se separa de la nómina de apertura de Interior.</span>}>
          {money(value)} / mes
        </Explain>
      </li>)}</ul>
    </details>
    {area && <InteriorBudgetDecision key={area} state={state} area={area} update={update} close={() => setArea(undefined)} />}
  </div>;
}
