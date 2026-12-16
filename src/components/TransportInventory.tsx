import { useMemo, useState } from 'react';
import { yearAtClose } from '../game/statisticalHistory';
import { TRANSPORT_INVENTORIES } from '../game/transport/catalog';
import { strategicInventory } from '../game/transport/inventory';
import type { TransportInventoryState } from '../game/transport/inventory';
import { inventoryCutRows } from '../game/transport/services';
import { TRANSPORT_CATALOG } from '../game/transportInfrastructure';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import './transportPortfolio.css';

export function TransportInventory({ state, regionId }: { state: TransportInventoryState & Pick<GameState, 'transport'>; regionId?: string }) {
  const [cut, setCut] = useState('');
  const rows = useMemo(() => inventoryCutRows(state, regionId),
    [state.construction?.projects, state.territorialEconomy?.history.initial, state.transport?.annual, state.playerNationId, regionId]);
  const history = state.transport?.annual ?? [];
  const selected = history.find(record => record.date === cut);
  const strategic = !regionId ? selected?.strategic ?? strategicInventory(state) : [];
  return <div className="transport-inventory">
    {history.length > 0 && <label>Inventario <select value={selected?.date ?? ''} onChange={event => setCut(event.currentTarget.value)}>
      <option value="">Actual</option>{[...history].reverse().map(year => <option key={year.date} value={year.date}>Cierre de {yearAtClose(year)}</option>)}
    </select></label>}
    <dl>{rows.map(row => {
      const { name, unit } = TRANSPORT_INVENTORIES[row.id];
      const value = selected ? row.annual.find(record => record.date === selected.date)?.amount ?? 0 : row.current;
      return <div key={row.id}><dt>{name}</dt><dd><Explain title={name} content={<>
        <span className="tooltip-copy">{selected ? 'Cierre del ejercicio ' + yearAtClose(selected) : 'Inventario actual de juego'}.</span>
        <span className="treasury-tooltip-row">Apertura estimada <b>{quantity(row.opening, 0)} {unit}</b></span>
        <span className="treasury-tooltip-row">Ampliaciones entregadas <b>{quantity(value - row.opening, 0)} {unit}</b></span>
      </>}>{quantity(value, 0)} {unit}</Explain></dd></div>;
    })}</dl>
    {strategic.length > 0 && <><h4>Infraestructura estratégica</h4>
      <dl>{strategic.map(({ kind, reference, initial, modelled, national }) => {
        const definition = TRANSPORT_CATALOG[kind], unit = definition.line ? 'km' : 'unidades';
        return <div key={kind}><dt>{definition.name}</dt><dd><Explain title={definition.name + ' · red nacional'} content={<>
          <span className="tooltip-copy">Estimación nacional de apertura más los cambios de la red representada. El atlas muestra una selección.</span>
          <span className="treasury-tooltip-row">Apertura estimada <b>{quantity(reference, 1)} {unit}</b></span>
          <span className="treasury-tooltip-row">Variación en el mapa <b>{quantity(modelled - initial, 1)} {unit}</b></span>
          <span className="treasury-tooltip-row">Representado en el mapa <b>{quantity(modelled, 1)} {unit}</b></span>
        </>}>{quantity(national, 1)} {unit}</Explain></dd></div>;
      })}</dl>
    </>}
  </div>;
}
