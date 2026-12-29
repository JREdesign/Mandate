import { useState } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { SECTOR_LABELS } from '../game/economy/activities';
import { ECONOMIC_SECTORS, type EconomicSector } from '../game/economy/types';
import { activeAgreement, agreementLabels, cancelPolicy, evaluatePolicy, isTradePolicy, policyLabels, productName, proposePolicy } from '../game/exchange/policy';
import { tradeValue } from '../game/exchange/trade';
import type { Agreement, PolicyKind, Product } from '../game/exchange/types';
import type { GameState } from '../game/types';
import type { BusinessNavigation } from './EnterprisePanels';
import { CountryChoice } from './CountryChoice';
import { Bars, Cards, percent, quantity, usd } from './IndicatorCharts';
import { NationReference } from './NationReference';

export interface View {state:GameState;navigation:BusinessNavigation}
export const descending=(a:{value:number},b:{value:number})=>b.value-a.value;
export const rank=(values:Record<string,number>,label:(id:string)=>string,open?:(id:string)=>void)=>
  Object.entries(values).filter(([,n])=>n>0).map(([id,value])=>({name:label(id),value,open:open?()=>open(id):undefined})).sort(descending);
export function agreementLabel(state:GameState,a:Agreement) {
  const phase = a.cancelled ? 'Cancelado' : !a.accepted ? 'Rechazado' : a.end <= state.currentDate ? 'Vencido'
    : activeAgreement(a, state.currentDate) ? a.inherited ? 'Vigente' : `Vigente hasta el ${formatCalendarDateShort(a.end)}`
      : `Entra en vigor el ${formatCalendarDateShort(a.effective)}`;
  const product = a.product === '*' && !isTradePolicy(a.kind) ? '' : ` · ${productName(a.product)}${a.rate ? ` ${a.rate} %` : ''}`;
  return `${agreementLabels[a.kind]}${product} · ${phase}`;
}

export function Agreements({state,navigation,fiscal=false,focusCountry,searchCountries=false}:View & {fiscal?:boolean;focusCountry?:string;searchCountries?:boolean}) {
  const market=state.exchange!;
  const countries=Object.keys(market.abroad).filter(id=>state.nations[id]?.population>0)
    .sort((a,b)=>state.nations[a].name.localeCompare(state.nations[b].name,'es'));
  const [partner,setPartner]=useState(()=>focusCountry??market.products.find(p=>p.id==='gas')?.partners[0]?.partner??countries[0]);
  const [kind,setKind]=useState<PolicyKind>(fiscal?'arancel':state.exterior?'embargo':'comercial');
  const [product,setProduct]=useState('gas');
  const [rate,setRate]=useState(10);
  const items=market.products.filter(p=>kind==='suministro'?p.unit:kind!=='arancel'||!p.service).sort((a,b)=>productName(a.id).localeCompare(productName(b.id),'es'));
  const target=kind==='comercial'?'*':product==='*'&&kind==='embargo'||items.some(p=>p.id===product)?product:items[0]?.id??'*';
  const proposal={kind,product:target,partner,...(kind==='arancel'&&{rate})};
  const evaluation=evaluatePolicy(state,proposal);
  const history=market.agreements.slice().reverse().filter(a=>isTradePolicy(a.kind) && (!fiscal || a.kind==='arancel')
    && (!focusCountry || a.partner===focusCountry && a.kind==='embargo'));
  return <section className="civic-panel exch-form">
    <h3>{fiscal?'Política arancelaria':'Acuerdos y restricciones'}</h3>
    <div className="exch-grid">
      {!fiscal&&<label>Medida<select className="civic-select" value={kind} onChange={e=>setKind(e.target.value as PolicyKind)}>
        {Object.entries(policyLabels).filter(([id])=>!state.exterior||id==='embargo'||!focusCountry&&id==='arancel')
          .map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>}
      {searchCountries
        ? <CountryChoice label="País de la medida" value={partner} onChange={setPartner} countries={countries.map(id=>state.nations[id])} />
        : <label>País<select className="civic-select" value={partner} onChange={e=>setPartner(e.target.value)}>
          {countries.map(id=><option key={id} value={id}>{state.nations[id].name}</option>)}</select></label>}
      {kind!=='comercial'&&<label>Producto<select className="civic-select" value={target} onChange={e=>setProduct(e.target.value)}>
        {kind==='embargo'&&<option value="*">Todos los productos</option>}
        {items.map(p=><option key={p.id} value={p.id}>{productName(p.id)}</option>)}</select></label>}
      {kind==='arancel'&&<label>Tipo<select className="civic-select" value={rate} onChange={e=>setRate(+e.target.value)}>
        {[5,10,15,20].map(v=><option value={v} key={v}>{v} %</option>)}</select></label>}
    </div>
    <p className="civic-muted">{evaluation.error??(evaluation.joint?'La medida requiere respaldo europeo y puede aplicarse a partir del tercer mes.':
      'El socio puede rechazar la propuesta. Si se aprueba, puede aplicarse a partir del segundo mes.')}</p>
    <button className="map-control px-3 py-1.5" disabled={!!evaluation.error} onClick={()=>navigation.update(g=>proposePolicy(g,proposal))}>Presentar propuesta</button>
    {history.length===0 && <p className="civic-muted">Sin acuerdos tramitados.</p>}
    {history.map(a=><div key={a.id} className="exch-row">
      {searchCountries ? <NationReference nation={state.nations[a.partner]} onReference={navigation.reference} />
        : <button className="civic-link" onClick={()=>navigation.reference({kind:'nation',id:a.partner})}>{state.nations[a.partner].name}</button>}
      <span>{agreementLabel(state,a)}<small>{a.announced} · {a.reason}</small></span>
      {a.accepted&&!a.signedBy&&!a.cancelled&&a.end>state.currentDate&&<button className="civic-link" disabled={!canTakeDirectExecutiveDecision(state)}
        onClick={()=>navigation.update(s=>cancelPolicy(s,a.id))}>Cancelar</button>}
    </div>)}
    {market.shocks.filter(s=>market.abroad[s.target]).map(s=>{
      const nation=state.nations[s.target];
      const title=market.events.find(e=>e.date===s.start)?.title;
      const description=searchCountries && title?.startsWith(`${nation.name} · `) ? title.slice(nation.name.length + 3) : title;
      return <p className="civic-muted" key={s.kind+s.target}>
        {searchCountries ? <NationReference nation={nation} onReference={navigation.reference} /> : nation.name}
        {description && ` · ${description}`} · hasta {searchCountries ? formatCalendarDateShort(s.end) : s.end}</p>;
    })}
  </section>;
}

export function Partners({state,navigation,products}:{products:Product[]}&View) {
  const [order,setOrder]=useState<'imports'|'exports'|'sum'>('sum');
  const byCountry:Record<string,number>={};
  for(const p of products) for(const f of p.partners) byCountry[f.partner]=(byCountry[f.partner]??0)+(order==='sum'?f.imports+f.exports:f[order]);
  return <div><div className="exch-controls">
    {(['sum','imports','exports'] as const).map((id,i)=><button key={id} className="map-control" aria-pressed={order===id}
      onClick={()=>setOrder(id)}>{['Socios','Proveedores','Compradores'][i]}</button>)}
  </div><Bars title={order==='sum'?'Intercambio bilateral':order==='imports'?'Compras por origen':'Ventas por destino'}
    rows={rank(byCountry,id=>state.nations[id].name,id=>navigation.reference({kind:'nation',id}))}/></div>;
}

export function TradeDetail({state,navigation,initial,initialProduct}:View & {initial?:EconomicSector; initialProduct?: string}) {
  const [sector,setSector]=useState<string>(initial??'');
  const [product,setProduct]=useState(initialProduct ?? '');
  const products=state.exchange!.products.filter(p=>!sector||p.sector===sector).sort((a,b)=>productName(a.id).localeCompare(productName(b.id),'es'));
  const p=products.find(x=>x.id===product), selected=p?[p]:products;
  const total=(key:'imports'|'exports')=>selected.reduce((s,x)=>s+tradeValue(x,key),0);
  return <section className={'civic-panel exch-form' + (initialProduct ? ' ns-subfocus-section' : '')}
    data-nation-subfocus={initialProduct ? 'comercio' : undefined}>
    <h3>Detalle de los intercambios</h3>
    <div className="exch-grid">
      <label>Sector<select className="civic-select" value={sector} onChange={e=>{setSector(e.target.value);setProduct('')}}>
        <option value="">Todos los sectores</option>{ECONOMIC_SECTORS.map(s=><option key={s} value={s}>{SECTOR_LABELS[s]}</option>)}
      </select></label>
      <label>Producto o actividad<select className="civic-select" aria-label="Producto o actividad" value={p?.id??''} onChange={e=>setProduct(e.target.value)}>
        <option value="">Todos los intercambios</option>{products.map(x=><option key={x.id} value={x.id}>{productName(x.id)}</option>)}
      </select></label>
    </div>
    <Cards items={[[ 'Importaciones',usd(total('imports'))],['Exportaciones',usd(total('exports'))],['Saldo',usd(total('exports')-total('imports'))]]}/>
    {p&&p.id!=='viajes'&&<>
      <Cards items={[[ 'Dependencia',percent(p.dependence)],['Primer proveedor',percent(p.concentration)],['Alternativas',String(p.alternatives)],
        ['Déficit',percent(p.shortage)],['Riesgo de interrupción',p.shortage>.1||p.dependence*p.concentration>.45?'Alto':
          p.backup>0||p.dependence*p.concentration>.15?'Moderado':'Bajo','Según dependencia, concentración y déficit'],['Coste de entrada',quantity(p.landed,4),p.unit?'EUR/'+p.unit:'Índice · base 100'],
        ['Precio de salida',quantity(p.sale,4),p.unit?'EUR/'+p.unit:'Índice · base 100']]}/>
      {p.goods&&<details><summary>Oferta, demanda y orientación exportadora</summary>
        <small>Millones de USD a precios de inicio por mes. Las compras y ventas de la cabecera se valoran a precios corrientes.</small>
        <Cards items={([['Producción disponible',p.goods.output],['Consumo',p.goods.consumption],['Insumos',p.goods.intermediate],
          ['Ventas interiores',p.goods.domestic],['Compras al exterior',p.goods.imported],['Ventas al exterior',p.goods.exported],
          ['Sin vender',p.goods.unsold],['Mercado exterior potencial',p.goods.marketLimit]] as [string,number][]).map(([name,value])=>[name,quantity(value*1000,2)])}/>
        <p>Orientación exportadora · {percent(p.goods.orientation)}. Las ventas dependen de la oferta, el mercado y el acceso efectivo.</p>
      </details>}
      {p.competitiveness!==undefined && <small>Competitividad relativa {quantity(p.competitiveness*100)} · referencia 100. Intervienen productividad, empleo cubierto, insumos, acceso, tecnología y costes.</small>}
    </>}
    <Partners state={state} navigation={navigation} products={selected}/>
    {p&&<details><summary>Movimientos por país · entradas y salidas</summary>
      {p.partners.map(f=><div className="exch-row" key={f.partner}>
        <button className="civic-link" onClick={()=>navigation.reference({kind:'nation',id:f.partner})}>{state.nations[f.partner].name}</button>
        <span>Compra {usd(f.imports)}{p.unit&&' · '+quantity(f.bought??0)+' '+p.unit}</span>
        <span>Venta {usd(f.exports)}{p.unit&&' · '+quantity(f.sold??0)+' '+p.unit}</span></div>)}
    </details>}
  </section>;
}

export function SectorTrade({state}:Pick<View,'state'>) {
  const products=state.exchange!.products;
  const rows=(side:'imports'|'exports')=>ECONOMIC_SECTORS.map(s=>({name:SECTOR_LABELS[s],
    value:products.filter(p=>p.sector===s).reduce((n,p)=>n+tradeValue(p,side),0)}));
  return <div className="exch-grid">
    <Bars title="Exportaciones por sector" rows={rows('exports')}/><Bars title="Importaciones por sector" rows={rows('imports')}/>
    <Bars title="Dependencia exterior · suministros" format={percent}
      rows={products.filter(p=>p.unit).map(p=>({name:productName(p.id),value:p.dependence})).sort(descending)}/>
    <Bars title="Concentración · primer proveedor" format={percent}
      rows={products.filter(p=>p.unit).map(p=>({name:productName(p.id),value:p.concentration})).sort(descending)}/>
  </div>;
}
