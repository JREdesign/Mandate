import assert from 'node:assert/strict';
import test from 'node:test';
import { serializeCampaign, deserializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction, setTransportOperation, type ConstructionProject } from '../construction';
import { constructionCapacity, planConstructionMonth, settleFronts } from '../constructionWork';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { count, employment } from '../economy/labor';
import { trainWorkers } from '../economy/demography';
import { planBusinessMonth } from '../enterprises/investment';
import { creditAvailable, earn, openingBalance } from '../enterprises/accounts';
import { considerEntry, investmentObstacle } from '../enterprises/foreign';
import { promoteBusinesses, updateCompanyStatus } from '../enterprises/lifecycle';
import { companyFigures } from '../enterprises/queries';
import { capacityForCompanies, companyLimits } from '../enterprises/shares';
import { advanceInitiatives } from '../initiatives';
import { newsReferenceLabel } from '../news';
import { ES } from '../resources/spainPower';
import { SPAIN_TRANSPORT, transportNetwork } from '../transportInfrastructure';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { exportOrientation, inputAccess } from './demand';
import { applyIncident } from './events';
import { exportChanges, laborChanges } from './explanations';
import { planExchange, settleExchange } from './trade';

const start=()=>createInitialGameState('playing',42);
function close(g:GameState,months=1) {
  while(months-->0) g=advanceEconomyAndConstruction({...g,currentDate:addMonths(g.currentDate,1)});
  return g;
}
const near=(x:number,y:number)=>assert.ok(Math.abs(x-y)<1e-6*Math.max(1,Math.abs(x)),x+' ≠ '+y);
const restore=(g:GameState)=>deserializeCampaign(serializeCampaign(g));
const product=(g:GameState,id:string)=>g.exchange!.products.find(p=>p.id==='act/'+id)!;

test('el consumo y los insumos sobreviven sin fábricas y la oferta local sustituye compras',()=>{
  const g=close(start());
  const id='electronica', withFactory=product(g,id);
  const none=structuredClone(g);
  for(const r of Object.values(none.territorialEconomy!.regions)) delete r.activities[id];
  const noFactory=product(settleExchange(none,planExchange(none)),id);
  const b=noFactory.goods!;
  assert.ok(b.output===0 && b.intermediate>0 && b.consumption>0 && b.imported>0);
  assert.equal(noFactory.dependence,1);
  assert.ok(withFactory.goods!.output>0 && withFactory.dependence<noFactory.dependence);
  assert.ok(withFactory.goods!.imported<b.imported);
  const chips=product(g,'semiconductores');
  assert.ok(chips.goods!.imported>0 && chips.goods!.output===0);
  const inputs=new Map(g.exchange!.products.map(p=>[p.id,p]));
  assert.ok(inputAccess('equipos-telecom',inputs).coverage>0);
  inputs.set(chips.id,{...chips,shortage:1});
  assert.equal(inputAccess('equipos-telecom',inputs).coverage,0);
  assert.ok(g.nations[g.playerNationId].technology<ACTIVITY_BY_ID.semiconductores.minTechnology);
});

test('la especialización es gradual, el mercado es finito y cuadran ambos lados del balance',()=>{
  const g=close(start(),2);
  const a=ACTIVITY_BY_ID.electronica;
  let previous=product(g,a.id);
  const initial=previous.goods!.orientation;
  for(let i=0;i<240;i++) {
    const next=exportOrientation(a,previous,1.22,1.1,3,1,.015);
    assert.ok(Math.abs(next-previous.goods!.orientation)<.07);
    previous={...previous,goods:{...previous.goods!,orientation:next}};
  }
  assert.ok(previous.goods!.orientation>initial+.2);
  for(const p of g.exchange!.products) {
    const b=p.goods;
    if(!b) continue;
    near(b.output,b.domestic+b.unsold+b.exported);
    near((b.intermediate+b.consumption)*(1-p.shortage),b.domestic+b.imported);
    assert.ok(b.exported<=b.marketLimit+1e-7 && b.exported<=b.output*b.orientation+1e-7);
  }
  const d=Object.values(g.exchange!.domestic);
  near(count(d.map(x=>x.sent)),count(d.map(x=>x.received)));
});

test('demografía, formación, indicadores sectoriales y descomposición del paro concilian al guardar',()=>{
  const g=close(start(),12), e=g.territorialEconomy!.history, h=g.exchange!.history;
  const before=e.monthly.at(-2)!.national, now=e.monthly.at(-1)!.national;
  const change=laborChanges(g)!;
  assert.equal(change.unemployed,count(now.active)-count(before.active)-count(now.employed)+count(before.employed));
  assert.equal(count(trainWorkers(now.active,3)),count(now.active));
  const f=e.annual.at(-1)!.national.flows;
  assert.equal(f.internalArrivals,f.internalDepartures);
  assert.equal(e.initial.national.population+f.births-f.deaths+f.immigration-f.emigration,now.population);
  const y=h.annual.at(-1)!;
  near(count(Object.values(y.sectors!.exports)),y.goodsOut+y.servicesOut);
  near(count(Object.values(y.sectors!.imports)),y.goodsIn+y.servicesIn);
  near(count(Object.values(y.sectors!.investment)),y.public+y.private+y.foreign);
  near(count(exportChanges(g).map(c=>c.delta)),h.monthly.at(-1)!.goodsOut+h.monthly.at(-1)!.servicesOut-h.monthly.at(-2)!.goodsOut-h.monthly.at(-2)!.servicesOut);
  assert.deepEqual(restore(g).exchange!.history,h);
});

test('frentes territoriales independientes, mano de obra finita y entrega funcional conjunta',()=>{
  const g=start();
  const ids=['ES-ANDALUCIA','ES-GALICIA','ES-EXTREMADURA'];
  const asset={...SPAIN_TRANSPORT.find(a=>a.kind==='autovia')!,id:'ensayo',territory:ids.map(regionId=>({regionId,km:50}))};
  const project:ConstructionProject={id:'ruta',ministry:'transporte',regionId:ids[0],name:'Ensayo',asset,action:'construir',
    approved:g.currentDate,progress:0,cost:1,spent:0,months:12,history:[],delays:[],status:'planificado',workers:[50,80,40],location:asset.points[0]};
  g.construction={sequence:1,projects:[project]};
  const initial=constructionCapacity(g,ids[0]);
  for(const row of Object.values(g.territorialEconomy!.regions[ids[0]].activities)) row.productivity*=1.2;
  const more=constructionCapacity(g,ids[0]);
  assert.ok(more.efficiency>initial.efficiency && count(more.available)<=count(more.staff));
  for(const [key,row] of Object.entries(g.territorialEconomy!.regions[ids[1]].activities)) {
    if(ACTIVITY_BY_ID[key].sector==='construccion') for(const staff of row.staff) staff.fill(0);
  }
  const plan=planConstructionMonth({...g,currentDate:'2027-02-01'});
  assert.equal(new Set(plan.orders.map(o=>o.projectId)).size,2);
  const local=settleFronts(project,plan.allocations[0],{'ruta/ES-ANDALUCIA':1,'ruta/ES-EXTREMADURA':.5});
  assert.equal(local.fronts[1].progress,0);
  assert.ok(local.fronts[0].progress>0 && local.fronts[2].progress>0 && !Number.isFinite(local.remaining));
  const next=close(g), p=next.construction!.projects[0];
  assert.ok(p.progress>0 && p.progress<1 && !p.due);
  near(p.spent,p.cost*p.progress);
  near(p.spent,count(p.fronts!.map(f=>f.spent)));
  assert.ok(!transportNetwork(next.construction!.transport).some(a=>a.id===asset.id));
  assert.deepEqual(restore(next).construction!.projects[0].fronts,JSON.parse(JSON.stringify(p.fronts)));
});

test('cada revisión actualiza el consejo aunque no se envíe otro mensaje y conserva el original',()=>{
  function deficit(g:GameState,ratio:number) {
    const p=g.territorialEconomy!.resources!.history.monthly.at(-1)!.power;
    p.deficit=p.demand*ratio;
    p.served=p.demand-p.deficit;
    return advanceInitiatives(g);
  }
  const first=deficit(close(start()),.12), entry=first.initiatives!.entries.find(i=>i.objective.kind==='power')!;
  const message=first.civic.messages.find(m=>m.id===entry.messageId)!;
  const second=deficit(close(first),.33);
  const current=second.initiatives!.entries.find(i=>i.id===entry.id)!;
  assert.equal(current.messageId,entry.messageId);
  assert.deepEqual(current.facts,entry.facts);
  assert.ok(current.current?.facts.some(f=>f.label==='Déficit eléctrico' && Math.round(f.value)===33));
  assert.deepEqual(second.civic.messages.find(m=>m.id===message.id),message);
  const third=deficit(close(second,6),.48);
  const reviewed=restore(third).initiatives!.entries.find(i=>i.id===entry.id)!;
  assert.ok(reviewed.changes?.length && reviewed.changes.at(-1)!.date===third.currentDate);
  assert.ok(deficit(close(third),0).initiatives!.entries.find(i=>i.id===entry.id)?.closedOn);
});

test('implantaciones simultáneas diferenciadas, con espera y desistimiento motivado',()=>{
  let g=considerEntry(close(start()));
  const studies=()=>Object.values(g.enterprises!.companies).filter(c=>c.establishment && c.status!=='cerrada');
  assert.equal(studies().length,1);
  assert.equal(considerEntry(g),g);
  g=considerEntry(close(g,companyLimits(g).interval));
  assert.equal(studies().length,2);
  assert.notEqual(studies()[0].headquarters.regionId,studies()[1].headquarters.regionId);
  assert.notEqual(studies()[0].activityId,studies()[1].activityId);
  const id=studies()[1].id;
  g.constitution.provisions['libertad-empresa']='prohibida';
  const after=close(g,5).enterprises!.companies[id];
  assert.equal(after.establishment!.stage,'desistida');
  assert.match(after.establishment!.reason!,/privada/);
});

test('la financiación se agota, la pérdida de relevancia conserva la empresa y una insolvencia sí puede cerrarla',()=>{
  const g=start(), c=Object.values(g.enterprises!.companies).find(c=>c.status==='activa')!;
  const figures=companyFigures(g,c);
  let balance=openingBalance(1,0,0);
  assert.ok(creditAvailable(balance,-1,70)>creditAvailable(balance,-1,25));
  for(let m=0;m<18;m++) balance=earn(balance,{...figures,unsold:30},1,1,.25,0).balance;
  assert.ok(balance.debt<=.75 && balance.uncovered!>0 && balance.cash===0);
  const name=c.name, shares=c.shares;
  c.balance.cash=0;
  c.balance.profit=-1;
  for(let i=0;i<20;i++) updateCompanyStatus(g,c);
  assert.equal(c.status,'agregada');
  assert.equal(c.shares,shares);
  c.balance=balance;
  for(let i=0;i<12;i++) updateCompanyStatus(g,c);
  assert.equal(c.status,'cerrada');
  assert.equal(c.name,name);
});

test('el cierre efectivo retira capacidad una sola vez y afecta a los puestos regionales',()=>{
  const g=start();
  const firm=Object.values(g.enterprises!.companies).find(c=>c.activityId==='textil')!;
  firm.balance={...firm.balance,cash:0,debt:firm.balance.assets*1.5};
  firm.badMonths=25;
  const closed=close(g);
  assert.equal(closed.enterprises!.companies[firm.id].status,'cerrada');
  const control=structuredClone(closed);
  const changes=(s:GameState)=>Object.values(s.enterprises!.investment).map(row=>row.textil).filter(Boolean);
  assert.ok(changes(control).some(change=>change.retired!>0));
  for(const change of changes(control)) delete change.retired;
  const production=(s:GameState)=>Object.values(s.territorialEconomy!.regions).map(r=>r.activities.textil).filter(Boolean);
  const after=close(restore(closed));
  const baseline=close(control);
  assert.ok(count(production(after).map(row=>row.capacity))<count(production(baseline).map(row=>row.capacity)));
  assert.ok(count(production(after).map(row=>count(employment(row))))<count(production(baseline).map(row=>count(employment(row)))));
  assert.ok(!changes(after).some(change=>change.retired));
});

test('sucesos informativos y materiales deterministas con enlaces, y una sola repercusión por cambio',()=>{
  const g=close(start(),3);
  assert.ok(Object.values(g.enterprises!.companies).some(c=>c.status==='activa' && c.balance.investment>0 && c.balance.profit>0));
  for(const kind of ['muestra','premio','congreso','expansion','inundacion','oportunidad','empresa'] as const) {
    const x=applyIncident(g,kind)!;
    assert.ok(x,kind);
    assert.deepEqual(applyIncident(g,kind)?.news,x.news);
    assert.ok(x.news.references!.every(r=>newsReferenceLabel(x.state,r)));
    assert.equal(applyIncident(x.state,kind),undefined);
    if(['muestra','premio','congreso','empresa'].includes(kind)) {
      assert.deepEqual(x.state.exchange!.shocks,g.exchange!.shocks);
      assert.equal(x.state.leader,g.leader);
      assert.equal(x.state.territorialEconomy,g.territorialEconomy);
    }
  }
  const changed=setTransportOperation(g,'a5','inactiva');
  assert.equal(changed.civic.pendingRepercussions.length,g.civic.pendingRepercussions.length+1);
  assert.equal(setTransportOperation(changed,'a5','inactiva'),changed);
  assert.ok(changed.newsFeed[0].references?.some(r=>r.id==='a5'));
});

test('un sector nuevo arranca con componentes importados, condicionado al umbral y al suministro',()=>{
  const base=close(start(),2);
  const target='equipos-telecom';
  const region=Object.values(base.territorialEconomy!.regions).filter(r=>r.activities.electronica)
    .sort((a,b)=>count(b.active)-count(a.active))[0];
  const regionId=region.id;
  const home=base.nations[base.playerNationId];
  home.technology=72;
  region.potentials={electronica:4};
  delete region.activities[target];
  assert.ok(region.activities.electronica);
  assert.ok(product(base,'semiconductores').goods!.imported>0);
  const blocked=structuredClone(base);
  product(blocked,'semiconductores').shortage=1;
  const immature=structuredClone(base);
  immature.nations[base.playerNationId].technology=60;
  const invested=(g:GameState)=>close(g).enterprises!.investment[regionId]?.[target]?.capacity??0;
  assert.equal(invested(blocked),0);
  assert.equal(invested(immature),0);
  const financed=close(base);
  assert.ok(financed.enterprises!.investment[regionId]?.[target]?.capacity>0);
  const opened=close(financed);
  assert.ok(opened.territorialEconomy!.regions[regionId].activities[target]?.capacity>0);
  assert.equal(product(opened,'semiconductores').goods!.output,0);
});

test('la inversión empresarial comparte el cupo material sin prioridad por orden del diccionario regional',()=>{
  const g=close(start(),3);
  const plan=planBusinessMonth({...g,currentDate:addMonths(g.currentDate,1)},new Map());
  assert.ok(new Set(plan.orders.map(o=>o.regionId)).size>1);
  assert.equal(new Set(plan.orders.map(o=>o.projectId)).size,1);
  assert.ok(plan.orders.every(o=>o.electricity>0));
  const reverse=structuredClone(g);
  reverse.territorialEconomy!.regions=Object.fromEntries(Object.entries(reverse.territorialEconomy!.regions).reverse());
  const other=planBusinessMonth({...reverse,currentDate:addMonths(g.currentDate,1)},new Map());
  const byRegion=(a:typeof plan)=>Object.fromEntries(a.orders.map(o=>[o.regionId,o.electricity]));
  assert.deepEqual(byRegion(plan),byRegion(other));
});

test('un último pago financiado se ejecuta entero con recursos disponibles y sin doble reserva',()=>{
  let g=considerEntry(close(start()));
  const c=Object.values(g.enterprises!.companies).find(c=>c.establishment)!;
  const p=c.establishment!;
  p.stage='ejecución';
  p.spent=p.budget-.002;
  g.nations[g.playerNationId].stability=68;
  const original=p.budget;
  const plan=planBusinessMonth({...g,currentDate:addMonths(g.currentDate,1)},new Map());
  const payments=plan.investments.filter(i=>i.companyId===c.id);
  assert.equal(payments.length,1);
  assert.ok(payments[0].finishing);
  near(payments[0].budget,.002);
  g=close(g);
  const completed=g.enterprises!.companies[c.id].establishment!;
  near(completed.spent,original);
  near(completed.received,.002);
  assert.equal(completed.stage,'apertura');
});

test('la última plaza compite con estudios viables y las revisiones espaciadas conservan el tejido',()=>{
  const g=close(start(),4);
  const cell=g.enterprises!.cells[ES.cataluna].biotecnologia;
  cell.balance={...cell.balance,profit:.11,cash:.35,investment:.06};
  cell.growthMonths=11;
  const firms=g.enterprises!.companies;
  const initial=Object.keys(firms).length;
  const cap=companyLimits(g).active;
  const sample=Object.values(firms).find(c=>c.origin==='referencia' && c.activityId!=='biotecnologia')!;
  const sizeAfterReview=(game:GameState)=>Object.keys(promoteBusinesses(structuredClone(game)).enterprises!.companies).length;
  assert.equal(sizeAfterReview(g),initial+1);
  for(let i=initial;i<cap-1;i++) {
    const id='prueba-'+i;
    firms[id]={...sample,id,name:id,shares:{},facilityIds:[]};
  }
  near(capacityForCompanies(g).freeShare,1/cap);
  const until=Array.from({length:60},(_,i)=>({...g,currentDate:addMonths(g.currentDate,i)}));
  const delayed=until.find(x=>sizeAfterReview(x)===cap-1)!;
  assert.ok(delayed);
  assert.equal(sizeAfterReview(delayed),cap-1);
  assert.ok(until.some(x=>sizeAfterReview(x)===cap));
  const admitted=considerEntry(structuredClone(delayed));
  assert.equal(Object.keys(admitted.enterprises!.companies).length,cap);
  assert.equal(capacityForCompanies(admitted).freeShare,0);
  assert.equal(sizeAfterReview(admitted),cap);
});

test('una filial solvente puede autofinanciarse durante una crisis local, sin eludir una ruptura comercial',()=>{
  let g=considerEntry(close(start()));
  const candidate=Object.values(g.enterprises!.companies).find(c=>c.establishment)!;
  g.nations[g.playerNationId].stability=30;
  assert.match(investmentObstacle(g,candidate)!,/receptor/);
  candidate.establishment!.opened=g.currentDate;
  candidate.establishment!.stage='operativa';
  candidate.balance={...openingBalance(1,.15,.25),profit:.01};
  assert.equal(investmentObstacle(g,candidate),undefined);
  candidate.balance.profit=-.01;
  assert.match(investmentObstacle(g,candidate)!,/liquidez/);
  candidate.balance.profit=.01;
  g.exchange!.abroad[candidate.originNationId!].relation=0;
  assert.match(investmentObstacle(g,candidate)!,/comercial/);
});
