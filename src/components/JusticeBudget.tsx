import { useState } from 'react';
import { Wallet } from 'lucide-react';
import { justiceBudgetAvailable, justiceLevel, type JusticeBudgetPlan } from '../game/justice/budget';
import { quoteJusticeBudget, setJusticeBudget } from '../game/justice/portfolio';
import { JUSTICE_BY_AREA, type JusticeArea } from '../game/justice/profile';
import { referenceUnavailableReason } from '../game/navigation';
import type { GameState } from '../game/types';
import { BudgetAllocationAmount, BudgetAllocationControl, BudgetAllocationEntry, BudgetAllocationReadout, BudgetAllocationRow } from './BudgetAllocationControl';
import { ConstructionMetric } from './ConstructionAssessment';
import { money } from './ConstructionEstimate';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';

function JusticeAdjustment({ state, area, update, close }: { state: GameState; area: JusticeArea; update?: FinanceUpdate; close: () => void }) {
  const current = justiceLevel(state, area);
  const [level, setLevel] = useState(current);
  const quote = quoteJusticeBudget(state, area, level);
  if (!quote) return null;
  const { before, after, change } = quote;
  const editable = !!update && justiceBudgetAvailable(state, area, current, true);
  return <TreasuryDialog title={after.name} subtitle="Presupuestos · Justicia" icon={Wallet} className="transport-budget-dialog"
    closeLabel="Cerrar asignación" onClose={close} footer={editable && <>
      <button type="button" className="treasury-action treasury-action-quiet" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!update || !justiceBudgetAvailable(state, area, level)}
        onClick={() => { update?.(previous => setJusticeBudget(previous, area, level)); close(); }}>Confirmar financiación</button>
    </>}>
    <p>{JUSTICE_BY_AREA[area][3]}</p>
    {editable ? <><BudgetAllocationControl current={current} level={level} annual={money(after.planned * 12)} onChange={setLevel} />
    <dl className="transport-budget-costs">
      <ConstructionMetric label="Coste anual vigente" explanation="Doce mensualidades a precios y necesidades actuales.">{money(before.planned * 12)}</ConstructionMetric>
      <ConstructionMetric label="Coste anual propuesto" explanation={`La capacidad actual permitiría ejecutar ${money(after.executable * 12)} al año. La prestación depende del pago efectivo.`}>{money(after.planned * 12)}</ConstructionMetric>
      <ConstructionMetric label="Variación anual" explanation="Diferencia entre las asignaciones del mismo tramo de gestión.">{change > 0 ? '+' : ''}{money(change)}</ConstructionMetric>
    </dl></> : <BudgetAllocationReadout level={current} annual={money(before.planned * 12)}
      reason={referenceUnavailableReason(state, { kind: 'ministry-budget', id: 'justicia/' + area })} />}
  </TreasuryDialog>;
}

export function JusticeBudget({ state, plan, update, initialArea, focusedArea }: {
  state: GameState; plan: JusticeBudgetPlan; update?: FinanceUpdate; initialArea?: JusticeArea; focusedArea?: JusticeArea;
}) {
  const [area, setArea] = useState(initialArea);
  const latest = state.finance?.monthly.at(-1);
  return <section className="transport-section">
    <h3>Asignaciones por área</h3>
    <ul className="transport-ledger-list">{plan.lines.map(line => <BudgetAllocationRow key={line.id} focused={line.id === focusedArea}>
      <div><strong>{line.name}</strong><small>{JUSTICE_BY_AREA[line.id][3]}</small></div>
      <BudgetAllocationAmount level={line.level} annual={money(line.planned * 12)} explanation={<>
        Plan anual a precios actuales. Capacidad ejecutable estimada {money(line.executable * 12)}.
        {latest && ' Pago del último cierre ' + money(latest.paidLines?.['justicia/' + line.item] ?? 0) + '.'}
      </>} />
      <BudgetAllocationEntry name={line.name} editable={!!update && justiceBudgetAvailable(state, line.id, line.level, true)} onOpen={() => setArea(line.id)} />
    </BudgetAllocationRow>)}</ul>
    <details className="treasury-detail"><summary>Nóminas, obligaciones y conservación</summary>
      <ul className="transport-fixed-lines">{Object.entries(plan.requirements).map(([name, value]) => <li key={name}><span>{name}</span>
        <Explain title={name} content="Importe mensual previsto en el libro compartido de Hacienda.">{money(value)} / mes</Explain></li>)}</ul>
    </details>
    {area && <JusticeAdjustment key={area} state={state} area={area} update={update} close={() => setArea(undefined)} />}
  </section>;
}
