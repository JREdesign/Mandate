import { useState } from 'react';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { getMinistryById, type MinistryId } from '../game/ministries';
import { total } from '../game/finance/ledger';
import { fiscalMonthLabel } from '../game/finance/history';
import { commitments, ministryPlans, setFunding } from '../game/finance/spending';
import type { GameState } from '../game/types';
import { BudgetFundingScale } from './BudgetAllocationControl';
import { Explain } from './Explain';
import { Cards, quantity, usd } from './IndicatorCharts';
import { ReadingRows } from './EconomyReadings';
import './finance.css';

export type FinanceUpdate = (fn:(s:GameState)=>GameState)=>void;
const sign=(v:number)=>(v>0?'+':'')+usd(v);
const expenseName=(id:string)=>({ subsidio:'Subvenciones', incentivo:'Incentivos', modernizacion:'Modernización', capacidad:'Capacidad' }[id]??id);

export function RegionalFinance({state,region}:{state:GameState;region:string}) {
  const last=state.finance!.monthly.at(-1);
  const period = last && fiscalMonthLabel(last.date);
  return <details className="fin-box"><summary>Gasto público en la región{period && ` · ${period}`}</summary>
    <ReadingRows values={[
      { label: 'Gasto atribuido', value: last ? usd(last.regions[region] ?? 0) : '—',
        help: period ? `${period}. Gasto que Hacienda pudo atribuir a la región en ese balance mensual.` : 'El desglose se conocerá al contabilizar el primer mes.' },
      { label: 'De ese gasto, en obras', value: last ? usd(last.works[region] ?? 0) : '—',
        help: period ? `${period}. Parte del gasto atribuido que corresponde a las obras ejecutadas en la región.` : 'El primer balance mostrará el gasto en obras de la región.' },
      { label: 'Compromisos pendientes de pago', value: usd(total(commitments(state,region))),
        help: 'Importe que queda por desembolsar de las obras y demás actuaciones aprobadas con cargo a la región.' },
    ]} />
    <small>{last ? 'Hacienda atribuye sanidad y enseñanza según la población, las obras según dónde se ejecutan y las ayudas según su destino. Los gastos sin ubicación quedan en la cuenta nacional.'
      : 'El primer balance mensual mostrará el gasto que Hacienda pueda atribuir a la región. Ya puede consultar los compromisos de pago vigentes.'}</small></details>;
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
