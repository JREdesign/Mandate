import { formatSpanishNumber } from '../game/concepts';

const relative = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, signDisplay: 'exceptZero', style: 'percent' });

export const wholeUSD = (amount: number) => formatSpanishNumber(amount, 0) + ' USD';
export const signedUSD = (amount: number) => amount < 0 ? '−' + wholeUSD(-amount) : (amount > 0 ? '+' : '') + wholeUSD(amount);
export const monthlyUSD = (annualUSD: number) => formatSpanishNumber(annualUSD / 12, 2) + ' USD';
export const signedPercentage = (share: number) => relative.format(share);
