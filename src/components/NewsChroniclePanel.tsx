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
import { newsHeadline, newsLead, newsReferenceLabel } from '../game/news';
import { presentEconomicText } from '../game/concepts';
import { newsReferenceDestination, referenceUnavailableReason } from '../game/navigation';
import {
  articleContinuity,
  articleHasUnavailableContext,
  articleImpacts,
  articleReferences,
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
          {changes.filter(change => change.attention || change.satisfaction).map(change => {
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
                      Preocupación {signedPoints(change.attention)} puntos
                    </span>
                  )}
                  {change.satisfaction !== 0 && (
                    <span
                      className={`news-effect-value ${TONE_CLASS[semanticEffectTone('satisfaction', change.satisfaction)]}`}
                    >
                      Satisfacción {signedPoints(change.satisfaction)} puntos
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
    ? `entre ${display(period.from)} y ${display(period.to)}`
    : period && display(period.from);
  return (
    <p className="news-revelation-note">
      Revelación pública el <time dateTime={timing.date}>{formatEditionDate(timing.date)}</time>.
      {period
        ? ` La documentación sitúa los hechos ${period.approximate ? 'aproximadamente ' : ''}${period.to ? '' : 'en '}${timingLabel}.`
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
  const articleHeading = useRef<HTMLHeadingElement>(null);
  const backStack = useRef<{ id?: string; scroll: number; opener: string }[]>([]);
  const restoreReading = useRef<{ scroll: number; opener: string }>(undefined);
  const restoreReference = useRef<{ control: HTMLElement | null; scroll: number }>(undefined);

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

  const selectedId = selected?.id;
  useLayoutEffect(() => {
    const paper = paperRef.current;
    if (!paper) return;
    const position = restoreReading.current;
    restoreReading.current = undefined;
    if (position) {
      paper.scrollTop = position.scroll;
      const opener = Array.from(paper.querySelectorAll<HTMLButtonElement>('[data-open-article]'))
        .find(button => button.dataset.openArticle === position.opener);
      (opener ?? articleHeading.current)?.focus({ preventScroll: true });
    } else {
      paper.scrollTop = 0;
      articleHeading.current?.focus({ preventScroll: true });
    }
  }, [selectedId]);

  useLayoutEffect(() => {
    if (hidden) return;
    const position = restoreReference.current;
    if (!position || !paperRef.current) return;
    restoreReference.current = undefined;
    paperRef.current.scrollTop = position.scroll;
    (position.control?.isConnected ? position.control : articleHeading.current)?.focus({ preventScroll: true });
  }, [hidden]);

  const handleOpenArticle = (id: string) => {
    if (backStack.current.at(-1)?.id === id) {
      handleBackToChronicle();
      return;
    }
    backStack.current.push({ id: selectedId, scroll: paperRef.current?.scrollTop ?? 0, opener: id });
    onSelectArticle(id);
  };

  const handleBackToChronicle = () => {
    const returnTo = backStack.current.pop();
    restoreReading.current = returnTo;
    onSelectArticle(returnTo?.id);
  };

  const handleFilterChange = (nextFilter: NewsScopeFilter) => {
    setFilter(nextFilter);
    backStack.current = [];
    if (paperRef.current) paperRef.current.scrollTop = 0;
  };

  const followReference = (reference: NewsReference) => {
    if (!newsReferenceDestination(state, reference)) return;
    const active = document.activeElement;
    restoreReference.current = { control: active instanceof HTMLElement ? active : null, scroll: paperRef.current?.scrollTop ?? 0 };
    onReference(reference);
  };

  const selectedReferences = useMemo(
    () => (selected ? articleReferences(state, selected) : []),
    [state, selected],
  );
  const selectedRelatedRefs = useMemo(
    () => (selected ? relatedArticleReferences(state, selected) : []),
    [state, selected],
  );
  const continuity = useMemo(
    () => selected ? articleContinuity(state, selected) : undefined,
    [state, selected],
  );
  const selectedProtagonist = useMemo(
    () => (selected ? resolveNewsProtagonist(state, selected) : undefined),
    [state, selected],
  );
  const unavailable = selected ? articleHasUnavailableContext(state, selected)
    : !!articleId && !events.some(event => event.id === articleId);
  const relatedSections = [
    { title: 'Antecedentes', articles: continuity?.antecedents },
    { title: 'Continuación', articles: continuity?.followUps },
  ];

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
              <article className="news-article-view" data-testid="news-article-view" data-article-id={selected.id}>
                <button
                  type="button"
                  className="news-back-link"
                  data-testid="news-back-to-chronicle"
                  onClick={handleBackToChronicle}
                >
                  <ArrowLeft size={14} aria-hidden="true" />
                  {backStack.current.at(-1)?.id ? 'Volver al artículo anterior' : 'Volver a la crónica'}
                </button>

                <StoryMeta
                  state={state}
                  item={selected}
                  includeDate
                  includeSource
                  flagSize="sm"
                  onReference={followReference}
                />
                <RumorBadge item={selected} />

                <h2 ref={articleHeading} tabIndex={-1} className="news-article-headline">
                  <EntityLinkedText
                    state={state}
                    value={newsHeadline(selected)}
                    references={selectedReferences}
                    onReference={followReference}
                  />
                </h2>

                <div className="news-story-body">
                  <div className="news-story-copy">
                    <p className={selected.editorial?.paragraphs?.length ? 'news-article-deck' : 'news-article-text'}>
                      <EntityLinkedText
                        state={state}
                        value={newsLead(selected)}
                        references={selectedReferences}
                        onReference={followReference}
                      />
                    </p>
                    {selected.editorial?.paragraphs?.map((paragraph, index) => (
                      <p className="news-article-text" key={index}>
                        <EntityLinkedText state={state} value={presentEconomicText(paragraph)} references={selectedReferences} onReference={followReference} />
                      </p>
                    ))}
                  </div>
                  {selectedProtagonist && (
                    <EditorialPortrait
                      person={selectedProtagonist}
                      state={state}
                      variant="article"
                      onReference={followReference}
                    />
                  )}
                </div>

                {selected.certainty === 'rumor' && (
                  <div className="news-rumor-notice" role="note">
                    <strong>Rumor sin confirmar</strong>
                    La información publicada sigue pendiente de confirmación.
                  </div>
                )}

                <RevealedTiming item={selected} />

                {!!selected.editorial?.facts?.length && selected.certainty !== 'rumor' && (
                  <dl className="news-article-facts" aria-label="Cifras de la noticia">
                    {selected.editorial.facts.map(({ label, value, source }) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd><Explain title={label} content={<span className="tooltip-copy">{source}</span>}>{value}</Explain></dd>
                      </div>
                    ))}
                  </dl>
                )}

                <RecordedEffects
                  state={state}
                  heading={selected.certainty === 'rumor' ? 'Repercusión de la difusión'
                    : selected.id.startsWith('news-opinion-') ? 'Evolución observada' : 'Repercusiones registradas'}
                  impacts={articleImpacts(selected)}
                  changes={selected.issueChanges}
                  organizations={selected.organizationReactions}
                  popularity={selected.popularityChange}
                  limited={selected.popularityLimited}
                  onReference={followReference}
                />

                {selected.reaction && (
                  <RecordedEffects
                    state={state}
                    heading={`Reacción social · ${formatCalendarDateShort(selected.reaction.date)} · ${selected.reaction.time}`}
                    changes={selected.reaction.issueChanges}
                    organizations={selected.reaction.organizationReactions}
                    popularity={selected.reaction.popularityChange}
                    onReference={followReference}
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
                              title={referenceUnavailableReason(state, ref)}
                              onClick={() => followReference(ref)}
                            >
                              {ref.kind === 'law' ? `Legislación · ${label}` : label} ›
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                )}

                {unavailable && <p className="news-revelation-note">Alguna referencia de este despacho no está disponible en los registros de la campaña.</p>}

                {relatedSections.map(({ title, articles }) => !!articles?.length && (
                  <section key={title} className="news-article-section" aria-label={title}>
                    <h3>{title}</h3>
                    <ul className="news-related-links">
                      {articles.map(event => (
                        <li key={event.id} className="news-related-news-item">
                          <time className="news-related-news-date" dateTime={event.date}>
                            {formatCalendarDateShort(event.date)}
                          </time>
                          <button
                            type="button"
                            className="news-inline-link"
                            data-open-article={event.id}
                            onClick={() => handleOpenArticle(event.id)}
                          >
                            {newsHeadline(event)} ›
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </article>
            ) : !edition.lead ? (
              <p className="news-empty-state" data-testid="news-empty-state">
                No hay despachos registrados en este ámbito.
              </p>
            ) : (
              <div>
                {unavailable && <p className="news-revelation-note" role="status">Ese despacho ya no se conserva. Puedes consultar la edición disponible.</p>}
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
                        onReference={followReference}
                      />
                      <RumorBadge item={lead} />

                      <button
                        type="button"
                        className="news-headline-link news-lead-headline"
                        data-open-article={lead.id}
                        onClick={() => handleOpenArticle(lead.id)}
                      >
                        {newsHeadline(lead)}
                      </button>

                      <div className="news-story-body">
                        <div className="news-story-copy">
                          <p className="news-summary">{newsLead(lead)}</p>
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
                            onReference={followReference}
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
                            onReference={followReference}
                          />
                          <RumorBadge item={item} />

                          <button
                            type="button"
                            className="news-headline-link news-secondary-headline"
                            data-open-article={item.id}
                            onClick={() => handleOpenArticle(item.id)}
                          >
                            {newsHeadline(item)}
                          </button>

                          <div className="news-story-body">
                            <p className="news-summary news-story-copy">{newsLead(item)}</p>
                            {protagonist && (
                              <EditorialPortrait
                                person={protagonist}
                                state={state}
                                variant="secondary"
                                onReference={followReference}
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
                                    onClick={() => followReference(nationRef)}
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
                                  onClick={() => followReference(nationRef)}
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
                              data-open-article={item.id}
                              onClick={() => handleOpenArticle(item.id)}
                            >
                              {newsHeadline(item)}
                            </button>
                          </div>

                          {protagonist && (
                            <EditorialPortrait
                              person={protagonist}
                              state={state}
                              variant="dispatch"
                              showCaption={false}
                              onReference={followReference}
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
