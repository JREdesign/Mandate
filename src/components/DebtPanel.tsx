import { useState } from 'react';
import { addMonths } from '../game/calendar';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { byDue, configureCredit, creditors, dueTotal, executeDebt, interestDue, isAid, nextMaturity, quoteDebt, representative,
  type Creditor, type Operation, type Request } from '../game/finance/debt';
import type { GameState } from '../game/types';
import { Cards, quantity, usd } from './IndicatorCharts';
import type { FinanceUpdate } from './PublicFinance';

const labels:Record<Operation,string> = { emisión:'Solicitar financiación', amortización:'Amortizar deuda',
  refinanciación:'Refinanciar deuda', asistencia:'Negociar asistencia' };
const lenders=Object.keys(creditors) as Creditor[];

export function DebtPanel({state,update,meet,initialRequest,operationsId,maturitiesId}: {
  state:GameState;update?:FinanceUpdate;meet?:(id:string)=>void;initialRequest?:Request;operationsId?:string;maturitiesId?:string;
}) {
  const f=state.finance!;
  const [kind,setKind]=useState<Operation>(initialRequest?.kind ?? 'emisión');
  const [lender,setLender]=useState<Creditor>(initialRequest?.creditor ?? 'nacional');
  const [choice,setChoice]=useState(initialRequest?.debtId ?? '');
  const [amount,setAmount]=useState(initialRequest ? String(initialRequest.amount * 1000) : '1000');
  const [limit,setLimit]=useState(String(f.limit));
  const [automatic,setAutomatic]=useState(f.automatic);
  const [grant,setGrant]=useState(!!initialRequest?.grant);
  const [message,setMessage]=useState('');
  const current=f.debts.filter(d=>d.principal>0).sort(byDue);
  const debt=current.find(d=>d.id===choice)??current[0];
  const pay=kind==='amortización',refi=kind==='refinanciación',aid=kind==='asistencia';
  const creditor=pay&&debt ? debt.creditor as Creditor : lender;
  const transfer=grant && aid && creditor==='fondo';
  const request={kind,creditor,grant:transfer,amount:Number(amount)/1000,debtId:debt?.id};
  const offer=quoteDebt(state,request);
  const canAct=canTakeDirectExecutiveDecision(state);
  const year=f.monthly.slice(-12);
  return <div className="fin-stack">
    <Cards items={[
      ['Principal',usd(f.current.debt),quantity(state.nations[state.playerNationId].debtRatio,2)+' % del PIB'],
      ['Interés medio',f.current.debt?quantity(interestDue(current)*1200/f.current.debt,2)+' %':'—','Anual, ponderado por principal'],
      ['Intereses pagados',usd(year.reduce((n,p)=>n+p.interestPaid,0)),year.length+(year.length===1?' mes cerrado':' meses cerrados')],
      ['Vence en 3 meses',usd(dueTotal(current,addMonths(state.currentDate,3))),'Incluye vencidos'],
      ['Confianza',quantity(f.confidence)+'/100','Afecta al coste y al crédito'],
      ['Pagos vencidos',usd(f.current.arrears+f.current.overdue),f.distress+' meses de tensión'],
    ]}/>
    <section className="fin-box" id={operationsId} tabIndex={operationsId ? -1 : undefined}><h3>Operaciones del Tesoro</h3>
      <div className="fin-tools">
        <select className="civic-select" aria-label="Actuación financiera" value={kind} onChange={e=>{
          const k=e.target.value as Operation;setKind(k);setGrant(false);setLender(k==='asistencia'?'fondo':'nacional');setMessage('');
        }}>{Object.entries(labels).map(([k,label])=><option key={k} value={k}>{label}</option>)}</select>
        {(pay||refi)&&<select className="civic-select" aria-label="Deuda pendiente" value={debt?.id??''} onChange={e=>setChoice(e.target.value)}>
          {current.map(d=><option key={d.id} value={d.id}>{d.id} · {nextMaturity(d)} · {quantity(d.rate,2)} % · {usd(d.principal)}</option>)}</select>}
        {!pay&&<select className="civic-select" aria-label="Entidad acreedora" value={lender} onChange={e=>setLender(e.target.value as Creditor)}>
          {lenders.filter(c=>isAid(c)===aid).map(c=><option key={c} value={c}>{creditors[c].name}</option>)}</select>}
        {aid&&creditor==='fondo'&&<label><input type="checkbox" checked={grant} onChange={e=>setGrant(e.target.checked)}/>Ayuda sin devolución</label>}
        <label>Millones USD <input type="number" min={0} step="any" value={amount} onChange={e=>setAmount(e.target.value)}/></label>
      </div>
      <p>Disponible hasta {usd(offer.limit)} · {transfer?'Sin intereses ni devolución':pay?'Sin penalización':quantity(offer.rate,2)+' % anual · '+offer.term+' meses · Intereses estimados '+usd(offer.cost)}</p>
      <p>Caja {usd(f.current.cash)} → {usd(f.current.cash+offer.delta)} · Principal {usd(f.current.debt)} → {usd(f.current.debt+offer.debtDelta)}</p>
      <small>{transfer?'Subvención para atrasos. Máximo del 0,15 % del PIB y una asistencia cada doce meses.':aid?'Préstamo extraordinario reembolsable ante dificultades. Una negociación por año.':refi?'Se sustituye principal por el mismo importe. Los intereses vencidos siguen pendientes.':pay?'Se reduce la caja disponible y el principal. El saldo fiscal no cambia.':'Intereses mensuales y devolución del principal al vencimiento. El crédito depende de la confianza y los ingresos.'}</small>
      <div className="fin-tools"><button className="civic-primary" disabled={!!offer.error||!update} onClick={()=>{
        update?.(s=>executeDebt(s,request));setMessage(labels[kind]+' · '+usd(request.amount)+' · '+state.currentDate);
      }}>Confirmar operación</button><small>{offer.error}</small></div>
      {message&&<p role="status">{message}</p>}
    </section>
    <section className="fin-box"><h3>Financiación ordinaria</h3>
      <div className="fin-tools"><label><input type="checkbox" checked={automatic} onChange={e=>setAutomatic(e.target.checked)}/> Automática</label>
        <label>Máximo mensual <input type="number" min={0} max={5} step={.1} value={limit} onChange={e=>setLimit(e.target.value)}/> % del PIB</label>
        <button className="civic-link" disabled={!canAct || !limit || +limit<0 || +limit>5 || f.automatic===automatic&&f.limit===+limit}
          onClick={()=>update?.(s=>configureCredit(s,automatic,+limit))}>Aplicar límite</button></div>
      <small>Vigente · {f.automatic?quantity(f.limit)+' % del PIB al mes':'Desactivada'}. Sujeto a oferta. Se priorizan nóminas y prestaciones, atrasos, intereses y vencimientos antes de otros servicios.</small>
    </section>
    <h3 id={maturitiesId} tabIndex={maturitiesId ? -1 : undefined}>Acreedores y vencimientos</h3>
    {lenders.map(id=>{
      const actor=representative(state,id);
      const debts=f.debts.filter(d=>d.creditor===id).sort(byDue);
      return <details key={id} className="fin-box"><summary>{creditors[id].name} · {usd(debts.reduce((v,d)=>v+d.principal,0))}</summary>
        <p>{creditors[id].type} · {actor?<button className="civic-link" onClick={()=>meet?.(actor.id)}>{actor.name} ↗</button>:'Representación vacante'}</p>
        {debts.map(d=><details key={d.id}><summary>{nextMaturity(d)} · {d.id} · {quantity(d.rate,2)} % · {usd(d.principal)} · {d.status}</summary>
          <p>Inicio {d.start} · Fin {d.due} · {d.origin}{d.installments?' · Cuotas cada '+d.installments.cadence+' meses':''} · Inicial {usd(d.initial)} · Intereses abonados {usd(d.paidInterest)} · Pendientes {usd(d.unpaid)}</p>
          {d.history.map((h,i)=><div key={i}>{h.date} · Principal {usd(h.principal)} · Interés {usd(h.interest)}</div>)}</details>)}
      </details>;
    })}
  </div>;
}
