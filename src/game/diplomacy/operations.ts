import { addMonths } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { foreignExecutive } from '../foreignLeaders';
import { blocked, productName } from '../exchange/policy';
import { shock } from '../exchange/world';
import { addNews, nationalNews } from '../news';
import { clamp } from '../policies';
import { advanceProfessionalWorkforce, closeProfessionalAssignment } from '../professionalService';
import { announcePublicRepercussion } from '../repercussions';
import type { GameState, NewsReference } from '../types';
import { executionFraction, type ForeignBudgetPlan } from './budget';
import { envoyMissionCapacity, foreignWorkforceReading, missionHasMatter, missionSupport, ordinaryDiplomacyPlan } from './planning';
import { activeAgreement, bilateralRelation, changeBilateralRelation, changeBilateralRelations, ORDINARY_DIPLOMACY } from './relations';
import { activeForeignEnvoys, authorizedForeignStaff, foreignMissions, foreignRepresentationContext, missionCountries, operationalPosts,
  selectableForeignCandidate } from './service';
import { updateEnvoyCandidates } from './selection';
import type { ForeignMission, ForeignPost, ForeignService } from './types';

const diplomacyRefs = (id: string): NewsReference[] => [{ kind: 'nation', id }, { kind: 'ministry-tab', id: `exteriores/diplomacia/${id}` }];

function executeOrdinaryDiplomacy(state: GameState): GameState {
  const plan = ordinaryDiplomacyPlan(state)!;
  const next = changeBilateralRelations(state, plan.countries.filter(row => row.points)
    .map(row => ({ nationId: row.id, points: row.points, reason: ORDINARY_DIPLOMACY })));
  let improved = 0;
  let declined = 0;
  for (const row of plan.countries) {
    const actual = bilateralRelation(next, row.id)! - row.relation;
    if (actual > 0) improved++;
    if (actual < 0) declined++;
  }
  return { ...next, exterior: { ...next.exterior!, lastOrdinary: { date: state.currentDate, directive: plan.directive, improved, declined } } };
}

function reportMission(state: GameState, mission: ForeignMission, success: boolean) {
  const envoy = state.civic.contacts.find(row => row.id === mission.personId);
  if (!envoy) return state;
  const target = 'country' in mission.target ? state.nations[mission.target.country]?.name : 'los países del encargo';
  const body = success ? `He concluido el encargo en ${target}. Encontrarás los resultados en el informe de la misión.`
    : `No he podido completar el encargo en ${target} con los medios disponibles. El informe de la misión recoge el trabajo realizado.`;
  const message = { id: `${mission.id}/informe`, title: `Informe de misión de ${envoy.name}`, senderId: envoy.id, date: state.currentDate,
    topic: 'Asuntos Exteriores', body, references: [{ kind: 'ministry-tab' as const, id: 'exteriores/diplomacia' },
      ...('country' in mission.target ? [{ kind: 'nation' as const, id: mission.target.country }] : [])] };
  return { ...state, civic: { ...state.civic, messages: [message, ...state.civic.messages] } };
}

function executeMissions(state: GameState) {
  const office = state.exterior!;
  const envoys = new Map(activeForeignEnvoys(state).map(row => [row.id, row]));
  const outlook = Object.fromEntries(Object.entries(office.outreach).flatMap(([nation, effects]) => {
    const active = Object.fromEntries(Object.entries(effects).filter(([, effect]) => effect.until > state.currentDate));
    return Object.keys(active).length ? [[nation, active]] : [];
  })) as ForeignService['outreach'];
  let next = state;
  const active = office.missions.filter(row => !row.closed).length;
  const support = missionSupport(state, active);
  const representation = foreignRepresentationContext(state);
  const missions = office.missions.map(mission => {
    if (mission.closed || mission.assignedOn >= state.currentDate) return mission;
    const envoy = envoys.get(mission.personId);
    const targets = missionCountries(state, mission.target);
    if (!envoy || !selectableForeignCandidate(envoy) || !targets.length) return closeProfessionalAssignment(mission, state.currentDate, 'interrumpida');
    const suited = targets.filter(id => missionHasMatter(next, id, mission.kind));
    const funded = support.available * envoyMissionCapacity(envoy.competence);
    let impact = mission.impact;
    let reached = 0;
    for (const id of suited) {
      const current = bilateralRelation(next, id)!;
      const face = (1 - shock(state.exchange!, 'restriccion', id) * .74) * (1 - shock(state.exchange!, 'crisis', id) * .6);
      const work = Math.max(0, funded * face * (.68 + operationalPosts(next, id, representation) * .4) / targets.length);
      if (work > 0) reached++;
      const group = outlook[id] ?? {};
      const prior = group[mission.kind]?.strength ?? 0;
      group[mission.kind] = { strength: Math.min(1, prior * .64 + work), until: addMonths(state.currentDate, 2) };
      outlook[id] = group;
      const change = mission.kind === 'presion' ? -work * .65 : work * (mission.kind === 'acercamiento' || mission.kind === 'distension' ? 2.45 : .65)
        * clamp((93 - current) / 36, 0, 1.5);
      next = changeBilateralRelation(next, id, change, foreignMissions[mission.kind].label, 'mision');
      impact += (bilateralRelation(next, id) ?? current) - current;
    }
    const progress = Math.min(1, mission.progress + funded * suited.length / Math.max(1, targets.length) / mission.months);
    const current = { ...mission, effortMonths: mission.effortMonths + 1, progress, impact: Math.round(impact * 100) / 100,
      assistedMonths: (mission.assistedMonths ?? 0) + Number(reached > 0),
      lastWork: { date: state.currentDate, total: targets.length, matched: suited.length, reached } };
    if (progress >= 1 || current.effortMonths >= mission.months * 2) {
      next = reportMission(next, current, progress >= 1);
      return closeProfessionalAssignment(current, state.currentDate, progress >= 1 ? 'completada' : 'interrumpida');
    }
    return current;
  }).filter(mission => !mission.closed || mission.closed.date >= addMonths(state.currentDate, -24));
  return { ...next, exterior: { ...office, missions, outreach: outlook } };
}

function reactToDeliveries(state: GameState) {
  const lastMonth = addMonths(state.currentDate, -1).slice(0, 7);
  let next = state;
  for (const deal of state.exchange?.agreements ?? []) {
    const delivery = deal.deliveries?.at(-1);
    if (!deal.contract || !delivery || delivery.period.slice(0, 7) !== lastMonth) continue;
    const ratio = clamp(delivery.quantity / deal.contract.quantity, 0, 1);
    const prior = deal.deliveries?.at(-2);
    const priorRatio = (prior?.quantity ?? deal.contract.quantity) / deal.contract.quantity;
    const followUp = state.exterior?.outreach[deal.partner]?.seguimiento?.strength ?? 0;
    const impact = delivery.reason ? -(1 - ratio) * (.44 - .16 * followUp) : .22;
    next = changeBilateralRelation(next, deal.partner, impact, delivery.reason ? 'Entrega inferior a la cantidad pactada' : 'Entrega pactada cumplida',
      delivery.reason ? 'incumplimiento' : 'entrega');
    const recent = deal.deliveries!.slice(-3);
    if (recent.length === 3 && recent.every(row => !row.reason) && deal.contract.price.mode === 'fijo'
      && !recent.some(row => row.referenceUSD === undefined)) {
      const direction = deal.contract.direction === 'importacion' ? 1 : -1;
      const difference = recent.reduce((sum, row) => sum + (row.referenceUSD! - row.valueUSD) * direction, 0);
      const id = `${deal.id}/balance-economico`;
      const partner = state.nations[deal.partner];
      if (Math.abs(difference) > 5e6 && !state.exchange?.last[id]) {
        const change = clamp(difference / 45e6, -1.6, 1.6);
        const title = difference > 0 ? `El contrato con ${partner.name} mejora el precio para las empresas nacionales`
          : `El precio pactado con ${partner.name} resulta menos favorable que el del mercado`;
        next = announcePublicRepercussion({ ...next, exchange: { ...next.exchange!, last: { ...next.exchange!.last, [id]: state.currentDate } } }, {
          id, title, kind: 'economia', references: [{ kind: 'trade-agreement', id: deal.id }, ...diplomacyRefs(deal.partner)],
          coverage: { headline: title, summary: `En los últimos tres meses se efectuaron todas las entregas. Frente al precio de mercado de esos meses, la diferencia fue de ${(Math.abs(difference) / 1e6).toLocaleString('es-ES', { maximumFractionDigits: 1 })} millones de dólares.`, category: 'diplomacia' },
          changes: [{ issue: 'exteriores', attention: .9, satisfaction: change }],
          organizationReactions: { id, days: 65, entries: [{ organizationId: 'empresas', value: change, reason: 'Resultado económico del contrato con el exterior' }] },
        });
      }
    }
    if (ratio >= .75 || priorRatio < .75) continue;
    const partner = state.nations[deal.partner];
    const title = `La entrega de ${productName(deal.product)?.toLocaleLowerCase('es')} acordada con ${partner.name} queda por debajo de lo previsto`;
    const reason = delivery.reason === 'restriccion' ? 'Una restricción comercial limitó el intercambio.'
      : delivery.reason === 'oferta' ? 'El proveedor no dispuso de toda la cantidad pactada.' : delivery.reason === 'demanda'
        ? 'El comprador solo pudo utilizar parte de la cantidad pactada.' : 'La capacidad disponible en la ruta no permitió completar la entrega.';
    const reference: NewsReference = { kind: 'trade-agreement', id: deal.id };
    next = announcePublicRepercussion(next, { id: `${deal.id}/entrega/${delivery.period}`, title, kind: 'economia', references: [reference, ...diplomacyRefs(deal.partner)],
      coverage: { headline: title, summary: reason, category: 'diplomacia' }, changes: (prior?.valueUSD ?? delivery.valueUSD) > 5e6
        ? [{ issue: 'exteriores', attention: .9, satisfaction: -(1-ratio) * .56 }] : [] });
  }
  return next;
}

export function closeForeignService(state: GameState, plan: ForeignBudgetPlan, disbursed: Record<string, number>) {
  const office = state.exterior;
  if (!office || !state.exchange || office.lastClose === state.currentDate) return state;
  const paid = { payroll: plan.payroll ? clamp((disbursed.Personal ?? 0) / plan.payroll, 0, 1) : 1,
    service: executionFraction(plan, 'servicio', disbursed), maintenance: executionFraction(plan, 'representacion', disbursed),
    missions: executionFraction(plan, 'misiones', disbursed), training: executionFraction(plan, 'formacion', disbursed) };
  const { trainingTime, monthlyPlaces } = foreignWorkforceReading(state);
  const workforce = advanceProfessionalWorkforce(office.workforce, { authorized: authorizedForeignStaff(state), minimum: office.envoys.length,
    trainingTime, newPlaces: monthlyPlaces * plan.efficiency,
    fundedShare: Math.min(paid.payroll, paid.training), attrition: .0024 });
  const posts = Object.fromEntries(Object.entries(office.posts).map(([id, post]) => [id, { ...post,
    condition: clamp(post.condition + (Math.min(1, paid.maintenance) - .91) * .027, .32, 1) }]));
  const updated = { ...state, exterior: { ...office, paid, workforce, posts, lastClose: state.currentDate, paidLevels: office.levels } };
  return updateEnvoyCandidates(reactToDeliveries(executeMissions(executeOrdinaryDiplomacy(updated))));
}

export const foreignPostStatusImpact = (recall: ForeignPost['recall']) => recall === 'retirada' ? -4 : recall === 'consultas' ? -1.7 : .8;

export function changeForeignPostStatus(state: GameState, nation: string, recall: ForeignPost['recall']) {
  const office = state.exterior;
  const post = office?.posts[nation];
  const foreign = state.nations[nation];
  if (!office || !post || !foreign || post.recall === recall || !canTakeDirectExecutiveDecision(state) || !state.exchange) return state;
  const key = `representacion/${nation}`;
  const last = state.exchange.last[key];
  if (last && addMonths(last, 2) > state.currentDate) return state;
  if (recall === undefined && (bilateralRelation(state, nation) ?? 0) < 30) return state;
  const date = state.currentDate;
  const title = recall === 'retirada' ? `El Gobierno retira su representación en ${foreign.name}` : recall === 'consultas'
    ? `El Gobierno llama a consultas a su representación en ${foreign.name}` : `El Gobierno restablece su representación en ${foreign.name}`;
  const next = changeBilateralRelation({ ...state, exterior: { ...office, posts: { ...office.posts, [nation]: { ...post, recall } } },
    exchange: { ...state.exchange, last: { ...state.exchange.last, [key]: date } } }, nation, foreignPostStatusImpact(recall), title, 'actuacion');
  return addNews(next, [nationalNews(next, { id: `${key}/${date}`, headline: title, summary: recall
    ? 'El cambio reduce la actividad de la representación. Los acuerdos vigentes conservan sus condiciones.'
    : 'La representación vuelve a funcionar con las instalaciones y los recursos de que dispone.', category: 'diplomacia', references: diplomacyRefs(nation) })]);
}

export function foreignAdvice(state: GameState) {
  const office = state.exterior;
  if (!office || !state.exchange) return 'El servicio exterior aún no dispone de datos para valorar la situación.';
  const failed = state.exchange.agreements.find(deal => deal.contract && activeAgreement(deal, state.currentDate) && deal.deliveries?.at(-1)?.reason);
  if (failed) return `El último cierre mensual dejó entregas pendientes con ${state.nations[failed.partner].name}. Te sugiero revisar el acuerdo y valorar si conviene renegociar sus condiciones.`;
  if (office.paid.maintenance < .76) return 'La financiación que han recibido nuestras representaciones no cubre su funcionamiento ordinario. Podemos revisar esa partida antes de ampliar la red.';
  const exposure = state.exchange.products.flatMap(product => product.unit && product.dependence > .4 ? product.partners
    .filter(route => route.imports > 0 && !blocked(state, route.partner, product.id) && foreignExecutive(state.civic, route.partner))
    .map(route => ({ country: route.partner, product: product.id, value: route.imports * product.dependence })) : []).sort((a, b) => b.value - a.value)[0];
  return exposure ? `Dependemos del suministro de ${productName(exposure.product)?.toLocaleLowerCase('es')} procedente de ${state.nations[exposure.country].name}. Una reunión nos permitiría explorar entregas a plazo con ese proveedor.`
    : 'La red exterior funciona con los medios actuales. Puedes concentrar el trabajo en un objetivo concreto si quieres avanzar con mayor rapidez.';
}
