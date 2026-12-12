import { ACTIVITY_BY_ID } from '../economy/activities';
import { addNews, nationalNews, newsOutlet } from '../news';
import { clamp, round1 } from '../policies';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, NewsReference, OrganizationReaction } from '../types';
import { companyDirector } from './queries';
import type { BusinessMeasure, BusinessTarget, Company } from './types';

export function targetReferences(state: GameState, target: BusinessTarget): NewsReference[] {
  if ('companyId' in target) {
    const company = state.enterprises?.companies[target.companyId];
    if (!company) return [];
    const refs: NewsReference[] = [{ kind: 'company', id: company.id }, { kind: 'ministry', id: ACTIVITY_BY_ID[company.activityId].ministry }];
    if(company.establishment && company.originNationId) {
      refs.push({kind:'nation',id:company.originNationId},{kind:'region',id:company.headquarters.regionId});
      const director=companyDirector(state,company);
      if(director) refs.push({kind:'person',id:director.id});
    }
    return refs;
  }
  return [{ kind: 'economic-activity', id: target.regionId + '/' + target.activityId }, { kind: 'region', id: target.regionId },
    { kind: 'ministry', id: ACTIVITY_BY_ID[target.activityId].ministry }];
}

export function announceBusinessMeasure(state: GameState, measure: BusinessMeasure, employment: number, company?: Company) {
  const influence = clamp(Math.log10(1 + employment) / 5 + measure.paid * .10, .15, 1.65);
  const national = measure.instrument === 'nacionalizar' || measure.instrument === 'comprar';
  const sale = measure.instrument === 'privatizar' || measure.instrument === 'vender';
  const employmentAid = ['subsidio', 'capacidad', 'rescate', 'prestamo'].includes(measure.instrument);
  const costs = measure.paid > .12;
  const decision = 'news-empresa-' + measure.id;
  const references = targetReferences(state, measure.target);
  const activityId = company?.activityId ?? ('activityId' in measure.target ? measure.target.activityId : '');
  const groups: OrganizationReaction[] = [
    { organizationId: 'empresas', value: influence * (national ? -1.6 : sale ? 1.4 : 1), reason: national ? 'Cautela empresarial por el cambio de propiedad' : 'Expectativas de financiación e inversión' },
    { organizationId: 'trabajo', value: influence * (sale ? -1.1 : employmentAid ? 1.3 : .35), reason: sale ? 'Incertidumbre sobre la continuidad del empleo' : 'Expectativas de estabilidad laboral' },
    { organizationId: 'consumidores', value: influence * (costs ? -.55 : .2), reason: costs ? 'Atención al coste público de la medida' : 'Seguimiento de la continuidad del servicio' },
  ];
  const foreignAid=company?.establishment && employmentAid;
  if(foreignAid && Object.values(state.enterprises?.companies??{}).some(c=>!c.establishment && c.status!=='cerrada' && c.activityId===activityId)) {
    groups[0]={organizationId:'empresas',value:-influence*.75,reason:'La competencia local cuestiona el apoyo selectivo a una empresa extranjera'};
  }
  const union = Object.values(state.civic.sectorUnions ?? {}).find(item => item.activityId === activityId);
  if (union) groups.push({ organizationId: union.id, value: influence * (sale ? -1.6 : 1.2), reason: 'Efectos previstos para el empleo del sector' });
  const director = company && companyDirector(state, company);
  const sourceOrganizationId = newsOutlet(state.civic, decision, group => Math.abs(group.interests.empresas ?? 0) + Math.abs(group.interests.empleo ?? 0) * .5);
  const next = addNews(state, [nationalNews(state, { id: decision, category: 'economia', headline: measure.label,
    summary: costs ? 'El Gobierno anuncia la medida y compromete financiación pública. Sus efectos se comprobarán en los cierres empresariales.'
      : 'El Gobierno anuncia la medida. Continúa el seguimiento de su aplicación y de la actividad afectada.', references, sourceOrganizationId })]);
  return scheduleRepercussion(next, { id: decision, kind: 'economia', title: measure.label, references, relatedNewsId: decision,
    changes: [{ issue: 'empresas', attention: round1(influence), satisfaction: round1(influence * (national ? -.38 : .42)) },
      { issue: 'empleo', attention: round1(influence * .6), satisfaction: round1(influence * (sale ? -.45 : employmentAid ? .44 : .10)) }],
    organizationReactions: { id: decision, days: 48, entries: groups },
    publicity: { id: decision, value: round1(influence * (costs ? -.17 : .11)), days: 24 },
    relationships: director ? [{ personId: director.id, value: national ? -2 : employmentAid ? 2 : 0, days: 45,
      detail: measure.label, reference: { kind: 'company', id: company.id } }] : undefined,
  });
}

export function announceCompanyChange(state: GameState, company: Company, headline: string, summary: string, alert = false) {
  const id = 'news-empresa-' + company.id + '-' + state.currentDate + '-' + company.status;
  const references = targetReferences(state, { companyId: company.id });
  const sourceOrganizationId = newsOutlet(state.civic, id, group => Math.abs(group.interests.empresas ?? 0));
  let next = addNews(state, [nationalNews(state, { id, headline, summary, category: 'economia', references, sourceOrganizationId, priority: alert ? 'alta' : undefined })]);
  const chief = state.civic.contacts.find(person => person.postId === 'asesor-gabinete' && !person.deceased);
  if (alert && chief && !state.civic.messages.some(message => message.id === id)) {
    next = { ...next, civic: { ...next.civic, messages: [{ id, senderId: chief.id, topic: 'empresas-destacadas', date: state.currentDate,
      title: headline, body: summary, references }, ...next.civic.messages] } };
  }
  return next;
}
