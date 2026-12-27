import { useEffect, useRef, useState } from 'react';
import { latestEconomy } from '../game/economy/accounts';
import { ACTIVITY_BY_ID, SECTOR_LABELS } from '../game/economy/activities';
import { ECONOMIC_SECTORS } from '../game/economy/types';
import { companyFigures } from '../game/enterprises/queries';
import { COMMUNICATION_CONCEPTS } from '../game/concepts';
import { productName } from '../game/exchange/policy';
import type { Period } from '../game/exchange/types';
import type { MinistryId } from '../game/ministries';
import type { GameState } from '../game/types';
import { Bars, Cards, IndicatorTrends, monthLabel, percent, quantity, usd } from './IndicatorCharts';
import { Agreements, SectorTrade, TradeDetail, agreementLabel, descending, rank, type View } from './TradePanel';

const persons=(n:number)=>quantity(n,0);
const regionName=(state:GameState)=>(id:string)=>state.territorialEconomy!.regions[id].name;
const visitorCount=(p:Pick<Period, 'domestic' | 'international'>)=>p.domestic+p.international;
const totalInvestment=(p:Period)=>p.public+p.private+p.foreign;
const balance=(p:Period)=>p.goodsOut+p.servicesOut-p.goodsIn-p.servicesIn;
const previous=(data:Period[],value:(p:Period)=>number,format:(v:number)=>string)=>{
  const prior=data.at(-2);
  if(!prior) return;
  const delta=value(data.at(-1)!)-value(prior);
  return (delta>0?'+':'')+format(delta)+' frente al mes anterior';
};
function Highlights({state,id}:{state:GameState;id:string}) {
  const market=state.exchange!, data=market.history.monthly, p=data.at(-1);
  if(!p) return null;
  const imports=p.goodsIn+p.servicesIn, exports=p.goodsOut+p.servicesOut;
  if(id==='comercio') return <Cards items={[
    ['Exportaciones',usd(exports),'Bienes '+usd(p.goodsOut)+' · Servicios '+usd(p.servicesOut)],
    ['Importaciones',usd(imports),'Bienes '+usd(p.goodsIn)+' · Servicios '+usd(p.servicesIn)],
    ['Saldo comercial',usd(balance(p)),previous(data,balance,usd)],
    ['Cobertura',imports?percent(exports/imports):'Sin importaciones'],
    ['Intercambio interior',usd(p.internal),'Envíos entre regiones, una sola vez'],
    ['Aranceles',usd(p.tariffs),'Ingreso del Tesoro incluido en las compras']]}/>;
  if(id==='turismo') return <Cards items={[
    ['Viajes de residentes',persons(p.domestic)],['Llegadas internacionales',persons(p.international)],
    ['Pernoctaciones',persons(p.nights),previous(data,r=>r.nights,persons)],
    ['Estancia media',quantity(p.nights/Math.max(1,visitorCount(p)))+' noches'],
    ['Gasto en el país',usd(p.spending),'Del exterior '+usd(p.foreignSpend)],
    ['Gasto en el extranjero',usd(p.outgoing),'Importación de servicios'],
    ['Plazas',persons(Object.values(market.tourism!.regions).reduce((s,t)=>s+t.beds,0))],
    ['Ocupación',percent(p.nights/Math.max(1,p.bedNights))]]}/>;
  return <Cards items={[
    ['Inversión ejecutada',usd(totalInvestment(p)),previous(data,totalInvestment,usd)],
    ['Financiación nacional',usd(p.public+p.private),'Pública y privada'],
    ['Pública',usd(p.public)],['Privada nacional',usd(p.private)],
    ['Aporte exterior',usd(p.foreign),'Recibido y aplicado en el mismo cierre'],
    ['Capital repatriado',usd(p.returned),'Dividendos y retiradas']]}/>;
}

function Tourism({state,navigation,focusItemId}:View & { focusItemId?: string }) {
  const t=state.exchange!.tourism!;
  const places=Object.entries(t.regions);
  const rows=(key:'visitas'|'gasto'|'saturación'|'ocupación')=>places.map(([id,v])=>({name:regionName(state)(id),
    value:key==='visitas'?v.domestic+v.international:key==='gasto'?v.domesticSpend+v.foreignSpend:key==='saturación'?v.saturation:v.occupancy,
    open:()=>navigation.reference({kind:'region',id})})).sort(descending);
  const data = focusItemId && t.regions[focusItemId];
  return <>{data && <section data-nation-subfocus="turismo" className="civic-panel ns-subfocus-section">
    <h3>Turismo en {regionName(state)(focusItemId)}</h3>
    <Cards items={[
      ['Ocupación de plazas', percent(data.occupancy), 'Pernoctaciones del mes en relación con las plazas disponibles durante el mismo periodo.'],
      [COMMUNICATION_CONCEPTS.tourismPressure[0], quantity(data.saturation) + '/100', COMMUNICATION_CONCEPTS.tourismPressure[2]],
    ]}/>
  </section>}<div className="exch-grid">
    <Bars title="Viajes por región" rows={rows('visitas')} format={persons}/>
    <Bars title="Gasto por región" rows={rows('gasto')}/>
    <Bars title="Ocupación de plazas" rows={rows('ocupación')} format={percent}/>
    <Bars title="Saturación turística" rows={rows('saturación')} format={n=>quantity(n)+'/100'}/>
    <Bars title="Llegadas por procedencia" rows={rank(t.sources,id=>state.nations[id].name,id=>navigation.reference({kind:'nation',id}))} format={persons}/>
    <Bars title="Gasto de residentes en el exterior" rows={rank(t.destinations,id=>state.nations[id].name,id=>navigation.reference({kind:'nation',id}))}/>
  </div></>;
}

function Investment({state,navigation}:View) {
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
          <div>{p.stage==='interés'?'Interés privado':p.stage} · {p.opened??p.since}
            <small>{usd(p.spent)} de {usd(p.budget)} · {persons(companyFigures(state,c).employment)} empleos</small>
            {p.reason&&<small>{p.reason}</small>}
            <progress aria-label={'Ejecución de '+c.name} value={p.spent} max={p.budget}/></div>
        </div>;
      })}
    </section>
    {capital&&<details><summary>Desglose de la inversión por sector, territorio y origen</summary><div className="exch-grid">
      <Bars title="Ejecución por sector" rows={ECONOMIC_SECTORS.map(id=>({name:SECTOR_LABELS[id],value:capital.sectors[id]}))}/>
      <Bars title="Ejecución territorial" rows={rank(capital.regions,regionName(state),id=>navigation.reference({kind:'region',id}))}/>
      <Bars title="Financiación exterior por origen" rows={rank(capital.origins,id=>state.nations[id].name,id=>navigation.reference({kind:'nation',id}))}/>
    </div></details>}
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

export function MarketPanel({id,focusItemId,...view}:View & {id:string; focusItemId?: string}) {
  const {state}=view, row=state.exchange?.history.monthly.at(-1);
  if(!state.exchange) return null;
  return <div className="exch-panel space-y-3" data-nation-subfocus={focusItemId ? undefined : id}>
    <p className="civic-muted">{row?'Cierre de '+monthLabel(row.date)+' · flujos mensuales · M USD = millones de dólares':'A la espera del primer cierre mensual.'}</p>
    <Highlights state={state} id={id}/>
    <IndicatorTrends state={state} id={id}/>
    {id==='comercio'&&<>
      <Agreements {...view}/>
      {row&&<><SectorTrade state={state}/><TradeDetail {...view} initialProduct={focusItemId}/>
        <details><summary>Comercio interior y accesibilidad</summary><Logistics {...view}/></details></>}
    </>}
    {id==='turismo'&&row&&<Tourism {...view} focusItemId={focusItemId}/>}
    {id==='inversion'&&<Investment {...view}/>}
  </div>;
}

export const economicPortfolios=['economia','hacienda','exteriores','industria','agricultura','ciencia','transporte'];
export function MinistryMarket({ministry,...view}:View & {ministry:MinistryId}) {
  const [id,setId]=useState('comercio');
  const {state}=view;
  const p=state.exchange?.history.monthly.at(-1);
  if(!state.exchange) return null;
  if(ministry==='economia') return <>
    <div className="exch-controls">{['comercio','turismo','inversion'].map((k,i)=><button className="map-control"
      aria-pressed={id===k} key={k} onClick={()=>setId(k)}>{['Comercio','Turismo','Inversión'][i]}</button>)}</div>
    <MarketPanel key={id} id={id} {...view}/></>;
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
  const region=latestEconomy(state.territorialEconomy).regions[id];
  const lead=ECONOMIC_SECTORS.slice().sort((a,b)=>region.sectors[b].realValueAdded-region.sectors[a].realValueAdded)[0];
  return <section className="civic-panel"><h3>Comercio, turismo e inversión · {monthLabel(last.date)}</h3>
    <p className="civic-muted">{SECTOR_LABELS[lead]} es el sector con más valor añadido a precios de inicio de campaña.</p>
    <Cards items={[[ 'Ventas a otras regiones',usd(d.sent)],['Compras a otras regiones',usd(d.received)],['Acceso de mercancías a la red',percent(d.freight)],
      ['Visitantes nacionales',persons(v.domestic)],['Visitantes internacionales',persons(v.international)],
      ['Gasto de visitantes',usd(v.foreignSpend+v.domesticSpend)],['Atractivo turístico',quantity(v.appeal)+'/100','Saturación '+quantity(v.saturation)+'/100'],
      ['Plazas y ocupación',persons(v.beds)+' · '+percent(v.occupancy)],['Inversión ejecutada',usd(e.investment?.regions[id]??0)],
      ['Empresas identificadas',firms.length-foreign+' nacionales · '+foreign+' extranjeras']]}/>
    {visitorCount(v) > 0 && <p className="civic-muted">Los visitantes pasaron {persons(v.nights)} noches en la región, con una estancia media de {quantity(v.nights / visitorCount(v))} noches.</p>}
    <details><summary>Destinos de los envíos interiores</summary><Bars title="Ventas por región de destino" rows={rank(d.destinations??{},regionName(state))}/></details>
    {e.events.filter(x=>x.target===id).slice(0,4).map(x=><small key={x.date}>{x.date} · {x.title}</small>)}
  </section>;
}

export function CountryMarket({state,id,focusAgreement}:{state:GameState;id:string;focusAgreement?:string}) {
  const selected = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    selected.current?.scrollIntoView({ block: 'center' });
    selected.current?.focus({ preventScroll: true });
  }, [focusAgreement]);
  const market=state.exchange, f=market?.abroad[id];
  if(!market||!f) return null;
  const rows=market.products.flatMap(p=>p.partners.filter(x=>x.partner===id).map(x=>({...x,name:productName(p.id),value:x.imports+x.exports})));
  const hasClosing = market.history.monthly.length > 0;
  return <div className="mt-3 space-y-3">
    <Cards items={[[ 'Relación económica con ' + state.nations[state.playerNationId].name,quantity(f.relation)+'/100'],
      ['Compras a este país',hasClosing ? usd(rows.reduce((s,x)=>s+x.imports,0)) : 'Sin cierres'],
      ['Ventas a este país',hasClosing ? usd(rows.reduce((s,x)=>s+x.exports,0)) : 'Sin cierres']]}/>
    <div className="exch-grid"><Bars title="Capacidad sectorial estimada" rows={ECONOMIC_SECTORS.map(s=>({name:SECTOR_LABELS[s],value:f.capacity[s]})).sort(descending)} format={v=>quantity(v)+'/100'}/>
      {hasClosing && <Bars title="Intercambio mensual por producto" rows={rows.sort(descending)}/>}</div>
    {market.events.filter(x=>x.target===id).slice(0,3).map(x=><p key={x.date} className="civic-muted">{x.date} · {x.title}</p>)}
    {market.agreements.filter(a=>a.partner===id).map(a => a.id === focusAgreement
      ? <p key={a.id} ref={selected} tabIndex={-1} data-trade-agreement={a.id} className="rounded border border-mandate-accent/70 px-2 py-1">{agreementLabel(state,a)}</p>
      : <p key={a.id}>{agreementLabel(state,a)}</p>)}
  </div>;
}
