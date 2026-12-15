import { useState } from 'react';
import { LAW_BY_ID } from '../game/civicData';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { addMonths } from '../game/calendar';
import { MINISTRIES, getMinistryById, type MinistryId } from '../game/ministries';
import { financeHistory, fiscalMonthLabel, isInheritedFinance } from '../game/finance/history';
import { total } from '../game/finance/ledger';
import { reports } from '../game/finance/reports';
import { commitments, ministryPlans, setFunding } from '../game/finance/spending';
import type { GameState } from '../game/types';
import type { Amounts, Period } from '../game/finance/types';
import { Cards, Lines, quantity, usd } from './IndicatorCharts';
import './finance.css';

export type FinanceUpdate = (fn:(s:GameState)=>GameState)=>void;
const sign=(v:number)=>(v>0?'+':'')+usd(v);
const taxName=(id:string)=>LAW_BY_ID[id]?.title??id;
const expenseName=(id:string)=>({ subsidio:'Subvenciones', incentivo:'Incentivos', modernizacion:'Modernización', capacidad:'Capacidad' }[id]??id);
const palette=['#8bcfcb','#e3b468','#89ade3','#d78188','#b4c97b','#b8a6e2','#f09765','#62a598','#7689b3','#e5cb9c','#88b474','#d28cb4','#d6db86','#d36a45','#549ac1','#a38865','#9ba7ba'];

function Distribution({data,spending,choose,selected}:{data:Amounts;spending?:boolean;choose?:(id:MinistryId)=>void;selected?:string}) {
  const values=spending ? MINISTRIES.map(m=>({...m,value:data[m.id]??0}))
    : Object.entries(data).map(([id,value])=>({id,name:taxName(id),value})).sort((a,b)=>b.value-a.value);
  const sum=total(data);
  if (!sum) return <p className="civic-muted">Sin movimientos en el periodo elegido.</p>;
  let end=0;
  const rows=values.map((row,i)=>{
    const start=end;
    end+=row.value*100/sum;
    return {...row,color:palette[i%palette.length],pct:(Math.round(end*10)-Math.round(start*10))/10,start,end};
  });
  const gradient=rows.map(r=>r.color+' '+r.start+'% '+r.end+'%').join(',');
  return <div className="fin-dist">
    <div role="img" aria-label={(spending?'Gastos':'Ingresos')+' · '+usd(sum)} className="fin-ring" style={{background:'conic-gradient('+gradient+')'}}>
      <span>{spending?'Gastos':'Ingresos'}<strong>{quantity(sum,2)}</strong>mil M USD</span>
    </div>
    <div>{rows.map(r=>{
      const content=<><i style={{background:r.color}}/><span>{r.name}</span><b>{usd(r.value)}</b><small>{quantity(r.pct)} %</small></>;
      return choose?<button key={r.id} className="fin-row" aria-pressed={selected===r.id} onClick={()=>choose(r.id as MinistryId)}>{content}</button>
        :<div key={r.id} className="fin-row">{content}</div>;
    })}</div>
  </div>;
}

export function RegionalFinance({state,region}:{state:GameState;region:string}) {
  const last=state.finance!.monthly.at(-1);
  return <details className="fin-box"><summary>Gasto público territorializado · {last?last.date.slice(0,7):'Sin cierres'}</summary>
    <Cards items={[['Gasto atribuido',usd(last?.regions[region]??0)],['Del cual, obras',usd(last?.works[region]??0)],
      ['Compromisos actuales',usd(total(commitments(state,region)))]]}/>
    <small>Sanidad y enseñanza según demografía. Obras por frente, ayudas por destino. Se excluyen gastos nacionales sin ubicación.</small></details>;
}

export function Funding({state,id,update,period}:{state:GameState;id:MinistryId;update?:FinanceUpdate;period?:Period}) {
  const plan=ministryPlans(state)[id];
  const [value,setValue]=useState(String(plan.funding));
  const delta=(+value-plan.funding)*plan.discretionary/100;
  const f=state.finance!;
  const p=period??f.monthly.at(-1);
  const allowed=canTakeDirectExecutiveDecision(state);
  return <section className="fin-box">
    <h3>{getMinistryById(id).name} · Financiación</h3>
    <Cards items={[['Gasto mensual previsto',usd(plan.monthly),'Servicios habituales'],['Coste anual estimado',usd(plan.monthly*12),'A costes actuales'],
      ['Gasto comprometido',usd(commitments(state)[id]??0),'Pendiente hoy'],
      ['Gasto registrado',p ? usd(p.ministries[id]??0) : '—',period?'Periodo elegido':'Último cierre'],
      ['Gestión',quantity(plan.effectiveness*100,0)+' %','Capacidad del titular'],
      ['Recursos efectivos',quantity((f.capacity[id]??1)*100)+' %','Evolucionan con el tiempo · base 100']]}/>
    <div className="fin-tools">
      <label>Fondos de gestión · vigente {plan.funding} % <input type="number" min={60} max={150} value={value}
        disabled={!allowed} onChange={e=>setValue(e.target.value)}/> %</label>
      <button className="civic-primary" disabled={!update||!allowed||!Number.isInteger(+value)||+value<60||+value>150||!delta}
        onClick={()=>update?.(s=>setFunding(s,id,+value))}>Aplicar</button>
    </div>
    <small>{allowed?'Entre 60 y 150 %. Cambio mensual previsto '+sign(delta)+'.':'Este ajuste requiere autorización del Ejecutivo.'} El ajuste afecta al funcionamiento del ministerio. Los pagos fijados por ley se mantienen.</small>
    {p&&<details open={!!period}><summary>Partidas del periodo · {usd(p.ministries[id]??0)}</summary>
      {Object.entries(p.lines).filter(([key])=>key.startsWith(id+'/')).map(([key,v])=>
        <div key={key} className="fin-pair"><span>{expenseName(key.split('/')[1])}</span><b>{usd(v)}</b></div>)}
      <small>Gasto habitual previsto hasta el cierre · {usd(p.planned[id]??0)}. Las obras y ayudas aparecen cuando se registra el gasto.</small></details>}
  </section>;
}

const periods={latest:'Último mes',ytd:'Este año',previous:'Último año cerrado',recent:'Últimos doce meses'};
type Props={state:GameState;tab:'resumen'|'ingresos'|'gastos'|'indicadores';update?:FinanceUpdate;initialMinistry?:MinistryId};

export function PublicFinance({state,tab,update,initialMinistry='hacienda'}:Props) {
  const [selection,setSelection]=useState<string>(() => {
    const f = state.finance;
    const year = state.currentDate.slice(0, 4);
    return f && (f.annual.length || f.openingReference) && !f.monthly.some(month => month.date.startsWith(year)) ? 'previous' : 'ytd';
  });
  const [id,setId]=useState<MinistryId>(initialMinistry);
  const [expanded,setExpanded]=useState(false);
  const f=state.finance;
  if (!f||!state.territorialEconomy) return null;
  const r=reports(state);
  const history=financeHistory(f,state.currentDate);
  const previous=history.annual.at(-1);
  const choices={latest:history.monthly.at(-1), ytd:r.ytd, previous, recent:r.recent??previous};
  const archives=tab==='indicadores' ? [] : history.annual.slice(0,-1).reverse();
  const archive=archives.find(period=>period.date===selection);
  const activePeriod=Object.hasOwn(choices,selection) ? selection as keyof typeof choices : 'ytd';
  const p=archive??choices[activePeriod];
  const inherited=!!p&&isInheritedFinance(p);
  const recorded=p&&!isInheritedFinance(p)?p:undefined;
  const hasFiscalData=!!p&&(p.months>0||p.income>0||p.expense>0);
  const current=!archive&&activePeriod==='ytd';
  const display=tab==='indicadores';
  const flows=tab==='ingresos'||tab==='gastos';
  const forecast=r.expectedIncome;
  const annual=!!archive||activePeriod==='previous'||activePeriod==='recent'&&!r.recent;
  const monthRows=history.monthly.filter(month=>!annual||month.date.startsWith(p?.date.slice(0,4)??''))
    .slice(-12).map(m=>({...m,date:addMonths(m.date,1)}));
  const periodLabel = p && (annual ? p.date.slice(0,4)
    : current ? state.currentDate : fiscalMonthLabel(p.date));
  return <div className="fin-stack">
    <div className="fin-tools"><select aria-label="Periodo de Hacienda" className="civic-select" value={archive?.date??activePeriod} onChange={e=>setSelection(e.target.value)}>
      {Object.entries(periods).map(([v,label])=><option key={v} value={v}>{label}</option>)}
      {archives.length>0&&<optgroup label="Años anteriores">
        {archives.map(period=><option key={period.date} value={period.date}>{period.date.slice(0,4)}{isInheritedFinance(period)?' · Heredado':''}</option>)}
      </optgroup>}
    </select>
      {p && <small>{periodLabel} · {p.months} {p.months===1?'mes cerrado':'meses cerrados'}{inherited?' · Referencia heredada':current?' y operaciones de este mes':''}</small>}</div>
    {!p?<p className="civic-muted">Todavía no hay cierres de este periodo.</p>:<>
      {!flows&&<>
        <Cards items={[
          ['Tesorería',p.cash===undefined?'—':usd(p.cash),current?'Disponible hoy':'Al cierre'],
          ['Ingresos',hasFiscalData?usd(p.income):'—','Los préstamos se registran aparte'],['Gastos',hasFiscalData?usd(p.expense):'—','Incluyen intereses'],
          [p.balance<0?'Déficit':p.balance>0?'Superávit':'Saldo fiscal',hasFiscalData?sign(p.balance):'—','Ingresos menos gastos'],
          ['Deuda pendiente',usd(p.debt),quantity(p.debt*100/p.nominal,2)+' % del PIB nominal'],
          ['Intereses generados',hasFiscalData?usd(p.interest):'—',recorded?'Pagados '+usd(recorded.interestPaid):''],
          ...(recorded?[
            ['Compromisos',usd(total(recorded.commitments)),'Obras y programas pendientes'],
            ['Pagos atrasados',usd(recorded.arrears+recorded.overdue),'Gastos, intereses y deuda vencida'],
          ] as [string,string,string][]:[]),
          ['PIB nominal',usd(p.nominal),'Producción anualizada'],
        ]}/>
        {hasFiscalData && <p>{p.balance<0?'El gasto supera a los ingresos.':p.balance>0?'Los ingresos superan al gasto.':'Ingresos y gastos equilibrados.'}</p>}
        {recorded&&<details className="fin-box"><summary>Movimientos de las arcas públicas · {sign(recorded.cash-recorded.opening)}</summary>
          <p>Caja inicial {usd(recorded.opening)} + cobros {usd(recorded.receipts)} − pagos {usd(recorded.payments)} = {usd(recorded.cash)}</p>
          <p>Préstamos recibidos {usd(recorded.issued)} · Deuda devuelta {usd(recorded.repaid)}</p>
        </details>}
      </>}
      {tab==='resumen'&&<>
        <section className="fin-box"><h3>Previsión de {state.currentDate.slice(0,4)}</h3>
          <p>Ingresos {forecast===undefined?'pendientes del primer cierre':usd(forecast)} · Gastos {usd(r.expectedExpense)}
            {forecast!==undefined&&' · Saldo '+sign(forecast-r.expectedExpense)}</p>
          <small>La previsión suma lo registrado y estima los meses que quedan con los ingresos recientes y el gasto habitual. Los gastos extraordinarios cuentan cuando se registran.</small>
        </section>
        <details className="fin-box" onToggle={e=>setExpanded(e.currentTarget.open)}><summary>Últimas operaciones de Hacienda</summary>
          {f.entries.length===0&&<p>No hay operaciones todavía.</p>}
          {expanded&&f.entries.slice().reverse().map(e=><div className="fin-pair" key={e.id}>
            <span>{e.date} · {taxName(e.item)}<small>{e.id} · {getMinistryById(e.ministry).name} · {e.kind} · {e.ref} {e.entity??''} {e.region??''} · {e.status}</small></span><b>{usd(e.amount)}<small>Caja {sign(e.cash)}</small></b></div>)}</details>
      </>}
      {tab==='ingresos'&&<>
        <Distribution data={p.sources}/>
        {recorded&&<p>Financiación recibida aparte · {usd(recorded.issued)}</p>}
        {monthRows.some(isInheritedFinance)&&<small>La serie mensual incluye referencias heredadas de 2026.</small>}
        {monthRows.length ? <Lines title="Ingresos por mes" unit="mil millones USD" annual={false} flow rows={monthRows}
          series={[[ 'Total',v=>v.income ],[ 'Tributos y cotizaciones',v=>v.taxes ]]}/>
          : <p className="civic-muted">Este periodo no tiene desglose mensual disponible.</p>}
      </>}
      {(tab==='gastos'||display)&&<>
        <h3>Distribución ministerial</h3>
        <Distribution data={p.ministries} spending selected={id} choose={setId}/>
        <select className="civic-select" aria-label="Desglose ministerial" value={id} onChange={e=>setId(e.target.value as MinistryId)}>
          {MINISTRIES.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <div className="fin-box">{getMinistryById(id).name} · {hasFiscalData ? usd(p.ministries[id]??0) : 'Sin cierres disponibles'}</div>
        {!display && update && <Funding key={id} update={update} id={id} state={state} period={hasFiscalData?recorded:undefined}/>}
      </>}
    </>}
  </div>;
}
