import { resolveResourceProfile } from '../resources/model';
import { QUALIFICATIONS } from '../economy/types';
import { addMonths } from '../calendar';
import { communicationFact, formatSpanishNumber } from '../concepts';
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
      summary:'Las visitas están presionando el alojamiento y los servicios locales. Conviene mirar cómo evoluciona la región antes de promover más llegadas.',
      facts:[{label:'Ocupación de plazas',value:t.occupancy*100,unit:'%',explanation:'Pernoctaciones del mes divididas por las plazas disponibles durante el mismo periodo.'},
        communicationFact('tourismPressure',t.saturation,'Balance regional del último mes.')]}];
  }
  const p=market.products.filter(p=>p.id!=='electricidad' && p.unit && p.dependence>.47 && (p.concentration>.46||p.shortage>.03||p.backup>0))
    .sort((a,b)=>(b.shortage+b.concentration+b.backup)-(a.shortage+a.concentration+a.backup))[0];
  const supplier=p?.partners.slice().sort((a,b)=>b.imports-a.imports)[0];
  if(!p||!supplier) return [];
  const reference:NewsReference={kind:'resource',id:p.id};
  return [{objective:{kind:'market',id:p.id,signal:'supply'},situationId:'suministro/'+p.id,priority:53+p.concentration*14+p.shortage*15,persistence:2,
    references:[reference,{kind:'nation',id:supplier.partner}],action:{kind:'reference',reference},kind:'recomendación',
    title:'Revisar el suministro de '+productName(p.id),
    summary:`Dependemos del exterior para abastecernos de ${productName(p.id).toLocaleLowerCase('es')}. ${state.nations[supplier.partner]?.name ?? 'El proveedor principal'} concentra el mayor volumen de nuestras compras. Le propongo revisar qué alternativas figuran en el balance de comercio.`,
    facts:[communicationFact('importDependence',p.dependence*100,'Balance del último mes.'),
      communicationFact('supplierShare',p.concentration*100,'Balance del último mes.')]}];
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
    const region = tourism ? market.tourism?.regions[k] : undefined;
    const product = tourism ? undefined : market.products.find(item => item.id === k);
    state=addNews({...state,exchange:{...state.exchange!,last:{...state.exchange!.last,[tag]:date}}},[nationalNews(state,{
      id,category:'economia',headline:title,references:refs,summary:tourism?'La afluencia beneficia al comercio, pero los residentes temen la presión sobre los servicios locales.':
        'Los proveedores alternativos no cubren la demanda del último mes. Los sectores afectados revisan sus previsiones.',
      editorial: {
        lead: region
          ? `La llegada de visitantes eleva la presión turística en ${state.territorialEconomy!.regions[k].name}. La ocupación de plazas fue del ${formatSpanishNumber(region.occupancy * 100)} % en el último mes.`
          : `El suministro disponible de ${productName(k).toLocaleLowerCase('es')} dejó sin cubrir el ${formatSpanishNumber((product?.shortage ?? 0) * 100)} % de la demanda del último mes.`,
        context: [{ kind: 'nation-subject', id: tourism ? `economia:turismo:${k}` : `economia:comercio:${k}` }],
      },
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

type MarketGoal = Extract<InitiativeObservation['objective'], {kind:'market'}>;
type Opportunity = Exclude<MarketGoal['signal'], 'supply'|'tourism'>;

export function stillRelevant(state:GameState, goal:MarketGoal) {
  return dossierSignals(state, goal.signal as Opportunity).some(o=>o.objective.kind==='market' && o.objective.id===goal.id);
}

export function dossierSignals(state:GameState, signal:Opportunity):InitiativeObservation[] {
  const market=state.exchange, economy=state.territorialEconomy;
  if(!market || !economy) return [];
  const result:InitiativeObservation[]=[];
  const propose=(id:string, reference:NewsReference, title:string, summary:string, priority:number, facts:InitiativeObservation['facts'])=>{
    result.push({objective:{kind:'market',signal,id},situationId:signal+'/'+id,kind:signal==='labor'?'advertencia':'oportunidad',
      title,summary,priority,persistence:signal==='discovery'?1:3,action:{kind:'reference',reference},references:[reference],facts});
  };
  if(signal==='discovery') {
    if(!economy.resources || !economy.resources.campaignDeposits) return [];
    const sites=Object.values(resolveResourceProfile(economy.resources)?.facilities??{});
    for(const d of Object.values(economy.resources.campaignDeposits)) {
      if(!d.id.startsWith('suceso-') || d.reserve.kind==='unknown' || d.viability<.35
        || state.currentDate>addMonths(d.id.slice(-10),9)
        || sites.some(site=>site.kind==='extraction' && site.depositId===d.id)) continue;
      propose(d.id,{kind:'deposit',id:d.id},'Prospección en '+economy.regions[d.regionId].name,
        'La prospección ha identificado una reserva estimada. Conviene contrastarla con la demanda y las compras al exterior antes de valorar una explotación. El yacimiento aún no aporta producción.',
        67,[{label:'Viabilidad estimada',value:d.viability*100,unit:'%',explanation:'Valoración técnica del yacimiento en el inventario de recursos. La explotación requiere su propia evaluación.'}]);
    }
  } else if(signal==='labor') {
    for(const [id,r] of Object.entries(economy.history.monthly.at(-1)?.regions??{})) {
      const i=r.vacancies.findIndex((v,i)=>v>Math.max(500,r.active[i]*.045) && v>r.active[i]-r.employed[i]);
      if(i<0) continue;
      propose(id,{kind:'region',id},'Faltan perfiles en '+economy.regions[id].name,
        `Las vacantes ya superan a las personas en paro con esta cualificación: ${QUALIFICATIONS[i].toLocaleLowerCase('es')}. Si coincide el arranque de varias obras, competirán por la misma plantilla. Conviene escalonar las que aún estén por decidir.`,
        51+Math.min(18,r.vacancies[i]/Math.max(1,r.active[i])*60),[
          {label:'Vacantes',value:r.vacancies[i],unit:'personas',explanation:'Puestos sin cubrir para esta cualificación en el último balance de empleo de la región.'},
          {label:'En paro',value:r.active[i]-r.employed[i],unit:'personas',explanation:'Personas activas menos ocupadas de esta cualificación en el mismo balance regional.'}]);
    }
  } else for(const p of market.products) {
    const g=p.goods;
    if(!g || !p.id.startsWith('act/')) continue;
    const id=p.id.slice(4), ref:NewsReference={kind:'economic-activity',id};
    if(signal==='technology' && p.sector==='tecnologia' && p.dependence>.7 && g.intermediate>.035) {
      propose(id,ref,'Dependencia tecnológica · '+productName(p.id),
        'Nuestras empresas utilizan este producto para fabricar otros bienes y compran gran parte fuera. Conviene mirar de dónde llega antes de valorar si la industria local puede sustituir una parte.',
        50+8*p.dependence,[communicationFact('importDependence',p.dependence*100,'Balance del último mes.'),
          {label:'Compras para producir',value:g.intermediate*1000,unit:'M USD base/mes',explanation:'Demanda de las actividades que usan este producto para producir. Se valora a precios de referencia en el último balance mensual.'}]);
    } else if(signal==='export' && g.output>.08 && g.orientation>.24 && g.marketLimit>g.exported*1.12 && g.exported>.025 && p.shortage<.025) {
      propose(id,ref,'Margen para exportar · '+productName(p.id),
        'Las ventas al exterior quedan por debajo del mercado al que podríamos llegar. Antes de apoyar una ampliación, revisemos qué países compran el producto y qué puede abastecer nuestra industria.',
        48+g.orientation*22,[{label:'Ventas',value:g.exported*1000,unit:'M USD base/mes',explanation:'Exportaciones efectivas del último mes a precios de referencia.'},
          {label:'Mercado potencial',value:g.marketLimit*1000,unit:'M USD base/mes',explanation:'Demanda externa accesible estimada en el mismo balance. El volumen vendido depende de la oferta, el coste y el acceso efectivo.'}]);
    }
  }
  return result.sort((a,b)=>b.priority-a.priority);
}
