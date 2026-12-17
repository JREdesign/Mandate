import { useState } from 'react';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { MINISTRIES, getMinistryById, type MinistryId } from '../game/ministries';
import { financeHistory, fiscalMonthLabel, isInheritedFinance } from '../game/finance/history';
import { total } from '../game/finance/ledger';
import { reports } from '../game/finance/reports';
import { commitments, ministryPlans, setFunding } from '../game/finance/spending';
import type { GameState } from '../game/types';
import type { Amounts } from '../game/finance/types';
import { BudgetFundingScale } from './BudgetAllocationControl';
import { Explain } from './Explain';
import { Cards, quantity, usd } from './IndicatorCharts';
import './finance.css';

export type FinanceUpdate = (fn:(s:GameState)=>GameState)=>void;
const sign=(v:number)=>(v>0?'+':'')+usd(v);
const expenseName=(id:string)=>({ subsidio:'Subvenciones', incentivo:'Incentivos', modernizacion:'Modernización', capacidad:'Capacidad' }[id]??id);
const palette=['#8bcfcb','#e3b468','#89ade3','#d78188','#b4c97b','#b8a6e2','#f09765','#62a598','#7689b3','#e5cb9c','#88b474','#d28cb4','#d6db86','#d36a45','#549ac1','#a38865','#9ba7ba'];

function IndicatorDistribution({data,choose,selected}:{data:Amounts;choose:(id:MinistryId)=>void;selected:MinistryId}) {
  const values=MINISTRIES.map(m=>({...m,value:data[m.id]??0}));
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
    <div role="img" aria-label={'Gastos · '+usd(sum)} className="fin-ring" style={{background:'conic-gradient('+gradient+')'}}>
      <span>Gastos<strong>{quantity(sum,2)}</strong>mil M USD</span>
    </div>
    <div>{rows.map(r=>{
      const content=<><i style={{background:r.color}}/><span>{r.name}</span><b>{usd(r.value)}</b><small>{quantity(r.pct)} %</small></>;
      return <button key={r.id} className="fin-row" aria-pressed={selected===r.id} onClick={()=>choose(r.id)}>{content}</button>;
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

export function Funding({state,id,update}:{state:GameState;id:MinistryId;update?:FinanceUpdate}) {
  const plan=ministryPlans(state)[id];
  const [value,setValue]=useState(String(plan.funding));
  const min = 60;
  const max = 150;
  const proposed = Number(value);
  const valid = Number.isInteger(proposed) && proposed >= min && proposed <= max;
  const delta = (proposed - plan.funding) * plan.discretionary / 100;
  const f=state.finance!;
  const p=f.monthly.at(-1);
  const allowed=canTakeDirectExecutiveDecision(state);
  return <section className="fin-box">
    <h3>{getMinistryById(id).name} · Financiación</h3>
    <Cards items={[['Gasto mensual previsto',usd(plan.monthly),'Servicios habituales'],['Coste anual estimado',usd(plan.monthly*12),'A costes actuales'],
      ['Gasto comprometido',usd(commitments(state)[id]??0),'Pendiente hoy'],
      ['Gasto registrado',p ? usd(p.ministries[id]??0) : '—','Último cierre'],
      ['Gestión',quantity(plan.effectiveness*100,0)+' %','Capacidad del titular'],
      ['Recursos efectivos',quantity((f.capacity[id]??1)*100)+' %','Evolucionan con el tiempo · base 100']]}/>
    <div className="fin-tools">
      <div>
        <label>Fondos de gestión · vigente {plan.funding} % <input type="number" min={min} max={max} value={value}
          disabled={!allowed} onChange={e=>setValue(e.target.value)}/> %</label>
        <Explain title="Escala de los fondos de gestión" content={<span className="tooltip-copy">
          Muestra el porcentaje del tramo de gestión respecto de su financiación ordinaria. Al editar, la línea fina señala el valor vigente del {plan.funding} %.
        </span>}>
          <BudgetFundingScale value={valid ? proposed : plan.funding} current={valid && proposed !== plan.funding ? plan.funding : undefined}
            min={min} max={max} compact />
        </Explain>
      </div>
      <button className="civic-primary" disabled={!update||!allowed||!valid||!delta}
        onClick={()=>update?.(s=>setFunding(s,id,proposed))}>Aplicar</button>
    </div>
    <small>{allowed?`Entre ${min} y ${max} %. Cambio mensual previsto ${sign(delta)}.`:'Este ajuste requiere autorización del Ejecutivo.'} El ajuste afecta al funcionamiento del ministerio. Los pagos fijados por ley se mantienen.</small>
    {p&&<details><summary>Partidas del periodo · {usd(p.ministries[id]??0)}</summary>
      {Object.entries(p.lines).filter(([key])=>key.startsWith(id+'/')).map(([key,v])=>
        <div key={key} className="fin-pair"><span>{expenseName(key.split('/')[1])}</span><b>{usd(v)}</b></div>)}
      <small>Gasto habitual previsto hasta el cierre · {usd(p.planned[id]??0)}. Las obras y ayudas aparecen cuando se registra el gasto.</small></details>}
  </section>;
}

const periods={latest:'Último mes',ytd:'Este año',previous:'Último año cerrado',recent:'Últimos doce meses'};

export function PublicFinance({state}:{state:GameState}) {
  const [selection,setSelection]=useState<keyof typeof periods>(() => {
    const f = state.finance;
    const year = state.currentDate.slice(0, 4);
    return f && (f.annual.length || f.openingReference) && !f.monthly.some(month => month.date.startsWith(year)) ? 'previous' : 'ytd';
  });
  const [id,setId]=useState<MinistryId>('hacienda');
  const f=state.finance;
  if (!f||!state.territorialEconomy) return null;
  const r=reports(state);
  const history=financeHistory(f,state.currentDate);
  const previous=history.annual.at(-1);
  const choices={latest:history.monthly.at(-1), ytd:r.ytd, previous, recent:r.recent??previous};
  const p=choices[selection];
  const inherited=!!p&&isInheritedFinance(p);
  const recorded=p&&!isInheritedFinance(p)?p:undefined;
  const hasFiscalData=!!p&&(p.months>0||p.income>0||p.expense>0);
  const current=selection==='ytd';
  const annual=selection==='previous'||selection==='recent'&&!r.recent;
  const periodLabel = p && (annual ? p.date.slice(0,4)
    : current ? state.currentDate : fiscalMonthLabel(p.date));
  return <div className="fin-stack">
    <div className="fin-tools"><select aria-label="Periodo de Hacienda" className="civic-select" value={selection} onChange={e=>setSelection(e.target.value as keyof typeof periods)}>
      {Object.entries(periods).map(([v,label])=><option key={v} value={v}>{label}</option>)}
    </select>
      {p && <small>{periodLabel} · {p.months} {p.months===1?'mes cerrado':'meses cerrados'}{inherited?' · Referencia heredada':current?' y operaciones de este mes':''}</small>}</div>
    {!p?<p className="civic-muted">Todavía no hay cierres de este periodo.</p>:<>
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
        <h3>Distribución ministerial</h3>
        <IndicatorDistribution data={p.ministries} selected={id} choose={setId}/>
        <select className="civic-select" aria-label="Desglose ministerial" value={id} onChange={e=>setId(e.target.value as MinistryId)}>
          {MINISTRIES.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <div className="fin-box">{getMinistryById(id).name} · {hasFiscalData ? usd(p.ministries[id]??0) : 'Sin cierres disponibles'}</div>
    </>}
  </div>;
}
