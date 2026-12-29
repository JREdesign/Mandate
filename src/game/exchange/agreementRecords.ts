import { addMonths } from '../calendar';
import type { InternationalTerms } from '../diplomacy/agreements';
import type { GameState, NewsReference } from '../types';
import type { Agreement } from './types';

export function openTradeAgreement(agreement: Agreement, date: string) {
  return agreement.accepted && !agreement.cancelled && date < agreement.end;
}

/** Reclaim records after the monthly settlement and after news, messages and negotiations have been retained. */
export function retainExchangeAgreements(state: GameState) {
  const { currentDate: date, exchange, civic } = state;
  if (!exchange || !date.endsWith('-01') || !exchange.agreements.length) return exchange;

  const necessary = new Set<string>();
  const remember = (refs?: readonly NewsReference[]) => {
    for (const ref of refs ?? []) if (ref.kind === 'trade-agreement') necessary.add(ref.id);
  };
  const rememberTerm = (term?: InternationalTerms) => {
    if (term?.act === 'terminacion') necessary.add(term.agreementId);
    if (term && 'replaces' in term && term.replaces) necessary.add(term.replaces);
  };
  for (const news of state.newsFeed) {
    remember(news.references);
    remember(news.editorial?.context);
  }
  for (const item of [...civic.messages, ...civic.pendingRepercussions, ...state.initiatives?.entries ?? []]) remember(item.references);
  for (const item of civic.pendingRepercussions) {
    remember(item.coverage?.editorial?.context);
    for (const relationship of item.relationships ?? []) if (relationship.reference) remember([relationship.reference]);
  }
  for (const event of state.agenda) {
    rememberTerm(event.meeting?.foreignOffer);
    for (const turn of event.meeting?.session?.turns ?? []) remember(turn.references);
  }
  for (const row of civic.interlocution?.negotiations ?? []) {
    for (const signed of row.agreements) remember(signed.references);
    for (const terms of [row.terms, row.counter?.terms, row.counter?.previous]) {
      if (!terms) continue;
      for (const term of [...terms.offered, ...terms.requested]) if (term.kind === 'international') rememberTerm(term);
    }
  }

  for (const agreement of exchange.agreements) {
    if (agreement.inherited || openTradeAgreement(agreement, date)
      || (agreement.cancelled ?? agreement.end) === date
      || !agreement.accepted && addMonths(agreement.announced, 3) > date) necessary.add(agreement.id);
  }
  // Keep the immediate predecessor of a live or directly referenced agreement.
  for (const agreement of exchange.agreements.filter(deal => necessary.has(deal.id))) {
    if (agreement.replaces) necessary.add(agreement.replaces);
  }
  const agreements = exchange.agreements.filter(agreement => necessary.has(agreement.id));
  if (agreements.length === exchange.agreements.length) return exchange;
  const last = { ...exchange.last };
  for (const agreement of exchange.agreements) {
    if (!necessary.has(agreement.id)) delete last[`${agreement.id}/balance-economico`];
  }
  return { ...exchange, agreements, last };
}
