import { post } from './finance/ledger';
import { recordBillDebate } from './billRelations';
import { executeDebt } from './finance/debt';
import { financeActionOffered, financeMeetingActions, isFinanceAction, negotiationQuote, sameNegotiatedQuote,
  type FinanceConfirmation } from './finance/negotiation';
import { addDays } from './calendar';
import { activeAppointment } from './appointments';
import { CONVERSATION, isConversationAction } from './conversationCatalog';
import { contactReferences, isForeignContact, partyMembership, recruitmentUnavailable } from './affiliations';
import { personalPriority, playerCharacter, randomDraw } from './characters';
import { LAW_BY_ID } from './civicData';
import { organizationById } from './organizations';
import { companyIdFromPost, underPublicControl } from './enterprises/queries';
import { addNews, nationalNews } from './news';
import { getMinistryTitle, MINISTRIES } from './ministries';
import { appointmentIncompatibility, appointmentPostTitle, canDismiss, CHIEF_OF_STAFF_POST, formalizeAppointment, postHolder } from './personnel';
import { corruptionIndex, recordCorruption } from './integrity';
import { pendingCriticalNotice } from './interruptions';
import { explainTotal, policyPreference, relationshipExplanation } from './opinions';
import { applyPersonalMovements, personalBalanceUSD } from './personalFinances';
import { billValue, clamp, currentValue, lawTitle, round1, round3, taxProposal } from './policies';
import { announcePublicRepercussion, scheduleRepercussion } from './repercussions';
import { isReformMatter, parliamentaryMatters } from './parliament';
import { reformPersonalPreference } from './constitution/reformOpinions';
import { pendingReformUnavailable, registerReformPledge } from './constitution/reforms';
import { constitutionalLawConflict } from './constitution/ordinaryLaw';
import { canExerciseExecutive, canTakeDirectExecutiveDecision } from './constitution/rules';
import { registerJudicialLead } from './justice/cases/model';
import { judicialRegion } from './justice/cases/origins';
import { knownCustody } from './justice/cases/queries';
import { reappointmentReaction } from './justice/cases/publicity';
import { relationshipModifiers, relationshipOwner, setRelationshipModifier } from './relationships';
import { meetingCostProblem, meetingTone, recordMeetingTurn, relationshipReading } from './meetingSession';
import { conversationProblem, personalRelationship, recordSocialChange, socialInteraction } from './socialInteractions';
import { applyWellbeing, playerWellbeing, recordCorruptConduct } from './wellbeing/model';
import { evaluateUse, simulatedMinute } from './wellbeing/saturation';
import type { GameState, MeetingAction, MeetingEntry, NewsReference, OpinionModifier, PoliticalContact } from './types';

export interface MeetingSubject {
  billId?: string;
  portfolioId?: string;
  postId?: string;
}
const agreedMeetingActions = ['nombrar', 'pedir', 'negociar', 'afiliar', 'calmar'] as const;
export type AgreedMeetingAction = typeof agreedMeetingActions[number];
const agreedActionSet = new Set<MeetingAction>(agreedMeetingActions);

export const MEETING_ACTIONS: Record<MeetingAction, { title: string; description: string }> = {
  ...financeMeetingActions,
  ...CONVERSATION,
  pedir: { title: 'Solicitar apoyo', description: 'Pedir que respalde el proyecto seleccionado.' },
  negociar: { title: 'Negociar el alcance', description: 'Acercar la cantidad propuesta al valor vigente para conseguir un acuerdo.' },
  investigar: { title: 'Solicitar un expediente', description: 'Encargar un informe reservado. Estará listo en tres días y cuesta 2 M$.' },
  chantajear: { title: 'Chantajear con el expediente', description: 'Utilizar pruebas comprometedoras para exigir apoyo a una ley.' },
  sobornar: { title: 'Ofrecer un soborno', description: 'Ofrecer 50.000 $ de tu patrimonio por un apoyo. Puede denunciarte.' },
  condecorar: { title: 'Conceder una condecoración', description: 'Reconocer públicamente su labor. El abuso daña tu credibilidad.' },
  entrevista: { title: 'Proponer una entrevista', description: 'Explicar tu gestión en su medio de comunicación.' },
  calmar: { title: 'Pedir que desconvoque', description: 'Negociar el fin de una huelga o protesta de su organización.' },
  nombrar: { title: 'Proponer una cartera', description: 'Incorporar su perfil al ministerio elegido.' },
  afiliar: { title: 'Ofrecer afiliación al partido', description: 'Invitar a esta persona a ingresar en tu partido.' },
};

export function meetingActionCost(action: MeetingAction) {
  if (isConversationAction(action)) return CONVERSATION[action].cost;
  return isFinanceAction(action) ? 20 : 15;
}

const BILL_ACTIONS: MeetingAction[] = ['pedir', 'negociar', 'chantajear', 'sobornar'];
const LEGACY_AUDIENCE_COST_USD = 50_000;

function selectedMatter(state: GameState, subject: MeetingSubject) {
  return parliamentaryMatters(state).find(item => !subject.billId || item.id === subject.billId);
}

export function meetingActionOffered(state: GameState, contact: PoliticalContact, action: MeetingAction): boolean {
  if (state.campaignEnd || contact.deceased) return false;
  if (activeAppointment(state, contact.id)?.meeting?.extraordinary) return false;
  if (contact.custodyCaseId) return action === 'escuchar' && !!knownCustody(state, contact);
  if (contact.retiredOn) return false;
  if (isFinanceAction(action)) return financeActionOffered(state, contact.id, action);
  if (isForeignContact(state, contact)) return isConversationAction(action) && action !== 'familia';
  if (action === 'afiliar') return !recruitmentUnavailable(state, contact);
  if (action === 'nombrar') return !appointmentIncompatibility(state, contact);
  if (action === 'familia') return !!contact.familyRole;
  if (action === 'entrevista') return canExerciseExecutive(state) && contact.kind === 'social'
    && organizationById(state.civic, contact.affiliationId)?.category === 'medio';
  if (action === 'calmar') return contact.kind === 'social';
  const votes = contact.kind === 'parlamentario' && !!state.politics.parties.find(party => party.id === contact.affiliationId && party.seats > 0);
  if (action === 'chantajear' || action === 'sobornar') return votes;
  if (action === 'pedir' || action === 'negociar') return votes || contact.kind === 'social' || contact.kind === 'ministro';
  return true;
}

function compromiseValue(state: GameState, billId: string): number {
  const bill = state.civic.bills.find(b => b.id === billId)!;
  const law = LAW_BY_ID[bill.lawId];
  const old = bill.originalValue ?? currentValue(state.civic, law.id);
  const raw = old + (billValue(bill) - old) * .6;
  return law.control ? round3(law.control.min + Math.round((raw - law.control.min) / law.control.step) * law.control.step) : .6;
}

export function meetingUnavailable(state: GameState, contact: PoliticalContact, action: MeetingAction, subject: MeetingSubject = {}): string | undefined {
  const org = contact.kind === 'social' ? organizationById(state.civic, contact.affiliationId) : undefined;
  if (contact.deceased) return 'Ficha histórica de una persona fallecida.';
  if (contact.retiredOn) return 'La persona se ha retirado.';
  if (action === 'afiliar') {
    const reason = recruitmentUnavailable(state, contact);
    if (reason) return reason;
  }
  if (!meetingActionOffered(state, contact, action)) return 'La acción es incompatible con su cargo o situación.';
  if (pendingCriticalNotice(state)) return 'Atiende primero el aviso urgente.';
  if (state.civic.plenary.queue.length || state.civic.plenary.result) return 'El Presidente está en el pleno.';
  const meeting = activeAppointment(state, contact.id);
  const today = contact.interactions.filter(i => meeting ? i.meetingId === meeting.id : i.date === state.currentDate);
  const matter = BILL_ACTIONS.includes(action) ? selectedMatter(state, subject) : undefined;
  if (isConversationAction(action) && meeting && !meeting.meeting?.custodyCaseId) return conversationProblem(state, contact, meeting, action);
  if (today.some(i => i.action === action && (!BILL_ACTIONS.includes(action) || i.billId === matter?.id))) return 'Ya habéis tratado este asunto en esta reunión.';
  if (meeting && !agreedActionSet.has(action)) {
    const time = meetingCostProblem(meeting, meetingActionCost(action));
    if (time) return time;
  }
  if (isFinanceAction(action) && !canTakeDirectExecutiveDecision(state)) return 'Esta actuación requiere competencias ejecutivas.';
  if (BILL_ACTIONS.includes(action)) {
    if (!canExerciseExecutive(state)) return 'La negociación del expediente corresponde al Gobierno en ejercicio.';
    if (!matter) return 'Selecciona un proyecto en tramitación.';
    if (matter.pledges.includes(contact.id)) return 'Ya ha comprometido su apoyo al expediente.';
    if (isReformMatter(matter)) {
      if (contact.kind !== 'parlamentario') return 'La reforma se vota con los representantes del Parlamento.';
      return pendingReformUnavailable(state, matter);
    }
    const bill = matter;
    if (LAW_BY_ID[bill.lawId].ministry === 'interior' && (action === 'chantajear' || action === 'sobornar'))
      return 'Este expediente admite únicamente la interlocución y los compromisos políticos ordinarios.';
    if (action === 'negociar' && LAW_BY_ID[bill.lawId].provisions)
      return 'El expediente contiene disposiciones independientes. Puedes discutir el texto o solicitar respaldo sin cambiarlo en la reunión.';
    if (contact.kind !== 'parlamentario' && contact.kind !== 'ministro' && contact.kind !== 'social') return 'Este interlocutor carece de representación pública sobre la ley.';
    if (contact.kind === 'parlamentario' && state.politics.brokenPactIds.includes(contact.affiliationId)) return 'Su grupo votará en contra tras la ruptura del pacto.';
    if (contact.kind === 'ministro' && state.civic.cabinet[LAW_BY_ID[bill.lawId].ministry] !== contact.id) return 'Este proyecto corresponde al titular de otra cartera.';
    if (action === 'negociar' && taxProposal(state.civic, bill).taxAction === 'suprimir') return 'La supresión del impuesto requiere votar el texto íntegro.';
    if (action === 'negociar' && bill.amended) return 'El texto ya incorpora una negociación de alcance.';
    if (action === 'negociar') {
      const intermediate = compromiseValue(state, bill.id);
      if (intermediate === billValue(bill) || intermediate === bill.originalValue) return 'Para esta variante se necesita proponer otro texto desde el ministerio.';
      const conflict = constitutionalLawConflict(state, { ...bill, value: intermediate });
      if (conflict) return conflict.message;
    }
  }
  if (action === 'entrevista' && org?.category !== 'medio') return 'Esta opción corresponde a responsables de medios.';
  if (action === 'familia' && !contact.familyRole) return 'Esta opción corresponde a tus allegados.';
  if (action === 'calmar' && (!org || state.civic.organizations[org.id].mobilization === 'calma')) return 'Su organización no mantiene una movilización activa.';
  if (action === 'investigar' && state.civic.dossiers[contact.id]) return 'Ya hay un expediente de este personaje.';
  if (action === 'investigar' && state.nations[state.playerNationId].treasury < .002) return 'El Tesoro necesita 2 M$ para financiar el informe.';
  if (action === 'chantajear' && !(state.civic.dossiers[contact.id]?.leverage > 0)) return 'Necesitas un expediente con pruebas comprometedoras.';
  if (action === 'sobornar' && (personalBalanceUSD(state, state.constitution.playerPersonId) ?? 0) < LEGACY_AUDIENCE_COST_USD)
    return 'Tu patrimonio personal es insuficiente.';
  if (action === 'condecorar' && relationshipModifiers(state, relationshipOwner(state.civic, contact))
    .some(m => m.id === 'medalla' && (!m.expiresOn || m.expiresOn > state.currentDate))) return 'Ya consta una condecoración reciente.';
  if (action === 'nombrar') {
    if (subject.postId) return appointmentIncompatibility(state, contact, subject.postId);
    if (!subject.portfolioId || !Object.hasOwn(state.civic.cabinet, subject.portfolioId)) return 'Elige la cartera que deseas ofrecerle.';
    if (state.civic.cabinet[subject.portfolioId] === contact.id) return 'Ya ocupa esta cartera.';
    const holder = postHolder(state, `ministro-${subject.portfolioId}`);
    if (holder && !canDismiss(state, holder)) return 'El titular no puede ser relevado en este momento.';
  }
}

export function meetingAssessment(state: GameState, contact: PoliticalContact, action: MeetingAction, subject: MeetingSubject = {}) {
  const relation = relationshipExplanation(state, contact, action === 'nombrar' ? { kind: 'person', id: contact.id } : undefined).value;
  if (action === 'afiliar') {
    const party = state.politics.parties.find(item => item.id === state.politics.playerPartyId)!;
    const fit = (Math.abs(contact.axis - party.axis) + Math.abs(contact.socialAxis - party.axis * 1.15)) / 2;
    return explainTotal([
      { id: 'base', label: 'Disposición inicial', value: 43 },
      { id: 'afinidad', label: 'Distancia ideológica', value: round1(23 - fit * .65) },
      { id: 'relacion', label: 'Relación con Presidencia', value: round1((relation - 50) * .6) },
      { id: 'militancia', label: 'Lealtad al partido actual', value: partyMembership(contact) ? -17 - contact.integrity * .16 : 0 },
      { id: 'ambicion', label: 'Ambición y pragmatismo', value: round1((contact.ambition - 45) * .23 + (contact.trait === 'pragmatismo' ? 8 : 0)) },
      { id: 'integridad', label: 'Integridad y percepción de corrupción', value: -round1(corruptionIndex(state.civic) * contact.integrity * .0025) },
      { id: 'gobierno', label: 'Valoración del Gobierno', value: round1((state.leader.popularity - 50) * .28) },
      { id: 'situacion', label: 'Independencia profesional y prioridades', value: round1((state.civic.satisfaction[personalPriority(state.civic, contact)] - 50) * .16
        - (contact.kind === 'social' ? 7 : 0) - (contact.trait === 'conviccion' && fit > 35 ? 16 : 0)) },
    ], 2, 96);
  }
  const matter = BILL_ACTIONS.includes(action) ? selectedMatter(state, subject) : undefined;
  const wellbeing = playerWellbeing(state);
  const rows: OpinionModifier[] = [
    { id: 'base', label: 'Disposición a conversar', value: 35 },
    { id: 'relacion', label: 'Relación con el Presidente', value: round1((relation - 40) * .7) },
    { id: 'carisma', label: 'Carisma del Presidente', value: round1((state.civic.president.charisma - 50) * .2) },
    { id: 'fatiga', label: 'Estrés y salud del Presidente', value: -round1((wellbeing?.stress ?? 24) * .06 + (100 - (wellbeing?.health ?? 86)) * .025) },
  ];
  if (action === 'escuchar' || action === 'familia' || action === 'investigar') return explainTotal([{ id: 'directa', label: 'Acción disponible', value: 100 }]);
  if (action === 'cafe') rows.push({ id: 'cortesia', label: 'Gesto de cortesía', value: 40 });
  if (action === 'adular') rows.push({ id: 'caracter', label: 'Receptividad a los cumplidos', value: contact.trait === 'orgullo' ? 38 : contact.trait === 'conviccion' ? -6 : 19 });
  if (matter) {
    const reform = isReformMatter(matter);
    const position = reform ? reformPersonalPreference(state, contact.id, matter)
      : policyPreference(contact, matter, state.civic, currentValue(state.civic, matter.lawId)).value;
    rows.push({ id: 'texto', label: 'Opinión sobre el texto', value: round1(position * .65) });
    if (action === 'negociar') rows.push({ id: 'concesion', label: reform ? 'Disposición al diálogo constitucional' : 'Concesión de alcance',
      value: contact.trait === 'pragmatismo' ? 26 : 16 });
  }
  if (action === 'sobornar') rows.push(
    { id: 'honradez', label: 'Resistencia a la corrupción', value: round1(35 - contact.integrity * .85) },
    { id: 'ambicion', label: 'Ambición personal', value: round1((contact.ambition - 50) * .2) },
  );
  if (action === 'chantajear') rows.push({ id: 'pruebas', label: 'Fuerza del expediente', value: (state.civic.dossiers[contact.id]?.leverage ?? 0) * .65 });
  if (action === 'sobornar' || action === 'chantajear') rows.push({ id: 'reparo-personal', label: 'Reparo personal ante la actuación',
    value: -round1((playerCharacter(state)?.integrity ?? 0) * .08) });
  if (action === 'nombrar') rows.push({ id: 'ambicion', label: 'Ambición y responsabilidad', value: contact.ambition * .3 });
  if (action === 'entrevista') rows.push({ id: 'editorial', label: 'Independencia editorial', value: contact.trait === 'conviccion' ? -6 : 10 });
  if (action === 'condecorar') rows.push({ id: 'reconocimiento', label: 'Reconocimiento público', value: 30 });
  if (action === 'calmar') rows.push({ id: 'conviccion', label: 'Coste de desconvocar', value: contact.trait === 'conviccion' ? -15 : 5 });
  return explainTotal(rows, 3, 97);
}

function recordInteraction(person: PoliticalContact, entry: MeetingEntry, conversation = true): PoliticalContact {
  return { ...person, interactions: [...person.interactions, entry],
    ...(conversation && { lastMeeting: { date: entry.date, reply: entry.reply, meetingId: entry.meetingId, action: entry.action } }) };
}

export function confirmFinanceMeeting(state: GameState, contactId: string, confirmation: FinanceConfirmation): { state: GameState; error?: string } {
  const { action, meetingId, request, quote: reviewed } = confirmation;
  const contact = state.civic.contacts.find(person => person.id === contactId);
  const appointment = activeAppointment(state, contactId);
  if (state.phase !== 'playing' || !contact || !appointment || appointment.id !== meetingId) {
    return { state, error: 'La operación debe confirmarse durante la reunión con el representante.' };
  }
  if (!isFinanceAction(action)) return { state, error: 'La actuación no corresponde a esta negociación.' };
  const unavailable = meetingUnavailable(state, contact, action);
  if (unavailable) return { state, error: unavailable };
  const current = negotiationQuote(state, contactId, action, request);
  if (!current) return { state, error: 'Esta entidad ya no puede tramitar la operación.' };
  if (current.error) return { state, error: current.error };
  if (!sameNegotiatedQuote(reviewed, current)) return { state, error: 'Las condiciones han cambiado. Revisa la oferta antes de confirmar.' };
  const next = executeDebt(state, request, contactId);
  if (next === state) return { state, error: 'Ya no se puede formalizar la operación.' };
  const money = (amount: number) => `${(amount * 1000).toLocaleString('es-ES', { maximumFractionDigits: 2 })} M USD`;
  const amount = money(request.amount + current.interest);
  const reply = action === 'liquidar-préstamo' ? `Confirmo el pago de ${amount}. La obligación queda liquidada.`
    : action === 'devolver-parte' ? `Confirmo el pago de ${amount} de principal.`
      : request.grant ? `Concedemos una ayuda sin devolución de ${amount}.`
        : `Formalizamos ${amount} al ${current.rate.toLocaleString('es-ES')} % anual durante ${current.term} meses.`;
  const entry = { date: state.currentDate, action, reply, success: true, meetingId };
  const recorded = { ...next, civic: { ...next.civic, contacts: next.civic.contacts.map(person => person.id === contactId
    ? recordInteraction(person, entry) : person) } };
  return { state: recordMeetingTurn(recorded, meetingId, { action, cost: meetingActionCost(action),
    opening: `Confirmo las condiciones para ${MEETING_ACTIONS[action].title.toLocaleLowerCase('es')}.`, reply,
    tone: 'neutro', reception: 'La operación ha quedado formalizada.', decision: 'acuerdo' }) };
}

export function holdMeeting(state: GameState, contactId: string, action: MeetingAction, subject: MeetingSubject = {}): GameState {
  if (agreedActionSet.has(action)) return state;
  return resolveMeetingAction(state, contactId, action, subject);
}

/** Proposals resolve the negotiation once, then use the same validated meeting action and its consequences. */
export function resolveMeetingProposal(state: GameState, contactId: string, action: AgreedMeetingAction,
  subject: MeetingSubject, accepted: boolean): GameState {
  return resolveMeetingAction(state, contactId, action, subject, accepted);
}

function resolveMeetingAction(state: GameState, contactId: string, action: MeetingAction, subject: MeetingSubject, decision?: boolean): GameState {
  if (isFinanceAction(action)) return state;
  const contact = state.civic.contacts.find(c => c.id === contactId);
  const appointment = activeAppointment(state, contactId);
  if (!appointment || !contact || state.phase !== 'playing' || !MEETING_ACTIONS[action] || meetingUnavailable(state, contact, action, subject)) return state;
  const matter = BILL_ACTIONS.includes(action) ? selectedMatter(state, subject) : undefined;
  const reform = matter && isReformMatter(matter) ? matter : undefined;
  const bill = matter && !isReformMatter(matter) ? matter : undefined;
  const social = isConversationAction(action) && !appointment.meeting?.custodyCaseId ? socialInteraction(state, contact, appointment, action) : undefined;
  const success = decision ?? (social ? social.tone === 'favorable'
    : randomDraw(state.civic.seed, `audiencia/${contact.id}/${state.currentDate}/${action}/${matter?.id ?? ''}`) < meetingAssessment(state, contact, action, subject).value);
  let civic = { ...state.civic, president: { ...state.civic.president }, organizations: { ...state.civic.organizations }, dossiers: { ...state.civic.dossiers } };
  let reply = social?.reply ?? '';
  let relationship = 0;
  let scandal = false;
  let nextNation = state.nations[state.playerNationId];
  let label = MEETING_ACTIONS[action].title;
  let duration = 21;
  switch (action) {
    case 'escuchar':
      if (appointment.meeting?.custodyCaseId) reply = 'Agradezco la visita. Mi situación se tratará a través del expediente judicial.';
      break;
    case 'pedir':
      reply = success ? (contact.kind === 'parlamentario' ? 'Recomendaré el sí a mi grupo. Mi influencia tiene sus límites.' : 'Defenderé esta medida ante nuestra organización.') : 'Con estas condiciones no comprometeré mi apoyo.';
      relationship = success ? 2 : 0;
      break;
    case 'negociar':
      reply = reform ? (success ? 'Defenderé el texto acordado. Cada grupo decidirá su voto en el pleno.' : 'Mi grupo mantiene sus reservas sobre los artículos propuestos.')
        : success ? 'Acepto una reforma gradual. Apoyaré el texto con ese cambio.' : 'La concesión no resuelve nuestras diferencias.';
      relationship = success ? 5 : 0;
      if (success && bill) {
        const value = compromiseValue(state, bill.id);
        civic.bills = civic.bills.map(b => b.id === bill.id ? { ...b, value, amended: true } : b);
      }
      break;
    case 'investigar':
      civic.dossiers[contactId] = { status: 'pendiente', dueDate: addDays(state.currentDate, 3), leverage: 0 };
      reply = 'La jefatura de seguridad entregará el informe reservado en tres días.';
      break;
    case 'chantajear':
      reply = success ? 'Tiene mi apoyo. Pero recordaré la amenaza.' : 'Haré públicas estas presiones.';
      relationship = success ? -18 : -27;
      scandal = !success;
      duration = 90;
      break;
    case 'sobornar':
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
      break;
    case 'entrevista':
      reply = success ? 'Emitiremos la entrevista. Las preguntas las decide nuestra redacción.' : 'Nuestra redacción rechaza la entrevista por ahora.';
      relationship = success ? 1 : -1;
      break;
    case 'calmar':
      reply = success ? 'Desconvocaremos la movilización y volveremos a la mesa de diálogo.' : 'La movilización continuará. Necesitamos medidas concretas.';
      relationship = success ? 4 : 0;
      if (success) civic.organizations[contact.affiliationId] = { ...civic.organizations[contact.affiliationId], mobilization: 'calma', until: undefined, lastActionDate: state.currentDate };
      break;
    case 'familia':
      if (success) civic.contacts = civic.contacts.map(c => c.id === contactId ? { ...c, lastFamilyMeetingOn: state.currentDate,
        modifiers: c.modifiers.filter(m => m.id !== 'ausencia-familiar') } : c);
      break;
    case 'nombrar': {
      reply = success ? 'Acepto la responsabilidad. Tendremos que trabajar juntos.' : 'No acepto la cartera en estas condiciones.';
      relationship = success ? 12 : 0;
      if (subject.postId) reply = success ? 'Acepto el puesto. Prepararé el traspaso de mis funciones.' : 'Prefiero continuar con mi actividad actual.';
      if (success) {
        const postId = subject.postId ?? `ministro-${subject.portfolioId}`;
        civic = formalizeAppointment(state, contact, postId);
        if (civic === state.civic) return state;
        const title = appointmentPostTitle(state, postId);
        if (title) reply = `Acepto el nombramiento en ${title}.`;
        if (subject.portfolioId && (contact.familyRole || contact.kind === 'asesor' || contact.formerAdvisor)) {
          civic = recordCorruption(civic, state.currentDate, `favoritismo-${contact.id}`, `Nombramiento del círculo personal · ${contact.name}`, contact.familyRole ? 18 : 12);
        }
        const replacement = contact.postId && civic.contacts.find(c => c.id !== contactId && c.postId === contact.postId);
        if (replacement) reply += ` ${replacement.name} ocupará mi puesto anterior.`;
        const formerCompanyId = companyIdFromPost(contact.postId);
        const formerCompany = formerCompanyId && state.enterprises?.companies[formerCompanyId];
        if (formerCompany && formerCompany.status !== 'cerrada') reply += underPublicControl(formerCompany)
          ? ` Dejaré vacante la dirección de ${formerCompany.name}.`
          : ` ${formerCompany.name} asumirá el relevo de mi puesto en el próximo cierre mensual.`;
      }
      break;
    }
    case 'afiliar': {
      const party = state.politics.parties.find(item => item.id === state.politics.playerPartyId)!;
      reply = success ? `Acepto incorporarme a ${party.acronym}. Quiero trabajar por las prioridades que compartimos.`
        : contact.kind === 'social' ? 'Por mi responsabilidad con la organización, prefiero mantener la independencia.'
          : partyMembership(contact) ? 'Mantengo mi compromiso con mi partido y sus militantes.'
            : Math.abs(contact.axis - party.axis) > 40 ? 'Nuestras diferencias políticas pesan demasiado para dar ese paso.'
              : 'Agradezco la invitación. Por ahora prefiero mantener mi independencia.';
      civic.contacts = civic.contacts.map(person => person.id === contactId
        ? { ...person, lastPartyInvite: state.currentDate, partyId: success ? party.id : partyMembership(person) } : person);
      relationship = success ? 6 : 0;
      break;
    }
  }
  if (success && bill) {
    civic.bills = civic.bills.map(b => b.id === bill.id ? { ...b, pledges: [...b.pledges, contactId] } : b);
  }
  const modifierId = action === 'condecorar' ? 'medalla' : `audiencia-${action}`;
  civic.contacts = civic.contacts.map(c => c.id === contactId ? recordInteraction(c,
    { date: state.currentDate, action, reply, success, billId: matter?.id, meetingId: appointment.id, socialChange: social?.points }, decision === undefined) : c);
  let next: GameState = { ...state, civic, nations: { ...state.nations, [nextNation.id]: nextNation },
    agenda: state.agenda.map(e => {
      const amended = civic.bills.find(b => b.id === e.linkedEntityId);
      return amended && e.kind === 'votacion_ley' ? { ...e, title: lawTitle(amended) } : e;
    }) };
  if (success && bill && action === 'negociar') next = recordBillDebate(next, civic.bills.find(b => b.id === bill.id)!, true);
  if (social && isConversationAction(action)) next = recordSocialChange(next, state, contact, appointment, action, social);
  if (relationship) next = setRelationshipModifier(next, action === 'nombrar' ? { kind: 'person', id: contactId } : relationshipOwner(state.civic, contact), modifierId,
    { id: modifierId, label, value: relationship, expiresOn: addDays(state.currentDate, duration) });
  if (action === 'sobornar') {
    // Keep the existing audience debit on the protagonist's only balance.
    const attempt = contact.interactions.filter(entry => entry.date === state.currentDate).length;
    next = applyPersonalMovements(next, [{
      id: `cargo-${appointment.id}-${state.currentDate}-${attempt}`, ref: appointment.id, date: state.currentDate,
      personId: state.constitution.playerPersonId, kind: 'audiencia', amountUSD: -LEGACY_AUDIENCE_COST_USD,
    }]);
  }
  if (action === 'investigar') next = post(next, [{ kind: 'gasto', item: 'Investigación', ministry: 'interior',
    ref: 'expediente-' + contactId, amount: .002, milestone: true }]);
  if (success && reform) next = registerReformPledge(next, reform.id, contactId);
  const id = `audiencia-${contactId}-${action}-${matter?.id ?? subject.postId ?? subject.portfolioId ?? 'general'}-${state.currentDate}`;
  const references: NewsReference[] = contactReferences(contact);
  const organization = contact.kind === 'social' ? organizationById(state.civic, contact.affiliationId) : undefined;
  if (organization) references.push({ kind: 'organization', id: organization.id });
  if (contact.kind === 'parlamentario') references.push({ kind: 'party', id: contact.affiliationId });
  if (bill) references.push({ kind: 'law', id: bill.lawId });
  if (reform) references.push({ kind: 'constitutional-reform', id: reform.id });
  if (!social && decision === undefined) {
    const updated = next.civic.contacts.find(person => person.id === contactId) ?? contact;
    const change = round1(personalRelationship(next, updated).value - personalRelationship(state, contact).value);
    const openings: Partial<Record<MeetingAction, string>> = {
      escuchar: 'He venido a escuchar lo que quiera contarme.',
      entrevista: 'Me gustaría explicar mi gestión en una entrevista con su medio.',
      condecorar: 'Quisiera reconocer públicamente su labor con una condecoración.',
      investigar: 'Encargaré un informe reservado sobre este asunto.',
      sobornar: 'Puedo ofrecerle una compensación personal si apoya el texto.',
      chantajear: 'Tengo información que le compromete. Le pido que apoye el texto.',
    };
    next = recordMeetingTurn(next, appointment.id, { action, cost: meetingActionCost(action),
      opening: openings[action] ?? `Me gustaría plantear lo siguiente: ${label.toLocaleLowerCase('es')}.`, reply,
      tone: meetingTone(change), reception: relationshipReading(change), personalChange: change, references });
  }
  if (scandal) {
    const severity = round1(13 + contact.integrity * .09 + (action === 'sobornar' ? 3 : 0));
    const headline = `${contact.name} denuncia ${action === 'sobornar' ? 'un intento de soborno' : 'presiones del Gobierno'}`;
    const player = civic.contacts.find(person => person.id === state.constitution.playerPersonId);
    const regionId = player && judicialRegion(next, player);
    if (player && regionId && matter && (action === 'sobornar' || action === 'chantajear')) next = registerJudicialLead(next, { id: 'presiones-' + id, personId: player.id, regionId,
      source: 'denuncia', category: 'integridad-publica', trace: .83, occurred: true, severity: action === 'sobornar' ? .61 : .46,
      conduct: { kind: 'audiencia', meetingId: appointment.id, contactId, matterId: matter.id, date: state.currentDate, action },
      reason: 'Una de las partes denuncia un intento de condicionar su actuación durante una audiencia oficial.', references });
    next = announcePublicRepercussion(next, {
      id, kind: 'escandalo', title: headline, references,
      scandal: { label: headline, severity },
      changes: [{ issue: 'justicia', attention: severity * .21, satisfaction: -severity * .16 }],
      coverage: { headline, summary: 'La denuncia sitúa el presunto intento de influir en una audiencia. Sus alegaciones están pendientes de comprobación.', category: 'politica',
        editorial: {
          lead: 'La denuncia se refiere a lo ocurrido en una audiencia oficial. Las alegaciones siguen pendientes de comprobación.',
          ...(bill && { context: [{ kind: 'legislative-file', id: bill.id }] }), protagonistId: contact.id,
        },
      },
    });
    return recordCorruptConduct(next, action === 'sobornar' ? 1 : .85);
  }
  if (action === 'sobornar') {
    return recordCorruptConduct({ ...next, civic: recordCorruption(next.civic, state.currentDate, `presiones-${contactId}`,
      `Sospechas de trato de favor · ${contact.name}`, 6) }, 1);
  }
  if (action === 'chantajear') return recordCorruptConduct(next, .85);
  if (action === 'familia' && success) {
    const wellbeing = playerWellbeing(next);
    if (wellbeing) {
      const minute = simulatedMinute(next.currentDate, next.minutesOfDay);
      const use = evaluateUse(wellbeing.saturations, 'ocio', minute, minute, .35);
      next = applyWellbeing(next, wellbeing.health + .4 * use.benefit, wellbeing.stress - 5 * use.benefit,
        { saturations: { ...wellbeing.saturations, ocio: use.next } });
    }
  }
  if (action === 'entrevista' && success && organization) {
    const title = `Entrevista en ${organization.name}`;
    const announced = nationalNews(next, {
      id: `news-${id}`, headline: `El Gobierno anuncia una entrevista con ${organization.name}`,
      summary: `${contact.name} ha aceptado la entrevista en nombre de la redacción.`, category: 'politica',
      references: [...references, { kind: 'issue', id: 'medios' }],
      editorial: {
        lead: `${contact.name} acepta la entrevista en nombre de la redacción de ${organization.name}. El anuncio precede a su emisión.`,
        protagonistId: null,
      },
    });
    const communication = clamp((civic.president.charisma - 45) * .065 + (contact.charisma - 50) * .025, -2.4, 2.8);
    const value = round1(communication * organization.reach / 100);
    return scheduleRepercussion(addNews(next, [announced]), {
      id, kind: 'entrevista', title, relatedNewsId: announced.id, references,
      publicity: { id: `entrevista-${organization.id}`, value, days: 10 },
      ideologyInfluence: { axis: 'social', value: value * state.civic.president.socialAxis / 15, days: 21 },
      changes: [{ issue: 'medios', attention: organization.reach * .03, satisfaction: value * .8 }],
      coverage: { headline: `${organization.name} emite la entrevista al Presidente`, summary: 'La recepción de la entrevista refleja el alcance del medio y la valoración de la comunicación del gobernante.', category: 'sociedad',
        editorial: { lead: 'La entrevista anunciada por el Ejecutivo ya se ha emitido. Las primeras reacciones se recogen en el balance de opinión.', protagonistId: null } },
    });
  }
  if (action === 'calmar' && success && organization) {
    const issue = personalPriority(next.civic, contact);
    const title = `${organization.name} desconvoca su movilización`;
    const intensity = state.civic.organizations[organization.id].mobilization === 'huelga' ? 1.4 : 1;
    return announcePublicRepercussion(next, {
      id, kind: 'reunion', title, references,
      changes: [{ issue, attention: -organization.reach * .05 * intensity, satisfaction: organization.reach * .045 * intensity }],
      coverage: { headline: title, summary: `${contact.name} confirma que la organización desconvoca la movilización.`, category: 'sociedad',
        editorial: { lead: `${contact.name} confirma que la organización desconvoca ${intensity > 1 ? 'los paros' : 'la protesta'}.`, protagonistId: null } },
    });
  }
  if (action === 'nombrar' && success) {
    if (subject.postId === CHIEF_OF_STAFF_POST) {
      const office = appointmentPostTitle(next, subject.postId);
      const title = 'Relevo · ' + office;
      return announcePublicRepercussion(next, { id, kind: 'reunion', title, references,
        coverage: { headline: title, summary: `${contact.name} asume el cargo de ${office} en Presidencia.`, category: 'politica',
          editorial: { headline: `${contact.name} se incorpora a la Jefatura de Gabinete`, protagonistId: contact.id } } });
    }
    const companyId = companyIdFromPost(subject.postId);
    const company = companyId ? next.enterprises?.companies[companyId] : undefined;
    if (company && next.civic.contacts.some(person => person.id === contactId && person.postId === subject.postId)) {
      const title = 'Nombramiento · ' + appointmentPostTitle(next, subject.postId!);
      const nextCompany = { ...company, events: [...company.events, { date: state.currentDate, label: title + ' · ' + contact.name }] };
      return announcePublicRepercussion({ ...next, enterprises: { ...next.enterprises!, companies: { ...next.enterprises!.companies, [company.id]: nextCompany } } },
        { id, kind: 'reunion', title, references: [...references, { kind: 'company', id: company.id }],
          coverage: { headline: title, summary: contact.name + ' acepta la dirección general de la empresa.', category: 'economia',
            editorial: { headline: `${contact.name} asume la dirección de ${company.name}`, protagonistId: contact.id } } });
    }
    const ministry = MINISTRIES.find(item => item.id === subject.portfolioId);
    if (ministry && next.civic.cabinet[ministry.id] === contactId) {
      const title = `Nombramiento de ${contact.name}`;
      next = reappointmentReaction(next, contact);
      return announcePublicRepercussion(next, {
        id, kind: 'reunion', title, references: [...references, { kind: 'ministry', id: ministry.id }],
        publicity: { id: `nombramiento-${ministry.id}`, value: round1((contact.competence - 55) * contact.influence / 3900), days: 14 },
        coverage: { headline: `El Gobierno nombra a ${contact.name}`, summary: `Presidencia confirma su nombramiento al frente del ${getMinistryTitle(ministry.id)}.`, category: 'politica',
          editorial: { headline: `${contact.name} asume la cartera de ${ministry.name}`, protagonistId: contact.id } },
      });
    }
  }
  if (action === 'condecorar' && success) {
    const medals = next.civic.contacts.filter(person => person.modifiers.some(modifier => modifier.id === 'medalla' && modifier.value > 0)).length;
    const publish = contact.influence >= 60 ? announcePublicRepercussion : scheduleRepercussion;
    return publish(next, {
      id, kind: 'declaracion', title: `Condecoración de ${contact.name}`, references,
      publicity: { id: 'medallas', value: round1(clamp((contact.influence - 45) * .035 - Math.max(0, medals - 3) * .65, -3, 1.5)), days: 30 },
      coverage: { headline: `El Gobierno condecora a ${contact.name}`, summary: 'Se anuncia la concesión del reconocimiento. La valoración tiene en cuenta la proyección pública y el uso reciente de estas distinciones.', category: 'sociedad',
        editorial: { lead: 'La distinción se incorpora a la trayectoria pública de la persona condecorada.', protagonistId: contact.id } },
    });
  }
  if (action === 'afiliar' && success && contact.influence >= 60) {
    const party = state.politics.parties.find(item => item.id === state.politics.playerPartyId)!;
    const title = `${contact.name} se afilia a ${party.acronym}`;
    const value = round1((contact.integrity - 52) * contact.influence / 4000);
    return announcePublicRepercussion(next, {
      id, kind: 'declaracion', title, references: [...references, { kind: 'party', id: party.id }],
      publicity: { id: `afiliacion-${contact.id}`, value, days: 16 },
      coverage: { headline: title, summary: `${party.name} confirma la incorporación de ${contact.name}.`, category: 'politica',
        editorial: { protagonistId: contact.id } },
    });
  }
  return next;
}
