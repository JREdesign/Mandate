import { formatPct } from '../game/nationState';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';

export function MarketPriceIndex({ index, baseYear, period, focusable = true }: {
  index: number; baseYear?: string; period?: string; focusable?: boolean;
}) {
  const reference = baseYear ?? 'la referencia inicial';
  const difference = Number((index - 100).toFixed(1));
  return <Explain title="Índice de precios" focusable={focusable} content={`${period ? period + '. ' : ''}El valor 100 corresponde al precio de referencia del escenario. El porcentaje indica cuánto se aparta de ese precio. La variación mensual o anual compara cierres de campaña.`}>
    <span className="market-price-index"><strong>{formatPct(difference, 1, true)} respecto a {reference}</strong>
      <small>Índice de precios {quantity(index, 1)} · Base 100</small></span>
  </Explain>;
}
