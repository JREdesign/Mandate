import { ACTIVITY_BY_ID } from '../economy/activities';
import { count, employment } from '../economy/labor';
import { realValueAdded } from '../economy/production';
import type { GameState } from '../types';
import { BUSINESS_RULES as rules, isStrategicActivity } from './rules';
import type { Company, EnterpriseState } from './types';

export function companyLimits(state:GameState) {
  const snapshot = state.territorialEconomy!.history;
  const data = (snapshot.monthly.at(-1)??snapshot.initial).national;
  const scale=Math.sqrt(Math.max(.01,data.realGdp/1750)*.62+count(data.employed)/23000000*.38);
  const firms=Math.max(0,state.enterprises!.history.monthly.at(-1)?.firms??0);
  const size=scale*.82+.18*Math.sqrt(firms/2650000);
  return {
    active:Math.round(Math.min(180,12+(rules.activeLimit-12)*size)),
    perActivity:Math.min(10,Math.max(2,Math.round(1+(rules.perActivity-1)*scale))),
    simultaneous:Math.min(4,1+Math.floor(size*1.35)),
    interval:Math.max(2,Math.ceil(5/(1+size))),
  };
}

export function capacityForCompanies(state: GameState) {
  const values: Record<string,number> = {}, jobs: Record<string,number> = {}, capacity: Record<string,number> = {};
  const counts: Record<string,number> = {};
  const limits=companyLimits(state);
  const live = Object.values(state.enterprises!.companies).filter(c=>c.status!=='cerrada');
  for(const company of live) counts[company.activityId] = (counts[company.activityId]??0)+1;
  for(const region of Object.values(state.territorialEconomy!.regions)) for(const [id,row] of Object.entries(region.activities)) {
    values[id] = (values[id]??0)+realValueAdded(row);
    jobs[id] = (jobs[id]??0)+count(employment(row));
    capacity[id] = (capacity[id]??0)+row.capacity;
  }
  function admits(id:string) {
    const strategic = isStrategicActivity(id) || ACTIVITY_BY_ID[id].sector==='tecnologia';
    const slots = Math.min(limits.perActivity, 1 + Math.floor(Math.min(values[id],capacity[id])/12 + jobs[id]/300000 + (strategic?1:0)));
    return live.length<limits.active && (counts[id]??0)<slots && jobs[id]>=rules.emergence.minimumEmployment;
  }
  return {values,admits,freeShare:Math.max(0,limits.active-live.length)/limits.active};
}

export function remainingShare(books:EnterpriseState,region:string,activity:string,except?:Company) {
  return Math.max(0,1-Object.values(books.companies).reduce((s,c)=>s+(c!==except && c.activityId===activity && c.status!=='cerrada' ? c.shares[region]??0 : 0),0));
}

/** The new capacity changes the denominator for every owner in the cell. */
export function expand(books:EnterpriseState,region:string,activity:string,base:number,added:number,owner?:Company,publicPart=0) {
  if(added<=0) return;
  const total = base+added;
  const residual = base*remainingShare(books,region,activity);
  for(const c of Object.values(books.companies)) {
    if(c.status==='cerrada'||c.activityId!==activity||!c.shares[region] && c!==owner) continue;
    const value = (c.shares[region]??0)*base+(c===owner?added:0);
    c.shares = {...c.shares,[region]:value/total};
  }
  const cell = books.cells[region]?.[activity];
  if(cell && !owner) cell.publicShare = (residual*cell.publicShare+added*publicPart)/(residual+added);
}
