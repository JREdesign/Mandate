import { recordMonth, retainAnnual, yearInDate } from '../statisticalHistory';
import { ECONOMIC_SECTORS } from '../economy/types';
import { periodDays } from './tourism';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { corruptionIndex } from '../integrity';
import { activityForSite } from '../resources/technologies';
import type { GameState } from '../types';
import type { Capital, Period } from './types';
import { sectors, worldGrowth } from './world';

export const emptyCapital = (): Capital=>({public:0,private:0,foreign:0,received:0,returned:0,regions:{},sectors:sectors(),origins:{}});

export function bookCapital(c:Capital|undefined, region:string, activity:string, value:number, publicPart:number, origin?:string) {
  if(!c || value<=0) return;
  c.regions[region] = (c.regions[region]??0)+value;
  c.sectors[ACTIVITY_BY_ID[activity]?.sector??'construccion'] += value;
  if(origin) {
    c.foreign += value;
    c.received += value;
    c.origins[origin] = (c.origins[origin]??0)+value;
  } else {
    c.public += value*publicPart;
    c.private += value*(1-publicPart);
  }
}

const flows = ['months','goodsIn','goodsOut','servicesIn','servicesOut','internal','tariffs','domestic','international','nights',
  'bedNights','spending','foreignSpend','outgoing','public','private','foreign','received','returned','works'] as const;

export function recordExchange(state:GameState, before:GameState): GameState {
  const market = state.exchange!, {history,tourism} = market, capital = market.investment!;
  const date = state.currentDate;
  const satisfaction = Object.values(state.civic.satisfaction);
  const row:Period = {date,months:1,goodsIn:0,goodsOut:0,servicesIn:0,servicesOut:0,internal:0,tariffs:0,domestic:0,
    international:0,nights:0,bedNights:0,spending:0,foreignSpend:0,outgoing:tourism?.outgoing??0,public:0,private:0,foreign:0,
    received:capital.received,returned:capital.returned,works:0,open:0,finished:0,corruption:corruptionIndex(state.civic),
    approval:state.leader.popularity,satisfaction:satisfaction.reduce((s,n)=>s+n,0)/satisfaction.length,
    inflation:state.nations[state.playerNationId].inflation,worldGrowth:worldGrowth(state)};
  const previous = new Map(before.construction?.projects.map(p=>[p.id,p.spent]));
  for(const p of state.construction?.projects??[]) {
    const spent = Math.max(0,p.spent-(previous.get(p.id)??0));
    if(p.fronts?.length && spent>0) {
      const prior=before.construction?.projects.find(old=>old.id===p.id);
      for(const f of p.fronts) {
        const paid=prior?.fronts?.find(x=>x.regionId===f.regionId)?.spent??(prior?.spent??0)*f.share;
        bookCapital(capital,f.regionId,p.ministry==='industria'?activityForSite(p.site):'',f.spent-paid,p.sponsorCompanyId?0:1);
      }
    } else bookCapital(capital,p.regionId,p.ministry==='industria'?activityForSite(p.site):'',spent,p.sponsorCompanyId?0:1);
    row.works += spent;
    if(p.status==='finalizado') row.finished++;
    else if(p.status==='en construcción'||p.status==='ralentizado') row.open++;
  }
  const bySector={investment:{...capital.sectors},imports:sectors(),exports:sectors()};
  row.sectors=bySector;
  row.public=capital.public;
  row.private=capital.private;
  row.foreign=capital.foreign;
  for(const r of Object.values(market.domestic)) row.internal += r.sent;
  for(const p of market.products) {
    row.tariffs+=p.tariff;
    for(const f of p.partners) {
      bySector.imports[p.sector]+=f.imports;
      bySector.exports[p.sector]+=f.exports;
      row[p.service?'servicesIn':'goodsIn'] += f.imports;
      row[p.service?'servicesOut':'goodsOut'] += f.exports;
    }
  }
  for(const t of Object.values(tourism?.regions??{})) {
    row.domestic+=t.domestic;
    row.international+=t.international;
    row.spending+=t.domesticSpend+t.foreignSpend;
    row.foreignSpend+=t.foreignSpend;
    row.nights+=t.nights;
    row.bedNights+=t.beds*periodDays(date);
  }
  const total = {...row};
  if(history.year) for(const key of flows) total[key]+=history.year[key];
  // A legacy partial year has no reliable breakdown. Do not backfill it.
  if(history.year) {
    if(!history.year.sectors) delete total.sectors;
    else {
      total.sectors={investment:sectors(),imports:sectors(),exports:sectors()};
      for(const metric of ['investment','imports','exports'] as const) for(const sector of ECONOMIC_SECTORS)
        total.sectors[metric][sector]=history.year.sectors[metric][sector]+bySector[metric][sector];
    }
  }
  const end = date.endsWith('-01-01');
  const annual = end
    ? retainAnnual([...history.annual, {...total,date:(+date.slice(0,4)-1)+'-12-31'}], date, yearInDate)
    : history.annual;
  return {...state,exchange:{...market,history:{monthly:recordMonth(history.monthly, row), annual,
    ...(!end && {year:total})}}};
}
