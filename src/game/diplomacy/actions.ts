import { addMonths, daysBetween } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { foreignExecutive } from '../foreignLeaders';
import { announcePublicRepercussion } from '../repercussions';
import type { GameState, NewsReference } from '../types';
import { activeAgreement, bilateralImpact, bilateralRelation, changeBilateralRelation } from './relations';
import { changeForeignPostStatus, foreignPostStatusImpact } from './operations';
import { representationStatusShare } from './service';

export const foreignActions = {
  elogiar: 'Alabanzas en la prensa', felicitar: 'Enviar felicitaciones', apoyar: 'Declarar apoyo a la cooperación', condenar: 'Condenar una restricción',
  protestar: 'Presentar una protesta', explicaciones: 'Solicitar explicaciones', convocar: 'Convocar a la representación extranjera',
  consultas: 'Llamar a consultas a nuestra representación', retirar: 'Retirar nuestra representación', restablecer: 'Restablecer nuestra representación',
} as const;
export type ForeignAction = keyof typeof foreignActions;
export const foreignActionGroups = [
  { title: 'Acercamiento y cooperación', actions: ['elogiar', 'felicitar', 'apoyar'] },
  { title: 'Comunicación y protesta', actions: ['explicaciones', 'convocar', 'protestar', 'condenar'] },
  { title: 'Nuestra representación', actions: ['consultas', 'retirar', 'restablecer'] },
] as const;
export const foreignActionPurpose: Record<ForeignAction, string> = {
  elogiar: 'La Presidencia elogia públicamente la relación con el país.',
  felicitar: 'Envía un saludo oficial por vía privada al nuevo Gobierno.',
  apoyar: 'Respalda públicamente una cooperación, alianza o promoción de inversiones acordada hace poco.',
  explicaciones: 'Solicita en privado aclaraciones sobre una restricción o una incidencia en los intercambios.',
  convocar: 'Cita por vía diplomática a la representación extranjera para tratar una interrupción o una incidencia reciente.',
  protestar: 'Hace público el desacuerdo por una interrupción, restricción o incidencia en un acuerdo.',
  condenar: 'Manifiesta el rechazo oficial a una restricción exterior que siga vigente.',
  consultas: 'Llama a consultas a nuestra representación para responder a una dificultad reciente.',
  retirar: 'Suspende la actividad de nuestra representación ante una situación que afecta a los intercambios.',
  restablecer: 'Reanuda la actividad de nuestra representación cuando la relación alcanza al menos 30 puntos.',
};
const postStatusActions = { consultas: 'consultas', retirar: 'retirada', restablecer: undefined } as const;
const recurrence = (action: ForeignAction, country: string) => `diplomacia/${action}/${country}`;
const REPEAT_MONTHS = 3;
const isPostAction = (action: ForeignAction): action is keyof typeof postStatusActions => Object.hasOwn(postStatusActions, action);
const isPositiveAction = (action: ForeignAction) => action === 'felicitar' || action === 'apoyar';
const isQuietAction = (action: ForeignAction) => action === 'explicaciones' || action === 'convocar' || action === 'felicitar';

/** Use the ordinary recurrence dates. By the time a country can be praised again, its previous entry has recovered. */
function praisePoints(state: GameState) {
  let weight = 0;
  for (const [key, since] of Object.entries(state.exchange?.last ?? {})) {
    if (!key.startsWith(recurrence('elogiar', '')) || since > state.currentDate) continue;
    const expires = addMonths(since, REPEAT_MONTHS);
    if (expires > state.currentDate) weight += daysBetween(state.currentDate, expires) / daysBetween(since, expires);
  }
  return Math.round(Math.max(0, 1 - weight / 3) * 100) / 100;
}

function actionPoints(state: GameState, action: ForeignAction) {
  if (action === 'elogiar') return praisePoints(state);
  if (isPostAction(action)) return foreignPostStatusImpact(postStatusActions[action]);
  return isPositiveAction(action) ? .8 : isQuietAction(action) ? -.3 : -1.65;
}

function circumstances(state: GameState, country: string) {
  const leader = foreignExecutive(state.civic, country);
  const agreements = state.exchange?.agreements.filter(deal => deal.partner === country && activeAgreement(deal, state.currentDate)) ?? [];
  return { leader, newLeader: leader && daysBetween(leader.asOf, state.currentDate) <= 45,
    newCooperation: agreements.find(deal => ['cooperacion', 'alianza', 'promocion-inversion'].includes(deal.kind)
      && daysBetween(deal.announced, state.currentDate) <= 75),
    shock: state.exchange?.shocks.find(event => event.target === country && ['restriccion', 'interrupcion'].includes(event.kind)
      && event.start <= state.currentDate && state.currentDate < event.end),
    issue: agreements.find(deal => deal.deliveries?.at(-1)?.reason) };
}

function foreignActionProblem(state: GameState, nation: string, action: ForeignAction, impact: number) {
  if (!state.exterior || !state.exchange || !canTakeDirectExecutiveDecision(state)) return 'La actuación requiere autoridad ejecutiva.';
  if (bilateralRelation(state, nation) === undefined || !Object.hasOwn(foreignActions, action)) return 'No hay un destino válido para esta actuación.';
  const since = state.exchange.last[recurrence(action, nation)];
  if (action === 'elogiar') {
    if (state.constitution.provisions.expresion === 'controlada') return 'Las reglas vigentes impiden este pronunciamiento público.';
    if (since && addMonths(since, REPEAT_MONTHS) > state.currentDate) return 'Ya elogiaste públicamente a este país durante los últimos tres meses.';
    if (!impact) return 'Los elogios recientes han perdido fuerza. Deja pasar tiempo para que otra declaración tenga efecto.';
    return;
  }
  const matters = circumstances(state, nation);
  const weakness = matters.shock || matters.issue;
  if (action === 'felicitar' && !matters.newLeader) return 'Se envía tras un relevo reciente en la jefatura del Gobierno de ese país.';
  if (action === 'apoyar' && !matters.newCooperation) return 'Hace falta un acuerdo reciente de cooperación, alianza o promoción de inversiones.';
  if (action === 'condenar' && matters.shock?.kind !== 'restriccion') return 'Solo puede condenarse una restricción exterior que siga vigente.';
  if (['explicaciones', 'protestar', 'convocar', 'consultas', 'retirar'].includes(action) && !weakness)
    return 'Hace falta una restricción, interrupción o incidencia reciente en un acuerdo.';
  if (['consultas', 'retirar', 'restablecer'].includes(action)) {
    const post = state.exterior.posts[nation];
    const last = state.exchange.last[`representacion/${nation}`];
    if (!post) return 'No hay representación en este país.';
    if (action === 'restablecer' && (!post.recall || (bilateralRelation(state, nation) ?? 0) < 30))
      return 'La representación debe estar retirada o en consultas y la relación debe alcanzar al menos 30 puntos.';
    if (action === 'consultas' && post.recall || action === 'retirar' && post.recall === 'retirada') return 'La representación ya está en esa situación.';
    if (last && addMonths(last, 2) > state.currentDate) return 'La situación de la representación se cambió hace menos de dos meses.';
  }
  if (since && addMonths(since, REPEAT_MONTHS) > state.currentDate) return 'Ya ordenaste esta actuación durante los últimos tres meses.';
}

export function performForeignAction(state: GameState, country: string, action: ForeignAction): GameState {
  const impact = actionPoints(state, action);
  if (foreignActionProblem(state, country, action, impact)) return state;
  if (isPostAction(action)) return changeForeignPostStatus(state, country, postStatusActions[action]);
  const { currentDate: date } = state;
  const key = recurrence(action, country);
  const exchange = { ...state.exchange!, last: { ...state.exchange!.last, [key]: date } };
  const nation = state.nations[country].name;
  const id = `${key}/${date}`;
  if (action === 'elogiar') {
    const presidentId = state.constitution.playerPersonId;
    const speaker = state.civic.contacts.find(person => person.id === presidentId)?.name ?? 'La Presidencia';
    const headline = `${speaker} elogia la relación con ${nation}`;
    const next = changeBilateralRelation({ ...state, exchange }, country, impact, foreignActions[action], 'actuacion');
    return announcePublicRepercussion(next, { id, title: headline, kind: 'declaracion', references: [
      { kind: 'nation', id: country }, { kind: 'person', id: presidentId }, { kind: 'ministry-tab', id: `exteriores/diplomacia/${country}` },
    ], coverage: { headline, summary: `${speaker} valoró públicamente el trato entre ambos países y expresó su deseo de mantener abierto el diálogo.`, category: 'diplomacia' },
    changes: [{ issue: 'exteriores', attention: .65 * impact, satisfaction: .2 * impact }] });
  }
  const matter = circumstances(state, country);
  const refs: NewsReference[] = [{ kind: 'nation', id: country }, { kind: 'ministry-tab', id: `exteriores/diplomacia/${country}` },
    ...(matter.issue ? [{ kind: 'trade-agreement' as const, id: matter.issue.id }] : [])];
  const positive = isPositiveAction(action);
  const quiet = isQuietAction(action);
  const title = `${foreignActions[action]} · ${nation}`;
  const updated = changeBilateralRelation({ ...state, exchange }, country, impact, foreignActions[action], 'actuacion');
  const motive = positive ? action === 'felicitar' ? 'Exteriores transmitió las felicitaciones oficiales tras el relevo de Gobierno.'
    : 'La declaración expresa el respaldo del Gobierno al acuerdo reciente de cooperación.'
    : matter.shock?.kind === 'restriccion' ? 'Exteriores ha trasladado su preocupación por la restricción comercial que afecta a los intercambios.'
      : 'Exteriores ha pedido aclarar las dificultades que afectan al intercambio entre ambos países.';
  if (quiet) {
    const senderId = state.civic.cabinet.exteriores;
    return { ...updated, civic: { ...updated.civic, messages: [{ id, senderId, date, title, body: motive,
      topic: 'Asuntos Exteriores', references: refs }, ...updated.civic.messages] } };
  }
  const headline = action === 'apoyar' ? `El Gobierno respalda la cooperación con ${nation}`
    : action === 'protestar' ? `El Gobierno traslada una protesta a ${nation}` : `El Gobierno condena las restricciones de ${nation}`;
  return announcePublicRepercussion(updated, { id, title: headline, kind: 'declaracion', references: refs,
    coverage: { headline, summary: motive, category: 'diplomacia' }, changes: [{ issue: 'exteriores', attention: .65, satisfaction: positive ? .2 : -.3 }] });
}

export function foreignActionForecast(state: GameState, country: string, action: ForeignAction) {
  const impact = actionPoints(state, action);
  const representation = isPostAction(action) ? representationStatusShare(postStatusActions[action]) : undefined;
  return { problem: foreignActionProblem(state, country, action, impact), points: bilateralImpact(state, country, impact),
    public: !isQuietAction(action), representation, praisePoints: action === 'elogiar' ? impact : undefined };
}

