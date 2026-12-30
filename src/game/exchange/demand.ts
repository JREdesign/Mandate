import { ACTIVITIES, type ActivityDefinition } from '../economy/activities';
import { realValueAdded } from '../economy/production';
import type { EconomyFigures, EconomicSector, TerritorialEconomy } from '../economy/types';
import { clamp } from '../policies';
import { SITE_ACTIVITIES } from '../resources/technologies';
import type { Product } from './types';

const separatelyBooked = new Set(['pesca','forestal','administracion-publica','alojamiento','restauracion','servicios-turisticos']);
export const goods = ACTIVITIES.filter(a=>!SITE_ACTIVITIES.has(a.id) && !separatelyBooked.has(a.id));
const buyers: Record<EconomicSector, EconomicSector[]> = {
  agricultura:['industria','servicios'], industria:['construccion','tecnologia','servicios'],
  tecnologia:['industria','servicios'], energia:['industria','construccion'],
  construccion:['industria','servicios'], servicios:['industria','agricultura','construccion'],
};
const businessShare = { agricultura:.57, industria:.56, tecnologia:.63, energia:.65, construccion:.46, servicios:.28 };

// Monthly base-price expenditure. Freeze the opening mix, including goods absent from the initial industry.
export function initialBasket(e: TerritorialEconomy) {
  const regions=Object.values(e.regions);
  const base=e.history.initial.national;
  const weights:Record<string,number>={};
  for(const a of goods) weights[a.sector]=(weights[a.sector]??0)+a.weight;
  return Object.fromEntries(goods.map(a=>{
    const observed=regions.reduce((s,r)=>s+(r.activities[a.id]?realValueAdded(r.activities[a.id]):0),0);
    const typical=Math.max(base.sectors[a.sector].realValueAdded,base.realGdp*.012)*a.weight/weights[a.sector];
    const allowance=observed ? observed*.96+typical*.04 : typical*.38;
    return [a.id,allowance/(12*a.valueAddedShare)];
  }));
}

export function purchasingPower(base:EconomyFigures, current:EconomyFigures) {
  const output=current.realGdp/Math.max(.001,base.realGdp);
  const residents=current.population/Math.max(1,base.population);
  const jobs=current.employed.reduce((a,b)=>a+b,0)/Math.max(1,base.employed.reduce((a,b)=>a+b,0));
  return {households:residents*.32+output*.46+jobs*.22,output};
}

export function demandFor(a:ActivityDefinition, reference:number, previous:EconomyFigures, base:EconomyFigures,
  last:Product|undefined, visitors:number, power:ReturnType<typeof purchasingPower>) {
  const sectors=buyers[a.sector];
  const purchases=(f:EconomyFigures)=>sectors.reduce((v,k)=>v+f.sectors[k].realValueAdded,0);
  const share=businessShare[a.sector];
  const cost=(last?.dependence??0)*((last?.landed??100)/100-1);
  const consumption=Math.max(0,reference*(1-share)*power.households*clamp(1-cost*.4,.5,1.18)-visitors);
  const intermediate=reference*share*(.35*power.output+.65*purchases(previous)/Math.max(.01,purchases(base)))*clamp(1-cost*.16,.7,1.1);
  return {consumption,intermediate};
}

// An imported input enables production, but does not confer the ability to manufacture that input.
const components:Record<string,string[]> = {
  'equipos-telecom':['semiconductores','electronica'], 'robotica-automatizacion':['semiconductores','maquinaria'],
  automocion:['electronica','maquinaria'], 'tecnologia-medica':['electronica','semiconductores'],
  'farmacia-avanzada':['quimica'], 'computacion-cuantica':['semiconductores'], 'ia':['semiconductores'],
};
export const activityTradeInputs = (id: string): readonly string[] => (components[id] ?? []).map(activity => `act/${activity}`);
export function inputAccess(id:string,products:Map<string,Product>) {
  let coverage=1, premium=0;
  const keys=activityTradeInputs(id);
  for(const key of keys) {
    const p=products.get(key);
    if(!p) continue;
    coverage=Math.min(coverage,1-p.shortage);
    premium+=p.dependence*(p.landed/100-1)*.18/keys.length;
  }
  return {coverage,premium};
}

export function exportOrientation(a:ActivityDefinition, last:Product|undefined, edge:number, access:number,
  capacity:number, reference:number, investment:number) {
  const initial=a.sector==='construccion'?.012:a.sector==='servicios'?.055:a.sector==='tecnologia'?.23:.17;
  const previous=last?.goods?.orientation??initial;
  const specialisation=Math.log(Math.max(.2,capacity/Math.max(.001,reference)));
  const target=clamp(initial*access*edge + .17*specialisation + .35*(edge-.92) + Math.min(.09,investment*4),
    initial*.1,a.sector==='construccion'?.18:.84);
  return previous+(target-previous)*.065;
}
