import { levelFactor } from './budgetLevels';
import { recordPoliticalPressure } from './wellbeing/model';
import { addDays, addMonths, daysBetween, formatCalendarDateShort } from './calendar';
import { formatSpanishDateLong } from './concepts';
import { LAW_BY_ID } from './civicData';
import { commitmentActionLabel } from './commitmentActions';
import { canExerciseExecutive, partyRecognized } from './constitution/rules';
import { setForeignFunding } from './diplomacy/service';
import type { ForeignArea } from './diplomacy/types';
import { canTransferPersonally, executePersonalExchange, personalExchangeProblem } from './estate/transfers';
import { interiorLevel } from './interior/budget';
import { setInteriorBudget } from './interior/portfolio';
import type { InteriorArea } from './interior/profile';
import { justiceLevel } from './justice/budget';
import { setJusticeBudget } from './justice/portfolio';
import type { JusticeArea } from './justice/profile';
import { addNews, nationalNews } from './news';
import { organizationById } from './organizations';
import { clamp } from './policies';
import { randomDraw } from './random';
import { consolidatePersonalTrust, relationshipOwner, setRelationshipModifier, sameRelationship, type RelationshipOwner } from './relationships';
import { withdrawEndorsementForBreach, type DialogueTopic, type InterlocutionState } from './interlocution';
import type { GameState, MeetingVisibility, NewsReference, PoliticalContact, PrivateMessage } from './types';

export type CommitmentCondition =
  | { kind: 'allocation'; ministryId: 'interior'; area: InteriorArea; threshold: number; label: string; baseline?: number }
  | { kind: 'allocation'; ministryId: 'justicia'; area: JusticeArea; threshold: number; label: string; baseline?: number }
  | { kind: 'allocation'; ministryId: 'exteriores'; area: ForeignArea; threshold: number; label: string; baseline?: number }
  | { kind: 'bill'; billId: string; lawId: string }
  | { kind: 'payment'; amountUSD: number; fromId: string; toId: string };

export const COMMITMENT_IMPACTS = {
  menor: { fulfilled: 6, missed: -8, days: 180 },
  importante: { fulfilled: 12, missed: -15, days: 365 },
  estrategico: { fulfilled: 20, missed: -25, days: 730 },
} as const;
export type CommitmentImportance = keyof typeof COMMITMENT_IMPACTS;
export type CommitmentStatus = 'ofrecido' | 'aceptado' | 'rechazado' | 'cumplido' | 'incumplido' | 'sin efecto';

export interface Commitment {
  id: string;
  actorId: string;
  presidentId: string;
  owner?: RelationshipOwner;
  organizationId?: string;
  importance?: CommitmentImportance;
  topic: DialogueTopic;
  condition: CommitmentCondition;
  date: string;
  deadline: string;
  visibility: MeetingVisibility;
  status: CommitmentStatus;
  acceptedOn?: string;
  result?: string;
  resolvedOn?: string;
  amendedFrom?: string;
  renegotiationAttempted?: boolean;
  proposalId?: string;
  /** Older records are promises from the Presidency to their existing relationship owner. */
  responsible?: RelationshipOwner;
  beneficiary?: RelationshipOwner;
  /** Institutional obligations follow the responsible office, not a former holder. */
  officePostId?: string;
  attemptedOn?: string;
  attemptedBy?: string;
}

export const minimumCommitmentPayment = (level: number) => Math.min(1, levelFactor(level));
export const commitmentOpen = (row: Commitment) => row.status === 'ofrecido' || row.status === 'aceptado';
const emptyLedger: InterlocutionState = { commitments: [], contacts: {} };
export const interlocutionLedger = (state: GameState) => state.civic.interlocution ?? emptyLedger;
export const commitmentOwner = (row: Pick<Commitment, 'owner' | 'organizationId' | 'actorId'>): RelationshipOwner => row.owner ?? (row.organizationId
  ? { kind: 'organization', id: row.organizationId } : { kind: 'person', id: row.actorId });
export const presidentialCommitments = (state: GameState) => interlocutionLedger(state).commitments.filter(row => row.presidentId === state.constitution.playerPersonId);

export function commitmentsForOwner(state: GameState, owner: RelationshipOwner) {
  return presidentialCommitments(state).filter(row => sameRelationship(commitmentOwner(row), owner));
}

export function contactCommitments(state: GameState, id: string) {
  const person = state.civic.contacts.find(row => row.id === id);
  const owner = person ? relationshipOwner(state.civic, person) : { kind: 'person' as const, id };
  return presidentialCommitments(state).filter(row => {
    const party = commitmentOwner(row);
    return sameRelationship(party, owner) || party.kind === 'person' && party.id === id
      || !!row.officePostId && row.officePostId === person?.postId;
  });
}

export function commitmentImportance(state: GameState, row: Pick<Commitment, 'condition' | 'topic' | 'owner' | 'actorId' | 'organizationId' | 'importance'>): CommitmentImportance {
  if (row.importance) return row.importance;
  const condition = row.condition;
  if (condition.kind === 'payment') return 'menor';
  if (condition.kind === 'allocation') {
    const levels = condition.threshold - (condition.baseline ?? condition.threshold - 5);
    return levels <= 5 ? 'menor' : levels <= 10 ? 'importante' : 'estrategico';
  }
  const owner = commitmentOwner(row);
  const group = owner.kind === 'organization' && organizationById(state.civic, owner.id);
  const direct = group && ((group.interests[row.topic.issue] ?? 0) !== 0 || (LAW_BY_ID[condition.lawId]?.groupEffects?.[group.id] ?? 0) !== 0);
  return row.topic.priority >= 85 && direct ? 'estrategico' : 'importante';
}

type AllocationCondition = Extract<CommitmentCondition, { kind: 'allocation' }>;

function allocationLevel(state: GameState, condition: AllocationCondition) {
  switch (condition.ministryId) {
    case 'interior': return interiorLevel(state, condition.area);
    case 'justicia': return justiceLevel(state, condition.area);
    case 'exteriores': return state.exterior?.levels[condition.area] ?? 25;
  }
}

function applyAllocation(state: GameState, condition: AllocationCondition) {
  switch (condition.ministryId) {
    case 'interior': return setInteriorBudget(state, condition.area, condition.threshold);
    case 'justicia': return setJusticeBudget(state, condition.area, condition.threshold);
    case 'exteriores': return setForeignFunding(state, condition.area, condition.threshold);
  }
}

export function paidAllocation(state: GameState, condition: AllocationCondition) {
  if (condition.ministryId === 'exteriores') {
    const office = state.exterior;
    const ratios = office && { servicio: office.paid.service, representacion: office.paid.maintenance, misiones: office.paid.missions, formacion: office.paid.training };
    return { date: office?.lastClose && addMonths(office.lastClose, -1), level: office?.paidLevels?.[condition.area], ratio: ratios?.[condition.area] };
  }
  if (condition.ministryId === 'justicia') return { date: state.justice?.monthly.at(-1)?.date,
    level: state.justice?.paidLevels?.[condition.area], ratio: state.justice?.paidAreas?.[condition.area] };
  const month = state.interior?.monthly.at(-1);
  return { date: month?.date, level: month?.levels?.[condition.area], ratio: month?.paidAreas?.[condition.area] };
}

function paidAtThreshold(state: GameState, condition: Extract<CommitmentCondition, { kind: 'allocation' }>) {
  const paid = paidAllocation(state, condition);
  return paid.date && (paid.level ?? 25) >= condition.threshold && (paid.ratio ?? 0) >= minimumCommitmentPayment(condition.threshold) - .001
    ? paid.date : undefined;
}

export function commitmentSubject(condition: CommitmentCondition) {
  if (condition.kind === 'bill') return `ley/${condition.lawId}`;
  if (condition.kind === 'payment') return `pago/${condition.fromId}/${condition.toId}/${condition.amountUSD}`;
  return `${condition.ministryId}/${condition.area}`;
}

export function canOfferCommitment(state: GameState, owner: RelationshipOwner, condition?: CommitmentCondition, exceptId?: string) {
  if (!condition || commitmentsForOwner(state, owner).some(row => row.id !== exceptId && (commitmentOpen(row) || row.date === state.currentDate)
    && commitmentSubject(row.condition) === commitmentSubject(condition))) return false;
  if (condition.kind === 'bill') return state.civic.bills.some(row => row.id === condition.billId && row.lawId === condition.lawId);
  if (condition.kind === 'payment') return !personalExchangeProblem(state, [{ ...condition, kind: 'money' }]);
  const model = { interior: state.interior, justicia: state.justice, exteriores: state.exterior }[condition.ministryId];
  return !!model && !paidAtThreshold(state, condition);
}

export function createCommitment(state: GameState, person: PoliticalContact, topic: DialogueTopic, visibility: MeetingVisibility,
  status: Extract<CommitmentStatus, 'aceptado' | 'ofrecido' | 'rechazado'>): Commitment {
  const owner = relationshipOwner(state.civic, person);
  const proposed = topic.demand!;
  const condition: CommitmentCondition = proposed.kind !== 'allocation' ? proposed : { ...proposed,
    baseline: proposed.baseline ?? allocationLevel(state, proposed),
  };
  const row: Commitment = {
    id: `${person.id}/${topic.ministryId}/${topic.id}/${state.currentDate}`, actorId: person.id, presidentId: state.constitution.playerPersonId,
    owner, organizationId: owner.kind === 'organization' ? owner.id : undefined,
    topic: { ...topic, demand: condition }, condition, date: state.currentDate,
    deadline: addDays(state.currentDate, condition.kind === 'bill' ? 45 : 85), visibility, status,
    acceptedOn: status === 'aceptado' ? state.currentDate : undefined,
  };
  return status === 'aceptado' ? { ...row, importance: commitmentImportance(state, row) } : row;
}

export function addNegotiatedCommitment(state: GameState, row: Commitment) {
  const ledger = interlocutionLedger(state);
  if (ledger.commitments.some(record => record.id === row.id)) return state;
  const accepted = { ...row, importance: commitmentImportance(state, row) };
  const next = { ...state, civic: { ...state.civic, interlocution: { ...ledger, commitments: [accepted, ...ledger.commitments] } } };
  return recordCommitmentAcceptance(next, accepted);
}

const acceptanceId = (id: string) => `aceptacion-${id}`;
function publicCommitmentContext(row: Commitment): NewsReference[] {
  const { condition } = row;
  return [
    { kind: 'commitment', id: row.id },
    ...(condition.kind === 'bill' ? [{ kind: 'legislative-file' as const, id: condition.billId }]
      : condition.kind === 'allocation' ? [{ kind: 'ministry-budget' as const, id: `${condition.ministryId}/${condition.area}` }] : []),
    ...(row.organizationId ? [{ kind: 'organization' as const, id: row.organizationId }] : []),
  ];
}

export function recordCommitmentAcceptance(state: GameState, row: Commitment) {
  if (row.condition.kind === 'payment') return state;
  const id = acceptanceId(row.id);
  const action = commitmentActionLabel(state, row.topic, row.condition);
  const importance = commitmentImportance(state, row);
  const next = setRelationshipModifier(state, commitmentOwner(row), id, { id, label: `Expectativas por el acuerdo · ${action}`,
    value: { menor: 2, importante: 6, estrategico: 11 }[importance], expiresOn: row.deadline,
    detail: 'La contraparte valora el acuerdo mientras espera comprobar si se cumple.' });
  if (row.visibility !== 'publica' || importance === 'menor') return next;
  return addNews(next, [nationalNews(next, { id, category: 'politica', headline: 'Acuerdo sobre ' + row.topic.title,
    summary: 'El acuerdo se revisará el ' + formatCalendarDateShort(row.deadline) + '.', references: row.topic.references,
    editorial: {
      headline: `Las partes se comprometen sobre «${row.topic.title}»`,
      lead: row.condition.kind === 'bill'
        ? `El acuerdo se vincula a la aprobación del expediente antes del ${formatSpanishDateLong(row.deadline)}.`
        : `El acuerdo debe acreditarse con el nivel de financiación y el pago pactados antes del ${formatSpanishDateLong(row.deadline)}.`,
      context: publicCommitmentContext(row), protagonistId: null,
    },
  })]);
}

function counterpartExists(state: GameState, row: Commitment) {
  const owner = commitmentOwner(row);
  switch (owner.kind) {
    case 'organization': return !!organizationById(state.civic, owner.id);
    case 'party': return state.politics.parties.some(p => p.id === owner.id) && partyRecognized(state.constitution, owner.id);
    case 'company': return !!state.enterprises?.companies[owner.id] && state.enterprises.companies[owner.id].status !== 'cerrada';
    case 'creditor': return !!state.finance;
    default: return state.civic.contacts.some(p => p.id === owner.id && !p.deceased && !p.retiredOn && !p.custodyCaseId);
  }
}

function responsibleOfficeHolder(state: GameState, row: Commitment) {
  return row.officePostId ? state.civic.contacts.find(person => person.postId === row.officePostId && !person.deceased && !person.retiredOn && !person.custodyCaseId) : undefined;
}

function resolution(state: GameState, row: Commitment): Pick<Commitment, 'status' | 'result'> | undefined {
  if (row.condition.kind === 'payment') {
    const { fromId, toId } = row.condition;
    if (!canTransferPersonally(state, fromId) || !canTransferPersonally(state, toId))
      return { status: 'sin efecto', result: 'Una de las partes ya no puede efectuar o recibir el pago.' };
    if (row.deadline <= state.currentDate) return { status: 'incumplido', result: 'Venció el plazo y el pago no se hizo.' };
    return;
  }
  if (!canExerciseExecutive(state) || !row.officePostId && (!counterpartExists(state, row) || row.presidentId !== state.constitution.playerPersonId))
    return { status: 'sin efecto', result: 'La Presidencia o la contraparte ya no puede mantener el acuerdo.' };
  const { condition } = row;
  if (row.status === 'ofrecido') {
    if (row.deadline <= state.currentDate) return { status: 'sin efecto', result: 'Venció sin respuesta.' };
    if (condition.kind === 'bill' && !state.civic.bills.some(bill => bill.id === condition.billId))
      return { status: 'sin efecto', result: 'El expediente se cerró antes de aceptar la propuesta.' };
    if (condition.kind === 'allocation' && paidAtThreshold(state, condition))
      return { status: 'sin efecto', result: 'Ya se alcanzaron el nivel y el pago mínimo en un cierre mensual.' };
    return undefined;
  }
  if (condition.kind === 'bill') {
    const vote = state.civic.history.find(v => v.id === condition.billId && v.date >= (row.acceptedOn ?? row.date) && v.date <= row.deadline);
    if (vote?.status === 'aprobada') return { status: 'cumplido', result: 'El expediente fue aprobado por su procedimiento ordinario.' };
    if (vote?.status === 'rechazada' || vote?.status === 'retirada') return { status: 'incumplido', result: 'El expediente se cerró sin aprobación.' };
  } else if (condition.kind === 'allocation') {
    const paid = paidAtThreshold(state, condition);
    if (paid && paid > (row.acceptedOn ?? row.date) && paid <= row.deadline)
      return { status: 'cumplido', result: 'El cierre mensual registró el nivel acordado y el pago mínimo exigido.' };
  }
  if (row.deadline <= state.currentDate) return row.officePostId && !responsibleOfficeHolder(state, row)
    ? { status: 'sin efecto', result: 'El cargo estaba vacante al vencer el plazo para realizar la actuación.' }
    : { status: 'incumplido', result: 'Venció el plazo sin que se cumpliera la condición registrada.' };
}

export function commitmentPaymentProblem(state: GameState, row: Commitment) {
  const { condition } = row;
  if (row.status !== 'aceptado' || condition.kind !== 'payment' || state.currentDate > row.deadline)
    return 'El pago ya no está pendiente.';
  return personalExchangeProblem(state, [{ ...condition, kind: 'money' }]);
}

function payObligation(state: GameState, row: Commitment) {
  if (row.condition.kind !== 'payment' || commitmentPaymentProblem(state, row)) return state;
  return executePersonalExchange(state, [{ ...row.condition, kind: 'money' }], row.id);
}

export function payNegotiatedCommitment(state: GameState, id: string) {
  const row = interlocutionLedger(state).commitments.find(record => record.id === id);
  if (state.phase !== 'playing' || state.campaignEnd || !row || row.condition.kind !== 'payment'
    || row.condition.fromId !== state.constitution.playerPersonId) return state;
  const paid = payObligation(state, row);
  return paid === state ? state : settleCommitments(paid, id);
}

function commitmentNotice(state: GameState, stage: 'plazo' | 'incumplimiento', rows: Commitment[]) {
  if (!rows.length) return state;
  const id = `compromisos-${stage}-${state.currentDate}`;
  const lines = rows.map(row => {
    const owner = commitmentOwner(row);
    const name = owner.kind === 'organization' ? organizationById(state.civic, owner.id)?.name
      : owner.kind === 'party' ? state.politics.parties.find(party => party.id === owner.id)?.acronym
        : state.civic.contacts.find(contact => contact.id === row.actorId)?.name;
    const target = commitmentActionLabel(state, row.topic, row.condition);
    const counterpart = name ? ` con ${name}` : '';
    const date = formatCalendarDateShort(row.deadline);
    return stage === 'plazo'
      ? `El acuerdo${counterpart} sobre «${target}» vence el ${date}. Puede consultar en el registro qué queda por acreditar.`
      : `El acuerdo${counterpart} sobre «${target}» ha quedado incumplido. ${row.result ?? `Su fecha límite era el ${date}.`}`;
  });
  const body = lines.join('\n');
  const references = rows.map(row => ({ kind: 'commitment' as const, id: row.id }));
  const existing = state.civic.messages.find(row => row.id === id);
  if (existing) return existing.body === body ? state : { ...state, civic: { ...state.civic,
    messages: state.civic.messages.map(row => row === existing ? { ...row, body, references } : row) } };
  const chief = state.civic.contacts.find(person => person.postId === 'asesor-gabinete' && !person.deceased && !person.retiredOn);
  const message: PrivateMessage = { id, date: state.currentDate, senderId: chief?.id ?? 'presidencia', senderPost: 'Jefatura de Gabinete',
    topic: 'compromisos', priority: 'importante', title: stage === 'plazo' ? 'Compromisos que vencen en siete días' : 'Compromisos incumplidos',
    body,
    references,
  };
  return { ...state, civic: { ...state.civic, messages: [message, ...state.civic.messages] } };
}

export function settleCommitments(input: GameState, paidId?: string): GameState {
  const ledger = input.civic.interlocution;
  if (!ledger?.commitments.length) return input;
  let state = input;
  const commitments = ledger.commitments.flatMap(original => {
    let row = original;
    if (!commitmentOpen(row)) {
      const age = row.resolvedOn ? daysBetween(row.resolvedOn, state.currentDate) : 0;
      const lasting = row.status === 'cumplido' || row.status === 'incumplido' ? COMMITMENT_IMPACTS[commitmentImportance(state, row)].days : 0;
      return age > 720 && age >= lasting ? [] : [row];
    }
    const condition = row.condition;
    if (row.officePostId && row.status === 'aceptado' && condition.kind === 'allocation'
      && state.currentDate >= addDays(row.acceptedOn ?? row.date, 7) && state.currentDate < row.deadline) {
      const current = responsibleOfficeHolder(state, row);
      if (current && row.attemptedBy !== current.id && state.civic.cabinet[condition.ministryId] === current.id) {
        const likelihood = clamp(27 + current.integrity * .57 + (current.competence - 50) * .24, 10, 98);
        const level = allocationLevel(state, condition);
        if (level < condition.threshold && randomDraw(state.civic.seed, `cumplimiento/${row.id}/${current.id}`) < likelihood) {
          state = applyAllocation(state, condition);
        }
        row = { ...row, attemptedOn: state.currentDate, attemptedBy: current.id };
      }
    }
    if (row.status === 'aceptado' && condition.kind === 'payment' && condition.fromId !== row.presidentId
      && state.currentDate === row.deadline) {
      const payer = state.civic.contacts.find(person => person.id === condition.fromId);
      const willingness = payer ? clamp(25 + payer.integrity * .57 + (payer.trust - 50) * .22
        + (payer.trait === 'pragmatismo' ? 8 : 0), 5, 96) : 0;
      if (randomDraw(state.civic.seed, `cumplimiento/${row.id}`) < willingness) {
        const paid = payObligation(state, row);
        if (paid !== state) { state = paid; paidId = row.id; }
      }
    }
    const paid = paidId === row.id && row.condition.kind === 'payment';
    const final = paid ? { status: 'cumplido' as const, result: 'El importe se transfirió entre las dos cuentas personales.' } : resolution(state, row);
    if (!final) return [row];
    const acceptanceOwner = commitmentOwner(row);
    const holder = responsibleOfficeHolder(state, row);
    const owner = holder ? { kind: 'person' as const, id: holder.id } : acceptanceOwner;
    const changed = { ...row, ...final, resolvedOn: state.currentDate };
    if (row.status === 'aceptado') state = setRelationshipModifier(state, acceptanceOwner, acceptanceId(row.id));
    if (final.status === 'incumplido' || final.status === 'cumplido') {
      const scale = COMMITMENT_IMPACTS[commitmentImportance(state, row)];
      const id = `acuerdo-${row.id}`;
      const action = commitmentActionLabel(state, row.topic, row.condition);
      const effect = final.status === 'cumplido' ? scale.fulfilled : scale.missed;
      const durable = owner.kind === 'person' && row.presidentId === state.constitution.playerPersonId
        ? consolidatePersonalTrust(state, owner.id, effect * .35) : { state, change: 0 };
      state = durable.state;
      state = setRelationshipModifier(state, owner, id, { id, label: `${final.status === 'cumplido' ? 'Cumplimiento' : 'Incumplimiento'} · ${action}`,
        value: effect - durable.change, fadesFrom: state.currentDate,
        ...(owner.kind === 'person' && { relationshipPlayerId: row.presidentId }),
        expiresOn: addDays(state.currentDate, scale.days), detail: changed.result });
      if (row.condition.kind === 'allocation' && !row.officePostId && row.presidentId === state.constitution.playerPersonId) {
        const pressure = final.status === 'cumplido' ? -scale.fulfilled : Math.abs(scale.missed);
        state = recordPoliticalPressure(state, pressure * .22);
      }
      if (row.visibility === 'publica') state = addNews(state, [nationalNews(state, {
        id: 'acuerdo-publico-' + row.id, headline: `${final.status === 'cumplido' ? 'Compromiso cumplido' : 'Compromiso incumplido'} · ${action}`,
        summary: changed.result!, category: 'politica', references: row.topic.references,
        editorial: {
          headline: `El compromiso sobre «${row.topic.title}» ${final.status === 'cumplido' ? 'se cumple' : 'queda incumplido'}`,
          lead: changed.result?.replace('El cierre mensual registró', 'Las cuentas del mes registraron'),
          context: publicCommitmentContext(row), protagonistId: null,
        },
      })]);
      if (final.status === 'incumplido') state = withdrawEndorsementForBreach(state, row);
    }
    return [changed];
  });
  if (commitments.length !== ledger.commitments.length || commitments.some((row, i) => row !== ledger.commitments[i]))
    state = { ...state, civic: { ...state.civic, interlocution: { ...interlocutionLedger(state), commitments } } };
  const upcoming = commitments.filter(row => row.status === 'aceptado' && daysBetween(state.currentDate, row.deadline) === 7);
  const failed = commitments.filter(row => row.status === 'incumplido' && row.resolvedOn === state.currentDate);
  return commitmentNotice(commitmentNotice(state, 'plazo', upcoming), 'incumplimiento', failed);
}
