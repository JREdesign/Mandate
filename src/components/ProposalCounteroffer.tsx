import { useLayoutEffect, useRef } from 'react';
import { addMonths } from '../game/calendar';
import { contactRole } from '../game/characters';
import { formatSpanishMonthLong } from '../game/concepts';
import type { Commitment } from '../game/commitments';
import { productUnit } from '../game/diplomacy/agreements';
import { elementGoal, elementTermsKey, isSubstantive, proposalCard, type ProposalContext } from '../game/proposals/catalog';
import type { ProposalElement, ProposalSide, ProposalTerms } from '../game/proposals/model';
import { ContactPortrait } from './ContactPortrait';
import { quantity } from './IndicatorCharts';
import { commodityAmount } from './ResourcePanels';

function offerLines(context: ProposalContext, item: ProposalElement, side: ProposalSide, source?: Commitment) {
  const { title, amount, detail } = proposalCard(context, item, source, side);
  if (item.kind !== 'international' || item.act !== 'suministro') {
    return { title, values: { amount, detail } };
  }
  const { quantity: volume, price, months, startsIn } = item.delivery;
  const unit = productUnit(item.product);
  return { title, values: {
    amount: `${unit ? commodityAmount(volume, unit) : `${quantity(volume, 3)} M USD de referencia`} al mes`,
    price: price.mode === 'mercado' ? 'Precio de mercado del mes' : `${quantity(price.usd, 3)} USD por ${unit ?? 'dólar de referencia'}`,
    duration: `${months} meses`,
    start: `Desde ${formatSpanishMonthLong(addMonths(context.state.currentDate.slice(0, 7) + '-01', startsIn ?? 1))}`,
  } };
}

function compareTerms(original: readonly ProposalElement[], revised: readonly ProposalElement[]) {
  const remaining = new Set(revised.filter(isSubstantive));
  const source = original.filter(isSubstantive);
  const matches = new Map(source.flatMap(before => {
    const same = [...remaining].find(after => elementTermsKey(before) === elementTermsKey(after));
    if (!same) return [];
    remaining.delete(same);
    return [[before, same] as const];
  }));
  const rows = source.map(before => {
    const after = matches.get(before) ?? [...remaining].find(item => elementGoal(before) === elementGoal(item));
    if (after) remaining.delete(after);
    return { before, after };
  });
  return [...rows, ...[...remaining].map(after => ({ before: undefined, after }))];
}

export function ProposalCounteroffer({ context, original, revised, incoming, reply, source }: {
  context: ProposalContext; original: ProposalTerms; revised: ProposalTerms; incoming: boolean; reply: string; source?: Commitment;
}) {
  const { state, person } = context;
  const heading = useRef<HTMLElement>(null);
  useLayoutEffect(() => { heading.current?.scrollIntoView({ block: 'nearest' }); }, [revised]);
  return <section className="proposal-counteroffer" aria-label={incoming ? 'Propuesta recibida' : 'Contraoferta'}>
    <header ref={heading} className="counteroffer-heading">
      <span className="counteroffer-portrait"><ContactPortrait state={state} person={person} /></span>
      <span><strong>{person.name}</strong><small>{contactRole(state.civic, person)}</small></span>
      <b role="status">{incoming ? 'Propuesta recibida' : 'Contraoferta'}</b>
    </header>
    <blockquote>{reply}</blockquote>
    <div className="counteroffer-comparison" data-incoming={incoming}>
      {!incoming && <div className="counteroffer-column-labels"><b>Tu oferta</b><b>Su contraoferta</b></div>}
      {(['offered', 'requested'] as const).map(side => {
        const rows = compareTerms(incoming ? [] : original[side], revised[side]);
        if (!rows.length) return null;
        return <section key={side} aria-label={side === 'offered' ? 'De tu parte' : 'De su parte'}>
          <h4>{side === 'offered' ? 'De tu parte' : 'De su parte'}</h4>
          {rows.map(({ before, after }) => {
            const old = before && offerLines(context, before, side, source);
            const next = after && offerLines(context, after, side, source);
            const changed = !incoming && (!before || !after || elementTermsKey(before) !== elementTermsKey(after));
            const oldValues: Record<string, string | undefined> = old?.values ?? {};
            return <div className="counteroffer-comparison-row" key={elementTermsKey((before ?? after)!)}>
              {!incoming && <div className="counteroffer-condition">
                {old ? <><strong>{old.title}</strong>{Object.entries(old.values).map(([field, value]) => value && <span key={field}>{value}</span>)}</>
                  : <small>Condición nueva</small>}
              </div>}
              <div className="counteroffer-condition" data-changed={changed}>
                {next ? <><strong data-changed={changed && old?.title !== next.title}>{next.title}</strong>
                  {Object.entries(next.values).map(([field, value]) => value &&
                    <span key={field} data-changed={changed && value !== oldValues[field]}>{value}</span>)}</>
                  : <strong data-changed="true">Condición retirada</strong>}
              </div>
            </div>;
          })}
        </section>;
      })}
    </div>
  </section>;
}
