import React, { useMemo, useState } from 'react';
import { Globe, Landmark, Newspaper, X } from 'lucide-react';
import { Nation, SimulatedNewsEvent, WorldEventScope } from '../game/types';
import { formatCalendarDateShort } from '../game/calendar';
import { EVENT_CATEGORY_LABELS } from '../game/simulation';
import { NationFlag } from './NationFlag';

interface NewsChroniclePanelProps {
  events: SimulatedNewsEvent[];
  nations: Record<string, Nation>;
  onClose: () => void;
}

type ScopeFilter = 'todas' | WorldEventScope;

export const NewsChroniclePanel: React.FC<NewsChroniclePanelProps> = ({
  events,
  nations,
  onClose,
}) => {
  const [filter, setFilter] = useState<ScopeFilter>('todas');

  const counts = useMemo(() => {
    let nacional = 0;
    let mundial = 0;
    for (const ev of events) {
      if (ev.scope === 'nacional') nacional += 1;
      else mundial += 1;
    }
    return { todas: events.length, nacional, mundial };
  }, [events]);

  const visibleEvents = useMemo(() => {
    if (filter === 'todas') return events;
    return events.filter((ev) => ev.scope === filter);
  }, [events, filter]);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#020913]/68 p-8 backdrop-blur-[2px]" onPointerDown={onClose}>
    <aside
      role="dialog"
      aria-modal="true"
      aria-label="Crónica de acontecimientos nacionales y mundiales"
      data-map-ui="true"
      data-testid="news-chronicle-panel"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      className="flex max-h-[min(720px,calc(100dvh-5rem))] w-[760px] max-w-[calc(100vw-4rem)] flex-col overflow-hidden border-t-2 border-[#6fa9d8] bg-[#0b1c2d]/98 shadow-[0_24px_80px_rgba(0,0,0,.65)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-mandate-border px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <Newspaper className="h-4 w-4 text-mandate-accent shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold tracking-wide text-mandate-text truncate">
              Crónica Nacional y Mundial
            </h2>
            <p className="text-[11px] text-mandate-muted">
              Acontecimientos simulados en tiempo real
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label="Cerrar panel de noticias"
          onClick={onClose}
          className="flex h-7 w-7 items-center justify-center rounded text-mandate-muted hover:bg-mandate-raised hover:text-white transition-colors shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Interactive Scope Filter Tabs */}
      <div className="border-b border-mandate-border/60 px-4">
        <div
          role="tablist"
          aria-label="Filtrar noticias por ámbito"
          className="flex gap-2"
        >
          {(
            [
              { id: 'todas', label: 'Todas', count: counts.todas },
              { id: 'nacional', label: 'España', count: counts.nacional },
              { id: 'mundial', label: 'Mundial', count: counts.mundial },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`news-filter-${tab.id}`}
                onClick={() => setFilter(tab.id)}
                className="map-control flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium whitespace-nowrap focus-visible:outline-offset-[-2px]"
              >
                <span>{tab.label}</span>
                <span className="font-mono-num text-[11px] text-mandate-accent">{tab.count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chronological Dispatches */}
      <div className="atlas-scroll flex-1 overflow-y-auto divide-y divide-[#172636] px-4">
        {visibleEvents.length === 0 ? (
          <div className="py-10 text-center text-xs text-[#8097ad]">
            No hay despachos registrados en este ámbito todavía. Deja correr el reloj o simula días para recibir actualizaciones.
          </div>
        ) : (
          visibleEvents.map((item) => {
            const nation = nations[item.nationId];
            const isNational = item.scope === 'nacional';
            return (
              <article key={item.id} className="py-3">
                {/* Unboxed clean metadata line */}
                <div className="flex items-center justify-between gap-2 text-[11px] text-mandate-muted">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {nation ? (
                      <NationFlag nation={nation} size="xs" />
                    ) : isNational ? (
                      <Landmark className="h-3 w-3 text-mandate-accent shrink-0" aria-hidden="true" />
                    ) : (
                      <Globe className="h-3 w-3 text-[#7ca4cc] shrink-0" aria-hidden="true" />
                    )}
                    <span
                      className={`font-medium shrink-0 ${
                        isNational ? 'text-[#d9b065]' : 'text-[#84b3de]'
                      }`}
                    >
                      {isNational ? 'Nacional' : 'Mundial'}
                    </span>
                    <span aria-hidden="true" className="text-[#3e556c]">
                      ·
                    </span>
                    <span className="truncate">{item.nationName}</span>
                    <span aria-hidden="true" className="text-[#3e556c]">
                      ·
                    </span>
                    <span className="shrink-0">{EVENT_CATEGORY_LABELS[item.category]}</span>
                  </div>
                  <span className="font-mono-num text-[10px] text-[#7f96ac] whitespace-nowrap shrink-0">
                    {formatCalendarDateShort(item.date)} · {item.time}
                  </span>
                </div>

                <h3 className="mt-1 text-xs font-semibold leading-snug text-mandate-text">
                  {item.headline}
                </h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#a6b8ca]">
                  {item.summary}
                </p>

                <button
                  type="button"
                  disabled
                  data-person-link={item.nationId}
                  title="La ficha de personajes se habilitará cuando exista el reparto"
                  className="mt-2 text-[10px] font-medium text-[#79a9d2] opacity-70"
                >
                  Ficha relacionada · próximamente
                </button>

                {item.impacts.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-num text-[#9eb5ca]">
                    {item.impacts.map((imp, idx) => {
                      const isInflation = imp.toLowerCase().includes('inflación');
                      const isPositive = isInflation ? imp.includes('-') : imp.includes('+');
                      const isNegative = isInflation ? imp.includes('+') : imp.includes('-');
                      return (
                        <React.Fragment key={`${item.id}-imp-${idx}`}>
                          {idx > 0 && (
                            <span aria-hidden="true" className="text-[#3a5066]">
                              ·
                            </span>
                          )}
                          <span
                            className={
                              isPositive
                                ? 'text-[#7ac79b]'
                                : isNegative
                                ? 'text-[#e09292]'
                                : 'text-[#9eb5ca]'
                            }
                          >
                            {imp}
                          </span>
                        </React.Fragment>
                      );
                    })}
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </aside>
    </div>
  );
};
