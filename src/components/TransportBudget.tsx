import { useState } from 'react';
import { Gauge, UsersRound } from 'lucide-react';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { fiscalMonthLabel } from '../game/finance/history';
import { referenceUnavailableReason } from '../game/navigation';
import { transportBudgetLevel, type TransportBudgetPlan } from '../game/transport/budget';
import { TRANSPORT_AREAS, transportAreas, type TransportArea } from '../game/transport/catalog';
import { quoteTransportBudget, setTransportBudget, transportMoney } from '../game/transport/portfolio';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { LawConsequences, type LawConsequence } from './LawConsequences';
import type { FinanceUpdate } from './PublicFinance';
import { BudgetAllocations, BudgetAssignmentDialog } from './BudgetAllocationControl';

function TransportProjection({ quote, scope, changed, editable }: {
  quote: NonNullable<ReturnType<typeof quoteTransportBudget>>; scope: string; changed: boolean; editable: boolean;
}) {
  const { outcome, currentService, target, delivery, obligation, initialReaction, publicNotice } = quote;
  const gain = outcome > .0001;
  const effect: LawConsequence = {
    id: 'service', title: 'Capacidad del servicio', Icon: Gauge,
    tone: gain ? 'favorable' : outcome < -.0001 ? 'unfavorable' : changed ? 'risk' : 'neutral',
    direction: gain ? 'up' : outcome < -.0001 ? 'down' : 'steady',
    detail: gain ? 'Podría mejorar gradualmente con la plantilla y los suministros actuales.'
      : outcome < -.0001 ? 'El servicio podría perder capacidad en los próximos meses.'
      : changed ? 'Aunque cambie la asignación, los medios actuales limitan cuánto puede aprovechar el servicio.' : 'Se mantiene la asignación vigente.',
    explanation: scope + ' Si Hacienda paga los fondos que el servicio está en condiciones de aprovechar, su capacidad podría pasar del '
      + quantity(currentService * 100, 1) + ' % al ' + quantity(target * 100, 1) + ' % de la capacidad al comienzo de la campaña.',
  };
  const repercussions: LawConsequence = {
    id: 'public', title: 'Reacción inicial', Icon: UsersRound,
    direction: initialReaction > 0 ? 'up' : initialReaction < 0 ? 'down' : 'steady',
    tone: initialReaction > 0 ? 'favorable' : initialReaction < 0 ? 'unfavorable' : 'neutral',
    detail: initialReaction > 0 ? 'Si se mantiene el ajuste hasta el cierre del mes, los colectivos afectados podrían valorarlo favorablemente.'
      : initialReaction < 0 ? 'Si se mantiene el ajuste hasta el cierre del mes, los colectivos afectados podrían expresar su malestar.'
      : 'Se prevé una reacción discreta de los colectivos afectados.',
    explanation: publicNotice ? 'La reacción depende del cambio previsto en el servicio y se valora cuando se cierran las cuentas del mes.'
      : 'La repercusión depende de la importancia del cambio que se mantenga hasta el cierre del mes.',
  };
  return <>
    {obligation !== undefined && <p className="transport-caption">
      <Explain title="Obligación legal vigente" content={<span className="tooltip-copy">Cantidad que debe pagarse por ley y que Hacienda registra en una partida aparte.</span>}>
        Obligación legal · {transportMoney(obligation * 12)} al año
      </Explain>
    </p>}
    {editable && <LawConsequences title="Consecuencias previstas" items={[effect, repercussions]} />}
    {delivery < .90 && <p className="transport-caption">La capacidad de gestión, el personal o los suministros pueden limitar cuánto dinero de la asignación se llega a utilizar.</p>}
  </>;
}

function BudgetDecision({ state, area, update, close }: { state: GameState; area: TransportArea; update?: FinanceUpdate; close: () => void }) {
  const current = transportBudgetLevel(state, area);
  const definition = TRANSPORT_AREAS[area];
  const editable = !!update && canTakeDirectExecutiveDecision(state);
  return <BudgetAssignmentDialog name={definition.name} ministry="Transporte" scope={definition.scope} current={current} editable={editable}
    reason={referenceUnavailableReason(state, { kind: 'ministry-budget', id: 'transporte/' + area })}
    getQuote={level => quoteTransportBudget(state, area, level)} canConfirm={level => level !== current}
    onConfirm={level => update?.(previous => setTransportBudget(previous, area, level))} onClose={close}
    consequences={(quote, level) => <TransportProjection quote={quote} scope={definition.scope} changed={level !== current} editable={editable} />} />;
}

export function TransportBudget({ state, plan, update, initialArea }: { state: GameState; plan: TransportBudgetPlan; update?: FinanceUpdate; initialArea?: TransportArea }) {
  const [area, setArea] = useState<TransportArea | undefined>(initialArea);
  const editable = !!update && canTakeDirectExecutiveDecision(state);
  const latest = state.finance?.monthly.at(-1);
  return <section className="transport-section">
    <div className="treasury-section-head"><h3>Asignaciones por área</h3></div>
    <BudgetAllocations lines={plan.lines} focusedArea={initialArea} describe={line => ({
      ...TRANSPORT_AREAS[line.id],
      facts: latest?.paidLines && `Pago de ${fiscalMonthLabel(latest.date).toLocaleLowerCase('es')}: ${transportMoney(latest.paidLines['transporte/' + line.item] ?? 0)}.`,
    })}
      canEdit={() => editable} onOpen={setArea} />
    <details className="treasury-detail"><summary>Obligaciones y conservación protegida</summary>
      <ul className="transport-fixed-lines">{Object.entries(plan.minimum).map(([name, value]) => <li key={name}>
        <span>{name}</span><Explain title={name} content={<span className="tooltip-copy">Previsión de doce meses de gasto basada en el presupuesto mensual actual de Transporte.</span>}>
          {transportMoney(value * 12)}
        </Explain>
      </li>)}</ul>
    </details>
    {area && transportAreas.includes(area) && <BudgetDecision key={area} state={state} area={area} update={update} close={() => setArea(undefined)} />}
  </section>;
}
