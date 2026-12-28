import { formatCalendarDateLong } from '../calendar';
import { productName } from '../exchange/policy';
import { foreignExecutive } from '../foreignLeaders';
import type { GameState, PoliticalContact } from '../types';
import { activeAgreement, bilateralRelation } from './relations';

export const foreignConversations = {
  'vinculo-bilateral': { family: 'Política', title: 'Hablar de la relación bilateral', cost: 12, description: 'Escucha cómo ve el trato entre los dos gobiernos.' },
  'cooperacion-economica': { family: 'Política', title: 'Explorar cooperación económica', cost: 14, description: 'Aborda los intercambios que ya sostienen los dos países.' },
  'asuntos-exteriores': { family: 'Política', title: 'Hablar de asuntos internacionales', cost: 11, description: 'Permite conocer la posición general del otro Gobierno.' },
  'diferencias-exteriores': { family: 'Política', title: 'Tratar las diferencias diplomáticas', cost: 15, description: 'Pide aclaraciones sobre restricciones, tensiones o dificultades de cumplimiento.' },
  'preparar-acuerdos': { family: 'Política', title: 'Sentar las bases de un acuerdo', cost: 13, description: 'Habla de compromisos pendientes y del alcance de una posible oferta.' },
} as const;
export type ForeignConversation = keyof typeof foreignConversations;

export function isForeignConversation(action: string): action is ForeignConversation {
  return Object.hasOwn(foreignConversations, action);
}

export function meetingPartner(state: GameState, person: PoliticalContact) {
  return person.foreignOffice?.offices.find(office => foreignExecutive(state.civic, office.nationId)?.person.id === person.id)?.nationId;
}

export function foreignConversationContext(state: GameState, person: PoliticalContact, action: ForeignConversation) {
  const country = meetingPartner(state, person);
  if (!country) return;
  const relation = bilateralRelation(state, country) ?? 50;
  const agreement = state.exchange?.agreements.filter(deal => deal.partner === country && activeAgreement(deal, state.currentDate))
    .sort((a, b) => a.end.localeCompare(b.end));
  const issue = agreement?.find(deal => deal.deliveries?.at(-1)?.reason || deal.kind === 'embargo');
  const shock = state.exchange?.shocks.find(shock => shock.target === country && ['restriccion', 'crisis', 'interrupcion'].includes(shock.kind));
  const flow = state.exchange?.products.map(product => ({ product, trade: product.partners.filter(route => route.partner === country)
    .reduce((sum, route) => sum + route.imports + route.exports, 0) })).filter(row => row.trade > 0).sort((a, b) => b.trade - a.trade)[0];
  const product = flow && productName(flow.product.id)?.toLocaleLowerCase('es');
  const name = state.nations[country].name;
  const data = (opening: string, context: string, agreeable: string) => ({ opening, context, agreeable, country, preference: (relation - 50) * .32 });
  switch (action) {
    case 'vinculo-bilateral': return data('¿Cómo valora el trato entre nuestros gobiernos?', relation < 41
      ? 'El trato es difícil. Conviene aclarar qué espera cada parte antes de comprometerse.' : relation > 60
        ? 'Tenemos una relación que permite hablar con franqueza sobre nuevas formas de cooperación.' : 'Mantenemos el contacto. Todavía debemos concretar en qué nos interesa trabajar juntos.',
      'Podemos dar continuidad a esta conversación en los próximos meses.');
    case 'cooperacion-economica': return data('¿En qué intercambio cree que podríamos avanzar?', product
      ? `El comercio de ${product} ya tiene peso entre nuestros países. Es un buen punto de partida para examinar qué puede ofrecer cada parte.`
      : 'Aún tenemos poco comercio directo. Antes de hablar de cantidades deberíamos comprobar si hay una ruta y empresas interesadas.',
      'Estoy dispuesto a estudiar una oferta concreta.');
    case 'asuntos-exteriores': return data('¿Qué asunto internacional le preocupa ahora mismo?', shock
      ? `La situación económica de ${name} exige cautela. Debemos concentrarnos en los compromisos que podamos sostener.`
      : agreement?.some(deal => deal.kind === 'alianza') ? 'Nuestro compromiso de alianza nos da una base para mantener el contacto cuando cambien las circunstancias.'
        : 'Por ahora me interesa que nuestros Gobiernos puedan hablar con regularidad, incluso cuando sus prioridades sean distintas.',
      'Agradezco que podamos plantearlo directamente.');
    case 'diferencias-exteriores': return data('¿Podemos hablar de las dificultades entre nuestros países?', issue?.kind === 'embargo'
      ? 'La restricción comercial sigue vigente. Cualquier arreglo tendrá que abordar primero qué intercambios puede autorizar cada parte.'
      : issue ? 'Las últimas entregas quedaron por debajo de lo firmado. Necesitamos condiciones que las empresas puedan cumplir.'
        : shock ? 'Lo que está ocurriendo en el mercado afecta al trato entre los dos países. Conviene revisar qué margen de actuación hay.'
          : 'Si surge una diferencia concreta, prefiero que nuestros equipos puedan tratarla directamente.',
      'Podemos pedir a nuestros equipos que mantengan abierto el diálogo.');
    case 'preparar-acuerdos': {
      const contract = agreement?.find(deal => deal.contract);
      return data('¿Qué condiciones le permitirían empezar a negociar?', contract
        ? `El contrato en vigor vence el ${formatCalendarDateLong(contract.end)}. Podemos empezar por revisar sus entregas y la cantidad que cada parte puede sostener.`
        : 'Me ayudaría conocer el alcance y la duración de lo que propone. Así podremos comprobar qué está al alcance de nuestros gobiernos.',
      'Si me presenta las condiciones por escrito, podemos examinarlas en esta misma reunión.');
    }
  }
}
