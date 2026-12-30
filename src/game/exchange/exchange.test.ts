import assert from 'node:assert/strict';
import test from 'node:test';
import { serializeCampaign, deserializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction } from '../construction';
import { count, employment } from '../economy/labor';
import { considerEntry } from '../enterprises/foreign';
import { promoteBusinesses, returnCompanyBalance } from '../enterprises/lifecycle';
import { businessTerritory, companyDirector, companyFigures, featuredCompanies } from '../enterprises/queries';
import { BUSINESS_RULES } from '../enterprises/rules';
import { advanceInitiatives, updateInitiative } from '../initiatives';
import { eventReferences, newsReferenceLabel } from '../news';
import { resolveRepercussions } from '../repercussions';
import { latestResources } from '../resources/history';
import { resolveResourceProfile, validResourceEconomy } from '../resources/model';
import { ES } from '../resources/spainPower';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { applyIncident } from './events';
import { union } from './profiles';
import { activeAgreement, cancelPolicy, evaluatePolicy, proposePolicy } from './policy';
import { periodDays } from './tourism';
import { planExchange, settleExchange, tradeValue } from './trade';
import { evolveWorld, startExchange } from './world';

const start=(seed=42)=>createInitialGameState('playing',seed);
function close(g:GameState,months=1) {
  while(months-->0) g=advanceEconomyAndConstruction({...g,currentDate:addMonths(g.currentDate,1)});
  return g;
}
const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6*Math.max(1,Math.abs(a)),a+' ≠ '+b);
const gas=(g:GameState)=>g.exchange!.products.find(x=>x.id==='gas')!;
const restored=(g:GameState)=>deserializeCampaign(serializeCampaign(g));
const companies=(g:GameState)=>Object.values(g.enterprises!.companies);
const investor=(g:GameState)=>companies(g).find(c=>c.establishment)!;

test('el mundo agregado excluye al jugador por identidad, cambia por semilla y responde a crisis',()=>{
  const g=start();
  const next=evolveWorld(g);
  assert.equal(next.nations[g.playerNationId],g.nations[g.playerNationId]);
  assert.equal(next.exchange!.abroad[g.playerNationId],undefined);
  assert.equal(Object.keys(next.exchange!.abroad).length,Object.keys(g.nations).length-1);
  assert.notEqual(next.nations['250'].gdp,g.nations['250'].gdp);
  assert.notDeepEqual(next.exchange!.abroad['250'].capacity,next.exchange!.abroad['840'].capacity);
  assert.notEqual(next.nations['250'].gdp,evolveWorld(start(52)).nations['250'].gdp);
  const alt=startExchange({...g,exchange:undefined,playerNationId:'250'});
  assert.ok(alt.exchange!.abroad[g.playerNationId] && !alt.exchange!.abroad['250']);
  const incident=applyIncident(g,'crisis','250')!;
  assert.ok(evolveWorld(incident.state).nations['250'].gdp<next.nations['250'].gdp);
  assert.equal(incident.news.scope,'mundial');
});

test('los intercambios cuadran con los balances materiales y el flujo interior se registra una sola vez',()=>{
  const g=close(start()),m=g.exchange!,month=m.history.monthly[0];
  const r=latestResources(g.territorialEconomy!.resources!);
  near(month.internal,Object.values(m.domestic).reduce((s,c)=>s+c.received,0));
  assert.ok(month.internal>0);
  for(const [id,d] of Object.entries(m.domestic)) {
    near(d.sent,Object.values(d.destinations).reduce((s,n)=>s+n,0));
    near(d.received,Object.values(m.domestic).reduce((s,x)=>s+(x.destinations[id]??0),0));
    assert.equal(d.destinations[id],undefined);
  }
  for(const p of m.products.filter(p=>p.unit)) {
    const b=p.id==='electricidad'?r.power:r.materials[p.id as keyof typeof r.materials];
    assert.ok(b);
    near(p.partners.reduce((s,f)=>s+f.bought!,0),b.imports);
    near(p.partners.reduce((s,f)=>s+f.sold!,0),b.exports);
    near(tradeValue(p,'imports'),b.importCost*1.08/1e9);
    near(tradeValue(p,'exports'),b.exportRevenue*1.08/1e9);
    assert.ok(p.dependence<=1.00001 && p.concentration<=1.00001);
  }
  assert.ok(m.products.some(p=>p.sector==='tecnologia' && tradeValue(p,'exports')>0));
  assert.equal(close(g,11).exchange!.history.annual[0].months,12);
});

test('interrupción, sustitución gradual, límites y precios sin compras imposibles',()=>{
  const g=close(start());
  const outage=applyIncident(g,'interrupcion','012')!.state;
  const first=close(outage), later=close(first,2);
  assert.ok(gas(g).partners.find(f=>f.partner==='012')!.bought!>0);
  assert.equal(gas(first).partners.find(f=>f.partner==='012')?.bought??0,0);
  assert.ok(gas(first).shortage>gas(close(g)).shortage);
  assert.ok(gas(first).backup>0 && gas(later).backup>gas(first).backup);
  assert.ok(gas(first).landed>gas(close(g)).landed);
  const shock=outage.exchange!.shocks[0];
  const all=structuredClone(g);
  all.exchange!.shocks=gas(g).partners.map(p=>({...shock,target:p.partner}));
  const stopped=gas(close(all));
  near(tradeValue(stopped,'imports'),0);
  assert.ok(stopped.shortage>.2);
});

test('propuestas, autoridad, espera europea, rechazo, arancel e ingreso fiscal único',()=>{
  const g=close(start()), partner='012';
  const request={kind:'arancel',product:'gas',rate:10,partner} as const;
  const proposal=proposePolicy(g,request),a=proposal.exchange!.agreements.find(deal=>deal.kind==='arancel'&&deal.partner===partner)!;
  assert.ok(a.joint && a.accepted && !activeAgreement(a,g.currentDate));
  assert.equal(proposePolicy(proposal,request),proposal);
  assert.ok(proposal.newsFeed.some(n=>n.references?.some(r=>r.kind==='nation'&&r.id===partner)));
  assert.ok(proposal.civic.pendingRepercussions.length>g.civic.pendingRepercussions.length);
  // The reference duty applies until the bilateral agreement enters into force.
  const before=gas(close(proposal));
  const affected=before.partners.filter(p=>!union.has(p.partner));
  near(before.tariff,affected.reduce((n,p)=>n+p.imports*3/103,0));
  const beforeFirstPeriod=close(proposal,3);
  assert.ok(activeAgreement(a,beforeFirstPeriod.currentDate));
  near(gas(beforeFirstPeriod).tariff,gas(beforeFirstPeriod).partners.filter(p=>!union.has(p.partner)).reduce((n,p)=>n+p.imports*3/103,0));
  const current=close(beforeFirstPeriod);
  const bilateral=gas(current);
  assert.ok(bilateral.tariff>0);
  near(bilateral.tariff,bilateral.partners.filter(p=>!union.has(p.partner))
    .reduce((n,p)=>n+p.imports*(p.partner===partner ? 10/110 : 3/103),0));
  const plan=planExchange(current);
  const settled=settleExchange(current,plan);
  const bill=settled.exchange!.products.reduce((s,p)=>s+p.tariff,0);
  near(settled.nations[g.playerNationId].treasury-current.nations[g.playerNationId].treasury,bill);
  assert.ok(bill>0);
  const cancelled=gas(close(cancelPolicy(current,a.id)));
  near(cancelled.tariff,cancelled.partners.filter(p=>!union.has(p.partner)).reduce((n,p)=>n+p.imports*3/103,0));
  const zero=structuredClone(current);
  zero.civic.enacted.arancel={lawId:'arancel',amended:false,value:0,taxAction:'modificar'};
  const withoutDuty=close(zero);
  assert.ok(activeAgreement(withoutDuty.exchange!.agreements.find(deal=>deal.id===a.id)!,withoutDuty.currentDate));
  assert.ok(withoutDuty.exchange!.products.every(p=>p.tariff===0));
  assert.equal(evaluatePolicy(zero,{...request,partner:'840'}).error,'El arancel está suprimido.');
  assert.ok(evaluatePolicy(g,{...request,partner:'250'}).error);
  const denied=structuredClone(g);
  denied.constitution.provisions['poder-legislativo']='ejecutivo';
  assert.ok(evaluatePolicy(denied,request).error);
  assert.ok(proposePolicy(g,{kind:'comercial',product:'*',partner:'840'}).exchange!.agreements.find(deal=>deal.kind==='comercial'&&deal.partner==='840')?.accepted);
  const outage=applyIncident(g,'interrupcion',partner)!.state;
  assert.equal(proposePolicy(outage,{kind:'suministro',product:'gas',partner}).exchange!.agreements.find(deal=>deal.kind==='suministro'&&deal.partner===partner)?.accepted,false);
  const hostile=structuredClone(g);
  hostile.exchange!.abroad[partner].relation=20;
  const embargo=close(proposePolicy(hostile,{kind:'embargo',product:'gas',partner}),4);
  assert.ok(!gas(embargo).partners.some(f=>f.partner===partner));
});

test('el arancel genera una sola reacción diferida y opiniones distintas tras la recarga',()=>{
  const before=close(start());
  const proposal=proposePolicy(before,{kind:'arancel',product:'gas',rate:10,partner:'012'});
  const {id,partner}=proposal.exchange!.agreements.find(deal=>deal.kind==='arancel'&&deal.partner==='012')!;
  assert.equal(proposal.leader.popularity,before.leader.popularity);
  assert.ok(proposal.exchange!.abroad[partner].relation<before.exchange!.abroad[partner].relation);
  const due=proposal.civic.pendingRepercussions.find(r=>r.id===id)!;
  assert.ok(due.relationships?.length);
  const resolve=(state:GameState)=>resolveRepercussions({...restored(state),currentDate:due.date,minutesOfDay:due.minute}).state;
  const after=resolve(proposal);
  const control=resolve(before);
  assert.ok(after.leader.popularity<control.leader.popularity);
  const opinion=(key:string)=>after.civic.organizations[key].modifiers!.find(m=>m.id===id)!.value;
  assert.ok(opinion('consumidores')<0 && opinion('empresas')>0);
  const leader=after.civic.contacts.find(c=>c.id===due.relationships![0].personId)!;
  assert.equal(leader.modifiers.filter(m=>m.id==='reaccion-'+id).length,1);
  const [news]=after.newsFeed.filter(n=>n.id===id);
  assert.equal(news.reaction?.popularityChange,after.civic.recentRepercussions.find(r=>r.id===id)?.delta);
  const refs=eventReferences(news);
  assert.ok(refs.every(ref=>newsReferenceLabel(after,ref)));
  assert.equal(refs.filter(ref=>ref.kind==='nation'&&ref.id===partner).length,1);
  const again=resolve(after);
  assert.equal(again.leader.popularity,after.leader.popularity);
  assert.equal(again.civic.recentRepercussions.filter(r=>r.id===id).length,1);
  assert.equal(again.newsFeed.filter(n=>n.id===id).length,1);
});

test('viajes, gasto, noches, consumo y capacidad estacional sin duplicar servicios',()=>{
  const g=close(start()),m=g.exchange!,tourism=m.tourism!,p=m.history.monthly[0];
  const travel=m.products.find(x=>x.id==='viajes')!;
  assert.equal(m.products.filter(x=>x.id==='viajes').length,1);
  near(tradeValue(travel,'imports'),p.outgoing);
  near(tradeValue(travel,'exports'),p.foreignSpend);
  near(Object.values(tourism.sources).reduce((a,b)=>a+b),p.international);
  assert.ok(p.spending>p.foreignSpend && p.nights>p.domestic+p.international);
  assert.ok(Object.values(tourism.regions).some(t=>t.saturation>0));
  for(const r of Object.values(tourism.regions)) {
    assert.ok(r.nights<=r.beds*periodDays(g.currentDate));
    near(r.occupancy,r.nights/Math.max(1,r.beds*periodDays(g.currentDate)));
  }
  const summer=close(g,6).exchange!.tourism!;
  assert.ok(summer.regions[ES.baleares].season>tourism.regions[ES.baleares].season);
  assert.ok(summer.regions[ES.canarias].season<tourism.regions[ES.canarias].season);
  const plan=planExchange(g);
  assert.ok(plan.extra.some(d=>d.inputs.agua!>0 && d.electricity>0));
  assert.notEqual(plan.context.signals[ES.baleares].alojamiento.demand,0);
  const boom=close(applyIncident(g,'hallazgo',ES.aragon)!.state,5);
  const control=close(g,5);
  assert.ok(boom.exchange!.tourism!.regions[ES.aragon].appeal>control.exchange!.tourism!.regions[ES.aragon].appeal);
  assert.ok(boom.exchange!.tourism!.regions[ES.aragon].international>control.exchange!.tourism!.regions[ES.aragon].international);
});

test('varias empresas comparten la misma actividad sin crear saldos ni puestos adicionales',()=>{
  let state=close(start(),4);
  const id='biotecnologia',region=ES.cataluna;
  for(let i=0;i<2;i++) {
    const cell=state.enterprises!.cells[region][id];
    cell.balance={...cell.balance,profit:.11,cash:.35,investment:.06};
    cell.growthMonths=BUSINESS_RULES.emergence.months+1;
    const before=businessTerritory(state);
    state=promoteBusinesses(state);
    const after=businessTerritory(state);
    for(const k of ['employment','capacity','profit','assets','debt','cash','investment','revenue','valueAdded'] as const) near(before[k],after[k]);
    if(i===0) state={...state,currentDate:addMonths(state.currentDate,BUSINESS_RULES.promotionInterval)};
  }
  const firms=companies(state).filter(c=>c.activityId===id && c.shares[region]);
  assert.equal(firms.length,2);
  const row=state.territorialEconomy!.regions[region].activities[id];
  assert.ok(firms.reduce((s,c)=>s+c.shares[region],0)<=1);
  assert.ok(firms.reduce((s,c)=>s+companyFigures(state,c).employment,0)<=count(employment(row)));
  const before=businessTerritory(state);
  firms[0].status='cerrada';
  const after=businessTerritory(returnCompanyBalance(state,firms[0]));
  for(const k of ['employment','capacity','profit','assets','debt','cash','investment','revenue'] as const) near(before[k],after[k]);
});

test('la financiación exterior pasa del estudio privado a la obra, empleo y retirada',()=>{
  let g=considerEntry(close(start()));
  const c=investor(g), director=companyDirector(g,c)!;
  assert.ok(director.nameParts && director.nationId===c.originNationId && director.nationId!==g.playerNationId);
  assert.ok(!featuredCompanies(g).includes(c));
  assert.ok(!g.newsFeed.some(n=>n.headline.includes(c.name)));
  const privateLedger=advanceInitiatives(g);
  const advice=privateLedger.initiatives!.entries.find(i=>i.actor.personId===director.id);
  assert.ok(advice && advice.references.some(r=>r.id===c.id));
  const declined=updateInitiative(privateLedger,advice.id,'rechazada');
  assert.equal(declined.newsFeed,privateLedger.newsFeed);
  assert.ok(companyDirector(declined,c)!.modifiers.some(m=>m.id==='respuesta-'+advice.id));
  const prohibited=structuredClone(g);
  prohibited.constitution.provisions['libertad-empresa']='prohibida';
  assert.equal(investor(close(prohibited,5)).establishment!.stage,'desistida');
  assert.equal(investor(close(prohibited,5)).establishment!.spent,0);
  let paid=0;
  for(let i=0;i<20&&!investor(g).establishment!.opened;i++) {
    g=close(g);
    const project=investor(g).establishment!,capital=g.exchange!.investment!;
    paid+=capital.origins[c.originNationId!]??0;
    near(Object.values(capital.sectors).reduce((a,b)=>a+b),capital.public+capital.private+capital.foreign);
    near(capital.received,capital.foreign);
    if(!project.opened) assert.equal(companyFigures(g,investor(g)).employment,0);
    if(i===5) {g=restored(g);assert.equal(investor(g).name,c.name);assert.equal(companyDirector(g,investor(g))!.id,director.id)}
  }
  const live=investor(g);
  assert.ok(live.establishment!.opened && companyFigures(g,live).employment>0);
  near(live.establishment!.spent,paid);
  assert.equal(companyDirector(g,live)?.residenceId,g.playerNationId);
  assert.ok(featuredCompanies(g).includes(live));
  assert.ok(g.newsFeed.some(n=>n.references?.some(r=>r.id===live.id)));
  g.exchange!.abroad[c.originNationId!].relation=0;
  const out=close(g,7);
  assert.equal(investor(out).establishment!.stage,'deslocalizada');
  assert.equal(companyFigures(out,investor(out)).capacity,0);
});

test('hallazgos, incidentes y personalidades tienen referencias válidas y persisten',()=>{
  const g=start();
  for(const kind of ['reservas','yacimiento','llegada','averia','puerto','hallazgo','sequia','cosecha','avance','inversion'] as const) {
    const x=applyIncident(g,kind)!;
    assert.ok(x,kind);
    assert.deepEqual(applyIncident(g,kind)?.news,x.news);
    assert.equal(applyIncident(x.state,kind),undefined);
    assert.ok(x.news.references!.every(r=>newsReferenceLabel(x.state,r)));
    const copy=restored(x.state), resources=copy.territorialEconomy!.resources!;
    assert.ok(validResourceEconomy(resources,copy.playerNationId,copy.currentDate));
    if(kind==='yacimiento') {
      const id=x.news.id;
      assert.ok(resources.reserves[id]>0 && resolveResourceProfile(resources)!.deposits[id].location);
      assert.ok(!Object.values(resolveResourceProfile(resources)!.facilities).some(f=>f.kind==='extraction' && f.depositId===id));
    }
    if(kind==='llegada') {
      const person=copy.civic.contacts.find(p=>p.id===x.news.id)!;
      assert.ok(person.nameParts && person.nationId!==copy.playerNationId && person.residenceId===copy.playerNationId);
    }
  }
  assert.equal(applyIncident(g,'puerto',ES.madrid),undefined);
});

test('el reloj diario, el acelerado y la recarga conservan los mismos flujos',()=>{
  const normal=advanceRealTimeMinutes(start(),90*1440).nextState;
  let fast=start();
  while(fast.currentDate<normal.currentDate) {
    const target=addMonths(fast.currentDate,1);
    while(fast.currentDate<target) fast=advanceFastForwardTick(fast,target,'month').nextState;
    fast=restored(fast);
  }
  assert.deepEqual(fast.exchange,JSON.parse(JSON.stringify(normal.exchange)));
  assert.deepEqual(fast.enterprises,JSON.parse(JSON.stringify(normal.enterprises)));
  assert.deepEqual(fast.finance,JSON.parse(JSON.stringify(normal.finance)));
  assert.deepEqual(fast.exterior,JSON.parse(JSON.stringify(normal.exterior)));
  assert.equal(fast.nations[fast.playerNationId].treasury,normal.nations[normal.playerNationId].treasury);
});
