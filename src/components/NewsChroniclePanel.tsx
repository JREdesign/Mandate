import { useState } from 'react';
import { ArrowLeft, ChevronRight, Newspaper, X } from 'lucide-react';
import type { GameState, IssueChange, NewsReference, OrganizationReaction, SimulatedNewsEvent, WorldEventScope } from '../game/types';
import { formatCalendarDateShort } from '../game/calendar';
import { eventReferences, linkEntityText, newsReferenceLabel } from '../game/news';
import { newsReferenceDestination } from '../game/navigation';
import { signedPoints } from '../game/policies';
import { EVENT_CATEGORY_LABELS } from '../game/simulation';
import { NationFlag } from './NationFlag';
import { EntityLinkedText } from './EntityLinkedText';
import { Explain } from './Explain';
import { useDraggableWindow } from './useDraggableWindow';

interface NewsChroniclePanelProps {
  state: GameState;
  articleId?: string;
  onSelectArticle: (id?: string) => void;
  onReference: (reference: NewsReference) => void;
  onClose: () => void;
}

type ScopeFilter = 'todas' | WorldEventScope;

function RecordedEffects({ state, heading, impacts = [], changes = [], organizations = [], popularity, limited, onReference }: {
  state: GameState;
  heading: string;
  impacts?: string[];
  changes?: IssueChange[];
  organizations?: OrganizationReaction[];
  popularity?: number;
  limited?: boolean;
  onReference: NewsChroniclePanelProps['onReference'];
}) {
  if (!impacts.length && !changes.length && !organizations.length && popularity === undefined) return null;
  return <section className="mt-4 border-t border-mandate-border/60 pt-3" aria-label={heading}>
    <h4 className="text-xs font-semibold text-mandate-text">{heading}</h4>
    <ul className="mt-1.5 space-y-1 text-xs text-mandate-muted">
      {impacts.map(impact => <li key={impact}>{impact}</li>)}
      {popularity !== undefined && <li className="font-mono-num">
        <Explain title="Variación registrada de popularidad" content={<span className="tooltip-copy">
          Diferencia entre el indicador inmediatamente antes y después del hecho.{limited ? ' El indicador alcanzó su límite.' : ''}
        </span>}>Popularidad {signedPoints(popularity)} pp</Explain>
      </li>}
      {changes.map(change => {
        const reference = { kind: 'issue', id: change.issue } as const;
        return <li key={change.issue} className="flex flex-wrap gap-x-3 gap-y-1">
          <button type="button" className="text-mandate-light hover:underline" onClick={() => onReference(reference)}>{newsReferenceLabel(state, reference)}</button>
          {change.attention !== 0 && <span>Preocupación {signedPoints(change.attention)}</span>}
          {change.satisfaction !== 0 && <span>Satisfacción {signedPoints(change.satisfaction)}</span>}
        </li>;
      })}
    </ul>
    {!!organizations.length && <ul aria-label="Reacciones de los colectivos" className="mt-2 space-y-2 text-xs">
      {organizations.map(({ organizationId, value, reason }) => {
        const reference = { kind: 'organization', id: organizationId } as const;
        return <li key={organizationId}>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <button type="button" className="text-mandate-light hover:underline" onClick={() => onReference(reference)}>{newsReferenceLabel(state, reference)}</button>
            <span className={value > 0 ? 'opinion-good' : 'opinion-bad'}>{value > 0 ? 'Favorable' : 'Crítica'} · {signedPoints(value)} puntos</span>
          </div>
          <p className="mt-0.5 text-mandate-muted">{reason}</p>
        </li>;
      })}
    </ul>}
  </section>;
}

function RevealedTiming({ item }: { item: SimulatedNewsEvent }) {
  const timing = item.revelation;
  if (!timing) return null;
  function display(date: string) {
    return date.length === 7 ? new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(date + '-01T00:00:00Z')) : formatCalendarDateShort(date);
  }
  const period = timing.period;
  const timingLabel = period?.to ? `${display(period.from)} a ${display(period.to)}` : period && display(period.from);
  return <p className="mt-2 text-xs leading-relaxed text-mandate-muted">
    Revelación pública el <time dateTime={timing.date}>{formatCalendarDateShort(timing.date)}</time>.
    {period ? ` La documentación sitúa los hechos ${period.approximate ? 'aproximadamente ' : ''}en ${timingLabel}.`
      : ' La fecha original de los hechos sigue sin conocerse públicamente.'}
  </p>;
}

export function NewsChroniclePanel({ state, articleId, onSelectArticle, onReference, onClose }: NewsChroniclePanelProps) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const { newsFeed: events, nations } = state;
  const [filter, setFilter] = useState<ScopeFilter>('todas');
  const selected = events.find(event => event.id === articleId);
  const scopes = [
    { id: 'todas', label: 'Todas', count: events.length },
    { id: 'nacional', label: nations[state.playerNationId]?.name ?? 'Nacional', count: events.filter(event => event.scope === 'nacional').length },
    { id: 'mundial', label: 'Mundial', count: events.filter(event => event.scope === 'mundial').length },
  ] as const;
  const visible = selected ? [selected] : filter === 'todas' ? events : events.filter(event => event.scope === filter);

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#020913]/68 p-3 backdrop-blur-[2px] sm:p-8" onPointerDown={onClose}>
      <aside
        ref={windowRef}
        role="dialog"
        aria-modal="true"
        aria-label="Crónica de acontecimientos nacionales y mundiales"
        data-map-ui="true"
        data-testid="news-chronicle-panel"
        onPointerDown={event => event.stopPropagation()}
        onWheel={event => event.stopPropagation()}
        className="flex max-h-[min(720px,calc(100dvh-3rem))] w-full max-w-[760px] flex-col overflow-hidden border-t-2 border-[#6fa9d8] bg-[#0b1c2d]/98 shadow-[0_24px_80px_rgba(0,0,0,.65)]"
      >
        <header {...dragHandle} className="flex items-center justify-between gap-3 border-b border-mandate-border px-4 py-3">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold tracking-wide text-mandate-text">
            <Newspaper className="size-4 shrink-0 text-mandate-accent" aria-hidden="true" />
            Crónica Nacional y Mundial
          </h2>
          <button type="button" aria-label="Cerrar panel de noticias" onClick={onClose}
            className="map-control grid size-8 shrink-0 place-items-center text-mandate-muted">
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        {selected ? (
          <button type="button" className="flex items-center gap-2 self-start px-4 pt-3 text-xs text-mandate-light hover:underline"
            onClick={() => onSelectArticle()}>
            <ArrowLeft size={14} aria-hidden="true" /> Volver a la crónica
          </button>
        ) : (
          <div role="tablist" aria-label="Filtrar noticias por ámbito" className="flex gap-2 border-b border-mandate-border/60 px-4">
            {scopes.map(tab => (
              <button key={tab.id} type="button" role="tab" aria-selected={filter === tab.id}
                data-testid={'news-filter-' + tab.id} onClick={() => setFilter(tab.id)}
                className="map-control flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium">
                <span>{tab.label}</span>
                <span className="font-mono-num text-[11px] text-mandate-accent">{tab.count}</span>
              </button>
            ))}
          </div>
        )}

        <div key={selected?.id ?? filter} className="atlas-scroll flex-1 divide-y divide-mandate-border/55 overflow-y-auto px-4">
          {!visible.length && <p className="py-8 text-center text-xs text-mandate-muted">No hay despachos registrados en este ámbito.</p>}
          {visible.map(item => {
            const nation = nations[item.nationId];
            const nationRef: NewsReference = { kind: 'nation', id: item.nationId };
            const sourceRef = item.sourceOrganizationId ? { kind: 'organization', id: item.sourceOrganizationId } as const : undefined;
            const source = sourceRef && newsReferenceLabel(state, sourceRef);
            const related = events.filter(event => event.id === item.relatedNewsId || event.relatedNewsId === item.id);
            const changedIssues = new Set([...(item.issueChanges ?? []), ...(item.reaction?.issueChanges ?? [])].map(change => change.issue));
            const references = eventReferences(item);
            const embedded = selected ? new Set([item.headline, item.summary].flatMap(value =>
              linkEntityText(state, value, references).flatMap(part => part.reference ? [part.reference.kind + ':' + part.reference.id] : []))) : new Set<string>();
            return <article key={item.id} className={`${selected ? 'py-4' : 'py-3'}${item.priority === 'alta' ? ' border-l-2 border-mandate-accent pl-2' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-mandate-muted">
                <div className="flex flex-wrap items-center gap-1.5">
                  {nation && <NationFlag nation={nation} size="xs" />}
                  {selected && nation ? <button type="button" onClick={() => onReference(nationRef)} className="text-mandate-light hover:underline">{item.nationName}</button> : item.nationName}
                  <span aria-hidden="true">·</span>
                  <span>{EVENT_CATEGORY_LABELS[item.category]}</span>
                  {source && sourceRef && <><span aria-hidden="true">·</span>{selected
                    ? <button type="button" onClick={() => onReference(sourceRef)} className="text-mandate-light hover:underline">{source}</button>
                    : <span>{source}</span>}</>}
                  {item.certainty === 'rumor' && <span className="text-mandate-accent">· Rumor sin confirmar</span>}
                </div>
                <time dateTime={`${item.date}T${item.time}`} className="font-mono-num whitespace-nowrap" title="Publicación en el calendario de la partida">
                  {formatCalendarDateShort(item.date)} · {item.time}
                </time>
              </div>

              {!selected ? (
                <button type="button" onClick={() => onSelectArticle(item.id)}
                  className="mt-1 flex w-full items-center justify-between gap-3 text-left text-xs font-semibold text-mandate-text hover:text-mandate-light">
                  {item.headline} <ChevronRight className="size-4 shrink-0 text-mandate-muted" aria-hidden="true" />
                </button>
              ) : (
                <>
                  <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-mandate-text"><EntityLinkedText state={state} value={item.headline} references={references} onReference={onReference} /></h3>
                  <p className="mt-2 text-sm leading-relaxed text-mandate-light"><EntityLinkedText state={state} value={item.summary} references={references} onReference={onReference} /></p>
                  <RevealedTiming item={item} />
                  <RecordedEffects state={state} heading="Efectos registrados" impacts={item.impacts} changes={item.issueChanges}
                    organizations={item.organizationReactions} popularity={item.popularityChange} limited={item.popularityLimited} onReference={onReference} />
                  {item.reaction && <RecordedEffects state={state}
                    heading={`Reacción social · ${formatCalendarDateShort(item.reaction.date)} · ${item.reaction.time}`}
                    changes={item.reaction.issueChanges} organizations={item.reaction.organizationReactions}
                    popularity={item.reaction.popularityChange} onReference={onReference} />}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {references.filter(ref => !(ref.kind === 'nation' && ref.id === item.nationId)
                      && !embedded.has(ref.kind + ':' + ref.id)
                      && !(ref.kind === 'issue' && changedIssues.has(ref.id))
                      && newsReferenceDestination(state, ref)).map(ref => (
                      <button key={ref.kind + ':' + ref.id} type="button" onClick={() => onReference(ref)}
                        className="map-control border border-mandate-border px-2 py-1 text-xs text-mandate-light hover:bg-mandate-raised">
                        {newsReferenceLabel(state, ref)}
                      </button>
                    ))}
                  </div>
                  {!!related.length && <ul aria-label="Noticias relacionadas" className="mt-3 space-y-1 border-t border-mandate-border/60 pt-3">
                    {related.map(event => <li key={event.id}><button type="button" className="text-left text-xs text-mandate-light hover:underline"
                      onClick={() => onSelectArticle(event.id)}>{event.headline}</button></li>)}
                  </ul>}
                </>
              )}
            </article>;
          })}
        </div>
      </aside>
    </div>
  );
}
