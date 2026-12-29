import { useState } from 'react';
import { ArrowDownUp, ChartNoAxesCombined, Globe2, Landmark, MapPinned, Plane, Route } from 'lucide-react';
import { latestEconomy } from '../game/economy/accounts';
import { ACTIVITY_BY_ID, SECTOR_LABELS } from '../game/economy/activities';
import { ECONOMIC_SECTORS } from '../game/economy/types';
import { companyFigures } from '../game/enterprises/queries';
import { COMMUNICATION_CONCEPTS } from '../game/concepts';
import { productName } from '../game/exchange/policy';
import { formatCalendarDateShort } from '../game/calendar';
import type { MinistryId } from '../game/ministries';
import type { GameState } from '../game/types';
import { EconomyActions, EconomyDetail, EconomyOverview } from './EconomyReadings';
import { Bars, Cards, IndicatorTrends, monthLabel, percent, quantity, usd } from './IndicatorCharts';
import { InvestmentSummary, marketMonth, TourismSummary, TradeSummary } from './MarketSummaries';
import { Agreements, SectorTrade, TradeDetail, agreementLabel, descending, rank, type View } from './TradePanel';

const persons=(n:number)=>quantity(n,0);
const regionName=(state:GameState)=>(id:string)=>state.territorialEconomy?.regions[id]?.name ?? 'Región sin ficha';

function TourismRegions({state,navigation,focusItemId}:View & { focusItemId?: string }) {
  const t=state.exchange?.tourism;
  if (!t) return <p className="civic-muted">El desglose territorial se publica con el primer balance turístico.</p>;
  const places=Object.entries(t.regions);
  const rows=(key:'visitas'|'gasto'|'saturación'|'ocupación')=>places.map(([id,v])=>({name:regionName(state)(id),
    value:key==='visitas'?v.domestic+v.international:key==='gasto'?v.domesticSpend+v.foreignSpend:key==='saturación'?v.saturation:v.occupancy,
    open:()=>navigation.reference({kind:'region',id})})).sort(descending);
  const data = focusItemId && t.regions[focusItemId];
  return <>{data && <section className="economy-region-focus">
    <h3>Turismo en {regionName(state)(focusItemId)}</h3>
    <Cards items={[
      ['Ocupación de plazas', percent(data.occupancy), 'Pernoctaciones del mes en relación con las plazas disponibles durante el mismo periodo.'],
      [COMMUNICATION_CONCEPTS.tourismPressure[0], quantity(data.saturation) + '/100', COMMUNICATION_CONCEPTS.tourismPressure[2]],
    ]}/>
  </section>}<div className="exch-grid">
    <Bars title="Viajes por región" rows={rows('visitas')} format={persons} limit={places.length}/>
    <Bars title="Gasto por región" rows={rows('gasto')} limit={places.length}/>
    <Bars title="Ocupación de plazas" rows={rows('ocupación')} format={percent} limit={places.length}/>
    <Bars title="Saturación turística" rows={rows('saturación')} format={n=>quantity(n)+'/100'} limit={places.length}/>
    <Bars title="Llegadas por procedencia" rows={rank(t.sources,id=>state.nations[id].name,id=>navigation.reference({kind:'nation',id}))} format={persons} limit={Object.keys(t.sources).length}/>
    <Bars title="Gasto de residentes en el exterior" rows={rank(t.destinations,id=>state.nations[id].name,id=>navigation.reference({kind:'nation',id}))} limit={Object.keys(t.destinations).length}/>
  </div></>;
}

function InvestmentProjects({state,navigation}:View) {
  const capital=state.exchange!.investment;
  const companies=Object.values(state.enterprises?.companies??{}).filter(c=>c.establishment).reverse();
  return <>
    <section className="civic-panel"><h3>Implantaciones empresariales</h3>
      <p className="civic-muted">El presupuesto es una previsión. Solo los desembolsos ejecutados cuentan como inversión. La plantilla pertenece a la actividad regional.</p>
      {!companies.length&&<p className="civic-muted">Sin proyectos extranjeros registrados.</p>}
      {companies.map(c=>{
        const p=c.establishment!;
        return <div className="exch-row" key={c.id}>
          <div><button className="civic-link" onClick={()=>navigation.reference({kind:'company',id:c.id})}>{c.name}</button>
            <small>{state.nations[c.originNationId!].name} · {c.headquarters.locality} · {ACTIVITY_BY_ID[c.activityId].name}</small></div>
          <div>{p.stage==='interés'?'Interés privado':p.stage} · {formatCalendarDateShort(p.opened??p.since)}
            <small>{usd(p.spent)} de {usd(p.budget)} · {persons(companyFigures(state,c).employment)} empleos</small>
            {p.reason&&<small>{p.reason}</small>}
            <progress aria-label={'Ejecución de '+c.name} value={p.spent} max={p.budget}/></div>
        </div>;
      })}
    </section>
    {capital&&<section><h3>Inversión por sector, territorio y origen</h3><div className="exch-grid">
      <Bars title="Ejecución por sector" rows={ECONOMIC_SECTORS.map(id=>({name:SECTOR_LABELS[id],value:capital.sectors[id]}))}/>
      <Bars title="Ejecución territorial" rows={rank(capital.regions,regionName(state),id=>navigation.reference({kind:'region',id}))}/>
      <Bars title="Financiación exterior por origen" rows={rank(capital.origins,id=>state.nations[id].name,id=>navigation.reference({kind:'nation',id}))}/>
    </div></section>}
  </>;
}

function Logistics({state,navigation}:View) {
  const domestic=state.exchange!.domestic;
  return <div className="exch-grid">
    {(['sent','received','shipping','freight','passenger'] as const).map((key,i)=>
      <Bars key={key} title={['Envíos interregionales','Recepciones','Coste logístico','Accesibilidad de mercancías','Accesibilidad de viajeros'][i]}
        rows={Object.entries(domestic).map(([id,f])=>({name:regionName(state)(id),value:f[key],
          open:()=>navigation.reference({kind:'region',id})})).sort(descending)} format={i>2?percent:usd}/>)}
  </div>;
}

const marketViews = {
  comercio: { title: 'Comercio exterior', icon: Globe2, history: 'Evolución del comercio exterior' },
  turismo: { title: 'Turismo', icon: Plane, history: 'Evolución turística' },
  inversion: { title: 'Inversión', icon: Landmark, history: 'Evolución de la inversión' },
};
type MarketView = keyof typeof marketViews;
type MarketDetailId = 'trends' | 'trade' | 'logistics' | 'regions' | 'projects';

export function MarketPanel({ id, focusItemId, suspended, ...view }: View & { id: MarketView; focusItemId?: string; suspended?: boolean }) {
  const { state, navigation } = view;
  const [detail, setDetail] = useState<MarketDetailId | undefined>(() => focusItemId && id === 'comercio' ? 'trade'
    : focusItemId && id === 'turismo' ? 'regions' : undefined);
  const [selectedProduct, setSelectedProduct] = useState(focusItemId);
  if (!state.exchange) return null;
  const monthly = state.exchange.history.monthly;
  const { title, icon, history } = marketViews[id];
  const period = monthly.at(-1);
  const date = period ? `Balance de ${marketMonth(period.date)}` : 'Datos de partida';
  const tradeQuery = { label: 'Productos, sectores y socios', icon: ArrowDownUp, dialog: true, open: () => { setSelectedProduct(undefined); setDetail('trade'); } };
  const regionQuery = { label: 'Turismo por regiones', icon: MapPinned, dialog: true, open: () => setDetail('regions') };
  const projectsQuery = { label: 'Implantaciones y destino de la inversión', icon: MapPinned, dialog: true, open: () => setDetail('projects') };
  const otherActions = id === 'comercio' ? [
    ...(period ? [tradeQuery, { label: 'Comercio interior y accesibilidad', icon: Route, dialog: true, open: () => setDetail('logistics') }] : []),
    { label: 'Acuerdos internacionales', icon: Globe2, open: () => navigation.reference({ kind: 'ministry-tab', id: 'exteriores/acuerdos' }) },
  ] : id === 'turismo' ? period ? [regionQuery] : [] : [projectsQuery];
  const detailViews = {
    trends: { label: history, icon: ChartNoAxesCombined },
    trade: tradeQuery,
    logistics: { label: 'Comercio interior y accesibilidad', icon: Route },
    regions: regionQuery,
    projects: projectsQuery,
  };
  const details = detail && detailViews[detail];
  const previous = monthly.at(-2);
  return <div className="exch-panel" data-nation-subfocus={id}>
    <EconomyOverview title={title} icon={icon} period={date}>
      {!period ? <p className="trade-opening-note">El primer cierre mensual publicará el balance de {title.toLocaleLowerCase('es')}.</p>
        : id === 'comercio' ? <TradeSummary {...view} period={period} previous={previous} onProduct={product => {
          if (navigation.openProductionTrade) navigation.openProductionTrade(product);
          else { setSelectedProduct(product); setDetail('trade'); }
        }} /> : id === 'turismo' ? <TourismSummary {...view} period={period} previous={previous} />
          : <InvestmentSummary {...view} period={period} previous={previous} />}
      <EconomyActions actions={[...otherActions, ...(period ? [{ label: history, icon: ChartNoAxesCombined, dialog: true, open: () => setDetail('trends') }] : [])]} />
    </EconomyOverview>
    {details && <EconomyDetail title={details.label} icon={details.icon} subtitle={detail === 'trends' ? undefined : date}
      suspended={suspended} onClose={() => setDetail(undefined)}>
      {detail === 'trends' && <IndicatorTrends state={state} id={id} />}
      {detail === 'trade' && period && <>
        <TradeDetail key={selectedProduct ?? 'todos'} {...view} initialProduct={selectedProduct} /><SectorTrade state={state} />
        <Cards items={[
          ['Cobertura de importaciones', period.goodsIn + period.servicesIn > 0 ? percent((period.goodsOut + period.servicesOut) / (period.goodsIn + period.servicesIn)) : 'Sin importaciones'],
          ['Aranceles', usd(period.tariffs), 'Ingresos contabilizados por Hacienda durante este mes'],
        ]} />
      </>}
      {detail === 'logistics' && period && <><Cards items={[[ 'Intercambio entre regiones', usd(period.internal), 'Valor de los envíos entre regiones. Cada operación se cuenta una vez.' ]]}/>
        <Logistics {...view} /></>}
      {detail === 'regions' && <TourismRegions {...view} focusItemId={focusItemId} />}
      {detail === 'projects' && <InvestmentProjects {...view} />}
      {detail === 'trade' && !period && <p className="civic-muted">El detalle por producto se publica con el primer balance comercial.</p>}
    </EconomyDetail>}
  </div>;
}

export const economicPortfolios=['economia','hacienda','exteriores','industria','agricultura','ciencia','transporte'];
export function MinistryMarket({ministry,suspended,...view}:View & {ministry:MinistryId; suspended?: boolean}) {
  const [id,setId]=useState<MarketView>('comercio');
  const {state}=view;
  const p=state.exchange?.history.monthly.at(-1);
  if(!state.exchange) return null;
  if(ministry==='economia') return <>
    <div className="exch-controls">{(['comercio','turismo','inversion'] as const).map((k,i)=><button className="map-control"
      aria-pressed={id===k} key={k} onClick={()=>setId(k)}>{['Comercio','Turismo','Inversión'][i]}</button>)}</div>
    <MarketPanel key={id} id={id} suspended={suspended} {...view}/></>;
  if(ministry==='exteriores'||ministry==='hacienda') return <>
    {p&&<Cards items={[[ 'Aranceles del mes',usd(p.tariffs)],['Inversión pública',usd(p.public)],['Fondos netos para empresas¹',usd(state.enterprises?.history.monthly.at(-1)?.fiscal.spending??0)]]}/>}
    {p&&<small>¹ Incluye reservas y operaciones sobre activos, con reintegros deducidos. El gasto ejecutado se consulta en Hacienda.</small>}
    <Agreements {...view} fiscal={ministry==='hacienda'}/></>;
  if(!p) return <p className="civic-muted">Disponible tras el primer cierre.</p>;
  if(ministry==='transporte') return <Logistics {...view}/>;
  const sector=ministry==='ciencia'?'tecnologia':ministry==='agricultura'?'agricultura':'industria';
  return <><Cards items={[[SECTOR_LABELS[sector]+' · inversión del mes',usd(state.exchange.investment?.sectors[sector]??0)]]}/>
    <TradeDetail {...view} initial={sector}/></>;
}

export function AreaMarket({state,id}:{state:GameState;id:string}) {
  const e=state.exchange, v=e?.tourism?.regions[id], d=e?.domestic[id];
  if (!e || !state.territorialEconomy) return null;
  const last = e.history.monthly.at(-1);
  if (!last || !v || !d) return <p className="civic-muted">El primer balance mensual mostrará el comercio con otras regiones, las visitas y la inversión recibida.</p>;
  const firms=Object.values(state.enterprises?.companies??{}).filter(c=>c.shares[id]&&c.status!=='cerrada');
  const foreign=firms.filter(c=>c.establishment).length;
  const visits = v.domestic + v.international;
  const region=latestEconomy(state.territorialEconomy).regions[id];
  const lead=ECONOMIC_SECTORS.slice().sort((a,b)=>region.sectors[b].realValueAdded-region.sectors[a].realValueAdded)[0];
  return <section className="civic-panel"><h3>Comercio, turismo e inversión · {monthLabel(last.date)}</h3>
    <p className="civic-muted">{SECTOR_LABELS[lead]} es el sector con más valor añadido a precios de inicio de campaña.</p>
    <Cards items={[[ 'Ventas a otras regiones',usd(d.sent)],['Compras a otras regiones',usd(d.received)],['Acceso de mercancías a la red',percent(d.freight)],
      ['Visitantes nacionales',persons(v.domestic)],['Visitantes internacionales',persons(v.international)],
      ['Gasto de visitantes',usd(v.foreignSpend+v.domesticSpend)],['Atractivo turístico',quantity(v.appeal)+'/100','Saturación '+quantity(v.saturation)+'/100'],
      ['Plazas y ocupación',persons(v.beds)+' · '+percent(v.occupancy)],['Inversión ejecutada',usd(e.investment?.regions[id]??0)],
      ['Empresas identificadas',firms.length-foreign+' nacionales · '+foreign+' extranjeras']]}/>
    {visits > 0 && <p className="civic-muted">Los visitantes pasaron {persons(v.nights)} noches en la región, con una estancia media de {quantity(v.nights / visits)} noches.</p>}
    <details><summary>Destinos de los envíos interiores</summary><Bars title="Ventas por región de destino" rows={rank(d.destinations??{},regionName(state))}/></details>
    {e.events.filter(x=>x.target===id).slice(0,4).map(x=><small key={x.date}>{x.date} · {x.title}</small>)}
  </section>;
}

export function CountryMarket({state,id}:{state:GameState;id:string}) {
  const market=state.exchange, f=market?.abroad[id];
  if(!market||!f) return null;
  const rows=market.products.flatMap(p=>p.partners.filter(x=>x.partner===id).map(x=>({...x,name:productName(p.id),value:x.imports+x.exports})));
  const hasClosing = market.history.monthly.length > 0;
  return <div className="mt-3 space-y-3">
    <Cards items={[[ 'Compras a este país',hasClosing ? usd(rows.reduce((s,x)=>s+x.imports,0)) : 'Sin cierres'],
      ['Ventas a este país',hasClosing ? usd(rows.reduce((s,x)=>s+x.exports,0)) : 'Sin cierres']]}/>
    <div className="exch-grid"><Bars title="Capacidad sectorial estimada" rows={ECONOMIC_SECTORS.map(s=>({name:SECTOR_LABELS[s],value:f.capacity[s]})).sort(descending)} format={v=>quantity(v)+'/100'}/>
      {hasClosing && <Bars title="Intercambio mensual por producto" rows={rows.sort(descending)}/>}</div>
    {market.events.filter(x=>x.target===id).slice(0,3).map(x=><p key={x.date} className="civic-muted">{x.date} · {x.title}</p>)}
  </div>;
}
