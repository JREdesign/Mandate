import { useId, useState, type FocusEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import { LAW_BY_ID } from '../game/civicData';
import { fiscalMonthLabel, isInheritedFinance } from '../game/finance/history';
import type { FinanceReportPeriod } from '../game/finance/types';
import { MINISTRIES } from '../game/ministries';

const dollars = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
export const exactUsd = (amount: number) => `${dollars.format(amount * 1e9)} USD`;
export const fiscalShare = (amount: number, total: number) => total > 0 ? amount / total * 100 : 0;
export const ministryName = (id: string) => MINISTRIES.find(ministry => ministry.id === id)?.name ?? 'Otras carteras';
const shortIncomeNames: Record<string, string> = { irpf: 'IRPF', iva: 'IVA', arancel: 'Aranceles' };
export const incomeName = (id: string) => shortIncomeNames[id] ?? LAW_BY_ID[id]?.title ?? id;

export type FiscalScope = 'month' | 'year' | 'closed' | 'current';

export function fiscalScope(period: FinanceReportPeriod, scope: FiscalScope, today?: string) {
  const month = fiscalMonthLabel(period.date);
  const inherited = isInheritedFinance(period);
  const closings = `${period.months} ${period.months === 1 ? 'cierre mensual' : 'cierres mensuales'}`;
  const origin = inherited
    ? scope === 'month' ? 'Referencia heredada. Este mes se estima a partir de las cuentas anuales de apertura y su perfil estacional.'
      : 'Referencia heredada del escenario. Las cifras se ajustan a la apertura y el reparto por cartera y por figura es estimado.'
    : scope === 'current' ? 'Registro de campaña. Incluye los cierres del año y lo ya registrado en el mes en curso.'
      : scope === 'month' ? 'Cierre mensual de campaña.' : 'Suma de los cierres de campaña del periodo.';

  switch (scope) {
    case 'month': return { label: month, origin, inherited };
    case 'year': return { label: `${period.date.slice(0, 4)}${period.months < 12 ? ` · ${closings}` : ''}`, origin, inherited };
    case 'closed': return { label: period.months === 1 ? month : `${closings} hasta ${month.toLowerCase()}`, origin, inherited };
    case 'current': return { label: `Ejercicio en curso · al ${formatCalendarDateShort(today ?? period.date)}`, origin, inherited };
  }
}

/** A transient explanation is independent of the persistent selection of a slice or period. */
export function useChartInspection() {
  const tooltipId = useId();
  type Anchor = { id: string; anchor: Element };
  const [hover, setHover] = useState<Anchor>();
  const [focus, setFocus] = useState<Anchor>();
  const detail = hover ?? focus;
  const pointer = (id: string) => ({
    'aria-describedby': detail?.id === id ? tooltipId : undefined,
    onPointerEnter: (event: PointerEvent<Element>) => setHover({ id, anchor: event.currentTarget }),
    onPointerLeave: () => setHover(undefined),
    onFocus: (event: FocusEvent<Element>) => {
      if (event.currentTarget.matches(':focus-visible')) setFocus({ id, anchor: event.currentTarget });
    },
    onBlur: () => setFocus(undefined),
    onKeyDown: (event: KeyboardEvent<Element>) => {
      if (event.key === 'Escape' && detail) {
        event.stopPropagation();
        setHover(undefined);
        setFocus(undefined);
      }
    },
  });
  return { detail, tooltipId, pointer };
}

export function activateChartMark(event: KeyboardEvent<SVGElement>, select: () => void) {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  event.stopPropagation();
  select();
}
