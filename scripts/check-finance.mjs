// node --import tsx scripts/check-finance.mjs [42 731] · MANDATE_YEARS, MANDATE_SCENARIOS
import assert from 'node:assert/strict';
import { simulateSingleDayStep } from '../src/game/simulation.ts';
import { createInitialGameState } from '../src/game/worldData.ts';
import { proposeConstruction } from '../src/game/construction.ts';
import { latestEconomy } from '../src/game/economy/accounts.ts';
import { saveCampaign, loadCampaign } from '../src/utils/storage.ts';
import { castPlenaryVote, acknowledgeVote } from '../src/game/legislation.ts';
import { configureCredit, executeDebt } from '../src/game/finance/debt.ts';
import { setFunding } from '../src/game/finance/spending.ts';
import { householdAccounts } from '../src/game/finance/taxes.ts';
import { post, total } from '../src/game/finance/ledger.ts';
import { MINISTRIES } from '../src/game/ministries.ts';

const scenarios=['base','iva10','iva30','sociedades40','sociedades12','refuerzo','recorte','deuda','inversion','crisis'];
const selected=process.env.MANDATE_SCENARIOS?.split(',') ?? scenarios;
const horizon=Number(process.env.MANDATE_YEARS??5);
const seeds=process.argv.slice(2).map(Number);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,String(a)+' ≠ '+String(b));

function setup(seed,scenario) {
  let s=createInitialGameState('playing',seed);
  // Controlled initial law, not a bypass exposed to campaigns.
  const tax=/^(iva|sociedades)(\d+)$/.exec(scenario);
  if(tax) s.civic.enacted[tax[1]]={lawId:tax[1],amended:false,value:Number(tax[2])};
  if(['refuerzo','recorte'].includes(scenario))
    for(const {id} of MINISTRIES) s=setFunding(s,id,scenario==='refuerzo'?145:60);
  if(scenario==='crisis') s=configureCredit(post(s,[{kind:'adquisición',item:'Activo de prueba',amount:s.finance.current.cash}]),false,0);
  return s;
}

for(const seed of seeds.length?seeds:[42,731]) for(const scenario of selected) {
  const values=new Map();
  globalThis.window={localStorage:{getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)}};
  let s=setup(seed,scenario), month=0,consumption=0,maxLate=0;
  let priorDebt=s.finance.current.debt,priorCash=s.finance.current.opening;
  const start=performance.now();
  for(let day=0;day<horizon*366;day++) {
    if(s.civic.plenary.queue.length) s=castPlenaryVote(s,s.civic.plenary.queue[0]);
    if(s.civic.plenary.result) s=acknowledgeVote(s,s.civic.plenary.result.id);
    if(s.currentDate.endsWith('-01')) {
      if(scenario==='inversion' && month%2===0) s=proposeConstruction(s,{kind:'fotovoltaica',capacity:200,
        regionId:'ES-ANDALUCIA',location:{lon:-5.7+month*.01,lat:37.4}});
      if(scenario==='deuda' && month<18) s=executeDebt(s,{kind:'emisión',amount:35,creditor:'exterior'});
    }
    s=simulateSingleDayStep(s,480).nextState;
    if(!s.currentDate.endsWith('-01')) continue;
    month++;
    const p=s.finance.monthly.at(-1),nation=s.nations[s.playerNationId];
    near(p.opening,priorCash);
    near(p.cash,p.opening+p.receipts-p.payments);
    near(p.debt,priorDebt+p.issued-p.repaid);
    near(p.balance,p.income-p.expense);
    priorCash=p.cash;
    priorDebt=p.debt;
    near(p.expense,total(p.ministries));
    near(p.income,total(p.sources));
    near(p.cash,nation.treasury);
    near(nation.debtRatio,p.debt*100/p.nominal);
    assert.ok(p.cash>=0 && p.debt>=0 && s.finance.debts.every(d=>d.principal>=0));
    consumption+=householdAccounts(s).households;
    maxLate=Math.max(maxLate,p.arrears+p.overdue);
    if(month%12) continue;
    const years=month/12;
    if([1,5,10,20,30,horizon].includes(years)){
      const n=latestEconomy(s.territorialEconomy).national,h=s.exchange.history.annual.at(-1);
      const f=s.finance.annual.at(-1),b=s.enterprises.history.annual.at(-1);
      const before=performance.now();
      saveCampaign(s);
      const ms=performance.now()-before;
      const reading=performance.now();
      const copy=loadCampaign();
      const loadMs=performance.now()-reading;
      assert.equal(copy?.currentDate,s.currentDate);
      assert.deepEqual(copy.finance,JSON.parse(JSON.stringify(s.finance)));
      near(f.cash,f.opening+f.receipts-f.payments);
      const results={seed,scenario,years,real:n.realGdp,nominal:n.nominalGdp,income:f.income,taxes:f.taxes,expense:f.expense,
        consumption,prices:s.territorialEconomy.priceIndex,ipc:nation.inflation,jobs:n.employed.reduce((a,b)=>a+b)/1e6,
        profit:b.profit,margin:100*b.profit/Math.max(.000001,b.revenue),investment:h.private+h.public+h.foreign,works:h.works,tourism:h.spending,cash:f.cash,balance:f.balance,
        debt:f.debt,ratio:nation.debtRatio,interest:f.interest,late:f.arrears+f.overdue,maxLate,confidence:s.finance.confidence,
        popularity:s.leader.popularity,stability:nation.stability,bytes:Buffer.byteLength([...values.values()][0]),
        saveMs:ms,loadMs,seconds:(performance.now()-start)/1000};
      for(const [k,v] of Object.entries(results)) if(k!=='scenario') assert.ok(Number.isFinite(v),k);
      console.log(JSON.stringify(results,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v));
    }
    consumption=0;
    if(years===horizon) break;
  }
  assert.equal(month,horizon*12);
}
