import { addMonths } from '../calendar';
import type { InitiativeObservation } from '../initiativeTypes';
import { addNews, nationalNews, newsOutlet } from '../news';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, NewsReference } from '../types';
import { productName } from './policy';

export function marketSignals(state:GameState, tourism:boolean):InitiativeObservation[] {
  const market=state.exchange;
  if(!market) return [];
  if(tourism) {
    const [item]=Object.entries(market.tourism?.regions??{}).sort((a,b)=>b[1].saturation-a[1].saturation);
    if(!item||item[1].saturation<42) return [];
    const [id,t]=item, reference:NewsReference={kind:'region',id};
    return [{objective:{kind:'market',id,signal:'tourism'},situationId:'turismo/'+id,priority:51+t.saturation*.24,persistence:2,
      action:{kind:'reference',reference},references:[reference],kind:'advertencia',title:'Presión turística en '+state.territorialEconomy!.regions[id].name,
      summary:'La afluencia presiona la capacidad local. Conviene revisar alojamiento y acceso de viajeros antes de promover nuevas visitas.',
      facts:[{label:'Ocupación',value:t.occupancy*100,unit:'%'},{label:'Saturación',value:t.saturation,unit:'/100'}]}];
  }
  const p=market.products.filter(p=>p.id!=='electricidad' && p.unit && p.dependence>.47 && (p.concentration>.46||p.shortage>.03||p.backup>0))
    .sort((a,b)=>(b.shortage+b.concentration+b.backup)-(a.shortage+a.concentration+a.backup))[0];
  const supplier=p?.partners.slice().sort((a,b)=>b.imports-a.imports)[0];
  if(!p||!supplier) return [];
  const reference:NewsReference={kind:'resource',id:p.id};
  return [{objective:{kind:'market',id:p.id,signal:'supply'},situationId:'suministro/'+p.id,priority:53+p.concentration*14+p.shortage*15,persistence:2,
    references:[reference,{kind:'nation',id:supplier.partner}],action:{kind:'reference',reference},kind:'recomendación',
    title:'Revisar el suministro de '+productName(p.id),summary:'El abastecimiento depende del exterior. Revise las alternativas y los acuerdos en Indicadores → Comercio.',
    facts:[{label:'Dependencia',value:p.dependence*100,unit:'%'},{label:'Primer proveedor',value:p.concentration*100,unit:'%'}]}];
}

export function marketReactions(state:GameState) {
  const market=state.exchange!, date=state.currentDate;
  for(const tourism of [true,false]) {
    const signal=marketSignals(state,tourism)[0];
    if(!signal||signal.objective.kind!=='market') continue;
    const k=signal.objective.id, tag=tourism?'turismo':'abastecimiento';
    if(market.last[tag] && date<addMonths(market.last[tag],8)) continue;
    const impact=tourism?(market.tourism?.regions[k].saturation??0)/100:(market.products.find(p=>p.id===k)?.shortage??0)*3;
    if(impact<(tourism?.58:.15)) continue;
    const title=tourism?signal.title:'Faltan suministros de '+productName(k);
    const id=tag+'-'+date;
    const refs=signal.references;
    state=addNews({...state,exchange:{...state.exchange!,last:{...state.exchange!.last,[tag]:date}}},[nationalNews(state,{
      id,category:'economia',headline:title,references:refs,summary:tourism?'La afluencia beneficia al comercio, pero los residentes temen la presión sobre los servicios locales.':
        'Los proveedores alternativos no cubren la demanda del último mes. Los sectores afectados revisan sus previsiones.',
      sourceOrganizationId:newsOutlet(state.civic,id,g=>Math.abs(g.interests.empresas??0))})]);
    const size=Math.min(1,impact);
    state=scheduleRepercussion(state,{id,title,references:refs,kind:'economia',relatedNewsId:id,
      publicity:{id,value:-Math.round(size*3)/10,days:22},
      changes:[{issue:'poder-adquisitivo',attention:size,satisfaction:-size*.48}],
      organizationReactions:{id,days:50,entries:[
        {organizationId:'consumidores',value:-size,reason:title},
        {organizationId:'empresas',value:size*(tourism?.55:-.9),reason:tourism?'Mayor demanda turística':title}]}});
  }
  return state;
}
