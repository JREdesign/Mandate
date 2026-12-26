import { useMemo, useState } from 'react';
import { ChevronRight, HardHat, Landmark } from 'lucide-react';
import { latestEconomy, perCapita } from '../game/economy/accounts';
import { productionByActivity } from '../game/economy/queries';
import { financeHistory, fiscalMonthLabel, inheritedFinanceYear, isInheritedFinance } from '../game/finance/history';
import { reports } from '../game/finance/reports';
import { interiorCut } from '../game/interior/model';
import { justiceCut, prisonOccupancy } from '../game/justice/model';
import type { MinistryId } from '../game/ministries';
import {
  buildAgeGroups,
  buildLaborComposition,
  buildMinistrySpendingSlices,
  buildSectorSlices,
  fiscalCoveragePer100,
  formatInteger,
  formatPct,
  formatPeopleAbbrev,
  formatPeopleExact,
  formatScore,
  formatUsdAbbrev,
  formatUsdExact,
  type EconomySubViewId,
  type NationStateSubjectId,
} from '../game/nationState';
import { formatCalendarDateShort } from '../game/calendar';
import type { CivicIssue, GameState } from '../game/types';
import type { FinanceReportPeriod } from '../game/finance/types';
import { Explain } from './Explain';
import { MarketPanel } from './ExchangePanels';
import { BusinessOverview, type BusinessNavigation } from './EnterprisePanels';
import { CompactPublicOpinionSummary } from './PublicOpinionSummary';
import {
  BudgetBalanceBars,
  CompositionBar,
  DetailDisclosure,
  HistoryChart,
  IndexMeter,
  InteractiveDonut,
  RankingBars,
  SectorTreemap,
  type HistoryPoint,
} from './NationVisuals';

export interface NationSubjectProps {
  state: GameState;
  onSelectSubject: (subject: NationStateSubjectId, subView?: string) => void;
  onOpenRegion?: (regionId: string) => void;
  onOpenMinistry?: (ministryId: MinistryId) => void;
  onOpenPublicWorks?: () => void;
  onOpenPublicOpinion?: (issueId?: CivicIssue) => void;
  businessNavigation?: BusinessNavigation;
}

// ---------------------------------------------------------------------------
// 1. VISIÓN GENERAL
// ---------------------------------------------------------------------------

export function NationOverviewSubject({
  state,
  onSelectSubject,
  onOpenPublicWorks,
  onOpenPublicOpinion,
}: NationSubjectProps) {
  const nation = state.nations[state.playerNationId];
  const economy = state.territorialEconomy;
  const snapshot = economy ? latestEconomy(economy) : undefined;
  const national = snapshot?.national;

  const sectorSlices = useMemo(
    () => (national ? buildSectorSlices(national) : []),
    [national],
  );
  const topSector = sectorSlices[0];

  // Public finance headline period: latest 12 campaign months -> latest month -> inherited 2026 reference -> ytd
  const financePeriod = useMemo(() => {
    if (!state.finance) return undefined;
    const report = reports(state);
    const inherited = inheritedFinanceYear(state.finance);
    if (report.recent && report.recent.months > 0) {
      return {
        period: report.recent,
        label: report.recent.months === 12
          ? 'Últimos 12 meses cerrados'
          : `${report.recent.months} ${report.recent.months === 1 ? 'mes cerrado' : 'meses cerrados'}`,
        inherited: false,
      };
    }
    if (inherited) {
      return { period: inherited, label: `Ejercicio ${inherited.date.slice(0, 4)} · referencia heredada`, inherited: true };
    }
    return { period: report.ytd, label: `Ejercicio ${state.currentDate.slice(0, 4)} en curso`, inherited: false };
  }, [state]);

  const financeRatio = financePeriod && financePeriod.period.nominal > 0
    ? (financePeriod.period.balance / financePeriod.period.nominal) * 100
    : undefined;

  const labor = useMemo(
    () => (national ? buildLaborComposition(national) : undefined),
    [national],
  );
  const ageData = useMemo(
    () => (economy ? buildAgeGroups(economy) : undefined),
    [economy],
  );

  const interior = interiorCut(state);
  const justice = justiceCut(state);
  const occupancy = justice ? prisonOccupancy(justice) : undefined;

  const projects = state.construction?.projects ?? [];
  const activeWorks = projects.filter(p => p.status !== 'finalizado' && p.status !== 'cancelado').length;

  return (
    <div data-testid="nation-view-general">
      {/* Row 1: Asymmetric 1.15fr 1fr — Economy + Public Finance */}
      <div className="ns-section ns-overview-top">
        <section>
          <div className="ns-section-heading">
            <h2>Economía</h2>
            <button type="button" className="ns-link" onClick={() => onSelectSubject('economia')}>
              Ver detalle <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="ns-eyebrow">Producción nacional</div>
          <div className="ns-hero">
            <Explain
              title="PIB nominal"
              content={
                national
                  ? `PIB nominal: ${formatUsdExact(national.nominalGdp)}. PIB real (precios iniciales): ${formatUsdExact(national.realGdp)}.`
                  : `PIB nominal: ${formatUsdExact(nation.gdp)}.`
              }
            >
              {formatUsdAbbrev(national?.nominalGdp ?? nation.gdp)}
            </Explain>
          </div>
          <div className="ns-label">
            PIB nominal · USD · Crecimiento {formatPct(nation.gdpGrowth, 1, true)} · Inflación {formatPct(nation.inflation, 1)}
          </div>

          {topSector && (
            <div className="ns-metric-row">
              <div>
                <div className="ns-hero-small">{formatPct(topSector.vabShare, 1)}</div>
                <div className="ns-label">Peso de {topSector.label.toLowerCase()}</div>
              </div>
              {national && (
                <div>
                  <div className="ns-hero-small">
                    {formatInteger(perCapita(national.nominalGdp, national.population))} USD
                  </div>
                  <div className="ns-label">PIB por habitante</div>
                </div>
              )}
            </div>
          )}

          {sectorSlices.length > 0 && (
            <div style={{ marginTop: 14 }}>
              <CompositionBar
                segments={sectorSlices.map(s => ({
                  id: s.sector,
                  label: s.label,
                  share: s.vabShare,
                  color: s.color,
                  exactLabel: formatUsdExact(s.realValueAdded),
                }))}
              />
            </div>
          )}
        </section>

        <section>
          <div className="ns-section-heading">
            <h2>Finanzas públicas</h2>
            {state.finance && (
              <button type="button" className="ns-link" onClick={() => onSelectSubject('finanzas')}>
                Ver detalle <ChevronRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {financePeriod ? (
            <>
              <div className={`ns-hero ${(financeRatio ?? 0) < 0 ? 'ns-negative' : (financeRatio ?? 0) > 0 ? 'ns-positive' : ''}`}>
                <Explain
                  title="Saldo presupuestario sobre PIB"
                  content={`${financePeriod.label}. Saldo: ${formatUsdExact(financePeriod.period.balance, true)}.`}
                >
                  {financeRatio === undefined ? '—' : formatPct(financeRatio, 1, true)}
                </Explain>
              </div>
              <div className="ns-label">Saldo presupuestario sobre PIB · {financePeriod.label}</div>

              <div style={{ marginTop: 10 }}>
                <BudgetBalanceBars
                  income={financePeriod.period.income}
                  expense={financePeriod.period.expense}
                />
              </div>

              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small">
                    <Explain title="Tesorería actual" content={formatUsdExact(nation.treasury)}>
                      {formatUsdAbbrev(nation.treasury)}
                    </Explain>
                  </div>
                  <div className="ns-label">Tesorería · USD</div>
                </div>
                <div>
                  <div className="ns-hero-small">
                    <Explain title="Deuda pública actual" content={`${formatUsdExact(state.finance!.current.debt)} (${formatPct(nation.debtRatio, 1)} del PIB nominal).`}>
                      {formatPct(nation.debtRatio, 1)}
                    </Explain>
                  </div>
                  <div className="ns-label">Deuda sobre PIB</div>
                </div>
              </div>
            </>
          ) : (
            <p className="ns-note">Sin libro de Hacienda activo para este país.</p>
          )}
        </section>
      </div>

      {/* Row 2: 1fr 1fr — Employment + Population */}
      <div className="ns-section ns-columns">
        <section>
          <div className="ns-section-heading">
            <h2>Empleo</h2>
            {labor && (
              <button type="button" className="ns-link" onClick={() => onSelectSubject('empleo')}>
                Ver detalle <ChevronRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {labor ? (
            <>
              <div className="ns-hero">
                <Explain
                  title="Tasa de desempleo"
                  content={`${formatPeopleExact(labor.unemployed, 'desempleados')} sobre ${formatPeopleExact(labor.active, 'activos')}.`}
                >
                  {formatPct(labor.unemploymentRate, 1)}
                </Explain>
              </div>
              <div className="ns-label">Tasa de desempleo · {formatPeopleAbbrev(labor.employed)} ocupados</div>

              <div className="ns-bar-label">
                <span>Población activa</span>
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
            </>
          ) : (
            <p className="ns-note">Desglose laboral territorial no disponible.</p>
          )}
        </section>

        <section>
          <div className="ns-section-heading">
            <h2>Población</h2>
            <button type="button" className="ns-link" onClick={() => onSelectSubject('poblacion')}>
              Ver detalle <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>

          <div className="ns-hero">
            <Explain
              title="Población total"
              content={ageData ? formatPeopleExact(ageData.total, 'habitantes') : `${nation.population.toFixed(2)} millones de habitantes`}
            >
              {formatPeopleAbbrev(ageData ? ageData.total : nation.population * 1_000_000)}
            </Explain>
          </div>
          <div className="ns-label">Habitantes</div>

          {ageData && (
            <>
              <div className="ns-bar-label">
                <span>Estructura demográfica</span>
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
        </section>
      </div>

      {/* Row 3: 1fr 1fr — Society + Security & Justice */}
      <div className="ns-section ns-columns">
        <section>
          <div className="ns-section-heading">
            <h2>Sociedad</h2>
            <button type="button" className="ns-link" onClick={() => onSelectSubject('sociedad')}>
              Ver detalle <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>

          <IndexMeter
            item={{
              id: 'popularity',
              label: 'Popularidad',
              value: state.leader.popularity,
              color: '#b6a486',
              formatValue: formatScore(state.leader.popularity, 1),
              tooltip: 'Valoración ciudadana del gobernante en la simulación (0 a 100).',
            }}
          />
          <IndexMeter
            item={{
              id: 'stability',
              label: 'Estabilidad',
              value: nation.stability,
              color: '#729b85',
              formatValue: formatScore(nation.stability, 1),
              tooltip: 'Estabilidad nacional vigente en la simulación (0 a 100).',
            }}
          />
          <CompactPublicOpinionSummary
            state={state}
            limit={3}
            title="Principales inquietudes"
            actionLabel="Consultar opinión pública completa"
            onOpenPublicOpinion={onOpenPublicOpinion}
          />
        </section>

        <section>
          <div className="ns-section-heading">
            <h2>Seguridad y justicia</h2>
            {(interior || justice) && (
              <button type="button" className="ns-link" onClick={() => onSelectSubject('seguridad')}>
                Ver detalle <ChevronRight size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {interior || justice ? (
            <>
              {interior && (
                <IndexMeter
                  item={{
                    id: 'safety',
                    label: 'Seguridad percibida',
                    value: interior.security.safety,
                    color: '#729b85',
                    formatValue: formatScore(interior.security.safety, 0),
                  }}
                />
              )}
              {justice && (
                <IndexMeter
                  item={{
                    id: 'efficacy',
                    label: 'Eficacia judicial',
                    value: justice.efficacy,
                    color: '#7497a8',
                    formatValue: formatScore(justice.efficacy, 0),
                  }}
                />
              )}
              {occupancy !== undefined && (
                <IndexMeter
                  item={{
                    id: 'prison',
                    label: 'Ocupación penitenciaria',
                    value: occupancy,
                    color: '#b6a486',
                    formatValue: formatPct(occupancy, 1),
                    allowOverflow: true,
                    tooltip: `${formatInteger(justice!.prisoners)} internos sobre ${formatInteger(justice!.places)} plazas físicas disponibles.`,
                  }}
                />
              )}
            </>
          ) : (
            <p className="ns-note">Sin indicadores policiales o judiciales activos.</p>
          )}
        </section>
      </div>

      {/* Bottom row: Direct access to national Public Works window */}
      {onOpenPublicWorks && (
        <div className="ns-section">
          <div className="ns-overview-footer-row">
            <button type="button" className="ns-link" onClick={onOpenPublicWorks}>
              <HardHat size={15} aria-hidden="true" />
              <span>Consultar todas las obras públicas del país</span>
              <ChevronRight size={14} aria-hidden="true" />
            </button>
            <span className="ns-works-summary">
              {projects.length === 0
                ? 'Sin obras registradas en el plan nacional'
                : `${activeWorks} ${activeWorks === 1 ? 'obra activa o en trámite' : 'obras activas o en trámite'} · ${projects.length} en el registro nacional`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 2. ECONOMÍA
// ---------------------------------------------------------------------------

const ECONOMY_SUBVIEWS: readonly { id: EconomySubViewId; label: string }[] = [
  { id: 'resumen', label: 'Evolución general' },
  { id: 'comercio', label: 'Comercio exterior' },
  { id: 'turismo', label: 'Turismo' },
  { id: 'inversion', label: 'Inversión' },
  { id: 'empresas', label: 'Empresas' },
  { id: 'desarrollo', label: 'Desarrollo' },
];

export function NationEconomySubject({
  state,
  initialSubView,
  focusItemId,
  onOpenRegion,
  onOpenMinistry,
  businessNavigation,
}: NationSubjectProps & { initialSubView?: string; focusItemId?: string }) {
  const validSub = ECONOMY_SUBVIEWS.some(s => s.id === initialSubView)
    ? (initialSubView as EconomySubViewId)
    : 'resumen';
  const [subView, setSubView] = useState<EconomySubViewId>(validSub);

  const nation = state.nations[state.playerNationId];
  const economy = state.territorialEconomy;
  const snapshot = economy ? latestEconomy(economy) : undefined;
  const national = snapshot?.national;

  const sectorSlices = useMemo(
    () => (national ? buildSectorSlices(national) : []),
    [national],
  );

  const regionalRanking = useMemo(() => {
    if (!economy || !snapshot || !national || national.nominalGdp <= 0) return [];
    return Object.entries(snapshot.regions)
      .map(([id, fig]) => ({
        id,
        name: economy.regions[id]?.name ?? id,
        nominalGdp: fig.nominalGdp,
        share: (fig.nominalGdp / national.nominalGdp) * 100,
        perCapitaUsd: perCapita(fig.nominalGdp, fig.population),
        development: fig.development,
      }))
      .sort((a, b) => b.nominalGdp - a.nominalGdp);
  }, [economy, snapshot, national]);

  const topTwoRegions = regionalRanking.slice(0, 2);
  const topTwoShare = topTwoRegions.reduce((sum, r) => sum + r.share, 0);

  const activities = useMemo(
    () => (economy ? productionByActivity(Object.values(economy.regions)) : []),
    [economy],
  );

  const monthlyGdpPoints: HistoryPoint[] = useMemo(() => {
    if (!economy) return [];
    const snaps = economy.history.monthly.length
      ? [economy.history.initial, ...economy.history.monthly]
      : [];
    return snaps.map(snap => ({
      date: snap.date,
      label: formatCalendarDateShort(snap.date),
      values: {
        nominal: snap.national.nominalGdp,
        real: snap.national.realGdp,
      },
    }));
  }, [economy]);

  const annualGdpPoints: HistoryPoint[] = useMemo(() => {
    if (!economy || economy.history.annual.length < 1) return [];
    return [economy.history.initial, ...economy.history.annual].map(snap => ({
      date: snap.date,
      label: snap.date.slice(0, 4),
      values: {
        nominal: snap.national.nominalGdp,
        real: snap.national.realGdp,
      },
    }));
  }, [economy]);

  const monthlySectorPoints: HistoryPoint[] = useMemo(() => {
    if (!economy || economy.history.monthly.length < 1) return [];
    const topIds = sectorSlices.slice(0, 4).map(s => s.sector);
    return [economy.history.initial, ...economy.history.monthly].map(snap => ({
      date: snap.date,
      label: formatCalendarDateShort(snap.date),
      values: Object.fromEntries(topIds.map(id => [id, snap.national.sectors[id].realValueAdded])),
    }));
  }, [economy, sectorSlices]);

  return (
    <div data-testid="nation-view-economia">
      {/* Hero section */}
      <div className="ns-section">
        <div className="ns-eyebrow">Producción nacional</div>
        <div className="ns-hero">
          <Explain
            title="PIB nominal"
            content={national ? formatUsdExact(national.nominalGdp) : formatUsdExact(nation.gdp)}
          >
            {formatUsdAbbrev(national?.nominalGdp ?? nation.gdp, { currency: true })}
          </Explain>
        </div>
        <div className="ns-label">PIB nominal anualizado</div>

        <div className="ns-metric-row">
          {national && (
            <div>
              <div className="ns-hero-small">
                <Explain title="PIB real (a precios de inicio de campaña)" content={formatUsdExact(national.realGdp)}>
                  {formatUsdAbbrev(national.realGdp, { currency: true })}
                </Explain>
              </div>
              <div className="ns-label">PIB real (precios constantes)</div>
            </div>
          )}
          <div>
            <div className={`ns-hero-small ${nation.gdpGrowth > 0 ? 'ns-positive' : nation.gdpGrowth < 0 ? 'ns-negative' : ''}`}>
              {formatPct(nation.gdpGrowth, 1, true)}
            </div>
            <div className="ns-label">Crecimiento anualizado</div>
          </div>
          <div>
            <div className="ns-hero-small">{formatPct(nation.inflation, 1)}</div>
            <div className="ns-label">Inflación interanual</div>
          </div>
          {national && (
            <div>
              <div className="ns-hero-small">{formatInteger(perCapita(national.nominalGdp, national.population))} USD</div>
              <div className="ns-label">PIB por habitante</div>
            </div>
          )}
        </div>
      </div>

      {/* Dynamic proportional Treemap */}
      {sectorSlices.length > 0 && (
        <div className="ns-section">
          <h2>Estructura productiva</h2>
          <p className="ns-note" style={{ marginTop: 4 }}>
            Participación de cada sector en el valor añadido bruto (VAB) real nacional
          </p>
          <SectorTreemap slices={sectorSlices} />
        </div>
      )}

      {/* Regional ranking + Economic sub-queries */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Distribución territorial del PIB</h2>
          <p className="ns-note" style={{ marginTop: 4, marginBottom: 12 }}>
            Principales economías regionales por peso en el PIB nominal
          </p>
          {regionalRanking.length > 0 ? (
            <>
              <RankingBars
                items={regionalRanking.slice(0, 6).map(r => ({
                  id: r.id,
                  label: r.name,
                  value: r.share,
                  displayValue: `${formatPct(r.share, 2)} · ${formatUsdAbbrev(r.nominalGdp)}`,
                  tooltip: `${r.name}: ${formatUsdExact(r.nominalGdp)} · ${formatInteger(r.perCapitaUsd)} USD/hab.`,
                  onSelect: onOpenRegion ? () => onOpenRegion(r.id) : undefined,
                }))}
                color="#7497a8"
                max={Math.max(regionalRanking[0].share * 1.05, 1)}
              />
              {topTwoRegions.length === 2 && (
                <p className="ns-note">
                  {topTwoRegions[0].name} y {topTwoRegions[1].name} representan conjuntamente el{' '}
                  {formatPct(topTwoShare, 2)} del PIB nacional.
                </p>
              )}
            </>
          ) : (
            <p className="ns-note">Desglose territorial no disponible.</p>
          )}
        </section>

        <section>
          <h2>Consultas económicas</h2>
          <p className="ns-note" style={{ marginTop: 4 }}>
            Profundiza en los distintos componentes de la economía nacional sin saturar la vista principal.
          </p>

          <div className="ns-subnav" role="group" aria-label="Consultas económicas complementarias">
            {ECONOMY_SUBVIEWS.map(item => (
              <button
                key={item.id}
                type="button"
                aria-pressed={subView === item.id}
                onClick={() => setSubView(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          {subView === 'resumen' && (
            <div className="ns-embedded-subview">
              <HistoryChart
                title="Evolución de la producción (mil M USD)"
                monthly={monthlyGdpPoints}
                annual={annualGdpPoints}
                series={[
                  { id: 'nominal', label: 'PIB nominal', color: '#f3dfb8', format: v => formatUsdAbbrev(v, { currency: true }) },
                  { id: 'real', label: 'PIB real', color: '#7497a8', format: v => formatUsdAbbrev(v, { currency: true }) },
                ]}
                emptyMessage="Todavía no existen cierres históricos suficientes para mostrar la evolución del PIB."
              />
              {monthlySectorPoints.length >= 2 && (
                <HistoryChart
                  title="Evolución de principales sectores (VAB real)"
                  monthly={monthlySectorPoints}
                  series={sectorSlices.slice(0, 4).map(s => ({
                    id: s.sector,
                    label: s.shortLabel,
                    color: s.color,
                    format: v => formatUsdAbbrev(v, { currency: true }),
                  }))}
                />
              )}
            </div>
          )}

          {onOpenMinistry && (
            <div className="ns-subnav" style={{ marginTop: 14 }}>
              <button type="button" onClick={() => onOpenMinistry('economia')}>
                <Landmark size={13} aria-hidden="true" /> Ministerio de Economía
              </button>
              <button type="button" onClick={() => onOpenMinistry('industria')}>
                <Landmark size={13} aria-hidden="true" /> Industria
              </button>
              <button type="button" onClick={() => onOpenMinistry('ciencia')}>
                <Landmark size={13} aria-hidden="true" /> Ciencia
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Active complementary economic subview (full width for readability) */}
      {subView !== 'resumen' && (
        <div className="ns-section" data-testid={`nation-economy-subview-${subView}`}>
          {(subView === 'comercio' || subView === 'turismo' || subView === 'inversion') && businessNavigation && (
            <MarketPanel key={subView} id={subView} state={state} navigation={businessNavigation}
              focusItemId={subView === initialSubView ? focusItemId : undefined} />
          )}
          {subView === 'empresas' && businessNavigation && (
            <BusinessOverview state={state} navigation={businessNavigation} />
          )}
          {subView === 'desarrollo' && (
            <div>
              <h2>Desarrollo territorial y tecnológico</h2>
              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small">{formatScore(nation.technology, 1)}</div>
                  <div className="ns-label">Índice tecnológico nacional</div>
                </div>
                {national && (
                  <div>
                    <div className="ns-hero-small">{formatScore(national.development, 1)}</div>
                    <div className="ns-label">Desarrollo medio ponderado por población</div>
                  </div>
                )}
              </div>
              {regionalRanking.length > 0 && (
                <div style={{ marginTop: 16 }}>
                  <h3>Desarrollo por región</h3>
                  <RankingBars
                    items={[...regionalRanking]
                      .sort((a, b) => b.development - a.development)
                      .slice(0, 10)
                      .map(r => ({
                        id: r.id,
                        label: r.name,
                        value: r.development,
                        displayValue: formatScore(r.development, 1),
                        onSelect: onOpenRegion ? () => onOpenRegion(r.id) : undefined,
                      }))}
                    color="#a28bb0"
                    max={100}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Level 3: Expandable detailed sector & activity tables */}
      {sectorSlices.length > 0 && (
        <DetailDisclosure summary="Información sectorial y actividades detalladas">
          <div className="ns-table-wrap">
            <table className="ns-table">
              <thead>
                <tr>
                  <th>Sector</th>
                  <th>Peso en VAB</th>
                  <th>VAB real (M USD)</th>
                  <th>Ocupados</th>
                </tr>
              </thead>
              <tbody>
                {sectorSlices.map(s => (
                  <tr key={s.sector}>
                    <td>{s.label}</td>
                    <td>{formatPct(s.vabShare, 2)}</td>
                    <td>{formatInteger(s.realValueAdded * 1000)}</td>
                    <td>{formatInteger(s.employed)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {activities.length > 0 && (
            <div className="ns-table-wrap" style={{ marginTop: 16 }}>
              <h3>Principales actividades productivas</h3>
              <table className="ns-table">
                <thead>
                  <tr>
                    <th>Actividad</th>
                    <th>VAB real (M USD)</th>
                    <th>Productividad</th>
                    <th>Crecimiento</th>
                  </tr>
                </thead>
                <tbody>
                  {activities.slice(0, 14).map(row => (
                    <tr key={row.definition.id}>
                      <td>{row.definition.name}</td>
                      <td>{formatInteger(row.valueAdded * 1000)}</td>
                      <td>{formatPct(row.productivity * 100, 0)}</td>
                      <td>{formatPct(row.growth, 1, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DetailDisclosure>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 3. FINANZAS PÚBLICAS
// ---------------------------------------------------------------------------

type FinancePeriodKey = 'recent' | 'latest' | 'ytd' | 'previous';

export function NationFinanceSubject({
  state,
  onOpenMinistry,
}: NationSubjectProps) {
  const finance = state.finance;
  const nation = state.nations[state.playerNationId];

  const report = useMemo(() => (finance ? reports(state) : undefined), [state, finance]);
  const history = useMemo(
    () => (finance ? financeHistory(finance, state.currentDate) : { monthly: [], annual: [] }),
    [finance, state.currentDate],
  );
  const inheritedYear = useMemo(() => (finance ? inheritedFinanceYear(finance) : undefined), [finance]);

  const hasCampaignMonths = Boolean(finance && finance.monthly.length > 0);
  const [periodKey, setPeriodKey] = useState<FinancePeriodKey>(() => (hasCampaignMonths ? 'recent' : 'previous'));
  const [selectedMinistry, setSelectedMinistry] = useState<MinistryId | undefined>();

  if (!finance || !report) {
    return <p className="ns-note">Este país no dispone de contabilidad pública detallada.</p>;
  }

  const periods: Record<FinancePeriodKey, { label: string; period?: FinanceReportPeriod; detail: string }> = {
    latest: {
      label: 'Último mes',
      period: report.latest ?? history.monthly.at(-1),
      detail: report.latest
        ? `Cierre mensual de campaña · ${fiscalMonthLabel(report.latest.date)}`
        : history.monthly.at(-1)
          ? `Referencia mensual heredada · ${fiscalMonthLabel(history.monthly.at(-1)!.date)}`
          : 'Sin cierre mensual',
    },
    ytd: {
      label: 'Este año',
      period: report.ytd,
      detail: `Ejercicio ${state.currentDate.slice(0, 4)} en curso (${report.ytd.months} ${report.ytd.months === 1 ? 'mes' : 'meses'})`,
    },
    previous: {
      label: 'Último año cerrado',
      period: report.previous ?? inheritedYear,
      detail: report.previous
        ? `Ejercicio cerrado de campaña · ${report.previous.date.slice(0, 4)}`
        : inheritedYear
          ? `Ejercicio ${inheritedYear.date.slice(0, 4)} · referencia heredada`
          : 'Sin ejercicio cerrado',
    },
    recent: {
      label: 'Últimos doce meses',
      period: report.recent ?? inheritedYear ?? report.ytd,
      detail: report.recent
        ? `Acumulado de ${report.recent.months} ${report.recent.months === 1 ? 'mes cerrado' : 'meses cerrados'} de campaña`
        : inheritedYear
          ? `Ejercicio ${inheritedYear.date.slice(0, 4)} · referencia heredada`
          : 'En espera del primer cierre mensual',
    },
  };

  const activeEntry = periods[periodKey].period ? periods[periodKey] : periods.previous.period ? periods.previous : periods.ytd;
  const period = activeEntry.period!;
  const isInherited = isInheritedFinance(period);
  const balanceRatio = period.nominal > 0 ? (period.balance / period.nominal) * 100 : 0;
  const taxPressure = period.nominal > 0 ? (period.taxes / period.nominal) * 100 : 0;
  const coveragePer100 = fiscalCoveragePer100(period.income, period.expense);

  const ministrySlices = useMemo(
    () => buildMinistrySpendingSlices(period.ministries),
    [period.ministries],
  );
  const activeMinistry = ministrySlices.find(m => m.id === selectedMinistry) ?? ministrySlices[0];

  // Historical charts — distinguish campaign history vs inherited history clearly
  const campaignMonthlyPoints: HistoryPoint[] = useMemo(
    () => finance.monthly.map(p => ({
      date: p.date,
      label: fiscalMonthLabel(p.date),
      values: {
        balance: p.balance,
        debt: p.debt,
        cash: p.cash ?? nation.treasury,
      },
    })),
    [finance.monthly, nation.treasury],
  );

  const annualPoints: HistoryPoint[] = useMemo(
    () => history.annual.map(p => ({
      date: p.date,
      label: p.date.slice(0, 4),
      values: {
        balance: p.balance,
        debt: p.debt,
        cash: p.cash ?? nation.treasury,
      },
    })),
    [history.annual, nation.treasury],
  );

  const incomeSources = Object.entries(period.sources)
    .filter(([, amount]) => Math.abs(amount) > 1e-6)
    .sort((a, b) => b[1] - a[1]);

  return (
    <div data-testid="nation-view-finanzas">
      {/* Top fiscal balance & income vs expense comparison */}
      <div className="ns-section">
        <div className="ns-section-heading">
          <div>
            <div className="ns-eyebrow">Situación presupuestaria</div>
            <div className="ns-note" style={{ marginTop: 0 }}>{activeEntry.detail}</div>
          </div>
          <div className="ns-chart-periods" role="group" aria-label="Periodo financiero">
            {(['latest', 'ytd', 'previous', 'recent'] as const).map(key => (
              <button
                key={key}
                type="button"
                aria-pressed={periodKey === key}
                onClick={() => setPeriodKey(key)}
              >
                {periods[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="ns-columns">
          <div>
            <div className={`ns-hero ${period.balance < 0 ? 'ns-negative' : period.balance > 0 ? 'ns-positive' : ''}`}>
              <Explain title="Saldo presupuestario del periodo" content={formatUsdExact(period.balance, true)}>
                {formatUsdAbbrev(period.balance, { signed: true })}
              </Explain>
            </div>
            <div className="ns-label">
              {period.balance < 0 ? 'Déficit público' : period.balance > 0 ? 'Superávit público' : 'Equilibrio presupuestario'} · USD
            </div>
          </div>
          <div>
            <div className={`ns-hero ${balanceRatio < 0 ? 'ns-negative' : balanceRatio > 0 ? 'ns-positive' : ''}`}>
              {formatPct(balanceRatio, 1, true)}
            </div>
            <div className="ns-label">Sobre el PIB nominal del periodo</div>
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <BudgetBalanceBars income={period.income} expense={period.expense} large />
        </div>

        {coveragePer100 !== undefined && (
          <p className="ns-note">
            Por cada 100 USD de gasto público, el Estado ingresa aproximadamente <strong>{coveragePer100} USD</strong> en ingresos ordinarios.
            La financiación mediante deuda no se computa como ingreso ordinario.
          </p>
        )}

        <div className="ns-metric-row">
          <div>
            <div className="ns-hero-small">
              <Explain title="Tesorería disponible hoy" content={formatUsdExact(nation.treasury)}>
                {formatUsdAbbrev(nation.treasury)}
              </Explain>
            </div>
            <div className="ns-label">Tesorería · USD</div>
          </div>
          <div>
            <div className="ns-hero-small">
              <Explain title="Deuda pública viva" content={`${formatUsdExact(finance.current.debt)} sobre PIB nominal actual.`}>
                {formatPct(nation.debtRatio, 1)}
              </Explain>
            </div>
            <div className="ns-label">Deuda sobre PIB</div>
          </div>
          <div>
            <div className="ns-hero-small">
              <Explain title="Intereses de la deuda del periodo" content={formatUsdExact(period.interest)}>
                {formatUsdAbbrev(period.interest)}
              </Explain>
            </div>
            <div className="ns-label">Intereses del periodo · USD</div>
          </div>
          <div>
            <div className="ns-hero-small">{formatPct(taxPressure, 1)}</div>
            <div className="ns-label">Presión fiscal sobre PIB</div>
          </div>
        </div>
      </div>

      {/* Ministry spending interactive donut + Financial evolution */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Distribución del gasto público</h2>
          <p className="ns-note" style={{ marginTop: 4 }}>
            Participación real por ministerio en el periodo seleccionado
          </p>

          {ministrySlices.length > 0 ? (
            <>
              <InteractiveDonut
                slices={ministrySlices.map(m => ({
                  id: m.id,
                  label: m.name,
                  value: m.amount,
                  share: m.share,
                  color: m.color,
                  formattedValue: formatUsdAbbrev(m.amount),
                  detail: `${m.name}: ${formatUsdExact(m.amount)} (${formatPct(m.share, 1)})`,
                }))}
                centerValue={formatUsdAbbrev(period.expense)}
                centerLabel="Gasto total"
                selectedId={selectedMinistry}
                onSelect={id => setSelectedMinistry(prev => (prev === id ? undefined : (id as MinistryId)))}
              />
              {activeMinistry && onOpenMinistry && (
                <div className="ns-subnav" style={{ marginTop: 12 }}>
                  <button type="button" onClick={() => onOpenMinistry(activeMinistry.id)}>
                    <Landmark size={13} aria-hidden="true" /> Abrir {activeMinistry.name}
                  </button>
                  <button type="button" onClick={() => onOpenMinistry('hacienda')}>
                    <Landmark size={13} aria-hidden="true" /> Ministerio de Hacienda
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="ns-note">Aún no se ha liquidado gasto ministerial en este periodo.</p>
          )}
        </section>

        <section>
          <h2>Evolución financiera</h2>
          <p className="ns-note" style={{ marginTop: 4 }}>
            {campaignMonthlyPoints.length >= 2
              ? 'Cierres mensuales de campaña y serie anual histórica (referencia heredada + campaña).'
              : 'Serie anual de referencia heredada; los cierres mensuales de campaña se añadirán al avanzar.'}
          </p>

          <HistoryChart
            title="Saldo presupuestario"
            monthly={campaignMonthlyPoints.length >= 2 ? campaignMonthlyPoints : annualPoints}
            annual={campaignMonthlyPoints.length >= 2 ? annualPoints : undefined}
            series={[
              { id: 'balance', label: 'Saldo fiscal', color: '#d49a88', format: v => formatUsdAbbrev(v, { signed: true, currency: true }) },
            ]}
            emptyMessage="Los históricos de campaña estarán disponibles conforme se produzcan cierres mensuales."
          />

          <HistoryChart
            title="Deuda pública"
            monthly={campaignMonthlyPoints.length >= 2 ? campaignMonthlyPoints : annualPoints}
            annual={campaignMonthlyPoints.length >= 2 ? annualPoints : undefined}
            series={[
              { id: 'debt', label: 'Deuda total', color: '#b6a486', format: v => formatUsdAbbrev(v, { currency: true }) },
            ]}
            emptyMessage="Sin cierres suficientes para mostrar la evolución de la deuda."
          />

          <div className="ns-detail" style={{ marginTop: 12 }}>
            <div className="ns-label">Último ejercicio cerrado</div>
            <div className="ns-hero-small">
              {report.previous ? report.previous.date.slice(0, 4) : inheritedYear ? inheritedYear.date.slice(0, 4) : '—'}
            </div>
            <div className="ns-note" style={{ marginTop: 2 }}>
              {report.previous ? 'Cierre de campaña' : isInherited || inheritedYear ? 'Referencia heredada' : 'Sin cierre previo'}
            </div>
          </div>
        </section>
      </div>

      {/* Level 3: Detailed financial statement */}
      <DetailDisclosure summary="Informe financiero detallado">
        <div className="ns-columns" style={{ marginTop: 10 }}>
          <div className="ns-table-wrap">
            <h3>Resumen de cuentas ({periods[periodKey].label})</h3>
            <table className="ns-table">
              <thead>
                <tr>
                  <th>Magnitud</th>
                  <th>Millones USD</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Ingresos ordinarios</td><td>{formatInteger(period.income * 1000)}</td></tr>
                <tr><td>Ingresos tributarios</td><td>{formatInteger(period.taxes * 1000)}</td></tr>
                <tr><td>Gastos totales</td><td>{formatInteger(period.expense * 1000)}</td></tr>
                <tr><td>Saldo presupuestario</td><td className={period.balance < 0 ? 'ns-negative' : 'ns-positive'}>{formatInteger(period.balance * 1000, true)}</td></tr>
                <tr><td>Intereses de deuda</td><td>{formatInteger(period.interest * 1000)}</td></tr>
                <tr><td>Deuda viva actual</td><td>{formatInteger(finance.current.debt * 1000)}</td></tr>
                <tr><td>Tesorería actual</td><td>{formatInteger(nation.treasury * 1000)}</td></tr>
              </tbody>
            </table>
          </div>

          <div className="ns-table-wrap">
            <h3>Fuentes de ingreso</h3>
            {incomeSources.length > 0 ? (
              <table className="ns-table">
                <thead>
                  <tr>
                    <th>Concepto</th>
                    <th>Millones USD</th>
                  </tr>
                </thead>
                <tbody>
                  {incomeSources.map(([name, amount]) => (
                    <tr key={name}>
                      <td>{name}</td>
                      <td>{formatInteger(amount * 1000)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="ns-note">Sin ingresos contabilizados en el periodo.</p>
            )}
          </div>
        </div>
      </DetailDisclosure>
    </div>
  );
}
