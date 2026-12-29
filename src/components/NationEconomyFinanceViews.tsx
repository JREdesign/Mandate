import { useId, useMemo, useState } from 'react';
import { CalendarDays, ChevronRight, HardHat, Landmark } from 'lucide-react';
import { latestEconomy, perCapita, unemploymentRate } from '../game/economy/accounts';
import { productionByActivity } from '../game/economy/queries';
import { isOpenProject } from '../game/constructionWork';
import { financeHistory, fiscalMonthLabel, inheritedFinanceYear, isInheritedFinance } from '../game/finance/history';
import { consolidate } from '../game/finance/ledger';
import { fiscalBalanceReport, reports } from '../game/finance/reports';
import { interiorCut } from '../game/interior/model';
import { justiceCut, prisonOccupancy } from '../game/justice/model';
import type { MinistryId } from '../game/ministries';
import {
  buildAgeGroups,
  buildLaborComposition,
  buildMinistrySpendingSlices,
  buildSectorSlices,
  comparableEconomyMonths,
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
import { addMonths, formatCalendarDateShort } from '../game/calendar';
import { ECONOMY_CONCEPTS, economyBalancePeriod, formatSpanishMonthLong } from '../game/concepts';
import { yearAtClose } from '../game/statisticalHistory';
import type { CivicIssue, GameState, NewsReference } from '../game/types';
import type { FinanceReportPeriod } from '../game/finance/types';
import { Explain } from './Explain';
import { MarketPanel } from './ExchangePanels';
import { ProductionTrade } from './ProductionTrade';
import { BusinessOverview, type BusinessNavigation } from './EnterprisePanels';
import { CompactPublicOpinionSummary } from './PublicOpinionSummary';
import { TreasuryForecast } from './TreasuryAccounts';
import { incomeName } from './treasuryFigures';
import './treasuryExecutive.css';
import './treasury.css';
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
  onReference?: (reference: NewsReference) => void;
  onOpenPublicWorks?: () => void;
  onOpenPublicOpinion?: (issueId?: CivicIssue) => void;
  businessNavigation?: BusinessNavigation;
}

function nationalAccounts(finance: GameState['finance']) {
  if (!finance) return;
  const recent = consolidate(finance.monthly.slice(-12));
  if (recent) return {
    period: recent,
    label: `${recent.months} ${recent.months === 1 ? 'mes' : 'meses'} hasta ${formatSpanishMonthLong(recent.date)}`,
  };
  const inherited = inheritedFinanceYear(finance);
  if (inherited) return { period: inherited, label: `${inherited.date.slice(0, 4)} · referencia heredada` };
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
  const panoramaId = useId();
  const nation = state.nations[state.playerNationId];
  const economy = state.territorialEconomy;
  const snapshot = economy ? latestEconomy(economy) : undefined;
  const national = snapshot?.national;

  const sectorSlices = useMemo(
    () => (national ? buildSectorSlices(national) : []),
    [national],
  );
  const topSector = sectorSlices[0];

  const financePeriod = useMemo(() => nationalAccounts(state.finance), [state.finance]);

  const fiscalBalance = state.finance && fiscalBalanceReport(state.finance);
  const financeRatio = fiscalBalance?.ratio;
  const cash = state.finance?.current.cash;
  const debt = state.finance?.current.debt;
  const nominal = state.finance?.current.nominal;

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

  const projects = (state.construction?.projects ?? []).filter(project => !project.sponsorCompanyId);
  const activeWorks = projects.filter(isOpenProject).length;
  const comparison = economy && comparableEconomyMonths(economy.history);
  let reading = 'Puede consultar las cifras de partida. Dos balances mensuales consecutivos permitirán ver cómo evolucionan la producción y el empleo.';
  if (comparison) {
    const { latest, previous } = comparison;
    const month = formatSpanishMonthLong(addMonths(latest.date, -1));
    const priorMonth = formatSpanishMonthLong(addMonths(previous.date, -1));
    const realChange = previous.national.realGdp > 0 ? (latest.national.realGdp / previous.national.realGdp - 1) * 100 : undefined;
    const currentRate = unemploymentRate(latest.national);
    const priorRate = unemploymentRate(previous.national);
    const production = realChange === undefined ? '' : Math.abs(realChange) < .005
      ? `En ${month}, la producción apenas cambió frente al mes anterior. `
      : `En ${month}, la producción ${realChange > 0 ? 'creció' : 'cayó'} un ${formatPct(Math.abs(realChange), 2)} frente a ${priorMonth}. `;
    reading = `${production}El desempleo pasó del ${formatPct(priorRate, 1)} al ${formatPct(currentRate, 1)} entre ambos meses.`;
    if (!production) reading = `En ${month}, la tasa de desempleo fue del ${formatPct(currentRate, 1)}, frente al ${formatPct(priorRate, 1)} de ${priorMonth}.`;
  } else if (snapshot && economy?.history.monthly.length) {
    reading = 'Ya puede consultar el último balance mensual. Cuando haya dos meses consecutivos, podrá comparar la producción y el empleo.';
  } else if (!economy) {
    reading = 'Para este país se dispone de las cifras generales. El detalle de la producción y el empleo por territorio todavía no está disponible.';
  }

  return (
    <div data-testid="nation-view-general">
      <section className="ns-national-brief" aria-labelledby={panoramaId}>
        <div>
          <h2 id={panoramaId}>Panorama nacional</h2>
          <p>Las cuentas del Estado, el trabajo y las condiciones de vida dan perspectivas distintas sobre el país. Desde aquí puede seguir cada una de ellas.</p>
        </div>
        <p data-testid="national-reading">{reading}</p>
      </section>
      {/* Row 1: Asymmetric 1.15fr 1fr — Economy + Public Finance */}
      <div className="ns-section ns-overview-top">
        <section>
          <div className="ns-section-heading">
            <h2>Economía</h2>
            <button type="button" className="ns-link" onClick={() => onSelectSubject('economia')}>
              Ver detalle <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
          {state.exchange && <button type="button" className="ns-link" onClick={() => onSelectSubject('economia', 'produccion-comercio')}>
            Producción y comercio <ChevronRight size={14} aria-hidden="true" />
          </button>}

          <div className="ns-eyebrow">Producción nacional</div>
          <div className="ns-hero">
            <Explain
              title="PIB"
              content={
                national
                  ? `${ECONOMY_CONCEPTS.gdp} A ${formatCalendarDateShort(snapshot!.date)}, asciende a ${formatUsdExact(national.nominalGdp)} a ritmo anual.`
                  : `La estimación nacional asciende a ${formatUsdExact(nation.gdp)} a precios corrientes.`
              }
            >
              {formatUsdAbbrev(national?.nominalGdp ?? nation.gdp)}
            </Explain>
          </div>
          <div className="ns-label">
            PIB a ritmo anual · Crecimiento económico {formatPct(nation.gdpGrowth, 1, true)} {economy?.history.monthly.length ? 'a ritmo anual' : 'de partida'}
          </div>

          {topSector && (
            <div className="ns-metric-row">
              <div>
                <div className="ns-hero-small">{formatPct(topSector.vabShare, 1)}</div>
                <div className="ns-label">Peso de {topSector.label.toLowerCase()} en el valor añadido</div>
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
                  content={fiscalBalance
                    ? `${financePeriod.label}. ${ECONOMY_CONCEPTS.balance} El saldo de ${formatUsdExact(fiscalBalance.balance, true)} se compara con el PIB anual de referencia.`
                    : 'El saldo es la diferencia entre ingresos y gastos. La comparación con el PIB estará disponible al contar con un primer balance mensual.'}
                >
                  {financeRatio === undefined ? '—' : formatPct(financeRatio, 1, true)}
                </Explain>
              </div>
              <div className="ns-label">Saldo presupuestario sobre PIB · {financePeriod.label}</div>

              <div style={{ marginTop: 10 }}>
                <BudgetBalanceBars
                  income={financePeriod.period.income}
                  expense={financePeriod.period.expense}
                  period={financePeriod.label}
                />
              </div>

              <div className="ns-metric-row">
                <div>
                  <div className="ns-hero-small">
                    <Explain title="Tesorería actual" content={`${ECONOMY_CONCEPTS.treasury} Después de sumar los cobros y restar los pagos del mes, quedan ${formatUsdExact(cash ?? 0)}.`}>
                      {cash === undefined ? '—' : formatUsdAbbrev(cash)}
                    </Explain>
                  </div>
                  <div className="ns-label">Tesorería · USD</div>
                </div>
                <div>
                  <div className="ns-hero-small">
                    <Explain title="Deuda pública actual" content={`${ECONOMY_CONCEPTS.debtRatio} La deuda asciende hoy a ${formatUsdExact(debt ?? 0)}.`}>
                      {debt !== undefined && nominal && nominal > 0 ? formatPct(debt / nominal * 100, 1) : '—'}
                    </Explain>
                  </div>
                  <div className="ns-label">Deuda sobre PIB</div>
                </div>
              </div>
            </>
          ) : (
            <p className="ns-note">Aún no se dispone de cuentas públicas detalladas para este país.</p>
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
                  content={`${ECONOMY_CONCEPTS.unemployment} Según el último balance disponible, hay ${formatPeopleExact(labor.unemployed, 'personas sin empleo')} entre ${formatPeopleExact(labor.active, 'personas activas')}.`}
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
            <p className="ns-note">Por ahora, este país carece de un desglose de empleo por región.</p>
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
              content={`Personas que residen en el país según el último recuento disponible. ${formatPeopleExact(ageData?.total ?? Math.round(nation.population * 1_000_000), 'habitantes')}.`}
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
                    tooltip: `Hay ${formatInteger(justice!.prisoners)} personas recluidas para ${formatInteger(justice!.places)} plazas físicas. La cifra incluye las plazas que los centros no pueden utilizar con los medios actuales.`,
                  }}
                />
              )}
            </>
          ) : (
            <p className="ns-note">Todavía no hay balances de seguridad ni de justicia que consultar para este país.</p>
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
                ? 'El registro todavía no recoge ninguna obra.'
                : `${activeWorks} ${activeWorks === 1 ? 'obra pendiente de terminar' : 'obras pendientes de terminar'} de ${projects.length} registradas.`}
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
  { id: 'produccion-comercio', label: 'Producción y comercio' },
  { id: 'comercio', label: 'Comercio exterior' },
  { id: 'turismo', label: 'Turismo' },
  { id: 'inversion', label: 'Inversión' },
  { id: 'empresas', label: 'Empresas' },
  { id: 'desarrollo', label: 'Desarrollo' },
];

export function NationEconomySubject({
  state,
  initialSubView,
  onSelectSubject,
  focusItemId,
  onOpenRegion,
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
  const campaignEconomy = Boolean(economy?.history.monthly.length);
  const economyPeriod = economyBalancePeriod(economy?.history.monthly.at(-1)?.date);
  const finance = state.finance;
  const accounts = useMemo(() => nationalAccounts(finance), [finance]);
  const debtRatio = finance && finance.current.nominal > 0 ? finance.current.debt * 100 / finance.current.nominal : undefined;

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
      label: snap === economy.history.initial ? formatCalendarDateShort(snap.date) : formatSpanishMonthLong(addMonths(snap.date, -1)),
      origin: snap === economy.history.initial ? 'Referencia inicial' : undefined,
      values: {
        gdp: snap.national.nominalGdp,
        growth: snap.national.growth,
      },
    }));
  }, [economy]);

  const annualGdpPoints: HistoryPoint[] = useMemo(() => {
    if (!economy || economy.history.annual.length < 1) return [];
    return economy.history.annual.map(snap => ({
      date: snap.date,
      label: String(yearAtClose(snap)),
      values: {
        gdp: snap.national.nominalGdp,
        growth: snap.national.growth,
      },
    }));
  }, [economy]);

  const monthlySectorPoints: HistoryPoint[] = useMemo(() => {
    if (!economy || economy.history.monthly.length < 1) return [];
    const topIds = sectorSlices.slice(0, 4).map(s => s.sector);
    return [economy.history.initial, ...economy.history.monthly].map(snap => ({
      date: snap.date,
      label: formatCalendarDateShort(snap.date),
      origin: snap === economy.history.initial ? 'Referencia inicial' : undefined,
      values: Object.fromEntries(topIds.map(id => [id, snap.national.sectors[id].realValueAdded])),
    }));
  }, [economy, sectorSlices]);

  return (
    <div data-testid="nation-view-economia">
      <div className="ns-subnav ns-economy-navigation" role="group" aria-label="Consultas económicas">
        {ECONOMY_SUBVIEWS.map(item => (
          <button key={item.id} type="button" aria-pressed={subView === item.id} onClick={() => setSubView(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      {subView === 'resumen' && <>
      <div className="ns-section ns-economy-panorama">
        <section className="ns-economy-output" aria-label="Panorama económico">
          <h2>Panorama económico</h2>
          <p className="ns-note">{economyPeriod}</p>
          <div className="ns-hero">
            <Explain title="PIB" content={`${ECONOMY_CONCEPTS.gdp} ${economyPeriod}. La cifra equivale a ${formatUsdExact(national?.nominalGdp ?? nation.gdp)} a ritmo anual.`}>
              {formatUsdAbbrev(national?.nominalGdp ?? nation.gdp, { currency: true })}
            </Explain>
          </div>
          <div className="ns-label">PIB · a ritmo anual</div>
          <dl className="ns-economy-indicators">
            <div>
              <dt>Crecimiento económico</dt>
              <dd className={campaignEconomy && nation.gdpGrowth < 0 ? 'ns-negative' : campaignEconomy && nation.gdpGrowth > 0 ? 'ns-positive' : undefined}>
                <Explain title="Crecimiento económico" content={`${ECONOMY_CONCEPTS.growth} ${campaignEconomy
                  ? `${economyPeriod}. ${ECONOMY_CONCEPTS.growthBasis}` : 'Tasa de partida. Los primeros balances permitirán medir el cambio de la producción en la campaña.'}`}>
                  {formatPct(nation.gdpGrowth, 1, true)}
                </Explain>
              </dd>
              <small>{campaignEconomy ? 'A ritmo anual' : 'Tasa de partida'}</small>
            </div>
            <div>
              <dt>Inflación</dt>
              <dd><Explain title="Inflación" content={`${ECONOMY_CONCEPTS.inflation} Tasa a ritmo anual vigente el ${formatCalendarDateShort(state.currentDate)}. Puede variar con los impuestos, la escasez y los precios del comercio.`}>
                {formatPct(nation.inflation, 1)}
              </Explain></dd>
              <small>A ritmo anual</small>
            </div>
            {national && <>
              <div>
                <dt>Desempleo</dt>
                <dd><Explain title="Desempleo" content={`${ECONOMY_CONCEPTS.unemployment} ${economyPeriod}. El dato procede del balance de empleo del país.`}>
                  {formatPct(unemploymentRate(national), 1)}
                </Explain></dd>
              </div>
              <div>
                <dt>PIB por habitante</dt>
                <dd><Explain title="PIB por habitante" content={`${ECONOMY_CONCEPTS.perCapita} ${economyPeriod}. Se usa el PIB a ritmo anual y la población de ese mismo balance.`}>
                  {formatInteger(perCapita(national.nominalGdp, national.population))} USD
                </Explain></dd>
              </div>
            </>}
          </dl>
        </section>
        {finance && <section className="ns-economy-accounts" aria-label="Cuentas del Estado">
          <div className="ns-section-heading">
            <h2>Cuentas del Estado</h2>
            <button type="button" className="ns-link" onClick={() => onSelectSubject('finanzas')}>Ver finanzas <ChevronRight size={14} aria-hidden="true" /></button>
          </div>
          <dl className="ns-economy-indicators ns-economy-stocks">
            <div><dt>Tesorería</dt><dd><Explain title="Tesorería" content={`${ECONOMY_CONCEPTS.treasury} Saldo del libro de Hacienda el ${formatCalendarDateShort(state.currentDate)}. ${formatUsdExact(finance.current.cash)}.`}>
              {formatUsdAbbrev(finance.current.cash)} USD
            </Explain></dd></div>
            {debtRatio !== undefined && <div><dt>Deuda sobre PIB</dt><dd><Explain title="Deuda sobre PIB" content={`${ECONOMY_CONCEPTS.debt} ${ECONOMY_CONCEPTS.debtRatio} La deuda asciende a ${formatUsdExact(finance.current.debt)}.`}>
              {formatPct(debtRatio, 1)}
            </Explain></dd></div>}
          </dl>
          {accounts ? <>
            <p className="ns-note">{accounts.label}</p>
            <BudgetBalanceBars income={accounts.period.income} expense={accounts.period.expense} period={accounts.label} />
            <p className="ns-economy-balance">
              {accounts.period.balance < 0 ? 'Déficit' : accounts.period.balance > 0 ? 'Superávit' : 'Saldo equilibrado'}
              <Explain title="Saldo presupuestario" content={`${ECONOMY_CONCEPTS.balance} ${accounts.label}. El saldo es de ${formatUsdExact(accounts.period.balance, true)}. Los préstamos se registran como financiación.`}>
                <strong className={accounts.period.balance < 0 ? 'ns-negative' : accounts.period.balance > 0 ? 'ns-positive' : undefined}>
                  {formatUsdAbbrev(accounts.period.balance, {signed: true})} USD
                </strong>
              </Explain>
            </p>
          </> : <p className="ns-note">El primer balance mostrará los ingresos, los gastos y el saldo del Estado.</p>}
        </section>}
      </div>

      {/* Dynamic proportional Treemap */}
      {sectorSlices.length > 0 && (
        <div className="ns-section">
          <h2>Estructura productiva</h2>
          <p className="ns-note" style={{ marginTop: 4 }}>
            El tamaño de cada sector refleja cuánto aporta al valor añadido del país. Se descuenta lo que cada actividad emplea para producir y se compara a los precios del inicio.
          </p>
          <SectorTreemap slices={sectorSlices} />
        </div>
      )}

      {/* Regional ranking + Economic sub-queries */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Distribución territorial del PIB</h2>
          <p className="ns-note" style={{ marginTop: 4, marginBottom: 12 }}>
            Compare cuánto aporta cada región al PIB del país. Puede abrir su ficha desde el gráfico.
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
            <p className="ns-note">Para este país solo se dispone de la producción nacional, sin un reparto por regiones.</p>
          )}
        </section>

        <section>
          <h2>El recorrido de la economía</h2>
            <div className="ns-embedded-subview">
              <HistoryChart
                title="PIB a ritmo anual"
                monthly={monthlyGdpPoints}
                annual={annualGdpPoints}
                series={[{ id: 'gdp', label: 'PIB', color: '#f3dfb8', format: v => formatUsdAbbrev(v, { currency: true }) }]}
                emptyMessage="El primer balance mensual permitirá comparar el PIB con la cifra de partida."
              />
              <HistoryChart
                title="Crecimiento económico a ritmo anual"
                monthly={monthlyGdpPoints}
                annual={annualGdpPoints}
                series={[{ id: 'growth', label: 'Crecimiento', color: '#7497a8', format: v => formatPct(v, 1, true) }]}
                emptyMessage="Los primeros balances mostrarán cómo cambia la producción a lo largo de la campaña."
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
        </section>
      </div>
      </>}

      {/* Active complementary economic subview (full width for readability) */}
      {subView !== 'resumen' && (
        <div className="ns-section" data-testid={`nation-economy-subview-${subView}`} data-nation-subfocus={subView}>
          {subView === 'produccion-comercio' && <ProductionTrade state={state} focus={subView === initialSubView ? focusItemId : undefined}
            onReference={businessNavigation?.reference} onNegotiate={businessNavigation?.negotiateTrade} onMarkets={() => setSubView('comercio')} />}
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
      {subView === 'resumen' && sectorSlices.length > 0 && (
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
  onReference,
}: NationSubjectProps) {
  const finance = state.finance;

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
    ? `Balance de ${fiscalMonthLabel(report.latest.date).toLocaleLowerCase('es')}`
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
        ? `Cuentas de ${report.recent.months} ${report.recent.months === 1 ? 'mes contabilizado' : 'meses contabilizados'} hasta ${formatSpanishMonthLong(report.recent.date)}`
        : inheritedYear
          ? `Ejercicio ${inheritedYear.date.slice(0, 4)} · referencia heredada`
          : 'En espera del primer cierre mensual',
    },
  };

  const activeEntry = periods[periodKey].period ? periods[periodKey] : periods.previous.period ? periods.previous : periods.ytd;
  const period = activeEntry.period!;
  const isInherited = isInheritedFinance(period);
  const nominal = periodKey === 'recent' && !isInherited && report.recent ? finance.current.nominal : period.nominal;
  const balanceRatio = nominal > 0 ? (period.balance / nominal) * 100 : undefined;
  const taxPressure = period.nominal > 0 ? (period.taxes / period.nominal) * 100 : undefined;
  const coveragePer100 = fiscalCoveragePer100(period.income, period.expense);

  const ministrySlices = useMemo(
    () => buildMinistrySpendingSlices(period.ministries),
    [period.ministries],
  );
  const activeMinistry = ministrySlices.find(m => m.id === selectedMinistry);

  // Historical charts — distinguish campaign history vs inherited history clearly
  const campaignMonthlyPoints: HistoryPoint[] = useMemo(
    () => finance.monthly.map(p => ({
      date: p.date,
      label: fiscalMonthLabel(p.date),
      values: {
        balance: p.balance,
        debt: p.debt,
      },
    })),
    [finance.monthly],
  );

  const annualPoints: HistoryPoint[] = useMemo(
    () => history.annual.map(p => ({
      date: p.date,
      label: p.date.slice(0, 4),
      origin: isInheritedFinance(p) ? 'Referencia heredada del escenario' : 'Cuentas de campaña',
      values: {
        balance: p.balance,
        debt: p.debt,
      },
    })),
    [history.annual],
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
                disabled={!periods[key].period}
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
              <Explain title="Saldo presupuestario del periodo" content={
                `${activeEntry.detail}. ${ECONOMY_CONCEPTS.balance} Los ingresos suman ${formatUsdExact(period.income)} y los gastos ${formatUsdExact(period.expense)}.`
              }>
                {formatUsdAbbrev(period.balance, { signed: true })}
              </Explain>
            </div>
            <div className="ns-label">
              {period.balance < 0 ? 'Déficit público' : period.balance > 0 ? 'Superávit público' : 'Equilibrio presupuestario'} · USD
            </div>
          </div>
          <div>
            <div className={`ns-hero ${period.balance < 0 ? 'ns-negative' : period.balance > 0 ? 'ns-positive' : ''}`}>
              <Explain title="Saldo como proporción del PIB" content={
                `Se compara el saldo del periodo con el PIB anual de referencia (${formatUsdExact(nominal)}). La vista de los últimos doce meses utiliza el PIB vigente, igual que Hacienda.`
              }>{balanceRatio === undefined ? '—' : formatPct(balanceRatio, 1, true)}</Explain>
            </div>
            <div className="ns-label">Sobre el PIB anual de referencia</div>
          </div>
        </div>

        <div style={{ marginTop: 14 }}>
          <BudgetBalanceBars income={period.income} expense={period.expense} period={activeEntry.detail} large />
        </div>

        {coveragePer100 !== undefined && (
          <p className="ns-note">
            Por cada 100 USD de gasto del periodo, los ingresos cubren aproximadamente <strong>{coveragePer100} USD</strong>.
            El dinero recibido en préstamo entra en caja y se registra como financiación.
          </p>
        )}

        <div className="ns-metric-row">
          <div>
            <div className="ns-hero-small">
              <Explain title="Tesorería disponible hoy" content={`${ECONOMY_CONCEPTS.treasury} A ${formatCalendarDateShort(state.currentDate)}, se suman ${formatUsdExact(finance.current.receipts)} de cobros del mes a los ${formatUsdExact(finance.current.opening)} que había al empezar y se restan ${formatUsdExact(finance.current.payments)} en pagos.`}>
                {formatUsdAbbrev(finance.current.cash)}
              </Explain>
            </div>
            <div className="ns-label">Tesorería de hoy · USD</div>
          </div>
          <div>
            <div className="ns-hero-small">
              <Explain title="Deuda pública pendiente" content={`${ECONOMY_CONCEPTS.debt} ${ECONOMY_CONCEPTS.debtRatio} El importe de hoy es de ${formatUsdExact(finance.current.debt)}.`}>
                {finance.current.nominal > 0 ? formatPct(finance.current.debt * 100 / finance.current.nominal, 1) : '—'}
              </Explain>
            </div>
            <div className="ns-label">Deuda sobre PIB</div>
          </div>
          <div>
            <div className="ns-hero-small">
              <Explain title="Intereses de la deuda del periodo" content={`${activeEntry.detail}. Coste de los intereses reconocidos como gasto, incluidos los que todavía queden por pagar.`}>
                {formatUsdAbbrev(period.interest)}
              </Explain>
            </div>
            <div className="ns-label">Intereses del periodo · USD</div>
          </div>
          <div>
            <div className="ns-hero-small"><Explain title="Recaudación sobre PIB" content={
                `Compara los ${formatUsdExact(period.taxes)} ingresados en impuestos y cotizaciones durante el periodo con su PIB anual de referencia.`
            }>{taxPressure === undefined ? '—' : formatPct(taxPressure, 1)}</Explain></div>
            <div className="ns-label">Presión fiscal sobre PIB</div>
          </div>
        </div>
        {onReference && <button type="button" className="ns-link ns-finance-calendar"
          onClick={() => onReference({ kind: 'treasury-section', id: 'debt-calendar' })}>
          <CalendarDays size={15} aria-hidden="true" /> Consultar próximos pagos de deuda
        </button>}
      </div>

      <div className="ns-section">
        <div className="treasury-surface ns-fiscal-forecast">
          <TreasuryForecast forecast={report.forecast} />
        </div>
      </div>

      {/* Ministry spending interactive donut + Financial evolution */}
      <div className="ns-section ns-columns">
        <section>
          <h2>Distribución del gasto público</h2>
          <p className="ns-note" style={{ marginTop: 4 }}>
            {isInherited ? 'Distribución aproximada del gasto en la referencia anterior a la campaña.' : 'Las porciones muestran cómo se reparte el gasto del periodo entre los ministerios.'}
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
              {activeMinistry && onReference && (
                <div className="ns-subnav" style={{ marginTop: 12 }}>
                  <button type="button" onClick={() => onReference({ kind: 'treasury-spending', id: activeMinistry.id })}>
                    <Landmark size={13} aria-hidden="true" /> Consultar el desglose de {activeMinistry.name} en Hacienda
                  </button>
                </div>
              )}
            </>
          ) : (
            <p className="ns-note">Las cuentas de este periodo todavía no registran gasto de los ministerios.</p>
          )}
        </section>

        <section>
          <h2>Evolución financiera</h2>
          <p className="ns-note" style={{ marginTop: 4 }}>
            {history.annual.some(isInheritedFinance)
              ? 'Los ejercicios anteriores a la campaña son estimaciones de referencia. Los balances de su partida aparecen a medida que se contabilizan.'
              : 'Compare los meses y ejercicios que ya se han contabilizado en esta campaña.'}
          </p>

          <HistoryChart
            title="Saldo presupuestario"
            monthly={campaignMonthlyPoints}
            annual={annualPoints}
            series={[
              { id: 'balance', label: 'Saldo fiscal', color: '#d49a88', format: v => formatUsdAbbrev(v, { signed: true, currency: true }) },
            ]}
            emptyMessage="Podrá comparar el saldo cuando haya dos balances del mismo tipo."
          />

          <HistoryChart
            title="Deuda pública"
            monthly={campaignMonthlyPoints}
            annual={annualPoints}
            series={[
              { id: 'debt', label: 'Deuda total', color: '#b6a486', format: v => formatUsdAbbrev(v, { currency: true }) },
            ]}
            emptyMessage="El principal pendiente de hoy figura arriba. Podrá seguir su evolución cuando haya dos balances comparables."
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
            <h3>Resumen de cuentas</h3>
            <p className="ns-note">{activeEntry.detail}</p>
            <table className="ns-table">
              <thead>
                <tr>
                  <th>Magnitud</th>
                  <th>Millones USD</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Ingresos públicos</td><td>{formatInteger(period.income * 1000)}</td></tr>
                <tr><td>Ingresos tributarios</td><td>{formatInteger(period.taxes * 1000)}</td></tr>
                <tr><td>Gastos totales</td><td>{formatInteger(period.expense * 1000)}</td></tr>
                <tr><td>Saldo presupuestario</td><td className={period.balance < 0 ? 'ns-negative' : period.balance > 0 ? 'ns-positive' : undefined}>{formatInteger(period.balance * 1000, true)}</td></tr>
                <tr><td>Intereses de deuda</td><td>{formatInteger(period.interest * 1000)}</td></tr>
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
                      <td>{incomeName(name)}</td>
                      <td>{formatInteger(amount * 1000)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="ns-note">Todavía no constan ingresos en las cuentas de este periodo.</p>
            )}
          </div>
        </div>
      </DetailDisclosure>
    </div>
  );
}
