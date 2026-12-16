import { useId, useState } from 'react';
import { Check, Gauge, Minus, Plus, UsersRound, Wallet } from 'lucide-react';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { budgetLevelLabel, levelLabels, MAX_LEVEL, MIN_LEVEL, transportBudgetLevel, type TransportBudgetPlan } from '../game/transport/budget';
import { TRANSPORT_AREAS, transportAreas, type TransportArea } from '../game/transport/catalog';
import { quoteTransportBudget, setTransportBudget, transportMoney } from '../game/transport/portfolio';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { LawConsequences, type LawConsequence } from './LawConsequences';
import type { FinanceUpdate } from './PublicFinance';
import { TreasuryDialog } from './TreasuryDialog';

function BudgetDecision({ state, area, update, close }: { state: GameState; area: TransportArea; update?: FinanceUpdate; close: () => void }) {
  const control = useId();
  const current = transportBudgetLevel(state, area);
  const [level, setLevel] = useState(current);
  const quote = quoteTransportBudget(state, area, level)!;
  const { before, after, change, executable, outcome, currentService, target, delivery, obligation, initialReaction, publicNotice } = quote;
  const definition = TRANSPORT_AREAS[area];
  const allowed = !!update && canTakeDirectExecutiveDecision(state);
  const gain = outcome > .0001;
  const effect: LawConsequence = {
    id: 'service', title: 'Capacidad del servicio', Icon: Gauge,
    tone: gain ? 'favorable' : outcome < -.0001 ? 'unfavorable' : level === current ? 'neutral' : 'risk',
    direction: gain ? 'up' : outcome < -.0001 ? 'down' : 'steady',
    detail: gain ? 'Podría mejorar gradualmente con la plantilla y los suministros actuales.'
      : outcome < -.0001 ? 'El servicio podría perder capacidad en los próximos cierres.'
      : level === current ? 'Se mantiene la asignación vigente.' : 'La capacidad disponible limita cuánto puede ejecutar esta partida.',
    explanation: definition.scope + ' Proyección del motor si se pagan los importes ejecutables. Servicio actual '
      + quantity(currentService * 100, 1) + ' %, objetivo con la propuesta ' + quantity(target * 100, 1) + ' % de la referencia.',
  };
  const repercussions: LawConsequence = {
    id: 'public', title: 'Reacción inicial', Icon: UsersRound,
    direction: initialReaction > 0 ? 'up' : initialReaction < 0 ? 'down' : 'steady',
    tone: initialReaction > 0 ? 'favorable' : initialReaction < 0 ? 'unfavorable' : 'neutral',
    detail: initialReaction > 0 ? 'El anuncio podría mejorar la valoración de los colectivos afectados.'
      : initialReaction < 0 ? 'El anuncio podría generar malestar entre los colectivos afectados.'
      : 'La previsión social es neutra.',
    explanation: publicNotice ? 'La repercusión del anuncio procede de la diferencia de servicio que estima el motor. Los resultados materiales siguen los cierres posteriores.'
      : 'El motor reserva la repercusión propia para cambios relevantes y separa los avisos de presupuesto por un mes.',
  };
  const step = (direction: number) => setLevel(value => Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, value + direction)));
  const percent = (value: number) => (value - .5) / MAX_LEVEL * 100;
  return <TreasuryDialog title={definition.name} icon={Wallet} subtitle="Presupuestos · Transporte" closeLabel="Cerrar asignación"
    className="transport-budget-dialog" onClose={close} footer={<>
      <button type="button" className="treasury-action" onClick={close}>Cancelar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!allowed || level === current} onClick={() => {
        update?.(previous => setTransportBudget(previous, area, level));
        close();
      }}><Check size={16} aria-hidden="true" />Confirmar financiación</button>
    </>}>
    <p>{definition.scope}</p>
    <div className="transport-alloc-labels">
      <span>Vigente <b>{budgetLevelLabel(current)}</b></span>
      <label htmlFor={control}>Propuesta <b>{budgetLevelLabel(level)}</b></label>
    </div>
    <div className="transport-alloc-control">
      <button type="button" className="treasury-action" aria-label="Reducir financiación" onClick={() => step(-1)} disabled={level === MIN_LEVEL}><Minus size={19} /></button>
      <div className="transport-alloc-rail">
        <div className="transport-alloc-segments" aria-hidden="true">
          {Array.from({ length: MAX_LEVEL }, (_, index) => <i key={index} data-funded={index < level} />)}
        </div>
        <div className="transport-alloc-marker" aria-hidden="true" style={{ left: percent(current) + '%' }} />
        <input id={control} type="range" min={MIN_LEVEL} max={MAX_LEVEL} step={1} value={level}
          aria-label="Nivel de financiación propuesto" aria-valuetext={budgetLevelLabel(level) + ' · ' + transportMoney(after.planned * 12) + ' al año'}
          onChange={event => setLevel(event.currentTarget.valueAsNumber)} />
      </div>
      <button type="button" className="treasury-action" aria-label="Aumentar financiación" onClick={() => step(1)} disabled={level === MAX_LEVEL}><Plus size={19} /></button>
    </div>
    <div className="transport-alloc-scale" aria-hidden="true">{levelLabels.map(label => <span key={label}>{label}</span>)}</div>
    <p className="transport-caption"><Explain title="Referencia vigente" content={<span className="tooltip-copy">La marca clara indica la asignación que figura en el presupuesto al abrir la ficha.</span>}>
      │ Financiación vigente
    </Explain></p>
    <dl className="transport-budget-costs">
      <div><dt>Coste anual vigente</dt><dd><Explain title="Coste vigente" content={<span className="tooltip-copy">Doce mensualidades a precios y necesidades actuales.</span>}>{transportMoney(before.planned * 12)}</Explain></dd></div>
      <div><dt>Coste anual propuesto</dt><dd><Explain title="Coste de la asignación propuesta" content={<span className="tooltip-copy">Plan anual de esta partida. La capacidad estimada permite ejecutar {transportMoney(after.executable * 12)} al ritmo actual.</span>}>{transportMoney(after.planned * 12)}</Explain></dd></div>
      <div><dt>Variación</dt><dd data-tone={change > 0 ? 'problem' : change < 0 ? 'opportunity' : undefined}>
        <Explain title="Variación monetaria" content={<span className="tooltip-copy">Diferencia entre ambas asignaciones. Cambio ejecutable estimado de {transportMoney(executable)} por año con plantilla, suministros y capacidad actuales.</span>}>
          {change > 0 ? '+' : ''}{transportMoney(change)}
        </Explain>
      </dd></div>
    </dl>
    {obligation !== undefined && <p className="transport-caption">
      <Explain title="Obligación legal vigente" content={<span className="tooltip-copy">Importe protegido que resulta de la ley vigente y se registra en una línea distinta del libro de Hacienda.</span>}>
        Obligación legal · {transportMoney(obligation * 12)} al año
      </Explain>
    </p>}
    <LawConsequences title="Consecuencias previstas" items={[effect, repercussions]} />
    {delivery < .90 && <p className="transport-caption">La gestión, la plantilla o los suministros reducen el margen de ejecución.</p>}
    {!allowed && <p>La asignación requiere autorización del Ejecutivo.</p>}
  </TreasuryDialog>;
}

export function TransportBudget({ state, plan, update, initialArea }: { state: GameState; plan: TransportBudgetPlan; update?: FinanceUpdate; initialArea?: TransportArea }) {
  const [area, setArea] = useState<TransportArea | undefined>(initialArea);
  return <section className="transport-section">
    <div className="treasury-section-head"><h3>Asignaciones por área</h3></div>
    <ul className="transport-ledger-list">
      {plan.lines.map(line => {
        const definition = TRANSPORT_AREAS[line.id];
        return <li key={line.id}>
          <div><strong>{definition.name}</strong><small>{definition.scope}</small></div>
          <Explain title="Asignación anual de gestión" content={<span className="tooltip-copy">Asignación de la cartera a precios y necesidades actuales. Ejecución estimada de {transportMoney(line.executable * 12)} al año con capacidad y suministros actuales.</span>}>
            <b>{transportMoney(line.planned * 12)}</b><small>{budgetLevelLabel(line.level)}</small>
          </Explain>
          <button type="button" className="treasury-action" aria-label={'Ajustar ' + definition.name} aria-haspopup="dialog" onClick={() => setArea(line.id)}>Ajustar</button>
        </li>;
      })}
    </ul>
    <details className="treasury-detail"><summary>Obligaciones y conservación protegida</summary>
      <ul className="transport-fixed-lines">{Object.entries(plan.minimum).map(([name, value]) => <li key={name}>
        <span>{name}</span><Explain title={name} content={<span className="tooltip-copy">Plan mensual de gasto de Transporte en Hacienda, anualizado a precios de campaña.</span>}>
          {transportMoney(value * 12)}
        </Explain>
      </li>)}</ul>
    </details>
    {area && transportAreas.includes(area) && <BudgetDecision key={area} state={state} area={area} update={update} close={() => setArea(undefined)} />}
  </section>;
}
