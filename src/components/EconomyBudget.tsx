import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { formatCalendarDateLong } from '../game/calendar';
import { quoteEconomyBudget, setEconomyBudget } from '../game/economy/economicBudget';
import { economyLevel, economicServiceLevel } from '../game/economy/economicServices';
import { ECONOMY_AREAS, type EconomyArea } from '../game/economy/portfolioCatalog';
import { programActionAvailable, PROGRAM_ACCOUNT } from '../game/enterprises/programs';
import { type reports } from '../game/finance/reports';
import type { GameState } from '../game/types';
import { BudgetAllocations, BudgetAssignmentDialog } from './BudgetAllocationControl';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import { MinistryAccounts } from './MinistryAccounts';
import type { FinanceUpdate } from './PublicFinance';
import { fiscalScope } from './treasuryFigures';

type Accounts = ReturnType<typeof reports>;
const ownAccount = new Set<EconomyArea>(['autonomos', 'autoempleo', 'pequenos', 'continuidad']);

export function EconomyAccounts({ state, accounts, treasury }: { state: GameState; accounts: Accounts; treasury: () => void }) {
  const { ytd, plans } = accounts;
  const year = state.currentDate.slice(0, 4);
  const plan = plans.economia;
  const recordedExpense = ytd.ministries.economia ?? 0;
  const income = ytd.ministryIncome?.economia ?? 0;
  const opening = ytd.months === 0 && recordedExpense === 0;
  const scope = fiscalScope(ytd, 'current', state.currentDate);
  const projection = { label: 'Previsión anual de apertura', origin: 'Aplica durante doce meses las asignaciones ordinarias y los precios vigentes.', inherited: false };
  const entries = opening
    ? [...Object.entries(plan.fixed), ...(plan.economy ?? []).map(line => [line.name, line.planned] as const)]
    : Object.entries(ytd.lines).filter(([id]) => id.startsWith('economia/')).map(([id, value]) => [id.slice('economia/'.length), value] as const);
  const spending = entries.map(([label, amount]) => ({ id: label, label, amount: opening ? amount * 12 : amount }))
    .sort((a, b) => b.amount - a.amount);
  return <MinistryAccounts title="Cuentas del Ministerio de Economía" period={opening ? projection.label : scope.label}
    actions={<button type="button" className="treasury-link" onClick={treasury}>Consultar en Hacienda <ArrowUpRight size={14} aria-hidden="true" /></button>}
    expense={{ title: opening ? 'Asignación por partidas' : 'Gasto por partidas', rows: spending, total: opening ? plan.monthly * 12 : recordedExpense,
      scope: opening ? projection : scope, totalOrigin: opening ? 'Presupuesto ordinario de Economía.' : 'Gasto de Economía contabilizado en Hacienda.' }}
    income={{ title: 'Ingresos atribuidos a Economía', rows: [{ id: 'economia', label: 'Ingresos de Economía', amount: income }], total: income,
      scope, totalOrigin: 'Ingresos que Hacienda atribuye a esta cartera. Sociedades se contabiliza en Hacienda.' }}>
    <dl className="budget-costs">
      <ConstructionMetric label="Presupuesto ordinario" explanation="Incluye personal, administración, mantenimiento y las asignaciones de la cartera. La cifra proyecta doce meses con el nivel de financiación y los precios vigentes.">{money(plan.monthly * 12)} al año</ConstructionMetric>
      <ConstructionMetric label="Ingresos atribuidos" explanation={`Ingresos que Hacienda atribuye a Economía en ${year}. El impuesto de sociedades se recauda a través de Hacienda.`}>{money(income)}</ConstructionMetric>
      <ConstructionMetric label="Gasto registrado" explanation={`Gasto de Economía contabilizado desde el comienzo de ${year}. Incluye la financiación selectiva ejecutada y las obras pagadas durante el ejercicio.`}>{money(recordedExpense)}</ConstructionMetric>
      <ConstructionMetric label="Financiación ejecutada" explanation={`Desembolsos de los programas registrados en ${year}. La cifra ya forma parte del gasto de Economía.`}>{money(ytd.lines[`economia/${PROGRAM_ACCOUNT}`] ?? 0)}</ConstructionMetric>
    </dl>
  </MinistryAccounts>;
}

export function EconomyBudget({ state, accounts, update, initialArea }: { state: GameState; accounts: Accounts; update?: FinanceUpdate; initialArea?: EconomyArea }) {
  const [area, select] = useState<EconomyArea | undefined>(initialArea);
  const lines = accounts.plans.economia.economy ?? [];
  const last = accounts.latest;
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
