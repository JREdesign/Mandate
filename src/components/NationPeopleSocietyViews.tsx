import { useMemo } from 'react';
import { Landmark, Map as MapIcon } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { ASYLUM_ADMIN_WEIGHTS_NOTE, INTERIOR_CONCEPTS, formatDataPeriod } from '../game/concepts';
import { latestEconomy, unemploymentRate } from '../game/economy/accounts';
import { count as sumCounts } from '../game/economy/labor';
import { corruptionFactors, corruptionIndex } from '../game/integrity';
import { asylumAdminCapacity } from '../game/interior/migration';
import { interiorCut } from '../game/interior/model';
import { crimeCategories, CRIME_CATEGORIES } from '../game/interior/profile';
import { estimatedRate, interiorRegions, recordedRate, solvedShare } from '../game/interior/security';
import { justiceCut, prisonOccupancy } from '../game/justice/model';
import type { MinistryId } from '../game/ministries';
import {
  buildAgeGroups,
  buildDemographicFlows,
  buildLaborComposition,
  buildQualificationComparison,
  buildSectorSlices,
  formatInteger,
  formatPct,
  formatPeopleAbbrev,
  formatPeopleExact,
  formatScore,
  PLANNED_SOCIAL_INDICATORS,
} from '../game/nationState';
import { explainTotal, popularityExplanation } from '../game/opinions';
import type { ThematicLayerId } from '../game/thematicLayers';
import type { CivicIssue, GameState, NewsReference } from '../game/types';
import { Explain, ModifierRows } from './Explain';
import { CompactPublicOpinionSummary } from './PublicOpinionSummary';
import {
  CompositionBar,
  DemographicFlowDiagram,
  DetailDisclosure,
  HistoryChart,
  IndexMeter,
  InteractiveDonut,
  RankingBars,
  type HistoryPoint,
} from './NationVisuals';

export interface PeopleSocietyProps {
  state: GameState;
  focusItemId?: string;
  subFocus?: string;
  onMeet: (contactId: string) => void;
  onOpenRegion?: (regionId: string) => void;
  onOpenMinistry?: (ministryId: MinistryId) => void;
  onReference?: (reference: NewsReference) => void;
  onOpenPublicOpinion?: (issueId?: CivicIssue) => void;
  onOpenThematicLayer?: (layerId: ThematicLayerId) => void;
}

// ---------------------------------------------------------------------------
// 4. EMPLEO
// ---------------------------------------------------------------------------

export function NationEmploymentSubject({
  state,
  onOpenRegion,
  onOpenMinistry,
}: PeopleSocietyProps) {
  const economy = state.territorialEconomy;
  if (!economy) return <p className="ns-note">Sin datos territoriales del mercado laboral.</p>;

  const snapshot = latestEconomy(economy);
  const national = snapshot.national;
  const labor = useMemo(() => buildLaborComposition(national), [national]);
  const sectors = useMemo(
    () => buildSectorSlices(national).sort((a, b) => b.employed - a.employed),
    [national],
  );
  const qualifications = useMemo(
    () => buildQualificationComparison(economy, snapshot),
    [economy, snapshot],
  );

  const regionalUnemployment = useMemo(
    () => Object.entries(snapshot.regions)
      .map(([id, fig]) => ({
        id,
        name: economy.regions[id]?.name ?? id,
        rate: unemploymentRate(fig),
        vacancies: sumCounts(fig.vacancies),
        employed: sumCounts(fig.employed),
        active: sumCounts(fig.active),
      }))
      .sort((a, b) => b.rate - a.rate),
    [economy, snapshot],
  );

  const monthlyLaborHistory: HistoryPoint[] = useMemo(() => {
    if (economy.history.monthly.length < 1) return [];
    return [economy.history.initial, ...economy.history.monthly].map(snap => ({
      date: snap.date,
      label: formatCalendarDateShort(snap.date),
      values: {
        unemployment: unemploymentRate(snap.national),
        employedM: sumCounts(snap.national.employed) / 1_000_000,
      },
    }));
  }, [economy]);

  const annualLaborHistory: HistoryPoint[] = useMemo(() => {
    if (economy.history.annual.length < 1) return [];
    return [economy.history.initial, ...economy.history.annual].map(snap => ({
      date: snap.date,
      label: snap.date.slice(0, 4),
      values: {
        unemployment: unemploymentRate(snap.national),
        employedM: sumCounts(snap.national.employed) / 1_000_000,
      },
    }));
  }, [economy]);

  return (
    <div data-testid="nation-view-empleo">
      {/* Top labor market summary & dual denominator composition */}
      <div className="ns-section ns-columns">
        <section>
          <div className="ns-eyebrow">Mercado laboral</div>
          <div className="ns-hero">
            <Explain
              title="Tasa de desempleo"
              content={`${formatPeopleExact(labor.unemployed, 'desempleados')} sobre ${formatPeopleExact(labor.active, 'activos')}.`}
            >
              {formatPct(labor.unemploymentRate, 1)}
            </Explain>
          </div>
          <div className="ns-label">Tasa de desempleo sobre población activa</div>

          <div className="ns-bar-label">
            <span>Composición de la población activa</span>
            <strong>{formatPeopleAbbrev(labor.active)}</strong>
          </div>
          <CompositionBar
            segments={[
              {
                id: 'employed',
                label: 'Ocupados',
                share: labor.employmentOverActive,
                color: '#729b85',
                exactLabel: formatPeopleExact(labor.employed, 'ocupados'),
              },
              {
                id: 'unemployed',
                label: 'Desempleados',
                share: labor.unemploymentRate,
                color: '#b77565',
                exactLabel: formatPeopleExact(labor.unemployed, 'desempleados'),
              },
            ]}
          />
        </section>

        <section>
          <h2>Población en edad laboral</h2>
          <div className="ns-metric-row" style={{ marginTop: 8 }}>
            <div>
              <div className="ns-hero-small">{formatPeopleAbbrev(labor.employed)}</div>
              <div className="ns-label">Ocupados ({formatPct(labor.employmentOverActive, 1)} de activos)</div>
            </div>
            <div>
              <div className="ns-hero-small">{formatInteger(labor.vacancies)}</div>
              <div className="ns-label">Vacantes abiertas</div>
            </div>
            <div>
              <div className={`ns-hero-small ${qualifications.totalShortage > 0 ? 'ns-negative' : ''}`}>
                {formatInteger(qualifications.totalShortage)}
              </div>
              <div className="ns-label">Escasez local efectiva</div>
            </div>
          </div>

          <div className="ns-bar-label" style={{ marginTop: 14 }}>
            <span>Distribución sobre población en edad laboral</span>
            <strong>{formatPeopleAbbrev(labor.workingAge)}</strong>
          </div>
          <CompositionBar
            segments={[
              {
                id: 'wa-emp',
                label: 'Ocupados',
                share: labor.employedOverWorkingAge,
                color: '#729b85',
                exactLabel: formatPeopleExact(labor.employed, 'ocupados'),
              },
              {
                id: 'wa-unemp',
                label: 'Desempleados',
                share: labor.unemployedOverWorkingAge,
                color: '#b77565',
                exactLabel: formatPeopleExact(labor.unemployed, 'desempleados'),
              },
              {
                id: 'wa-inact',
                label: 'Inactivos',
                share: labor.inactiveOverWorkingAge,
                color: '#536975',
                exactLabel: formatPeopleExact(labor.inactive, 'inactivos'),
              },
            ]}
          />
        </section>
      </div>

      {/* Sector employment + Qualification availability vs productive needs (common scale!) */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Empleo por actividad</h2>
          <p className="ns-note" style={{ marginTop: 4, marginBottom: 12 }}>
            Trabajadores ocupados por gran sector productivo
          </p>
          <RankingBars
            items={sectors.map(s => ({
              id: s.sector,
              label: s.label,
              value: s.employed,
              displayValue: `${formatPeopleAbbrev(s.employed, { compactMillions: true })} · ${formatPct(s.employmentShare, 1)}`,
              tooltip: formatPeopleExact(s.employed, 'ocupados'),
            }))}
            color="#7497a8"
          />
        </section>

        <section>
          <h2>Disponibilidad y necesidades</h2>
          <p className="ns-note" style={{ marginTop: 4, marginBottom: 12 }}>
            Escala común en personas: desempleados disponibles frente a vacantes abiertas por cualificación.
            Puede coexistir paro en un tramo con escasez local en otro.
          </p>

          {qualifications.rows.map(row => (
            <div key={row.grade} className="ns-qual-group">
              <h4>
                <span>{row.label}</span>
                {row.shortage > 0 && <small>Escasez local: {formatInteger(row.shortage)} pers.</small>}
              </h4>
              <div className="ns-qual-track">
                <span>Disponibles</span>
                <div className="ns-bar">
                  <span style={{ width: `${(row.unemployed / qualifications.scaleMax) * 100}%`, background: '#7497a8' }} />
                </div>
                <strong title={formatPeopleExact(row.unemployed, 'desempleados disponibles')}>
                  {formatPeopleAbbrev(row.unemployed, { compactMillions: true })}
                </strong>
              </div>
              <div className="ns-qual-track">
                <span>Vacantes</span>
                <div className="ns-bar">
                  <span style={{ width: `${(row.vacancies / qualifications.scaleMax) * 100}%`, background: '#b6a486' }} />
                </div>
                <strong title={formatPeopleExact(row.vacancies, 'vacantes abiertas')}>
                  {formatPeopleAbbrev(row.vacancies, { compactMillions: true })}
                </strong>
              </div>
            </div>
          ))}

          {onOpenMinistry && (
            <div className="ns-subnav" style={{ marginTop: 14 }}>
              <button type="button" onClick={() => onOpenMinistry('trabajo')}>
                <Landmark size={13} aria-hidden="true" /> Ministerio de Trabajo
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Historical unemployment + Regional differences */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Evolución del desempleo</h2>
          <HistoryChart
            monthly={monthlyLaborHistory}
            annual={annualLaborHistory}
            series={[
              { id: 'unemployment', label: 'Desempleo', color: '#d49a88', format: v => formatPct(v, 1) },
            ]}
            emptyMessage="Todavía no existen cierres mensuales suficientes para mostrar la evolución del paro."
          />
        </section>

        <section>
          <h2>Diferencias territoriales</h2>
          <p className="ns-note" style={{ marginTop: 4, marginBottom: 10 }}>
            Regiones con mayor tasa de desempleo
          </p>
          <RankingBars
            items={regionalUnemployment.slice(0, 6).map(r => ({
              id: r.id,
              label: r.name,
              value: r.rate,
              displayValue: `${formatPct(r.rate, 1)} · ${formatInteger(r.vacancies)} vac.`,
              tooltip: `${r.name}: ${formatPeopleExact(r.employed, 'ocupados')} de ${formatPeopleExact(r.active, 'activos')}`,
              onSelect: onOpenRegion ? () => onOpenRegion(r.id) : undefined,
            }))}
            color="#c78e59"
            max={Math.max(regionalUnemployment[0]?.rate ?? 1, 1)}
          />
        </section>
      </div>

      {/* Level 3: Detailed labor table */}
      <DetailDisclosure summary="Información laboral detallada por cualificación y territorio">
        <div className="ns-table-wrap">
          <table className="ns-table">
            <thead>
              <tr>
                <th>Cualificación</th>
                <th>Activos</th>
                <th>Ocupados</th>
                <th>Desempleados</th>
                <th>Vacantes</th>
                <th>Escasez local</th>
              </tr>
            </thead>
            <tbody>
              {qualifications.rows.map(row => (
                <tr key={row.grade}>
                  <td>{row.label}</td>
                  <td>{formatInteger(row.active)}</td>
                  <td>{formatInteger(row.employed)}</td>
                  <td>{formatInteger(row.unemployed)}</td>
                  <td>{formatInteger(row.vacancies)}</td>
                  <td>{formatInteger(row.shortage)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DetailDisclosure>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 5. POBLACIÓN (Demografía + Inmigración)
// ---------------------------------------------------------------------------

export function NationPopulationSubject({
  state,
  subFocus,
  onOpenRegion,
  onOpenMinistry,
  onReference,
}: PeopleSocietyProps) {
  const nation = state.nations[state.playerNationId];
  const economy = state.territorialEconomy;
  const interior = interiorCut(state);
  const ageData = useMemo(() => (economy ? buildAgeGroups(economy) : undefined), [economy]);
  const flows = useMemo(() => (economy ? buildDemographicFlows(economy) : undefined), [economy]);

  const initialPop = economy?.history.initial.national.population;
  const currentPop = ageData ? ageData.total : nation.population * 1_000_000;
  const growthSinceStart = initialPop && initialPop > 0 ? currentPop - initialPop : 0;

  const regionalPop = useMemo(() => {
    if (!economy) return [];
    const snap = latestEconomy(economy);
    return Object.entries(snap.regions)
      .map(([id, fig]) => ({
        id,
        name: economy.regions[id]?.name ?? id,
        population: fig.population,
        share: currentPop > 0 ? (fig.population / currentPop) * 100 : 0,
      }))
      .sort((a, b) => b.population - a.population);
  }, [economy, currentPop]);

  const monthlyPopHistory: HistoryPoint[] = useMemo(() => {
    if (!economy || economy.history.monthly.length < 1) return [];
    return [economy.history.initial, ...economy.history.monthly].map(snap => ({
      date: snap.date,
      label: formatCalendarDateShort(snap.date),
      values: {
        populationM: snap.national.population / 1_000_000,
      },
    }));
  }, [economy]);

  const annualPopHistory: HistoryPoint[] = useMemo(() => {
    if (!economy || economy.history.annual.length < 1) return [];
    return [economy.history.initial, ...economy.history.annual].map(snap => ({
      date: snap.date,
      label: snap.date.slice(0, 4),
      values: {
        populationM: snap.national.population / 1_000_000,
      },
    }));
  }, [economy]);

  const flowPeriodNote = flows?.hasClosing
    ? flows.months === 1
      ? `Último mes cerrado (${formatCalendarDateShort(flows.date)})`
      : `Últimos ${flows.months} meses cerrados`
    : 'Al inicio de la partida todavía no se ha producido el primer cierre demográfico mensual.';

  const migration = interior?.migration;

  return (
    <div data-testid="nation-view-poblacion">
      {/* National population hero + age distribution bar */}
      <div className="ns-section">
        <div className="ns-eyebrow">Población nacional</div>
        <div className="ns-hero">
          <Explain title="Población total residente" content={formatPeopleExact(currentPop, 'habitantes')}>
            {formatPeopleAbbrev(currentPop)}
          </Explain>
        </div>
        <div className="ns-label">
          Habitantes
          {Math.abs(growthSinceStart) >= 1 && (
            <> · Variación acumulada en partida: {formatInteger(growthSinceStart, true)}</>
          )}
        </div>

        {ageData && (
          <>
            <div className="ns-bar-label" style={{ marginTop: 14 }}>
              <span>Distribución por grandes grupos de edad disponibles</span>
            </div>
            <CompositionBar
              segments={ageData.groups.map(group => ({
                id: group.id,
                label: group.label,
                share: group.share,
                color: group.color,
                exactLabel: formatPeopleExact(group.count, 'habitantes'),
              }))}
            />
          </>
        )}
      </div>

      {/* Demographic flow diagram + Demographic composition donut */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Dinámica de la población</h2>
          <p className="ns-note" style={{ marginTop: 4, marginBottom: 12 }}>
            Entradas, salidas y crecimiento neto
          </p>
          {flows ? (
            <DemographicFlowDiagram
              births={flows.births}
              immigration={flows.immigration}
              deaths={flows.deaths}
              emigration={flows.emigration}
              netChange={flows.netChange}
              hasClosing={flows.hasClosing}
              periodNote={flowPeriodNote}
            />
          ) : (
            <p className="ns-note">Flujos demográficos no disponibles para este país.</p>
          )}
        </section>

        <section>
          <h2>Composición demográfica</h2>
          {ageData ? (
            <InteractiveDonut
              slices={ageData.groups.map(g => ({
                id: g.id,
                label: g.label,
                value: g.count,
                share: g.share,
                color: g.color,
                formattedValue: formatPeopleAbbrev(g.count, { compactMillions: true }),
                detail: `${g.label}: ${formatPeopleExact(g.count, 'habitantes')} (${formatPct(g.share, 1)})`,
              }))}
              centerValue={formatPeopleAbbrev(ageData.total, { compactMillions: true })}
              centerLabel="Habitantes"
            />
          ) : (
            <p className="ns-note">Desglose por edad no disponible.</p>
          )}

          <div className="ns-detail" style={{ marginTop: 18 }}>
            <h3>Evolución histórica de la población</h3>
            <HistoryChart
              monthly={monthlyPopHistory}
              annual={annualPopHistory}
              series={[
                { id: 'populationM', label: 'Habitantes', color: '#7497a8', format: v => `${v.toFixed(2).replace('.', ',')} M` },
              ]}
              emptyMessage="La curva histórica de población aparecerá tras los primeros cierres mensuales."
            />
          </div>
        </section>
      </div>

      {/* Immigration & Regional distribution */}
      <div className="ns-section ns-columns">
        <section
          data-nation-subfocus="inmigracion"
          className={subFocus === 'inmigracion' ? 'ns-subfocus-section' : undefined}
        >
          <h2>Inmigración y situación administrativa</h2>
          {migration ? (
            <>
              <div className="ns-metric-row" style={{ marginTop: 8 }}>
                <div>
                  <div className="ns-hero-small">
                    <Explain
                      title={INTERIOR_CONCEPTS.foreignResidents.label}
                      content={`${formatPeopleExact(migration.foreignResidents, 'residentes extranjeros')} (${formatPct(currentPop > 0 ? (migration.foreignResidents / currentPop) * 100 : 0, 1)} de la población). ${INTERIOR_CONCEPTS.foreignResidents.distinction}`}
                    >
                      {formatPeopleAbbrev(migration.foreignResidents)}
                    </Explain>
                  </div>
                  <div className="ns-label">{INTERIOR_CONCEPTS.foreignResidents.label}</div>
                </div>
                <div>
                  <div className="ns-hero-small">
                    <Explain
                      title={INTERIOR_CONCEPTS.irregularResidents.label}
                      content={`${INTERIOR_CONCEPTS.irregularResidents.definition} ${INTERIOR_CONCEPTS.irregularResidents.distinction}`}
                    >
                      {formatInteger(migration.irregularResidents)}
                    </Explain>
                  </div>
                  <div className="ns-label">{INTERIOR_CONCEPTS.irregularResidents.label}</div>
                </div>
              </div>

              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small">
                    <Explain
                      title={INTERIOR_CONCEPTS.asylumPending.label}
                      content={`${INTERIOR_CONCEPTS.asylumPending.definition} ${INTERIOR_CONCEPTS.asylumPending.distinction} ${state.interior ? `Capacidad administrativa actual: ${Math.round(asylumAdminCapacity(state.interior) * 100)} %. ` : ''}${ASYLUM_ADMIN_WEIGHTS_NOTE}`}
                    >
                      {formatInteger(migration.asylumPending)}
                    </Explain>
                  </div>
                  <div className="ns-label">{INTERIOR_CONCEPTS.asylumPending.label}</div>
                </div>
                <div>
                  <div className="ns-hero-small">{formatInteger(migration.regularized)}</div>
                  <div className="ns-label">Regularizaciones (último mes)</div>
                </div>
                <div>
                  <div className="ns-hero-small">{formatInteger(migration.naturalized)}</div>
                  <div className="ns-label">Nacionalizaciones (último mes)</div>
                </div>
              </div>

              <p className="ns-note">
                {formatDataPeriod(interior!.date, interior === state.interior?.opening)}: {formatInteger(migration.entries)} entradas,{' '}
                {formatInteger(migration.irregularEntries)} entradas irregulares, {formatInteger(migration.exits)} salidas,{' '}
                {formatInteger(migration.asylumApplications)} nuevas solicitudes de asilo y {formatInteger(migration.asylumGranted)} concesiones de asilo.
                Las regularizaciones y nacionalizaciones cambian la situación administrativa, no el total de población residente.
              </p>

              {(onReference || onOpenMinistry) && (
                <div className="ns-subnav">
                  {onReference ? (
                    <>
                      <button type="button" onClick={() => onReference({ kind: 'ministry-budget', id: 'interior/migratoria' })}>
                        <Landmark size={13} aria-hidden="true" /> Financiación de Policía migratoria
                      </button>
                      <button type="button" onClick={() => onReference({ kind: 'ministry-tab', id: 'interior/legislacion' })}>
                        <Landmark size={13} aria-hidden="true" /> Leyes de inmigración y asilo
                      </button>
                    </>
                  ) : onOpenMinistry && (
                    <button type="button" onClick={() => onOpenMinistry('interior')}>
                      <Landmark size={13} aria-hidden="true" /> Ministerio del Interior
                    </button>
                  )}
                </div>
              )}
            </>
          ) : (
            <p className="ns-note">Registro migratorio detallado no disponible para este país.</p>
          )}
        </section>

        <section>
          <h2>Distribución territorial</h2>
          <p className="ns-note" style={{ marginTop: 4, marginBottom: 12 }}>
            Regiones más pobladas
          </p>
          {regionalPop.length > 0 ? (
            <RankingBars
              items={regionalPop.slice(0, 6).map(r => ({
                id: r.id,
                label: r.name,
                value: r.population,
                displayValue: `${formatPeopleAbbrev(r.population, { compactMillions: true })} · ${formatPct(r.share, 1)}`,
                tooltip: formatPeopleExact(r.population, 'habitantes'),
                onSelect: onOpenRegion ? () => onOpenRegion(r.id) : undefined,
              }))}
              color="#7497a8"
            />
          ) : (
            <p className="ns-note">Sin desglose territorial disponible.</p>
          )}
        </section>
      </div>

      {regionalPop.length > 0 && (
        <DetailDisclosure summary="Tabla demográfica regional completa">
          <div className="ns-table-wrap">
            <table className="ns-table">
              <thead>
                <tr>
                  <th>Región</th>
                  <th>Habitantes</th>
                  <th>Peso nacional</th>
                </tr>
              </thead>
              <tbody>
                {regionalPop.map(r => (
                  <tr key={r.id}>
                    <td>
                      {onOpenRegion ? (
                        <button type="button" className="ns-ranking-btn" onClick={() => onOpenRegion(r.id)}>
                          {r.name}
                        </button>
                      ) : r.name}
                    </td>
                    <td>{formatInteger(r.population)}</td>
                    <td>{formatPct(r.share, 2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DetailDisclosure>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 6. SOCIEDAD
// ---------------------------------------------------------------------------

export function NationSocietySubject({
  state,
  subFocus,
  onOpenPublicOpinion,
  onOpenThematicLayer,
}: PeopleSocietyProps) {
  const nation = state.nations[state.playerNationId];
  const approval = useMemo(() => popularityExplanation(state), [state]);
  const perceivedCorruption = useMemo(() => corruptionIndex(state.civic), [state.civic]);
  const perceivedFactors = useMemo(() => explainTotal(corruptionFactors(state.civic)), [state.civic]);

  const socialMonthlyHistory: HistoryPoint[] = useMemo(() => {
    const rows = state.exchange?.history.monthly ?? [];
    return rows.map(row => ({
      date: row.date,
      label: formatCalendarDateShort(row.date),
      values: {
        approval: row.approval,
        satisfaction: row.satisfaction,
        corruption: row.corruption,
      },
    }));
  }, [state.exchange?.history.monthly]);

  const socialAnnualHistory: HistoryPoint[] = useMemo(() => {
    const rows = state.exchange?.history.annual ?? [];
    return rows.map(row => ({
      date: row.date,
      label: row.date.slice(0, 4),
      values: {
        approval: row.approval,
        satisfaction: row.satisfaction,
        corruption: row.corruption,
      },
    }));
  }, [state.exchange?.history.annual]);

  return (
    <div data-testid="nation-view-sociedad">
      {/* Popularity & Stability */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Popularidad</h2>
          <div className="ns-hero">
            <Explain
              title="Popularidad del gobernante"
              content={
                <>
                  <span className="tooltip-subtitle">Aportaciones al objetivo, en puntos porcentuales</span>
                  <ModifierRows modifiers={approval.modifiers} />
                  <span className="tooltip-copy">
                    Objetivo actual: {approval.value} %. La valoración pública evoluciona progresivamente hacia este objetivo.
                  </span>
                </>
              }
            >
              {formatScore(state.leader.popularity, 1)}
            </Explain>
          </div>
          <div className="ns-label">Valoración del gobernante · Objetivo actual {formatPct(approval.value, 1)}</div>
          <div className="ns-bar" style={{ marginTop: 14 }}>
            <span style={{ width: `${Math.min(100, Math.max(0, state.leader.popularity))}%`, background: '#b6a486' }} />
          </div>
        </section>

        <section>
          <h2>Estabilidad</h2>
          <div className="ns-hero">
            <Explain
              title="Estabilidad nacional"
              content="Nivel de estabilidad nacional vigente en la simulación (0 a 100)."
            >
              {formatScore(nation.stability, 1)}
            </Explain>
          </div>
          <div className="ns-label">Estabilidad nacional vigente</div>
          <div className="ns-bar" style={{ marginTop: 14 }}>
            <span style={{ width: `${Math.min(100, Math.max(0, nation.stability))}%`, background: '#729b85' }} />
          </div>
          {onOpenThematicLayer && (
            <div className="ns-subnav" style={{ marginTop: 12 }}>
              <button type="button" onClick={() => onOpenThematicLayer('estabilidad')}>
                <MapIcon size={13} aria-hidden="true" /> Ver mapa de estabilidad
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Prominent compact summary of top citizen concerns with direct access to standalone Opinión pública */}
      <div className="ns-section">
        <div className="ns-section-heading">
          <h2>Opinión pública e inquietudes ciudadanas</h2>
        </div>
        <CompactPublicOpinionSummary
          state={state}
          limit={6}
          columns={2}
          standaloneSection
          title="Asuntos de mayor preocupación ciudadana"
          actionLabel="Abrir Opinión pública completa"
          onOpenPublicOpinion={onOpenPublicOpinion}
        />
      </div>

      {/* Perceived Corruption + Social Evolution */}
      <div className="ns-section ns-columns">
        <section data-nation-subfocus="corrupcion" className={subFocus === 'corrupcion' ? 'ns-subfocus-section' : undefined}>
          <h2>Corrupción percibida</h2>
          <div className="ns-hero-small" style={{ marginTop: 6 }}>
            <Explain
              title="Corrupción percibida del Gobierno"
              content="Índice público basado exclusivamente en hechos conocidos, nombramientos y factores observables. No revela información reservada."
            >
              {formatScore(perceivedCorruption, 0)}
            </Explain>
          </div>
          <div className="ns-label">Percepción ciudadana (solo factores públicos observables)</div>
          <div className="ns-bar" style={{ marginTop: 12 }}>
            <span style={{ width: `${Math.min(100, Math.max(0, perceivedCorruption))}%`, background: '#d49a88' }} />
          </div>
          <div style={{ marginTop: 12 }}>
            <ModifierRows modifiers={perceivedFactors.modifiers} />
          </div>
        </section>

        <section>
          <h2>Evolución social</h2>
          <HistoryChart
            monthly={socialMonthlyHistory}
            annual={socialAnnualHistory}
            series={[
              { id: 'approval', label: 'Popularidad', color: '#b6a486', format: v => formatScore(v, 1) },
              { id: 'satisfaction', label: 'Satisfacción media', color: '#729b85', format: v => formatScore(v, 1) },
              { id: 'corruption', label: 'Corrupción percibida', color: '#d49a88', format: v => formatScore(v, 0) },
            ]}
            emptyMessage="Las series históricas de popularidad, satisfacción y corrupción percibida se completarán al producirse cierres mensuales."
          />
          <p className="ns-note" style={{ marginTop: 12 }}>
            Indicadores sociales previstos para fases futuras ({PLANNED_SOCIAL_INDICATORS.map(i => i.label).join(', ')}):
            se incorporarán al registro común cuando dispongan de cálculo propio en la simulación.
          </p>
        </section>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// 7. SEGURIDAD Y JUSTICIA
// ---------------------------------------------------------------------------

export function NationSecurityJusticeSubject({
  state,
  subFocus,
  onOpenRegion,
  onOpenMinistry,
  onReference,
  onOpenThematicLayer,
}: PeopleSocietyProps) {
  const interior = interiorCut(state);
  const justice = justiceCut(state);
  const economy = state.territorialEconomy;

  if (!interior && !justice) {
    return <p className="ns-note">Este país no dispone de registros detallados de seguridad ciudadana o justicia.</p>;
  }

  const recorded = interior ? recordedRate(interior.security, interior.months) : undefined;
  const estimated = interior ? estimatedRate(interior.security, interior.months) : undefined;
  const clearance = interior ? solvedShare(interior.security) : undefined;
  const occupancy = justice ? prisonOccupancy(justice) : undefined;

  const securityRegions = useMemo(() => {
    if (!interior || !economy) return [];
    const map = interiorRegions(state);
    return Object.entries(map)
      .map(([id, row]) => ({
        id,
        name: economy.regions[id]?.name ?? id,
        recorded: recordedRate(row),
        perceived: row.safety,
        coverage: row.coverage,
      }))
      .sort((a, b) => b.recorded - a.recorded);
  }, [state, interior, economy]);

  const justiceRegions = useMemo(() => {
    if (!state.justice || !economy) return [];
    return Object.entries(state.justice.regions)
      .map(([id, row]) => ({
        id,
        name: economy.regions[id]?.name ?? id,
        efficacy: row.efficacy,
        days: row.days,
        occupancy: prisonOccupancy(row) ?? 0,
        pending: row.pending,
      }))
      .sort((a, b) => a.efficacy - b.efficacy);
  }, [state.justice, economy]);

  const securityHistory: HistoryPoint[] = useMemo(() => {
    const rows = state.interior?.monthly ?? [];
    if (rows.length < 1 || !state.interior) return [];
    return [state.interior.opening, ...rows].map(row => ({
      date: row.date,
      label: formatCalendarDateShort(row.date),
      values: {
        safety: row.security.safety,
        trust: row.security.trust,
      },
    }));
  }, [state.interior]);

  const justiceHistory: HistoryPoint[] = useMemo(() => {
    const rows = state.justice?.monthly ?? [];
    if (rows.length < 1 || !state.justice) return [];
    return [state.justice.opening, ...rows].map(row => ({
      date: row.date,
      label: formatCalendarDateShort(row.date),
      values: {
        efficacy: row.efficacy,
        trust: row.trust,
        occupancy: prisonOccupancy(row) ?? 0,
      },
    }));
  }, [state.justice]);

  return (
    <div data-testid="nation-view-seguridad">
      {/* Row 1: Two clearly distinct domains — Seguridad ciudadana | Funcionamiento judicial */}
      <div className="ns-section ns-columns">
        <section>
          <div className="ns-eyebrow">Seguridad ciudadana</div>
          {interior ? (
            <>
              <div className="ns-hero">{formatScore(interior.security.safety, 0)}</div>
              <div className="ns-label">
                {INTERIOR_CONCEPTS.perceivedSafety.label} · {formatDataPeriod(interior.date, interior === state.interior?.opening)}
              </div>

              <div style={{ marginTop: 14 }}>
                <IndexMeter
                  item={{
                    id: 'police-trust',
                    label: INTERIOR_CONCEPTS.policeTrust.label,
                    value: interior.security.trust,
                    color: '#7497a8',
                    formatValue: formatScore(interior.security.trust, 0),
                  }}
                />
                <IndexMeter
                  item={{
                    id: 'police-coverage',
                    label: INTERIOR_CONCEPTS.policeCoverage.label,
                    value: interior.security.coverage,
                    color: '#729b85',
                    formatValue: formatScore(interior.security.coverage, 0),
                  }}
                />
                {clearance !== undefined && (
                  <IndexMeter
                    item={{
                      id: 'clearance',
                      label: INTERIOR_CONCEPTS.crimeClearance.label,
                      value: clearance,
                      color: '#b6a486',
                      formatValue: formatPct(clearance, 1),
                    }}
                  />
                )}
              </div>

              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small">
                    <Explain
                      title={INTERIOR_CONCEPTS.recordedCrimeRate.label}
                      content={`${INTERIOR_CONCEPTS.recordedCrimeRate.definition} ${INTERIOR_CONCEPTS.recordedCrimeRate.distinction}`}
                    >
                      {formatInteger(recorded ?? 0)}
                    </Explain>
                  </div>
                  <div className="ns-label">Delitos registrados / 100.000 hab.</div>
                </div>
                <div>
                  <div className="ns-hero-small">
                    <Explain
                      title={INTERIOR_CONCEPTS.estimatedCrimeRate.label}
                      content={`${INTERIOR_CONCEPTS.estimatedCrimeRate.definition} ${INTERIOR_CONCEPTS.estimatedCrimeRate.distinction}`}
                    >
                      {formatInteger(estimated ?? 0)}
                    </Explain>
                  </div>
                  <div className="ns-label">Tasa estimada / 100.000 hab.</div>
                </div>
                <div>
                  <div className="ns-hero-small">
                    <Explain
                      title={INTERIOR_CONCEPTS.policeOfficers.label}
                      content={`${INTERIOR_CONCEPTS.policeOfficers.definition} ${INTERIOR_CONCEPTS.policeOfficers.timeframe}`}
                    >
                      {formatInteger(state.interior!.officers)}
                    </Explain>
                  </div>
                  <div className="ns-label">{INTERIOR_CONCEPTS.policeOfficers.label}</div>
                </div>
              </div>
            </>
          ) : (
            <p className="ns-note">Sin datos de seguridad ciudadana.</p>
          )}
        </section>

        <section data-nation-subfocus="justicia" className={subFocus === 'justicia' ? 'ns-subfocus-section' : undefined}>
          <div className="ns-eyebrow">Funcionamiento judicial</div>
          {justice ? (
            <>
              <div className="ns-hero">{formatScore(justice.efficacy, 0)}</div>
              <div className="ns-label">Eficacia judicial · Corte {formatCalendarDateShort(justice.date)}</div>

              <div style={{ marginTop: 14 }}>
                <IndexMeter
                  item={{
                    id: 'justice-trust',
                    label: 'Confianza en la justicia',
                    value: justice.trust,
                    color: '#b6a486',
                    formatValue: formatScore(justice.trust, 0),
                  }}
                />
                <IndexMeter
                  item={{
                    id: 'rehab',
                    label: 'Índice de reinserción',
                    value: justice.rehabilitation,
                    color: '#729b85',
                    formatValue: formatScore(justice.rehabilitation, 0),
                  }}
                />
              </div>

              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small">{formatInteger(justice.days)} días</div>
                  <div className="ns-label">Plazo medio de resolución</div>
                </div>
                <div>
                  <div className="ns-hero-small">{formatPeopleAbbrev(justice.pending, { compactMillions: true })}</div>
                  <div className="ns-label">Asuntos pendientes</div>
                </div>
                <div>
                  <div className="ns-hero-small">{formatInteger(justice.judges)}</div>
                  <div className="ns-label">Jueces y magistrados</div>
                </div>
              </div>
            </>
          ) : (
            <p className="ns-note">Sin datos del sistema judicial.</p>
          )}
        </section>
      </div>

      {/* Row 2: Prison capacity (with >100% overflow) + Territorial & Map shortcuts */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Capacidad penitenciaria</h2>
          {justice && occupancy !== undefined ? (
            <>
              <div className={`ns-hero ${occupancy > 100 ? 'ns-negative' : ''}`}>
                {formatPct(occupancy, 1)}
              </div>
              <div className="ns-label">
                Ocupación sobre plazas físicas disponibles{occupancy > 100 ? ' · Sobrecarga penitenciaria' : ''}
              </div>

              <div style={{ marginTop: 12 }}>
                <IndexMeter
                  large
                  item={{
                    id: 'prison-main',
                    label: 'Internos frente a capacidad física (100 %)',
                    value: occupancy,
                    color: '#b6a486',
                    formatValue: formatPct(occupancy, 1),
                    allowOverflow: true,
                  }}
                />
              </div>

              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small">{formatInteger(justice.prisoners)}</div>
                  <div className="ns-label">Población reclusa</div>
                </div>
                <div>
                  <div className="ns-hero-small">{formatInteger(justice.places)}</div>
                  <div className="ns-label">Plazas físicas</div>
                </div>
                <div>
                  <div className="ns-hero-small">{formatInteger(justice.effectivePlaces)}</div>
                  <div className="ns-label">Plazas efectivas</div>
                </div>
              </div>
            </>
          ) : (
            <p className="ns-note">Sin datos penitenciarios.</p>
          )}
        </section>

        <section>
          <h2>Situación territorial y accesos</h2>
          <p className="ns-note" style={{ marginTop: 4 }}>
            Consulta las diferencias regionales directamente en el mapa temático o abre los ministerios competentes.
          </p>

          {onOpenThematicLayer && (
            <div className="ns-subnav">
              {interior && (
                <>
                  <button type="button" onClick={() => onOpenThematicLayer('criminalidad')}>
                    <MapIcon size={13} aria-hidden="true" /> Mapa de criminalidad
                  </button>
                  <button type="button" onClick={() => onOpenThematicLayer('cobertura-policial')}>
                    <MapIcon size={13} aria-hidden="true" /> Cobertura policial
                  </button>
                </>
              )}
              {justice && (
                <>
                  <button type="button" onClick={() => onOpenThematicLayer('eficacia-judicial')}>
                    <MapIcon size={13} aria-hidden="true" /> Eficacia judicial
                  </button>
                  <button type="button" onClick={() => onOpenThematicLayer('ocupacion-penitenciaria')}>
                    <MapIcon size={13} aria-hidden="true" /> Ocupación penitenciaria
                  </button>
                </>
              )}
            </div>
          )}

          {(onReference || onOpenMinistry) && (
            <div className="ns-subnav" style={{ marginTop: 10 }}>
              {onReference && interior && (
                <>
                  <button type="button" onClick={() => onReference({ kind: 'ministry-budget', id: 'interior/publica' })}>
                    <Landmark size={13} aria-hidden="true" /> Seguridad pública (Interior)
                  </button>
                  <button type="button" onClick={() => onReference({ kind: 'ministry-budget', id: 'interior/investigacion' })}>
                    <Landmark size={13} aria-hidden="true" /> Investigación criminal
                  </button>
                </>
              )}
              {onOpenMinistry && (
                <>
                  <button type="button" onClick={() => onOpenMinistry('interior')}>
                    <Landmark size={13} aria-hidden="true" /> Ministerio del Interior
                  </button>
                  <button type="button" onClick={() => onOpenMinistry('justicia')}>
                    <Landmark size={13} aria-hidden="true" /> Ministerio de Justicia
                  </button>
                </>
              )}
            </div>
          )}

          {securityRegions.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3>Mayor criminalidad registrada por región</h3>
              <RankingBars
                items={securityRegions.slice(0, 4).map(r => ({
                  id: r.id,
                  label: r.name,
                  value: r.recorded,
                  displayValue: `${formatInteger(r.recorded)} / 100k`,
                  onSelect: onOpenRegion ? () => onOpenRegion(r.id) : undefined,
                }))}
                color="#d49a88"
              />
            </div>
          )}
        </section>
      </div>

      {/* Historical evolution */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Evolución de seguridad ciudadana</h2>
          <HistoryChart
            monthly={securityHistory}
            series={[
              { id: 'safety', label: 'Seguridad percibida', color: '#729b85', format: v => formatScore(v, 0) },
              { id: 'trust', label: 'Confianza policial', color: '#7497a8', format: v => formatScore(v, 0) },
            ]}
            emptyMessage="La evolución mensual de seguridad ciudadana aparecerá tras el primer cierre."
          />
        </section>
        <section>
          <h2>Evolución judicial y penitenciaria</h2>
          <HistoryChart
            monthly={justiceHistory}
            series={[
              { id: 'efficacy', label: 'Eficacia judicial', color: '#7497a8', format: v => formatScore(v, 0) },
              { id: 'trust', label: 'Confianza judicial', color: '#b6a486', format: v => formatScore(v, 0) },
            ]}
            emptyMessage="La evolución mensual judicial aparecerá tras el primer cierre."
          />
        </section>
      </div>

      {/* Level 3: Detailed crime categories & regional tables */}
      <DetailDisclosure summary="Información detallada policial, judicial y penitenciaria">
        <div className="ns-columns" style={{ marginTop: 10 }}>
          {interior && (
            <div className="ns-table-wrap">
              <h3>Tipología delictiva (corte actual)</h3>
              <table className="ns-table">
                <thead>
                  <tr>
                    <th>Categoría</th>
                    <th>Registrados</th>
                    <th>Estimados</th>
                    <th>Esclarecidos</th>
                  </tr>
                </thead>
                <tbody>
                  {crimeCategories.map(id => {
                    const row = interior.security.crimes[id];
                    return (
                      <tr key={id}>
                        <td>{CRIME_CATEGORIES[id]}</td>
                        <td>{formatInteger(row.recorded)}</td>
                        <td>{formatInteger(row.estimated)}</td>
                        <td>{formatInteger(row.solved)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {justiceRegions.length > 0 && (
            <div className="ns-table-wrap">
              <h3>Presión judicial y penitenciaria por región</h3>
              <table className="ns-table">
                <thead>
                  <tr>
                    <th>Región</th>
                    <th>Eficacia</th>
                    <th>Días</th>
                    <th>Ocupación</th>
                  </tr>
                </thead>
                <tbody>
                  {justiceRegions.slice(0, 10).map(r => (
                    <tr key={r.id}>
                      <td>
                        {onOpenRegion ? (
                          <button type="button" className="ns-ranking-btn" onClick={() => onOpenRegion(r.id)}>
                            {r.name}
                          </button>
                        ) : r.name}
                      </td>
                      <td>{formatScore(r.efficacy, 0)}</td>
                      <td>{formatInteger(r.days)}</td>
                      <td className={r.occupancy > 100 ? 'ns-negative' : undefined}>{formatPct(r.occupancy, 1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </DetailDisclosure>
    </div>
  );
}
