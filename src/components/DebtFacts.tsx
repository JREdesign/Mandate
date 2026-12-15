import type { ReactNode } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import type { Debt } from '../game/finance/types';
import { Explain } from './Explain';
import { quantity, usd } from './IndicatorCharts';
import { exactUsd } from './treasuryFigures';

const origin: Record<Debt['origin'], string> = {
  heredada: 'Deuda heredada', emisión: 'Préstamo del Tesoro', refinanciación: 'Préstamo refinanciado',
  asistencia: 'Préstamo de asistencia', automática: 'Préstamo automático',
};

export const debtTitle = (debt: Debt) => origin[debt.origin];
export const debtDate = (date: string) => formatCalendarDateShort(date);
export const annualRate = (rate: number) => `${quantity(rate, 2)} % anual`;
export const signedNumber = (value: number, precision = 2) => `${value > 0 ? '+' : ''}${quantity(value, precision)}`;

export function DebtValue({ label, children, detail }: { label: string; children: ReactNode; detail: ReactNode }) {
  return <div className="debt-value">
    <dt>{label}</dt>
    <dd><Explain title={label} content={<span className="tooltip-copy">{detail}</span>}>{children}</Explain></dd>
  </div>;
}

export function DebtMoney({ label, amount, description }: { label: string; amount: number; description: string }) {
  return <DebtValue label={label} detail={<>{exactUsd(amount)}. {description}</>}>{usd(amount)}</DebtValue>;
}
