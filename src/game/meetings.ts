import { addDays, formatClockTime } from './calendar';
import { personalPriority, randomDraw } from './characters';
import { GROUP_BY_ID, ISSUES, LAW_BY_ID } from './civicData';
import { addNews } from './news';
import { appointMinister } from './personnel';
import { recordCorruption } from './integrity';
import { explainTotal, policyPreference, relationshipExplanation, socialPosition } from './opinions';
import { billValue, clamp, currentValue, lawTitle, round1, round2, round3 } from './policies';
import type { GameState, MeetingAction, OpinionModifier, PoliticalContact } from './types';

export interface MeetingSubject {
  billId?: string;
  portfolioId?: string;
}

export const MEETING_ACTIONS: Record<MeetingAction, { title: string; description: string }> = {
  escuchar: { title: 'Escuchar sus preocupaciones', description: 'Conocer sus prioridades y mostrar disposición al diálogo.' },
  cafe: { title: 'Ofrecer un café', description: 'Crear un ambiente cordial durante el encuentro.' },
  adular: { title: 'Adular', description: 'Reconocer su trayectoria para mejorar la relación.' },
  pedir: { title: 'Solicitar apoyo', description: 'Pedir que respalde el proyecto seleccionado.' },
  negociar: { title: 'Negociar el alcance', description: 'Acercar la cantidad propuesta al valor vigente para conseguir un acuerdo.' },
  investigar: { title: 'Solicitar un expediente', description: 'Encargar un informe reservado. Estará listo en tres días y cuesta 2 M$.' },
  chantajear: { title: 'Chantajear con el expediente', description: 'Utilizar pruebas comprometedoras para exigir apoyo a una ley.' },
  sobornar: { title: 'Ofrecer un soborno', description: 'Ofrecer 50.000 $ de tu patrimonio por un apoyo. Puede denunciarte.' },
  condecorar: { title: 'Conceder una condecoración', description: 'Reconocer públicamente su labor. El abuso daña tu credibilidad.' },
  entrevista: { title: 'Proponer una entrevista', description: 'Explicar tu gestión en su medio de comunicación.' },
  calmar: { title: 'Pedir que desconvoque', description: 'Negociar el fin de una huelga o protesta de su organización.' },
  familia: { title: 'Dedicarle tiempo', description: 'Cuidar la relación familiar y reducir el estrés del Presidente.' },
  nombrar: { title: 'Proponer una cartera', description: 'Incorporar su perfil al ministerio elegido.' },
};

const BILL_ACTIONS: MeetingAction[] = ['pedir', 'negociar', 'chantajear', 'sobornar'];

function compromiseValue(state: GameState, billId: string): number {
  const bill = state.civic.bills.find(b => b.id === billId)!;
  const law = LAW_BY_ID[bill.lawId];
  const old = bill.originalValue ?? currentValue(state.civic, law.id);
  const raw = old + (billValue(bill) - old) * .6;
  return law.control ? round3(law.control.min + Math.round((raw - law.control.min) / law.control.step) * law.control.step) : .6;
}

export function meetingUnavailable(state: GameState, contact: PoliticalContact, action: MeetingAction, subject: MeetingSubject = {}): string | undefined {
  const org = GROUP_BY_ID[contact.affiliationId];
  if (state.civic.plenary.queue.length || state.civic.plenary.result) return 'El Presidente está en el pleno.';
  const today = contact.interactions.filter(i => i.date === state.currentDate);
  const bill = BILL_ACTIONS.includes(action) ? state.civic.bills.find(b => !subject.billId || b.id === subject.billId) : undefined;
  if (today.length >= 6) return 'Ha concluido el tiempo disponible para hoy. Podréis hablar mañana.';
  if (today.some(i => i.action === action && (!BILL_ACTIONS.includes(action) || i.billId === bill?.id))) return 'Ya habéis tratado este asunto hoy.';
  if (BILL_ACTIONS.includes(action)) {
    if (!bill) return 'Selecciona un proyecto en tramitación.';
    if (contact.kind === 'familia' || contact.kind === 'asesor' || contact.kind === 'reserva' || contact.kind === 'director') return 'Este interlocutor carece de representación pública sobre la ley.';
    if (contact.kind === 'parlamentario' && state.politics.brokenPactIds.includes(contact.affiliationId)) return 'Su grupo votará en contra tras la ruptura del pacto.';
    if (contact.kind === 'ministro' && state.civic.cabinet[LAW_BY_ID[bill.lawId].ministry] !== contact.id) return 'Este proyecto corresponde al titular de otra cartera.';
    if (bill.pledges.includes(contact.id)) return 'Ya ha comprometido su apoyo a esta ley.';
    if (action === 'negociar' && bill.amended) return 'El texto ya incorpora una negociación de alcance.';
    if (action === 'negociar') {
      const intermediate = compromiseValue(state, bill.id);
      if (intermediate === billValue(bill) || intermediate === bill.originalValue) return 'Para esta variante se necesita proponer otro texto desde el ministerio.';
    }
  }
  if (action === 'entrevista' && org?.category !== 'medio') return 'Esta opción corresponde a responsables de medios.';
  if (action === 'familia' && !contact.familyRole) return 'Esta opción corresponde a tus allegados.';
  if (action === 'calmar' && (!org || state.civic.organizations[org.id].mobilization === 'calma')) return 'Su organización no mantiene una movilización activa.';
  if (action === 'investigar' && state.civic.dossiers[contact.id]) return 'Ya hay un expediente de este personaje.';
  if (action === 'investigar' && state.nations[state.playerNationId].treasury < .002) return 'El Tesoro necesita 2 M$ para financiar el informe.';
  if (action === 'chantajear' && !(state.civic.dossiers[contact.id]?.leverage > 0)) return 'Necesitas un expediente con pruebas comprometedoras.';
  if (action === 'sobornar' && state.civic.president.wealth < .05) return 'Tu patrimonio personal es insuficiente.';
  if (action === 'condecorar' && contact.modifiers.some(m => m.id === 'medalla')) return 'Ya ha recibido una condecoración reciente.';
  if (action === 'nombrar') {
    if (!subject.portfolioId || !Object.hasOwn(state.civic.cabinet, subject.portfolioId)) return 'Elige la cartera que deseas ofrecerle.';
    if (state.civic.cabinet[subject.portfolioId] === contact.id) return 'Ya ocupa esta cartera.';
  }
}

export function meetingAssessment(state: GameState, contact: PoliticalContact, action: MeetingAction, subject: MeetingSubject = {}) {
  const relation = relationshipExplanation(state, contact).value;
  const bill = state.civic.bills.find(b => subject.billId ? b.id === subject.billId : true);
  const rows: OpinionModifier[] = [
    { id: 'base', label: 'Disposición a conversar', value: 35 },
    { id: 'relacion', label: 'Relación con el Presidente', value: round1((relation - 40) * .7) },
    { id: 'carisma', label: 'Carisma del Presidente', value: round1((state.civic.president.charisma - 50) * .2) },
    { id: 'fatiga', label: 'Estrés y salud del Presidente', value: -round1(state.civic.president.stress * .06 + (100 - state.civic.president.health) * .025) },
  ];
  if (action === 'escuchar' || action === 'familia' || action === 'investigar') return explainTotal([{ id: 'directa', label: 'Acción disponible', value: 100 }]);
  if (action === 'cafe') rows.push({ id: 'cortesia', label: 'Gesto de cortesía', value: 40 });
  if (action === 'adular') rows.push({ id: 'caracter', label: 'Receptividad a los cumplidos', value: contact.trait === 'orgullo' ? 38 : contact.trait === 'conviccion' ? -6 : 19 });
  if (bill && BILL_ACTIONS.includes(action)) {
    rows.push({ id: 'texto', label: 'Opinión sobre el texto', value: round1(policyPreference(contact, bill, state.civic, currentValue(state.civic, bill.lawId)).value * .65) });
    if (action === 'negociar') rows.push({ id: 'concesion', label: 'Concesión de alcance', value: contact.trait === 'pragmatismo' ? 26 : 16 });
  }
  if (action === 'sobornar') rows.push(
    { id: 'honradez', label: 'Resistencia a la corrupción', value: round1(35 - contact.integrity * .85) },
    { id: 'ambicion', label: 'Ambición personal', value: round1((contact.ambition - 50) * .2) },
  );
  if (action === 'chantajear') rows.push({ id: 'pruebas', label: 'Fuerza del expediente', value: (state.civic.dossiers[contact.id]?.leverage ?? 0) * .65 });
  if (action === 'nombrar') rows.push({ id: 'ambicion', label: 'Ambición y responsabilidad', value: contact.ambition * .3 });
  if (action === 'entrevista') rows.push({ id: 'editorial', label: 'Independencia editorial', value: contact.trait === 'conviccion' ? -6 : 10 });
  if (action === 'condecorar') rows.push({ id: 'reconocimiento', label: 'Reconocimiento público', value: 30 });
  if (action === 'calmar') rows.push({ id: 'conviccion', label: 'Coste de desconvocar', value: contact.trait === 'conviccion' ? -15 : 5 });
  return explainTotal(rows, 3, 97);
}

export function holdMeeting(state: GameState, contactId: string, action: MeetingAction, subject: MeetingSubject = {}): GameState {
  const contact = state.civic.contacts.find(c => c.id === contactId);
  if (!contact || state.phase !== 'playing' || !MEETING_ACTIONS[action] || meetingUnavailable(state, contact, action, subject)) return state;
  const bill = BILL_ACTIONS.includes(action) ? state.civic.bills.find(b => !subject.billId || b.id === subject.billId) : undefined;
  const roll = randomDraw(state.civic.seed, `audiencia/${contact.id}/${state.currentDate}/${action}/${bill?.id ?? ''}`);
  const success = roll < meetingAssessment(state, contact, action, subject).value;
  let civic = { ...state.civic, president: { ...state.civic.president }, organizations: { ...state.civic.organizations }, dossiers: { ...state.civic.dossiers } };
  let reply = '';
  let relationship = 0;
  let scandal = false;
  let nextNation = state.nations[state.playerNationId];
  let label = MEETING_ACTIONS[action].title;
  let duration = 21;
  switch (action) {
    case 'escuchar':
      reply = `Le agradezco que me reciba. Me gustaría hablar de ${ISSUES[personalPriority(civic, contact)].toLocaleLowerCase('es')}.`;
      relationship = 3;
      break;
    case 'cafe':
      reply = success ? 'Gracias. Siempre es más fácil hablar en un ambiente cordial.' : 'Prefiero que vayamos directamente al asunto.';
      relationship = success ? 2 : 0;
      duration = 7;
      break;
    case 'adular':
      reply = success ? 'Le agradezco que reconozca mi trabajo.' : 'Los cumplidos no cambian mis prioridades.';
      relationship = success ? (contact.trait === 'orgullo' ? 7 : 4) : -2;
      break;
    case 'pedir':
      reply = success ? (contact.kind === 'parlamentario' ? 'Recomendaré el sí a mi grupo. Mi influencia tiene sus límites.' : 'Defenderé esta medida ante nuestra organización.') : 'Con estas condiciones no comprometeré mi apoyo.';
      relationship = success ? 2 : -1;
      break;
    case 'negociar':
      reply = success ? 'Acepto una reforma gradual. Apoyaré el texto con ese cambio.' : 'La concesión no resuelve nuestras diferencias.';
      relationship = success ? 5 : -1;
      if (success && bill) {
        const value = compromiseValue(state, bill.id);
        civic.bills = civic.bills.map(b => b.id === bill.id ? { ...b, value, amended: true } : b);
      }
      break;
    case 'investigar':
      civic.dossiers[contactId] = { status: 'pendiente', dueDate: addDays(state.currentDate, 3), leverage: 0 };
      nextNation = { ...nextNation, treasury: round3(nextNation.treasury - .002) };
      reply = 'La jefatura de seguridad entregará el informe reservado en tres días.';
      break;
    case 'chantajear':
      reply = success ? 'Tiene mi apoyo. Pero recordaré la amenaza.' : 'Haré públicas estas presiones.';
      relationship = success ? -18 : -27;
      scandal = !success;
      duration = 90;
      break;
    case 'sobornar':
      civic.president.wealth = round2(civic.president.wealth - .05);
      reply = success ? 'De acuerdo. Puede contar con mi influencia.' : 'Esto es un intento de corrupción. Lo denunciaré.';
      relationship = success ? 5 : -28;
      scandal = !success;
      duration = 90;
      break;
    case 'condecorar':
      reply = success ? 'Es un honor recibir esta distinción.' : 'Prefiero mantener mi independencia.';
      relationship = success ? 9 : -1;
      label = 'Condecoración del Presidente';
      duration = 180;
      if (success && civic.contacts.filter(c => c.modifiers.some(m => m.id === 'medalla')).length >= 3) {
        civic.president.modifiers = [...civic.president.modifiers.filter(m => m.id !== 'medallas'), { id: 'medallas', label: 'Abuso de condecoraciones', value: -2, expiresOn: addDays(state.currentDate, 30) }];
      }
      break;
    case 'entrevista':
      reply = success ? 'Emitiremos la entrevista. Las preguntas las decide nuestra redacción.' : 'Nuestra redacción rechaza la entrevista por ahora.';
      if (success) civic.president.modifiers = [...civic.president.modifiers.filter(m => m.id !== `entrevista-${contactId}`), {
        id: `entrevista-${contactId}`, label: `Entrevista en ${GROUP_BY_ID[contact.affiliationId].name}`, value: round1(1 + contact.charisma / 80), expiresOn: addDays(state.currentDate, 10),
      }];
      relationship = success ? 1 : -1;
      break;
    case 'calmar':
      reply = success ? 'Desconvocaremos la movilización y volveremos a la mesa de diálogo.' : 'La movilización continuará. Necesitamos medidas concretas.';
      relationship = success ? 4 : -2;
      if (success) civic.organizations[contact.affiliationId] = { ...civic.organizations[contact.affiliationId], mobilization: 'calma', until: undefined, lastActionDate: state.currentDate };
      break;
    case 'familia':
      reply = 'Me alegra que encontremos un momento para nosotros.';
      relationship = 5;
      civic.contacts = civic.contacts.map(c => c.id === contactId ? { ...c, modifiers: c.modifiers.filter(m => m.id !== 'ausencia-familiar') } : c);
      civic.president.stress = clamp(civic.president.stress - 5);
      civic.president.health = clamp(civic.president.health + .4);
      break;
    case 'nombrar':
      reply = success ? 'Acepto la responsabilidad. Tendremos que trabajar juntos.' : 'No acepto la cartera en estas condiciones.';
      relationship = success ? 12 : -1;
      if (success && subject.portfolioId) {
        civic = appointMinister(civic, state.politics, contact.id, subject.portfolioId, addDays(state.currentDate, 60));
        if (contact.familyRole || contact.kind === 'asesor' || contact.formerAdvisor) {
          civic = recordCorruption(civic, state.currentDate, `favoritismo-${contact.id}`, `Nombramiento del círculo personal · ${contact.name}`, contact.familyRole ? 18 : 12);
        }
        const replacement = contact.postId && civic.contacts.find(c => c.id !== contactId && c.postId === contact.postId);
        if (replacement) reply += ` ${replacement.name} ocupará mi puesto anterior.`;
      }
      break;
  }
  if (success && bill) {
    civic.bills = civic.bills.map(b => b.id === bill.id ? { ...b, pledges: [...b.pledges, contactId] } : b);
  }
  if (success && bill && action === 'negociar') {
    const revised = civic.bills.find(b => b.id === bill.id)!;
    civic.contacts = civic.contacts.map(c => ({ ...c, modifiers: c.modifiers.map(m => m.id === `propuesta-${bill.id}`
      ? { ...m, value: round1(socialPosition(c, revised, civic) * .07), detail: lawTitle(revised) } : m) }));
  }
  const modifierId = action === 'condecorar' ? 'medalla' : `audiencia-${action}`;
  civic.contacts = civic.contacts.map(c => c.id === contactId ? {
    ...c, modifiers: [...c.modifiers.filter(m => m.id !== modifierId), { id: modifierId, label, value: relationship, expiresOn: addDays(state.currentDate, duration) }],
    interactions: [...c.interactions, { date: state.currentDate, action, reply, success, billId: bill?.id }].slice(-48),
    lastMeeting: { date: state.currentDate, reply },
  } : c);
  let next: GameState = { ...state, civic, nations: { ...state.nations, [nextNation.id]: nextNation },
    agenda: state.agenda.map(e => {
      const amended = civic.bills.find(b => b.id === e.linkedEntityId);
      return amended && e.kind === 'votacion_ley' ? { ...e, title: lawTitle(amended) } : e;
    }) };
  if (contact.kind === 'parlamentario') {
    next.politics = { ...next.politics, parties: next.politics.parties.map(p => p.id === contact.affiliationId ? {
      ...p, relationWithPlayer: Math.round(relationshipExplanation(next, civic.contacts.find(c => c.id === contactId)!).value),
    } : p) };
  }
  if (action === 'entrevista' && success) {
    next = addNews(next, [{
      id: `news-entrevista-${contactId}-${state.currentDate}`, date: state.currentDate, time: formatClockTime(state.minutesOfDay),
      scope: 'nacional', category: 'politica', nationId: nextNation.id, nationName: nextNation.name,
      headline: `El Presidente concede una entrevista a ${GROUP_BY_ID[contact.affiliationId].name}`,
      summary: 'La intervención pública refuerza temporalmente la presencia del Gobierno en el debate.',
      impacts: ['Cobertura mediática durante 10 días'],
    }]);
  }
  if (scandal) {
    const incidentId = `${contactId}-${action}-${bill?.id}-${state.currentDate}`;
    civic.president.modifiers = [...civic.president.modifiers, { id: `escandalo-${incidentId}`, label: `Denuncia de ${contact.name}`, value: -4, expiresOn: addDays(state.currentDate, 60) }];
    next = { ...next, leader: { ...state.leader, popularity: clamp(state.leader.popularity - 4) } };
    const nation = nextNation;
    next = addNews(next, [{
      id: `news-presiones-${incidentId}`, date: state.currentDate, time: formatClockTime(state.minutesOfDay),
      scope: 'nacional', category: 'politica', nationId: nation.id, nationName: nation.name,
      headline: `${contact.name} denuncia presiones del Presidente`, summary: reply,
      impacts: ['Popularidad −4', 'La denuncia pesa durante 60 días'],
    }]);
  }
  if (action === 'sobornar' || (action === 'chantajear' && scandal)) {
    next = { ...next, civic: recordCorruption(next.civic, state.currentDate, `presiones-${contactId}`, `${scandal ? 'Denuncia pública' : 'Sospechas de trato de favor'} · ${contact.name}`, scandal ? 20 : 6) };
  }
  return next;
}
