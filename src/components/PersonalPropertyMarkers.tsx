import { useState } from 'react';
import { X } from 'lucide-react';
import type { PersonalPropertyMarker } from '../game/estate/types';
import { PROPERTY_ICONS } from './propertyIcons';
import './personalAccount.css';

type Marker = PersonalPropertyMarker & { x: number; y: number };

export function PersonalPropertyMarkers({ groups, viewport, onSelect }: {
  groups: Marker[][]; viewport: { w: number; h: number }; onSelect: (id: string) => void;
}) {
  const [opened, setOpened] = useState<string>();
  const group = groups.find(rows => rows[0].id === opened && rows.length > 1);
  return <div className="personal-map-markers" aria-label="Propiedades personales en el mapa">
    {groups.map(rows => {
      const marker = rows[0];
      const Icon = PROPERTY_ICONS[marker.category];
      const label = rows.length > 1 ? `${rows.length} propiedades personales` : marker.name;
      return <button type="button" className="physical-map-marker property-map-marker" data-map-ui="true" data-testid="property-marker"
        data-category={rows.length > 1 ? undefined : marker.category} aria-label={label} title={label} key={marker.id}
        aria-expanded={rows.length > 1 ? opened === marker.id : undefined} style={{ left: marker.x, top: marker.y }}
        onPointerDown={event => event.stopPropagation()} onClick={event => {
          event.stopPropagation();
          if (rows.length === 1) { setOpened(undefined); onSelect(marker.id); }
          else setOpened(opened === marker.id ? undefined : marker.id);
        }}>{rows.length === 1 ? <Icon size={15} aria-hidden="true" /> : rows.length}</button>;
    })}
    {group && <div className="physical-marker-popover atlas-scroll" data-map-ui="true"
      style={{ left: Math.max(8, Math.min(viewport.w - 249, group[0].x + 14)), top: Math.max(55, Math.min(viewport.h - 235, group[0].y + 13)) }}
      onPointerDown={event => event.stopPropagation()}>
      <div className="personal-section-heading"><strong>Propiedades personales</strong>
        <button type="button" className="map-control p-1" aria-label="Cerrar agrupación de propiedades" onClick={() => setOpened(undefined)}><X size={14} /></button>
      </div>
      {group.map(row => {
        const Icon = PROPERTY_ICONS[row.category];
        return <button key={row.id} type="button" className="civic-link personal-inline property-map-choice"
          onClick={() => { setOpened(undefined); onSelect(row.id); }}><Icon size={14} aria-hidden="true" />{row.name}</button>;
      })}
    </div>}
  </div>;
}
