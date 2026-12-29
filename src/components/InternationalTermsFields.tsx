import { useState } from 'react';
import { addMonths, formatCalendarDateLong } from '../game/calendar';
import { formatSpanishMonthLong } from '../game/concepts';
import { contractBenchmark, productUnit, type InternationalTerms } from '../game/diplomacy/agreements';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';

const fieldValue = (number: number) => Number.isFinite(number) ? number : '';
const energyUnits = { MWh: 1, GWh: 1_000, TWh: 1_000_000 } as const;
type EnergyUnit = keyof typeof energyUnits;

export function InternationalTermsFields({ state, item, onChange }: {
  state: GameState; item: InternationalTerms; onChange: (item: InternationalTerms) => void;
}) {
  const [energyUnit, setEnergyUnit] = useState<EnergyUnit>(() => item.act === 'suministro' && item.delivery.quantity >= 1e6 ? 'TWh'
    : item.act === 'suministro' && item.delivery.quantity >= 1e3 ? 'GWh' : 'MWh');
  if (item.act !== 'suministro') {
    if (!('months' in item)) return null;
    return <div className="proposal-picker-fields"><label>Duración del acuerdo (meses)
      <input className="civic-select" type="number" min={12} max={120} step={1} value={fieldValue(item.months)}
        onChange={event => onChange({ ...item, months: event.currentTarget.valueAsNumber })} />
    </label></div>;
  }
  const { delivery, product, partner } = item;
  const unit = productUnit(product);
  const scale = unit === 'MWh' ? energyUnits[energyUnit] : 1;
  const displayUnit = unit === 'MWh' ? energyUnit : unit;
  const benchmark = contractBenchmark(state, product, delivery.direction);
  const domestic = state.nations[state.playerNationId].name;
  const foreign = state.nations[partner].name;
  const importing = delivery.direction === 'importacion';
  const start = addMonths(state.currentDate.slice(0, 7) + '-01', delivery.startsIn ?? 1);
  const expiry = Number.isInteger(delivery.months) && delivery.months > 0 && delivery.months <= 60 ? addMonths(start, delivery.months) : undefined;
  const total = delivery.quantity * (delivery.price.mode === 'fijo' ? delivery.price.usd : benchmark) * delivery.months * (unit ? .000001 : 1);
  const change = (patch: Partial<typeof delivery>) => onChange({ ...item, delivery: { ...delivery, ...patch } });
  return <>
    <p className="international-flow">{importing ? foreign : domestic} entrega cada mes a {importing ? domestic : foreign}.</p>
    <div className="international-supply-fields">
      <label>Cantidad mensual ({displayUnit ?? 'M USD a precios de referencia'})
        <input className="civic-select" type="number" min={0} step="any" value={fieldValue(Number((delivery.quantity / scale).toPrecision(14)))}
          onChange={event => change({ quantity: event.currentTarget.valueAsNumber * scale })} />
      </label>
      {unit === 'MWh' && <label>Unidad de cantidad
        <select className="civic-select" value={energyUnit} onChange={event => setEnergyUnit(event.currentTarget.value as EnergyUnit)}>
          {Object.keys(energyUnits).map(value => <option key={value} value={value}>{value}</option>)}
        </select>
      </label>}
      <label>Modalidad de precio
        <select className="civic-select" value={delivery.price.mode} onChange={event => change({ price: event.currentTarget.value === 'fijo'
          ? { mode: 'fijo', usd: Math.round(benchmark * 100) / 100 } : { mode: 'mercado' } })}>
          <option value="mercado">Precio de mercado del mes</option><option value="fijo">Precio fijo negociado</option>
        </select>
      </label>
      {delivery.price.mode === 'fijo' && <label>{unit ? `Precio fijo (USD por ${unit})` : 'Precio fijo (USD por dólar de referencia)'}
        <input className="civic-select" type="number" min={0} step="any" value={fieldValue(delivery.price.usd)}
          onChange={event => change({ price: { mode: 'fijo', usd: event.currentTarget.valueAsNumber } })} />
      </label>}
      <label>Primer mes de entregas
        <select className="civic-select" value={delivery.startsIn ?? 1}
          onChange={event => change({ startsIn: Number(event.currentTarget.value) as 1 | 2 | 3 })}>
          {([1, 2, 3] as const).map(value => <option key={value} value={value}>{formatSpanishMonthLong(addMonths(state.currentDate.slice(0, 7) + '-01', value))}</option>)}
        </select>
      </label>
      <label>Duración del contrato (meses)
        <input className="civic-select" type="number" min={3} max={60} step={1} value={fieldValue(delivery.months)}
          onChange={event => change({ months: event.currentTarget.valueAsNumber })} />
      </label>
    </div>
    {expiry && Number.isFinite(total) && total > 0 && <p className="international-estimate">
      <Explain title="Valor estimado del contrato" content="La estimación multiplica la cantidad mensual por el precio y la duración. Se expresa antes de portes y aranceles. El valor real depende de las entregas y del precio aplicado cada mes.">
        {quantity(total, 2)} M USD si se entrega todo
      </Explain>{' · '}Vence el {formatCalendarDateLong(expiry).toLocaleLowerCase('es')}.
    </p>}
  </>;
}
