import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { LAW_BY_ID } from '../game/civicData';
import { getMinistryTitle, type MinistryId } from '../game/ministries';
import { valueLabel } from '../game/policies';
import { normalizeSearchText } from '../game/regions';
import { economyTimeline, latestEconomy, perCapita, unemploymentRate } from '../game/economy/accounts';
import { SECTOR_LABELS } from '../game/economy/activities';
import { count } from '../game/economy/labor';
import { hiringNeedsBySector, productionByActivity, shortageByGrade, type ActivityFigures } from '../game/economy/queries';
import { ECONOMIC_SECTORS, GRADES, QUALIFICATIONS, type Counts, type EconomicSector, type EconomyFigures, type TerritorialEconomy } from '../game/economy/types';
import type { GameState } from '../game/types';

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const integer = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
const numeric = (value: number) => number.format(value);
export const persons = (value: number) => integer.format(value);
export const percentage = (value: number) => numeric(value) + ' %';
export const money = (value: number) => numeric(value) + ' mil M USD';
const perPerson = (figures: EconomyFigures) => persons(perCapita(figures.nominalGdp, figures.population)) + ' USD';

interface Metric { label: string; value: string }
export function MetricGrid({ values }: { values: Metric[] }) {
  return <dl className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
    {values.map(({ label, value }) => (
      <div key={label} className="rounded border border-mandate-border bg-mandate-raised/60 px-3 py-2.5">
        <dt className="text-xs text-mandate-muted">{label}</dt>
        <dd className="font-mono-num mt-1 text-base text-mandate-light">{value}</dd>
      </div>
    ))}
  </dl>;
}

export function productionMetrics(figures: EconomyFigures, growthLabel = 'Crecimiento real anualizado', growth = figures.growth): Metric[] {
  return [
    { label: 'PIB nominal', value: money(figures.nominalGdp) },
    { label: 'PIB real a precios iniciales', value: money(figures.realGdp) },
    { label: 'PIB por habitante', value: perPerson(figures) },
    { label: growthLabel, value: percentage(growth) },
  ];
}

function LaborTable({ figures, shortage = shortageByGrade(figures) }: { figures: EconomyFigures; shortage?: Counts }) {
  const active = count(figures.active);
  const employed = count(figures.employed);
  const open = count(figures.vacancies);
  return <div className="space-y-3">
    <MetricGrid values={[
      { label: 'Población de 16 años o más', value: persons(figures.workingAge) },
      { label: 'Población activa', value: persons(active) },
      { label: 'Población inactiva de 16 años o más', value: persons(figures.workingAge - active) },
      { label: 'Ocupados', value: persons(employed) },
      { label: 'Desempleados', value: persons(active - employed) },
      { label: 'Tasa de desempleo', value: percentage(unemploymentRate(figures)) },
      { label: 'Tasa de actividad', value: percentage(figures.workingAge ? active / figures.workingAge * 100 : 0) },
      { label: 'Puestos de trabajo', value: persons(employed + open) },
      { label: 'Vacantes', value: persons(open) },
    ]} />
    <section className="civic-panel overflow-x-auto">
      <h3>Cualificación laboral</h3>
      <table className="civic-table">
        <thead><tr>{['Nivel', 'Activos', 'Ocupados', 'Desempleados disponibles', 'Vacantes', 'Escasez inmediata']
          .map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{GRADES.map(grade => <tr key={grade}>
          <th scope="row">{QUALIFICATIONS[grade]}</th>
          <td>{persons(figures.active[grade])}</td><td>{persons(figures.employed[grade])}</td>
          <td>{persons(figures.active[grade] - figures.employed[grade])}</td>
          <td>{persons(figures.vacancies[grade])}</td><td>{persons(shortage[grade])}</td>
        </tr>)}</tbody>
      </table>
      <p className="civic-muted mt-2">La escasez compara las vacantes con los trabajadores disponibles de cualificación suficiente en cada región.</p>
    </section>
  </div>;
}

function SectorLaborTable({ figures, needs }: { figures: EconomyFigures; needs: ReturnType<typeof hiringNeedsBySector> }) {
  return <section className="civic-panel overflow-x-auto">
    <h3>Demanda laboral por sectores</h3>
    <table className="civic-table">
      <thead><tr>{['Sector', 'Ocupados', 'Vacantes', 'Vacantes de cualificación alta', 'Vacantes con escasez local']
        .map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{ECONOMIC_SECTORS.map(sector => {
        const { vacancies, shortage } = needs.sectors[sector];
        return <tr key={sector}><th scope="row">{SECTOR_LABELS[sector]}</th><td>{persons(figures.sectors[sector].employed)}</td>
          <td>{persons(count(vacancies))}</td><td>{persons(vacancies[2])}</td><td>{persons(shortage)}</td></tr>;
      })}</tbody>
    </table>
  </section>;
}

function SectorTable({ figures, priceIndex }: { figures: EconomyFigures; priceIndex: number }) {
  const total = count(ECONOMIC_SECTORS.map(sector => figures.sectors[sector].realValueAdded));
  return <section className="civic-panel overflow-x-auto">
    <h3>Composición económica</h3>
    <table className="civic-table">
      <thead><tr><th scope="col">Sector</th><th scope="col">VAB nominal</th>
        <th scope="col">Peso en el VAB</th><th scope="col">Ocupados</th></tr></thead>
      <tbody>{ECONOMIC_SECTORS.map(sector => {
        const { realValueAdded, employed } = figures.sectors[sector];
        const share = total ? realValueAdded / total * 100 : 0;
        return <tr key={sector}><th scope="row">{SECTOR_LABELS[sector]}</th><td>{money(realValueAdded * priceIndex)}</td>
          <td><span className="block min-w-16 font-mono-num">{percentage(share)}</span>
            <span className="block h-1 bg-mandate-border" aria-hidden="true">
              <span className="block h-1 bg-mandate-accent" style={{ width: share + '%' }} />
            </span>
          </td><td>{persons(employed)}</td></tr>;
      })}</tbody>
    </table>
  </section>;
}

function ActivityExplorer({ activities, priceIndex }: { activities: ActivityFigures[]; priceIndex: number }) {
  const [query, setQuery] = useState('');
  const term = normalizeSearchText(query);
  const matching = activities.filter(row => normalizeSearchText(row.definition.name).includes(term));
  const sectors = ECONOMIC_SECTORS.filter(sector => matching.some(row => row.definition.sector === sector));
  return <section className="civic-panel">
    <h3>Actividades productivas</h3>
    <label className="directory-search">
      <Search size={16} aria-hidden="true" />
      <input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="Buscar actividad productiva" placeholder="Buscar actividad" />
    </label>
    {!matching.length && <p className="civic-muted">No hay actividades que coincidan.</p>}
    {sectors.map(sector => {
      const rows = matching.filter(row => row.definition.sector === sector);
      return <details key={sector + term} className="civic-details" open={term ? true : undefined}>
        <summary>{SECTOR_LABELS[sector]} · {rows.length}</summary>
        <div className="overflow-x-auto">
          <table className="civic-table">
            <thead><tr>{['Actividad', 'VAB nominal', 'Producción bruta real', 'Capacidad real', 'Uso de la capacidad', 'Ocupados', 'Vacantes', 'Productividad', 'Variación mensual']
              .map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
            <tbody>{rows.map(row => <tr key={row.definition.id}>
              <th scope="row">{row.definition.name}</th><td>{money(row.valueAdded * priceIndex)}</td>
              <td>{money(row.grossProduction)}</td><td>{money(row.capacity)}</td>
              <td>{percentage(row.capacity ? row.valueAdded / row.capacity * 100 : 0)}</td>
              <td>{persons(count(row.employed))}</td><td>{persons(count(row.vacancies))}</td>
              <td>{numeric(row.productivity * 100)}</td><td>{percentage(row.growth)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>;
    })}
    {!!matching.length && <p className="civic-muted mt-2">Productividad con base 100 en el inicio. La variación por actividad se pondera por su valor añadido cuando incluye varias regiones.</p>}
  </section>;
}

type HistoryView = 'general' | 'demografia' | 'cualificacion' | 'sectores';
const HISTORY_LABELS: Record<HistoryView, string> = {
  general: 'Indicadores principales', demografia: 'Demografía', cualificacion: 'Cualificación laboral', sectores: 'Sectores',
};

function historyFields(figures: EconomyFigures, view: HistoryView, sector: EconomicSector): Metric[] {
  const { flows } = figures;
  if (view === 'demografia') return [
    { label: 'Población', value: persons(figures.population) }, { label: 'Población de 16 años o más', value: persons(figures.workingAge) },
    { label: 'Nacimientos', value: persons(flows.births) }, { label: 'Defunciones', value: persons(flows.deaths) },
    { label: 'Inmigración exterior', value: persons(flows.immigration) }, { label: 'Emigración exterior', value: persons(flows.emigration) },
    { label: 'Llegadas internas', value: persons(flows.internalArrivals) }, { label: 'Salidas internas', value: persons(flows.internalDepartures) },
  ];
  if (view === 'cualificacion') return [
    ...GRADES.map(grade => ({ label: QUALIFICATIONS[grade], value: persons(figures.active[grade]) })),
    { label: 'Ocupados', value: persons(count(figures.employed)) }, { label: 'Desempleados', value: persons(count(figures.active) - count(figures.employed)) },
    { label: 'Vacantes', value: persons(count(figures.vacancies)) },
  ];
  if (view === 'sectores') {
    const totals = figures.sectors[sector];
    const total = count(Object.values(figures.sectors).map(row => row.realValueAdded));
    return [{ label: 'VAB real', value: money(totals.realValueAdded) }, { label: 'Empleo', value: persons(totals.employed) },
      { label: 'Peso en el VAB', value: percentage(total ? totals.realValueAdded / total * 100 : 0) }];
  }
  return [
    { label: 'Población', value: persons(figures.population) }, ...productionMetrics(figures),
    { label: 'Paro', value: percentage(unemploymentRate(figures)) },
    { label: 'Desarrollo', value: numeric(figures.development) + '/100' },
  ];
}

function EconomyHistory({ economy, regionId, initialView = 'general', initialSector = 'agricultura' }: {
  economy: TerritorialEconomy; regionId?: string; initialView?: HistoryView; initialSector?: EconomicSector;
}) {
  const [view, setView] = useState(initialView);
  const [sector, setSector] = useState(initialSector);
  const rows = economyTimeline(economy, view === 'demografia').map(snapshot => ({ date: snapshot.date, flowMonths: snapshot.flowMonths,
    figures: regionId ? snapshot.regions[regionId] : snapshot.national })).filter(row => !!row.figures).reverse();
  if (!rows.length) return null;
  const cells = historyFields(rows[0].figures, view, sector);
  return <section className="civic-panel">
    <h3>Evolución</h3>
    <div className="directory-filters">
      <label className="flex items-center gap-2 text-mandate-muted">Serie
        <select className="civic-select" value={view} onChange={event => setView(event.target.value as HistoryView)}>
          {(Object.keys(HISTORY_LABELS) as HistoryView[]).map(id => <option key={id} value={id}>{HISTORY_LABELS[id]}</option>)}
        </select>
      </label>
      {view === 'sectores' && <label className="flex items-center gap-2 text-mandate-muted">Sector
        <select className="civic-select" value={sector} onChange={event => setSector(event.target.value as EconomicSector)}>
          {ECONOMIC_SECTORS.map(id => <option key={id} value={id}>{SECTOR_LABELS[id]}</option>)}
        </select>
      </label>}
    </div>
    <div className="overflow-x-auto">
      <table className="civic-table">
        <thead><tr><th scope="col">Corte</th>{cells.map(cell => <th key={cell.label} scope="col">{cell.label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.date}>
          <th scope="row">{formatCalendarDateShort(row.date)}{row.date === economy.history.initial.date ? ' · Inicio'
            : view === 'demografia' && row.flowMonths ? ' · ' + row.flowMonths + ' meses' : ''}</th>
          {historyFields(row.figures, view, sector).map(cell => <td key={cell.label}>{cell.value}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
    {view === 'demografia' && <p className="civic-muted mt-2">Los flujos abarcan el mes de cada cierre o el periodo indicado en los cortes anuales.</p>}
  </section>;
}

function RegionalRanking({ economy, title, metric, select }: {
  economy: TerritorialEconomy; title: string; metric: (figures: EconomyFigures) => number; select?: (id: string) => void;
}) {
  const items = Object.entries(latestEconomy(economy).regions).map(([id, figures]) => ({ id, figures, value: metric(figures) }))
    .sort((a, b) => b.value - a.value);
  const national = latestEconomy(economy).national.nominalGdp;
  return <section className="civic-panel overflow-x-auto">
    <h3>{title}</h3>
    <table className="civic-table">
      <thead><tr><th scope="col">Región</th><th scope="col">PIB nominal</th><th scope="col">Peso nacional</th>
        <th scope="col">Desarrollo</th><th scope="col">Vacantes</th><th scope="col">Escasez laboral</th></tr></thead>
      <tbody>{items.map(({ id, figures }) => <tr key={id}>
        <th scope="row">{select ? <button className="civic-link" type="button" onClick={() => select(id)}>{economy.regions[id].name}</button> : economy.regions[id].name}</th>
        <td>{money(figures.nominalGdp)}</td><td>{percentage(national ? figures.nominalGdp / national * 100 : 0)}</td>
        <td>{numeric(figures.development)}/100</td><td>{persons(count(figures.vacancies))}</td>
        <td>{persons(count(shortageByGrade(figures)))}</td>
      </tr>)}</tbody>
    </table>
  </section>;
}

export function RegionEconomyPanel({ economy, regionId, geography, physical, infrastructure, businesses, market, initialSection }: {
  economy: TerritorialEconomy; regionId: string; geography: Metric[]; physical?: React.ReactNode;
  infrastructure?: React.ReactNode; businesses?: React.ReactNode; market?: React.ReactNode; initialSection?: 'physical' | 'infrastructure';
}) {
  const [tab, setTab] = useState<'general' | 'economia' | 'empleo' | 'evolucion' | 'physical' | 'infrastructure'>(() => {
    if (initialSection === 'physical' && physical) return 'physical';
    if (initialSection === 'infrastructure' && infrastructure) return 'infrastructure';
    return 'general';
  });
  const figures = latestEconomy(economy).regions[regionId];
  const region = economy.regions[regionId];
  const activities = useMemo(() => productionByActivity([region]), [region]);
  const populationChange = (figures.population / Math.max(1, economy.history.initial.regions[regionId].population) - 1) * 100;
  const tabs = { general: 'General', economia: 'Economía', empleo: 'Empleo', evolucion: 'Evolución', physical: 'Energía y recursos',
    infrastructure: 'Infraestructuras' } as const;

  return <div className="space-y-3">
    <div role="group" aria-label="Ficha territorial" className="flex flex-wrap gap-2 border-b border-mandate-border pb-2">
      {(Object.keys(tabs) as (keyof typeof tabs)[]).filter(id => (id !== 'physical' || physical) && (id !== 'infrastructure' || infrastructure))
        .map(id => <button key={id} type="button" aria-pressed={tab === id}
        className="map-control px-3 py-1.5" onClick={() => setTab(id)}>{tabs[id]}</button>)}
    </div>
    {tab === 'general' && <MetricGrid values={[
      ...geography, { label: 'Población', value: persons(figures.population) },
      { label: 'Variación de población desde el inicio', value: percentage(populationChange) },
      ...productionMetrics(figures), { label: 'Tasa de desempleo', value: percentage(unemploymentRate(figures)) },
      { label: 'Desarrollo territorial', value: numeric(figures.development) + '/100' },
    ]} />}
    {tab === 'general' && market}
    {tab === 'economia' && <>
      <SectorTable figures={figures} priceIndex={economy.priceIndex} />
      <ActivityExplorer activities={activities} priceIndex={economy.priceIndex} />
      {businesses}
    </>}
    {tab === 'empleo' && <LaborTable figures={figures} />}
    {tab === 'evolucion' && <EconomyHistory economy={economy} regionId={regionId} />}
    {tab === 'physical' && physical}
    {tab === 'infrastructure' && infrastructure}
  </div>;
}

export type EconomyIndicatorId = 'economia' | 'demografia' | 'empleo' | 'desarrollo';

export function NationalEconomyPanel({ economy, nation, id, onOpenRegion }: {
  economy: TerritorialEconomy; nation: GameState['nations'][string]; id: EconomyIndicatorId; onOpenRegion?: (id: string) => void;
}) {
  const snapshot = latestEconomy(economy);
  const { national: figures, date } = snapshot;
  const needs = useMemo(() => id === 'empleo' ? hiringNeedsBySector(economy.regions, snapshot) : undefined, [id, economy.regions, snapshot]);
  const { flows } = figures;
  const populationGrowth = (figures.population / economy.history.initial.national.population - 1) * 100;
  const production = economy.history.monthly.length ? productionMetrics(figures) : productionMetrics(figures, 'Crecimiento de referencia inicial', economy.trend);
  return <div className="space-y-4">
    <p className="civic-muted">Último corte · {formatCalendarDateShort(date)}</p>
    {id === 'economia' && <>
      <MetricGrid values={[...production, { label: 'PIB real por ocupado', value: persons(perCapita(figures.realGdp, count(figures.employed))) + ' USD' },
        { label: 'Inflación anual', value: percentage(nation.inflation) },
        { label: 'Tesoro', value: money(nation.treasury) }, { label: 'Deuda pública (% del PIB)', value: percentage(nation.debtRatio) }]} />
      <SectorTable figures={figures} priceIndex={economy.priceIndex} />
      <RegionalRanking economy={economy} title="Participación territorial" metric={row => row.nominalGdp} select={onOpenRegion} />
      <EconomyHistory economy={economy} />
    </>}
    {id === 'demografia' && <>
      <MetricGrid values={[
        { label: 'Población total', value: persons(figures.population) }, { label: 'Crecimiento desde el inicio', value: percentage(populationGrowth) },
        { label: 'Población de 16 años o más', value: persons(figures.workingAge) },
        { label: 'Nacimientos del periodo', value: persons(flows.births) }, { label: 'Defunciones del periodo', value: persons(flows.deaths) },
        { label: 'Inmigración exterior del periodo', value: persons(flows.immigration) }, { label: 'Emigración exterior del periodo', value: persons(flows.emigration) },
      ]} />
      <EconomyHistory economy={economy} initialView="demografia" />
    </>}
    {needs && <>
      <LaborTable figures={figures} shortage={needs.shortage} />
      <SectorLaborTable figures={figures} needs={needs} />
      <EconomyHistory economy={economy} initialView="cualificacion" />
    </>}
    {id === 'desarrollo' && <>
      <MetricGrid values={[
        { label: 'Tecnología nacional', value: numeric(nation.technology) + '/100' },
        { label: 'Desarrollo territorial ponderado', value: numeric(figures.development) + '/100' },
        { label: 'PIB por habitante', value: perPerson(figures) },
      ]} />
      <RegionalRanking economy={economy} title="Desarrollo por regiones" metric={row => row.development} select={onOpenRegion} />
      <EconomyHistory economy={economy} />
    </>}
  </div>;
}

const MINISTRY_SECTORS: Partial<Record<MinistryId, EconomicSector[]>> = {
  agricultura: ['agricultura'], industria: ['industria', 'energia'], ciencia: ['tecnologia'], economia: ['servicios'],
};

export function ministryEconomyLabel(ministryId: MinistryId): string | undefined {
  switch (ministryId) {
    case 'agricultura': return 'Producción primaria';
    case 'industria': return 'Actividad industrial';
    case 'ciencia': return 'Alta tecnología';
    case 'economia': return 'Comercio y servicios';
    case 'trabajo': return 'Mercado laboral';
    case 'educacion': return 'Cualificación laboral';
  }
}

export function MinistryEconomyPanel({ economy, ministryId, onOpenRegion }: {
  economy: TerritorialEconomy; ministryId: MinistryId; onOpenRegion?: (id: string) => void;
}) {
  const snapshot = latestEconomy(economy);
  const scope = MINISTRY_SECTORS[ministryId];
  const activities = useMemo(() => scope
    ? productionByActivity(Object.values(economy.regions)).filter(row => scope.includes(row.definition.sector)) : [],
  [economy.regions, scope]);
  const needs = useMemo(() => scope ? undefined : hiringNeedsBySector(economy.regions, snapshot), [economy.regions, snapshot, scope]);
  const headline = ministryEconomyLabel(ministryId) ?? getMinistryTitle(ministryId);
  if (!scope) return <div className="space-y-3">
    <h3>{headline}</h3>
    <LaborTable figures={snapshot.national} shortage={needs?.shortage} />
    {ministryId === 'trabajo' && needs && <>
      <SectorLaborTable figures={snapshot.national} needs={needs} />
      <RegionalRanking economy={economy} title="Territorios con más vacantes" metric={row => count(row.vacancies)} select={onOpenRegion} />
    </>}
    {ministryId === 'educacion' && <section className="civic-panel">
      <h3>Políticas educativas aplicadas</h3>
      <MetricGrid values={['becas', 'tasas-universidad', 'investigacion'].map(id => {
        const law = LAW_BY_ID[id];
        const control = law.control!;
        return { label: law.title, value: valueLabel(id, control.baseline + (economy.appliedPolicies[id] ?? 0) * control.effectUnit) };
      })} />
    </section>}
    <EconomyHistory economy={economy} initialView="cualificacion" />
  </div>;

  const totalAdded = count(activities.map(row => row.valueAdded));
  const sortedRegions = Object.entries(snapshot.regions).map(([id, region]) =>
    ({ id, value: count(scope.map(sector => region.sectors[sector].realValueAdded)) }))
    .filter(row => row.value > 0).sort((a, b) => b.value - a.value);
  return <div className="space-y-3">
    <h3>{headline}</h3>
    <MetricGrid values={[
      { label: 'Valor añadido nominal', value: money(totalAdded * economy.priceIndex) },
      { label: 'Capacidad productiva real', value: money(count(activities.map(row => row.capacity))) },
      { label: 'Ocupados', value: persons(count(activities.map(row => count(row.employed)))) },
      { label: 'Ocupados con cualificación alta', value: persons(count(activities.map(row => row.employed[2]))) },
      { label: 'Vacantes', value: persons(count(activities.map(row => count(row.vacancies)))) },
      { label: 'Productividad (base 100)', value: numeric(totalAdded ? count(activities.map(row => row.productivity * row.valueAdded)) / totalAdded * 100 : 0) },
    ]} />
    <section className="civic-panel">
      <h3>Principales territorios por valor añadido</h3>
      <ul className="divide-y divide-mandate-border/60">{sortedRegions.slice(0, 7).map(row => <li key={row.id} className="flex justify-between gap-2 py-2">
        {onOpenRegion ? <button type="button" className="civic-link" onClick={() => onOpenRegion(row.id)}>{economy.regions[row.id].name}</button> : economy.regions[row.id].name}
        <span className="font-mono-num">{money(row.value * economy.priceIndex)}</span>
      </li>)}</ul>
    </section>
    <ActivityExplorer activities={activities} priceIndex={economy.priceIndex} />
    <EconomyHistory economy={economy} initialView="sectores" initialSector={scope[0]} />
  </div>;
}
