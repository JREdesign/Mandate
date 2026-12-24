import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, MessageSquareText, Search, X } from 'lucide-react';
import { formatCalendarDateLong, formatCalendarDateShort } from '../game/calendar';
import { CIVIC_ISSUES, type CivicIssue } from '../game/issues';
import { concernExplanation, satisfactionExplanation } from '../game/opinions';
import {
  buildIdeologyAxes,
  buildIssueSummaryRow,
  formatIndexScore,
  formatModifierValue,
  relatedOrganizationsForIssue,
  semanticToneClassName,
  sortAndFilterIssues,
  topConcernIssues,
  type IssueSortMode,
  type RelatedOrganizationSummary,
} from '../game/publicOpinion';
import { institutionalGender } from '../game/constitution/profiles';
import type { GameState } from '../game/types';
import { AffiliationLogo } from './AffiliationLogo';
import { Explain, ModifierRows } from './Explain';
import { CharacterPortrait } from './LeaderBadgeCard';
import { renderIssueIcon } from './PublicOpinionSummary';
import { useDraggableWindow } from './useDraggableWindow';
import './publicOpinion.css';

interface PublicOpinionWindowProps {
  state: GameState;
  focusId?: string;
  onClose: () => void;
  onMeet: (contactId: string) => void;
  onOpenOrganization?: (
    sectionId: RelatedOrganizationSummary['directorySectionId'],
    organizationId: string,
  ) => void;
}

function isValidIssueId(id: string | undefined): id is CivicIssue {
  return Boolean(id && (CIVIC_ISSUES as readonly string[]).includes(id));
}

export function PublicOpinionWindow({
  state,
  focusId,
  onClose,
  onMeet,
  onOpenOrganization,
}: PublicOpinionWindowProps) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<IssueSortMode>('concern');

  const initialIssue = useMemo<CivicIssue>(() => {
    if (isValidIssueId(focusId)) return focusId;
    return topConcernIssues(state, 1)[0]?.id ?? 'vivienda';
  }, [focusId]);

  const [selectedId, setSelectedId] = useState<CivicIssue>(initialIssue);
  const lastFocusRef = useRef<string | undefined>(focusId);

  // Sync only when external focusId changes — never reset user's selection during live clock ticks
  useEffect(() => {
    if (lastFocusRef.current === focusId) return;
    lastFocusRef.current = focusId;
    if (isValidIssueId(focusId)) {
      setSelectedId(focusId);
    }
  }, [focusId]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const nation = state.nations[state.playerNationId];

  const filteredIssues = useMemo(
    () => sortAndFilterIssues(state, query, sortBy),
    [state, query, sortBy],
  );

  const selectedRow = useMemo(
    () => buildIssueSummaryRow(state, selectedId),
    [state, selectedId],
  );

  const concern = useMemo(
    () => concernExplanation(state, selectedId),
    [state, selectedId],
  );

  const satisfaction = useMemo(
    () => satisfactionExplanation(state, selectedId),
    [state, selectedId],
  );

  const relatedOrgs = useMemo(
    () => relatedOrganizationsForIssue(state, selectedId),
    [state, selectedId],
  );

  const ideologyAxes = useMemo(
    () => buildIdeologyAxes(state),
    [state],
  );

  const ideologyHistory = state.civic.ideology.history;

  return (
    <section
      ref={windowRef}
      role="dialog"
      aria-label="Opinión pública"
      data-map-ui="true"
      data-testid="public-opinion-window"
      onPointerDown={event => event.stopPropagation()}
      onWheel={event => event.stopPropagation()}
      className="po-window"
    >
      <header className="po-header" {...dragHandle}>
        <span className="po-header-emblem" aria-hidden="true">
          <MessageSquareText size={20} />
        </span>
        <div className="po-title-group">
          <h1>Opinión pública</h1>
          <div className="po-subtitle">
            {nation?.name ?? state.playerNationId} · Situación social y ciudadana · {formatCalendarDateLong(state.currentDate)}
          </div>
        </div>
        <button
          type="button"
          className="po-close"
          aria-label="Cerrar Opinión pública"
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </button>
      </header>

      <div className="po-content atlas-scroll">
        {/* Main two-column workspace */}
        <div className="po-main-grid">
          {/* Left Column: Complete Citizen Issues Directory */}
          <section aria-label="Inquietudes ciudadanas">
            <div className="po-section-head">
              <h2>Inquietudes ciudadanas</h2>
              <span className="po-count" data-testid="po-issue-count">
                {query.trim()
                  ? `${filteredIssues.length} de ${CIVIC_ISSUES.length} asuntos`
                  : `${CIVIC_ISSUES.length} asuntos`}
              </span>
            </div>

            <div className="po-controls">
              <label className="po-search-wrap">
                <Search size={14} aria-hidden="true" />
                <input
                  type="search"
                  aria-label="Buscar asunto ciudadano"
                  placeholder="Buscar asunto…"
                  value={query}
                  onChange={event => setQuery(event.target.value)}
                />
              </label>

              <select
                aria-label="Ordenar inquietudes"
                className="po-sort-select"
                value={sortBy}
                onChange={event => setSortBy(event.target.value as IssueSortMode)}
              >
                <option value="concern">Mayor preocupación</option>
                <option value="satisfaction">Menor satisfacción</option>
              </select>
            </div>

            <div className="po-list-head" aria-hidden="true">
              <span>Asunto</span>
              <span className="po-col-concern">Preocupación</span>
              <span className="po-col-satisfaction">Satisfacción</span>
            </div>

            {filteredIssues.length > 0 ? (
              <ul className="po-issue-list atlas-scroll" data-testid="po-issue-list">
                {filteredIssues.map(row => {
                  const selected = row.id === selectedId;
                  return (
                    <li key={row.id}>
                      <button
                        type="button"
                        className="po-issue-row"
                        aria-pressed={selected}
                        data-issue-id={row.id}
                        onClick={() => setSelectedId(row.id)}
                      >
                        <div className="po-issue-top">
                          <span className="po-issue-name">
                            {renderIssueIcon(row.iconKey, 14)}
                            <span className="po-issue-name-text">{row.name}</span>
                          </span>
                          <span
                            className="po-issue-val semantic-unfavorable"
                            title={`Preocupación: ${formatIndexScore(row.concern, 1)} / 100 · ${row.trendLabel}`}
                          >
                            {formatIndexScore(row.concern, 1)}
                            <span className={`po-trend-arrow ${semanticToneClassName(row.trendTone)}`}>
                              {row.trendSymbol}
                            </span>
                          </span>
                          <span
                            className="po-issue-val semantic-favorable"
                            title={`Satisfacción: ${formatIndexScore(row.satisfaction, 1)} / 100`}
                          >
                            {formatIndexScore(row.satisfaction, 1)}
                          </span>
                        </div>
                        <div className="po-bars-dual" aria-hidden="true">
                          <span className="po-bar-track">
                            <span className="po-bar-fill-concern" style={{ width: `${row.concern}%` }} />
                          </span>
                          <span className="po-bar-track">
                            <span className="po-bar-fill-satisfaction" style={{ width: `${row.satisfaction}%` }} />
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="po-scale-note" role="status">
                No se han encontrado asuntos que coincidan con «{query}».
              </p>
            )}

            <p className="po-scale-note">
              Índices independientes de 0 a 100. La preocupación refleja relevancia y tensión social; la satisfacción mide valoración ciudadana de la gestión.
            </p>
          </section>

          {/* Right Column: Selected Issue Analysis */}
          <section className="po-detail-panel" aria-label="Análisis de la inquietud" data-testid="po-detail-panel">
            <div className="po-detail-head">
              <div className="po-detail-title">
                <span className="po-detail-icon-box" aria-hidden="true">
                  {renderIssueIcon(selectedRow.iconKey, 17, '')}
                </span>
                <h2 data-testid="po-selected-title">{selectedRow.name}</h2>
              </div>
              <span
                className={`po-detail-trend ${semanticToneClassName(selectedRow.trendTone)}`}
                title={selectedRow.trendLabel}
              >
                {selectedRow.trendSymbol} {selectedRow.trendState === 'rising' ? 'Al alza' : selectedRow.trendState === 'falling' ? 'A la baja' : 'Estable'}
              </span>
            </div>

            {/* Hero dual metrics */}
            <div className="po-hero-metrics">
              <div>
                <div className="po-hero-metric-label">Preocupación ciudadana</div>
                <div className="po-hero-value-row">
                  <Explain
                    title={`Preocupación por ${selectedRow.name}`}
                    content={
                      <>
                        <span className="tooltip-subtitle">
                          Nivel vigente: {formatIndexScore(selectedRow.concern, 1)} / 100 · Objetivo: {formatIndexScore(concern.value, 1)}
                        </span>
                        <ModifierRows modifiers={concern.modifiers} direction="lower-is-better" />
                      </>
                    }
                  >
                    <span className="po-hero-number semantic-unfavorable" data-testid="po-detail-concern">
                      {formatIndexScore(selectedRow.concern, 1)}
                    </span>
                  </Explain>
                  <span className="po-hero-denom">/ 100</span>
                </div>
                <div className="po-bar-track large" aria-hidden="true">
                  <span className="po-bar-fill-concern" style={{ width: `${selectedRow.concern}%` }} />
                </div>
              </div>

              <div>
                <div className="po-hero-metric-label">Satisfacción ciudadana</div>
                <div className="po-hero-value-row">
                  <Explain
                    title={`Satisfacción con ${selectedRow.name}`}
                    content={
                      <>
                        <span className="tooltip-subtitle">
                          Nivel vigente: {formatIndexScore(selectedRow.satisfaction, 1)} / 100 · Objetivo: {formatIndexScore(satisfaction.value, 1)}
                        </span>
                        <ModifierRows modifiers={satisfaction.modifiers} direction="higher-is-better" />
                      </>
                    }
                  >
                    <span className="po-hero-number semantic-favorable" data-testid="po-detail-satisfaction">
                      {formatIndexScore(selectedRow.satisfaction, 1)}
                    </span>
                  </Explain>
                  <span className="po-hero-denom">/ 100</span>
                </div>
                <div className="po-bar-track large" aria-hidden="true">
                  <span className="po-bar-fill-satisfaction" style={{ width: `${selectedRow.satisfaction}%` }} />
                </div>
              </div>
            </div>

            {/* Concern factors (semantic: lower-is-better -> + is red, - is green) */}
            <div className="po-factors-block" data-testid="po-concern-factors">
              <div className="po-factors-head">
                <h3>Factores de preocupación</h3>
                <span className="po-factors-hint">Subir preocupa · Bajar alivia</span>
              </div>
              {concern.modifiers.length > 0 ? (
                <ModifierRows modifiers={concern.modifiers} direction="lower-is-better" />
              ) : (
                <p className="po-scale-note" style={{ margin: 0 }}>Sin factores activos de preocupación registrados.</p>
              )}
            </div>

            {/* Satisfaction factors (semantic: higher-is-better -> reference neutral, + is green, - is red) */}
            <div className="po-factors-block" data-testid="po-satisfaction-factors">
              <div className="po-factors-head">
                <h3>Factores de satisfacción</h3>
                <span className="po-factors-hint">Subir mejora · Bajar empeora</span>
              </div>
              {satisfaction.modifiers.length > 0 ? (
                <ModifierRows modifiers={satisfaction.modifiers} direction="higher-is-better" />
              ) : (
                <p className="po-scale-note" style={{ margin: 0 }}>Sin factores activos de satisfacción registrados.</p>
              )}
            </div>

            {/* Related organizations below factors */}
            <div className="po-orgs-block" data-testid="po-related-orgs">
              <div className="po-factors-head">
                <h3>Colectivos relacionados</h3>
                <span className="po-count">
                  {relatedOrgs.items.length} {relatedOrgs.items.length === 1 ? 'organización' : 'organizaciones'}
                </span>
              </div>

              {relatedOrgs.totalUnrestContribution > 0 && (
                <p className="po-unrest-note" data-testid="po-unrest-note">
                  Malestar agregado de colectivos sobre este asunto:{' '}
                  <strong className="semantic-unfavorable">{formatModifierValue(relatedOrgs.totalUnrestContribution)}</strong>{' '}
                  puntos de preocupación
                  {relatedOrgs.otherOrganizationsCount > 0 && relatedOrgs.otherUnrestContribution > 0 && (
                    <>
                      {' '}· Otros {relatedOrgs.otherOrganizationsCount}{' '}
                      {relatedOrgs.otherOrganizationsCount === 1 ? 'colectivo no mostrado' : 'colectivos no mostrados'}:{' '}
                      <strong className="semantic-unfavorable">{formatModifierValue(relatedOrgs.otherUnrestContribution)}</strong>
                    </>
                  )}
                  {relatedOrgs.roundingAdjustment !== 0 && (
                    <>
                      {' '}· Ajuste por redondeo:{' '}
                      <span className="semantic-neutral">{formatModifierValue(relatedOrgs.roundingAdjustment)}</span>
                    </>
                  )}
                  .
                </p>
              )}

              {relatedOrgs.items.length > 0 ? (
                <ul className="po-org-list atlas-scroll">
                  {relatedOrgs.items.map(item => {
                    const opinionTone = item.opinion.value >= 60
                      ? 'semantic-favorable'
                      : item.opinion.value < 40
                        ? 'semantic-unfavorable'
                        : 'semantic-neutral';
                    const mobTone = item.mobilization === 'calma' ? 'semantic-neutral' : 'semantic-unfavorable';

                    return (
                      <li key={item.group.id} className="po-org-item">
                        <div className="po-org-top">
                          <div className="po-org-identity">
                            <AffiliationLogo
                              name={item.group.name}
                              color={item.group.color}
                              logoUrl={item.group.logoUrl}
                              kind={item.group.kind}
                              description={item.group.description}
                              members={item.group.members}
                              reach={item.group.reach}
                            />
                            <div style={{ minWidth: 0 }}>
                              {onOpenOrganization ? (
                                <button
                                  type="button"
                                  className="po-org-name-btn"
                                  onClick={() => onOpenOrganization(item.directorySectionId, item.group.id)}
                                >
                                  {item.group.name}
                                </button>
                              ) : (
                                <span className="po-org-name-static">{item.group.name}</span>
                              )}
                              <span className="po-org-kind">{item.group.kind}</span>
                            </div>
                          </div>

                          <Explain
                            title={`Valoración de ${item.group.name}`}
                            content={
                              <>
                                <span className="tooltip-subtitle">
                                  Apoyo al Gobierno: {formatIndexScore(item.opinion.value, 0)} / 100
                                </span>
                                <ModifierRows modifiers={item.opinion.modifiers} direction="higher-is-better" />
                              </>
                            }
                          >
                            <span className={`po-org-opinion ${opinionTone}`}>
                              {formatIndexScore(item.opinion.value, 0)}/100
                            </span>
                          </Explain>
                        </div>

                        <div className="po-org-meta">
                          <span>
                            Interés: <strong>{item.interestLabel}</strong>
                          </span>
                          <span>
                            Alcance: <strong>{item.reach}/100</strong>
                          </span>
                          <span>
                            Estado: <strong className={mobTone}>{item.mobilizationLabel}</strong>
                          </span>
                          {item.unrestContribution > 0 && (
                            <span>
                              Malestar: <strong className="semantic-unfavorable">{formatModifierValue(item.unrestContribution)}</strong>
                            </span>
                          )}
                        </div>

                        <div className="po-org-rep">
                          {item.representative ? (
                            <button
                              type="button"
                              className="po-org-rep-btn"
                              aria-label={`Consultar ficha de ${item.representative.name}, representante de ${item.group.name}`}
                              onClick={() => onMeet(item.representative!.id)}
                            >
                              <span className="po-org-rep-portrait" aria-hidden="true">
                                <CharacterPortrait
                                  person={{
                                    ...item.representative,
                                    gender: institutionalGender(state.playerNationId, item.representative),
                                  }}
                                />
                              </span>
                              <span className="po-org-rep-text">
                                <strong>{item.representative.name}</strong>
                                <small>{item.representative.role}</small>
                              </span>
                              <ChevronRight size={14} aria-hidden="true" style={{ color: '#a7afb9', flexShrink: 0 }} />
                            </button>
                          ) : (
                            <span className="po-org-no-rep">
                              Sin representante directo accesible en la agenda actual.
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="po-scale-note" style={{ margin: 0 }}>
                  Ninguna organización registrada mantiene interés prioritario específico en este asunto.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Dedicated Bottom Section: Electorate Ideological Orientation (two real axes, categorical colors) */}
        <section className="po-ideology-section" aria-label="Orientación ideológica de la población" data-testid="po-ideology-section">
          <div className="po-section-head" style={{ marginBottom: 4 }}>
            <h2>Orientación ideológica de la población</h2>
            <span className="po-count">Escala estructural (−100 a +100)</span>
          </div>
          <p className="po-ideology-intro">
            Distribución ideológica del electorado en dos ejes independientes. Evoluciona a medio plazo con la legislación y el clima social; es distinta de la intención de voto, la afiliación partidista o la popularidad del Gobierno.
          </p>

          <div className="po-ideology-grid">
            {ideologyAxes.map(axis => (
              <div key={axis.id} className="po-ideology-axis">
                <div className="po-axis-head">
                  <h3>{axis.title}</h3>
                  <Explain
                    title={axis.title}
                    content={`Media actual del electorado en ${axis.title.toLowerCase()}: ${axis.mean > 0 ? '+' : ''}${axis.mean.toLocaleString('es-ES', { maximumFractionDigits: 1 })} en escala de −100 (${axis.leftPole}) a +100 (${axis.rightPole}).`}
                  >
                    <span className="po-axis-mean">
                      {axis.positionLabel} · <strong>{axis.mean > 0 ? '+' : ''}{axis.mean.toLocaleString('es-ES', { maximumFractionDigits: 1 })}</strong>
                    </span>
                  </Explain>
                </div>

                <div className="po-axis-poles" aria-hidden="true">
                  <span>{axis.leftPole}</span>
                  <span>Centro</span>
                  <span>{axis.rightPole}</span>
                </div>

                <div className="po-axis-bar" role="img" aria-label={`Distribución en ${axis.title}`}>
                  {axis.segments.map(seg => (
                    <span
                      key={seg.id}
                      className="po-axis-seg"
                      style={{ width: `${Math.max(0, seg.share)}%`, background: seg.color }}
                      title={`${seg.label}: ${Math.round(seg.share)} %`}
                    >
                      {seg.share >= 10 ? `${Math.round(seg.share)} %` : ''}
                    </span>
                  ))}
                </div>

                <div className="po-axis-legend">
                  {axis.segments.map(seg => (
                    <span key={seg.id} className="po-axis-legend-item">
                      <span className="po-axis-swatch" style={{ background: seg.color }} aria-hidden="true" />
                      <span>{seg.label}</span>
                      <strong>{Math.round(seg.share)} %</strong>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {ideologyHistory.length > 1 && (
            <details className="ns-detail" style={{ marginTop: 16 }}>
              <summary>Evolución histórica mensual de los ejes ideológicos</summary>
              <div className="ns-table-wrap">
                <table className="ns-table">
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Eje económico</th>
                      <th>Eje social y cultural</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ideologyHistory.slice(-12).reverse().map(point => (
                      <tr key={point.date}>
                        <td>{formatCalendarDateShort(point.date)}</td>
                        <td>{point.economic > 0 ? '+' : ''}{point.economic.toFixed(1).replace('.', ',')}</td>
                        <td>{point.social > 0 ? '+' : ''}{point.social.toFixed(1).replace('.', ',')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </section>
      </div>

      <footer className="po-footer">
        <span>Opinión pública · Inquietudes ciudadanas, colectivos y orientación ideológica</span>
        <span>MANDATE</span>
      </footer>
    </section>
  );
}
