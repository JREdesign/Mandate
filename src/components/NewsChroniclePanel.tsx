import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Newspaper, X } from 'lucide-react';
import type {
  GameState,
  IssueChange,
  NewsReference,
  OrganizationReaction,
  PoliticalContact,
  SimulatedNewsEvent,
} from '../game/types';
import { formatCalendarDateShort } from '../game/calendar';
import { institutionalGender } from '../game/constitution/profiles';
import { eventReferences, newsReferenceLabel } from '../game/news';
import { newsReferenceDestination } from '../game/navigation';
import {
  composeNewsEdition,
  countNewsByScope,
  formatEditionDate,
  relatedArticleReferences,
  resolveNewsProtagonist,
  semanticEffectTone,
  type EditorialEffectTone,
  type NewsScopeFilter,
} from '../game/newsEditorial';
import { signedPoints } from '../game/policies';
import { EVENT_CATEGORY_LABELS } from '../game/simulation';
import { CharacterPortrait } from './LeaderBadgeCard';
import { NationFlag } from './NationFlag';
import { EntityLinkedText } from './EntityLinkedText';
import { Explain } from './Explain';
import { useDraggableWindow } from './useDraggableWindow';
import './newsChronicle.css';

interface NewsChroniclePanelProps {
  state: GameState;
  articleId?: string;
  hidden?: boolean;
  onSelectArticle: (id?: string) => void;
  onReference: (reference: NewsReference) => void;
  onClose: () => void;
}

const TONE_CLASS: Record<EditorialEffectTone, string> = {
  favorable: 'news-tone-favorable',
  unfavorable: 'news-tone-unfavorable',
  neutral: 'news-tone-neutral',
};

function EditorialPortrait({
  person,
  state,
  variant,
  showCaption = true,
  onReference,
}: {
  person: PoliticalContact;
  state: GameState;
  variant: 'lead' | 'secondary' | 'dispatch' | 'article';
  showCaption?: boolean;
  onReference: (reference: NewsReference) => void;
}) {
  return (
    <button
      type="button"
      className={`news-portrait-button news-portrait-button--${variant}`}
      aria-label={`Consultar ficha de ${person.name}`}
      title={`Consultar ficha de ${person.name}`}
      data-testid={`news-protagonist-${person.id}`}
      onClick={() => onReference({ kind: 'person', id: person.id })}
    >
      <span className="news-portrait-frame">
        <CharacterPortrait
          person={{ ...person, gender: institutionalGender(state.playerNationId, person) }}
        />
      </span>
      {showCaption && <span className="news-portrait-caption">{person.name}</span>}
    </button>
  );
}

function StoryMeta({
  state,
  item,
  includeDate = true,
  includeSource = false,
  flagSize = 'sm',
  onReference,
}: {
  state: GameState;
  item: SimulatedNewsEvent;
  includeDate?: boolean;
  includeSource?: boolean;
  flagSize?: 'xs' | 'sm';
  onReference: (reference: NewsReference) => void;
}) {
  const nation = state.nations[item.nationId];
  const nationRef: NewsReference = { kind: 'nation', id: item.nationId };
  const canOpenNation = Boolean(nation && newsReferenceDestination(state, nationRef));
  const sourceRef = item.sourceOrganizationId
    ? ({ kind: 'organization', id: item.sourceOrganizationId } as const)
    : undefined;
  const sourceLabel = sourceRef ? newsReferenceLabel(state, sourceRef) : undefined;
  const canOpenSource = Boolean(sourceRef && sourceLabel && newsReferenceDestination(state, sourceRef));

  return (
    <div className="news-story-meta">
      {nation &&
        (canOpenNation ? (
          <button
            type="button"
            className="news-flag-button"
            aria-label={`Consultar ficha de ${item.nationName}`}
            onClick={() => onReference(nationRef)}
          >
            <NationFlag nation={nation} size={flagSize} />
          </button>
        ) : (
          <NationFlag nation={nation} size={flagSize} />
        ))}
      {canOpenNation ? (
        <button
          type="button"
          className="news-inline-link news-meta-country"
          onClick={() => onReference(nationRef)}
        >
          {item.nationName}
        </button>
      ) : (
        <span className="news-meta-country">{item.nationName}</span>
      )}
      <span className="news-meta-sep" aria-hidden="true">
        ·
      </span>
      <span>{EVENT_CATEGORY_LABELS[item.category]}</span>
      {includeSource && sourceLabel && sourceRef && (
        <>
          <span className="news-meta-sep" aria-hidden="true">
            ·
          </span>
          {canOpenSource ? (
            <button
              type="button"
              className="news-inline-link news-meta-source"
              onClick={() => onReference(sourceRef)}
            >
              {sourceLabel}
            </button>
          ) : (
            <span className="news-meta-source">{sourceLabel}</span>
          )}
        </>
      )}
      {includeDate && (
        <time
          dateTime={`${item.date}T${item.time}`}
          title="Publicación en el calendario de la partida"
        >
          {formatCalendarDateShort(item.date)} · {item.time}
        </time>
      )}
    </div>
  );
}

function RumorBadge({ item }: { item: SimulatedNewsEvent }) {
  if (item.certainty !== 'rumor') return null;
  return (
    <span className="news-rumor-label" data-testid={`news-rumor-${item.id}`}>
      <span aria-hidden="true">◇</span> Información sin confirmar
    </span>
  );
}

function RecordedEffects({
  state,
  heading,
  impacts = [],
  changes = [],
  organizations = [],
  popularity,
  limited,
  onReference,
}: {
  state: GameState;
  heading: string;
  impacts?: string[];
  changes?: IssueChange[];
  organizations?: OrganizationReaction[];
  popularity?: number;
  limited?: boolean;
  onReference: NewsChroniclePanelProps['onReference'];
}) {
  if (!impacts.length && !changes.length && !organizations.length && popularity === undefined) {
    return null;
  }

  return (
    <section className="news-article-section" aria-label={heading}>
      <h3>{heading}</h3>
      {(impacts.length > 0 || popularity !== undefined || changes.length > 0) && (
        <ul className="news-effect-list">
          {impacts.map(impact => (
            <li key={impact} className="news-effect-row">
              <span>{impact}</span>
            </li>
          ))}
          {popularity !== undefined && (
            <li className="news-effect-row">
              <span>
                <Explain
                  title="Variación registrada de popularidad"
                  content={
                    <span className="tooltip-copy">
                      Diferencia entre el indicador inmediatamente antes y después del hecho.
                      {limited ? ' El indicador alcanzó su límite.' : ''}
                    </span>
                  }
                >
                  Popularidad del Gobierno
                </Explain>
              </span>
              <span className="news-effect-values">
                <strong
                  className={`news-effect-value ${TONE_CLASS[semanticEffectTone('popularity', popularity)]}`}
                >
                  {signedPoints(popularity)} pp
                </strong>
              </span>
            </li>
          )}
          {changes.map(change => {
            const reference: NewsReference = { kind: 'issue', id: change.issue };
            const label = newsReferenceLabel(state, reference) ?? change.issue;
            return (
              <li key={change.issue} className="news-effect-row">
                <button
                  type="button"
                  className="news-inline-link"
                  onClick={() => onReference(reference)}
                >
                  {label}
                </button>
                <span className="news-effect-values">
                  {change.attention !== 0 && (
                    <span
                      className={`news-effect-value ${TONE_CLASS[semanticEffectTone('attention', change.attention)]}`}
                    >
                      Preocupación {signedPoints(change.attention)}
                    </span>
                  )}
                  {change.satisfaction !== 0 && (
                    <span
                      className={`news-effect-value ${TONE_CLASS[semanticEffectTone('satisfaction', change.satisfaction)]}`}
                    >
                      Satisfacción {signedPoints(change.satisfaction)}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {organizations.length > 0 && (
        <ul aria-label="Reacciones de los colectivos" className="news-org-reactions">
          {organizations.map(({ organizationId, value, reason }) => {
            const reference: NewsReference = { kind: 'organization', id: organizationId };
            const label = newsReferenceLabel(state, reference);
            const canOpen = Boolean(label && newsReferenceDestination(state, reference));
            const tone = semanticEffectTone('organization', value);
            return (
              <li key={organizationId} className="news-org-reaction">
                <div className="news-org-reaction-head">
                  {canOpen ? (
                    <button
                      type="button"
                      className="news-inline-link"
                      onClick={() => onReference(reference)}
                    >
                      {label}
                    </button>
                  ) : (
                    <span>{label ?? organizationId}</span>
                  )}
                  <strong className={`news-effect-value ${TONE_CLASS[tone]}`}>
                    {value > 0 ? 'Favorable' : value < 0 ? 'Crítica' : 'Neutral'} ·{' '}
                    {signedPoints(value)} puntos
                  </strong>
                </div>
                <p className="news-org-reaction-reason">{reason}</p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function RevealedTiming({ item }: { item: SimulatedNewsEvent }) {
  const timing = item.revelation;
  if (!timing) return null;
  function display(date: string) {
    return date.length === 7
      ? new Intl.DateTimeFormat('es-ES', {
          month: 'long',
          year: 'numeric',
          timeZone: 'UTC',
        }).format(new Date(date + '-01T00:00:00Z'))
      : formatCalendarDateShort(date);
  }
  const period = timing.period;
  const timingLabel = period?.to
    ? `${display(period.from)} a ${display(period.to)}`
    : period && display(period.from);
  return (
    <p className="news-revelation-note">
      Revelación pública el <time dateTime={timing.date}>{formatCalendarDateShort(timing.date)}</time>.
      {period
        ? ` La documentación sitúa los hechos ${period.approximate ? 'aproximadamente ' : ''}en ${timingLabel}.`
        : ' La fecha original de los hechos sigue sin conocerse públicamente.'}
    </p>
  );
}

export function NewsChroniclePanel({
  state,
  articleId,
  hidden = false,
  onSelectArticle,
  onReference,
  onClose,
}: NewsChroniclePanelProps) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const paperRef = useRef<HTMLDivElement>(null);
  const savedScrollRef = useRef(0);
  const wasReadingRef = useRef(false);

  const { newsFeed: events, nations } = state;
  const [filter, setFilter] = useState<NewsScopeFilter>('todas');

  const selected = useMemo(
    () => (articleId ? events.find(event => event.id === articleId) : undefined),
    [events, articleId],
  );
  const counts = useMemo(() => countNewsByScope(events), [events]);
  const edition = useMemo(() => composeNewsEdition(events, filter), [events, filter]);

  const scopes: readonly { id: NewsScopeFilter; label: string; count: number }[] = [
    { id: 'todas', label: 'Todas', count: counts.todas },
    { id: 'nacional', label: 'Nacional', count: counts.nacional },
    { id: 'mundial', label: 'Internacional', count: counts.mundial },
  ];

  // Preserve reading scroll position when switching between chronicle and full article
  useLayoutEffect(() => {
    const paper = paperRef.current;
    if (!paper) return;
    if (selected) {
      paper.scrollTop = 0;
      wasReadingRef.current = true;
    } else if (wasReadingRef.current) {
      paper.scrollTop = savedScrollRef.current;
      wasReadingRef.current = false;
    }
  }, [selected]);

  const handleOpenArticle = (id: string) => {
    if (!selected && paperRef.current) {
      savedScrollRef.current = paperRef.current.scrollTop;
    }
    onSelectArticle(id);
  };

  const handleBackToChronicle = () => {
    onSelectArticle(undefined);
  };

  const handleFilterChange = (nextFilter: NewsScopeFilter) => {
    setFilter(nextFilter);
    savedScrollRef.current = 0;
    if (paperRef.current) paperRef.current.scrollTop = 0;
  };

  const selectedReferences = useMemo(
    () => (selected ? eventReferences(selected) : []),
    [selected],
  );
  const selectedRelatedRefs = useMemo(
    () => (selected ? relatedArticleReferences(state, selected) : []),
    [state, selected],
  );
  const selectedRelatedNews = useMemo(
    () =>
      selected
        ? events.filter(
            event => event.id === selected.relatedNewsId || event.relatedNewsId === selected.id,
          )
        : [],
    [events, selected],
  );
  const selectedProtagonist = useMemo(
    () => (selected ? resolveNewsProtagonist(state, selected) : undefined),
    [state, selected],
  );

  return (
    <div
      hidden={hidden}
      className="news-editorial-backdrop"
      onPointerDown={onClose}
    >
      <aside
        ref={windowRef}
        role="dialog"
        aria-modal="true"
        aria-label="Crónica Nacional y Mundial"
        data-map-ui="true"
        data-testid="news-chronicle-panel"
        onPointerDown={event => event.stopPropagation()}
        onWheel={event => event.stopPropagation()}
        className="news-editorial-window"
      >
        <header {...dragHandle} className="news-window-header">
          <h2 className="news-window-title">
            <Newspaper className="size-4 shrink-0" aria-hidden="true" />
            <span>Noticias</span>
          </h2>
          <button
            type="button"
            aria-label="Cerrar panel de noticias"
            onClick={onClose}
            className="news-close-button"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <div className="news-paper-stack">
          <div ref={paperRef} className="news-paper" data-testid="news-paper-scroll">
            <div className="news-edition-line">
              <span>Servicio de información</span>
              <time dateTime={state.currentDate}>{formatEditionDate(state.currentDate)}</time>
            </div>

            <header className="news-masthead">
              <h1>Crónica Nacional y Mundial</h1>
              <p>Crónica política, económica y social</p>
            </header>

            {!selected && (
              <nav
                role="tablist"
                aria-label="Filtrar noticias por ámbito"
                className="news-scope-tabs"
              >
                {scopes.map(tab => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={filter === tab.id}
                    data-testid={`news-filter-${tab.id}`}
                    onClick={() => handleFilterChange(tab.id)}
                    className="news-scope-tab"
                  >
                    <span>{tab.label}</span>
                    <span className="news-scope-count">{tab.count}</span>
                  </button>
                ))}
              </nav>
            )}

            {selected ? (
              <article className="news-article-view" data-testid="news-article-view">
                <button
                  type="button"
                  className="news-back-link"
                  data-testid="news-back-to-chronicle"
                  onClick={handleBackToChronicle}
                >
                  <ArrowLeft size={14} aria-hidden="true" /> Volver a la crónica
                </button>

                <StoryMeta
                  state={state}
                  item={selected}
                  includeDate
                  includeSource
                  flagSize="sm"
                  onReference={onReference}
                />
                <RumorBadge item={selected} />

                <h2 className="news-article-headline">
                  <EntityLinkedText
                    state={state}
                    value={selected.headline}
                    references={selectedReferences}
                    onReference={onReference}
                  />
                </h2>

                <div className="news-story-body">
                  <div className="news-story-copy">
                    <p className="news-article-text">
                      <EntityLinkedText
                        state={state}
                        value={selected.summary}
                        references={selectedReferences}
                        onReference={onReference}
                      />
                    </p>
                  </div>
                  {selectedProtagonist && (
                    <EditorialPortrait
                      person={selectedProtagonist}
                      state={state}
                      variant="article"
                      onReference={onReference}
                    />
                  )}
                </div>

                {selected.certainty === 'rumor' && (
                  <div className="news-rumor-notice" role="note">
                    <strong>Rumor sin confirmar</strong>
                    La información publicada procede de fuentes no contrastadas y no ha sido
                    confirmada oficialmente.
                  </div>
                )}

                <RevealedTiming item={selected} />

                <RecordedEffects
                  state={state}
                  heading="Repercusiones registradas"
                  impacts={selected.impacts}
                  changes={selected.issueChanges}
                  organizations={selected.organizationReactions}
                  popularity={selected.popularityChange}
                  limited={selected.popularityLimited}
                  onReference={onReference}
                />

                {selected.reaction && (
                  <RecordedEffects
                    state={state}
                    heading={`Reacción social · ${formatCalendarDateShort(selected.reaction.date)} · ${selected.reaction.time}`}
                    changes={selected.reaction.issueChanges}
                    organizations={selected.reaction.organizationReactions}
                    popularity={selected.reaction.popularityChange}
                    onReference={onReference}
                  />
                )}

                {selectedRelatedRefs.length > 0 && (
                  <section className="news-article-section" aria-label="Información relacionada">
                    <h3>Información relacionada</h3>
                    <ul className="news-related-links">
                      {selectedRelatedRefs.map(ref => {
                        const label = newsReferenceLabel(state, ref);
                        if (!label) return null;
                        return (
                          <li key={`${ref.kind}:${ref.id}`}>
                            <button
                              type="button"
                              className="news-inline-link"
                              onClick={() => onReference(ref)}
                            >
                              {label} ›
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {selectedRelatedNews.length > 0 && (
                  <section className="news-article-section" aria-label="Noticias relacionadas">
                    <h3>Noticias relacionadas</h3>
                    <ul className="news-related-links">
                      {selectedRelatedNews.map(event => (
                        <li key={event.id} className="news-related-news-item">
                          <time className="news-related-news-date" dateTime={event.date}>
                            {formatCalendarDateShort(event.date)}
                          </time>
                          <button
                            type="button"
                            className="news-inline-link"
                            onClick={() => handleOpenArticle(event.id)}
                          >
                            {event.headline} ›
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </article>
            ) : !edition.lead ? (
              <p className="news-empty-state" data-testid="news-empty-state">
                No hay despachos registrados en este ámbito.
              </p>
            ) : (
              <div>
                {/* 1. Noticia destacada */}
                {(() => {
                  const lead = edition.lead;
                  const protagonist = resolveNewsProtagonist(state, lead);
                  return (
                    <article className="news-lead-story" data-testid="news-lead-story">
                      <StoryMeta
                        state={state}
                        item={lead}
                        includeDate
                        includeSource
                        flagSize="sm"
                        onReference={onReference}
                      />
                      <RumorBadge item={lead} />

                      <button
                        type="button"
                        className="news-headline-link news-lead-headline"
                        onClick={() => handleOpenArticle(lead.id)}
                      >
                        {lead.headline}
                      </button>

                      <div className="news-story-body">
                        <div className="news-story-copy">
                          <p className="news-summary">{lead.summary}</p>
                          <button
                            type="button"
                            className="news-read-link"
                            onClick={() => handleOpenArticle(lead.id)}
                          >
                            Leer noticia completa ›
                          </button>
                        </div>
                        {protagonist && (
                          <EditorialPortrait
                            person={protagonist}
                            state={state}
                            variant="lead"
                            onReference={onReference}
                          />
                        )}
                      </div>
                    </article>
                  );
                })()}

                {/* 2. Noticias secundarias */}
                {edition.secondary.length > 0 && (
                  <section
                    className="news-secondary-grid"
                    aria-label="Noticias secundarias"
                    data-testid="news-secondary-grid"
                  >
                    {edition.secondary.map(item => {
                      const protagonist = resolveNewsProtagonist(state, item);
                      return (
                        <article key={item.id} className="news-secondary-story">
                          <StoryMeta
                            state={state}
                            item={item}
                            includeDate={false}
                            flagSize="xs"
                            onReference={onReference}
                          />
                          <RumorBadge item={item} />

                          <button
                            type="button"
                            className="news-headline-link news-secondary-headline"
                            onClick={() => handleOpenArticle(item.id)}
                          >
                            {item.headline}
                          </button>

                          <div className="news-story-body">
                            <p className="news-summary news-story-copy">{item.summary}</p>
                            {protagonist && (
                              <EditorialPortrait
                                person={protagonist}
                                state={state}
                                variant="secondary"
                                onReference={onReference}
                              />
                            )}
                          </div>

                          <div className="news-secondary-footer">
                            <time
                              className="news-story-date"
                              dateTime={`${item.date}T${item.time}`}
                            >
                              {formatCalendarDateShort(item.date)} · {item.time}
                            </time>
                            <button
                              type="button"
                              className="news-read-link news-secondary-read"
                              onClick={() => handleOpenArticle(item.id)}
                            >
                              Leer ›
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </section>
                )}

                {/* 3. Resto de la actualidad */}
                {edition.dispatches.length > 0 && (
                  <section aria-label="Resto de la actualidad" data-testid="news-dispatches-section">
                    <header className="news-dispatches-header">
                      <h2>Resto de la actualidad</h2>
                      <span>Crónica continua</span>
                    </header>

                    {edition.dispatches.map(item => {
                      const nation = nations[item.nationId];
                      const nationRef: NewsReference = { kind: 'nation', id: item.nationId };
                      const canOpenNation = Boolean(
                        nation && newsReferenceDestination(state, nationRef),
                      );
                      const protagonist = resolveNewsProtagonist(state, item);
                      return (
                        <article key={item.id} className="news-dispatch">
                          <div className="news-dispatch-date">
                            <time dateTime={`${item.date}T${item.time}`}>
                              {formatCalendarDateShort(item.date)}
                              <br />
                              {item.time}
                            </time>
                            {nation && (
                              <div className="news-dispatch-flag">
                                {canOpenNation ? (
                                  <button
                                    type="button"
                                    className="news-flag-button"
                                    aria-label={`Consultar ficha de ${item.nationName}`}
                                    onClick={() => onReference(nationRef)}
                                  >
                                    <NationFlag nation={nation} size="xs" />
                                  </button>
                                ) : (
                                  <NationFlag nation={nation} size="xs" />
                                )}
                              </div>
                            )}
                          </div>

                          <div>
                            <div className="news-dispatch-meta">
                              {canOpenNation ? (
                                <button
                                  type="button"
                                  className="news-inline-link news-meta-country"
                                  onClick={() => onReference(nationRef)}
                                >
                                  {item.nationName}
                                </button>
                              ) : (
                                <span className="news-meta-country">{item.nationName}</span>
                              )}
                              <span className="news-meta-sep" aria-hidden="true">
                                ·
                              </span>
                              <span>{EVENT_CATEGORY_LABELS[item.category]}</span>
                            </div>

                            <RumorBadge item={item} />

                            <button
                              type="button"
                              className="news-headline-link news-dispatch-headline"
                              onClick={() => handleOpenArticle(item.id)}
                            >
                              {item.headline}
                            </button>
                          </div>

                          {protagonist && (
                            <EditorialPortrait
                              person={protagonist}
                              state={state}
                              variant="dispatch"
                              showCaption={false}
                              onReference={onReference}
                            />
                          )}
                        </article>
                      );
                    })}
                  </section>
                )}
              </div>
            )}

            <footer className="news-paper-footer">
              <span>Mandate · Crónica de actualidad</span>
              <span>
                {selected
                  ? 'Lectura completa'
                  : `${edition.total} ${edition.total === 1 ? 'despacho' : 'despachos'}`}
              </span>
            </footer>
          </div>
        </div>
      </aside>
    </div>
  );
}
