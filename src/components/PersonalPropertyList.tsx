import { useState } from 'react';
import { ArrowUpRight, House, MapPin, Tag } from 'lucide-react';
import { PROPERTY_CATEGORIES, PROPERTY_CATEGORY_IDS, propertyType, type PropertyCategory } from '../game/estate/catalog';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import { wholeUSD } from './personalMoney';
import { PROPERTY_ICONS } from './propertyIcons';

export function PersonalPropertyList({ state, onOpen }: { state: GameState; onOpen: (id: string) => void }) {
  const [view, setView] = useState<'inventory' | 'market'>('inventory');
  const [category, setCategory] = useState<PropertyCategory>();
  const market = view === 'market';
  const list = market ? state.personalFinances?.market.offers ?? [] :
    state.personalFinances?.properties.filter(row => row.ownerId === state.constitution.playerPersonId) ?? [];
  const visible = category ? list.filter(row => propertyType(row.typeId).category === category) : list;
  return <section className="personal-properties" aria-label="Propiedades personales">
    <div className="personal-property-views" aria-label="Procedencia de las propiedades">
      <button type="button" className="civic-action" aria-pressed={!market} onClick={() => setView('inventory')}><House size={16} aria-hidden="true" /> Mis propiedades</button>
      <button type="button" className="civic-action" aria-pressed={market} onClick={() => setView('market')}><Tag size={16} aria-hidden="true" /> Mercado de propiedades</button>
    </div>
    <div className="personal-property-filters" aria-label="Filtrar por categoría">
      <button type="button" aria-pressed={!category} onClick={() => setCategory(undefined)}>Todas</button>
      {PROPERTY_CATEGORY_IDS.map(id => {
        const Icon = PROPERTY_ICONS[id];
        return <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}>
          <Icon size={15} aria-hidden="true" />{PROPERTY_CATEGORIES[id].label}
        </button>;
      })}
    </div>
    {visible.length ? <ul className="personal-property-grid">{visible.map(row => {
      const info = propertyType(row.typeId);
      const Icon = PROPERTY_ICONS[info.category];
      const offer = 'slot' in row;
      return <li key={row.id}><button type="button" className="personal-property-card" aria-haspopup="dialog"
        aria-label={`Abrir ${row.name} · ${row.location.name}`} onClick={() => onOpen(row.id)}>
        <span className="property-emblem" data-category={info.category}><Icon size={23} strokeWidth={1.6} aria-hidden="true" /></span>
        <span className="property-brief"><strong>{row.name}</strong><small><MapPin size={11} aria-hidden="true" />{row.location.name}</small>
          <Explain title={offer ? 'Precio de adquisición' : 'Valoración actual'} focusable={false} content={<span className="tooltip-copy">
            {offer ? 'Importe que saldría de tu cuenta personal si compras esta propiedad. La ficha detalla el precio.' :
              'Valor estimado del bien según la última revisión. En la ficha también puedes consultar cuánto recibirías si lo vendes ahora.'}
          </span>}><span className="property-brief-price">{wholeUSD(offer ? row.priceUSD : row.valueUSD)}</span></Explain>
        </span>
        <ArrowUpRight size={15} aria-hidden="true" />
      </button></li>;
    })}</ul> : <p className="personal-property-empty">{market ? 'No hay ofertas en esta categoría. Pueden aparecer nuevas en la próxima revisión trimestral.'
      : 'Todavía no tienes propiedades en esta categoría.'}</p>}
  </section>;
}
