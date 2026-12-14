import { useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, ChartPie, Landmark, ReceiptText } from 'lucide-react';
import { LAW_BY_ID } from '../game/civicData';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { addMonths } from '../game/calendar';
import { MINISTRIES, getMinistryById, type MinistryId } from '../game/ministries';
import { currentValue, lawTitle, taxActive, valueLabel } from '../game/policies';
import { TAX_BASES } from '../game/finance/catalog';
import { total } from '../game/finance/ledger';
import { reports } from '../game/finance/reports';
import { commitments, ministryPlans, setFunding } from '../game/finance/spending';
import { householdAccounts } from '../game/finance/taxes';
import type { GameState } from '../game/types';
import type { Amounts, Period } from '../game/finance/types';
import { MeasureEditor, type LegislationActions } from './CivicWorkspace';
import { Cards, Lines, quantity, usd } from './IndicatorCharts';
import { DebtPanel } from './DebtPanel';
import { VatLawWindow } from './VatLawWindow';
import './finance.css';

export type FinanceUpdate = (fn:(s:GameState)=>GameState)=>void;
export const financeTabs = [
  {id:'resumen',label:'Resumen',Icon:ChartPie}, {id:'ingresos',label:'Ingresos',Icon:ArrowDownToLine},
  {id:'gastos',label:'Gastos',Icon:ArrowUpFromLine}, {id:'impuestos',label:'Impuestos',Icon:ReceiptText},
  {id:'deuda',label:'Deuda pública',Icon:Landmark},
] as const;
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
    <Cards items={[['Coste mensual',usd(plan.monthly),'Ordinario previsto'],['Proyección anual',usd(plan.monthly*12),'A costes actuales'],
      ['Comprometido',usd(commitments(state)[id]??0),'Pendiente hoy'],
      ['Ejecutado',usd(p?.ministries[id]??0),period?'Periodo elegido':'Último cierre'],
      ['Gestión',quantity(plan.effectiveness*100,0)+' %','Capacidad del titular'],
      ['Recursos efectivos',quantity((f.capacity[id]??1)*100)+' %','Índice gradual, base 100']]}/>
    <div className="fin-tools">
      <label>Tramo ajustable · vigente {plan.funding} % <input type="number" min={60} max={150} value={value}
        disabled={!allowed} onChange={e=>setValue(e.target.value)}/> %</label>
      <button className="civic-primary" disabled={!update||!allowed||!Number.isInteger(+value)||+value<60||+value>150||!delta}
        onClick={()=>update?.(s=>setFunding(s,id,+value))}>Aplicar</button>
    </div>
    <small>{allowed?'Entre 60 y 150 %. Variación mensual prevista '+sign(delta)+'.':'Requiere autoridad ejecutiva.'} Solo afecta al tramo de gestión. Se mantienen los derechos y obligaciones legales.</small>
    {p&&<details open={!!period}><summary>Partidas del periodo · {usd(p.ministries[id]??0)}</summary>
      {Object.entries(p.lines).filter(([key])=>key.startsWith(id+'/')).map(([key,v])=>
        <div key={key} className="fin-pair"><span>{expenseName(key.split('/')[1])}</span><b>{usd(v)}</b></div>)}
      <small>Previsión ordinaria acumulada al cierre · {usd(p.planned[id]??0)}. Obras y ayudas se muestran al ejecutarse.</small></details>}
  </section>;
}

function Taxes({focus,section,...actions}:LegislationActions & {focus?:string;section?:string}) {
  const {state}=actions;
  const [open,setOpen]=useState(focus==='iva'?undefined:focus);
  const [repeal,setRepeal]=useState(false);
  const [vatMode,setVatMode]=useState<'rate'|'repeal'|undefined>(focus==='iva'?'rate':undefined);
  const f=state.finance!;
  const last=f.monthly.at(-1),prior=f.monthly.at(-2);
  const row=(id:string)=>{
    const vat=id==='iva';
    const active=taxActive(state.civic,id);
    const law=LAW_BY_ID[id];
    const pending=state.civic.bills.find(b=>b.lawId===id);
    const amount=last?.sources[id]??0;
    const history=state.civic.history.filter(h=>h.lawId===id);
    const toggle=(remove:boolean)=>{setOpen(open===id&&repeal===remove?undefined:id);setRepeal(remove)};
    const edit=(remove:boolean)=>vat?setVatMode(remove?'repeal':'rate'):toggle(remove);
    return <article className="fin-tax" key={id}>
      <div><strong>{law.title}</strong><small>{getMinistryById(law.ministry).name} · {active?valueLabel(id,currentValue(state.civic,id)):'Sin instaurar'}</small></div>
      <div>{last?usd(amount):'—'}<small>{prior?'Δ '+sign(amount-(prior.sources[id]??0)):'Sin comparación'}</small></div>
      <div className="fin-tools">
        <button type="button" className="civic-link" aria-haspopup={vat?'dialog':undefined} onClick={()=>edit(false)}>{pending?'En trámite':active?'Modificar':'Crear'}</button>
        {active&&!pending&&<button type="button" className="civic-link" aria-haspopup={vat?'dialog':undefined} onClick={()=>edit(true)}>Suprimir</button>}
        {vat&&<button type="button" className="civic-link" aria-expanded={open===id} onClick={()=>toggle(false)}>Historial</button>}
      </div>
      {open===id&&<div className="fin-expanded">
        {!vat&&<MeasureEditor {...actions} key={id+repeal} lawId={id} repeal={repeal}/>}
        {history.map(h=><p key={h.id}>{h.date} · {lawTitle(h)} · {h.status}</p>)}
        <Lines title={law.title} unit="mil millones USD" rows={f.monthly.slice(-12).map(m=>({...m,date:addMonths(m.date,1)}))}
          annual={false} flow series={[[law.title,p=>p.sources[id]??0]]}/>
      </div>}
    </article>;
  };
  const households=householdAccounts(state);
  const other=['salario-publico','incentivos-fiscales-empresariales'];
  const focusOther=other.includes(focus??'')||section==='funcion-publica';
  return <div className="fin-stack">
    <details className="fin-box" open={focusOther}><summary>Otras leyes de Hacienda</summary>
      {other.map(id=><details key={id} open={focus===id||section==='funcion-publica'&&id==='salario-publico'}><summary>{taxName(id)}</summary>
        <MeasureEditor {...actions} lawId={id}/></details>)}</details>
    <p className="civic-muted">Recaudación del último mes cerrado y cambio frente al anterior. El IRPF muestra el marginal superior. Tipo medio estimado sobre salarios · {quantity(100*households.incomeTax/Math.max(.001,households.gross),2)} %.</p>
    {[true,false].map(active=><section key={String(active)}><h3>{active?'Impuestos activos':'Crear impuesto'}</h3>
      {Object.keys(TAX_BASES).filter(id=>taxActive(state.civic,id)===active).map(row)}</section>)}
    {vatMode&&<VatLawWindow {...actions} repeal={vatMode==='repeal'} onClose={()=>setVatMode(undefined)} />}
  </div>;
}

const periods={latest:'Último mes',ytd:'Ejercicio en curso',previous:'Último ejercicio cerrado',recent:'Últimos doce meses'};
type Props={state:GameState;tab:string;focus?:string;section?:string;update?:FinanceUpdate}&Partial<LegislationActions>;

export function PublicFinance({state,tab,focus,section,update,...actions}:Props) {
  const [selection,setSelection]=useState<keyof typeof periods>('ytd');
  const [id,setId]=useState<MinistryId>('hacienda');
  const [expanded,setExpanded]=useState(false);
  const f=state.finance;
  if (!f||!state.territorialEconomy) return null;
  if (tab==='deuda') return <DebtPanel state={state} meet={actions.onMeet} update={update}/>;
  if (tab==='impuestos') return <Taxes {...actions as LegislationActions} state={state} focus={focus} section={section}/>;
  const r=reports(state);
  const p=r[selection];
  const current=selection==='ytd';
  const display=tab==='indicadores';
  const flows=tab==='ingresos'||tab==='gastos';
  const forecast=r.expectedIncome;
  const history=f.monthly.slice(-12).map(m=>({...m,date:addMonths(m.date,1)}));
  return <div className="fin-stack">
    <div className="fin-tools"><select aria-label="Periodo de Hacienda" className="civic-select" value={selection} onChange={e=>setSelection(e.target.value as keyof typeof periods)}>
      {Object.entries(periods).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select>
      <small>{p && (selection==='previous'?p.date.slice(0,4):current?state.currentDate:p.date.slice(0,7))} · {p?.months??0} {p?.months===1?'mes cerrado':'meses cerrados'}{current?' y operaciones de este mes':''}</small></div>
    {!p?<p className="civic-muted">Todavía no hay cierres de este periodo.</p>:<>
      {!flows&&<>
        <Cards items={[
          ['Tesorería',usd(p.cash),current?'Disponible hoy':'Al cierre'],
          ['Ingresos',usd(p.income),'Sin emisiones de deuda'],['Gastos',usd(p.expense),'Incluyen intereses'],
          [p.balance<0?'Déficit':p.balance>0?'Superávit':'Saldo fiscal',sign(p.balance),'Ingresos menos gastos'],
          ['Deuda',usd(p.debt),quantity(p.debt*100/p.nominal,2)+' % del PIB nominal'],
          ['Intereses',usd(p.interest),'Pagados '+usd(p.interestPaid)],
          ['Compromisos',usd(total(p.commitments)),'Obras y programas pendientes'],
          ['Impagos',usd(p.arrears+p.overdue),'Obligaciones y principal vencido'],
          ['PIB nominal',usd(p.nominal),'Producción anualizada'],
        ]}/>
        <p>{p.balance<0?'El gasto supera a los ingresos.':p.balance>0?'Los ingresos superan al gasto.':'Ingresos y gastos equilibrados.'} La caja incluye préstamos y operaciones sobre activos.</p>
        <details className="fin-box"><summary>Conciliación de tesorería · {sign(p.cash-p.opening)}</summary>
          <p>Inicial {usd(p.opening)} + cobros {usd(p.receipts)} − pagos {usd(p.payments)} = {usd(p.cash)}</p>
          <p>Emisiones {usd(p.issued)} · Devoluciones de principal {usd(p.repaid)}</p>
        </details>
      </>}
      {tab==='resumen'&&<>
        <section className="fin-box"><h3>Previsión de {state.currentDate.slice(0,4)}</h3>
          <p>Ingresos {forecast===undefined?'pendientes del primer cierre':usd(forecast)} · Gastos {usd(r.expectedExpense)}
            {forecast!==undefined&&' · Saldo '+sign(forecast-r.expectedExpense)}</p>
          <small>Ejecutado más la media de ingresos recientes y el gasto ordinario vigente para los meses restantes. Excluye futuros desembolsos extraordinarios.</small>
        </section>
        <details className="fin-box" onToggle={e=>setExpanded(e.currentTarget.open)}><summary>Libro de Hacienda · movimientos recientes</summary>
          {f.entries.length===0&&<p>No hay operaciones todavía.</p>}
          {expanded&&f.entries.slice().reverse().map(e=><div className="fin-pair" key={e.id}>
            <span>{e.date} · {taxName(e.item)}<small>{e.id} · {getMinistryById(e.ministry).name} · {e.kind} · {e.ref} {e.entity??''} {e.region??''} · {e.status}</small></span><b>{usd(e.amount)}<small>Caja {sign(e.cash)}</small></b></div>)}</details>
      </>}
      {tab==='ingresos'&&<>
        <Distribution data={p.sources}/>
        <p>Financiación recibida aparte · {usd(p.issued)}</p>
        <Lines title="Ingresos por mes" unit="mil millones USD" annual={false} flow rows={history}
          series={[[ 'Total',v=>v.income ],[ 'Tributos y cotizaciones',v=>v.taxes ]]}/>
      </>}
      {(tab==='gastos'||display)&&<>
        <h3>Distribución ministerial</h3>
        <Distribution data={p.ministries} spending selected={id} choose={setId}/>
        <select className="civic-select" aria-label="Desglose ministerial" value={id} onChange={e=>setId(e.target.value as MinistryId)}>
          {MINISTRIES.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>
        {display?<div className="fin-box">{getMinistryById(id).name} · {usd(p.ministries[id]??0)}</div>:
          <Funding key={id} update={update} id={id} state={state} period={p}/>}
      </>}
    </>}
  </div>;
}
