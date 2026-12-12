// Isolate monthly economic closures, with no electoral or daily news effects.
// node --import tsx scripts/compare-exchange.mjs [seed] [control ...]
import assert from 'node:assert/strict';
import { addMonths } from '../src/game/calendar.ts';
import { advanceEconomyAndConstruction } from '../src/game/construction.ts';
import { constructionCapacity } from '../src/game/constructionWork.ts';
import { latestEconomy, unemploymentRate } from '../src/game/economy/accounts.ts';
import { startExchange } from '../src/game/exchange/world.ts';
import { rankedMarkets } from '../src/game/exchange/pricing.ts';
import { SPAIN_TRANSPORT } from '../src/game/transportInfrastructure.ts';
import { createInitialGameState } from '../src/game/worldData.ts';

const seed=Number(process.argv[2]??42);
const sum=list=>list.reduce((a,b)=>a+b,0);
const names=['abierta','restricciones','tecnologia','infraestructuras'];
for(const name of process.argv.length>3 ? process.argv.slice(3) : names) {
  assert.ok(names.includes(name));
  let g=startExchange(createInitialGameState('playing',seed));
  const home=g.nations[g.playerNationId];
  const e=g.territorialEconomy;
  const partners=rankedMarkets(g,'industria').slice(0,6);
  if(name==='restricciones') for(const partner of partners) {
    // Test fixture, outside the UI. No claim that all six decisions would be admissible.
    g.exchange.agreements.push({kind:'embargo',partner,product:'*',id:'control-'+partner,announced:g.currentDate,
      effective:g.currentDate,end:'2050-01-01',accepted:true,joint:false,reason:'Ensayo de acceso restringido'});
  }
  if(name==='tecnologia') {
    home.technology=94;
    e.appliedPolicies={...e.appliedPolicies,investigacion:6,'ayuda-industrial':5,becas:3};
  }
  if(name==='infraestructuras') {
    // A stress order book, using the same payroll, budget and deliveries as ordinary construction.
    const roads=SPAIN_TRANSPORT.filter(r=>r.kind==='autovia' && r.level<5).slice(0,12);
    const projects=roads.map(asset=>({id:'ensayo-'+asset.id,asset,name:asset.name,regionId:asset.points[0].regionId,
      location:asset.points[0],ministry:'transporte',action:'modernizar',status:'planificado',progress:0,spent:0,
      approved:g.currentDate,cost:8,workers:[3800,7600,1900],months:180,delays:[],history:[]}));
    assert.ok(projects.length>1);
    g.construction={...g.construction,sequence:projects.length,projects};
  }
  let fdi=0, paid=0;
  for(let m=1;m<=240;m++) {
    g=advanceEconomyAndConstruction({...g,currentDate:addMonths(g.currentDate,1)});
    const market=g.exchange, price=g.territorialEconomy.priceIndex, h=market.history.monthly.at(-1);
    fdi+=h.foreign/price;
    paid+=h.works/price;
    if(![12,60,120,240].includes(m)) continue;
    const n=latestEconomy(g.territorialEconomy).national, a=market.history.annual.at(-1);
    const capacities=Object.keys(g.territorialEconomy.regions).map(id=>constructionCapacity(g,id));
    const total=key=>sum(market.products.filter(p=>p.sector===key && p.goods).map(p=>p.goods.output));
    const oriented=key=>sum(market.products.filter(p=>p.sector===key && p.goods).map(p=>p.goods.output*p.goods.orientation))/Math.max(.0001,total(key));
    assert.equal(a.months,12);
    const record={seed,name,year:m/12,pib:n.realGdp,unemployment:unemploymentRate(n),employment:sum(n.employed),
      industry:n.sectors.industria.realValueAdded,tech:n.sectors.tecnologia.realValueAdded,builders:n.sectors.construccion.employed,
      crews:sum(capacities.map(c=>sum(c.available))),effective:sum(capacities.map(c=>sum(c.available)*c.efficiency)),
      exports:(a.goodsOut+a.servicesOut)/price,imports:(a.goodsIn+a.servicesIn)/price,techExports:a.sectors.exports.tecnologia/price,
      industryExports:a.sectors.exports.industria/price,orientation:oriented('tecnologia'),industrialOrientation:oriented('industria'),
      fdi,paid,investors:Object.values(g.enterprises.companies).filter(c=>c.establishment?.opened).length};
    assert.ok(Object.entries(record).every(([k,v])=>k==='name'||Number.isFinite(v)));
    console.log(JSON.stringify(record));
  }
}
