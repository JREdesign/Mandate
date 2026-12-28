import { addMonths, daysBetween } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { foreignExecutive } from '../foreignLeaders';
import { announcePublicRepercussion } from '../repercussions';
import type { GameState, NewsReference } from '../types';
import { activeAgreement, bilateralRelation, changeBilateralRelation } from './relations';
import { changeForeignPostStatus } from './operations';

export const foreignActions = {
  felicitar: 'Enviar felicitaciones', apoyar: 'Declarar apoyo a la cooperación', condenar: 'Condenar una restricción',
  protestar: 'Presentar una protesta', explicaciones: 'Solicitar explicaciones', convocar: 'Convocar a la representación extranjera',
  consultas: 'Llamar a consultas a nuestra representación', retirar: 'Retirar nuestra representación', restablecer: 'Restablecer nuestra representación',
} as const;
export type ForeignAction = keyof typeof foreignActions;
const recurrence = (action: ForeignAction, country: string) => `diplomacia/${action}/${country}`;

function circumstances(state: GameState, country: string) {
  const leader = foreignExecutive(state.civic, country);
  const agreements = state.exchange?.agreements.filter(deal => deal.partner === country && activeAgreement(deal, state.currentDate)) ?? [];
  return { leader, newLeader: leader && daysBetween(leader.asOf, state.currentDate) <= 45,
    newCooperation: agreements.find(deal => ['cooperacion', 'alianza', 'promocion-inversion'].includes(deal.kind)
      && daysBetween(deal.announced, state.currentDate) <= 75),
    shock: state.exchange?.shocks.find(event => event.target === country && ['restriccion', 'interrupcion'].includes(event.kind)),
    issue: agreements.find(deal => deal.deliveries?.at(-1)?.reason) };
}

export function foreignActionProblem(state: GameState, nation: string, action: ForeignAction) {
  if (!state.exterior || !state.exchange || !canTakeDirectExecutiveDecision(state)) return 'La actuación requiere autoridad ejecutiva.';
  if (bilateralRelation(state, nation) === undefined || !Object.hasOwn(foreignActions, action)) return 'No hay un destino válido para esta actuación.';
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
  const since = state.exchange.last[recurrence(action, nation)];
  if (since && addMonths(since, 3) > state.currentDate) return 'Ya ordenaste esta actuación durante los últimos tres meses.';
}

export function performForeignAction(state: GameState, country: string, action: ForeignAction): GameState {
  if (foreignActionProblem(state, country, action)) return state;
  if (action === 'consultas' || action === 'retirar' || action === 'restablecer')
    return changeForeignPostStatus(state, country, action === 'consultas' ? 'consultas' : action === 'retirar' ? 'retirada' : undefined);
  const { currentDate: date } = state;
  const key = recurrence(action, country);
  const exchange = { ...state.exchange!, last: { ...state.exchange!.last, [key]: date } };
  const nation = state.nations[country].name;
  const id = `${key}/${date}`;
  const matter = circumstances(state, country);
  const refs: NewsReference[] = [{ kind: 'nation', id: country }, { kind: 'ministry-tab', id: 'exteriores/diplomacia' },
    ...(matter.issue ? [{ kind: 'trade-agreement' as const, id: matter.issue.id }] : [])];
  const positive = action === 'felicitar' || action === 'apoyar';
  const quiet = action === 'explicaciones' || action === 'convocar' || action === 'felicitar';
  const title = `${foreignActions[action]} · ${nation}`;
  const updated = changeBilateralRelation({ ...state, exchange }, country, positive ? .8 : quiet ? -.3 : -1.65, foreignActions[action]);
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

