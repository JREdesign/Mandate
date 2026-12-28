import { LAW_BY_ID } from '../civicData';
import { knowsConfidentialFact, learnConfidentialFact } from '../confidentialFacts';
import { proposalUnavailable, proposeBill } from '../legislation';
import { policyPreference } from '../opinions';
import { clamp, valueLabel } from '../policies';
import { relationshipOwner } from '../relationships';
import { partiesFor, type Element, type OperatingFamily, type ProposalContext } from './catalog';

const scope = ({ state, person }: ProposalContext) => relationshipOwner(state.civic, person);

export const initiative: OperatingFamily<'initiative'> = {
  label: 'Presentar una iniciativa', side: 'offered', bilateral: true,
  options: (context, _source, side = 'offered') => Object.values(LAW_BY_ID)
    .filter(law => !law.administrative && !law.provisions && !law.legacy
      && (side === 'offered' || context.state.civic.cabinet[law.ministry] === context.person.id))
    .map(law => ({ kind: 'initiative', lawId: law.id, value: law.control?.proposal })),
  card: (_context, item) => {
    const law = LAW_BY_ID[item.lawId];
    return { title: law?.title ?? 'Iniciativa legislativa', category: 'Iniciativas', ministryId: law?.ministry,
      amount: law?.control && item.value !== undefined ? valueLabel(law.id, item.value) : undefined, detail: 'Presentar la medida',
      explanation: 'La actuación se tramita por el cauce constitucional correspondiente. Si requiere votación, el resultado queda en manos del pleno.' };
  },
  unavailable: ({ state, person }, item, _source, side = 'offered') => {
    const law = LAW_BY_ID[item.lawId];
    if (!law || law.administrative || law.provisions || law.legacy) return 'Esta forma de presentar la medida no está disponible.';
    if (side === 'requested' && state.civic.cabinet[law.ministry] !== person.id) return 'La iniciativa tendría que impulsarla el ministerio competente.';
    return proposalUnavailable(state, item.lawId, item.value);
  },
  score: ({ state, person }, item) => {
    const law = LAW_BY_ID[item.lawId];
    const position = policyPreference(person, { lawId: item.lawId, value: item.value, amended: false }, state.civic).value;
    return clamp(49 + position * .32 + (state.civic.attention[law.issue] - 50) * .15, 8, 92);
  },
  scope, goal: item => item.lawId,
  execute: ({ state }, item) => ({ state: proposeBill(state, item.lawId, item.value) }),
};

export const secret: OperatingFamily<'secret'> = {
  label: 'Información reservada', side: 'offered', bilateral: true,
  options: (context, _source, side = 'offered') => {
    const { fromId, toId } = partiesFor(context, side);
    return Object.values(context.state.confidentialFacts ?? {}).flatMap<Element<'secret'>>(fact => {
      if (fact.publicOn || !knowsConfidentialFact(fact, fromId)) return [];
      if (fact.subjectId === toId) return [{ kind: 'secret' as const, factId: fact.id, use: 'pressure' as const }];
      return knowsConfidentialFact(fact, toId) ? [] : [{ kind: 'secret' as const, factId: fact.id, use: 'share' as const }];
    });
  },
  card: ({ state }, item) => {
    const fact = state.confidentialFacts?.[item.factId];
    const seen = fact && knowsConfidentialFact(fact, state.constitution.playerPersonId);
    return { title: seen ? fact.title : 'Documento reservado', category: 'Información reservada',
      detail: item.use === 'pressure' ? 'Presionar con su publicación' : 'Compartir en privado',
      explanation: item.use === 'pressure' ? 'Amenazar con publicarlo a cambio de una actuación es ilegal. La otra parte puede resistirse o denunciar la amenaza.'
        : 'El contenido solo se comunica al destinatario si se formaliza el acuerdo.' };
  },
  unavailable: (context, item, _source, side = 'offered') => {
    const { fromId, toId } = partiesFor(context, side);
    const fact = context.state.confidentialFacts?.[item.factId];
    if (!fact || fact.publicOn || !knowsConfidentialFact(fact, fromId)) return 'Ese documento ya no está disponible para esta parte.';
    if (item.use === 'share') return knowsConfidentialFact(fact, toId) ? 'La otra parte ya conoce el hecho.' : undefined;
    if (item.use !== 'pressure' || toId !== fact.subjectId) return 'La amenaza tendría que dirigirse a la persona a la que afecta el hecho.';
    if (fact.lastPressure && fact.lastPressure.meetingId !== context.meeting.id)
      return 'Este documento ya se usó para presionar. Su publicación todavía puede tener consecuencias.';
  },
  score: ({ state, person }, item, _source, side = 'offered') => {
    const fact = state.confidentialFacts?.[item.factId];
    const weight = fact?.sensitivity ?? 0;
    if (item.use === 'pressure') return side === 'offered' ? 43 + weight * (27 - person.integrity * .16) : 33;
    return side === 'offered' ? 52 + weight * 18 : 54 - weight * 14;
  },
  scope, goal: item => item.factId,
  execute: (context, item, _id, _source, side = 'offered') => {
    const { fromId, toId } = partiesFor(context, side);
    return { state: item.use === 'share' ? learnConfidentialFact(context.state, item.factId, toId, fromId) : context.state };
  },
};
