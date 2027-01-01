import { addMonths } from '../calendar';
import { characterFactory } from '../characters';
import { constructionControl } from '../constructionWork';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { economicConditions } from '../economy/economicServices';
import { ECONOMY_LAWS } from '../economy/portfolioCatalog';
import { count, employment, staffingRatio } from '../economy/labor';
import { blocked } from '../exchange/policy';
import { operatingCosts, rankedMarkets } from '../exchange/pricing';
import { shock } from '../exchange/world';
import { securityEconomicSignal } from '../interior/model';
import { generateCompanyName } from '../naming/companies';
import { formatUsdExact } from '../nationState';
import { clamp, currentValue } from '../policies';
import { randomDraw } from '../random';
import { scheduleRepercussion } from '../repercussions';
import { SITE_ACTIVITIES } from '../resources/technologies';
import type { GameState } from '../types';
import { emptyHistory, openingBalance } from './accounts';
import { makeCompanyDirector } from './initialize';
import { reservedNames, returnCompanyBalance } from './lifecycle';
import { businessSeat } from './profile';
import { announceCompanyChange, companyChangeNewsId, targetReferences } from './publicity';
import { companyDirector, companyFigures, underPublicControl } from './queries';
import { BUSINESS_RULES as rules, privateFramework } from './rules';
import { capacityForCompanies, companyLimits, expand } from './shares';
import type { Company } from './types';

export function investmentObstacle(state:GameState,company:Company) {
  const market = state.exchange!, origin = company.originNationId!, source = market.abroad[origin];
  const home = state.nations[state.playerNationId], regionId = company.headquarters.regionId;
  if(!privateFramework(state,company.activityId).lawful) return 'El marco económico impide la iniciativa privada en la actividad.';
  if(!source || source.relation<=20 || blocked(state,origin,'act/'+company.activityId)) return 'La relación comercial con el país de origen impide continuar.';
  // A shock to the parent or host deters new funding. An installed subsidiary
  // can continue from local returns and liquidity without another capital call.
  const {profit,cash,debt,assets}=company.balance;
  const selfFinancing=company.establishment?.opened && profit*12>=Math.max(.001,assets)*.04 && cash>=debt/12;
  const regime = currentValue(state.civic, ECONOMY_LAWS.foreign);
  if (!company.establishment?.opened && (regime === 4 || regime === 3 && privateFramework(state, company.activityId).strategic)) {
    return 'El régimen de inversión extranjera impide una implantación nueva en esta actividad.';
  }
  if(!selfFinancing && home.stability<35) return company.establishment?.opened
    ? 'La inestabilidad local coincide con una rentabilidad o liquidez insuficiente.'
    : 'La estabilidad del país receptor es insuficiente para ejecutar la inversión.';
  if(!selfFinancing && shock(market,'crisis',origin)>=.7) return 'La crisis del país inversor dificulta la financiación.';
  if(home.technology<ACTIVITY_BY_ID[company.activityId].minTechnology) return 'Falta capacidad tecnológica local.';
  if(!constructionControl(state,{regionId}) || !state.territorialEconomy?.regions[regionId]?.activities[company.activityId])
    return 'Falta control territorial o ha desaparecido la actividad receptora.';
}
export function canInvest(state:GameState,company:Company) {
  return !investmentObstacle(state,company);
}

// Called inside the cloned monthly books. An opportunity creates a single identity, not a population of overseas firms.
export function considerEntry(state:GameState) {
  const market = state.exchange, books = state.enterprises!, home = state.nations[state.playerNationId];
  if(!market || home.stability<40) return state;
  const limits=companyLimits(state);
  const studies=Object.values(books.companies).filter(c=>c.establishment);
  const pending=studies.filter(c=>!c.establishment!.opened && c.status!=='cerrada');
  if(pending.length>=limits.simultaneous || studies.some(c=>addMonths(c.establishment!.since,limits.interval)>state.currentDate)) return state;
  const {admits} = capacityForCompanies(state);
  const draw = (label:string)=>randomDraw(state.civic.seed,'implantación/'+state.currentDate+'/'+label,1000)/1000;
  const costs = operatingCosts(state);
  const support = economicConditions(state);
  const regime = currentValue(state.civic, ECONOMY_LAWS.foreign);
  if (regime === 4) return state;
  const candidates: {activityId:string;regionId:string;score:number;budget:number}[] = [];
  for(const region of Object.values(state.territorialEconomy!.regions)) {
    const regionId=region.id;
    if(!constructionControl(state,{regionId}) || !businessSeat(home.id,regionId)) continue;
    const labor=state.territorialEconomy!.history.monthly.at(-1)?.regions[regionId];
    for(const [activityId,row] of Object.entries(region.activities)) {
      if(SITE_ACTIVITIES.has(activityId) || !admits(activityId) ||
        pending.some(c=>c.activityId===activityId || c.headquarters.regionId===regionId)) continue;
      const activity=ACTIVITY_BY_ID[activityId], framework=privateFramework(state,activityId);
      if (regime === 3 && framework.strategic) continue;
      const balance=books.cells[regionId]?.[activityId]?.balance;
      if(!framework.lawful || activity.minTechnology>home.technology || !balance || balance.profit<=0 || row.capacity<.4) continue;
      const returnRate = balance.profit*12/Math.max(.001,balance.assets);
      const transport = market.domestic[regionId];
      const reach = activity.sector==='servicios'?transport?.passenger:transport?.freight;
      const budget = Math.min(.95*state.territorialEconomy!.priceIndex,row.capacity*state.territorialEconomy!.priceIndex*rules.expansionCost*(.08+draw(activityId)*.09));
      const estimated = count(employment(row))*budget/(row.capacity*state.territorialEconomy!.priceIndex*rules.expansionCost);
      if(labor) {
        const needed=employment(row);
        const available=labor.active.reduce((n,a,i)=>n+Math.min(Math.max(0,a-labor.employed[i]),estimated*needed[i]/Math.max(1,count(needed))),0);
        if(available<estimated*.4) continue;
      }
      if(estimated<rules.emergence.minimumEmployment || returnRate<.04 || budget<rules.emergence.minimumAssets) continue;
      const localConfidence = 1 + .26 * securityEconomicSignal(state, regionId).confidence;
      const localPromotion = clamp(1 + .22 * (support.service('inversion', regionId) - 1)
        + .20 * support.facility('oficinas-atraccion-inversiones', regionId), .65, 1.6);
      const openness = [1.32, 1.16, 1, .61, 0][regime] ?? 1;
      const score = framework.confidence*staffingRatio(row)*(row.supplyFactor??1)*clamp(row.demand/row.capacity,.3,1.1)*
        (.6+(reach??0)*.35+Math.min(.4,returnRate)-costs)*clamp(home.stability/75,.4,1.1)*localConfidence*localPromotion*openness;
      if(score>.39) candidates.push({activityId,regionId,budget,score:score*(.6+draw(regionId+activityId)*.65)});
    }
  }
  for(const {activityId,regionId,budget} of candidates.sort((a,b)=>b.score-a.score).slice(0,8)) {
    const sector = ACTIVITY_BY_ID[activityId].sector;
    const originId = rankedMarkets(state,sector).filter(id=>{
      const nation=state.nations[id], f=market.abroad[id];
      return nation.technology>=ACTIVITY_BY_ID[activityId].minTechnology && f.capacity[sector]>=32 &&
        f.capital>=budget && (bilateralRelation(state, id) ?? 0)>=40 && nation.stability>=45 && !blocked(state,id,'act/'+activityId) && !shock(market,'crisis',id);
    }).sort((a,b)=> {
      const advantage = (id: string) => outreachStrength(state, id, 'inversion') * .25
        + (market.agreements.some(deal => deal.partner === id && deal.kind === 'promocion-inversion' && activeAgreement(deal, state.currentDate)) ? .14 : 0);
      return draw(a) - advantage(a) - (draw(b) - advantage(b));
    })[0];
    if(!originId) continue;
    const id = 'implantacion-'+originId+'-'+state.currentDate;
    const headquarters = businessSeat(home.id,regionId)!;
    const identity = generateCompanyName({id,originId,activityId,seed:state.civic.seed,locality:headquarters.locality,stateControlled:false},reservedNames(state));
    if(!identity) continue;
    const company:Company = {id,originNationId:originId,name:identity.name,mark:identity.mark,legalName:identity.legalName,
      headquarters,activityId,shares:{},facilityIds:[],sources:[],origin:'simulacion',publicShare:0,status:'agregada',direction:'rentabilidad',
      balance:openingBalance(),badMonths:0,recoveryMonths:0,history:emptyHistory(),events:[{date:state.currentDate,label:'Estudio privado de implantación'}],
      establishment:{stage:'interés',since:state.currentDate,budget,spent:0,received:0,capacity:0,returned:0,delays:0}};
    const make = characterFactory(state.civic.seed,new Set([...state.civic.contacts.map(p=>p.name),company.name]),originId);
    const director = {...makeCompanyDirector(make,company),nationId:originId,residenceId:originId};
    books.companies[id]=company;
    return {...state,civic:{...state.civic,contacts:[...state.civic.contacts,director]}};
  }
  return state;
}

function report(state:GameState,c:Company,title:string,detail:string,effect:number) {
  c.events=[...c.events,{date:state.currentDate,label:title}];
  const headline = c.name+' · '+title;
  const id=companyChangeNewsId(c,state.currentDate,c.establishment!.stage);
  const project = c.establishment!;
  const lead = project.stage === 'decisión'
    ? `La empresa prevé invertir ${formatUsdExact(project.budget)} en ${c.headquarters.locality}. El comienzo de la actividad depende de la obra y del suministro de insumos.`
    : project.stage === 'desistida' ? 'La empresa retira un proyecto ya anunciado. La obra inconclusa queda fuera de servicio.'
      : project.stage === 'salida' ? 'La dirección prevé retirar parte de la capacidad instalada. La actividad local continúa por ahora.'
        : detail;
  const next=announceCompanyChange(state,c,headline,detail,Math.abs(effect)>=1,id,{
    headline: c.name + ' ' + title[0].toLocaleLowerCase('es') + title.slice(1),
    lead, protagonistId: null,
  });
  const director=companyDirector(state,c);
  return scheduleRepercussion(next,{id,kind:'economia',title:headline,references:targetReferences(state,{companyId:c.id}),relatedNewsId:id,
    publicity:{id,value:Math.round(effect*2)/10,days:30},
    changes:[{issue:'empleo',attention:1,satisfaction:effect*.48},{issue:'empresas',attention:.7,satisfaction:effect*.36}],
    organizationReactions:{id,days:50,entries:[{organizationId:'trabajo',value:effect,reason:'Perspectivas de empleo regional'},
      {organizationId:'empresas',value:effect*.4,reason:'Confianza inversora y competencia local'}]},
    relationships:director?[{personId:director.id,value:effect*2,days:60,detail:headline,reference:{kind:'company',id:c.id}}]:[]});
}

export function settleEntry(state:GameState,before:GameState,obstacles:Record<string,string>={}) {
  const books=state.enterprises!,market=state.exchange;
  if(!market?.investment) return state;
  for(const c of Object.values(books.companies)) {
    const p=c.establishment;
    if(!p||c.status==='cerrada') continue;
    const regionId=c.headquarters.regionId, origin=c.originNationId!, row=state.territorialEconomy!.regions[regionId]?.activities[c.activityId];
    const obstacle=investmentObstacle(state,c);
    const valid=!obstacle;
    const flow=p.spent-(before.enterprises?.companies[c.id]?.establishment?.spent??0);
    if(p.opened) {
      if(!underPublicControl(c) && !blocked(state,origin,'act/'+c.activityId)) {
        const dividend=Math.min(c.balance.cash,Math.max(0,c.balance.profit)*.14*(1-c.publicShare));
        p.returned+=dividend;
        market.investment.returned+=dividend;
        c.balance.cash-=dividend;
      }
      p.reason=obstacle??(c.balance.profit<0?'El último cierre registra pérdidas.':undefined);
      p.delays = !valid || c.balance.profit<0 ? p.delays+1 : Math.max(0,p.delays-1);
      if(p.delays>=6 && !underPublicControl(c) && !books.credits.some(x=>x.companyId===c.id && x.balance>0) && !c.facilityIds.length) {
        p.stage='salida';
        state=report(state,c,'Prepara su traslado',(p.reason??'La empresa acumula cierres adversos.')+' La dirección prevé retirar parte de la capacidad instalada.',-.55);
      }
      continue;
    }
    const stalled = !valid || p.stage!=='interés' && flow<=0;
    p.reason=obstacle??obstacles[c.id]??(stalled ? market.abroad[origin].capital<=0 ? 'Faltan fondos en origen.' :
      'No se ha podido ejecutar la siguiente partida con los recursos disponibles.' : undefined);
    p.delays = stalled?p.delays+1:0;
    if(p.delays>=4 || (addMonths(p.since,36)<state.currentDate && p.budget-p.spent>=.00008)) {
      p.reason??='Se agotó el plazo de implantación tras ejecutar el '+Math.floor(100*p.spent/p.budget)+' % del presupuesto.';
      const wasPublic=p.stage!=='interés';
      p.stage='desistida';
      c.status='cerrada';
      const cell=books.cells[regionId]?.[c.activityId];
      if(cell) { cell.balance.assets+=c.balance.assets; cell.balance.cash+=c.balance.cash; }
      if(wasPublic) state=report(state,c,'Desiste de la implantación',p.reason+' La obra inconclusa no genera capacidad.',-.6);
      else c.events=[...c.events,{date:state.currentDate,label:'Archiva el estudio privado'}];
      state=returnCompanyBalance(state,c);
    } else if(valid && p.stage==='interés' && addMonths(p.since,c.balance.cash>0?1:2)<=state.currentDate) {
      if((row?.supplyFactor??1)<.6 || (row?.demand??0)<(row?.capacity??0)*.55) {
        p.reason='La demanda o la cobertura de insumos son insuficientes para abrir.';
        continue;
      }
      p.stage='decisión';
      state=report(state,c,'Confirma su implantación en '+c.headquarters.locality,
        'Prevé invertir '+Math.round(p.budget*1000)+' millones de USD. El inicio de actividad dependerá de la ejecución y los suministros.',.4);
    } else if(flow>0) {
      if(p.stage==='decisión') c.events=[...c.events,{date:state.currentDate,label:'Comienza la ejecución'}];
      p.stage='ejecución';
      if(p.budget-p.spent<.00008 && row) {
        p.stage='apertura';
        const inv=books.investment[regionId]??={};
        const plan=inv[c.activityId]??={capacity:0,productivity:0,demand:0,employment:0};
        const expertise=Math.max(0,state.nations[origin].technology-state.nations[state.playerNationId].technology);
        const field=ACTIVITY_BY_ID[c.activityId];
        const diffusion=field.sector==='tecnologia'?1:field.sector==='industria'?.65:.28;
        plan.productivity+=Math.min(.012,expertise*.0006)*diffusion*staffingRatio(row)*Math.min(1,p.capacity/row.capacity);
        plan.capacity+=p.capacity;
        plan.demand+=p.capacity*.84;
      }
    }
  }
  const treaties=market.agreements.filter(a=>a.accepted && !a.cancelled && a.effective<=state.currentDate && state.currentDate<a.end);
  const openness=treaties.reduce((n,a)=>n+(a.kind==='comercial'?.008:a.kind==='embargo'?-.012:0),0);
  const chance=clamp(.067+openness+(state.nations[state.playerNationId].stability-65)*.0015+market.shocks.filter(s=>s.kind==='inversion').length*.07,.01,.25);
  return randomDraw(state.civic.seed,'entrada/'+state.currentDate,10000)<chance*10000 ? considerEntry(state) : state;
}

// Ownership changes only when the previous settlement's investment enters production.
export function commission(state:GameState) {
  const books=state.enterprises!;
  for(const c of Object.values(books.companies)) {
    const p=c.establishment;
    if(!p||c.status==='cerrada') continue;
    c.balance.investment=0;
    const region=c.headquarters.regionId;
    const row=state.territorialEconomy!.regions[region]?.activities[c.activityId];
    if(p.stage==='apertura' && row) {
      expand(books,region,c.activityId,Math.max(0,row.capacity-p.capacity),p.capacity,c);
      p.opened=state.currentDate;
      p.stage='operativa';
      const figures=companyFigures(state,c);
      c.status=figures.employment>=rules.emergence.minimumEmployment && figures.valuation>=rules.emergence.minimumAssets?'activa':'agregada';
      const director=companyDirector(state,c);
      state={...state,civic:{...state.civic,contacts:state.civic.contacts.map(person=>person===director?{...person,residenceId:state.playerNationId}:person)}};
      state=report(state,c,'Inicia la actividad en '+c.headquarters.locality,
        'Tras la ejecución de la inversión, la sede incorpora '+figures.employment.toLocaleString('es-ES')+' trabajadores a la producción regional.',1);
    } else if(p.stage==='salida' && !underPublicControl(c)) {
      // Preserve the installed capacity of other owners after the departure.
      for(const [key,share] of Object.entries(c.shares)) {
        const factor=1-.65*share;
        for(const other of Object.values(books.companies)) {
          if(other===c || other.activityId!==c.activityId || !other.shares[key]) continue;
          other.shares={...other.shares,[key]:other.shares[key]/factor};
        }
        c.shares={...c.shares,[key]:share*.35/factor};
      }
      p.stage='deslocalizada';
      const out=c.balance.cash*(1-c.publicShare);
      p.returned+=out;
      state.exchange!.investment!.returned+=out;
      c.balance.cash-=out;
      c.balance.assets*=.35;
      c.status='cerrada';
      state=report(state,c,'Cesa su actividad local','Se retira capacidad productiva. Los activos residuales quedan en el tejido empresarial local.',-1);
      state=returnCompanyBalance(state,c);
    } else if(p.stage==='salida') p.stage='operativa';
  }
  return state;
}
import { outreachStrength } from '../diplomacy/service';
import { bilateralRelation, activeAgreement } from '../diplomacy/relations';
