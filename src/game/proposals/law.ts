import type { ProposalElement, ProposalSide, ProposalTerms } from './model';

const assets = (item: ProposalElement) => item.kind === 'money' || item.kind === 'asset';
const official = (item: ProposalElement) => item.kind === 'appointment' || item.kind === 'parliament' || item.kind === 'initiative'
  || item.kind === 'commitment' || item.kind === 'public-support' || item.kind === 'mobilization' || item.kind === 'international';
const pressure = (item: ProposalElement): item is Extract<ProposalElement, { kind: 'secret' }> => item.kind === 'secret' && item.use === 'pressure';
const actionable = (item: ProposalElement) => item.kind !== 'ideology' && !pressure(item);

export type ProposalLaw = {
  kind: 'soborno' | 'coaccion';
  severity: 'moderada' | 'grave';
  bribe: boolean;
  threats: { side: ProposalSide; factId: string }[];
  warning: string;
};

export function pressureWithoutDemand(terms: ProposalTerms) {
  return terms.offered.some(pressure) && !terms.requested.some(actionable) || terms.requested.some(pressure) && !terms.offered.some(actionable);
}

/** Review the purpose of the whole deal, including the price paid for the other party's official act. */
export function evaluateProposalLaw({ offered, requested }: ProposalTerms): ProposalLaw | undefined {
  const threats: ProposalLaw['threats'] = [
    ...offered.filter(pressure).map(term => ({ side: 'offered' as const, factId: term.factId })),
    ...requested.filter(pressure).map(term => ({ side: 'requested' as const, factId: term.factId })),
  ];
  const corruptPrice = offered.some(assets) && requested.some(official) || requested.some(assets) && offered.some(official);
  if (!corruptPrice && !threats.length) return undefined;
  const serious = offered.some(item => item.kind === 'appointment' || item.kind === 'parliament')
    || requested.some(item => item.kind === 'appointment' || item.kind === 'parliament');
  return { kind: threats.length ? 'coaccion' : 'soborno', severity: serious || threats.length > 1 || corruptPrice && !!threats.length ? 'grave' : 'moderada', threats, bribe: corruptPrice,
    warning: threats.length && corruptPrice ? 'Es ilegal pagar por una actuación del cargo de la otra parte o amenazarla con publicar información reservada para conseguirla.'
      : threats.length ? 'Es ilegal amenazar con publicar información reservada para conseguir una actuación a cambio.'
        : 'Es ilegal ofrecer o pedir dinero o bienes personales a cambio de una actuación relacionada con el cargo o la representación política.' };
}

export function lawForParticipant(law: ProposalLaw | undefined, side: ProposalSide): ProposalLaw | undefined {
  if (!law) return;
  const threats = law.threats.filter(term => term.side === side);
  return threats.length || law.bribe ? { ...law, threats, kind: threats.length ? 'coaccion' : 'soborno' } : undefined;
}
