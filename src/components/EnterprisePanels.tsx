import { useMemo, useState } from 'react';
import { ArrowLeft, MapPin, Search } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { ACTIVITIES, ACTIVITY_BY_ID, SECTOR_LABELS } from '../game/economy/activities';
import { cancelBusinessMeasure, evaluateBusinessIntervention, INSTRUMENT_LABELS } from '../game/enterprises/interventions';
import { activeMeasure } from '../game/enterprises/investment';
import { RELIEF_LAW } from '../game/enterprises/model';
import { businessMeasureNewsId } from '../game/enterprises/publicity';
import { businessTerritory, companyDirector, companyFigures, companyPost, companyPresence, featuredCompanies, isFeatured, ownershipLabel, underPublicControl } from '../game/enterprises/queries';
import { privateFramework, targetKey } from '../game/enterprises/rules';
import { BUSINESS_DIRECTIONS, type BusinessDirection, type BusinessHistory, type BusinessInstrument, type BusinessRequest, type BusinessTarget, type Company } from '../game/enterprises/types';
import { getMinistryTitle, type MinistryId } from '../game/ministries';
import { newsReferenceLabel } from '../game/news';
import { normalizeSearchText } from '../game/regions';
import { SITE_ACTIVITIES } from '../game/resources/technologies';
import type { AppointmentTarget, GameState, NewsReference } from '../game/types';
import { AffiliationLogo } from './AffiliationLogo';
import { ContactCard } from './ContactCard';
import { MetricGrid, money, percentage, persons } from './EconomyPanels';
import { VacantPortrait } from './VacantPortrait';

export interface BusinessNavigation {
  reference: (reference: NewsReference) => void;
  locate: (company: Company) => void;
  meet: (id: string) => void;
  candidate: (target: AppointmentTarget) => void;
  intervene: (request: BusinessRequest, ministry?: MinistryId) => boolean;
  update: (change: (state: GameState) => GameState) => void;
  works: (assetId?: string, activityId?: string, regionId?: string, companyId?: string) => void;
  openNews: (id: string) => void;
  openProductionTrade?: (product?: string, partner?: string) => void;
  negotiateTrade?: (partner: string, intent: import('../game/exchange/types').TradeIntent) => void;
}

const STATUS = { activa: 'Activa', 'en dificultades': 'En dificultades', agregada: 'Actividad agregada', cerrada: 'Cerrada' } as const;
const OPTIONS = Object.entries(BUSINESS_DIRECTIONS) as [BusinessDirection, string][];
const TITLES = (Object.keys(INSTRUMENT_LABELS) as BusinessInstrument[]);
const AMOUNTS = [.01, .05, .1, .25, .5, 1, 2, 5];
const LANG = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const millions = (moneyInBillions: number) => LANG.format(moneyInBillions * 1000) + ' M USD';

function reference(navigation: BusinessNavigation, kind: NewsReference['kind'], id: string) {
  navigation.reference({ kind, id } as NewsReference);
}

function CompanyIdentity({ company, tooltip = false }: { company: Company; tooltip?: boolean }) {
  return <AffiliationLogo name={company.name} initials={company.mark} color="#9b6bd3"
    kind={ACTIVITY_BY_ID[company.activityId].name}
    description={[company.legalName, ownershipLabel(company), company.headquarters.locality].filter(Boolean).join(' · ')} focusable={tooltip} />;
}

export function CompanyDirectory({ state, focusId, navigation }: { state: GameState; focusId?: string; navigation: BusinessNavigation }) {
  const [detail, setDetail] = useState(focusId);
  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('');
  const [activity, setActivity] = useState('');
  const [region, setRegion] = useState('');
  const [ownership, setOwnership] = useState('');
  const [status, setStatus] = useState('destacadas');
  const company = detail ? state.enterprises?.companies[detail] : undefined;
  const companies = Object.values(state.enterprises?.companies ?? {});
  const term = normalizeSearchText(query);
  const rows = companies.filter(item => (!term || normalizeSearchText(item.name + ' ' + item.headquarters.locality).includes(term)) &&
    (!sector || ACTIVITY_BY_ID[item.activityId].sector === sector) && (!activity || item.activityId === activity) &&
    (!region || item.headquarters.regionId === region || Object.hasOwn(item.shares, region)) && (!ownership || ownershipLabel(item) === ownership) &&
    (status === 'todas' || (status === 'destacadas' ? isFeatured(item) : item.status === status))).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  if (!state.enterprises) return <p className="civic-muted">Este escenario no dispone de cuentas empresariales.</p>;
  if (company) return <CompanyDetail key={company.id} state={state} company={company} navigation={navigation} back={() => setDetail(undefined)} />;
  return <div className="space-y-3">
    <label className="directory-search"><Search size={16} aria-hidden="true" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} aria-label="Buscar empresa" placeholder="Buscar empresa" /></label>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      <select className="civic-select" aria-label="Sector" value={sector} onChange={event => { setSector(event.target.value); setActivity(''); }}>
        <option value="">Todos los sectores</option>{Object.entries(SECTOR_LABELS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
      <select className="civic-select" aria-label="Actividad" value={activity} onChange={event => setActivity(event.target.value)}>
        <option value="">Todas las actividades</option>{ACTIVITIES.filter(item => (!sector || item.sector === sector) && companies.some(company => company.activityId === item.id))
          .map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <select className="civic-select" aria-label="Región" value={region} onChange={event => setRegion(event.target.value)}>
        <option value="">Todas las regiones</option>{Object.values(state.territorialEconomy?.regions ?? {}).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <select className="civic-select" aria-label="Propiedad" value={ownership} onChange={event => setOwnership(event.target.value)}>
        <option value="">Cualquier propiedad</option>{[...new Set(companies.map(ownershipLabel))].sort().map(label => <option key={label}>{label}</option>)}
      </select>
      <select className="civic-select" aria-label="Situación" value={status} onChange={event => setStatus(event.target.value)}>
        <option value="destacadas">Destacadas</option><option value="todas">Todas las situaciones</option>
        {Object.entries(STATUS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </div>
    {rows.length ? <ul className="grid gap-2 sm:grid-cols-2">
      {rows.map(item => <li key={item.id} className="civic-panel flex min-w-0 items-center gap-3">
        <CompanyIdentity company={item} />
        <div className="min-w-0"><button type="button" className="civic-link block text-left font-semibold" onClick={() => setDetail(item.id)}>{item.name}</button>
          <div className="civic-muted">{ACTIVITY_BY_ID[item.activityId].name} · {item.headquarters.locality}</div>
          <div className="text-xs text-mandate-muted">{ownershipLabel(item)} · {STATUS[item.status]}</div></div>
      </li>)}
    </ul> : <p className="civic-muted">Ninguna empresa coincide con los filtros.</p>}
  </div>;
}

function BusinessHistoryTable({ history }: { history: BusinessHistory }) {
  const [annual, setAnnual] = useState(false);
  const rows = annual ? history.annual : history.monthly;
  return <div className="space-y-2">
    <div className="flex gap-2" role="group" aria-label="Periodo de las cuentas">
      <button type="button" className="map-control px-2 py-1" aria-pressed={!annual} onClick={() => setAnnual(false)}>Mensual</button>
      <button type="button" className="map-control px-2 py-1" aria-pressed={annual} onClick={() => setAnnual(true)}>Anual</button>
    </div>
    {history.lastStatement && <p className="civic-muted">Último cierre de la empresa · {formatCalendarDateShort(history.lastStatement.date)}
      {' · '}Empleo {persons(history.lastStatement.employment)} · Beneficio {millions(history.lastStatement.profit)}</p>}
    {!rows.length ? <p className="civic-muted">Sin cierres en el periodo elegido.</p> : <div className="overflow-x-auto atlas-scroll"><table className="civic-table w-full min-w-[690px] text-xs">
      <caption className="sr-only">Cierres de la actividad. VAB a precios de 2027, ventas, beneficio e inversión nominales.</caption>
      <thead><tr>{['Cierre', 'Empresas', 'Altas', 'Bajas', 'Empleo', 'VAB anualizado', 'Ventas del periodo', 'Beneficio', 'Inversión'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{[...rows].reverse().map(row => <tr key={row.date}><td>{formatCalendarDateShort(row.date)}</td><td>{persons(row.firms)}</td>
        <td>{persons(row.births)}</td><td>{persons(row.closures)}</td><td>{persons(row.employment)}</td><td>{millions(row.valueAdded)}</td>
        <td>{millions(row.revenue)}</td><td>{millions(row.profit)}</td><td>{millions(row.investment)}</td></tr>)}</tbody>
    </table></div>}
  </div>;
}

function CompanyDetail({ state, company, navigation, back }: { state: GameState; company: Company; navigation: BusinessNavigation; back: () => void }) {
  const [tab, setTab] = useState<'general' | 'intervenciones' | 'historial'>('general');
  const figures = companyFigures(state, company);
  const director = companyDirector(state, company);
  const activity = ACTIVITY_BY_ID[company.activityId];
  const presence = companyPresence(state, company).sort((a, b) => b.employment - a.employment);
  return <article className="space-y-3" aria-label={'Ficha de ' + company.name}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button className="civic-link" type="button" onClick={back}><ArrowLeft size={15} /> Volver a empresas</button>
      {isFeatured(company) && <button className="civic-link" type="button" onClick={() => navigation.locate(company)}><MapPin size={15} /> Ver sede en el mapa</button>}
    </div>
    <section className="civic-panel flex items-center gap-3">
      <CompanyIdentity company={company} tooltip /><div><h3 className="font-display text-lg">{company.name}</h3>
        <p className="civic-muted">{activity.name} · {ownershipLabel(company)} · {company.establishment&&!company.establishment.opened?company.establishment.stage:STATUS[company.status]}</p>
        <p className="civic-muted">{company.establishment&&!company.establishment.opened?'Sede prevista':'Sede'} en {company.headquarters.locality} · Origen {state.nations[company.originNationId??state.playerNationId]?.name}</p>
        {company.establishment&&<p className="civic-muted">Implantación · {company.establishment.stage} · {millions(company.establishment.spent)} de {millions(company.establishment.budget)} ejecutados · Aportación exterior {millions(company.establishment.received)} · Repatriado {millions(company.establishment.returned)}</p>}
        {company.establishment?.reason&&<p>{company.establishment.reason}</p>}
        {!!company.balance.uncovered&&<p>Pérdidas sin cubrir · {millions(company.balance.uncovered)}. La liquidez y el crédito disponible se han agotado.</p>}</div>
    </section>
    <div role="group" aria-label="Ficha empresarial" className="flex flex-wrap gap-2 border-b border-mandate-border pb-2">
      {([['general', 'General'], ['intervenciones', 'Intervenciones'], ['historial', 'Evolución e historial']] as const).map(([id, name]) =>
        <button key={id} type="button" className="map-control px-3 py-1.5" aria-pressed={tab === id} onClick={() => setTab(id)}>{name}</button>)}
    </div>
    {tab === 'general' && <>
      <MetricGrid values={[
        { label: 'Plantilla estimada', value: persons(figures.employment) }, { label: 'Ventas del último cierre', value: millions(figures.revenue) },
        { label: 'Ventas anualizadas', value: millions(figures.annualSales) }, { label: 'VAB real anualizado', value: millions(figures.valueAdded) },
        { label: 'Beneficio del último cierre', value: millions(figures.profit) }, { label: 'Valoración orientativa', value: millions(figures.valuation) },
        { label: 'Activos productivos', value: millions(figures.assets) }, { label: 'Liquidez', value: millions(figures.cash) },
        { label: 'Deuda empresarial', value: millions(figures.debt) }, { label: 'Participación del Estado', value: percentage(company.publicShare * 100) },
        { label: 'Inversión del último cierre', value: millions(figures.investment) }, { label: 'Instalaciones catalogadas activas', value: persons(figures.facilities) },
      ]} />
      <section className="civic-panel"><h3>Dirección general</h3>
        {director?.nationId&&<p className="civic-muted">Nacionalidad · {state.nations[director.nationId]?.name} · Residencia · {state.nations[director.residenceId??state.playerNationId]?.name}</p>}
        {director ? <ContactCard state={state} contact={director} onMeet={navigation.meet} />
          : <div className="flex items-center gap-3">{company.status !== 'cerrada' && canTakeDirectExecutiveDecision(state) && underPublicControl(company)
            ? <VacantPortrait className="portfolio-portrait portfolio-director-portrait" label="Buscar candidato para la dirección" onSelect={() => navigation.candidate({ postId: companyPost(company.id) })} /> : null}
            <span className="civic-muted">Dirección vacante</span></div>}
        {underPublicControl(company) && company.status !== 'cerrada' && <p className="civic-muted mt-2">Directriz pública · {BUSINESS_DIRECTIONS[company.direction]}</p>}
      </section>
      <section className="civic-panel space-y-2"><h3>Presencia productiva</h3>
        {presence.length ? <ul className="divide-y divide-mandate-border/60">{presence.map(item => <li key={item.regionId} className="flex flex-wrap justify-between gap-2 py-1.5">
          <button type="button" className="civic-link" onClick={() => reference(navigation, 'region', item.regionId)}>{item.name}</button>
          <span className="civic-muted">{persons(item.employment)} puestos · {millions(item.valueAdded)} de VAB real anualizado</span></li>)}</ul> : <p className="civic-muted">Sin actividad productiva registrada.</p>}
        {company.facilityIds.map(id => <button key={id} type="button" className="civic-link mr-3"
          onClick={() => reference(navigation, 'facility', id)}>{newsReferenceLabel(state, { kind: 'facility', id }) ?? id}</button>)}
        <button type="button" className="civic-link block" onClick={() => reference(navigation, 'economic-activity', activity.id)}>{getMinistryTitle(activity.ministry)} · Actividad económica</button>
      </section>
      <section className="civic-panel"><h3>Factores del último cierre</h3>
        <MetricGrid values={[{ label: 'Cobertura de puestos', value: percentage(figures.staffing * 100) },
          { label: 'Suministro de insumos', value: percentage(figures.availableInputs * 100) },
          { label: 'Productividad de la actividad', value: LANG.format(figures.productivity) },
          { label: 'Confianza de inversión privada', value: percentage(privateFramework(state, company.activityId).confidence * 100) }]} />
      </section>
    </>}
    {tab === 'intervenciones' && <BusinessInterventions state={state} target={{ companyId: company.id }} navigation={navigation} company={company} />}
    {tab === 'historial' && <><BusinessHistoryTable history={company.history} />
      <section className="civic-panel"><h3>Acontecimientos</h3><ul className="divide-y divide-mandate-border/60">
        {[...company.events].reverse().map((event, i) => <li key={event.date + '-' + i} className="py-2 text-sm"><time dateTime={event.date} className="mr-2 text-mandate-muted">{formatCalendarDateShort(event.date)}</time>{event.label}</li>)}
      </ul></section></>}
  </article>;
}

function BusinessInterventions({ state, target, navigation, company, ministry }: {
  state: GameState; target: BusinessTarget; navigation: BusinessNavigation; company?: Company; ministry?: MinistryId;
}) {
  const [instrument, setInstrument] = useState<BusinessInstrument>('subsidio');
  const [amount, setAmount] = useState(.1);
  const [months, setMonths] = useState(12);
  const [direction, setDirection] = useState<BusinessDirection>('produccion');
  const [confirmation, setConfirmation] = useState('');
  const activityId = company?.activityId ?? ('activityId' in target ? target.activityId : '');
  const physical = SITE_ACTIVITIES.has(activityId);
  const options = TITLES.filter(key => company ? !['exencion', 'capacidad', 'incentivo'].includes(key) : !['aportacion', 'prestamo', 'rescate'].includes(key));
  const fractional = ['comprar', 'vender', 'exencion'].includes(instrument);
  const duration = ['subsidio', 'incentivo', 'exencion', 'capacidad', 'modernizacion', 'prestamo', 'rescate'].includes(instrument);
  const credit = instrument === 'prestamo' || instrument === 'rescate';
  const noAmount = ['nacionalizar', 'privatizar', 'orientacion'].includes(instrument);
  const request = { target, instrument, amount: noAmount ? undefined : amount, direction, months };
  const quote = evaluateBusinessIntervention(state, request, instrument === 'exencion' ? 'hacienda' : ministry);
  const programs = state.enterprises?.measures.filter(item => targetKey(item.target) === targetKey(target)) ?? [];
  const label = (measure: typeof programs[number]) => measure.cancelled ? 'Cancelada' : activeMeasure(measure, state.currentDate) ? 'Vigente' : 'Finalizada';
  const optionsForAmount = fractional ? instrument === 'exencion' ? [1, 3, 5, 10, 15] : [5, 10, 20, 33, 50, 75] : AMOUNTS;
  return <div className="space-y-3">
    {physical && <section className="civic-panel"><h3>Instalaciones físicas</h3><p className="civic-muted">La ampliación y la modernización se ejecutan mediante obras de industria.</p>
      <button type="button" className="civic-link" onClick={() => navigation.works(company?.facilityIds[0], activityId,
        company ? companyPresence(state, company)[0]?.regionId : 'regionId' in target ? target.regionId : undefined,
        company && underPublicControl(company) ? company.id : undefined)}>Abrir obras e instalaciones</button></section>}
    {company?.status !== 'cerrada' && <section className="civic-panel space-y-3"><h3>Evaluar intervención</h3>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-xs">Instrumento<select className="civic-select" value={instrument} onChange={event => {
          const next = event.target.value as BusinessInstrument;
          setInstrument(next); setConfirmation(''); setAmount(['comprar', 'vender', 'exencion'].includes(next) ? 5 : .1);
        }}>{options.map(id => <option key={id} value={id}>{INSTRUMENT_LABELS[id]}</option>)}</select></label>
        {!noAmount && <label className="grid gap-1 text-xs">{fractional ? 'Puntos porcentuales' : 'Importe'}
          <select className="civic-select" value={amount} onChange={event => { setConfirmation(''); setAmount(Number(event.target.value)); }}>
            {optionsForAmount.map(value => <option key={value} value={value}>{fractional ? value + ' pp' : millions(value)}</option>)}
          </select></label>}
        {duration && <label className="grid gap-1 text-xs">Duración<select className="civic-select" value={months} onChange={event => setMonths(Number(event.target.value))}>
          {(credit ? [6, 12, 24, 36, 60] : [1, 3, 6, 12, 24, 36]).map(value => <option key={value} value={value}>{value} meses</option>)}</select></label>}
        {['orientacion', 'capacidad', 'incentivo'].includes(instrument) && <label className="grid gap-1 text-xs">Prioridad<select className="civic-select" value={direction} onChange={event => setDirection(event.target.value as BusinessDirection)}>
          {OPTIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>}
      </div>
      {quote.error ? <p className="civic-muted" role="status">{quote.error}</p> : <>
        <MetricGrid values={[{ label: 'Coste público', value: millions(quote.cost) }, { label: 'Ingresos inmediatos', value: millions(quote.proceeds) },
          { label: 'Participación pública tras la medida', value: percentage(quote.share * 100) }, { label: 'Empleo en el ámbito', value: persons(quote.employment) }]} />
        <p className="civic-muted">{quote.forecast}</p>
      </>}
      {instrument === 'exencion' && <button className="civic-link block" type="button" onClick={() => reference(navigation, 'law', RELIEF_LAW)}>Ver marco legislativo en Hacienda</button>}
      <button type="button" className="map-control px-3 py-1.5" disabled={!!quote.error} onClick={() => {
        const applied = navigation.intervene(request, instrument === 'exencion' ? 'hacienda' : ministry);
        setConfirmation(applied ? 'Intervención registrada.' : 'La intervención requiere una nueva evaluación.');
      }}>Aplicar intervención</button>
      {confirmation && <p className="civic-muted" role="status">{confirmation}</p>}
    </section>}
    {programs.length > 0 && <section className="civic-panel"><h3>Registro de intervenciones</h3><ul className="divide-y divide-mandate-border/60">
      {[...programs].reverse().map(program => <li className="space-y-1 py-2" key={program.id}><strong className="text-sm">{program.label}</strong>
        <div className="civic-muted">{formatCalendarDateShort(program.date)} · {program.expires ? label(program) : 'Ejecutada'}
          {program.paid > 0 && ` · ${millions(program.paid)} comprometidos`}{program.delivered ? ` · ${millions(program.delivered)} ejecutados` : ''}</div>
        {state.newsFeed.some(item => item.id === businessMeasureNewsId(program.id)) &&
          <button type="button" className="civic-link mr-3" onClick={() => navigation.openNews(businessMeasureNewsId(program.id))}>Ver en la crónica</button>}
        {program.expires && activeMeasure(program, state.currentDate) && (program.remaining > 0 || program.instrument === 'exencion') && canTakeDirectExecutiveDecision(state) &&
          <button type="button" className="civic-link" onClick={() => navigation.update(current => cancelBusinessMeasure(current, program.id))}>Cancelar programa</button>}</li>)}
    </ul></section>}
  </div>;
}

export function MinistryBusinesses({ state, ministry, focus, navigation }: { state: GameState; ministry: MinistryId; focus?: string; navigation: BusinessNavigation }) {
  const economy = state.territorialEconomy;
  const focusParts = focus?.split('/') ?? [];
  const activities = ACTIVITIES.filter(item => item.ministry === ministry);
  const [activityId, setActivity] = useState(focusParts.at(-1) ?? activities[0]?.id ?? '');
  const [regionId, setRegion] = useState(focusParts.length === 2 ? focusParts[0] : '');
  const totals = useMemo(() => businessTerritory(state, { regionId: regionId || undefined, activityId }), [state.enterprises, economy, regionId, activityId]);
  const featured = featuredCompanies(state).filter(company => company.activityId === activityId &&
    (!regionId || company.headquarters.regionId === regionId || Object.hasOwn(company.shares, regionId)));
  const locality = regionId ? economy?.regions[regionId]?.name : undefined;
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      <select className="civic-select" aria-label="Actividad del ministerio" value={activityId} onChange={event => setActivity(event.target.value)}>
        {activities.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <select className="civic-select" aria-label="Región de la intervención" value={regionId} onChange={event => setRegion(event.target.value)}>
        <option value="">Conjunto del país</option>{Object.values(economy?.regions ?? {}).map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </div>
    <MetricGrid values={[{ label: 'Empresas', value: persons(totals.firms) }, { label: 'Empleo', value: persons(totals.employment) },
      { label: 'Participación pública del empleo', value: percentage(totals.publicEmployment * 100 / Math.max(1, totals.employment)) },
      { label: 'VAB real anualizado', value: money(totals.valueAdded) }, { label: 'Inversión del último cierre', value: millions(totals.investment) }]} />
    {featured.length > 0 && <section className="civic-panel"><h3>Empresas destacadas</h3>
      {featured.map(company => <p key={company.id}><button className="civic-link" type="button" onClick={() => reference(navigation, 'company', company.id)}>{company.name}</button>
        <span className="civic-muted"> · Sede en {company.headquarters.locality}</span></p>)}</section>}
    {locality ? <BusinessInterventions key={regionId + '/' + activityId} state={state} target={{ regionId, activityId }} navigation={navigation} ministry={ministry} />
      : <p className="civic-muted">Selecciona una región para evaluar una intervención.</p>}
  </div>;
}

export function BusinessOverview({ state, navigation, regionId }: { state: GameState; navigation: BusinessNavigation; regionId?: string }) {
  const enterprises = state.enterprises;
  const economy = state.territorialEconomy;
  const figures = useMemo(() => businessTerritory(state, { regionId }), [enterprises, economy, regionId]);
  if (!enterprises) return null;
  const located = featuredCompanies(state).filter(company => !regionId || company.headquarters.regionId === regionId || Object.hasOwn(company.shares, regionId));
  const fiscal = enterprises.history.monthly.at(-1)?.fiscal;
  return <section className="civic-panel space-y-3" aria-label="Tejido empresarial"><h3>Tejido empresarial</h3>
    <MetricGrid values={[{ label: 'Empresas estimadas', value: persons(figures.firms) }, { label: 'Empleo de titularidad pública', value: persons(figures.publicEmployment) },
      { label: 'Altas del último cierre', value: persons(figures.births) }, { label: 'Bajas del último cierre', value: persons(figures.closures) },
      { label: 'Ventas anualizadas', value: money(figures.annualSales) }, { label: 'Inversión del último cierre', value: money(figures.investment) }]} />
    {regionId && located.length > 0 && <ul className="divide-y divide-mandate-border/60">{located.map(company =>
      <li className="py-2" key={company.id}><button type="button" className="civic-link" onClick={() => reference(navigation, 'company', company.id)}>{company.name}</button>
        <span className="civic-muted"> · {company.headquarters.regionId === regionId ? 'Sede' : 'Presencia productiva'}{company.headquarters.regionId === regionId && company.shares[regionId] ? ' y actividad productiva' : ''}</span></li>)}</ul>}
    {!regionId && fiscal && <><h3>Cuentas públicas del último cierre</h3><MetricGrid values={[
      { label: 'Impuesto de sociedades', value: money(fiscal.tax) }, { label: 'Recaudación no percibida por exenciones', value: money(fiscal.relief) },
      { label: 'Dividendos públicos', value: money(fiscal.dividends) }, { label: 'Amortización de préstamos', value: money(fiscal.loanPrincipal) },
      { label: 'Intereses cobrados', value: money(fiscal.interest) }, { label: 'Ventas de participaciones', value: money(fiscal.sales) },
      { label: 'Gasto y reservas netas', value: money(fiscal.spending) },
    ]} /></>}
    {(!regionId || enterprises.regionalHistory?.[regionId]) && <details><summary className="cursor-pointer text-sm">Evolución del tejido empresarial</summary>
      <BusinessHistoryTable history={regionId ? enterprises.regionalHistory![regionId] : enterprises.history} />
    </details>}
  </section>;
}

