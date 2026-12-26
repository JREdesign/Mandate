import { ACTIVITY_BY_ID } from '../economy/activities';
import { formatSpanishDateLong } from '../concepts';
import { formatUsdExact } from '../nationState';
import { addNews, nationalNews, newsOutlet } from '../news';
import { clamp, round1 } from '../policies';
import { scheduleRepercussion } from '../repercussions';
import type { GameState, NewsEditorialDetail, NewsReference, OrganizationReaction } from '../types';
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

export const businessMeasureNewsId = (id: string) => 'news-empresa-' + id;

function measureReading(state: GameState, measure: BusinessMeasure, story: { headline: string; summary: string }, company?: Company): NewsEditorialDetail {
  const target = company?.name ?? ('activityId' in measure.target
    ? ACTIVITY_BY_ID[measure.target.activityId].name + ' en ' + state.territorialEconomy?.regions[measure.target.regionId]?.name : '');
  const facts = measure.paid > 0 ? [{
    label: measure.expires ? 'Fondos reservados' : 'Coste público registrado',
    value: formatUsdExact(measure.paid),
    source: measure.expires ? 'Importe reservado para la medida en el Tesoro. Los desembolsos se registran cuando se ejecutan.'
      : 'Importe de la operación anotado en Hacienda.',
  }] : undefined;
  const end = measure.expires && formatSpanishDateLong(measure.expires);
  const action = {
    subsidio: 'autoriza un programa de subvenciones para',
    incentivo: 'aprueba incentivos a la inversión para',
    exencion: 'concede un alivio fiscal a',
    capacidad: 'aprueba una ampliación de capacidad para',
    modernizacion: 'autoriza un programa de modernización para',
    aportacion: 'realiza una aportación de capital a',
    prestamo: 'concede un préstamo público a',
    rescate: 'aprueba un rescate para',
    orientacion: 'fija nuevas prioridades de gestión para',
  } as const;
  const key = measure.instrument;
  if (!(key in action)) {
    return {
      ...(story.headline === measure.label && { headline: `El Estado ${key === 'comprar' ? 'compra' : 'vende'} una participación en ${target}` }),
      lead: story.headline === measure.label ? 'La operación modifica la participación pública en la actividad.' : story.summary,
      facts, protagonistId: null,
    };
  }
  const lead = key === 'exencion' ? 'El alivio se reflejará en las obligaciones fiscales durante su vigencia.'
    : key === 'orientacion' ? 'El cambio afecta a las prioridades de gestión de la actividad bajo control público.'
      : end ? `La ejecución está prevista hasta el ${end}. Los pagos se contabilizarán conforme se ejecute la medida.`
        : key === 'rescate' ? 'La operación combina una aportación de capital y un préstamo que la empresa deberá devolver.'
          : key === 'prestamo' ? 'La empresa recibe financiación reembolsable.'
            : 'Hacienda ha registrado el desembolso y la empresa incorpora el capital a su balance.';
  return { headline: `El Gobierno ${action[key as keyof typeof action]} ${target}`, lead, facts, protagonistId: null };
}

function businessMeasureStory(state: GameState, measure: BusinessMeasure, company?: Company) {
  const updated = company && state.enterprises?.companies[company.id];
  const target = company?.name ?? measure.label.split(' · ').at(-1);
  if (measure.instrument === 'nacionalizar' || measure.instrument === 'privatizar') {
    const nationalization = measure.instrument === 'nacionalizar';
    return {
      headline: nationalization ? `El Gobierno completa la nacionalización de ${target}` : `El Gobierno completa la privatización de ${target}`,
      summary: nationalization ? 'El Estado adquiere la participación restante. Hacienda registra la compensación de la compra.'
        : 'El Estado vende toda su participación. Hacienda registra el ingreso obtenido por la operación.',
      priority: 'alta' as const,
    };
  }
  if (updated && company && updated.publicShare !== company.publicShare && (measure.instrument === 'comprar' || measure.instrument === 'vender')) {
    const share = (updated.publicShare * 100).toLocaleString('es-ES', { maximumFractionDigits: 2 });
    const purchased = measure.instrument === 'comprar';
    return {
      headline: `El Estado ${purchased ? updated.publicShare > .5 && company.publicShare <= .5 ? 'adquiere el control de' : 'compra una participación en' : 'vende una participación en'} ${target}`,
      summary: `La operación se ha ejecutado. La participación pública queda en el ${share} %.`,
    };
  }
  return { headline: measure.label, summary: measure.expires
    ? 'El Gobierno pone en marcha la medida. Su ejecución y sus efectos se comprobarán en los próximos cierres.'
    : 'La medida ha quedado registrada. Sus efectos se comprobarán en la actividad y las cuentas de los próximos cierres.' };
}

export function announceBusinessMeasure(state: GameState, measure: BusinessMeasure, employment: number, company?: Company) {
  const influence = clamp(Math.log10(1 + employment) / 5 + measure.paid * .10, .15, 1.65);
  const national = measure.instrument === 'nacionalizar' || measure.instrument === 'comprar';
  const sale = measure.instrument === 'privatizar' || measure.instrument === 'vender';
  const employmentAid = ['subsidio', 'capacidad', 'rescate', 'prestamo'].includes(measure.instrument);
  const costs = measure.paid > .12;
  const decision = businessMeasureNewsId(measure.id);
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
  const story = businessMeasureStory(state, measure, company);
  const next = addNews(state, [nationalNews(state, {
    id: decision, category: 'economia', ...story, references, sourceOrganizationId, editorial: measureReading(state, measure, story, company),
  })]);
  return next === state ? state : scheduleRepercussion(next, { id: decision, kind: 'economia', title: story.headline, references, relatedNewsId: decision,
    changes: [{ issue: 'empresas', attention: round1(influence), satisfaction: round1(influence * (national ? -.38 : .42)) },
      { issue: 'empleo', attention: round1(influence * .6), satisfaction: round1(influence * (sale ? -.45 : employmentAid ? .44 : .10)) }],
    organizationReactions: { id: decision, days: 48, entries: groups },
    publicity: { id: decision, value: round1(influence * (costs ? -.17 : .11)), days: 24 },
    relationships: director ? [{ personId: director.id, value: national ? -2 : employmentAid ? 2 : 0, days: 45,
      detail: measure.label, reference: { kind: 'company', id: company.id } }] : undefined,
  });
}

export const companyChangeNewsId = (company: Company, date: string, milestone: string = company.status) => `news-empresa-${company.id}-${date}-${milestone}`;

export function announceCompanyChange(state: GameState, company: Company, headline: string, summary: string, alert = false,
  id = companyChangeNewsId(company, state.currentDate), editorial?: NewsEditorialDetail) {
  const references = targetReferences(state, { companyId: company.id });
  const sourceOrganizationId = newsOutlet(state.civic, id, group => Math.abs(group.interests.empresas ?? 0));
  let next = addNews(state, [nationalNews(state, {
    id, headline, summary, category: 'economia', references, sourceOrganizationId, priority: alert ? 'alta' : undefined, editorial,
  })]);
  const chief = state.civic.contacts.find(person => person.postId === 'asesor-gabinete' && !person.deceased);
  if (alert && chief && !state.civic.messages.some(message => message.id === id)) {
    next = { ...next, civic: { ...next.civic, messages: [{ id, senderId: chief.id, topic: 'empresas-destacadas', date: state.currentDate,
      senderPost: 'Jefatura de Gabinete', title: headline,
      body: summary + '\nLa ficha de la empresa reúne su situación y los datos con los que podrá seguir su evolución.',
      references, publicNews: [id] }, ...next.civic.messages] } };
  }
  return next;
}
