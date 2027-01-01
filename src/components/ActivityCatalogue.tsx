import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Factory, Search } from 'lucide-react';
import { economyBalancePeriod } from '../game/concepts';
import { activityCatalogue } from '../game/economy/activityReadings';
import { SECTOR_LABELS } from '../game/economy/activities';
import { count } from '../game/economy/labor';
import { normalizeSearchText } from '../game/regions';
import type { GameState, NewsReference } from '../game/types';
import { ActivityIcon } from './EconomicActivityIcons';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import './economicActivities.css';

type Order = 'value' | 'work' | 'name';

export function ActivityCatalogue({ state, onBack, onReference, initialSector, backLabel = 'Volver a Producción y comercio' }: {
  state: GameState; onBack?: () => void; onReference: (reference: NewsReference) => void;
  initialSector?: import('../game/economy/types').EconomicSector; backLabel?: string;
}) {
  const [query, search] = useState('');
  const [sector, chooseSector] = useState<string>(initialSector ?? '');
  const [order, chooseOrder] = useState<Order>('value');
  const rows = useMemo(() => activityCatalogue(state), [state.territorialEconomy]);
  const period = economyBalancePeriod(state.territorialEconomy?.history.monthly.at(-1)?.date);
  const term = normalizeSearchText(query.trim());
  const visible = rows.filter(({ definition }) => (!sector || sector === definition.sector)
    && normalizeSearchText(definition.name).includes(term)).sort((a, b) => {
    const name = a.definition.name.localeCompare(b.definition.name, 'es');
    if (order === 'work') return count(b.figures?.employed ?? []) - count(a.figures?.employed ?? []) || name;
    return order === 'value' ? (b.figures?.valueAdded ?? 0) - (a.figures?.valueAdded ?? 0) || name : name;
  });
  return <section className="trade-catalogue activity-catalogue" aria-label="Actividades económicas">
    {onBack && <button className="trade-link trade-return" type="button" onClick={onBack}>
      <ArrowLeft size={16} aria-hidden="true" /> {backLabel}
    </button>}
    {!initialSector && <header className="trade-heading"><Factory size={28} aria-hidden="true" />
      <div><h2>Actividades económicas</h2><p>{period}</p></div>
    </header>}
    <div className="activity-catalogue-tools">
      <label><Search size={16} aria-hidden="true" /> Buscar actividad
        <input className="civic-select" type="search" value={query} onChange={event => search(event.currentTarget.value)} placeholder="Nombre de la actividad" />
      </label>
      {!initialSector && <label>Sector<select className="civic-select" value={sector} onChange={event => chooseSector(event.currentTarget.value)}>
        <option value="">Todos los sectores</option>
        {Object.entries(SECTOR_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>}
      <label>Ordenación<select className="civic-select" value={order} onChange={event => chooseOrder(event.currentTarget.value as Order)}>
        <option value="value">Mayor valor añadido</option><option value="work">Mayor empleo</option><option value="name">Orden alfabético</option>
      </select></label>
    </div>
    {visible.length ? <ul className="trade-catalogue-list activity-catalogue-list">{visible.map(({ definition, figures }) => {
      const employment = count(figures?.employed ?? []);
      return <li key={definition.id}>
        <button type="button" aria-haspopup="dialog" onClick={() => onReference({ kind: 'economic-activity', id: definition.id })}>
          <ActivityIcon definition={definition} />
          <span><strong>{definition.name}</strong><small>{SECTOR_LABELS[definition.sector]}</small></span>
          {figures && (figures.valueAdded > 0 || employment > 0) ? <span className="trade-catalogue-value">
            <Explain title="Valor añadido a ritmo anual" focusable={false} content={`${period}. Valor generado por esta actividad después de descontar los bienes y servicios que utiliza para producir. Se expresa en millones de USD a precios de referencia.`}>
              {quantity(figures.valueAdded * 1_000, 1)} M USD
            </Explain>
            <small>{quantity(employment, 0)} ocupados</small>
          </span> : <small className="trade-catalogue-value">Sin producción nacional</small>}
          <ArrowRight size={16} aria-hidden="true" />
        </button>
      </li>;
    })}</ul> : <p role="status">No hay actividades que coincidan con esta búsqueda.</p>}
  </section>;
}
