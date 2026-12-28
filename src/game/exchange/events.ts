import { addMonths } from '../calendar';
import { changeBilateralRelation } from '../diplomacy/relations';
import { characterFactory } from '../characters';
import { formatSpanishInteger, formatSpanishNumber } from '../concepts';
import { nationalNews, newsOutlet } from '../news';
import { randomDraw } from '../random';
import { RESOURCES } from '../resources/catalog';
import { resolveResourceProfile } from '../resources/model';
import type { Deposit } from '../resources/types';
import { transportNetwork } from '../transportInfrastructure';
import type { GameState, NewsEditorialDetail, NewsReference, SimulatedNewsEvent } from '../types';
import type { ShockKind } from './types';

const domestic = {
  yacimiento:['Localizado un nuevo yacimiento','La prospección identifica una reserva en una zona ya conocida por sus minerales. La extracción queda pendiente de abrir una explotación.'],
  reservas:['Revisión favorable de reservas','La prospección eleva la estimación de las reservas explotables. La capacidad de extracción sigue siendo la misma.'],
  hallazgo:['Hallazgo arqueológico','El descubrimiento amplía el patrimonio turístico de la región y podría atraer nuevas visitas.'],
  festival:['Rodaje internacional','El rodaje da visibilidad al destino. Su efecto en las visitas dependerá de la demanda y de las plazas disponibles.'],
  ciencia:['Avance de un equipo de investigación','Las actividades tecnológicas de la región pueden incorporar mejoras de productividad en los próximos meses.'],
  premio:['Reconocimiento internacional','La distinción reconoce su trayectoria pública.'],
  muestra:['Una retrospectiva de cine cruza fronteras','La programación reúne a profesionales y público de varios países.'],
  empresa:['Distinción a la innovación empresarial','La distinción reconoce la actividad innovadora de la empresa.'],
  recuperacion:['Finalizan los trabajos de recuperación','La reparación parcial permite recuperar parte del estado de la instalación.'],
  inundacion:['Inundación localizada','El deterioro de una instalación obliga a reducir su rendimiento.'],
  oportunidad:['Nueva ruta cultural','La difusión del itinerario puede atraer visitantes a la región esta temporada.'],
  llegada:['Nueva residencia','La personalidad se incorpora a la vida pública del país.'],
  averia:['Avería en una instalación','Los daños reducen el rendimiento del equipo hasta su recuperación.'],
  puerto:['Accidente marítimo','La restricción temporal de accesos encarece el movimiento de mercancías.'],
  incendio:['Incendio forestal','El incendio reduce temporalmente el atractivo de la zona para los visitantes. El efecto sobre las llegadas se conocerá con los siguientes balances.'],
  sequia:['Sequía regional','Se reduce la disponibilidad de agua y se deterioran las perspectivas de la agricultura.'],
  cosecha:['Cosecha excepcional','La demanda de producción agrícola local mejora este trimestre.'],
};
const international = {
  comprador:['Un mercado reduce sus pedidos','La contracción enfría la demanda en este destino y limita las oportunidades de sus proveedores.'],
  expansion:['Apertura de un nuevo canal de distribución','Los pedidos en este mercado se amplían. Las ventas dependerán del acceso de cada proveedor.'],
  congreso:['Encuentro internacional de investigación','Delegaciones científicas presentan trabajos sobre materiales y energía.'],
  interrupcion:['Interrupción de suministros','Sus exportadores suspenden entregas. La sustitución depende de proveedores alternativos.'],
  crisis:['Contracción económica','La caída de la actividad amenaza las compras exteriores y la financiación.'],
  avance:['Avance tecnológico','Los productores locales empiezan a incorporar la innovación.'],
  energia:['Tensión en los mercados energéticos','El encarecimiento energético puede trasladarse a los compradores que comercian con este mercado.'],
  recursos:['Nuevas reservas','La revisión al alza de las reservas mejora la perspectiva de suministro. Las entregas dependen de la producción efectiva.'],
  demanda:['Repunte de la demanda','Los exportadores con acceso a este mercado pueden beneficiarse.'],
  inversion:['Auge de la inversión','Aumenta la capacidad de financiar proyectos exteriores.'],
  destino:['Reconocimiento turístico','La distinción da visibilidad al destino frente a otros mercados de viajes.'],
  restriccion:['Restricciones comerciales','Nuevos obstáculos temporales al comercio reducen el acceso bilateral.'],
};
export type Incident = keyof typeof domestic | keyof typeof international;
const readingHeadline: Record<Incident, (name: string) => string> = {
  yacimiento: name => `Una prospección identifica un nuevo yacimiento en ${name}`,
  reservas: name => `Se revisan al alza las reservas de ${name}`,
  hallazgo: name => `Un hallazgo arqueológico amplía el patrimonio de ${name}`,
  festival: name => `${name} acoge un rodaje internacional`,
  ciencia: name => `Un avance de investigación abre perspectivas para la tecnología en ${name}`,
  premio: name => `${name} recibe un reconocimiento internacional`,
  muestra: name => `Una retrospectiva de cine reúne en ${name} a público de varios países`,
  empresa: name => `${name} recibe una distinción a la innovación`,
  recuperacion: name => `${name} mejora su estado tras una reparación parcial`,
  inundacion: name => `Una inundación daña ${name}`,
  oportunidad: name => `${name} incorpora una nueva ruta cultural`,
  llegada: name => name,
  averia: name => `Una avería reduce el rendimiento de ${name}`,
  puerto: name => `Un accidente limita temporalmente el acceso a ${name}`,
  incendio: name => `Un incendio forestal afecta a ${name}`,
  sequia: name => `La sequía reduce la disponibilidad de agua en ${name}`,
  cosecha: name => `Una cosecha excepcional anima la demanda agraria en ${name}`,
  comprador: name => `${name} reduce sus pedidos a proveedores extranjeros`,
  expansion: name => `${name} abre un nuevo canal de distribución`,
  congreso: name => `${name} acoge un encuentro internacional de investigación`,
  interrupcion: name => `${name} interrumpe entregas a compradores extranjeros`,
  crisis: name => `La actividad económica se contrae en ${name}`,
  avance: name => `${name} incorpora un avance tecnológico a su producción`,
  energia: name => `Se encarecen los suministros energéticos en ${name}`,
  recursos: name => `${name} amplía la estimación de sus reservas`,
  demanda: name => `Repuntan los pedidos en ${name}`,
  inversion: name => `El auge inversor en ${name} amplía la financiación exterior`,
  destino: name => `${name} recibe un reconocimiento como destino turístico`,
  restriccion: name => `${name} introduce restricciones temporales al comercio`,
};

const exceptional = new Set<Incident>(['yacimiento','hallazgo','interrupcion','crisis','llegada','inundacion']);
const pick = <T>(state:GameState,key:string,items:readonly T[])=>items[randomDraw(state.civic.seed,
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
  const editorial: NewsEditorialDetail = {};
  const id='suceso-'+kind+'-'+date;
  let [title,summary]=({...domestic,...international})[kind];
  let label='', affected='', effect:ShockKind|undefined;
  const resources=economy.resources;
  const profile=resources && resolveResourceProfile(resources);
  const nations=Object.keys(old.abroad).filter(k=>state.nations[k]?.population>3);
  if(external) {
    const partners=[...new Set(old.products.flatMap(p=>p.partners.filter(f=>f.imports>0).map(f=>f.partner)))];
    const buyers=kind==='comprador'?old.products.flatMap(p=>p.partners.filter(f=>f.exports>.05).map(f=>f.partner)):[];
    affected=target??pick(state,kind,kind==='interrupcion'?partners:kind==='comprador'?buyers:nations);
    if(!old.abroad[affected]) return;
    effect=kind==='congreso'?undefined:kind==='comprador'?'crisis':kind==='expansion'?'demanda':kind as ShockKind;
    label=state.nations[affected].name;
    refs.push({kind:'nation',id:affected});
    if (kind === 'interrupcion' || kind === 'comprador' || kind === 'expansion') {
      const observed = old.products.filter(product => product.partners.some(partner => partner.partner === affected
        && (kind === 'interrupcion' ? partner.imports > 0 : partner.exports > .05)));
      if (observed.length) {
        const id = observed.length === 1 ? `economia:comercio:${observed[0].id}` : 'economia:comercio';
        editorial.context = [{ kind: 'nation-subject', id }];
        editorial.paragraphs = [kind === 'interrupcion'
          ? `${state.nations[state.playerNationId].name} compra en este mercado. El impacto dependerá de las entregas que puedan sustituirse.`
          : `${state.nations[state.playerNationId].name} ya vende en este destino. Los nuevos pedidos podrán verse en el balance comercial.`];
      }
    }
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
    editorial.facts = [{ label: 'Reserva adicional estimada', value: `${formatSpanishInteger(amount)} ${RESOURCES[deposit.resource].unit}`,
      source: 'Estimación registrada en la prospección. Es una cantidad en el yacimiento, pendiente de extracción.' }];
  } else if(kind==='premio') {
    const person=pick(state,kind,state.civic.contacts.filter(c=>!c.deceased && !c.retiredOn && !c.foreignOffice
      && c.publicProfile?.categories.some(k=>['deportistas','artistas','intelectuales'].includes(k))));
    if(!person) return;
    const profile=person.publicProfile!;
    title=profile.categories.includes('deportistas')?'Éxito deportivo internacional':profile.interests.includes('investigacion')
      ?'Premio internacional de investigación':profile.categories.includes('artistas')?'Distinción internacional de las artes':'Reconocimiento académico';
    label=person.name;
    affected=person.id;
    refs.push({kind:'person',id:affected});
    editorial.protagonistId = person.id;
  } else if(kind==='empresa') {
    const company=pick(state,kind,Object.values(state.enterprises?.companies??{}).filter(c=>c.status==='activa' && c.balance.investment>0 && c.balance.profit>0));
    if(!company) return;
    label=company.name;
    affected=company.headquarters.regionId;
    refs.push({kind:'company',id:company.id});
  } else if(kind==='averia'||kind==='recuperacion'||kind==='inundacion') {
    if(!profile||!resources) return;
    const site=pick(state,kind,Object.values(profile.facilities).filter(f=>(!target||f.regionId===target)&&resources.facilities[f.id]?.status==='operativa' && (kind!=='recuperacion'||resources.facilities[f.id].condition<.78)));
    if(!site) return;
    const current=resources.facilities[site.id];
    const damaged={...current,condition:kind==='recuperacion'?Math.min(1,current.condition+.18):current.condition*(1-intensity*.48)};
    state={...state,territorialEconomy:{...economy,resources:{...resources,facilities:{...resources.facilities,[site.id]:damaged}}}};
    label=site.name;
    affected=site.regionId;
    refs.push({kind:'facility',id:site.id});
    editorial.facts = [{ label: 'Estado de conservación', value: `${formatSpanishNumber(100 * damaged.condition)} / 100`,
      source: `Ficha operativa de la instalación. Antes del suceso registraba ${formatSpanishNumber(100 * current.condition)} puntos sobre 100.` }];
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
      const [role,category,interest]=pick(state,kind+'/profesion',[
        ['Intérprete de cine','artistas','cine'],['Figura del deporte','deportistas','deporte'],
        ['Especialista en biotecnología','intelectuales','investigacion'],['Ensayista','intelectuales','literatura'],
        ['Figura del empresariado','multimillonarios','empresas'],
      ] as const satisfies readonly (readonly [string,string,string])[]);
      const person=create(id,'personalidad',id,role,0,0,'#2ca38e');
      const contact:GameState['civic']['contacts'][number]={...person,nationId,residenceId:state.playerNationId,postId:null,
        publicProfile:{categories:[category],interests:[interest]}};
      state={...state,civic:{...state.civic,contacts:[...state.civic.contacts,contact]}};
      title=person.name+' se instala en '+label;
      summary=role+' procedente de '+state.nations[nationId].name+'. '+summary;
      label='';
      refs.push({kind:'person',id},{kind:'nation',id:nationId});
      editorial.protagonistId = id;
    } else {
      effect=kind==='muestra'?undefined:kind==='oportunidad'?'festival':kind as ShockKind;
      if(kind==='hallazgo') market.landmarks={...old.landmarks,[affected]:Math.min(16,(old.landmarks[affected]??0)+6)};
    }
  }
  if(!external && kind!=='premio') refs.push({kind:'region',id:affected});
  const region = !external && economy.regions[affected]?.name;
  if (region && ['hallazgo','festival','oportunidad','incendio'].includes(kind)) {
    editorial.context = [{ kind: 'nation-subject', id: `economia:turismo:${affected}` }];
  }
  editorial.headline = readingHeadline[kind](kind === 'llegada' ? title : kind === 'yacimiento' && region ? region : label);
  if(effect) market.shocks=[...old.shocks,{kind:effect,target:affected,start:date,end:addMonths(date,months),intensity:kind==='interrupcion'?1:intensity}];
  const headline=label ? pick(state,kind+'/titular',[title+' · '+label,label+' · '+title]) : title;
  market.events=[{date,title:headline,target:affected},...market.events.slice(0,59)];
  const news=nationalNews(state,{id,category:['llegada','festival','hallazgo','premio','congreso','muestra','oportunidad'].includes(kind)?'sociedad':'economia',
    headline,summary,references:refs,editorial,sourceOrganizationId:newsOutlet(state.civic,id,g=>Math.abs(g.interests.empresas??0))});
  if(external) Object.assign(news,{scope:'mundial',nationId:affected,nationName:label});
  const changed = { ...state, exchange: market };
  return { state: external && kind === 'restriccion'
    ? changeBilateralRelation(changed, affected, -4.5 * intensity, 'Nuevas restricciones exteriores') : changed, news };
}
