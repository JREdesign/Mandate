import { levelFactor } from './budgetLevels';
import { recordPoliticalPressure } from './wellbeing/model';
import { addDays, daysBetween, formatCalendarDateShort } from './calendar';
import { formatSpanishDateLong } from './concepts';
import { LAW_BY_ID } from './civicData';
import { commitmentActionLabel } from './commitmentActions';
import { canExerciseExecutive, partyRecognized } from './constitution/rules';
import { interiorLevel } from './interior/budget';
import type { InteriorArea } from './interior/profile';
import { justiceLevel } from './justice/budget';
import type { JusticeArea } from './justice/profile';
import { addNews, nationalNews } from './news';
import { organizationById } from './organizations';
import { consolidatePersonalTrust, relationshipOwner, setRelationshipModifier, sameRelationship, type RelationshipOwner } from './relationships';
import type { DialogueTopic, InterlocutionState } from './interlocution';
import type { GameState, MeetingVisibility, NewsReference, PoliticalContact, PrivateMessage } from './types';

export type CommitmentCondition =
  | { kind: 'allocation'; ministryId: 'interior'; area: InteriorArea; threshold: number; label: string; baseline?: number }
  | { kind: 'allocation'; ministryId: 'justicia'; area: JusticeArea; threshold: number; label: string; baseline?: number }
  | { kind: 'bill'; billId: string; lawId: string };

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
  return commitmentsForOwner(state, person ? relationshipOwner(state.civic, person) : { kind: 'person', id });
}

export function commitmentImportance(state: GameState, row: Pick<Commitment, 'condition' | 'topic' | 'owner' | 'actorId' | 'organizationId' | 'importance'>): CommitmentImportance {
  if (row.importance) return row.importance;
  const condition = row.condition;
  if (condition.kind === 'allocation') {
    const levels = condition.threshold - (condition.baseline ?? condition.threshold - 5);
    return levels <= 5 ? 'menor' : levels <= 10 ? 'importante' : 'estrategico';
  }
  const owner = commitmentOwner(row);
  const group = owner.kind === 'organization' && organizationById(state.civic, owner.id);
  const direct = group && ((group.interests[row.topic.issue] ?? 0) !== 0 || (LAW_BY_ID[condition.lawId]?.groupEffects?.[group.id] ?? 0) !== 0);
  return row.topic.priority >= 85 && direct ? 'estrategico' : 'importante';
}

export function paidAllocation(state: GameState, condition: Extract<CommitmentCondition, { kind: 'allocation' }>) {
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
  return condition.kind === 'bill' ? `ley/${condition.lawId}` : `${condition.ministryId}/${condition.area}`;
}

export function canOfferCommitment(state: GameState, owner: RelationshipOwner, condition?: CommitmentCondition, exceptId?: string) {
  if (!condition || commitmentsForOwner(state, owner).some(row => row.id !== exceptId && (commitmentOpen(row) || row.date === state.currentDate)
    && commitmentSubject(row.condition) === commitmentSubject(condition))) return false;
  if (condition.kind === 'bill') return state.civic.bills.some(row => row.id === condition.billId && row.lawId === condition.lawId);
  return (condition.ministryId === 'interior' ? !!state.interior : !!state.justice) && !paidAtThreshold(state, condition);
}

export function createCommitment(state: GameState, person: PoliticalContact, topic: DialogueTopic, visibility: MeetingVisibility,
  status: Extract<CommitmentStatus, 'aceptado' | 'ofrecido' | 'rechazado'>): Commitment {
  const owner = relationshipOwner(state.civic, person);
  const proposed = topic.demand!;
  const condition: CommitmentCondition = proposed.kind === 'bill' ? proposed : { ...proposed,
    baseline: proposed.baseline ?? (proposed.ministryId === 'interior' ? interiorLevel(state, proposed.area) : justiceLevel(state, proposed.area)),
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

const acceptanceId = (id: string) => `aceptacion-${id}`;
function publicCommitmentContext(row: Commitment): NewsReference[] {
  const { condition } = row;
  return [
    { kind: 'commitment', id: row.id },
    condition.kind === 'bill' ? { kind: 'legislative-file', id: condition.billId }
      : { kind: 'ministry-budget', id: `${condition.ministryId}/${condition.area}` },
    ...(row.organizationId ? [{ kind: 'organization' as const, id: row.organizationId }] : []),
  ];
}

export function recordCommitmentAcceptance(state: GameState, row: Commitment) {
  const id = acceptanceId(row.id);
  const action = commitmentActionLabel(state, row.topic, row.condition);
  const next = setRelationshipModifier(state, commitmentOwner(row), id, { id, label: `Compromiso adquirido · ${action}`, value: 1,
    expiresOn: addDays(state.currentDate, 30), detail: 'Apoyo inicial mientras se comprueba la condición acordada.' });
  if (row.visibility !== 'publica' || commitmentImportance(state, row) === 'menor') return next;
  return addNews(next, [nationalNews(next, { id, category: 'politica', headline: 'Presidencia adquiere un compromiso · ' + action,
    summary: 'El acuerdo se revisará el ' + formatCalendarDateShort(row.deadline) + '.', references: row.topic.references,
    editorial: {
      headline: `Presidencia se compromete sobre «${row.topic.title}»`,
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

function resolution(state: GameState, row: Commitment): Pick<Commitment, 'status' | 'result'> | undefined {
  if (row.presidentId !== state.constitution.playerPersonId || !canExerciseExecutive(state) || !counterpartExists(state, row))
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
  } else {
    const paid = paidAtThreshold(state, condition);
    if (paid && paid > (row.acceptedOn ?? row.date) && paid <= row.deadline)
      return { status: 'cumplido', result: 'El cierre mensual registró el nivel acordado y el pago mínimo exigido.' };
  }
  if (row.deadline <= state.currentDate) return { status: 'incumplido', result: 'Venció el plazo sin que se cumpliera la condición registrada.' };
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

export function settleCommitments(input: GameState): GameState {
  const ledger = input.civic.interlocution;
  if (!ledger?.commitments.length) return input;
  let state = input;
  const commitments = ledger.commitments.flatMap(row => {
    if (!commitmentOpen(row)) {
      const age = row.resolvedOn ? daysBetween(row.resolvedOn, state.currentDate) : 0;
      const lasting = row.status === 'cumplido' || row.status === 'incumplido' ? COMMITMENT_IMPACTS[commitmentImportance(state, row)].days : 0;
      return age > 720 && age >= lasting ? [] : [row];
    }
    const final = resolution(state, row);
    if (!final) return [row];
    const owner = commitmentOwner(row);
    const changed = { ...row, ...final, resolvedOn: state.currentDate };
    if (row.status === 'aceptado') state = setRelationshipModifier(state, owner, acceptanceId(row.id));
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
      if (row.condition.kind !== 'bill' && row.presidentId === state.constitution.playerPersonId) {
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
    }
    return [changed];
  });
  if (commitments.length !== ledger.commitments.length || commitments.some((row, i) => row !== ledger.commitments[i]))
    state = { ...state, civic: { ...state.civic, interlocution: { ...ledger, commitments } } };
  const upcoming = commitments.filter(row => row.status === 'aceptado' && daysBetween(state.currentDate, row.deadline) === 7);
  const failed = commitments.filter(row => row.status === 'incumplido' && row.resolvedOn === state.currentDate);
  return commitmentNotice(commitmentNotice(state, 'plazo', upcoming), 'incumplimiento', failed);
}
