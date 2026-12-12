import { addMonths } from '../calendar';
import { characterFactory } from '../characters';
import { nationalNews, newsOutlet } from '../news';
import { randomDraw } from '../random';
import { RESOURCES } from '../resources/catalog';
import { resolveResourceProfile } from '../resources/model';
import type { Deposit } from '../resources/types';
import { transportNetwork } from '../transportInfrastructure';
import type { GameState, NewsReference, SimulatedNewsEvent } from '../types';
import type { ShockKind } from './types';

const domestic = {
  yacimiento:['Localizado un nuevo yacimiento','Se estima una reserva adicional en una zona de mineralización conocida. La extracción requiere una explotación.'],
  reservas:['Revisión favorable de reservas','Los sondeos amplían la estimación explotable sin aumentar la capacidad de extracción.'],
  hallazgo:['Hallazgo arqueológico','La difusión del descubrimiento atraerá visitas de forma gradual.'],
  festival:['Rodaje internacional','La producción promocionará la región durante la próxima temporada.'],
  ciencia:['Avance de un equipo de investigación','Las empresas tecnológicas locales podrán incorporar mejoras durante los próximos meses.'],
  llegada:['Nueva residencia','La personalidad se incorpora a la vida pública del país.'],
  averia:['Avería en una instalación','Los daños reducen el rendimiento del equipo hasta su recuperación.'],
  puerto:['Accidente marítimo','La restricción temporal de accesos encarece el movimiento de mercancías.'],
  incendio:['Incendio forestal','La pérdida de atractivo lastrará la temporada turística.'],
  sequia:['Sequía regional','Se reduce la disponibilidad de agua y se deterioran las perspectivas de la agricultura.'],
  cosecha:['Cosecha excepcional','La demanda de producción agrícola local mejora este trimestre.'],
};
const international = {
  interrupcion:['Interrupción de suministros','Sus exportadores suspenden entregas. La sustitución depende de proveedores alternativos.'],
  crisis:['Contracción económica','La caída de la actividad amenaza las compras exteriores y la financiación.'],
  avance:['Avance tecnológico','Los productores locales empiezan a incorporar la innovación.'],
  energia:['Tensión en los mercados energéticos','Las presiones de costes repercutirán en los compradores expuestos.'],
  recursos:['Nuevas reservas','Mejoran las perspectivas de suministro a medio plazo.'],
  demanda:['Repunte de la demanda','Los exportadores con acceso a este mercado pueden beneficiarse.'],
  inversion:['Auge de la inversión','Aumenta la capacidad de financiar proyectos exteriores.'],
  destino:['Reconocimiento turístico','El destino mejora su posición en el mercado de viajes.'],
  restriccion:['Restricciones comerciales','Nuevos obstáculos temporales al comercio reducen el acceso bilateral.'],
};
export type Incident = keyof typeof domestic | keyof typeof international;
const exceptional = new Set<Incident>(['yacimiento','hallazgo','interrupcion','crisis','llegada']);
const pick = <T>(state:GameState,key:string,items:T[])=>items[randomDraw(state.civic.seed,
  state.scenarioId+'/'+state.currentDate+'/suceso/'+key,items.length)];

export function drawIncident(state:GameState,external:boolean) {
  const keys=Object.keys(external?international:domestic) as Incident[];
  return applyIncident(state,pick(state,external?'mundial':'local',keys));
}

export function applyIncident(state:GameState,kind:Incident,target?:string): {state:GameState;news:SimulatedNewsEvent}|undefined {
  const old=state.exchange, economy=state.territorialEconomy, date=state.currentDate;
  if(!old||!economy || old.events[0]?.date===date) return;
  const external=Object.hasOwn(international,kind);
  const rare=exceptional.has(kind);
  const cooldown = kind==='yacimiento'?48:rare?14:5;
  if(old.last[kind] && addMonths(old.last[kind],cooldown)>date || rare && old.last.major && addMonths(old.last.major,3)>date) return;
  const market={...old,last:{...old.last,[kind]:date,...(rare?{major:date}:{})}};
  const intensity=pick(state,kind+'/impacto',[.36,.52,.65,.82]);
  const months=rare?6:3;
  const refs: NewsReference[]=[];
  const id='suceso-'+kind+'-'+date;
  let [title,summary]=({...domestic,...international})[kind];
  let label='', affected='', effect:ShockKind|undefined;
  const resources=economy.resources;
  const profile=resources && resolveResourceProfile(resources);
  const nations=Object.keys(old.abroad).filter(k=>state.nations[k]?.population>3);
  if(external) {
    const partners=[...new Set(old.products.flatMap(p=>p.partners.filter(f=>f.imports>0).map(f=>f.partner)))];
    affected=target??pick(state,kind,kind==='interrupcion'?partners:nations);
    if(!old.abroad[affected]) return;
    effect=kind as ShockKind;
    label=state.nations[affected].name;
    refs.push({kind:'nation',id:affected});
  } else if(kind==='yacimiento'||kind==='reservas') {
    if(!profile||!resources) return;
    const candidate=pick(state,kind,Object.values(profile.deposits).filter(d=>d.location && (!target || target===d.regionId) &&
      !d.id.startsWith('suceso-') && d.viability>.35 && d.reserve.kind!=='unknown' && resources.reserves[d.id]>0));
    if(!candidate||candidate.reserve.kind==='unknown') return;
    affected=candidate.regionId;
    const amount=Math.max(1,Math.round(resources.reserves[candidate.id]*intensity*.36));
    const deposit:Deposit=kind==='reservas'?{...candidate,reserve:{...candidate.reserve,amount:candidate.reserve.amount+amount},
      source:candidate.source+' · revisión simulada '+date}:{id,name:'Prospección de '+RESOURCES[candidate.resource].name.toLocaleLowerCase('es')+' · '+date,
      resource:candidate.resource,regionId:affected,location:{...candidate.location!,lon:candidate.location!.lon+.009},
      reserve:{kind:'estimated',amount},viability:candidate.viability*.85,source:'Prospección simulada durante la campaña'};
    const updated={...resources,reserves:{...resources.reserves,[deposit.id]:(resources.reserves[deposit.id]??0)+amount},
      campaignDeposits:{...resources.campaignDeposits,[deposit.id]:deposit}};
    state={...state,territorialEconomy:{...economy,resources:updated}};
    refs.push({kind:'deposit',id:deposit.id},{kind:'resource',id:deposit.resource});
    label=deposit.name;
  } else if(kind==='averia') {
    if(!profile||!resources) return;
    const site=pick(state,kind,Object.values(profile.facilities).filter(f=>(!target||f.regionId===target)&&resources.facilities[f.id]?.status==='operativa'));
    if(!site) return;
    const current=resources.facilities[site.id];
    const damaged={...current,condition:Math.max(.15,current.condition*(1-intensity*.48))};
    state={...state,territorialEconomy:{...economy,resources:{...resources,facilities:{...resources.facilities,[site.id]:damaged}}}};
    label=site.name;
    affected=site.regionId;
    refs.push({kind:'facility',id:site.id});
  } else if(kind==='puerto') {
    const port=pick(state,kind,Object.values(transportNetwork(state.construction?.transport)).filter(a=>a.kind==='puerto' &&
      a.status==='operativa' && (!target||a.points[0]?.regionId===target)));
    if(!port) return;
    affected=port.points[0].regionId;
    label=port.name;
    effect=kind;
    refs.push({kind:'transport',id:port.id});
  } else {
    affected=target??pick(state,kind,Object.keys(economy.regions).filter(k=>kind!=='cosecha'||!!economy.regions[k].activities['otros-cereales']));
    if(!economy.regions[affected]) return;
    label=economy.regions[affected].name;
    if(kind==='llegada') {
      const nationId=pick(state,kind+'/origen',nations);
      const create=characterFactory(state.civic.seed,new Set(state.civic.contacts.map(p=>p.name)),nationId);
      const artist=intensity>.5;
      const role=artist?'Intérprete de cine':'Figura del deporte';
      const person=create(id,'personalidad',id,role,0,0,'#2ca38e');
      const contact={...person,nationId,residenceId:state.playerNationId,postId:null,
        publicProfile:artist?{categories:['artistas' as const],interests:['cine' as const]}:
          {categories:['deportistas' as const],interests:['deporte' as const]}};
      state={...state,civic:{...state.civic,contacts:[...state.civic.contacts,contact]}};
      title=person.name+' se instala en '+label;
      summary=role+' procedente de '+state.nations[nationId].name+'. '+summary;
      label='';
      refs.push({kind:'person',id},{kind:'nation',id:nationId});
    } else {
      effect=kind as ShockKind;
      if(kind==='hallazgo') market.landmarks={...old.landmarks,[affected]:Math.min(16,(old.landmarks[affected]??0)+6)};
    }
  }
  if(!external) refs.push({kind:'region',id:affected});
  if(effect) market.shocks=[...old.shocks,{kind:effect,target:affected,start:date,end:addMonths(date,months),intensity:kind==='interrupcion'?1:intensity}];
  const headline=title+(label?' · '+label:'');
  market.events=[{date,title:headline,target:affected},...market.events.slice(0,59)];
  const news=nationalNews(state,{id,category:['llegada','festival','hallazgo'].includes(kind)?'sociedad':'economia',
    headline,summary,references:refs,sourceOrganizationId:newsOutlet(state.civic,id,g=>Math.abs(g.interests.empresas??0))});
  if(external) Object.assign(news,{scope:'mundial',nationId:affected,nationName:label});
  return {state:{...state,exchange:market},news};
}
