import { useState } from 'react';
import { fiscalMonthLabel } from '../game/finance/history';
import { justiceBudgetAvailable, justiceLevel, type JusticeBudgetPlan } from '../game/justice/budget';
import { quoteJusticeBudget, setJusticeBudget } from '../game/justice/portfolio';
import { JUSTICE_BY_AREA, type JusticeArea } from '../game/justice/profile';
import { referenceUnavailableReason } from '../game/navigation';
import type { GameState } from '../game/types';
import { BudgetAllocations, BudgetAssignmentDialog } from './BudgetAllocationControl';
import { money } from './ConstructionEstimate';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';

function JusticeAdjustment({ state, area, update, close }: { state: GameState; area: JusticeArea; update?: FinanceUpdate; close: () => void }) {
  const current = justiceLevel(state, area);
  const editable = !!update && justiceBudgetAvailable(state, area, current, true);
  return <BudgetAssignmentDialog name={JUSTICE_BY_AREA[area][1]} ministry="Justicia" scope={JUSTICE_BY_AREA[area][3]} current={current}
    editable={editable} reason={referenceUnavailableReason(state, { kind: 'ministry-budget', id: 'justicia/' + area })}
    getQuote={level => quoteJusticeBudget(state, area, level)} canConfirm={level => justiceBudgetAvailable(state, area, level)}
    onConfirm={level => update?.(previous => setJusticeBudget(previous, area, level))} onClose={close}
    context={<p className="budget-allocation-note">Esta partida financia medios y servicios. Las decisiones sobre los casos corresponden a los tribunales.</p>} />;
}

export function JusticeBudget({ state, plan, update, initialArea, focusedArea }: {
  state: GameState; plan: JusticeBudgetPlan; update?: FinanceUpdate; initialArea?: JusticeArea; focusedArea?: JusticeArea;
}) {
  const [area, setArea] = useState(initialArea);
  const latest = state.finance?.monthly.at(-1);
  return <section className="transport-section">
    <h3>Asignaciones por área</h3>
    <BudgetAllocations lines={plan.lines} focusedArea={focusedArea} describe={line => ({
      name: line.name,
      scope: JUSTICE_BY_AREA[line.id][3],
      facts: latest?.paidLines && `Pago de ${fiscalMonthLabel(latest.date).toLocaleLowerCase('es')}: ${money(latest.paidLines['justicia/' + line.item] ?? 0)}.`,
    })} canEdit={line => !!update && justiceBudgetAvailable(state, line.id, line.level, true)} onOpen={setArea} />
    <details className="treasury-detail"><summary>Nóminas, obligaciones y conservación</summary>
      <ul className="transport-fixed-lines">{Object.entries(plan.requirements).map(([name, value]) => <li key={name}><span>{name}</span>
        <Explain title={name} content="Dinero que las cuentas del Estado prevén destinar a esta obligación cada mes.">{money(value)} / mes</Explain></li>)}</ul>
    </details>
    {area && <JusticeAdjustment key={area} state={state} area={area} update={update} close={() => setArea(undefined)} />}
  </section>;
}
