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
import type { GameState, NewsReference, OpinionModifier } from '../game/types';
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
  onReference?: (reference: NewsReference) => void;
  onOpenOrganization?: (
    sectionId: RelatedOrganizationSummary['directorySectionId'],
    organizationId: string,
  ) => void;
}

function isValidIssueId(id: string | undefined): id is CivicIssue {
  return Boolean(id && (CIVIC_ISSUES as readonly string[]).includes(id));
}

const factorHelp: Partial<Record<string, string>> = {
  situacion: 'Parte de la preocupación habitual por este asunto y la ajusta según los datos del país que tienen relación con él.',
  debate: 'Las propuestas que se están debatiendo en el Parlamento pueden dar más presencia al asunto en la conversación pública.',
  malestar: 'Reúne la influencia de las organizaciones con voz en este asunto. Tiene en cuenta su interés, su valoración y si están movilizadas.',
  inercia: 'Recoge la distancia entre los factores de hoy y la preocupación que ya se ha acumulado. Los acontecimientos y las reacciones cambian el nivel a ritmos distintos.',
  partida: 'Punto de partida del cálculo de la satisfacción. Los aportes de las demás filas explican el valor vigente.',
  preocupacion: 'Cuando un problema sigue preocupando durante un tiempo, puede bajar la satisfacción con la respuesta que recibe.',
  evolucion: 'Recoge la diferencia entre los factores actuales y la satisfacción que ha resultado de su evolución y las reacciones anteriores.',
};

function readableFactors(modifiers: OpinionModifier[]) {
  return modifiers.filter(factor => factor.value !== 0).map(factor => ({
    ...factor, detail: factorHelp[factor.id] ?? factor.detail,
  }));
}

export function PublicOpinionWindow({
  state,
  focusId,
  onClose,
  onMeet,
  onReference,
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
  const concernFactors = readableFactors(concern.modifiers);
  const satisfactionFactors = readableFactors(satisfaction.modifiers);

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
            {nation?.name ?? state.playerNationId} · {formatCalendarDateLong(state.currentDate)}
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
        <p className="po-reading-note">Un asunto puede preocupar mucho y, al mismo tiempo, recibir una valoración favorable. La preocupación indica cuánto pesa en la vida pública. La satisfacción recoge cómo se valoran la situación y las medidas adoptadas en ese ámbito.</p>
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
                {selectedRow.trendSymbol} {selectedRow.trendState === 'rising' ? 'Preocupación al alza' : selectedRow.trendState === 'falling' ? 'Preocupación a la baja' : 'Preocupación estable'}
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
                          La escala va de 0 a 100. Un valor alto indica que el asunto ocupa un lugar importante en el debate público.
                        </span>
                        <ModifierRows modifiers={concernFactors} direction="lower-is-better" onReference={onReference} />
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
                          La escala va de 0 a 100. La cifra recoge la valoración actual de este asunto, en la que influyen sus resultados, las medidas y las reacciones que suscitan.
                        </span>
                        <ModifierRows modifiers={satisfactionFactors} direction="higher-is-better" onReference={onReference} />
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
                <span className="po-factors-hint">Aportes en puntos sobre 100</span>
              </div>
              {concernFactors.length > 0 ? (
                <ModifierRows modifiers={concernFactors} direction="lower-is-better" onReference={onReference} />
              ) : (
                <p className="po-scale-note" style={{ margin: 0 }}>Por ahora, el desglose no recoge aportes que eleven o reduzcan la preocupación por este asunto.</p>
              )}
            </div>

            {/* Satisfaction factors (semantic: higher-is-better -> reference neutral, + is green, - is red) */}
            <div className="po-factors-block" data-testid="po-satisfaction-factors">
              <div className="po-factors-head">
                <h3>Factores de satisfacción</h3>
                <span className="po-factors-hint">Aportes en puntos sobre 100</span>
              </div>
              {satisfactionFactors.length > 0 ? (
                <ModifierRows modifiers={satisfactionFactors} direction="higher-is-better" onReference={onReference} />
              ) : (
                <p className="po-scale-note" style={{ margin: 0 }}>Por ahora, el desglose no recoge aportes que cambien la valoración de este asunto.</p>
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
                  El malestar de los colectivos aporta{' '}
                  <Explain title="Aporte a la preocupación ciudadana" content={<>
                    <span className="tooltip-copy">Cuenta tanto el descontento como la movilización de las organizaciones, según el interés que tienen en este asunto.</span>
                    <span className="tooltip-copy">Los colectivos de la lista suman {formatModifierValue(relatedOrgs.displayedUnrestSum)} puntos en los importes que se muestran.</span>
                    {relatedOrgs.otherOrganizationsCount > 0 && <span className="tooltip-copy">
                      El total incluye {formatModifierValue(relatedOrgs.otherUnrestContribution)} puntos de {relatedOrgs.otherOrganizationsCount}{' '}
                      {relatedOrgs.otherOrganizationsCount === 1 ? 'organización con un interés menor' : 'organizaciones con un interés menor'}.
                    </span>}
                    {relatedOrgs.roundingAdjustment !== 0 && <span className="tooltip-copy">
                      Redondear el total y los aportes por separado deja una diferencia de {formatModifierValue(relatedOrgs.roundingAdjustment)} puntos.
                    </span>}
                  </>}><strong className="semantic-unfavorable">{formatModifierValue(relatedOrgs.totalUnrestContribution)}</strong></Explain>{' '}
                  puntos a la preocupación por este asunto.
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
                                  Valoración vigente de la organización, en una escala de 0 a 100.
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
                            <Explain title="Interés en este asunto" content="Indica cuánto le importa este asunto al colectivo. Puede darle prioridad aunque mantenga una posición crítica.">
                              Interés <strong>{item.interestLabel.toLocaleLowerCase('es')}</strong>
                            </Explain>
                          </span>
                          <span>
                            <Explain title="Alcance de la organización" content="Capacidad del colectivo para hacer oír su posición. Se expresa en una escala de 0 a 100.">
                              Alcance <strong>{item.reach}/100</strong>
                            </Explain>
                          </span>
                          <span>
                            <strong className={mobTone}>{item.mobilizationLabel}</strong>
                          </span>
                          {item.unrestContribution > 0 && (
                            <span>
                              <Explain title="Aporte del colectivo" content="Puntos de preocupación que aporta esta organización según su interés, valoración y movilización actuales.">
                                Aporta <strong className="semantic-unfavorable">{formatModifierValue(item.unrestContribution)}</strong>
                              </Explain>
                            </span>
                          )}
                        </div>

                        <div className="po-org-rep">
                          {item.representative ? (
                            <button type="button" className="po-org-rep-btn" onClick={() => onMeet(item.representative!.id)}
                              aria-label={`Consultar ficha de ${item.representative.name}, representante de ${item.group.name}`}>
                              <span className="po-org-rep-portrait" aria-hidden="true">
                                <CharacterPortrait person={{ ...item.representative, gender: institutionalGender(state.playerNationId, item.representative) }} />
                              </span>
                              <span className="po-org-rep-text">
                                <strong>{item.representative.name}</strong>
                                <small>{item.representative.role}</small>
                              </span>
                              <ChevronRight size={14} aria-hidden="true" style={{ color: '#a7afb9', flexShrink: 0 }} />
                            </button>
                          ) : (
                            <span className="po-org-no-rep">
                              En este momento no hay un representante disponible.
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="po-scale-note" style={{ margin: 0 }}>
                  Las organizaciones registradas apenas han dado prioridad a este asunto. Puede seguir su evolución en el indicador de preocupación.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Dedicated Bottom Section: Electorate Ideological Orientation (two real axes, categorical colors) */}
        <section className="po-ideology-section" aria-label="Orientación ideológica de la población" data-testid="po-ideology-section">
          <div className="po-section-head" style={{ marginBottom: 4 }}>
            <h2>Orientación ideológica de la población</h2>
            <span className="po-count">Escala de −100 a +100</span>
          </div>
          <p className="po-ideology-intro">
            Estas cifras describen cómo se reparten las preferencias del electorado en economía y en cuestiones sociales y culturales. Pueden cambiar con la legislación y el clima social. La intención de voto y la popularidad se consultan por separado.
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
