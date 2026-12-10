import { addDays, daysBetween, formatCalendarDateShort } from './calendar';
import { randomDraw } from './characters';
import { GROUP_BY_ID, ISSUES, LAW_BY_ID, SOCIAL_GROUPS, lawIssueWeights } from './civicData';
import { applyIssueChanges, electoratePolicySignal, evolvePublicOpinion, explainTotal, organizationOpinions, popularityExplanation, positionExplanation, socialPosition, votePreference } from './opinions';
import { billAxis, billValue, clamp, currentValue, lawTitle, policyChange, policyEffects, policyIntensity, round1, round3, validValue } from './policies';
import { getGovernmentMajorityStatus, normalizePartyShares } from './politics';
import { advancePersonnel } from './personnel';
import { ageCorruption, corruptionIndex } from './integrity';
import { addNews, nationalNews, opinionNews } from './news';
import { scheduleRepercussion } from './repercussions';
import { advancePolicyExecution, queuePolicyExecution } from './policyExecution';
import { evolveElectorateIdeology } from './ideology';
import { latestEconomy, unemploymentRate } from './economy/accounts';
import { addDemandImpulse, advanceTerritorialDay } from './economy/model';
import { advanceConstructionMonth, constructionOrders } from './construction';
import { resourceOpinionSignals } from './resources/model';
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

export function billOutlook(state: Pick<GameState, 'politics' | 'civic'>, text: BillText, pledges: string[] = []) {
  const { politics, civic } = state;
  const law = LAW_BY_ID[text.lawId];
  const groups: GroupReaction[] = civic.contacts.filter(c => c.kind === 'social').map(contact => {
    const stake = GROUP_BY_ID[contact.affiliationId]?.interests[law.issue] ?? 0;
    const pledged = pledges.includes(contact.id);
    const { value: score, modifiers } = positionExplanation(contact, text, civic, pledged);
    let reason = law.debate[score >= 0 ? 0 : 1];
    if (law.control) reason = score > 10 ? 'Valora positivamente el cambio propuesto.' : score < -10 ? 'El cambio perjudica sus prioridades.' : 'Mantiene reservas sobre la medida.';
    if (pledged) reason = 'Su representante ha comprometido apoyo público.';
    return { contact, score, stake, reason, modifiers };
  });
  const weight = (g: GroupReaction) => GROUP_BY_ID[g.contact.affiliationId].reach * (.3 + Math.abs(g.stake));
  const totalWeight = groups.reduce((sum, g) => sum + weight(g), 0);
  const publicSignal = groups.reduce((sum, g) => sum + g.score * weight(g), 0) / totalWeight;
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
    let personal = 0;
    let personalPosition = 0;
    let influence = 0;
    let agreement = 0;
    for (const delegate of delegates) {
      const reach = delegate.influence * (delegate.postId?.startsWith('parlamentario-') ? 5 : 1);
      const preference = votePreference(state, delegate, text);
      personal += (preference.modifiers.find(m => m.id === 'relacion-presidente')?.value ?? 0) * reach;
      personalPosition += (preference.modifiers.find(m => m.id === 'afinidad-ley')?.value ?? 0) * reach;
      if (pledges.includes(delegate.id)) agreement += reach;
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
      { id: 'ideologia', label: 'Afinidad del partido con la medida', value: round1((24 - Math.abs(partyAxis - billAxis(text, civic)) * .48) * Math.min(1.5, intensity + .3)) },
      { id: 'coalicion', label: 'Gobierno, coalición u oposición', value: party.id === politics.rulingPartyId ? 27 : politics.coalitionPartyIds.includes(party.id) ? 10 : -12 },
      { id: 'relaciones', label: 'Relación de sus parlamentarios contigo', value: influence ? round1(personal / influence) : 0 },
      { id: 'criterio', label: 'Criterio personal de sus parlamentarios', value: influence ? round1(personalPosition / influence) : 0, detail: 'Influyen también los valores y las prioridades de sus representantes.' },
      { id: 'grupos', label: 'Presión de organizaciones próximas', value: round1(pressure / reach * .34) },
      { id: 'ministro', label: `Mediación de ${minister?.name ?? 'la cartera'}`, value: round1(ministerSupport), detail: 'Influyen la competencia del ministro y su proximidad al partido.' },
    ];
    if (minister && pledges.includes(minister.id)) rows.push({ id: 'patrocinio', label: 'Defensa del proyecto por el ministro', value: round1(2 + minister.competence * .05) });
    const raw = rows.reduce((sum, row) => sum + row.value, 0);
    const preliminary = clamp(raw, 2, 98);
    if (preliminary !== raw) rows.push({ id: 'limite-inicial', label: 'Límite de apoyo antes de los acuerdos', value: round1(preliminary - raw) });
    const pledgeGain = influence ? (100 - preliminary) * agreement / influence * .8 : 0;
    rows.push({ id: 'compromisos', label: 'Votos comprometidos en audiencia', value: round1(pledgeGain), detail: 'La dirección del grupo pesa cinco veces más que un diputado.' });
    const support = explainTotal(rows, 2, 98);
    const abstain = Math.round(party.seats * (1 - Math.abs(support.value - 50) / 50) * .15);
    const yes = Math.round((party.seats - abstain) * support.value / 100);
    const no = party.seats - yes - abstain;
    result.byParty[party.id] = { yes, no, abstain };
    explanations[party.id] = support.modifiers;
    result.yes += yes;
    result.no += no;
    result.abstain += abstain;
  }
  return { result, publicSupport, groups, explanations };
}

export function proposalUnavailable(state: GameState, lawId: string, value?: number): string | undefined {
  const law = LAW_BY_ID[lawId];
  if (!law || state.phase !== 'playing') return 'Medida no disponible.';
  if (plenaryOpen(state)) return 'Hay una sesión de votación en curso.';
  if (state.civic.bills.some(b => LAW_BY_ID[b.lawId].policyId === law.policyId)) return 'Esta medida ya se está tramitando.';
  if (state.politics.pendingInvestiture || state.politics.calledElectionDate || addDays(state.currentDate, 7) >= state.politics.nextScheduledElectionDate) return 'El Congreso se reabre tras la investidura.';
  const proposed = value ?? law.control?.proposal ?? 1;
  if (law.control && !validValue(lawId, proposed)) return 'Introduce una cantidad válida dentro del intervalo.';
  if (Math.abs(proposed - currentValue(state.civic, lawId)) < .0001) return 'Coincide con el valor vigente.';
}

export function proposeBill(state: GameState, lawId: string, value?: number): GameState {
  if (proposalUnavailable(state, lawId, value)) return state;
  const law = LAW_BY_ID[lawId];
  const number = state.civic.billNumber + 1;
  const bill: PendingBill = {
    id: `ley-${number}`, lawId, value: value ?? LAW_BY_ID[lawId].control?.proposal, amended: false,
    originalValue: currentValue(state.civic, lawId), introduced: state.currentDate, voteDate: addDays(state.currentDate, 7), pledges: [],
  };
  const contacts = state.civic.contacts.map(c => {
    const reaction = socialPosition(c, bill, state.civic);
    const modifier: OpinionModifier = { id: `propuesta-${bill.id}`, label: `Propuesta · ${LAW_BY_ID[lawId].title}`, value: round1(reaction * .07), expiresOn: addDays(state.currentDate, 21), detail: lawTitle(bill) };
    return { ...c, modifiers: [...c.modifiers, modifier] };
  });
  const event: ScheduledEvent = {
    id: `pleno-${bill.id}`, linkedEntityId: bill.id, date: bill.voteDate, title: lawTitle(bill),
    kind: 'votacion_ley', notes: 'Votación por mayoría simple.', pauseOnReach: true, status: 'pending',
  };
  const recentProposal = state.civic.history.some(entry =>
    LAW_BY_ID[entry.lawId].policyId === law.policyId && daysBetween(entry.date, state.currentDate) < 3);
  const debate = applyIssueChanges(state.civic, recentProposal ? [] : lawIssueWeights(law).map(([issue, weight]) => ({
    issue, attention: weight * (2 + policyIntensity(bill, bill.originalValue)), satisfaction: 0,
  })));
  const proposed = {
    ...state, civic: { ...debate.civic, contacts, bills: [...state.civic.bills, bill], billNumber: number },
    agenda: [...state.agenda, event].sort((a, b) => a.date.localeCompare(b.date)),
  };
  if (!debate.changes.length || state.civic.attention[law.issue] < 55 ||
      state.newsFeed.some(item => item.date === state.currentDate && item.id.startsWith('news-propuesta-'))) return proposed;
  return addNews(proposed, [nationalNews(state, {
    id: `news-propuesta-${bill.id}`, category: 'politica',
    headline: `El Congreso tramitará «${law.title}»`,
    summary: `El Gobierno presenta «${lawTitle(bill)}». La votación está prevista para el ${formatCalendarDateShort(bill.voteDate)}.`,
    references: [{ kind: 'law', id: lawId }, { kind: 'ministry', id: law.ministry }],
    issueChanges: debate.changes,
  })]);
}

function closeBill(civic: CivicState, bill: PendingBill, record: BillRecord): CivicState {
  const contacts = civic.contacts.map(c => {
    const proposal = c.modifiers.find(m => m.id === `propuesta-${bill.id}`);
    const modifiers = c.modifiers.filter(m => m.id !== `propuesta-${bill.id}`);
    if (record.status !== 'aprobada' && proposal) {
      modifiers.push({ ...proposal, id: `memoria-${bill.id}`, label: `${record.status === 'retirada' ? 'Recuerda la propuesta' : 'Expectativas frustradas'} · ${LAW_BY_ID[bill.lawId].title}`, value: record.status === 'retirada' ? Math.min(0, proposal.value) : -Math.abs(proposal.value) * .7, expiresOn: addDays(record.date, 30) });
    }
    return { ...c, modifiers };
  });
  return { ...civic, contacts, bills: civic.bills.filter(b => b.id !== bill.id), history: [record, ...civic.history],
    plenary: { ...civic.plenary, queue: civic.plenary.queue.filter(id => id !== bill.id) } };
}

export function withdrawBill(state: GameState, billId?: string): GameState {
  const bill = state.civic.bills.find(b => !billId || b.id === billId);
  if (!bill) return state;
  const record: BillRecord = { id: bill.id, lawId: bill.lawId, value: bill.value, amended: bill.amended, date: state.currentDate, status: 'retirada' };
  const keep = (event: ScheduledEvent) => !(event.kind === 'votacion_ley' && event.linkedEntityId === bill.id);
  return { ...state, civic: closeBill(state.civic, bill, record), agenda: state.agenda.filter(keep), dueEventsToday: state.dueEventsToday.filter(keep) };
}

export function monthlyPolicyBalance(civic: CivicState): number {
  return round3(Object.values(civic.enacted).reduce((sum, text) => sum + policyEffects(text).budget, 0));
}

function resolveBill(state: GameState, bill: PendingBill) {
  const { result, publicSupport, groups } = billOutlook(state, bill, bill.pledges);
  const passed = hasSimpleMajority(result);
  const law = LAW_BY_ID[bill.lawId];
  const record: BillRecord = { id: bill.id, lawId: bill.lawId, value: bill.value, amended: bill.amended,
    date: state.currentDate, status: passed ? 'aprobada' : 'rechazada', result };
  let civic = closeBill(state.civic, bill, record);
  if (passed) {
    const effects = policyChange(bill, civic.enacted[law.policyId]);
    civic = queuePolicyExecution(civic, law.policyId, law.ministry, {
      gdpGrowth: effects.growth, inflation: effects.inflation, stability: effects.stability, technology: effects.technology,
    });
    civic = { ...civic, enacted: { ...civic.enacted, [law.policyId]: { lawId: bill.lawId, value: bill.value, amended: bill.amended } } };
  }
  const tally = `${result.yes} sí · ${result.no} no · ${result.abstain} ${result.abstain === 1 ? 'abstención' : 'abstenciones'}`;
  const title = `${passed ? 'Aprobada' : 'Rechazada'} · ${lawTitle(bill)}`;
  const updateEvent = (event: ScheduledEvent) => event.kind === 'votacion_ley' && event.linkedEntityId === bill.id ? { ...event, title, notes: tally } : event;
  const references: NewsReference[] = [
    { kind: 'law', id: law.id }, { kind: 'ministry', id: law.ministry }, { kind: 'issue', id: law.issue },
  ];
  const ministerId = civic.cabinet[law.ministry];
  if (ministerId) references.push({ kind: 'person', id: ministerId });
  const involved = groups.filter(group => Math.abs(group.stake) >= .35 || Object.hasOwn(law.groupEffects ?? {}, group.contact.affiliationId))
    .sort((a, b) => Math.abs(b.score) - Math.abs(a.score));
  const reactionGroups = [involved[0], involved.find(group => Math.sign(group.score) !== Math.sign(involved[0]?.score ?? 0))]
    .filter((group): group is GroupReaction => !!group);
  const reactionRefs: NewsReference[] = [...references];
  const reactions = reactionGroups.map(group => {
    const org = GROUP_BY_ID[group.contact.affiliationId];
    reactionRefs.push({ kind: 'organization', id: org.id }, { kind: 'person', id: group.contact.id });
    const verdict = group.score >= 12 ? 'favorable' : group.score <= -12 ? 'desfavorable' : 'neutral';
    return `En la votación, ${org.name} mantuvo una posición ${verdict} ante el texto con ${group.contact.name} como portavoz`;
  });
  const opinion = electoratePolicySignal(state, bill, bill.originalValue);
  const support = clamp((publicSupport - 50) * .65 + opinion * .3, -18, 18);
  const satisfaction = passed ? support : -support * .55;
  const signalText = reactions.length ? `${reactions.join('. ')}. ` : '';
  const news = nationalNews(state, {
    id: `news-pleno-${bill.id}`, category: 'politica', headline: title,
    summary: `${tally}. El apoyo social estimado al texto antes de la votación era del ${publicSupport} %.${passed ? ' Comienza la aplicación de la medida.' : ''}`,
    references, historical: true,
  });
  const voted = {
    ...state, civic,
    agenda: state.agenda.map(updateEvent), dueEventsToday: state.dueEventsToday.map(updateEvent),
  };
  const lead = reactionGroups[0];
  const headline = passed && lead && Math.abs(lead.score) >= 12
    ? `${GROUP_BY_ID[lead.contact.affiliationId].name} ${lead.score > 0 ? 'respaldó' : 'cuestionó'} «${law.title}»`
    : `Reacción social a ${passed ? 'la aprobación' : 'la votación'} de «${law.title}»`;
  const next = scheduleRepercussion(voted, {
    id: `pleno-${bill.id}`, title: `${passed ? 'Aprobación' : 'Rechazo'} · ${law.title}`,
    kind: passed && law.budgetAdjustment ? 'presupuesto' : 'ley',
    policyId: passed ? law.policyId : undefined, relatedNewsId: news.id, references: reactionRefs,
    changes: lawIssueWeights(law).map(([issue, weight]) => ({
      issue, attention: weight * (1 + Math.abs(support) * .12), satisfaction: weight * satisfaction,
    })),
    coverage: { headline, summary: `${signalText}El sondeo legislativo estimó un apoyo del ${publicSupport} % al texto. La valoración recoge la primera reacción al resultado.`, category: 'sociedad' },
  });
  return { state: next, news };
}

export function plenaryOpen(state: GameState): boolean {
  return !!state.civic.plenary.result || state.civic.plenary.queue.length > 0;
}

export function castPlenaryVote(state: GameState, billId: string): GameState {
  const session = state.civic.plenary;
  if (session.result || session.queue[0] !== billId) return state;
  const bill = state.civic.bills.find(b => b.id === billId);
  if (!bill) return state;
  const { state: voted, news } = resolveBill(state, bill);
  const civic = voted.civic;
  return addNews({ ...voted, civic: { ...civic, plenary: { ...civic.plenary, result: civic.history[0] } } }, [news]);
}

export function acknowledgeVote(state: GameState, billId: string): GameState {
  if (state.civic.plenary.result?.id !== billId) return state;
  return { ...state, civic: { ...state.civic, plenary: { ...state.civic.plenary, result: null } },
    dueEventsToday: state.dueEventsToday.filter(e => e.linkedEntityId !== billId) };
}

/** Every way of advancing time goes through the same daily pipeline. */
export function advanceCivicDay(state: GameState, _triggered: ScheduledEvent[]) {
  let next = state;
  const news: SimulatedNewsEvent[] = [];
  if (state.politics.pendingInvestiture) {
    for (const bill of state.civic.bills) next = withdrawBill(next, bill.id);
  }
  const implemented = advancePolicyExecution(next);
  next = implemented.state;
  for (const program of implemented.completed) {
    const text = next.civic.enacted[program.policyId];
    if (!text) continue;
    const law = LAW_BY_ID[text.lawId];
    news.push(nationalNews(next, {
      id: `news-aplicacion-${program.policyId}-${next.currentDate}`, category: 'politica',
      headline: `${program.label} completa la aplicación de «${law.title}»`,
      summary: `La cartera cerró la fase de aplicación con una capacidad de gestión del ${program.effectiveness} %. La satisfacción en «${ISSUES[law.issue]}» es de ${round1(next.civic.satisfaction[law.issue])}/100.`,
      references: [{ kind: 'ministry', id: program.ministryId }, { kind: 'law', id: law.id }, { kind: 'issue', id: law.issue }],
    }));
  }
  const turnover = advancePersonnel(next);
  const civic = { ...turnover.civic };
  for (const report of turnover.reports) {
    news.push(nationalNews(next, {
      id: `news-relevo-${report.id}-${state.currentDate}`, category: 'politica',
      headline: report.headline, summary: report.summary, references: report.references,
    }));
  }
  const due = civic.bills.filter(b => b.voteDate <= state.currentDate).map(b => b.id);
  civic.plenary = { ...civic.plenary, queue: [...new Set([...civic.plenary.queue, ...due])] };
  civic.corruption = ageCorruption(civic, state.currentDate);
  const nation = next.nations[next.playerNationId];
  civic.performance = { ...civic.performance, inflation: nation.inflation, gdpGrowth: nation.gdpGrowth, stability: nation.stability, debtRatio: nation.debtRatio };
  civic.contacts = civic.contacts.map(c => {
    const modifiers = c.modifiers.filter(m => (!m.expiresOn || m.expiresOn > state.currentDate) && m.id !== 'ausencia-familiar');
    if (c.familyRole) {
      const lastVisit = c.lastFamilyMeetingOn ?? c.interactions.filter(i => i.action === 'familia').at(-1)?.date;
      const absence = lastVisit ? daysBetween(lastVisit, state.currentDate) : state.dayCount;
      if (absence > 20) modifiers.push({ id: 'ausencia-familiar', label: 'Poco tiempo compartido', value: -Math.min(12, Math.floor((absence - 20) / 7)), detail: 'Dedicar tiempo a este allegado mejora la relación.' });
    }
    return { ...c, modifiers };
  });
  civic.president = { ...civic.president, stress: round1(clamp(civic.president.stress + .15)), modifiers: civic.president.modifiers.filter(m => !m.expiresOn || m.expiresOn > state.currentDate) };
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
  const candidate = SOCIAL_GROUPS
    .filter(g => g.category !== 'secta' && (!civic.organizations[g.id].lastActionDate || addDays(civic.organizations[g.id].lastActionDate!, 14) <= state.currentDate))
    .filter(g => randomDraw(civic.seed, `reaccion-${g.id}-${state.currentDate}`) < 14)
    .map(g => ({ group: g, opinion: opinions[g.id] }))
    .sort((a, b) => a.opinion - b.opinion)[0];
  if (candidate && candidate.opinion < 35) {
    const g = candidate.group;
    const action = g.category === 'sindicato' ? 'huelga' : 'protesta';
    const editorial = g.category === 'medio';
    civic.organizations[g.id] = { mobilization: editorial ? 'calma' : action, until: editorial ? undefined : addDays(state.currentDate, 5), lastActionDate: state.currentDate };
    const spokesperson = civic.contacts.find(contact => contact.kind === 'social' && contact.affiliationId === g.id);
    const references: NewsReference[] = [{ kind: 'organization', id: g.id }];
    if (spokesperson) references.push({ kind: 'person', id: spokesperson.id });
    const priority = (Object.keys(g.interests) as CivicIssue[]).sort((a, b) => Math.abs(g.interests[b]!) - Math.abs(g.interests[a]!))[0];
    if (priority) references.push({ kind: 'issue', id: priority });
    news.push(nationalNews(next, {
      id: `news-grupo-${g.id}-${state.currentDate}`, category: 'sociedad',
      headline: `${g.name} ${editorial ? 'publica una crítica al Gobierno' : action === 'huelga' ? 'convoca paros' : 'convoca una protesta'}`,
      summary: `La valoración del Ejecutivo en esta organización es de ${Math.round(candidate.opinion)}/100.`,
      references,
    }));
  }
  next = { ...next, civic };
  const strikes = Object.values(civic.organizations).filter(g => g.mobilization === 'huelga').length;
  const balance = state.currentDate.endsWith('-01') ? monthlyPolicyBalance(civic) : 0;
  if (balance || strikes) {
    const funds = nation.treasury + balance;
    next.nations = { ...next.nations, [nation.id]: { ...next.nations[nation.id],
      treasury: round3(Math.max(0, funds)), debtRatio: nation.debtRatio + (funds < 0 ? -funds / nation.gdp * 100 : 0),
      gdpGrowth: next.territorialEconomy ? nation.gdpGrowth : round3(clamp(nation.gdpGrowth - strikes * .015, -6, 10)),
      stability: clamp(next.nations[nation.id].stability - strikes * .1, 15, 98),
    } };
    if (strikes && next.territorialEconomy) next.territorialEconomy = addDemandImpulse(next.territorialEconomy, -strikes * .015);
  }
  const priorConstruction = next.construction;
  next = advanceConstructionMonth(advanceTerritorialDay(next, next.currentDate.endsWith('-01') ? constructionOrders(next) : []));
  if (next.construction !== priorConstruction) {
    for (const project of next.construction?.projects ?? []) {
      if (project.history.at(-1)?.date !== next.currentDate) continue;
      const completed = project.status === 'finalizado';
      const started = project.started === next.currentDate && project.cost >= .08;
      const delayed = project.status === 'ralentizado' && project.cost >= .3 &&
        !project.history.slice(0, -1).some(item => item.status === 'ralentizado');
      if (!completed && !started && !delayed) continue;
      news.push(nationalNews(next, {
        id: 'news-obra-' + project.status + '-' + project.id, category: 'economia',
        headline: project.name + (completed ? ' · obra finalizada' : delayed ? ' · obra ralentizada' : ' · inicio de obra'),
        summary: completed ? 'Terminados los trabajos de ' + project.action + '. El balance operativo se actualiza al siguiente cierre.'
          : delayed ? 'La ejecución se ralentiza por ' + project.delays.join(', ').toLocaleLowerCase('es') + '.'
            : 'Han comenzado los trabajos de ' + project.action + ' en la fecha registrada.',
        references: [{ kind: 'ministry', id: project.ministry }, { kind: 'region', id: project.regionId },
          ...(completed && project.ministry === 'industria' && project.action !== 'desmantelar' ? [{ kind: 'facility' as const, id: project.site.id }] : [])],
      }));
    }
  }
  const performance = next.nations[next.playerNationId];
  const economy = next.territorialEconomy;
  civic.performance = { inflation: performance.inflation, gdpGrowth: performance.gdpGrowth, stability: performance.stability, debtRatio: performance.debtRatio,
    unemployment: economy ? unemploymentRate(latestEconomy(economy).national) : undefined,
    ...resourceOpinionSignals(economy?.resources) };
  civic.ideology = evolveElectorateIdeology(next);
  const weekly = (state.dayCount - 1) % 7 === 0;
  const opinion = evolvePublicOpinion(next, opinions);
  const snapshot = { attention: opinion.civic.attention, satisfaction: opinion.civic.satisfaction };
  next = { ...next, civic: { ...opinion.civic, opinionWeek: weekly ? snapshot : civic.opinionWeek } };
  const trend = opinionNews(next, weekly ? civic.opinionWeek : civic, weekly);
  if (trend) news.push(trend);
  const target = popularityExplanation(next).value;
  const change = (target - next.leader.popularity) * .08;
  const pollShift = change * .09 - Math.max(0, corruptionIndex(civic) - 30) * .0018;
  const parties = normalizePartyShares(next.politics.parties.map(p => ({ ...p, pollingShare: Math.max(.1, p.pollingShare + (p.id === next.politics.rulingPartyId ? pollShift : -pollShift / (next.politics.parties.length - 1))) })));
  next = { ...next, leader: { ...next.leader, popularity: round1(clamp(next.leader.popularity + change)) }, politics: { ...next.politics, parties } };
  return { state: next, news };
}
