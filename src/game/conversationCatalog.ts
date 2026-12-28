import { ISSUES } from './civicData';
import { foreignConversationContext, foreignConversations, isForeignConversation } from './diplomacy/conversations';
import { meetingTurns, type MeetingTone, type MeetingTurn } from './meetingSession';
import { randomDraw } from './random';
import type { CivicIssue, GameState, PoliticalContact, ScheduledEvent } from './types';

export const CONVERSATION_FAMILIES = ['Acercamiento', 'Distendida', 'Política', 'Personal'] as const;
export type ConversationFamily = typeof CONVERSATION_FAMILIES[number];

export const CONVERSATION = {
  respeto: { family: 'Acercamiento', title: 'Mostrar respeto', cost: 7, description: 'Abre espacio para hablar aunque haya diferencias.' },
  trayectoria: { family: 'Acercamiento', title: 'Reconocer su trayectoria', cost: 11, description: 'Valora el trabajo y la experiencia que ya conoces de esta persona.' },
  'puntos-comunes': { family: 'Acercamiento', title: 'Buscar puntos en común', cost: 13, description: 'Explora en qué podéis entenderos.' },
  'limar-asperezas': { family: 'Acercamiento', title: 'Limar asperezas', cost: 14, description: 'Aborda la tensión que percibes entre vosotros.' },
  adular: { family: 'Acercamiento', title: 'Hacer un elogio', cost: 9, description: 'Un elogio puede agradar o parecer interesado, según el trato y el momento.' },
  cafe: { family: 'Distendida', title: 'Ofrecer un café', cost: 5, description: 'Un gesto de cortesía para hablar con más calma.' },
  charla: { family: 'Distendida', title: 'Charlar un rato', cost: 10, description: 'Deja un rato al margen de los asuntos del cargo.' },
  humor: { family: 'Distendida', title: 'Aligerar la conversación', cost: 9, description: 'Prueba con un comentario amable si el ambiente lo permite.' },
  escuchar: { family: 'Política', title: 'Escuchar sus preocupaciones', cost: 12, description: 'Pregunta por una prioridad real del interlocutor.' },
  debatir: { family: 'Política', title: 'Debatir sus prioridades', cost: 16, description: 'Intercambia argumentos sobre un asunto que le importa.' },
  actualidad: { family: 'Política', title: 'Hablar de actualidad', cost: 11, description: 'Invítale a compartir su lectura de la situación del país.' },
  explicar: { family: 'Política', title: 'Explicar la decisión', cost: 15, description: 'Habla sobre el expediente consultado y escucha su posición.' },
  ...foreignConversations,
  bienestar: { family: 'Personal', title: 'Interesarte por su bienestar', cost: 10, description: 'Pregunta cómo lleva su situación sin dar por supuesta la intimidad.' },
  preocupaciones: { family: 'Personal', title: 'Compartir una preocupación', cost: 14, description: 'Abre una conversación sobre las exigencias del cargo.' },
  consejo: { family: 'Personal', title: 'Pedir consejo personal', cost: 15, description: 'Pide su punto de vista sobre cómo estás llevando tu responsabilidad.' },
  amistad: { family: 'Personal', title: 'Reafirmar la amistad', cost: 16, description: 'Dedica tiempo a un vínculo que habéis ido construyendo.' },
  familia: { family: 'Personal', title: 'Dedicarle tiempo', cost: 15, description: 'Cuida a un allegado y comparte un momento fuera del trabajo.' },
} as const satisfies Record<string, { family: ConversationFamily; title: string; cost: number; description: string }>;

export type ConversationAction = keyof typeof CONVERSATION;
export const CONVERSATION_ACTIONS = Object.keys(CONVERSATION) as ConversationAction[];

export function isConversationAction(action: string): action is ConversationAction {
  return Object.hasOwn(CONVERSATION, action);
}

export function familiarVoice(person: PoliticalContact, relation: number): boolean {
  return !!person.familyRole || !person.foreignOffice && relation >= 76;
}

export function meetingGreeting(person: PoliticalContact, relation: number) {
  if (person.familyRole) return { opening: 'Qué bien que hayamos encontrado un rato.', reply: 'Sí. Tenía ganas de que habláramos con calma.' };
  if (familiarVoice(person, relation)) return { opening: 'Me alegro de verte. Pasa, por favor.', reply: 'Gracias. Me alegra que podamos vernos.' };
  if (relation < 37) return { opening: 'Gracias por venir. Aprecio que hayamos podido reunirnos.', reply: 'Gracias por recibirme. Le hablaré con franqueza.' };
  if (person.kind === 'ministro' || person.kind === 'asesor')
    return { opening: 'Adelante, por favor. Tenemos un rato para hablar.', reply: 'Gracias. ¿Por dónde quiere empezar?' };
  return { opening: 'Pase, por favor. Gracias por sacar tiempo para la reunión.', reply: 'Gracias por recibirme.' };
}

export function meetingFarewell(person: PoliticalContact, relation: number, change: number, turns: readonly MeetingTurn[]) {
  const familiar = familiarVoice(person, relation);
  const agreement = turns.some(turn => turn.decision === 'acuerdo');
  if (change <= -2 || turns.at(-1)?.tone === 'desfavorable') return {
    opening: familiar ? 'Lo dejamos aquí por hoy. Gracias por venir.' : 'Gracias por su tiempo. Dejaremos aquí la conversación por hoy.',
    reply: 'De acuerdo. Prefiero tomarme un tiempo antes de seguir hablando.',
  };
  if (change >= 2) return {
    opening: familiar ? 'Me ha gustado hablar contigo. Hasta pronto.' : 'Me alegra que hayamos podido hablar con calma. Hasta pronto.',
    reply: familiar ? 'A mí también. Seguimos en contacto.' : 'Se lo agradezco. Espero que podamos seguir hablando así.',
  };
  if (agreement) return { opening: 'Gracias. Seguiremos en contacto sobre lo acordado.', reply: 'De acuerdo. Hasta pronto.' };
  return { opening: familiar ? 'Gracias por venir. Seguimos hablando otro día.' : 'Gracias por su tiempo. Hasta la próxima.',
    reply: familiar ? 'Gracias. Nos vemos.' : 'Gracias por recibirme. Hasta la próxima.' };
}

const openings: Record<Exclude<ConversationAction, keyof typeof foreignConversations>, readonly [string, string]> = {
  respeto: ['Aprecio que haya aceptado venir. Me interesa entender su punto de vista.', 'Me alegro de que hayas venido. Quiero entender tu punto de vista.'],
  trayectoria: ['Me interesa lo que ha aprendido en su trayectoria. ¿Qué diría que le ha servido más?', 'Me interesa lo que has aprendido en estos años. ¿Qué dirías que te ha servido más?'],
  'puntos-comunes': ['¿Por dónde cree que podríamos empezar a entendernos?', '¿Por dónde crees que podríamos empezar a entendernos?'],
  'limar-asperezas': ['Me gustaría que pudiéramos hablar con más calma, incluso cuando discrepamos.', 'Me gustaría que pudiéramos hablar con más calma, incluso cuando discrepamos.'],
  adular: ['Tiene una manera de hacerse escuchar que le envidio.', 'Tienes una manera de hacerte escuchar que te envidio.'],
  cafe: ['Antes de empezar, ¿le apetece un café?', 'Antes de empezar, ¿te apetece un café?'],
  charla: ['Podemos dejar un momento los asuntos de trabajo. ¿Qué le gusta hacer cuando tiene la tarde para usted?', 'Dejemos un momento el trabajo. ¿Qué te gusta hacer cuando tienes la tarde para ti?'],
  humor: ['Nos han enseñado a empezar por lo difícil. ¿Y si hoy empezamos por lo fácil?', 'Nos han enseñado a empezar por lo difícil. ¿Y si hoy empezamos por lo fácil?'],
  escuchar: ['Quiero escuchar de primera mano qué le preocupa.', 'Quiero escuchar de primera mano qué te preocupa.'],
  debatir: ['Me interesa saber qué solución le parece razonable.', 'Me interesa saber qué solución te parece razonable.'],
  actualidad: ['¿Qué asunto del país cree que merece más atención?', '¿Qué asunto del país crees que merece más atención?'],
  explicar: ['Quería explicarle por qué se ha planteado esta decisión.', 'Quería explicarte por qué se ha planteado esta decisión.'],
  bienestar: ['¿Cómo lleva las cosas últimamente?', '¿Cómo llevas las cosas últimamente?'],
  preocupaciones: ['A veces cuesta poner distancia con el cargo. Me gustaría poder hablar de eso con usted.', 'A veces cuesta poner distancia con el cargo. Me gustaría poder hablar de eso contigo.'],
  consejo: ['Me vendría bien un consejo suyo. ¿Cómo pondría límites a un trabajo que siempre pide más?', 'Me vendría bien un consejo tuyo. ¿Cómo pondrías límites a un trabajo que siempre pide más?'],
  amistad: ['Agradezco la confianza que hemos ido construyendo.', 'Agradezco la confianza que hemos ido construyendo.'],
  familia: ['Quería que tuviéramos un rato para nosotros.', 'Quería que tuviéramos un rato para nosotros.'],
};

const responses: Record<ConversationFamily, Record<MeetingTone, readonly string[]>> = {
  Acercamiento: {
    favorable: ['Me parece bien. Podemos tratar nuestras diferencias con franqueza.', 'Agradezco que podamos hablar así. A veces basta con dejar que el otro termine.', 'Por mi parte, podemos seguir hablando en ese tono.'],
    neutro: ['Le escucho. Prefiero ver cómo seguimos a partir de aquí.', 'Está bien que lo hablemos. Todavía tengo algunas reservas.', 'Lo tendré en cuenta.'],
    desfavorable: ['Ahora mismo me cuesta tomarlo como un gesto sincero.', 'Preferiría que dejáramos ese asunto por hoy.', 'Me siento un poco a la defensiva con este tema.'],
  },
  Distendida: {
    favorable: ['Se agradece poder hablar un rato sin tanta formalidad.', 'Así se está más a gusto. Me alegro de que hayamos sacado este rato.', 'Eso me ha hecho sonreír. Sigamos un momento por ahí.'],
    neutro: ['Podemos hablar un poco. Después me gustaría volver al motivo de la cita.', 'Está bien. ¿Seguimos con lo que teníamos que tratar?', 'Gracias por preguntar. Hoy prefiero ir al asunto.'],
    desfavorable: ['Hoy no tengo mucho ánimo para bromas.', 'Preferiría centrarme en el motivo por el que vine.', 'Creo que ahora mismo nos vendría mejor hablar con calma.'],
  },
  Política: {
    favorable: ['Es un asunto que merece tiempo. Me alegra que podamos tratarlo sin prisas.', 'Me ayuda poder explicar qué me importa de ese asunto.', 'Podemos buscar una salida. Me interesa escuchar más sobre su posición.'],
    neutro: ['Entiendo el planteamiento. Sigo teniendo mis propias reservas.', 'Me parece bien hablarlo. Mi posición sobre el asunto sigue siendo la misma.', 'Hay partes que puedo entender. Necesito tiempo para valorar las demás.'],
    desfavorable: ['Con ese planteamiento me cuesta ver por dónde seguir.', 'Me parece que estamos pasando por alto parte del problema.', 'En este punto seguimos muy lejos. Prefiero decirlo con claridad.'],
  },
  Personal: {
    favorable: ['Te agradezco que podamos hablar de esto con tranquilidad.', 'Lo que más ayuda a veces es encontrar un rato para hablar sin prisas.', 'Me alegra que tengamos la confianza para plantearlo.'],
    neutro: ['Gracias por preguntar. Por ahora prefiero reservarme ese asunto.', 'Es una cuestión personal. Me quedo con que hemos podido hablarlo.', 'Lo pensaré con calma.'],
    desfavorable: ['Me incomoda un poco entrar en eso ahora.', 'Prefiero que hoy dejemos ahí los asuntos personales.', 'Necesito que me des algo de espacio con ese tema.'],
  },
};

const specificReplies: Partial<Record<ConversationAction, Record<MeetingTone, readonly string[]>>> = {
  cafe: {
    favorable: ['Sí, gracias. Nos vendrá bien empezar con calma.', 'Con mucho gusto. Podemos seguir hablando mientras lo tomamos.'],
    neutro: ['Gracias. Por ahora estoy bien.', 'Se agradece el ofrecimiento. Quizá más tarde.'],
    desfavorable: ['Prefiero empezar por el motivo de la cita.'],
  },
  adular: {
    favorable: ['Agradezco que se haya fijado. Me importa que mi trabajo se conozca.', 'Es amable de su parte decirlo.'],
    neutro: ['Gracias por el cumplido. ¿Qué quería comentarme?'],
    desfavorable: ['Los elogios me ponen en guardia. Prefiero que hablemos con franqueza.', 'Me resulta difícil saber dónde acaba el cumplido y dónde empieza la petición.'],
  },
  consejo: {
    favorable: ['Si me pide consejo, reservaría algún rato de la semana para poder desconectar de verdad.', 'Intentaría hablarlo también con alguien de confianza. Ayuda que te escuchen antes de decidir.'],
    neutro: ['No sé si tengo una respuesta. Quizá te sirva pensar qué asuntos puedes delegar.'],
    desfavorable: ['Es una cuestión muy suya. Prefiero no aconsejarle sobre eso.'],
  },
  familia: {
    favorable: ['Me alegra que podamos estar un rato juntos. Quiero saber cómo te encuentras.', 'Gracias por hacer sitio para nosotros. Me viene bien que podamos hablar con calma.'],
    neutro: ['Me alegra verte. Hoy me apetece estar un rato tranquilo.'],
    desfavorable: ['Ahora me cuesta hablar con calma. Dejemos un poco de espacio y volvemos a hablar otro día.'],
  },
};

const laterOpenings: Partial<typeof openings> = {
  cafe: ['¿Le apetece un café mientras seguimos hablando?', '¿Te apetece un café mientras seguimos hablando?'],
  respeto: ['Aprecio que podamos hablar de esto con franqueza. Quiero entender mejor su punto de vista.', 'Aprecio que podamos hablar de esto con franqueza. Quiero entender mejor tu punto de vista.'],
  humor: ['¿Y si hacemos un pequeño paréntesis? A veces un poco de humor ayuda a seguir hablando.', '¿Y si hacemos un pequeño paréntesis? A veces un poco de humor ayuda a seguir hablando.'],
};

const laterReplies: Partial<Record<ConversationAction, Partial<Record<MeetingTone, readonly string[]>>>> = {
  cafe: {
    favorable: ['Sí, gracias. Podemos seguir hablando mientras lo tomamos.', 'Me vendrá bien un café. Así seguimos un poco más a gusto.'],
    neutro: ['Gracias, por ahora estoy bien. Podemos seguir hablando.', 'Se agradece el ofrecimiento. Quizá más tarde.'],
    desfavorable: ['Se lo agradezco, pero prefiero que sigamos con lo que estábamos hablando.', 'Gracias, aunque en este momento prefiero que sigamos con el asunto.'],
  },
  adular: { neutro: ['Gracias por el cumplido. Volvamos a lo que hablábamos.'] },
};

function choose<T>(rows: readonly T[], seed: number, key: string, previous?: T): T {
  const alternatives = rows.length > 1 ? rows.filter(row => row !== previous) : rows;
  return alternatives[randomDraw(seed, key, alternatives.length)];
}

export function conversationLines(state: GameState, person: PoliticalContact, action: ConversationAction, issue: CivicIssue,
  key: string, tone: MeetingTone, relation: number, meeting: ScheduledEvent, subject?: string) {
  const seed = state.civic.seed;
  const family = CONVERSATION[action].family;
  const familiar = familiarVoice(person, relation);
  const turns = meetingTurns(meeting);
  const session = meeting.meeting?.session;
  const underway = turns.length > 0 || !!(session?.inheritedCost || session?.inheritedReplies?.length);
  const repeated = turns.filter(turn => turn.action === action);
  const prior = repeated.at(-1);
  const latest = turns.at(-1);
  const issueName = ISSUES[issue].toLocaleLowerCase('es');
  if (isForeignConversation(action)) {
    const topic = foreignConversationContext(state, person, action);
    return { opening: topic?.opening ?? '¿Qué aspecto de nuestras relaciones le preocupa?',
      reply: topic ? tone === 'favorable' ? `${topic.context} ${topic.agreeable}` : tone === 'neutro' ? topic.context
        : 'Entiendo que quiera plantearlo. Por ahora mi Gobierno tiene poco margen para entrar en ese asunto.' : 'Por ahora prefiero reservarme mi posición.' };
  }
  const lines = underway ? laterOpenings[action] ?? openings[action] : openings[action];
  let opening = lines[familiar ? 1 : 0];
  if (action === 'escuchar') opening = prior
    ? 'Quiero seguir con ese asunto. ¿Qué cree que sería lo más urgente?'
    : `Me interesa entender qué le preocupa más en materia de ${issueName}.`;
  if (action === 'explicar' && subject) opening = `Quiero explicar mejor la decisión sobre «${subject}».`;
  if (action === 'limar-asperezas' && latest?.tone === 'desfavorable')
    opening = familiar ? 'Lo que acabo de decir no ha ayudado. ¿Podemos hablarlo con calma?' : 'Lo que acabo de decir no ha ayudado. ¿Podemos volver a hablarlo con calma?';
  else if (prior && action !== 'escuchar') {
    const continuation = family === 'Acercamiento' && prior.tone === 'favorable'
      ? 'Me ha gustado poder hablar así. Me gustaría mantener ese trato.'
      : family === 'Personal' ? 'Quería volver un momento a lo que hablábamos antes.'
        : 'Volvamos a ese punto un momento. Me interesa lo que piensa.';
    opening = prior.opening === continuation ? opening : continuation;
  }
  const replies = (underway ? laterReplies[action]?.[tone] : undefined) ?? specificReplies[action]?.[tone] ?? responses[family][tone];
  let reply = choose(replies, seed, 'texto/' + key, latest?.reply);
  if ((action === 'escuchar' || action === 'actualidad') && !prior && tone !== 'desfavorable') {
    const interest = action === 'escuchar' ? 'Es una de mis prioridades.' : `Me preocupa especialmente ${issueName}.`;
    reply = `${interest} ${reply}`;
  } else if (family === 'Acercamiento' && prior && prior.tone === 'favorable' && tone === 'favorable') {
    reply = person.trait === 'conviccion' ? 'Sigo pensando lo mismo sobre nuestras diferencias. Me alegra que podamos hablar de ellas con respeto.'
      : 'Se nota que estamos hablando con más calma. Agradezco que haya vuelto a plantearlo.';
  }
  if (familiar) {
    opening = opening.replace(/le preocupa/g, 'te preocupa').replace(/Qué cree/g, 'Qué crees').replace(/lo que piensa/g, 'lo que piensas');
    reply = reply.replace('Se lo agradezco', 'Te lo agradezco').replace('Le escucho.', 'Te escucho.').replace('su posición', 'tu posición').replace('aconsejarle', 'aconsejarte')
      .replace('muy suya', 'muy tuya').replace('haya vuelto', 'hayas vuelto').replace('se haya fijado', 'te hayas fijado').replace('quería comentarme', 'querías comentarme');
  } else {
    reply = reply.replace('Te agradezco', 'Le agradezco').replace('te escuchen', 'le escuchen').replace('que me des', 'que me dé').replace('cómo te encuentras', 'cómo se encuentra');
  }
  return { opening, reply };
}
