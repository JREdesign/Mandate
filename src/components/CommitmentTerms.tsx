import { useContext, useMemo } from 'react';
import { ArrowRight, ArrowUpRight, CircleHelp } from 'lucide-react';
import { MAX_LEVEL, OPENING_LEVEL, levelFactor } from '../game/budgetLevels';
import { actionCategory, commitmentAction, commitmentDestination } from '../game/commitmentActions';
import { quoteCommitmentBudget } from '../game/commitmentBudget';
import { minimumCommitmentPayment, type CommitmentCondition } from '../game/commitments';
import { getMinistryTitle } from '../game/ministries';
import type { GameState } from '../game/types';
import { CommitmentNavigation } from './commitmentNavigation';
import { money } from './ConstructionEstimate';
import { Explain } from './Explain';
import './commitmentTerms.css';

export function CommitmentLink({ state, condition, confirmation }: {
  state: GameState; condition: CommitmentCondition; confirmation?: boolean;
}) {
  const open = useContext(CommitmentNavigation);
  if (!open) return null;
  const target = commitmentDestination(state, condition);
  if (condition.kind === 'payment') return null;
  if (!target) return <small className="commitment-note">{condition.kind === 'bill'
    ? 'El expediente original ya no está disponible.' : 'La partida no está disponible para su ajuste.'}</small>;
  const label = target.kind === 'bill' ? 'Abrir expediente' : confirmation ? 'Ir a Presupuestos' : 'Ir a partida';
  return <button className="civic-action commitment-link" type="button" aria-haspopup="dialog" onClick={() => open(target)}>
    {label} <ArrowUpRight size={14} aria-hidden="true" />
  </button>;
}

export function CommitmentTerms({ state, condition, agreed = false, topic, expandedHelp = false }: {
  state: GameState; condition: CommitmentCondition; agreed?: boolean; topic?: string; expandedHelp?: boolean;
}) {
  const quote = useMemo(() => condition.kind === 'allocation' ? quoteCommitmentBudget(state, condition) : undefined, [state, condition]);
  if (condition.kind === 'payment') {
    const payer = state.civic.contacts.find(person => person.id === condition.fromId)?.name ?? 'La persona que se comprometió';
    const recipient = state.civic.contacts.find(person => person.id === condition.toId)?.name ?? 'la otra parte';
    const amount = `${condition.amountUSD.toLocaleString('es-ES')} USD`;
    return <div className="commitment-term"><span>{`${payer} ${agreed ? 'se comprometió a pagar' : 'pagaría'} ${amount} a ${recipient}.`}</span>
      <Explain title="Cómo se acredita el pago" content="El dinero se descuenta de una cuenta personal y se abona en la otra. Se necesita dinero disponible en el momento del pago.">
        <CircleHelp size={15} aria-label="Cómo se acredita el pago" />
      </Explain>
    </div>;
  }
  if (condition.kind === 'bill') return <div className="commitment-term">
    <span>{agreed ? 'Se acordó aprobar este expediente' : 'Se propone aprobar este expediente'}</span>
    <Explain title="Cómo cumplir este compromiso" content={<span className="tooltip-copy">
      Debe aprobarse el expediente concreto que figura en el acuerdo dentro del plazo. Si se rechaza o se retira, el compromiso se considera incumplido.
    </span>}><CircleHelp size={15} aria-hidden="true" /></Explain>
  </div>;

  const { threshold, baseline, ministryId } = condition;
  const current = quote?.before.level;
  const steps = baseline === undefined ? undefined : threshold - baseline;
  const change = quote?.annualChange;
  const number = (amount: number) => `${amount > 0 ? '+' : ''}${amount}`;
  const referenceShare = (level: number) => Math.round(levelFactor(level) * 100);
  const minimum = Math.round(minimumCommitmentPayment(threshold) * 100);
  return <div className="commitment-budget">
    <div className="commitment-budget-levels">
      <dl><dt>Asignación actual</dt>
        <dd>{current === undefined ? '—' : `Nivel ${current}/${MAX_LEVEL}`}</dd>
        {quote && <dd className="commitment-money">{money(quote.before.planned * 12)} al año</dd>}
      </dl>
      <ArrowRight size={15} aria-hidden="true" />
      <dl><dt>{agreed ? 'Mínimo acordado' : 'Propuesta'}</dt>
        <dd>Nivel {threshold}/{MAX_LEVEL}</dd>
        {quote && <dd className="commitment-money">{money(quote.after.planned * 12)} al año, estimados</dd>}
      </dl>
    </div>
    <div className="commitment-term">
      <span>{steps === undefined ? 'El registro solo conserva el nivel solicitado' : baseline !== current
        ? `Nivel ${baseline} → ${threshold} (${number(steps)})` : `${number(steps)} niveles`}
      {change !== undefined && ` · ${change > 0 ? '+' : ''}${money(change)} al año, estimados`}</span>
      <Explain title="Cómo cumplir este compromiso" content={<>
        {topic && <span className="tooltip-copy">{topic}</span>}
        <span className="tooltip-copy">En {getMinistryTitle(ministryId)}, abre Presupuestos y fija al menos el nivel {threshold}.
          Para cumplir el acuerdo, Hacienda debe registrar antes del vencimiento un balance mensual con ese nivel o uno superior y pagar al menos el {minimum} % de la dotación ordinaria.
          Si todavía falta parte del pago, el compromiso queda pendiente hasta el siguiente balance o hasta que venza el plazo.</span>
        {quote && <span className="tooltip-copy">La dotación ordinaria de nivel {OPENING_LEVEL} equivale a {money(quote.before.base * 12)} al año a los precios y necesidades actuales.
          El presupuesto vigente es el {referenceShare(quote.before.level)} % de esa asignación y el nivel acordado representa el {referenceShare(threshold)} %.
          La diferencia compara ambas asignaciones anuales. El importe futuro es estimado y el pago efectivo depende del cierre de Hacienda.</span>}
      </>}><span className="commitment-help"><CircleHelp size={15} aria-hidden="true" />
        {expandedHelp && 'Cómo cumplir este compromiso'}</span></Explain>
    </div>
  </div>;
}

export function CommitmentHeading({ state, condition, fallback }: {
  state: GameState; condition: CommitmentCondition; fallback: string;
}) {
  const action = commitmentAction(state, condition);
  return <><small className="commitment-note">{actionCategory(action.category, action.ministryId)}</small>
    <strong>{action.title ?? fallback}</strong></>;
}
