import { useState } from 'react';
import { formatCalendarDateLong } from '../game/calendar';
import { quoteEconomyBudget, setEconomyBudget } from '../game/economy/economicBudget';
import { economyLevel, economicServiceLevel } from '../game/economy/economicServices';
import { ECONOMY_AREAS, type EconomyArea } from '../game/economy/portfolioCatalog';
import { programActionAvailable } from '../game/enterprises/programs';
import type { ministryPlans } from '../game/finance/spending';
import type { GameState } from '../game/types';
import { BudgetAllocations, BudgetAssignmentDialog } from './BudgetAllocationControl';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import type { FinanceUpdate } from './PublicFinance';

const ownAccount = new Set<EconomyArea>(['autonomos', 'autoempleo', 'pequenos', 'continuidad']);

export function EconomyBudget({ state, plan, update, initialArea }: {
  state: GameState; plan: ReturnType<typeof ministryPlans>[string]; update?: FinanceUpdate; initialArea?: EconomyArea;
}) {
  const [area, select] = useState<EconomyArea | undefined>(initialArea);
  const lines = plan.economy ?? [];
  const last = state.finance?.monthly.at(-1);
  const editable = !!update && programActionAvailable(state);
  return <>
    {[{ title: 'Servicios económicos', group: lines.filter(line => !ownAccount.has(line.id)) },
      { title: 'Apoyo al trabajo por cuenta propia', group: lines.filter(line => ownAccount.has(line.id)) }].map(({ title, group }) =>
      <section className="transport-section" key={title}>
        <h3>{title}</h3>
        <BudgetAllocations lines={group} focusedArea={initialArea} describe={line => ({ ...ECONOMY_AREAS[line.id],
          facts: last?.paidLines ? `Pago en el mes liquidado el ${formatCalendarDateLong(last.date)}: ${money(last.paidLines[`economia/${line.item}`] ?? 0)}.`
            : 'Los primeros pagos se registrarán cuando se cierre el mes.' })} canEdit={() => editable} onOpen={select} />
      </section>)}
    {area && <BudgetAssignmentDialog key={area} name={ECONOMY_AREAS[area].name} ministry="Economía" scope={ECONOMY_AREAS[area].scope}
      current={economyLevel(state, area)} editable={editable} reason={editable ? undefined : 'Solo el Gobierno en ejercicio puede modificar esta asignación.'}
      getQuote={level => quoteEconomyBudget(state, area, level)} canConfirm={level => level !== economyLevel(state, area)}
      onConfirm={level => update?.(previous => setEconomyBudget(previous, area, level))} onClose={() => select(undefined)}
      consequences={quote => <dl className="budget-costs">
        <ConstructionMetric label="Capacidad de servicio actual" explanation="Los pagos ordinarios de los últimos meses determinan el nivel de servicio. El 100 % corresponde a la asignación ordinaria de referencia.">{quantity(economicServiceLevel(state, area) * 100, 1)} %</ConstructionMetric>
        <ConstructionMetric label="Gasto mensual que puede tramitarse" explanation="Parte de la asignación que el servicio podría utilizar con los trabajadores, suministros y capacidad de gestión actuales. Hacienda determina cuánto se paga.">{money(quote.after.executable)}</ConstructionMetric>
      </dl>} />}
  </>;
}
