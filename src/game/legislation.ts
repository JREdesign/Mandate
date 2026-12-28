import { addDays, daysBetween, formatCalendarDateShort } from './calendar';
import { formatSpanishDateLong, formatSpanishInteger, formatSpanishNumber } from './concepts';
import { closeBillDebate, recordBillDebate } from './billRelations';
import { settleCommitments } from './commitments';
import { renewInternationalObligations } from './diplomacy/treaties';
import { foreignInitiatives } from './diplomacy/initiative';
import { randomDraw } from './characters';
import { ISSUES, LAW_BY_ID, lawIssueWeights } from './civicData';
import { organizationById, organizationsFor, type SocialGroup } from './organizations';
import { applyIssueChanges, electoratePolicySignal, evolvePublicOpinion, explainTotal, fadingModifierValue, fadingPopularity,
  organizationAudienceSupport, organizationOpinions, policyPreference, popularityExplanation, positionExplanation } from './opinions';
import { billAxis, billValue, changedProvisions, clamp, currentProvisions, currentValue, lawTitle, policyChange, policyIntensity, round1, round3, taxActive, taxProposal, validProvisions, validValue, valueLabel } from './policies';
import { getGovernmentMajorityStatus, normalizePartyShares, withOpinionSwing } from './politics';
import { advancePersonnel } from './personnel';
import { ageCorruption, corruptionIndex } from './integrity';
import { isNegotiatedEndorsement } from './endorsements';
import { addNews, nationalNews, opinionNews } from './news';
import { scheduleRepercussion } from './repercussions';
import { advancePolicyExecution, queuePolicyExecution } from './policyExecution';
import { evolveElectorateIdeology } from './ideology';
import { latestEconomy, unemploymentRate } from './economy/accounts';
import { addDemandImpulse } from './economy/model';
import { advanceEconomyAndConstruction } from './construction';
import { reportConstructionMilestones } from './constructionPublicity';
import { resourceOpinionSignals } from './resources/model';
import { addParliamentEvent, leadingPartyVotes, parliamentUnavailable, parliamentaryMatters, recordParliamentEvent, recordVote, splitPartyVote } from './parliament';
import { legislativeWaitMessage, ordinaryLawWait } from './legislativeStability';
import { applyParliamentaryDefeat, organizationHasDefeatResponse } from './parliamentaryDefeats';
import { partyPoliticalAlignment } from './relationships';
import { communicateManagement } from './management/communication';
import { reviewManagement } from './management/model';
import { countReformVote, reconcileReforms, submitReform, withdrawReform } from './constitution/reforms';
import type { ReformDraft } from './constitution/model';
import { constitutionalLawConflict, ordinaryLawRoute } from './constitution/ordinaryLaw';
import { canActPublicly, canExerciseExecutive, canHoldPrototypeMobilization } from './constitution/rules';
import { canTakeDirectExecutiveDecision } from './constitution/rules';
import type { TransportGeography } from './transportGeography';
import { EMERGENCY_EXTENSION } from './interior/laws';
import { emergencyExtensionUnavailable, endEmergency, extendEmergency } from './interior/emergency';
import { interiorProfile } from './interior/profile';
import { PRESIDENTIAL_REMUNERATION } from './finance/remunerationLaw';
import { remunerationResponse } from './finance/remunerationOpinion';
import { startPersonalFinances } from './personalFinances';
import { recordPoliticalPressure } from './wellbeing/model';
import type { BillRecord, BillText, CivicState, CivicIssue, GameState, NewsReference, OpinionModifier, PendingBill, PoliticalContact, ScheduledEvent, SimulatedNewsEvent, VoteResult } from './types';

export { createCivicState, contactOrganization } from './characters';
export { holdMeeting, meetingUnavailable } from './meetings';
export { billAxis, policyEffects, policyChange } from './policies';
export { socialPosition } from './opinions';

export function hasSimpleMajority(vote: Pick<VoteResult, 'yes' | 'no'>): boolean {
  return vote.yes > vote.no;
}

export interface GroupReaction {
  contact: PoliticalContact;
  score: number;
  stake: number;
  reason: string;
  modifiers: OpinionModifier[];
}

export function billOutlook(state: Pick<GameState, 'politics' | 'civic'> & Partial<Pick<GameState, 'constitution' | 'currentDate' | 'territorialEconomy'>>, text: BillText, pledges: string[] = []) {
  const { politics, civic } = state;
  const law = LAW_BY_ID[text.lawId];
  const salary = law.id === PRESIDENTIAL_REMUNERATION ? remunerationResponse(state, billValue(text)) : undefined;
  if (law.provisions && !text.previousProvisions) text = { ...text, previousProvisions: currentProvisions(civic, law.id) };
  const groups: GroupReaction[] = civic.contacts.filter(c => c.kind === 'social' && !c.deceased && !c.retiredOn
    && (!civic.sectorUnions?.[c.affiliationId] || !state.constitution || canActPublicly(state.constitution.provisions, 'sindicato'))).map(contact => {
    const stake = organizationById(civic, contact.affiliationId)?.interests[law.issue] ?? 0;
    const pledged = pledges.includes(contact.id);
    const position = salary ? explainTotal([
      { id: 'remuneracion', label: 'Reacción a la retribución propuesta', value: round1(salary.satisfaction * (2 + 3 * Math.abs(stake))) },
      ...(pledged ? [{ id: 'compromiso', label: 'Respaldo comprometido en audiencia', value: 12 }] : []),
    ], -100, 100) : positionExplanation(contact, text, state, pledged);
    const { value: score, modifiers } = position;
    let reason = law.debate[score >= 0 ? 0 : 1];
    if (law.control) reason = score > 10 ? 'Valora positivamente el cambio propuesto.' : score < -10 ? 'El cambio perjudica sus prioridades.' : 'Mantiene reservas sobre la medida.';
    if (pledged) reason = 'Su representante ha comprometido apoyo público.';
    return { contact, score, stake, reason, modifiers };
  });
  const weight = (g: GroupReaction) => (organizationById(civic, g.contact.affiliationId)?.reach ?? 0) * (.3 + Math.abs(g.stake));
  const totalWeight = groups.reduce((sum, g) => sum + weight(g), 0);
  const publicSignal = totalWeight ? groups.reduce((sum, g) => sum + g.score * weight(g), 0) / totalWeight : 0;
  const publicSupport = Math.round(50 + publicSignal / 2);
  const result: VoteResult = { yes: 0, no: 0, abstain: 0, byParty: {} };
  const explanations: Record<string, OpinionModifier[]> = {};
  const minister = civic.contacts.find(c => c.id === civic.cabinet[law.ministry]);
  const blockade = politics.brokenPactIds.length > 0 && getGovernmentMajorityStatus(politics).coalitionSeats < politics.absoluteMajority;
  for (const party of politics.parties.filter(p => p.seats > 0)) {
    const formerPartner = politics.brokenPactIds.includes(party.id);
    if (formerPartner || blockade && !politics.coalitionPartyIds.includes(party.id)) {
      result.byParty[party.id] = { yes: 0, no: party.seats, abstain: 0 };
      result.no += party.seats;
      explanations[party.id] = [{ id: 'base', label: 'Disponibilidad inicial', value: 50 },
        { id: 'ruptura', label: formerPartner ? 'Disciplina de voto tras la ruptura del pacto' : 'Bloqueo de la oposición al Gobierno en minoría', value: -50 }];
      continue;
    }
    const delegates = civic.contacts.filter(c => c.kind === 'parlamentario' && c.affiliationId === party.id);
    let personalPosition = 0;
    let influence = 0;
    let agreement = 0;
    let individualVotes = 0;
    for (const delegate of delegates) {
      if (delegate.deceased || delegate.retiredOn || delegate.custodyCaseId) continue;
      const reach = delegate.influence * (delegate.postId?.startsWith('parlamentario-') ? 5 : 1);
      personalPosition += round1(policyPreference(delegate, text, civic, currentValue(civic, text.lawId)).value * .3) * reach;
      if (pledges.includes(delegate.id)) {
        if (delegate.postId?.startsWith('diputado-')) individualVotes++;
        else agreement += reach;
      }
      influence += reach;
    }
    let pressure = 0;
    let reach = 0;
    for (const g of groups) {
      const link = weight(g) * Math.pow(clamp(1 - Math.abs(g.contact.axis - party.axis) / 155, .1, 1), 2);
      pressure += link * g.score;
      reach += link;
    }
    const ministerAxis = minister ? (law.dimension === 'social' ? minister.socialAxis : minister.axis) : 0;
    const partyAxis = law.dimension === 'social' && delegates.length ? delegates.reduce((total, c) => total + c.socialAxis, 0) / delegates.length : party.axis;
    const ministerSupport = minister ? (1 - Math.abs(partyAxis - ministerAxis) / 100) * minister.competence / 22 : 0;
    const intensity = policyIntensity(text, currentValue(civic, law.id));
    const rows: OpinionModifier[] = [
      { id: 'base', label: 'Disponibilidad inicial', value: 50 },
      ...(salary ? [{ id: 'remuneracion', label: 'Variación, proporción salarial y contexto', value: salary.vote }]
        : [{ id: 'ideologia', label: 'Afinidad del partido con la medida', value: round1((24 - Math.abs(partyAxis - billAxis(text, civic)) * .48) * Math.min(1.5, intensity + .3)) }]),
      { id: 'coalicion', label: 'Gobierno, coalición u oposición', value: party.id === politics.rulingPartyId ? 27 : politics.coalitionPartyIds.includes(party.id) ? 10 : -12 },
      { id: 'relaciones', label: 'Relación política del partido con la Presidencia', value: round1((partyPoliticalAlignment(party, state.currentDate).value - 50) * .45) },
      { id: 'criterio', label: 'Criterio personal de sus parlamentarios', value: influence ? round1(personalPosition / influence) : 0, detail: 'Influyen también los valores y las prioridades de sus representantes.' },
      { id: 'grupos', label: 'Presión de organizaciones próximas', value: reach && !salary ? round1(pressure / reach * .34) : 0 },
      { id: 'ministro', label: `Mediación de ${minister?.name ?? 'la cartera'}`, value: round1(ministerSupport), detail: 'Influyen la competencia del ministro y su proximidad al partido.' },
    ];
    if (minister && pledges.includes(minister.id)) rows.push({ id: 'patrocinio', label: 'Defensa del proyecto por el ministro', value: round1(2 + minister.competence * .05) });
    const raw = rows.reduce((sum, row) => sum + row.value, 0);
    const preliminary = clamp(raw, 2, 98);
    if (preliminary !== raw) rows.push({ id: 'limite-inicial', label: 'Límite de apoyo antes de los acuerdos', value: round1(preliminary - raw) });
    const pledgeGain = influence ? (100 - preliminary) * agreement / influence * .8 : 0;
    rows.push({ id: 'compromisos', label: 'Votos comprometidos en audiencia', value: round1(pledgeGain), detail: 'La dirección del grupo pesa cinco veces más que un diputado.' });
    const support = explainTotal(rows, 2, 98);
    const pledgedSeats = Math.min(individualVotes, party.seats);
    const uncommitted = splitPartyVote(party.seats - pledgedSeats, support.value);
    const { no, abstain } = uncommitted;
    const yes = uncommitted.yes + pledgedSeats;
    result.byParty[party.id] = { yes, no, abstain };
    explanations[party.id] = pledgedSeats ? [...support.modifiers, { id: 'votos-propios', label: 'Diputados que comprometen su voto', value: 0,
      detail: `${pledgedSeats} ${pledgedSeats === 1 ? 'diputado aporta su voto propio. El resto del grupo mantiene su criterio.' : 'diputados aportan su voto propio. El resto del grupo mantiene su criterio.'}` }] : support.modifiers;
    result.yes += yes;
    result.no += no;
    result.abstain += abstain;
  }
  return { result, publicSupport, groups, explanations };
}

export function proposalUnavailable(state: GameState, lawId: string, value?: number, repeal = false, provisions?: Record<string, number>): string | undefined {
  const law = LAW_BY_ID[lawId];
  if (!law || state.phase !== 'playing') return 'Medida no disponible.';
  if (law.ministry === 'interior' && !interiorProfile(state.playerNationId)) return 'La campaña todavía no tiene un perfil de Interior.';
  if (!canExerciseExecutive(state)) return 'La iniciativa corresponde al Gobierno en ejercicio.';
  const wait = law.administrative || lawId === EMERGENCY_EXTENSION ? undefined : ordinaryLawWait(state, lawId);
  if (wait) return legislativeWaitMessage(wait);
  if (plenaryOpen(state)) return 'Hay una sesión de votación en curso.';
  if (state.civic.bills.some(b => LAW_BY_ID[b.lawId].policyId === law.policyId)) return 'Esta medida ya se está tramitando.';
  if (repeal && !taxActive(state.civic, lawId)) return 'El impuesto no está vigente.';
  if (law.legacy && law.affectsRevenue) return 'Consulta el impuesto vigente en Hacienda.';
  if (!validProvisions(lawId, provisions) || (law.provisions && repeal)) return 'Selecciona un régimen válido para cada disposición.';
  if (lawId === EMERGENCY_EXTENSION) {
    const reason = emergencyExtensionUnavailable(state);
    if (reason) return reason;
    if (value !== undefined && value !== 1) return 'La prórroga tiene un plazo tasado de 15 días.';
    if (ordinaryLawRoute(state, lawId) === 'parlamento' && state.interior!.emergency!.endsOn <= addDays(state.currentDate, 7))
      return 'El pleno ordinario no puede celebrarse antes del vencimiento.';
  }
  const proposed = repeal ? 0 : value ?? law.control?.proposal ?? 1;
  if (law.control && !validValue(lawId, proposed)) return 'Introduce una cantidad válida dentro del intervalo.';
  if (lawId === PRESIDENTIAL_REMUNERATION && ordinaryLawRoute(state, lawId) !== 'parlamento')
    return 'La remuneración exige una votación que el marco constitucional actual no habilita.';
  const draft: BillText = { lawId, value: proposed, amended: false, ...(provisions && { provisions, previousProvisions: currentProvisions(state.civic, lawId) }) };
  const conflict = constitutionalLawConflict(state, draft);
  if (conflict) return conflict.message;
  if (law.provisions ? changedProvisions(draft).length === 0 : lawId !== EMERGENCY_EXTENSION && Math.abs(proposed - currentValue(state.civic, lawId)) < .0001)
    return 'Coincide con el valor vigente.';
  if (ordinaryLawRoute(state, lawId) === 'parlamento') return parliamentUnavailable(state);
  if (!canTakeDirectExecutiveDecision(state)) return 'La jefatura que dirige el Ejecutivo debe autorizar esta actuación directa.';
}

export function proposeBill(state: GameState, lawId: string, value?: number, repeal = false, provisions?: Record<string, number>): GameState {
  if (proposalUnavailable(state, lawId, value, repeal, provisions)) return state;
  const law = LAW_BY_ID[lawId];
  const number = state.civic.billNumber + 1;
  const bill: PendingBill = taxProposal(state.civic, {
    id: `ley-${number}`, lawId, value: repeal ? 0 : value ?? law.control?.proposal, amended: false,
    originalValue: currentValue(state.civic, lawId), introduced: state.currentDate, voteDate: addDays(state.currentDate, 7), pledges: [],
    ...(provisions && { provisions: { ...provisions }, previousProvisions: { ...currentProvisions(state.civic, lawId) } }),
  });
  if (ordinaryLawRoute(state, lawId) === 'ejecutiva') {
    const numbered = { ...state, civic: { ...state.civic, billNumber: number } };
    const applied = resolveBill(numbered, bill, true);
    return settleCommitments(addNews(applied.state, [applied.news]));
  }
  const event: ScheduledEvent = {
    id: `pleno-${bill.id}`, linkedEntityId: bill.id, date: bill.voteDate, title: lawTitle(bill),
    kind: 'votacion_ley', notes: 'Votación por mayoría simple.', pauseOnReach: true, status: 'pending',
  };
  const recentProposal = state.civic.history.some(entry =>
    LAW_BY_ID[entry.lawId].policyId === law.policyId && daysBetween(entry.date, state.currentDate) < 3);
  const recorded = recordBillDebate(state, bill);
  const debate = applyIssueChanges(recorded.civic, recentProposal ? [] : lawIssueWeights(law).map(([issue, weight]) => ({
    issue, attention: weight * (2 + policyIntensity(bill, bill.originalValue)), satisfaction: 0,
  })));
  const proposed = addParliamentEvent({
    ...recorded, civic: { ...debate.civic, bills: [...state.civic.bills, bill], billNumber: number },
  }, event);
  if (!debate.changes.length || state.civic.attention[law.issue] < 55 ||
      state.newsFeed.some(item => item.date === state.currentDate && item.id.startsWith('news-propuesta-'))) return proposed;
  return addNews(proposed, [nationalNews(state, {
    id: `news-propuesta-${bill.id}`, category: 'politica',
    headline: `El Congreso tramitará «${law.title}»`,
    summary: `El Gobierno presenta «${lawTitle(bill)}». La votación está prevista para el ${formatCalendarDateShort(bill.voteDate)}.`,
    references: [{ kind: 'law', id: lawId }, { kind: 'ministry', id: law.ministry }],
    issueChanges: debate.changes,
    editorial: {
      headline: `El Gobierno presenta su propuesta sobre «${law.title}»`,
      lead: `El Congreso prevé votar el texto el ${formatSpanishDateLong(bill.voteDate)}. La medida está aún en tramitación.`,
      paragraphs: [proposedMeasure(bill)],
      context: [{ kind: 'legislative-file', id: bill.id }],
      protagonistId: null,
    },
  })]);
}

function finishBillDebate(state: GameState, bill: Pick<PendingBill, 'id' | 'lawId'>, withdrawnOn?: string): GameState {
  const cleaned = closeBillDebate(state, bill, withdrawnOn);
  const civic = cleaned.civic;
  return { ...cleaned, civic: { ...civic, bills: civic.bills.filter(b => b.id !== bill.id),
    plenary: { ...civic.plenary, queue: civic.plenary.queue.filter(id => id !== bill.id) } } };
}

function closeBill(state: GameState, bill: PendingBill, record: BillRecord): GameState {
  const closed = finishBillDebate(state, bill, record.status === 'retirada' ? record.date : undefined);
  return { ...closed, civic: { ...closed.civic, history: [record, ...closed.civic.history] } };
}

export function withdrawBill(state: GameState, billId?: string): GameState {
  const pending = state.civic.bills.find(b => !billId || b.id === billId);
  if (!pending) return state;
  const bill = taxProposal(state.civic, pending);
  const record: BillRecord = { id: bill.id, lawId: bill.lawId, value: bill.value, amended: bill.amended, taxAction: bill.taxAction,
    provisions: bill.provisions, previousProvisions: bill.previousProvisions,
    previousValue: currentValue(state.civic, bill.lawId), date: state.currentDate, status: 'retirada' };
  return settleCommitments(recordParliamentEvent(closeBill(state, bill, record), bill.id));
}

export function withdrawParliamentaryMatter(state: GameState, id: string): GameState {
  if (!canExerciseExecutive(state)) return state;
  return state.constitution.pending.some(item => item.id === id) ? withdrawReform(state, id) : withdrawBill(state, id);
}

export function closeParliamentaryBusiness(state: GameState, reason: string): GameState {
  const withoutBills = state.civic.bills.reduce((next, bill) => withdrawBill(next, bill.id), state);
  return state.constitution.pending.reduce((next, reform) => withdrawReform(next, reform.id, reason), withoutBills);
}

function enactOrdinaryBill(civic: CivicState, draft: BillText): CivicState {
  const { lawId, value, amended, taxAction, provisions } = taxProposal(civic, draft);
  const law = LAW_BY_ID[lawId];
  if (lawId === EMERGENCY_EXTENSION) return civic;
  const text = { lawId, value, amended, taxAction, ...(provisions && { provisions }) };
  if (lawId === PRESIDENTIAL_REMUNERATION) return { ...civic, enacted: { ...civic.enacted, [law.policyId]: text } };
  const effects = policyChange(text, civic.enacted[law.policyId]);
  const implementation = queuePolicyExecution(civic, law.policyId, law.ministry, {
    gdpGrowth: effects.growth, inflation: effects.inflation, stability: effects.stability, technology: effects.technology,
  });
  return { ...implementation, enacted: { ...civic.enacted, [law.policyId]: text } };
}

function billReception(state: GameState, text: BillText, originalValue: number | undefined, publicSupport: number, passed: boolean) {
  if (text.lawId === PRESIDENTIAL_REMUNERATION) {
    const { satisfaction } = remunerationResponse(state, billValue(text));
    return passed ? [{ issue: 'fiscalidad' as const, attention: 1 + Math.abs(satisfaction) * .12, satisfaction }] : [];
  }
  const opinion = electoratePolicySignal(state, text, originalValue);
  const support = clamp((publicSupport - 50) * .65 + opinion * .3, -18, 18);
  const satisfaction = passed ? support : -support * .55;
  return lawIssueWeights(LAW_BY_ID[text.lawId]).map(([issue, weight]) => ({
    issue, attention: weight * (1 + Math.abs(support) * .12), satisfaction: weight * satisfaction,
  }));
}

/** Snapshot with an ordinary law in force and its first social response at today's conditions. */
export function projectOrdinaryApproval(state: GameState, text: BillText & { id?: string },
  originalValue: number | undefined, publicSupport: number): GameState {
  const cleaned = text.id ? finishBillDebate(state, { id: text.id, lawId: text.lawId }) : state;
  const received = applyIssueChanges(enactOrdinaryBill(cleaned.civic, text),
    billReception(state, text, originalValue, publicSupport, true));
  return { ...cleaned, civic: received.civic };
}

function proposedMeasure(bill: BillText, enacted = false) {
  const law = LAW_BY_ID[bill.lawId];
  if (bill.provisions) return law.summary;
  if (bill.taxAction === 'suprimir') return enacted ? `La medida suprime «${law.title}».` : `El texto plantea suprimir «${law.title}».`;
  if (!law.control) return law.summary;
  const label = valueLabel(bill.lawId, billValue(bill));
  if (bill.taxAction) return enacted ? `El tipo queda en el ${label}.` : `El texto prevé un tipo del ${label}.`;
  return `La disposición ${enacted ? 'establece' : 'prevé'} «${label}».`;
}

function resolveBill(state: GameState, pending: PendingBill, executive = false) {
  const bill = taxProposal(state.civic, pending);
  const { result: forecast, publicSupport, groups } = billOutlook(state, bill, bill.pledges);
  const result = executive ? undefined : recordVote(forecast, state.politics.parties);
  const passed = executive || hasSimpleMajority(forecast);
  const law = LAW_BY_ID[bill.lawId];
  const lawReference = { kind: 'law', id: law.id } as const;
  const newsId = `news-pleno-${bill.id}`;
  const issues = lawIssueWeights(law);
  const ministerId = state.civic.cabinet[law.ministry];
  const defeat = !passed && result ? applyParliamentaryDefeat(state, {
    id: bill.id, kind: 'ley', reference: lawReference, title: lawTitle(bill), newsId, result, required: result.no + 1,
    importance: state.civic.attention[law.issue] / 200 + policyIntensity(bill, bill.originalValue) / 3,
    topics: issues.map(([issue]) => issue), pledges: bill.pledges, sponsoringMinister: ministerId,
    preference: person => policyPreference(person, bill, state.civic, bill.originalValue).value,
  }) : undefined;
  const afterVote = defeat?.state ?? state;
  const record: BillRecord = { id: bill.id, lawId: bill.lawId, value: bill.value, amended: bill.amended, taxAction: bill.taxAction,
    provisions: bill.provisions, previousProvisions: bill.previousProvisions,
    previousValue: currentValue(state.civic, bill.lawId), date: state.currentDate, status: passed ? 'aprobada' : 'rechazada', result,
    ...(defeat ? { popularityChange: defeat.delta } : {}), ...(executive ? { authority: 'ejecutiva' } : {}) };
  const closed = closeBill(afterVote, bill, record);
  const civic = passed ? enactOrdinaryBill(closed.civic, bill) : closed.civic;
  const tally = result ? `${result.yes} sí · ${result.no} no · ${result.abstain} ${result.abstain === 1 ? 'abstención' : 'abstenciones'}. Mayoría simple ${result.no + 1} sí` : 'Aprobación directa del Ejecutivo según el art. 7';
  const title = `${passed ? 'Aprobada' : 'Rechazada'} · ${lawTitle(bill)}`;
  const references: NewsReference[] = [
    lawReference, { kind: 'ministry', id: law.ministry }, { kind: 'issue', id: law.issue },
  ];
  if (ministerId) references.push({ kind: 'person', id: ministerId });
  const division = !passed && result ? leadingPartyVotes(state.politics.parties, result) : [];
  for (const { party } of division) references.push({ kind: 'party', id: party.id });
  const involved = groups.filter(group => Math.abs(group.stake) >= .35 || Object.hasOwn(law.groupEffects ?? {}, group.contact.affiliationId))
    .sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
  const reactionGroups = [involved[0], involved.find(group => Math.sign(group.score) !== Math.sign(involved[0]?.score ?? 0))]
    .filter((group): group is GroupReaction => !!group);
  const reactionRefs: NewsReference[] = [...references];
  const reactions = reactionGroups.map(group => {
    const org = organizationById(civic, group.contact.affiliationId)!;
    reactionRefs.push({ kind: 'organization', id: org.id }, { kind: 'person', id: group.contact.id });
    const verdict = group.score >= 12 ? 'favorable' : group.score <= -12 ? 'desfavorable' : 'neutral';
    return `${org.name} mantuvo una posición ${verdict} ante el texto con ${group.contact.name} como portavoz`;
  });
  const signalText = reactions.length ? `${reactions.join('. ')}. ` : '';
  const file: NewsReference = { kind: 'legislative-file', id: bill.id };
  const news = nationalNews(state, {
    id: newsId, category: 'politica', headline: title,
    summary: `${tally}. ${division.length ? `Voto de los principales grupos: ${division.map(group => group.text).join(', ')}. ` : ''}El apoyo social estimado al texto antes de la votación era del ${publicSupport} %.${passed ? law.id === PRESIDENTIAL_REMUNERATION ? ' Entra en vigor la nueva remuneración.' : ' Comienza la aplicación de la medida.' : ''}`,
    references, historical: true, ...(defeat ? { popularityChange: defeat.delta } : {}),
    editorial: {
      headline: executive ? `El Ejecutivo aprueba «${law.title}» por decisión directa`
        : `El Congreso ${passed ? 'aprueba' : 'rechaza'} «${law.title}»`,
      lead: result
        ? `El texto obtuvo ${formatSpanishInteger(result.yes)} votos a favor, ${formatSpanishInteger(result.no)} en contra y ${formatSpanishInteger(result.abstain)} abstenciones.${passed ? '' : ' La norma vigente se mantiene.'}`
        : 'El Ejecutivo adopta la medida en virtud de su competencia legislativa directa.',
      paragraphs: [proposedMeasure(bill, passed), ...(division.length ? [`El expediente recoge el voto de los principales grupos. ${division.map(group => group.text).join('. ')}.`] : [])],
      facts: [{ label: 'Apoyo social estimado', value: `${formatSpanishNumber(publicSupport)} %`,
        source: 'Estimación del respaldo al texto anterior a la decisión. El resultado parlamentario se cuenta en votos.' }],
      context: [file, ...(executive ? [{ kind: 'constitutional-article' as const, id: 'poder-legislativo' }] : [])],
      protagonistId: null,
    },
  });
  const voted = recordParliamentEvent({ ...closed, civic }, bill.id, title, tally);
  const lead = reactionGroups[0];
  const headline = passed && lead && Math.abs(lead.score) >= 12
    ? `${organizationById(civic, lead.contact.affiliationId)?.name ?? lead.contact.name} ${lead.score > 0 ? 'respaldó' : 'cuestionó'} «${law.title}»`
    : `Reacción social a ${passed ? 'la aprobación' : 'la votación'} de «${law.title}»`;
  const next = scheduleRepercussion(voted, {
    id: `pleno-${bill.id}`, title: `${passed ? 'Aprobación' : 'Reacción social a la votación'} · ${law.title}`,
    kind: passed && law.budgetAdjustment ? 'presupuesto' : 'ley',
    policyId: passed ? law.policyId : undefined, relatedNewsId: news.id, references: reactionRefs,
    changes: billReception(state, bill, bill.originalValue, publicSupport, passed),
    organizationReactions: !passed && reactionGroups.length ? { id: bill.id, days: 30,
      entries: reactionGroups.filter(group => Math.abs(group.score) >= 12 && !organizationHasDefeatResponse(voted, group.contact.affiliationId, bill.id)).map(group => ({
        organizationId: group.contact.affiliationId, value: round1(-group.score * .04),
        reason: group.score > 0 ? 'Lamenta que su prioridad siga pendiente.' : 'Valora que la medida no entre en vigor.',
      })) } : undefined,
    coverage: passed ? { headline, summary: `${signalText}El sondeo legislativo estimó un apoyo del ${publicSupport} % al texto. La valoración recoge la primera reacción al resultado.`, category: 'sociedad',
      editorial: {
        lead: reactions.length ? signalText.trim() : `La aprobación de «${law.title}» se refleja en las primeras valoraciones públicas de la medida.`,
        context: [file], protagonistId: null,
      },
    } : undefined,
  });
  return { state: passed && bill.lawId === EMERGENCY_EXTENSION ? extendEmergency(next) : next, news };
}

export function plenaryOpen(state: GameState): boolean {
  return !!state.civic.plenary.result || state.civic.plenary.queue.length > 0;
}

export function castPlenaryVote(state: GameState, billId: string): GameState {
  const session = state.civic.plenary;
  if (session.result || session.queue[0] !== billId) return state;
  const reform = state.constitution.pending.find(item => item.id === billId);
  if (reform) {
    const { state: voted, record } = countReformVote(state, reform);
    if (!record) return voted;
    const reconciled = recordPoliticalPressure(reconcileOrdinaryBills(voted),
      record.status === 'aprobada' ? -2.6 : 2 + Math.abs(record.popularityChange ?? 0) * .26);
    return { ...reconciled, civic: { ...reconciled.civic, plenary: { ...reconciled.civic.plenary, result: record } } };
  }
  const bill = state.civic.bills.find(b => b.id === billId);
  if (!bill) return state;
  if (state.currentDate < bill.voteDate) return state;
  if (ordinaryLawRoute(state, bill.lawId) !== 'parlamento' || constitutionalLawConflict(state, bill) || parliamentUnavailable(state, bill.voteDate)
    || bill.lawId === EMERGENCY_EXTENSION && emergencyExtensionUnavailable(state)) return withdrawBill(state, bill.id);
  const { state: voted, news } = resolveBill(state, bill);
  const civic = voted.civic;
  const record = civic.history[0];
  const situation = settleCommitments(addNews({ ...voted, civic: { ...civic, plenary: { ...civic.plenary, result: record } } }, [news]));
  if (record.status === 'rechazada') return recordPoliticalPressure(situation, 1 + Math.abs(record.popularityChange ?? 0) * .26);
  const relevance = policyIntensity(bill, bill.originalValue);
  return relevance >= .2 ? recordPoliticalPressure(situation, -1.6 * Math.min(1, relevance)) : situation;
}

function reconcileOrdinaryBills(state: GameState): GameState {
  return state.civic.bills.reduce((next, bill) =>
    ordinaryLawRoute(next, bill.lawId) !== 'parlamento' || constitutionalLawConflict(next, bill) || parliamentUnavailable(next, bill.voteDate)
      || bill.lawId === EMERGENCY_EXTENSION && emergencyExtensionUnavailable(next)
      ? withdrawBill(next, bill.id) : next, state);
}

export function proposeConstitutionalReform(state: GameState, draft: ReformDraft): GameState {
  const next = submitReform(state, draft);
  return next === state ? state : reconcileOrdinaryBills(reconcileReforms(next));
}

export function acknowledgeVote(state: GameState, billId: string): GameState {
  if (state.civic.plenary.result?.id !== billId) return state;
  return { ...state, civic: { ...state.civic, plenary: { ...state.civic.plenary, result: null } },
    dueEventsToday: state.dueEventsToday.filter(e => e.linkedEntityId !== billId) };
}

export function governmentOpinionStep(state: GameState, corruption = corruptionIndex(state.civic),
  previousFading = fadingPopularity(state.civic, state.currentDate)) {
  const fading = fadingPopularity(state.civic, state.currentDate);
  const organizedSupport = organizationAudienceSupport(state);
  const explanation = popularityExplanation(state, false, organizedSupport.public);
  const target = explanation.value;
  const popularity = previousFading ? clamp(round1(state.leader.popularity - previousFading)) : state.leader.popularity;
  const gap = target - popularity;
  // The stored precision is a tenth of a point. Reach the true target even when interpolation would round to zero.
  const change = Math.sign(gap) * Math.min(Math.abs(gap), Math.max(.1, Math.abs(gap) * .08));

  const org = organizedSupport.electoral - 50;
  const issues = (explanation.modifiers.find(row => row.id === 'inquietudes')?.value ?? 12.5) / .25 - 50;
  const endorsements = state.civic.president.modifiers.filter(row => isNegotiatedEndorsement(row.id))
    .reduce((sum, row) => sum + fadingModifierValue(row, state.currentDate), 0);
  const { parties, rulingPartyId, opinionSwing } = state.politics;
  const actor = state.politics.playerRole === 'gobierno' ? rulingPartyId : opinionSwing?.partyId ?? rulingPartyId;
  const electoralTarget = state.politics.playerRole === 'gobierno'
    ? clamp(org * .26 + issues * .06 + endorsements * .09 - Math.max(0, corruption - 25) * .065, -12, 12) : 0;
  const old = opinionSwing?.partyId === actor ? opinionSwing.value : 0;
  const difference = electoralTarget - old;
  const raw = old + Math.sign(difference) * Math.min(Math.abs(difference), Math.max(.01, Math.abs(difference) * .038));
  const value = Number(raw.toFixed(2));
  const base = opinionSwing ? withOpinionSwing(parties, opinionSwing, -1) : parties;
  const swing = { partyId: actor, value };
  const adjusted = withOpinionSwing(base, swing);
  return { target: round1(clamp(target + fading)), popularity: round1(clamp(popularity + change + fading)), parties: adjusted, opinionSwing: swing };
}

export function organizationReaction(state: GameState, civic: CivicState, group: SocialGroup, opinion: number) {
  const action = group.category === 'sindicato' ? 'huelga' : 'protesta';
  const editorial = group.category === 'medio';
  const status: CivicState['organizations'][string] = { ...civic.organizations[group.id], mobilization: editorial ? 'calma' : action,
    until: editorial ? undefined : addDays(state.currentDate, 5), lastActionDate: state.currentDate };
  const union = civic.sectorUnions?.[group.id];
  const sectorUnions = union ? { ...civic.sectorUnions, [group.id]: { ...union,
    history: [...union.history, { date: state.currentDate, label: action === 'huelga' ? 'Convoca paros' : 'Convoca una protesta' }] } } : civic.sectorUnions;
  const spokesperson = civic.contacts.find(contact => contact.kind === 'social' && contact.affiliationId === group.id);
  const references: NewsReference[] = [{ kind: 'organization', id: group.id }];
  if (spokesperson) references.push({ kind: 'person', id: spokesperson.id });
  const priority = (Object.keys(group.interests) as CivicIssue[]).sort((a, b) => Math.abs(group.interests[b]!) - Math.abs(group.interests[a]!))[0];
  if (priority) references.push({ kind: 'issue', id: priority });
  const news = nationalNews(state, {
    id: `news-grupo-${group.id}-${state.currentDate}`, category: 'sociedad',
    headline: `${group.name} ${editorial ? 'publica una crítica al Gobierno' : action === 'huelga' ? 'convoca paros' : 'convoca una protesta'}`,
    summary: `La valoración del Ejecutivo en esta organización es de ${Math.round(opinion)}/100.`,
    references, ...(editorial ? { sourceOrganizationId: group.id, editorialTone: 'critica' as const } : {}),
    editorial: {
      lead: editorial ? `La redacción expresa públicamente su desacuerdo con la gestión del Ejecutivo.`
        : `La organización anuncia ${action === 'huelga' ? 'paros' : 'una protesta'} hasta el ${formatSpanishDateLong(status.until!)}.`,
      protagonistId: null,
    },
  });
  return { civic: { ...civic, organizations: { ...civic.organizations, [group.id]: status }, sectorUnions }, news };
}

/** Every way of advancing time goes through the same daily pipeline. */
export function advanceCivicDay(state: GameState, _triggered: ScheduledEvent[], geography?: TransportGeography) {
  const previousFading = fadingPopularity(state.civic, addDays(state.currentDate, -1));
  let next = reconcileOrdinaryBills(reconcileReforms(endEmergency(renewInternationalObligations(state), false)));
  const news: SimulatedNewsEvent[] = [];
  const implemented = advancePolicyExecution(next);
  next = implemented.state;
  for (const program of implemented.completed) {
    const text = next.civic.enacted[program.policyId];
    if (!text) continue;
    const law = LAW_BY_ID[text.lawId];
    const file = next.civic.history.find(row => row.lawId === text.lawId && row.status === 'aprobada');
    news.push(nationalNews(next, {
      id: `news-aplicacion-${program.policyId}-${next.currentDate}`, category: 'politica',
      headline: `${program.label} completa la aplicación de «${law.title}»`,
      summary: `La cartera cerró la fase de aplicación con una capacidad de gestión del ${program.effectiveness} %. La satisfacción en «${ISSUES[law.issue]}» es de ${round1(next.civic.satisfaction[law.issue])}/100.`,
      references: [{ kind: 'ministry', id: program.ministryId }, { kind: 'law', id: law.id }, { kind: 'issue', id: law.issue }],
      editorial: {
        headline: `Concluye la aplicación gradual de «${law.title}»`,
        lead: `${program.label} ha terminado de aplicar la medida vigente. ${proposedMeasure(text, true)}`,
        ...(file && { context: [{ kind: 'legislative-file', id: file.id }] }),
        protagonistId: null,
      },
    }));
  }
  const turnover = advancePersonnel(next);
  if (next.personalFinances && (turnover.civic.nextPersonNumber !== next.civic.nextPersonNumber || turnover.civic.contacts.length > next.civic.contacts.length))
    next = startPersonalFinances({ ...next, civic: turnover.civic });
  let civic = { ...turnover.civic };
  for (const report of turnover.reports) {
    news.push(nationalNews(next, {
      id: `news-relevo-${report.id}-${state.currentDate}`, category: 'politica',
      headline: report.headline, summary: report.summary, references: report.references,
      editorial: report.editorial,
    }));
  }
  const due = parliamentaryMatters({ ...next, civic })
    .filter(b => b.voteDate <= state.currentDate).sort((a, b) => a.voteDate.localeCompare(b.voteDate)).map(b => b.id);
  civic.plenary = { ...civic.plenary, queue: [...new Set([...civic.plenary.queue, ...due])] };
  civic.corruption = ageCorruption(civic, state.currentDate);
  const nation = next.nations[next.playerNationId];
  civic.performance = { ...civic.performance, inflation: nation.inflation, gdpGrowth: nation.gdpGrowth, stability: nation.stability, debtRatio: nation.debtRatio };
  civic.contacts = civic.contacts.map(c => {
    if (c.retiredOn || c.deceased) return c;
    const modifiers = c.modifiers.filter(m => (!m.expiresOn || m.expiresOn > state.currentDate) && m.id !== 'ausencia-familiar');
    if (c.familyRole) {
      const lastVisit = c.lastFamilyMeetingOn ?? c.interactions.filter(i => i.action === 'familia').at(-1)?.date;
      const absence = lastVisit ? daysBetween(lastVisit, state.currentDate) : state.dayCount;
      if (absence > 20) modifiers.push({ id: 'ausencia-familiar', label: 'Poco tiempo compartido', value: -Math.min(12, Math.floor((absence - 20) / 7)), detail: 'Dedicar tiempo a este allegado mejora la relación.' });
    }
    return { ...c, modifiers };
  });
  civic.president = { ...civic.president, modifiers: civic.president.modifiers.filter(m => !m.expiresOn || m.expiresOn > state.currentDate) };
  const opinions = organizationOpinions({ ...next, civic });
  civic.dossiers = { ...civic.dossiers };
  for (const [id, dossier] of Object.entries(civic.dossiers)) {
    if (dossier.status !== 'pendiente' || dossier.dueDate > state.currentDate) continue;
    const contact = civic.contacts.find(c => c.id === id && !c.deceased);
    if (!contact) continue;
    const evidence = randomDraw(civic.seed, `expediente-${id}`) > contact.integrity * .65;
    civic.dossiers[id] = { ...dossier, status: 'completo', finding: evidence ? 'Indicios documentados de financiación opaca en su entorno.' : 'La investigación concluye sin pruebas comprometedoras.', leverage: evidence ? 30 + randomDraw(civic.seed, `pruebas-${id}`, 45) : 0 };
  }
  civic.organizations = { ...civic.organizations };
  for (const [id, org] of Object.entries(civic.organizations)) {
    if (org.until && org.until <= state.currentDate) civic.organizations[id] = { ...org, mobilization: 'calma', until: undefined };
  }
  const candidate = organizationsFor(civic)
    .filter(g => g.category !== 'secta' && (!civic.organizations[g.id].lastActionDate || addDays(civic.organizations[g.id].lastActionDate!, 14) <= state.currentDate))
    .filter(g => g.category === 'medio' || canHoldPrototypeMobilization(state.constitution.provisions, g.category))
    .filter(g => randomDraw(civic.seed, `reaccion-${g.id}-${state.currentDate}`) < 14)
    .map(g => ({ group: g, opinion: opinions[g.id] }))
    .sort((a, b) => a.opinion - b.opinion)[0];
  if (candidate && candidate.opinion < 35) {
    const reaction = organizationReaction(next, civic, candidate.group, candidate.opinion);
    civic = reaction.civic;
    news.push(reaction.news);
  }
  next = { ...next, civic };
  const strikes = Object.values(civic.organizations).filter(g => g.mobilization === 'huelga').length;
  if (strikes) {
    next.nations = { ...next.nations, [nation.id]: { ...next.nations[nation.id],
      gdpGrowth: next.territorialEconomy ? nation.gdpGrowth : round3(clamp(nation.gdpGrowth - strikes * .015, -6, 10)),
      stability: clamp(next.nations[nation.id].stability - strikes * .1, 15, 98),
    } };
    if (strikes && next.territorialEconomy) next.territorialEconomy = addDemandImpulse(next.territorialEconomy, -strikes * .015);
  }
  const priorConstruction = next.construction;
  const management = communicateManagement(reviewManagement(advanceEconomyAndConstruction(next, geography)));
  next = foreignInitiatives(management.state);
  if (management.news) news.push(management.news);
  const performance = next.nations[next.playerNationId];
  const economy = next.territorialEconomy;
  const updatedCivic = { ...next.civic, performance: { inflation: performance.inflation, gdpGrowth: performance.gdpGrowth, stability: performance.stability, debtRatio: performance.debtRatio,
    unemployment: economy ? unemploymentRate(latestEconomy(economy).national) : undefined,
    ...resourceOpinionSignals(economy?.resources) } };
  next = { ...next, civic: updatedCivic };
  updatedCivic.ideology = evolveElectorateIdeology(next);
  const weekly = (state.dayCount - 1) % 7 === 0;
  const opinion = evolvePublicOpinion(next, next.civic.sectorUnions !== civic.sectorUnions ? organizationOpinions(next) : opinions);
  const snapshot = { attention: opinion.civic.attention, satisfaction: opinion.civic.satisfaction };
  next = { ...next, civic: { ...opinion.civic, opinionWeek: weekly ? snapshot : civic.opinionWeek } };
  const trend = opinionNews(next, weekly ? civic.opinionWeek : civic, weekly);
  if (trend) news.push(trend);
  const { popularity, parties, opinionSwing } = governmentOpinionStep(next, corruptionIndex(civic), previousFading);
  next = { ...next, leader: { ...next.leader, popularity }, politics: { ...next.politics, parties, opinionSwing } };
  const works = reportConstructionMilestones(next, priorConstruction, geography);
  return { state: works.state, news: [...news, ...works.news] };
}
