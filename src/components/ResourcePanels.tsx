import { useMemo, useState, type ReactNode } from 'react';
import { Search, MapPin } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { formatSpanishMonthLong } from '../game/concepts';
import { SECTOR_LABELS, ACTIVITY_BY_ID } from '../game/economy/activities';
import { count } from '../game/economy/labor';
import type { TerritorialEconomy } from '../game/economy/types';
import { RESOURCES, RESOURCE_CATEGORIES, RESOURCE_IDS, POTENTIALS, type ResourceCategory, type ResourceId } from '../game/resources/catalog';
import { ENERGY_USES, latestResources } from '../game/resources/history';
import { foreignShare, marketPrice } from '../game/resources/market';
import { energyDependency, resolveResourceProfile } from '../game/resources/model';
import { currentGenerationEmployment, depositsFor, electricityEmissionsPerMWh, facilitiesFor, facilityType, facilityUnit, resourceHistory } from '../game/resources/queries';
import { activityForSite, GENERATORS } from '../game/resources/technologies';
import { MODERNIZATION, STATUS_LABELS, USES, type Facility, type MaterialBalance, type ModernizationLevel,
  type PhysicalTarget, type PowerBalance, type PowerSource, type ResourceEconomy } from '../game/resources/types';
import { normalizeSearchText } from '../game/regions';
import { MetricGrid } from './EconomyPanels';
import { EconomicFactor, ReadingRows } from './EconomyReadings';

export interface PhysicalNavigation {
  open: (target: PhysicalTarget) => void;
  locate: (target: PhysicalTarget) => void;
  region: (id: string) => void;
  resource: (id: ResourceId) => void;
}
export interface ResourceViewProps { territorial: TerritorialEconomy; navigation: PhysicalNavigation }

const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const share = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1, style: 'percent' });
export const physicalNumber = (value: number) => number.format(value);
export const physicalShare = (value: number) => share.format(value);
export const powerAmount = (mwh: number) => Math.abs(mwh) >= 1e6 ? number.format(mwh / 1e6) + ' TWh'
  : Math.abs(mwh) >= 1e3 ? number.format(mwh / 1e3) + ' GWh' : number.format(mwh) + ' MWh';
export const capacityAmount = (mw: number) => number.format(mw) + ' MW';
export const commodityAmount = (amount: number, unit: string) => unit === 'MWh' ? powerAmount(amount) : number.format(amount) + ' ' + unit;
export const co2 = (tons: number) => tons >= 1e6 ? number.format(tons / 1e6) + ' Mt CO₂' : number.format(tons) + ' t CO₂';
export const euros = (value: number) => value >= 1e6 ? number.format(value / 1e6) + ' M€' : number.format(value) + ' €';
const day = (date: string) => formatCalendarDateShort(date);

export function ResourceTable({ columns, children }: { columns: string[]; children: ReactNode }) {
  return <div className="overflow-x-auto"><table className="civic-table">
    <thead><tr>{columns.map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
    <tbody>{children}</tbody>
  </table></div>;
}

export function ResourceSection({ title, children }: { title: string; children: ReactNode }) {
  return <section className="space-y-2 border-t border-mandate-border pt-3">
    <h3 className="font-display text-sm font-semibold text-mandate-light">{title}</h3>
    {children}
  </section>;
}
const Table = ResourceTable;
const Section = ResourceSection;

export function GenerationTable({ power }: { power: PowerBalance }) {
  return <Table columns={['Fuente', 'Potencia instalada', 'Generación', 'Cuota', 'CO₂ directo']}>
    {(Object.entries(power.bySource) as [PowerSource, NonNullable<PowerBalance['bySource'][PowerSource]>][])
      .sort((a, b) => b[1].generated - a[1].generated).map(([id, source]) => <tr key={id}>
        <th scope="row">{GENERATORS[id].name}</th><td>{capacityAmount(source.installedMW)}</td>
        <td>{powerAmount(source.generated)}</td><td>{physicalShare(power.production ? source.generated / power.production : 0)}</td>
        <td>{co2(source.co2)}</td>
      </tr>)}
  </Table>;
}

function BalanceRow({ id, flow, onOpen }: { id: ResourceId; flow: MaterialBalance; onOpen?: () => void }) {
  const { unit, name } = RESOURCES[id];
  return <tr>
    <th scope="row">{onOpen ? <button type="button" className="civic-link" onClick={onOpen}>{name}</button> : name}</th>
    <td>{commodityAmount(flow.production, unit)}</td><td>{commodityAmount(flow.demand, unit)}</td><td>{commodityAmount(flow.served, unit)}</td>
    <td>{commodityAmount(flow.imports, unit)}</td><td>{commodityAmount(flow.exports, unit)}</td>
    <td>{commodityAmount(flow.deficit, unit)}</td><td>{physicalShare(foreignShare(flow))}</td>
  </tr>;
}

type PeriodId = 'month' | 'year' | 'trailing' | 'initial' | `annual-${string}`;
function useResourcePeriod(physical: ResourceEconomy) {
  const [selection, setPeriod] = useState<PeriodId>('month');
  const history = useMemo(() => resourceHistory(physical), [physical]);
  const exercise = selection.startsWith('annual-') ? history.annual.find(item => item.from.slice(0, 4) === selection.slice(7)) : undefined;
  const period = selection.startsWith('annual-') && !exercise ? 'month' : selection;
  const record = period === 'initial' ? physical.history.initial : period === 'year' ? history.currentYear ?? history.last
    : period === 'trailing' ? history.trailing ?? history.last
    : exercise ?? history.last;
  const initial = record === physical.history.initial;
  const picker = <div className="directory-filters items-end">
    <label>Periodo
      <select aria-label="Periodo del balance" value={period} onChange={event => setPeriod(event.target.value as PeriodId)}>
        <option value="month">{physical.history.monthly.length ? 'Último mes cerrado' : 'Proyección inicial'}</option>
        {history.currentYear && <option value="year">Acumulado del último ejercicio</option>}
        {history.trailing && history.trailing.months > 1 && <option value="trailing">Últimos {history.trailing.months} meses</option>}
        {physical.history.monthly.length > 0 && <option value="initial">Proyección inicial</option>}
        {history.annual.map(item => <option key={item.from} value={`annual-${item.from.slice(0, 4)}`}>Ejercicio {item.from.slice(0, 4)}</option>)}
      </select>
    </label>
    <p className="civic-muted">{initial ? 'Proyección ' : ''}{day(record.from)} → {day(record.to)} · cierre del periodo</p>
  </div>;
  return { record, picker };
}

function Trends({ physical, mode }: { physical: ResourceEconomy; mode: 'power' | 'environment' }) {
  const rows = [...physical.history.annual.slice(-6), ...physical.history.monthly.slice(-6)];
  if (!rows.length) return null;
  const energy = mode === 'power';
  return <details>
    <summary className="cursor-pointer text-sm text-mandate-accent">Evolución {energy ? 'del balance' : 'ambiental'}</summary>
    <Table columns={energy ? ['Periodo', 'Generación', 'Consumo', 'Importación', 'Exportación', 'Dependencia energética']
      : ['Periodo', 'CO₂ directo', 'CO₂ biogénico', 'Consumo de agua', 'Presión ambiental']}>
      {rows.map(item => <tr key={item.from + '/' + item.to}>
        <th scope="row">{day(item.from)} · {item.months} {item.months === 1 ? 'mes' : 'meses'}</th>
        {energy ? <><td>{powerAmount(item.power.production)}</td><td>{powerAmount(item.power.served)}</td>
          <td>{powerAmount(item.power.imports)}</td><td>{powerAmount(item.power.exports)}</td><td>{physicalShare(energyDependency(item))}</td></>
          : <><td>{co2(item.environment.co2)}</td><td>{co2(item.environment.biogenicCo2)}</td>
            <td>{commodityAmount(item.environment.water, 'm³')}</td><td>{physicalNumber(item.environment.pressure)}/100</td></>}
      </tr>)}
    </Table>
  </details>;
}

export function NationalEnergyPanel({ territorial, navigation }: ResourceViewProps) {
  const physical = territorial.resources!;
  const { record, picker } = useResourcePeriod(physical);
  const { power, materials, energy } = record;
  const fuelIds = ['petroleo', 'gas', 'carbon', 'uranio', 'derivados'] as const;
  return <div className="space-y-4">
    {picker}
    <Section title="Balance eléctrico nacional">
      <MetricGrid values={[
        { label: 'Generación nacional', value: powerAmount(power.production) },
        { label: 'Demanda eléctrica', value: powerAmount(power.demand) },
        { label: 'Consumo abastecido', value: powerAmount(power.served) },
        { label: 'Déficit eléctrico', value: powerAmount(power.deficit) },
        { label: 'Importación eléctrica', value: powerAmount(power.imports) },
        { label: 'Exportación eléctrica', value: powerAmount(power.exports) },
        { label: 'Saldo exterior (exportación − importación)', value: powerAmount(power.exports - power.imports) },
        { label: 'Demanda cubierta con generación nacional', value: physicalShare(power.demand ? (power.served - power.imports) / power.demand : 0) },
        { label: 'Dependencia eléctrica sobre consumo', value: physicalShare(foreignShare(power)) },
        { label: 'Cuota renovable', value: physicalShare(power.production ? power.renewables / power.production : 0) },
        { label: 'Potencia instalada al cierre', value: capacityAmount(power.installedMW) },
        { label: 'Potencia identificada en el mapa', value: capacityAmount(power.mappedMW) },
        { label: 'Potencia regional agregada', value: capacityAmount(power.installedMW - power.mappedMW) },
        { label: 'Potencia disponible media del último mes', value: capacityAmount(power.availableMW) },
        { label: 'CO₂ directo de generación', value: co2(count(Object.values(power.bySource).map(source => source.co2))) },
      ]} />
      <GenerationTable power={power} />
      <details>
        <summary className="cursor-pointer text-sm text-mandate-accent">Usos de la electricidad</summary>
        <Table columns={['Uso', 'Demanda', 'Consumo abastecido']}>{ENERGY_USES.map(id => <tr key={id}>
          <th scope="row">{USES[id]}</th><td>{powerAmount(power.uses[id].demand)}</td><td>{powerAmount(power.uses[id].served)}</td>
        </tr>)}</Table>
      </details>
    </Section>
    <Section title="Combustibles y dependencia energética">
      <MetricGrid values={[
        { label: 'Dependencia energética exterior', value: physicalShare(energyDependency(record)) },
        { label: 'Aporte energético de origen interno', value: powerAmount(energy.domesticMWh) },
        { label: 'Aporte energético de origen exterior', value: powerAmount(energy.externalMWh) },
        { label: 'Consumo energético final modelado', value: powerAmount(energy.finalMWh) },
        { label: 'Coste de importación de energía', value: euros(power.importCost + count(fuelIds.map(id => materials[id]?.importCost ?? 0))) },
        { label: 'Ingresos por exportación de energía', value: euros(power.exportRevenue + count(fuelIds.map(id => materials[id]?.exportRevenue ?? 0))) },
      ]} />
      <p className="civic-muted">El balance energético incluye el origen del combustible usado para generar electricidad. Las operaciones comerciales se muestran en euros de referencia.</p>
      <Table columns={['Combustible', 'Producción', 'Demanda', 'Consumo', 'Importación', 'Exportación', 'Déficit', 'Origen exterior']}>
        {fuelIds.flatMap(id => materials[id] ? [<BalanceRow key={id} id={id} flow={materials[id]!} onOpen={() => navigation.resource(id)} />] : [])}
      </Table>
    </Section>
    <Trends physical={physical} mode="power" />
  </div>;
}

export function FacilityDirectory({ territorial, navigation, regionId, mode = 'all' }: ResourceViewProps & {
  regionId?: string; mode?: 'all' | 'generation' | 'industry';
}) {
  const [query, setQuery] = useState('');
  const [technology, setTechnology] = useState('');
  const [region, setRegion] = useState('');
  const [status, setStatus] = useState('');
  const [aggregate, setAggregate] = useState(false);
  const [page, setPage] = useState(0);
  const physical = territorial.resources!;
  const profile = resolveResourceProfile(physical)!;
  const pool = facilitiesFor(profile, regionId).filter(site => mode === 'all' || (mode === 'generation') === (site.kind === 'power'));
  const technologies = [...new Set(pool.map(facilityType))].sort((a, b) => a.localeCompare(b, 'es'));
  const term = normalizeSearchText(query);
  const names = territorial.regions;
  const filtered = pool.filter(site => (aggregate || !!site.location) && (!region || site.regionId === region)
    && (!technology || facilityType(site) === technology) && (!status || physical.current.facilities[site.id].status === status)
    && normalizeSearchText(`${site.name} ${names[site.regionId].name} ${facilityType(site)}`).includes(term));
  filtered.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const pageSize = 18;
  const lastPage = Math.max(0, Math.ceil(filtered.length / pageSize) - 1);
  const visiblePage = Math.min(page, lastPage);
  return <div className="space-y-2">
    <label className="directory-search">
      <Search className="size-4" aria-hidden="true" />
      <input type="search" placeholder="Buscar instalación" aria-label="Buscar instalación" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }} />
    </label>
    <div className="directory-filters">
      <label>Tecnología<select aria-label="Tecnología de las instalaciones" value={technology} onChange={event => { setTechnology(event.target.value); setPage(0); }}>
        <option value="">Todas</option>{technologies.map(item => <option key={item}>{item}</option>)}
      </select></label>
      {!regionId && <label>Región<select aria-label="Región de las instalaciones" value={region} onChange={event => { setRegion(event.target.value); setPage(0); }}>
        <option value="">Todas</option>{Object.values(names).sort((a, b) => a.name.localeCompare(b.name, 'es')).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select></label>}
      <label>Estado<select aria-label="Estado operativo" value={status} onChange={event => { setStatus(event.target.value); setPage(0); }}>
        <option value="">Todos</option>{Object.entries(STATUS_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={aggregate} onChange={event => { setAggregate(event.target.checked); setPage(0); }} />
        Incluir capacidad agregada</label>
    </div>
    {filtered.length ? <Table columns={['Instalación', 'Estado', 'Capacidad', 'Producción', 'Tecnología aplicada', 'Mapa']}>
      {filtered.slice(visiblePage * pageSize, (visiblePage + 1) * pageSize).map(site => {
        const stats = physical.current.facilities[site.id];
        const target = { kind: 'facility', id: site.id } as const;
        const state = physical.facilities[site.id];
        return <tr key={site.id}><th scope="row">
          <button type="button" className="civic-link" onClick={() => navigation.open(target)}>{site.name}</button>
          <span className="block text-[11px] text-mandate-muted">{names[site.regionId].name} · {facilityType(site)}</span>
        </th><td>{STATUS_LABELS[stats.status]}</td><td>{capacityText(site)}</td>
          <td>{commodityAmount(stats.output, facilityUnit(site))}</td><td>{MODERNIZATION[state.level]}</td>
          <td>{site.location && <Locate target={target} name={site.name} navigation={navigation} />}</td></tr>;
      })}
    </Table> : <p className="civic-muted">No hay instalaciones para estos filtros.</p>}
    {lastPage > 0 && <div className="flex items-center justify-between gap-2 text-xs">
      <button type="button" className="map-control px-2 py-1" disabled={visiblePage === 0} onClick={() => setPage(visiblePage - 1)}>Anterior</button>
      <span>{visiblePage + 1} de {lastPage + 1} · {filtered.length} instalaciones</span>
      <button type="button" className="map-control px-2 py-1" disabled={visiblePage >= lastPage} onClick={() => setPage(visiblePage + 1)}>Siguiente</button>
    </div>}
  </div>;
}

export function capacityText(site: Facility) {
  if (site.kind === 'power') return capacityAmount(site.capacity);
  return commodityAmount(site.capacity, facilityUnit(site)) + '/año';
}

function Locate({ target, name, navigation }: { target: PhysicalTarget; name: string; navigation: PhysicalNavigation }) {
  return <button type="button" className="civic-link" aria-label={'Localizar ' + name} onClick={() => navigation.locate(target)}>
    <MapPin className="size-3.5" aria-hidden="true" /><span className="sr-only">Localizar</span>
  </button>;
}

export function ResourceInventory({ territorial, navigation, focusId, extractionOnly = false }: ResourceViewProps & {
  focusId?: string; extractionOnly?: boolean;
}) {
  const physical = territorial.resources!;
  const profile = resolveResourceProfile(physical)!;
  const latest = latestResources(physical);
  const [category, setCategory] = useState<ResourceCategory | ''>('');
  const [query, setQuery] = useState('');
  const [focus, setFocus] = useState<ResourceId | undefined>(() => focusId && Object.hasOwn(RESOURCES, focusId) ? focusId as ResourceId : undefined);
  const scope = RESOURCE_IDS.filter(id => (!extractionOnly || RESOURCES[id].mode === 'agotable')
    && (!category || RESOURCES[id].category === category)
    && normalizeSearchText(RESOURCES[id].name).includes(normalizeSearchText(query)));
  const id = focus ?? scope[0];
  const resource = id && RESOURCES[id];
  const sites = id ? facilitiesFor(profile, undefined, id) : [];
  const deposits = id ? depositsFor(profile, undefined, id) : [];
  const knownReserves = deposits.flatMap(deposit => deposit.reserve.kind !== 'unknown' && physical.reserves[deposit.id] !== undefined
    ? [physical.reserves[deposit.id]] : []);
  const flow = id ? latest.materials[id] : undefined;
  const regionOutput = id ? Object.entries(physical.current.regions).map(([region, row]) => ({
    region, quantity: row.extracted[id] ?? 0,
  })).filter(item => item.quantity > 0).sort((a, b) => b.quantity - a.quantity) : [];
  return <div className="space-y-4">
    <div className="directory-filters">
      <label>Categoría<select aria-label="Categoría de recursos" value={category} onChange={event => {
        setCategory(event.target.value as ResourceCategory | ''); setFocus(undefined);
      }}>
        <option value="">Todas</option>{Object.entries(RESOURCE_CATEGORIES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select></label>
      <label>Recurso<select aria-label="Recurso natural" value={id ?? ''} disabled={!scope.length} onChange={event => setFocus(event.target.value as ResourceId)}>
        {!scope.length && <option value="">Sin resultados</option>}
        {scope.map(key => <option key={key} value={key}>{RESOURCES[key].name}</option>)}
      </select></label>
      <label className="directory-search">
        <Search className="size-4" aria-hidden="true" />
        <input type="search" aria-label="Buscar recurso" placeholder="Buscar recurso" value={query} onChange={event => { setQuery(event.target.value); setFocus(undefined); }} />
      </label>
    </div>
    {!id || !resource ? <p className="civic-muted">No hay recursos para estos filtros.</p> : <>
      <div>
        <h3 className="font-display text-lg">{resource.name}</h3>
        <p className="text-sm">{resource.applications}</p>
        {resource.activities.length > 0 && <p className="civic-muted">Actividades relacionadas · {resource.activities.map(key => ACTIVITY_BY_ID[key].name).join(', ')}</p>}
      </div>
      {!!sites.length && <MetricGrid values={[
        { label: 'Capacidad extractiva instalada', value: commodityAmount(count(sites.map(site => site.capacity)), resource.unit) + '/año',
          help: 'Capacidad anual registrada de todas las instalaciones de extracción de este recurso. La producción efectiva depende del estado de las instalaciones y de las condiciones de explotación.' },
        { label: 'Explotaciones con producción', value: physicalNumber(sites.filter(site => physical.current.facilities[site.id].output > 0).length),
          help: `Instalaciones con extracción positiva en ${physical.history.monthly.length ? formatSpanishMonthLong(latest.from) : 'la proyección de partida'}.` },
        { label: 'Reserva restante estimada', value: knownReserves.length ? commodityAmount(count(knownReserves), resource.unit) : '—',
          help: `Cantidad que queda en los ${knownReserves.length} de ${deposits.length} yacimientos del registro con estimación disponible. Se expresa en ${resource.unit}.` },
      ]} />}
      {flow ? <Section title={physical.history.monthly.length ? `Abastecimiento en ${formatSpanishMonthLong(latest.from)}` : 'Abastecimiento mensual estimado al inicio'}>
        <Table columns={['Recurso', 'Producción', 'Demanda', 'Consumo', 'Importación', 'Exportación', 'Déficit', 'Origen exterior']}>
          <BalanceRow id={id} flow={flow} />
        </Table>
        <MetricGrid values={[
          { label: 'Consumo en usos finales e industriales', value: commodityAmount(flow.finalUse, resource.unit) },
          { label: 'Consumo en transformación', value: commodityAmount(flow.served - flow.finalUse, resource.unit) },
          { label: 'Coste de importación', value: euros(flow.importCost) },
          { label: 'Ingresos por exportación', value: euros(flow.exportRevenue) },
          { label: 'Precio de referencia', value: euros(marketPrice(id)) + '/' + resource.unit },
        ]} />
      </Section> : <p className="civic-muted">{id === 'tierra-agricola' ? 'La superficie agrícola indica cuánta tierra puede destinarse a esta actividad.' : 'Este recurso todavía no cuenta con un balance de producción y consumo.'}</p>}
      {id === 'tierra-agricola' && <MetricGrid values={[{ label: 'Tierra agrícola estimada', value: commodityAmount(count(Object.values(profile.territories).map(row => row.agriculturalLandHa)), 'ha') }]} />}
      {!!regionOutput.length && <Section title="Territorios productores">
        <Table columns={['Región', 'Producción']}>{regionOutput.map(({ region, quantity }) => <tr key={region}>
          <th scope="row"><button type="button" className="civic-link" onClick={() => navigation.region(region)}>{territorial.regions[region].name}</button></th>
          <td>{commodityAmount(quantity, resource.unit)}</td>
        </tr>)}</Table>
      </Section>}
      {!!deposits.length && <Section title="Yacimientos y explotaciones">
        <Table columns={['Yacimiento', 'Reserva restante', 'Explotación']}>{deposits.map(deposit => <tr key={deposit.id}>
          <th scope="row"><button type="button" className="civic-link" onClick={() => navigation.open({ kind: 'deposit', id: deposit.id })}>{deposit.name}</button></th>
          <td>{deposit.reserve.kind === 'unknown' || physical.reserves[deposit.id] === undefined
            ? 'Desconocida' : commodityAmount(physical.reserves[deposit.id], resource.unit)}</td>
          <td>{sites.filter(site => site.kind === 'extraction' && site.depositId === deposit.id).map(site =>
            <button type="button" className="civic-link" key={site.id} onClick={() => navigation.open({ kind: 'facility', id: site.id })}>{site.name}</button>)}</td>
        </tr>)}</Table>
      </Section>}
      {physical.history.monthly.length > 1 && <details>
        <summary className="cursor-pointer text-sm text-mandate-accent">Histórico del recurso</summary>
        <Table columns={['Periodo', 'Producción', 'Importación', 'Déficit']}>
          {[...physical.history.annual.slice(-6), ...physical.history.monthly.slice(-6)].flatMap(item => {
            const balance = item.materials[id];
            return balance ? [<tr key={item.from + '/' + item.to}><th scope="row">{day(item.from)} · {item.months} m.</th>
              <td>{commodityAmount(balance.production, resource.unit)}</td><td>{commodityAmount(balance.imports, resource.unit)}</td>
              <td>{commodityAmount(balance.deficit, resource.unit)}</td></tr>] : [];
          })}
        </Table>
      </details>}
    </>}
  </div>;
}

export function IndustryResources(props: ResourceViewProps) {
  const [tab, setTab] = useState<'balance' | 'generacion' | 'industria' | 'materiales'>('balance');
  const tabs = { balance: 'Balance energético', generacion: 'Generación eléctrica', industria: 'Gran industria', materiales: 'Materias primas' } as const;
  return <div className="space-y-3">
    <div role="group" aria-label="Secciones de energía y extracción" className="flex flex-wrap gap-2">
      {Object.entries(tabs).map(([id, label]) => <button key={id} type="button" className="map-control px-2 py-1" aria-pressed={tab === id}
        onClick={() => setTab(id as typeof tab)}>{label}</button>)}
    </div>
    {tab === 'balance' && <NationalEnergyPanel {...props} />}
    {tab === 'generacion' && <FacilityDirectory {...props} mode="generation" />}
    {tab === 'industria' && <FacilityDirectory {...props} mode="industry" />}
    {tab === 'materiales' && <ResourceInventory {...props} extractionOnly />}
  </div>;
}

const environmentalSectors = { ...SECTOR_LABELS, hogares: 'Hogares', transporte: 'Transporte' };

export function EnvironmentalIndicators({ territorial, navigation }: ResourceViewProps) {
  const physical = territorial.resources!;
  const { record, picker } = useResourcePeriod(physical);
  const profile = resolveResourceProfile(physical)!;
  const top = facilitiesFor(profile).filter(site => site.location && physical.current.facilities[site.id].co2 > 0)
    .sort((a, b) => physical.current.facilities[b.id].co2 - physical.current.facilities[a.id].co2).slice(0, 8);
  const { environment } = record;
  return <div className="space-y-4">
    {picker}
    <Section title="Emisiones directas de la actividad modelada">
      <MetricGrid values={[
        { label: 'CO₂ directo', value: co2(environment.co2) },
        { label: 'CO₂ biogénico de la generación', value: co2(environment.biogenicCo2) },
        { label: 'CO₂ por habitante del periodo', value: physicalNumber(environment.co2 / Math.max(1, record.population)) + ' t' },
        { label: 'CO₂ nacional atribuido al consumo eléctrico', value: co2(record.power.served * electricityEmissionsPerMWh(record.power)) },
        { label: 'Emisiones por dólar de producción', value: record.realGdp ? physicalNumber(environment.co2 / (record.realGdp * 1000)) + ' g CO₂/USD' : 'Sin dato',
          help: 'Emisiones directas del periodo por cada dólar de producción medido a precios del inicio de la campaña. Así, una subida de precios no cambia por sí sola la comparación.' },
        { label: 'Consumo de agua modelado', value: commodityAmount(environment.water, 'm³') },
        { label: 'Presión ambiental media simulada', value: physicalNumber(environment.pressure) + '/100' },
      ]} />
      <p className="civic-muted">Cobertura parcial de emisiones de operación y combustión. El total directo atribuye la electricidad al lugar de generación. La atribución al consumo se muestra por separado.</p>
      <Table columns={['Actividad', 'CO₂ directo']}>
        {Object.entries(environment.bySector).sort(([, a], [, b]) => b - a).map(([id, value]) => <tr key={id}>
          <th scope="row">{environmentalSectors[id as keyof typeof environmentalSectors]}</th><td>{co2(value)}</td>
        </tr>)}
      </Table>
      <details><summary className="cursor-pointer text-sm text-mandate-accent">Generación por fuente y emisiones</summary><GenerationTable power={record.power} /></details>
    </Section>
    <Section title="Emisiones y presión local por región">
      <Table columns={['Región', 'Emisiones del periodo', 'Presión al cierre', 'Consumo de agua']}>
        {Object.entries(record.regions).sort(([, a], [, b]) => b.co2 - a.co2).map(([id, row]) => <tr key={id}>
          <th scope="row"><button type="button" className="civic-link" onClick={() => navigation.region(id)}>{territorial.regions[id].name}</button></th>
          <td>{co2(row.co2)}</td><td>{physicalNumber(row.pressure)}/100</td><td>{commodityAmount(row.water, 'm³')}</td>
        </tr>)}
      </Table>
    </Section>
    {!!top.length && <Section title="Instalaciones con mayores emisiones en el último balance">
      <Table columns={['Instalación', 'CO₂ directo']}>{top.map(site => <tr key={site.id}>
        <th scope="row"><button type="button" className="civic-link" onClick={() => navigation.open({ kind: 'facility', id: site.id })}>{site.name}</button></th>
        <td>{co2(physical.current.facilities[site.id].co2)}</td>
      </tr>)}</Table>
    </Section>}
    <Trends physical={physical} mode="environment" />
  </div>;
}

export function TechnologyIndicators({ territorial, navigation }: ResourceViewProps) {
  const physical = territorial.resources!;
  const profile = resolveResourceProfile(physical)!;
  const all = facilitiesFor(profile).filter(site => site.location);
  const high = (sites: Facility[]) => count(sites.map(site => physical.current.facilities[site.id].jobs[2]));
  const avg = (sites: Facility[]) => sites.length ? physicalNumber(count(sites.map(site => physical.facilities[site.id].level)) / sites.length) + ' / 5' : '—';
  return <div className="space-y-4">
    <Section title="Modernización de las instalaciones identificadas">
      <MetricGrid values={Object.entries(MODERNIZATION).map(([id, level]) => ({ label: id + ' · ' + level,
        value: physicalNumber(latestResources(physical).modernization[Number(id) as ModernizationLevel]) }))} />
      <Table columns={['Tipo', 'Modernización media', 'Puestos de cualificación alta']}>
        {(['power', 'extraction', 'refinery'] as const).map((kind, i) => {
          const sites = all.filter(site => site.kind === kind);
          return <tr key={kind}><th scope="row">{['Generación', 'Extracción', 'Refino'][i]}</th><td>{avg(sites)}</td><td>{physicalNumber(high(sites))}</td></tr>;
        })}
      </Table>
    </Section>
    <Section title="Modernización territorial">
      <Table columns={['Región', 'Nivel medio', 'Puestos de cualificación alta']}>
        {Object.values(territorial.regions).map(region => ({ region, sites: all.filter(site => site.regionId === region.id) }))
          .filter(row => row.sites.length).map(({ region, sites }) => <tr key={region.id}>
            <th scope="row"><button type="button" className="civic-link" onClick={() => navigation.region(region.id)}>{region.name}</button></th>
            <td>{avg(sites)}</td><td>{physicalNumber(high(sites))}</td>
          </tr>)}
      </Table>
    </Section>
    <Section title="Instalaciones obsoletas, antiguas y avanzadas">
      <Table columns={['Instalación', 'Actividad', 'Nivel', 'Vacantes cualificadas']}>
        {all.filter(site => [1, 2, 5].includes(physical.facilities[site.id].level)).map(site => {
          const { level } = physical.facilities[site.id];
          const state = physical.current.facilities[site.id];
          return <tr key={site.id}><th scope="row"><button type="button" className="civic-link" onClick={() => navigation.open({ kind: 'facility', id: site.id })}>{site.name}</button></th>
            <td>{ACTIVITY_BY_ID[activityForSite(site)].name}</td><td>{MODERNIZATION[level]}</td><td>{physicalNumber(state.vacancies[2])}</td></tr>;
        })}
      </Table>
    </Section>
  </div>;
}

export function RegionalResourcesPanel({ territorial, navigation, regionId }: ResourceViewProps & { regionId: string }) {
  const [tab, setTab] = useState<'energy' | 'resources' | 'environment' | 'facilities'>('energy');
  const physical = territorial.resources!;
  const profile = resolveResourceProfile(physical)!;
  const territory = profile.territories[regionId];
  const region = physical.current.regions[regionId];
  if (!region || !territory) return null;
  const { power, environment } = region;
  const last = latestResources(physical);
  const period = physical.history.monthly.length ? `Balance de ${formatSpanishMonthLong(last.from)}` : 'Estimación del primer mes de campaña';
  const electricityScale = Math.max(power.production, power.served, 1);
  const tabs = { energy: 'Energía', resources: 'Recursos', environment: 'Medio ambiente', facilities: 'Instalaciones' } as const;
  const deposits = depositsFor(profile, regionId);
  return <div className="space-y-3">
    <div role="group" aria-label="Recursos de la región" className="flex flex-wrap gap-2">
      {Object.entries(tabs).map(([id, label]) => <button key={id} type="button" className="map-control px-2 py-1" aria-pressed={tab === id}
        onClick={() => setTab(id as typeof tab)}>{label}</button>)}
    </div>
    <p className="civic-muted">{physical.history.monthly.length
      ? `Balance de ${formatSpanishMonthLong(last.from)}. Las reservas y la capacidad corresponden al final de ese mes.`
      : 'Estimación del primer mes de campaña. Las reservas y la capacidad son las de partida.'}</p>
    {tab === 'energy' && <>
      <Section title="Balance eléctrico">
        <dl>
          <EconomicFactor label="Generación eléctrica" displayValue={powerAmount(power.production)} ratio={power.production / electricityScale}
            help={`${period}. Electricidad generada en la región. Las dos barras comparan energía del mismo periodo en una escala común.`} />
          <EconomicFactor label="Consumo eléctrico" displayValue={powerAmount(power.served)} ratio={power.served / electricityScale}
            help={`${period}. Cantidad de electricidad que se pudo entregar a consumidores de la región, con independencia de dónde se generó.`} />
        </dl>
        <ReadingRows values={[
          { label: 'Potencia instalada', value: capacityAmount(power.installedMW),
            help: `${period}. Capacidad en megavatios de las instalaciones al final del periodo. La generación mide la energía producida a lo largo del mes.` },
          { label: 'Saldo regional de electricidad', value: powerAmount(power.production - power.served),
            help: `${period}. Diferencia entre generación regional y consumo abastecido. Un saldo negativo indica que se consumió más electricidad de la que se generó.` },
          { label: 'Empleo en generación eléctrica', value: physicalNumber(currentGenerationEmployment(physical, regionId)),
            help: `${period}. Trabajadores de las instalaciones de generación de la región.` },
        ]} />
      </Section>
      <GenerationTable power={power} />
      <Section title="Instalaciones de generación"><FacilityDirectory territorial={territorial} navigation={navigation} regionId={regionId} mode="generation" /></Section>
    </>}
    {tab === 'resources' && <>
      <ReadingRows values={[
        { label: 'Suelo agrícola estimado', value: commodityAmount(territory.agriculturalLandHa, 'ha') },
        ...Object.entries(territory.potentials).map(([id, amount]) => ({
          label: 'Potencial ' + POTENTIALS[id as keyof typeof POTENTIALS].toLocaleLowerCase('es'), value: physicalNumber(amount) + '×',
          help: 'Condiciones naturales de la región para este aprovechamiento respecto a una referencia de 1. La producción requiere instalaciones y recursos para sostenerla.',
        })),
      ]} />
      <Table columns={['Recurso', 'Producción mensual', 'Reserva renovable disponible']}>
        {[...new Set([...Object.keys(region.extracted), ...Object.keys(region.renewableStocks)])].map(id => {
          const resourceId = id as ResourceId;
          const info = RESOURCES[resourceId];
          const stock = region.renewableStocks[resourceId];
          return <tr key={id}><th scope="row"><button type="button" className="civic-link" onClick={() => navigation.resource(resourceId)}>{info.name}</button></th>
            <td>{commodityAmount(region.extracted[resourceId] ?? 0, info.unit)}</td><td>{stock === undefined ? '—' : commodityAmount(stock, info.unit)}</td></tr>;
        })}
      </Table>
      {!!deposits.length && <Section title="Yacimientos">
        <Table columns={['Yacimiento', 'Reserva disponible', 'Mapa']}>{deposits.map(deposit => <tr key={deposit.id}>
          <th scope="row"><button type="button" className="civic-link" onClick={() => navigation.open({ kind: 'deposit', id: deposit.id })}>{deposit.name}</button></th>
          <td>{deposit.reserve.kind === 'unknown' || physical.reserves[deposit.id] === undefined
            ? 'Desconocida' : commodityAmount(physical.reserves[deposit.id], RESOURCES[deposit.resource].unit)}</td>
          <td>{deposit.location && <Locate target={{ kind: 'deposit', id: deposit.id }} name={deposit.name} navigation={navigation} />}</td>
        </tr>)}</Table>
      </Section>}
    </>}
    {tab === 'facilities' && <FacilityDirectory territorial={territorial} navigation={navigation} regionId={regionId} />}
    {tab === 'environment' && <>
      <dl><EconomicFactor label="Presión ambiental" displayValue={physicalNumber(environment.pressure) + '/100'} ratio={environment.pressure / 100}
        help={`${period}. Estima el impacto de las actividades de la región en relación con su población. Conserva parte de la presión del mes anterior.`} /></dl>
      <ReadingRows values={[
        { label: 'CO₂ directo del periodo', value: co2(environment.co2), help: `${period}. Toneladas de CO₂ emitidas directamente por las actividades de la región.` },
        { label: 'CO₂ asociado al consumo eléctrico', value: co2(power.served * electricityEmissionsPerMWh(last.power)),
          help: 'Estimación obtenida al aplicar las emisiones medias por megavatio hora de la generación nacional a la electricidad consumida en la región.' },
        { label: 'Agua consumida', value: commodityAmount(environment.water, 'm³') },
        { label: 'Agua disponible para usos modelados', value: commodityAmount(region.waterAvailable, 'm³') },
        { label: 'Actividad con más emisiones directas', value: environment.co2 > 0
          ? environmentalSectors[Object.entries(environment.bySector).sort(([, a], [, b]) => b - a)[0][0] as keyof typeof environmentalSectors] : '—' },
      ]} />
      <Table columns={['Periodo', 'CO₂ directo', 'Consumo de agua', 'Presión ambiental']}>
        {[...physical.history.annual.slice(-5), ...physical.history.monthly.slice(-6)].map(item => {
          const stats = item.regions[regionId];
          return <tr key={item.from + '/' + item.to}><th scope="row">{item.months === 1 ? formatSpanishMonthLong(item.from) : `${item.from.slice(0, 4)} · ${item.months} meses`}</th>
            <td>{co2(stats.co2)}</td><td>{commodityAmount(stats.water, 'm³')}</td><td>{physicalNumber(stats.pressure)}/100</td></tr>;
        })}
      </Table>
    </>}
  </div>;
}
