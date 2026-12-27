import { useState, type ReactNode } from 'react';
import { exportChanges, laborChanges } from '../game/exchange/explanations';
import { ANNUAL_HISTORY_LIMIT, MONTHLY_HISTORY_LIMIT } from '../game/statisticalHistory';
import { addMonths } from '../game/calendar';
import { latestEconomy, unemploymentRate } from '../game/economy/accounts';
import { SECTOR_LABELS } from '../game/economy/activities';
import { ECONOMIC_SECTORS, QUALIFICATIONS, type EconomySnapshot, type EconomicSector } from '../game/economy/types';
import type { Period } from '../game/exchange/types';
import type { GameState } from '../game/types';
import './exchange.css';

const palette=['#6ed3be','#f5bd67','#9abfff','#db9bf4','#f89387','#b4d785'];
export const quantity=(value:number,digits=1)=>value.toLocaleString('es-ES',{maximumFractionDigits:digits,useGrouping:'always' as unknown as boolean});
export const usd=(v:number)=>quantity(v*1000,1)+' M USD';
export const percent=(v:number)=>quantity(v*100)+' %';
export const monthLabel=(date:string)=>new Date(addMonths(date,-1)+'T12:00:00Z').toLocaleDateString('es-ES',{month:'short',year:'numeric',timeZone:'UTC'});
export type Bar={name:string;value:number;open?:()=>void};
export function Bars({title,rows,format=usd,limit=6}:{title:string;rows:Bar[];format?:(v:number)=>string;limit?:number}) {
  const [all,setAll]=useState(false);
  const ceiling=Math.max(.0000001,...rows.map(r=>Math.abs(r.value)));
  return <section className="civic-panel exch-bars"><h3>{title}</h3>
    {!rows.length && <p className="civic-muted">Sin movimientos en este cierre.</p>}
    {rows.slice(0,all?rows.length:limit).map(({name,value,open},i)=><div className="exch-bar" key={name}>
      {open?<button className="civic-link" onClick={open}>{name}</button>:<span>{name}</span>}
      <span className="exch-track" aria-hidden><i style={{width:Math.abs(value)/ceiling*100+'%',background:palette[i%6]}}/></span>
      <b>{format(value)}</b></div>)}
    {rows.length>limit && <button className="civic-link" onClick={()=>setAll(!all)}>{all?'Ver menos':'Ver todos ('+rows.length+')'}</button>}
  </section>;
}

export function Cards({items}:{items:[string,ReactNode,string?][]}) {
  return <dl className="exch-cards">{items.map(([label,value,note])=><div key={label}>
    <dt>{label}</dt><dd>{value}</dd>{note && <small>{note}</small>}</div>)}</dl>;
}

type Series<T>=[string,(v:T)=>number];
export function Lines<T extends {date:string}>({title,unit,rows,series,annual,flow=false}:{title:string;unit:string;rows:T[];series:Series<T>[];annual:boolean;flow?:boolean}) {
  const [hover,setHover]=useState<number>();
  const points=series.map(([,get])=>rows.map(get));
  const values=points.flat();
  if(!values.length) return null;
  const lo=Math.min(...values), hi=Math.max(...values);
  const margin=Math.max((hi-lo)*.12,.01);
  const x=(i:number)=>68+i/Math.max(1,rows.length-1)*420;
  const y=(v:number)=>106-96*(v-lo+margin)/(hi-lo+2*margin);
  const cursor=Math.min(hover??rows.length-1,rows.length-1);
  const label=(index:number)=>annual?String(Number(rows[index].date.slice(0,4))-(rows[index].date.endsWith('-01-01')?1:0)):flow?monthLabel(rows[index].date):rows[index].date;
  return <section className="civic-panel exch-line"><h3>{title}</h3>
    <p className="civic-muted">{unit} · {annual?'anual':'mensual'} · {label(cursor)}</p>
    <div className="exch-key">{series.map(([name],i)=><span key={name} style={{color:palette[i]}}>
      {['━','┄','┈','–·','━·','┅'][i]} {name} <b>{quantity(points[i][cursor],2)}</b></span>)}</div>
    {rows.length<2?<small>La tendencia aparecerá tras el próximo cierre.</small>:<>
    <svg viewBox="0 0 500 116" preserveAspectRatio="none" role="img" aria-label={title+' en '+unit}
      onMouseLeave={()=>setHover(undefined)} onMouseMove={e=>{
        const rect=e.currentTarget.getBoundingClientRect();
        setHover(Math.max(0,Math.round(((e.clientX-rect.left)/rect.width*500-68)/420*(rows.length-1))));
      }}>
      {(lo===hi?[lo]:[lo,(lo+hi)/2,hi]).map((v,i)=><g key={i}><line x1={68} x2={488} y1={y(v)} y2={y(v)} stroke="#ffffff38"/>
        <text x="60" y={y(v)+4} textAnchor="end" fill="#d2dee7" fontSize="12">{quantity(v,Math.abs(v)>999?0:2)}</text></g>)}
      {lo<0&&hi>0&&<line x1={68} x2={488} y1={y(0)} y2={y(0)} stroke="#ffffff80"/>}
      <line x1={x(cursor)} x2={x(cursor)} y1={4} y2={111} stroke="#ffffff66"/>
      {points.map((list,i)=><g key={i}><polyline stroke={palette[i]} strokeWidth={2.5} fill="none" strokeLinejoin="round"
        strokeDasharray={['','7 4','2 3','8 3 2 3','12 4','5 2'][i]} points={list.map((v,k)=>x(k)+','+y(v)).join(' ')}/>
        <circle cx={x(cursor)} cy={y(list[cursor])} r={4} fill={palette[i]} /></g>)}
    </svg>
    <div className="exch-axis"><span>{label(0)}</span><span>{quantity(lo,2)} – {quantity(hi,2)}</span><span>{label(rows.length-1)}</span></div>
    <details><summary>Consultar valores</summary><div className="exch-scroll"><table><thead><tr><th>Periodo</th>
      {series.map(([name])=><th key={name}>{name}</th>)}</tr></thead><tbody>
      {rows.map((r,j)=><tr key={r.date}><th>{label(j)}</th>{points.map((a,i)=><td key={i}>{quantity(a[j],2)}</td>)}</tr>)}
    </tbody></table></div></details></>}
  </section>;
}

const total=(v:number[])=>v.reduce((s,n)=>s+n,0);
const exported=(p:Period)=>p.goodsOut+p.servicesOut;
const imported=(p:Period)=>p.goodsIn+p.servicesIn;
const money='mil millones USD';
const sectorMetrics={share:'Peso en el VAB real',output:'VAB real anualizado',employment:'Empleo',investment:'Inversión ejecutada',exports:'Exportaciones',imports:'Importaciones'};
type SectorMetric=keyof typeof sectorMetrics;
function Explanation({state,id}:{state:GameState;id:string}) {
  const change=laborChanges(state), price=state.territorialEconomy?.priceDrivers;
  const exports=exportChanges(state).filter(x=>Math.abs(x.delta)>.0005);
  const signed=(n:number,d=0)=>(n>0?'+':'')+quantity(n,d);
  if(id==='empleo' && change) return <p className="exch-note">Variación mensual del paro en personas · {signed(change.unemployed)}.
    {' '}Población activa {signed(change.active)} y ocupación {signed(change.employed)}. Quedan {quantity(change.vacancies,0)} vacantes.
    {' '}Consulte el desglose por cualificación y región para localizar posibles desajustes.</p>;
  if(id==='economia' && price) return <p className="exch-note">Presiones del último cierre sobre la inflación, en puntos porcentuales antes de límites.
    {' '}Fiscalidad {signed(price.tax??0,3)} · Escasez {signed(price.scarcity,3)} · Comercio {signed(price.trade,3)} · Disipación de impactos {signed(price.persistence,3)}.
    {' '}Los cambios de política y los sucesos del mes también influyen en la tasa.</p>;
  if(id==='comercio' && exports.length) return <p className="exch-note">Mayores variaciones mensuales de exportación · {exports.slice(0,3).map(({sector,delta})=>
    SECTOR_LABELS[sector]+' '+signed(delta*1000,1)+' M USD').join(' · ')}</p>;
  return null;
}
export function IndicatorTrends({state,id}:{state:GameState;id:string}) {
  const [years,setYears]=useState(1);
  const [metric,setMetric]=useState<SectorMetric>('share');
  const [focus,setFocus]=useState('');
  const e=state.territorialEconomy, h=state.exchange?.history;
  if(!e||!h) return null;
  const annual=years!==1&&years!==-1;
  const months=years===-1?MONTHLY_HISTORY_LIMIT:12;
  const availableYears = id === 'finanzas' ? state.finance?.annual.length ?? 0 : h.annual.length;
  const data=annual?h.annual.slice(-years):h.monthly.slice(-months);
  const source=annual?e.history.annual.slice(-years):e.history.monthly.slice(-months);
  const economy=latestEconomy(e);
  const line=(title:string,unit:string,series:Series<Period>[],flow=true)=>
    <Lines {...{title,unit,series,annual,flow}} rows={data}/>;
  const trend=(title:string,unit:string,series:Series<EconomySnapshot>[],flow=false)=>
    <Lines {...{title,unit,series,annual,flow}} rows={source}/>;
  const sectors=(title:string,get:(id:EconomicSector)=>number,format:(v:number)=>string)=>
    <Bars title={title} rows={ECONOMIC_SECTORS.map(s=>({name:SECTOR_LABELS[s],value:get(s)}))} format={format}/>;
  const ratio=(row:EconomySnapshot,id:EconomicSector)=>row.national.sectors[id].realValueAdded*100/
    Math.max(.001,total(Object.values(row.national.sectors).map(x=>x.realValueAdded)));
  const pop=Object.values(e.regions).map(r=>r.population);
  const persons=(v:number)=>quantity(v,0);
  const sectorChart=()=>{
    const chosen=ECONOMIC_SECTORS.filter(s=>!focus||s===focus);
    const flows=data.filter(row=>row.sectors);
    return <div className="exch-wide">
      <div className="exch-axis"><strong>Transformación productiva</strong>
        <select aria-label="Magnitud sectorial" className="civic-select" value={metric} onChange={e=>setMetric(e.target.value as SectorMetric)}>
          {Object.entries(sectorMetrics).map(([k,name])=><option key={k} value={k}>{name}</option>)}</select>
        <select aria-label="Enfoque sectorial" className="civic-select" value={focus} onChange={e=>setFocus(e.target.value)}>
          <option value="">Los seis sectores</option>{ECONOMIC_SECTORS.map(s=><option key={s} value={s}>{SECTOR_LABELS[s]}</option>)}</select>
      </div>
      {metric==='share'||metric==='output'||metric==='employment'
        ? trend(sectorMetrics[metric],metric==='share'?'% del VAB real':metric==='output'?money+' constantes':'miles de personas',
          chosen.map(s=>[SECTOR_LABELS[s],r=>metric==='share'?ratio(r,s):metric==='output'?r.national.sectors[s].realValueAdded:r.national.sectors[s].employed/1000]))
        : flows.length?<Lines<Period> title={sectorMetrics[metric]} unit={money+' corrientes'} annual={annual} flow rows={flows}
          series={chosen.map(s=>[SECTOR_LABELS[s],(r:Period)=>r.sectors![metric][s]])}/>:<p>Sin cierres con desglose sectorial para este periodo.</p>}
      <p className="civic-muted">Un sector puede crecer en términos reales y perder peso si el resto crece más rápido. Seleccione un sector para ajustar la escala.</p>
    </div>;
  };
  const chart=()=>{
    switch(id) {
      case 'comercio': return <>
        {line('Balanza exterior',money,[['Exportaciones',exported],['Importaciones',imported],['Saldo',p=>exported(p)-imported(p)]])}
        {line('Crecimiento del resto del mundo','% a ritmo anual, ponderado por el PIB de cada país',[['Crecimiento',p=>p.worldGrowth]],false)}</>;
      case 'turismo': return <>
        {line('Temporada turística','millones de viajes',[['Residentes',p=>p.domestic/1e6],['Del exterior',p=>p.international/1e6]])}
        {line('Gasto en destino',money,[['Residentes',p=>p.spending-p.foreignSpend],['Del exterior',p=>p.foreignSpend]])}</>;
      case 'inversion': return <>
        {line('Inversión ejecutada',money,[['Pública',p=>p.public],['Privada nacional',p=>p.private],['Extranjera',p=>p.foreign]])}
        {line('Capital exterior',money,[['Recibido',p=>p.received],['Repatriado',p=>p.returned]])}</>;
      case 'economia': return <>
        {trend('PIB a ritmo anual',money,[['PIB',p=>p.national.nominalGdp]])}
        {trend('Crecimiento económico','% a ritmo anual',[['Crecimiento',p=>p.national.growth]])}
        {line('Inflación','% anual',[['Precios',p=>p.inflation]],false)}
        {sectors('Composición actual del VAB real',s=>ratio(economy,s),v=>quantity(v)+' %')}
        {sectorChart()}</>;
      case 'demografia': return <>
        {trend('Población','millones de personas',[['Habitantes',p=>p.national.population/1e6]])}
        {trend('Migración exterior','personas',[['Entradas',p=>p.national.flows.immigration],['Salidas',p=>p.national.flows.emigration]],true)}
        <Bars title="Grupos de edad actuales" format={persons} rows={(['children','adults','seniors'] as const).map((k,i)=>({
          name:['Menores','Edad laboral','Mayores'][i],value:total(pop.map(p=>p[k]))}))}/></>;
      case 'empleo': return <>
        {trend('Desempleo','% de la población activa',[['Paro',p=>unemploymentRate(p.national)]])}
        {trend('Ocupación','millones de personas',[['Ocupadas',p=>total(p.national.employed)/1e6]])}
        {sectors('Empleo por sector',s=>economy.national.sectors[s].employed,persons)}
        <Bars title="Cualificación de los ocupados" rows={QUALIFICATIONS.map((name,i)=>({name,value:economy.national.employed[i]}))} format={persons}/></>;
      case 'desarrollo': return <>
        {trend('Desarrollo nacional','puntos sobre 100',[['Índice',p=>p.national.development]])}
        <Bars title="Desarrollo regional actual" rows={Object.values(e.regions).map(r=>({name:r.name,value:r.development})).sort((a,b)=>b.value-a.value)}
          format={v=>quantity(v)+'/100'}/></>;
      case 'corrupcion': return line('Corrupción percibida','puntos sobre 100',[['Índice',p=>p.corruption]],false);
      case 'opinion-publica': return line('Opinión pública','puntos sobre 100',[['Popularidad',p=>p.approval],['Satisfacción media',p=>p.satisfaction]],false);
      case 'finanzas': {
        const f=state.finance;
        if(!f) return null;
        const periods=annual?f.annual.slice(-years):f.monthly.slice(-months);
        const rows=annual ? periods : periods.map(p=>({...p,date:addMonths(p.date,1)}));
        const fiscal=(title:string,unit:string,series:Series<(typeof rows)[number]>[])=>
          <Lines {...{title,unit,series,annual,rows}} flow/>;
        return <>
          {fiscal('Ingresos y gastos',money,[['Ingresos',p=>p.income],['Gastos',p=>p.expense]])}
          {fiscal('Resultado fiscal',money,[['Saldo',p=>p.balance],['Intereses',p=>p.interest]])}
          {fiscal('Tesoro y principal al cierre',money,[['Caja',p=>p.cash],['Deuda',p=>p.debt]])}
          {fiscal('Peso sobre el PIB','% · impuestos y cotizaciones a ritmo anual',[['Deuda',p=>p.debt*100/p.nominal],
            ['Presión fiscal',p=>p.taxes*1200/p.months/p.nominal]])}
        </>;
      }
      case 'obras-publicas': return <>
        {line('Obras ejecutadas',money,[['Desembolsos',p=>p.works]])}
        {line('Cartera de obras','proyectos al cierre',[['En ejecución',p=>p.open],['Finalizados',p=>p.finished]],false)}</>;
    }
  };
  return <div className="exch-trends">
    <Explanation state={state} id={id}/>
    <div className="exch-axis"><strong>Evolución</strong>
    <select className="civic-select" aria-label="Periodo histórico" value={years} onChange={event=>setYears(+event.target.value)}>
      <option value={1}>Último año · meses</option>
      {h.monthly.length>12&&<option value={-1}>Histórico mensual disponible</option>}
      {availableYears>=5&&<option value={5}>Últimos cinco años</option>}
      {availableYears>=10&&<option value={10}>Últimos diez años</option>}
      {availableYears>=20&&<option value={20}>Últimos veinte años</option>}
      {availableYears>0&&<option value={0}>{availableYears===ANNUAL_HISTORY_LIMIT?'Últimos treinta años':`Ejercicios disponibles · ${availableYears}`}</option>}
    </select></div>
    {!(id === 'finanzas' ? annual ? availableYears : state.finance?.monthly.length : data.length) &&
      <p className="civic-muted">Sin cierres para este periodo.</p>}
    <div className="exch-grid">{chart()}</div>
  </div>;
}
