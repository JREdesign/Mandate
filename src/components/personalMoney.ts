const wholeDollars = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const displayDollars = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const relative = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, signDisplay: 'exceptZero', style: 'percent' });

export const wholeUSD = (amount: number) => wholeDollars.format(amount) + ' USD';
export const signedUSD = (amount: number) => amount < 0 ? '−' + wholeUSD(-amount) : (amount > 0 ? '+' : '') + wholeUSD(amount);
export const monthlyUSD = (annualUSD: number) => displayDollars.format(annualUSD / 12) + ' USD';
export const signedPercentage = (share: number) => relative.format(share);
