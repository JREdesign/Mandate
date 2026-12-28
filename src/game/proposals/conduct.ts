import { addDays } from '../calendar';
import { discloseConfidentialFact, isNegotiationOffence, knowsConfidentialFact, writeConfidentialFact, type NegotiationOffence } from '../confidentialFacts';
import { currentGovernment } from '../constitution/rules';
import { increaseRealCorruption, realCorruptionIndex, recordCorruption } from '../integrity';
import { registerJudicialLead } from '../justice/cases/model';
import { judicialRegion } from '../justice/cases/origins';
import { clamp } from '../policies';
import { randomDraw } from '../random';
import { announcePublicRepercussion } from '../repercussions';
import { setRelationshipModifier } from '../relationships';
import type { GameState, PoliticalContact } from '../types';
import { recordCorruptConduct } from '../wellbeing/model';
import type { ProposalContext } from './catalog';
import type { ProposalLaw } from './law';

const scale = { moderada: { actual: 3, initial: 1, public: 7 }, grave: { actual: 5, initial: 2, public: 11 } } as const;
const governmentActor = (state: GameState, id: string) => currentGovernment(state)?.personId === id || Object.values(state.civic.cabinet).includes(id);

export function suspicionChance(actual: number) {
  const anchors = [[0, .08], [10, .10], [25, .20], [50, .40], [75, .65], [100, .85]] as const;
  const upper = Math.max(1, anchors.findIndex(([level]) => level >= actual));
  const [x0, y0] = anchors[upper - 1];
  const [x1, y1] = anchors[upper];
  return y0 + (y1 - y0) * clamp((actual - x0) / (x1 - x0), 0, 1);
}

export function recordNegotiationConduct(context: ProposalContext, law: ProposalLaw, id: string, subjectId: string,
  stage: NegotiationOffence['stage'], account: string) {
  const { state, meeting, person } = context;
  const playerId = state.constitution.playerPersonId;
  const witnessId = subjectId === playerId ? person.id : playerId;
  const side = subjectId === playerId ? 'offered' : 'requested';
  const directThreats = law.threats.filter(term => term.side === side);
  const used = directThreats.length && directThreats.every(term => state.confidentialFacts?.[term.factId]?.lastPressure?.meetingId === meeting.id);
  if (state.confidentialFacts?.[id] || used && law.kind === 'coaccion' && !law.bribe) return state;
  const amounts = scale[law.severity];
  let civic = increaseRealCorruption(state.civic, subjectId, amounts.actual);
  const draw = randomDraw(civic.seed, `sospecha/${id}`, 10_000) / 10_000;
  const perception = governmentActor(state, subjectId) && draw < suspicionChance(realCorruptionIndex(civic, subjectId)) ? amounts.initial : 0;
  if (perception) civic = recordCorruption(civic, state.currentDate, `sospecha/${id}`, 'Sospechas de trato de favor', perception);
  let next = writeConfidentialFact({ ...state, civic }, {
    id, kind: law.kind, subjectId, witnessId, meetingId: meeting.id, stage, severity: law.severity, perception,
    date: state.currentDate, title: law.kind === 'soborno' ? 'Contrapartida personal por un favor político' : 'Presiones en una reunión',
    account, sensitivity: law.severity === 'grave' ? .88 : .66,
    knownBy: { [subjectId]: { date: state.currentDate }, [witnessId]: { date: state.currentDate, sourceId: subjectId } },
  });
  for (const { factId } of directThreats) {
    const fact = next.confidentialFacts?.[factId];
    if (!fact || fact.lastPressure) continue;
    next = writeConfidentialFact(next, { ...fact, lastPressure: { by: subjectId, date: state.currentDate, meetingId: meeting.id } });
    const relationId = `presion/${factId}`;
    next = setRelationshipModifier(next, { kind: 'person', id: person.id }, relationId, { id: relationId, value: -7,
      label: 'Presiones en privado', detail: 'La amenaza durante la reunión dañó la confianza entre ambos.',
      relationshipPlayerId: playerId, fadesFrom: state.currentDate, expiresOn: addDays(state.currentDate, 180) });
  }
  return subjectId === playerId ? recordCorruptConduct(next, law.severity === 'grave' ? 1 : .65) : next;
}

export function canReportNegotiationConduct(state: GameState, id: string, by = state.constitution.playerPersonId) {
  const fact = state.confidentialFacts?.[id];
  return !!fact && isNegotiationOffence(fact) && by === fact.witnessId && !fact.denunciation && !!state.justice
    && !state.civic.contacts.find(person => person.id === fact.subjectId)?.foreignOffice
    && state.phase === 'playing' && !state.campaignEnd;
}

export function reportNegotiationConduct(state: GameState, id: string, by = state.constitution.playerPersonId) {
  if (!canReportNegotiationConduct(state, id, by)) return state;
  const fact = state.confidentialFacts![id] as NegotiationOffence;
  const subject = state.civic.contacts.find(person => person.id === fact.subjectId);
  const regionId = subject && judicialRegion(state, subject);
  if (!regionId) return state;
  const recorded = writeConfidentialFact(state, { ...fact, denunciation: { by, date: state.currentDate } });
  const lead = registerJudicialLead(recorded, { id, personId: fact.subjectId, regionId, source: 'denuncia', category: 'integridad-publica',
    trace: fact.stage === 'oferta' ? .77 : .83, occurred: true, severity: fact.severity === 'grave' ? .67 : .48,
    conduct: { kind: 'negociacion', factId: id, date: fact.date }, officeRelated: governmentActor(state, fact.subjectId),
    reason: 'Una de las partes aporta los términos comunicados durante la reunión. La Fiscalía valorará su alcance.',
    references: [{ kind: 'person', id: fact.subjectId }],
  });
  // The participant can retry if an existing case prevents a separate instruction.
  return lead === recorded ? state : lead;
}

export function shouldReportOffer(state: GameState, witness: PoliticalContact, id: string, relationship: number) {
  const fact = state.confidentialFacts?.[id];
  if (!fact || !isNegotiationOffence(fact) || !canReportNegotiationConduct(state, id, witness.id)) return false;
  const threshold = clamp(9 + witness.integrity * .70 - relationship * .31 + (fact.kind === 'coaccion' ? 13 : 0)
    + (fact.severity === 'grave' ? 12 : 0) - (witness.trait === 'pragmatismo' ? 9 : 0), 5, 85);
  return randomDraw(state.civic.seed, `denuncia/${id}/${witness.id}`) < threshold;
}

/** The court may make a documented allegation public, independently of its later verdict. */
export function makeNegotiationConductPublic(state: GameState, id: string) {
  const fact = state.confidentialFacts?.[id];
  if (!fact || !isNegotiationOffence(fact) || fact.publicOn) return state;
  const next = discloseConfidentialFact(state, id);
  if (!governmentActor(state, fact.subjectId)) return next;
  const rumour = `sospecha/${id}`;
  const civic = { ...next.civic, corruption: { ...next.civic.corruption, incidents: next.civic.corruption.incidents.filter(row => row.id !== rumour) } };
  return { ...next, civic: recordCorruption(civic, next.currentDate, `publicacion/${id}`, 'Se hace pública una denuncia de corrupción', scale[fact.severity].public) };
}

export function publishKnownFact(state: GameState, id: string) {
  const playerId = state.constitution.playerPersonId;
  const fact = state.confidentialFacts?.[id];
  if (!fact || fact.publicOn || !knowsConfidentialFact(fact, playerId) || state.phase !== 'playing' || state.campaignEnd
    || state.constitution.provisions.expresion === 'controlada') return state;
  // For a criminal allegation the judicial channel verifies the record and handles public disclosure.
  if (isNegotiationOffence(fact)) return reportNegotiationConduct(state, id);
  const subject = state.civic.contacts.find(person => person.id === fact.subjectId);
  if (!subject) return state;
  const headline = `Sale a la luz información reservada sobre ${subject.name}`;
  const next = setRelationshipModifier(discloseConfidentialFact(state, id), { kind: 'person', id: subject.id }, `publicacion/${id}`, {
    id: `publicacion/${id}`, label: 'Publicación de información reservada', value: -7 - 7 * fact.sensitivity, relationshipPlayerId: playerId,
    fadesFrom: state.currentDate, expiresOn: addDays(state.currentDate, 180), detail: 'Hiciste pública información que hasta entonces era privada.' });
  return announcePublicRepercussion(next, { id: `publicacion/${id}`, kind: 'declaracion', title: headline,
    references: [{ kind: 'person', id: subject.id }], coverage: { headline, summary: fact.account, category: 'sociedad',
      editorial: { protagonistId: subject.id, lead: fact.account } },
    changes: subject.influence >= 45 ? [{ issue: 'justicia', attention: 1 + subject.influence * .025 * fact.sensitivity, satisfaction: 0 }] : [] });
}
