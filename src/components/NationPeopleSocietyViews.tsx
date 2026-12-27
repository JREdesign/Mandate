import { useMemo } from 'react';
import { Landmark, Map as MapIcon } from 'lucide-react';
import { addMonths, formatCalendarDateShort } from '../game/calendar';
import { ASYLUM_ADMIN_WEIGHTS_NOTE, COMMUNICATION_CONCEPTS, INTERIOR_CONCEPTS, formatDataPeriod, formatSpanishMonthLong } from '../game/concepts';
import { latestEconomy, unemploymentRate } from '../game/economy/accounts';
import { count as sumCounts } from '../game/economy/labor';
import { corruptionFactors, corruptionIndex } from '../game/integrity';
import { asylumAdminCapacity } from '../game/interior/migration';
import { interiorCut } from '../game/interior/model';
import { crimeCategories, CRIME_CATEGORIES } from '../game/interior/profile';
import { estimatedRate, interiorRegions, recordedRate, solvedShare } from '../game/interior/security';
import { justiceCut, prisonOccupancy } from '../game/justice/model';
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
  NATION_DATA_GUIDE,
} from '../game/nationState';
import { explainTotal, popularityExplanation } from '../game/opinions';
import type { ThematicLayerId } from '../game/thematicLayers';
import type { CivicIssue, GameState, NewsReference } from '../game/types';
import { Explain, ModifierRows } from './Explain';
import { yearAtClose } from '../game/statisticalHistory';
import { judicialDigits } from './JusticeIndicators';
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
  onOpenRegion?: (regionId: string, section?: 'empleo' | 'servicios') => void;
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
  onReference,
}: PeopleSocietyProps) {
  const economy = state.territorialEconomy;
  if (!economy) return <p className="ns-note">La información de empleo de este país todavía no se desglosa por territorios.</p>;

  const snapshot = latestEconomy(economy);
  const period = formatDataPeriod(snapshot.date, snapshot === economy.history.initial);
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
      origin: snap === economy.history.initial ? 'Referencia inicial' : undefined,
      values: {
        unemployment: unemploymentRate(snap.national),
        employedM: sumCounts(snap.national.employed) / 1_000_000,
      },
    }));
  }, [economy]);

  const annualLaborHistory: HistoryPoint[] = useMemo(() => {
    if (economy.history.annual.length < 1) return [];
    return economy.history.annual.map(snap => ({
      date: snap.date,
      label: String(yearAtClose(snap)),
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
              content={`${period}. ${NATION_DATA_GUIDE.unemployment} Hay ${formatPeopleExact(labor.unemployed, 'personas sin empleo')} entre ${formatPeopleExact(labor.active, 'personas activas')}.`}
            >
              {formatPct(labor.unemploymentRate, 1)}
            </Explain>
          </div>
          <div className="ns-label">Tasa de desempleo sobre población activa</div>

          <div className="ns-bar-label">
            <span>Composición de la población activa</span>
            <Explain title="Población activa" content={`${period}. ${NATION_DATA_GUIDE.activePopulation}`}><strong>{formatPeopleAbbrev(labor.active)}</strong></Explain>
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
          <h2>Población de 16 años o más</h2>
          <div className="ns-metric-row" style={{ marginTop: 8 }}>
            <div>
              <div className="ns-hero-small"><Explain title="Personas ocupadas" content={`${period}. Se cuentan los puestos cubiertos en las actividades productivas del país.`}>
                {formatPeopleAbbrev(labor.employed)}
              </Explain></div>
              <div className="ns-label">Ocupados ({formatPct(labor.employmentOverActive, 1)} de activos)</div>
            </div>
            <div>
              <div className="ns-hero-small"><Explain title="Vacantes abiertas" content={`${period}. Puestos que las actividades del país quieren cubrir y para los que aún no han contratado a nadie.`}>
                {formatInteger(labor.vacancies)}
              </Explain></div>
              <div className="ns-label">Vacantes abiertas</div>
            </div>
            <div>
              <div className={`ns-hero-small ${qualifications.totalShortage > 0 ? 'ns-negative' : ''}`}>
                <Explain title="Vacantes con escasez local" content={`${period}. Vacantes para las que no hay suficientes personas disponibles con la cualificación necesaria en la región. Es una parte del total de vacantes del país.`}>
                  {formatInteger(qualifications.totalShortage)}
                </Explain>
              </div>
              <div className="ns-label">Vacantes con escasez local</div>
            </div>
          </div>

          <div className="ns-bar-label" style={{ marginTop: 14 }}>
            <span>Empleo, desempleo e inactividad desde los 16 años</span>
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
            Puede comparar dónde trabaja la población ocupada y qué sectores reúnen más empleo.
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
            Se comparan personas sin empleo y plazas vacantes del mismo nivel de cualificación. La disponibilidad de trabajadores en el país puede ser distinta de la que encuentra un empleador en su región.
          </p>

          {qualifications.rows.map(row => (
            <div key={row.grade} className="ns-qual-group">
              <h4>
                <span>{row.label}</span>
                {row.shortage > 0 && <small>{formatInteger(row.shortage)} vacantes con escasez local</small>}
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

          {onReference && (
            <div className="ns-subnav" style={{ marginTop: 14 }}>
              <button type="button" onClick={() => onReference({ kind: 'law', id: 'cotizacion-patronal' })}>
                <Landmark size={13} aria-hidden="true" /> Consultar la cotización empresarial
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
            emptyMessage="El primer balance mensual permitirá comparar el paro con la cifra de partida."
          />
        </section>

        <section>
          <h2>Diferencias territoriales</h2>
          <p className="ns-note" style={{ marginTop: 4, marginBottom: 10 }}>
            Estas regiones presentan las tasas más altas en el último balance disponible. El paro nacional es del {formatPct(labor.unemploymentRate, 1)}.
          </p>
          <RankingBars
            items={regionalUnemployment.slice(0, 6).map(r => ({
              id: r.id,
              label: r.name,
              value: r.rate,
              displayValue: formatPct(r.rate, 1),
              tooltip: `${period}. En ${r.name} trabajan ${formatInteger(r.employed)} de las ${formatInteger(r.active)} personas activas. Se registran ${formatInteger(r.vacancies)} vacantes.`,
              onSelect: onOpenRegion ? () => onOpenRegion(r.id, 'empleo') : undefined,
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
  onReference,
}: PeopleSocietyProps) {
  const nation = state.nations[state.playerNationId];
  const economy = state.territorialEconomy;
  const interior = interiorCut(state);
  const ageData = useMemo(() => (economy ? buildAgeGroups(economy) : undefined), [economy]);
  const flows = useMemo(() => (economy ? buildDemographicFlows(economy) : undefined), [economy]);
  const migrationOpening = interior === state.interior?.opening;
  const migrationPeriod = interior && !migrationOpening ? formatSpanishMonthLong(addMonths(interior.date, -1)) : undefined;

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
      origin: snap === economy.history.initial ? 'Referencia inicial' : undefined,
      values: {
        populationM: snap.national.population / 1_000_000,
      },
    }));
  }, [economy]);

  const annualPopHistory: HistoryPoint[] = useMemo(() => {
    if (!economy || economy.history.annual.length < 1) return [];
    return economy.history.annual.map(snap => ({
      date: snap.date,
      label: String(yearAtClose(snap)),
      values: {
        populationM: snap.national.population / 1_000_000,
      },
    }));
  }, [economy]);

  const flowPeriodNote = flows?.hasClosing
    ? flows.months === 1
      ? formatSpanishMonthLong(addMonths(flows.date, -1))
      : `${flows.months} meses hasta ${formatSpanishMonthLong(addMonths(flows.date, -1))}`
    : 'Tras el primer mes podrá consultar los nacimientos, fallecimientos y cambios de residencia que han variado la población del país.';

  const migration = interior?.migration;

  return (
    <div data-testid="nation-view-poblacion">
      {/* National population hero + age distribution bar */}
      <div className="ns-section">
        <div className="ns-eyebrow">Población nacional</div>
        <div className="ns-hero">
          <Explain title="Población total residente" content={
            `Personas que viven en el país, incluidas las que no tienen nacionalidad local. El último recuento disponible suma ${formatPeopleExact(currentPop, 'habitantes')}.`
          }>
            {formatPeopleAbbrev(currentPop)}
          </Explain>
        </div>
        <div className="ns-label">
          Habitantes
          {Math.abs(growthSinceStart) >= 1 && (
            <> · {formatInteger(growthSinceStart, true)} habitantes desde el inicio</>
          )}
        </div>

      </div>

      {/* Demographic flow diagram + Demographic composition donut */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Dinámica de la población</h2>
          <p className="ns-note" style={{ marginTop: 4, marginBottom: 12 }}>
            El número de habitantes cambia con los nacimientos, las defunciones y los desplazamientos entre países.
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
            <p className="ns-note">Para este país se dispone del total de habitantes. El recuento de entradas y salidas aún no está disponible.</p>
          )}
        </section>

        <section>
          <h2>Edades de la población</h2>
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
            <p className="ns-note">La cifra nacional de este país todavía no se desglosa por edades.</p>
          )}

          <div className="ns-detail" style={{ marginTop: 18 }}>
            <h3>Evolución histórica de la población</h3>
            <HistoryChart
              monthly={monthlyPopHistory}
              annual={annualPopHistory}
              series={[
                { id: 'populationM', label: 'Habitantes', color: '#7497a8', format: v => `${v.toFixed(2).replace('.', ',')} M` },
              ]}
              emptyMessage="El primer recuento mensual permitirá comparar la población con la cifra inicial."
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
                      content={`${formatDataPeriod(interior!.date, migrationOpening)}. ${formatPeopleExact(migration.foreignResidents, 'residentes extranjeros')} (${formatPct(currentPop > 0 ? (migration.foreignResidents / currentPop) * 100 : 0, 1)} de la población). ${INTERIOR_CONCEPTS.foreignResidents.distinction}`}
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
                  <div className="ns-hero-small">{migrationOpening ? '—' : formatInteger(migration.regularized)}</div>
                  <div className="ns-label">Regularizaciones (último mes)</div>
                </div>
                <div>
                  <div className="ns-hero-small">{migrationOpening ? '—' : formatInteger(migration.naturalized)}</div>
                  <div className="ns-label">Nacionalizaciones (último mes)</div>
                </div>
              </div>

              {migrationPeriod ? <p className="ns-note">
                En {migrationPeriod} se registraron {formatInteger(migration.entries)} llegadas del exterior y {formatInteger(migration.exits)} salidas hacia otros países.
                Se estima que {formatInteger(migration.irregularEntries)} de las llegadas fueron irregulares.
                Se recibieron {formatInteger(migration.asylumApplications)} solicitudes de asilo y se concedió asilo en {formatInteger(migration.asylumGranted)} casos.
                Quienes obtienen la residencia regular o la nacionalidad ya cuentan entre los habitantes del país.
              </p> : <p className="ns-note">Ya puede consultar la población residente y las solicitudes pendientes al inicio. El primer parte mensual recogerá las llegadas, salidas y resoluciones.</p>}

              {onReference && (
                <div className="ns-subnav">
                  <button type="button" onClick={() => onReference({ kind: 'ministry-budget', id: 'interior/migratoria' })}>
                    <Landmark size={13} aria-hidden="true" /> Consultar financiación de Policía migratoria
                  </button>
                  <button type="button" onClick={() => onReference({ kind: 'law', id: 'asilo' })}>
                    <Landmark size={13} aria-hidden="true" /> Consultar el derecho de asilo
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="ns-note">Este país todavía no cuenta con un registro detallado de solicitudes de asilo y situación de residencia.</p>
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
            <p className="ns-note">Por ahora solo se conoce el número total de habitantes del país.</p>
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
                  <span className="tooltip-subtitle">Valoración pública del gobernante en una escala de 0 a 100.</span>
                  <span className="tooltip-copy">
                    Con las condiciones actuales, los factores sitúan la valoración de referencia en {formatScore(approval.value, 1)}. La popularidad vigente se acerca a esa cifra de forma gradual.
                  </span>
                  <ModifierRows modifiers={approval.modifiers} direction="higher-is-better" />
                </>
              }
            >
              {formatScore(state.leader.popularity, 1)}
            </Explain>
          </div>
          <div className="ns-label">Valoración del gobernante</div>
          <div className="ns-bar" style={{ marginTop: 14 }}>
            <span style={{ width: `${Math.min(100, Math.max(0, state.leader.popularity))}%`, background: '#b6a486' }} />
          </div>
        </section>

        <section>
          <h2>Estabilidad</h2>
          <div className="ns-hero">
            <Explain
              title="Estabilidad nacional"
              content={`Estabilidad del conjunto del país a ${formatCalendarDateShort(state.currentDate)}, en una escala de 0 a 100. El mapa permite comparar este dato entre países.`}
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
              content="Grado en que se percibe corrupción en el Gobierno. Influyen los hechos que han salido a la luz, los nombramientos y otros indicios públicos."
            >
              {formatScore(perceivedCorruption, 0)}
            </Explain>
          </div>
          <div className="ns-label">Percepción ciudadana según la información pública</div>
          <div className="ns-bar" style={{ marginTop: 12 }}>
            <span style={{ width: `${Math.min(100, Math.max(0, perceivedCorruption))}%`, background: '#d49a88' }} />
          </div>
          <div style={{ marginTop: 12 }}>
            <ModifierRows modifiers={perceivedFactors.modifiers} direction="lower-is-better" />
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
            emptyMessage="Cuando se hayan registrado dos observaciones, podrá comparar la popularidad, la satisfacción media y la corrupción percibida."
          />
          <p className="ns-note">La satisfacción media reúne las valoraciones de los asuntos ciudadanos. La popularidad mide cómo se valora al gobernante. Puede seguir ambas aunque evolucionen en direcciones distintas.</p>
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
  const securityPeriod = interior && formatDataPeriod(interior.date, interior === state.interior?.opening);
  const initialJustice = justice === state.justice?.opening;
  const justicePeriod = justice && formatDataPeriod(justice.date, initialJustice);
  const judicialMeasures = justice && judicialDigits(justice, initialJustice);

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
        occupancy: prisonOccupancy(row),
      }))
      .sort((a, b) => a.efficacy - b.efficacy);
  }, [state.justice, economy]);

  const securityHistory: HistoryPoint[] = useMemo(() => {
    const rows = state.interior?.monthly ?? [];
    if (rows.length < 1 || !state.interior) return [];
    return [state.interior.opening, ...rows].map(row => ({
      date: row.date,
      label: formatCalendarDateShort(row.date),
      origin: row === state.interior!.opening ? 'Referencia inicial' : undefined,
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
      origin: row === state.justice!.opening ? 'Referencia inicial' : undefined,
      values: {
        efficacy: row.efficacy,
        trust: row.trust,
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
              <div className="ns-hero"><Explain title={INTERIOR_CONCEPTS.perceivedSafety.label} content={
                `${securityPeriod}. ${INTERIOR_CONCEPTS.perceivedSafety.definition} ${INTERIOR_CONCEPTS.perceivedSafety.distinction}`
              }>{formatScore(interior.security.safety, 0)}</Explain></div>
              <div className="ns-label">
                {INTERIOR_CONCEPTS.perceivedSafety.label} · {securityPeriod}
              </div>

              <div style={{ marginTop: 14 }}>
                <IndexMeter
                  item={{
                    id: 'police-trust',
                    label: INTERIOR_CONCEPTS.policeTrust.label,
                    value: interior.security.trust,
                    color: '#7497a8',
                    formatValue: formatScore(interior.security.trust, 0),
                    tooltip: `${securityPeriod}. ${INTERIOR_CONCEPTS.policeTrust.definition} ${INTERIOR_CONCEPTS.policeTrust.factors.join(' ')}`,
                  }}
                />
                <IndexMeter
                  item={{
                    id: 'police-coverage',
                    label: INTERIOR_CONCEPTS.policeCoverage.label,
                    value: interior.security.coverage,
                    color: '#729b85',
                    formatValue: formatScore(interior.security.coverage, 0),
                    tooltip: `${securityPeriod}. ${INTERIOR_CONCEPTS.policeCoverage.definition} ${INTERIOR_CONCEPTS.policeCoverage.factors.join(' ')}`,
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
                      tooltip: `${securityPeriod}. ${INTERIOR_CONCEPTS.crimeClearance.definition} ${INTERIOR_CONCEPTS.crimeClearance.factors.join(' ')}`,
                    }}
                  />
                )}
                <IndexMeter item={{
                  id: 'emergency-response',
                  label: INTERIOR_CONCEPTS.emergencyResponse.label,
                  value: interior.security.emergency,
                  color: '#ae9fc3',
                  formatValue: formatScore(interior.security.emergency, 0),
                  tooltip: `${securityPeriod}. ${INTERIOR_CONCEPTS.emergencyResponse.definition} ${INTERIOR_CONCEPTS.emergencyResponse.factors.join(' ')}`,
                }} />
              </div>

              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small">
                    <Explain
                      title={INTERIOR_CONCEPTS.recordedCrimeRate.label}
                      content={`${securityPeriod}. ${INTERIOR_CONCEPTS.recordedCrimeRate.definition} ${INTERIOR_CONCEPTS.recordedCrimeRate.distinction}`}
                    >
                      {formatInteger(recorded ?? 0)}
                    </Explain>
                  </div>
                  <div className="ns-label">Delitos registrados al año por 100.000 hab.</div>
                </div>
                <div>
                  <div className="ns-hero-small">
                    <Explain
                      title={INTERIOR_CONCEPTS.estimatedCrimeRate.label}
                      content={`${securityPeriod}. ${INTERIOR_CONCEPTS.estimatedCrimeRate.definition} ${INTERIOR_CONCEPTS.estimatedCrimeRate.distinction}`}
                    >
                      {formatInteger(estimated ?? 0)}
                    </Explain>
                  </div>
                  <div className="ns-label">Delitos estimados al año por 100.000 hab.</div>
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
            <p className="ns-note">Todavía no hay un balance de seguridad ciudadana para este país.</p>
          )}
        </section>

        <section data-nation-subfocus="justicia" className={subFocus === 'justicia' ? 'ns-subfocus-section' : undefined}>
          <div className="ns-eyebrow">Funcionamiento judicial</div>
          {justice && judicialMeasures ? (
            <>
              <div className="ns-hero"><Explain title="Eficacia judicial" content={`${justicePeriod}. ${judicialMeasures[0].explanation}`}>
                {formatScore(justice.efficacy, 0)}
              </Explain></div>
              <div className="ns-label">Eficacia judicial · {justicePeriod}</div>

              <div style={{ marginTop: 14 }}>
                <IndexMeter
                  item={{
                    id: 'justice-trust',
                    label: judicialMeasures[3].title,
                    value: justice.trust,
                    color: '#b6a486',
                    formatValue: formatScore(justice.trust, 0),
                    tooltip: `${justicePeriod}. ${judicialMeasures[3].explanation}`,
                  }}
                />
                <IndexMeter
                  item={{
                    id: 'rehab',
                    label: 'Capacidad de reinserción',
                    value: justice.rehabilitation,
                    color: '#729b85',
                    formatValue: formatScore(justice.rehabilitation, 0),
                    tooltip: `${justicePeriod}. Estima la capacidad de los programas penitenciarios. Tiene en cuenta los medios con que cuentan y la presión sobre las plazas disponibles.`,
                  }}
                />
              </div>

              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small"><Explain title={COMMUNICATION_CONCEPTS.judicialDelay[0]} content={`${justicePeriod}. ${judicialMeasures[1].explanation}`}>
                    {formatInteger(justice.days)} días
                  </Explain></div>
                  <div className="ns-label">{COMMUNICATION_CONCEPTS.judicialDelay[0]}</div>
                </div>
                <div>
                  <div className="ns-hero-small"><Explain title="Asuntos pendientes" content={`${justicePeriod}. Siguen pendientes de resolución ${formatInteger(justice.pending)} asuntos en el conjunto de los tribunales.`}>
                    {formatPeopleAbbrev(justice.pending, { compactMillions: true })}
                  </Explain></div>
                  <div className="ns-label">Asuntos pendientes</div>
                </div>
                <div>
                  <div className="ns-hero-small"><Explain title="Jueces en servicio" content={`${justicePeriod}. Plantilla en activo tras sumar los profesionales incorporados y descontar las bajas.`}>
                    {formatInteger(justice.judges)}
                  </Explain></div>
                  <div className="ns-label">Jueces en servicio</div>
                </div>
              </div>
            </>
          ) : (
            <p className="ns-note">Todavía no hay un balance sobre el funcionamiento de los tribunales para este país.</p>
          )}
        </section>
      </div>

      {/* Row 2: Prison capacity (with >100% overflow) + Territorial & Map shortcuts */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Capacidad penitenciaria</h2>
          {justice ? (
            <>
              {occupancy === undefined ? <p className="ns-note">En este balance no constan plazas físicas con las que calcular la ocupación.</p> : <div style={{ marginTop: 12 }}>
                <IndexMeter
                  large
                  item={{
                    id: 'prison-main',
                    label: 'Ocupación sobre plazas físicas',
                    value: occupancy,
                    color: '#b6a486',
                    formatValue: formatPct(occupancy, 1),
                    allowOverflow: true,
                    tooltip: `${justicePeriod}. Divide las personas recluidas entre las plazas físicas de los centros. Si supera el 100 %, hay más personas recluidas que plazas físicas.`,
                  }}
                />
              </div>}

              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small"><Explain title="Población reclusa" content={`${justicePeriod}. ${judicialMeasures?.[2].explanation ?? ''}`}>
                    {formatInteger(justice.prisoners)}
                  </Explain></div>
                  <div className="ns-label">Población reclusa</div>
                </div>
                <div>
                  <div className="ns-hero-small"><Explain title="Plazas físicas" content={`${justicePeriod}. Total de plazas que existen en los centros penitenciarios, incluidas las que no pueden utilizarse en este momento.`}>
                    {formatInteger(justice.places)}
                  </Explain></div>
                  <div className="ns-label">Plazas físicas</div>
                </div>
                <div>
                  <div className="ns-hero-small"><Explain title="Plazas operativas" content={`${justicePeriod}. Plazas que pueden utilizarse con los medios disponibles de funcionamiento, custodia y mantenimiento.`}>
                    {formatInteger(justice.effectivePlaces)}
                  </Explain></div>
                  <div className="ns-label">Plazas operativas</div>
                </div>
              </div>
            </>
          ) : (
            <p className="ns-note">Todavía no se dispone de un balance de los centros penitenciarios.</p>
          )}
        </section>

        <section>
          <h2>Seguridad y justicia en el territorio</h2>
          <p className="ns-note" style={{ marginTop: 4 }}>
            En el mapa puede consultar las cifras de cada región. Las fichas regionales reúnen los servicios y los recursos que tiene cada territorio.
          </p>

          {onOpenThematicLayer && (
            <div className="ns-subnav">
              {interior && (
                <>
                  <button type="button" onClick={() => onOpenThematicLayer('criminalidad')}>
                    <MapIcon size={13} aria-hidden="true" /> Mapa de delitos registrados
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

          {onReference && (
            <div className="ns-subnav" style={{ marginTop: 10 }}>
              {interior && (
                <>
                  <button type="button" onClick={() => onReference({ kind: 'ministry-budget', id: 'interior/publica' })}>
                    <Landmark size={13} aria-hidden="true" /> Financiación de Seguridad pública
                  </button>
                  <button type="button" onClick={() => onReference({ kind: 'ministry-budget', id: 'interior/investigacion' })}>
                    <Landmark size={13} aria-hidden="true" /> Financiación de Investigación criminal
                  </button>
                </>
              )}
              {justice && <button type="button" onClick={() => onReference({ kind: 'ministry-budget', id: 'justicia/tribunales' })}>
                <Landmark size={13} aria-hidden="true" /> Financiación de tribunales y juzgados
              </button>}
            </div>
          )}

          {securityRegions.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <h3>Regiones con más delitos registrados por habitante</h3>
              <RankingBars
                items={securityRegions.slice(0, 4).map(r => ({
                  id: r.id,
                  label: r.name,
                  value: r.recorded,
                  displayValue: `${formatInteger(r.recorded)} / 100.000 hab.`,
                  tooltip: `${securityPeriod}. ${INTERIOR_CONCEPTS.recordedCrimeRate.definition} ${INTERIOR_CONCEPTS.recordedCrimeRate.distinction}`,
                  onSelect: onOpenRegion ? () => onOpenRegion(r.id, 'servicios') : undefined,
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
            emptyMessage="El primer parte mensual permitirá comparar la seguridad y la confianza policial con sus niveles iniciales."
          />
        </section>
        <section>
          <h2>Evolución de la Justicia</h2>
          <HistoryChart
            monthly={justiceHistory}
            series={[
              { id: 'efficacy', label: 'Eficacia judicial', color: '#7497a8', format: v => formatScore(v, 0) },
              { id: 'trust', label: 'Confianza judicial', color: '#b6a486', format: v => formatScore(v, 0) },
            ]}
            emptyMessage="El primer balance de Justicia permitirá apreciar cómo cambian su eficacia y la confianza ciudadana."
          />
        </section>
      </div>

      {/* Level 3: Detailed crime categories & regional tables */}
      <DetailDisclosure summary="Información detallada policial, judicial y penitenciaria">
        <div className="ns-columns" style={{ marginTop: 10 }}>
          {interior && (
            <div className="ns-table-wrap">
              <h3>Delitos por categoría</h3>
              <p className="ns-note">{securityPeriod}. La tabla muestra recuentos en el periodo y los distingue de las tasas anuales.</p>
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
              <h3>Tribunales y prisiones por región</h3>
              <p className="ns-note">{justicePeriod}. La ocupación se calcula sobre las plazas físicas de cada región.</p>
              <table className="ns-table">
                <thead>
                  <tr>
                    <th>Región</th>
                    <th>Eficacia</th>
                    <th>Espera estimada</th>
                    <th>Ocupación</th>
                  </tr>
                </thead>
                <tbody>
                  {justiceRegions.map(r => (
                    <tr key={r.id}>
                      <td>
                        {onOpenRegion ? (
                          <button type="button" className="ns-ranking-btn" onClick={() => onOpenRegion(r.id, 'servicios')}>
                            {r.name}
                          </button>
                        ) : r.name}
                      </td>
                      <td>{formatScore(r.efficacy, 0)}</td>
                      <td>{formatInteger(r.days)} días</td>
                      <td className={(r.occupancy ?? 0) > 100 ? 'ns-negative' : undefined}>{r.occupancy === undefined ? '—' : formatPct(r.occupancy, 1)}</td>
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
