import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';
import { finishAppointment, MEETING_SLOTS } from './appointments';
import { addDays } from './calendar';
import { payNegotiatedCommitment, presidentialCommitments, settleCommitments } from './commitments';
import { isNegotiationOffence, knownConfidentialFacts, learnConfidentialFact, writeConfidentialFact } from './confidentialFacts';
import { buyProperty } from './estate/market';
import { executePersonalExchange } from './estate/transfers';
import { ageCorruption, corruptionIndex, realCorruptionIndex, recordCorruption } from './integrity';
import { confirmNegotiatedStatement, negotiatedStatementProblem, type DialogueTopic } from './interlocution';
import { reportJudicialStage } from './justice/cases/publicity';
import { billOutlook, governmentOpinionStep, proposeBill } from './legislation';
import { meetingTimeUsage } from './meetingSession';
import { fadingPopularity, groupExplanation, popularityExplanation } from './opinions';
import { estateTotals, illiquidPersonalAssetsUSD, personalBalanceUSD, startPersonalFinances } from './personalFinances';
import { answerProposal, editProposal, leaveProposal, negotiationFor, newProposal, proposalActionUnavailable, proposalChoices,
  proposalConfirmationKey, proposalContext, PROPOSAL_COST } from './proposals';
import { availableProposalElements, elementTermsKey, parliamentElement } from './proposals/catalog';
import { publishKnownFact, reportNegotiationConduct, suspicionChance } from './proposals/conduct';
import { evaluateProposalLaw } from './proposals/law';
import { resolveGeneralElection } from './politics';
import { setRelationshipModifier } from './relationships';
import type { GameState, PoliticalContact, ScheduledEvent } from './types';
import { createInitialGameState } from './worldData';
import type { ProposalElement, ProposalTerms } from './proposals/model';

const start = () => createInitialGameState('playing', 42);
const player = (state: GameState) => state.constitution.playerPersonId;
const UNIÓN = 'social-trabajo';
const MINISTER = 'ministro-interior';
const MP = 'parlamentario-pp';
const money = (amountUSD: number, days?: 30 | 60 | 90): ProposalElement => ({ kind: 'money', amountUSD, ...(days && { days }) });
const restore = (state: GameState) => deserializeCampaign(serializeCampaign(state));

function open(state: GameState, personId: string, id = `d185/${personId}`) {
  const start = MEETING_SLOTS.manana.minute;
  const event: ScheduledEvent = { id, date: state.currentDate, title: 'Reunión para negociar', kind: 'reunion', status: 'active', pauseOnReach: true,
    meeting: { personId, duration: 60, slot: 'manana', visibility: 'publica', session: { start, openingRelation: 50, turns: [] } } };
  return { ...state, minutesOfDay: start, agenda: [...state.agenda, event] };
}

function contact(state: GameState, id: string, changes: Partial<PoliticalContact>) {
  return { ...state, civic: { ...state.civic, contacts: state.civic.contacts.map(person => person.id === id ? { ...person, ...changes } : person) } };
}

const ctx = (state: GameState, id: string) => proposalContext(state, id)!;
const saved = (state: GameState, id: string) => state.civic.interlocution?.negotiations?.filter(row => row.personId === id).at(-1);
const evaluated = (state: GameState, id: string) => negotiationFor(ctx(state, id));

function trials(draft: GameState, id: string, predicate: (state: GameState) => boolean, legal = false) {
  for (let seed = 0; seed < 240; seed++) {
    const state = { ...draft, civic: { ...draft.civic, seed } };
    const answer = answerProposal(state, id, 'send', undefined, legal ? proposalConfirmationKey(evaluated(state, id)) : undefined);
    if (predicate(answer)) return { state, answer };
  }
  assert.fail('Ninguna de las semillas controladas produjo el recorrido esperado');
}

function tryTransfer(state: GameState, personId: string, offered: ProposalElement[], requested: ProposalElement[]) {
  const draft = editProposal(state, personId, { offered, requested });
  assert.notEqual(draft, state);
  return trials(draft, personId, next => saved(next, personId)?.response?.status === 'aceptada').answer;
}

test('el ahorro heredado se conserva y el dinero negociado se concilia en las dos cuentas personales', () => {
  const initial = start();
  const playerId = player(initial);
  const book = initial.personalFinances!;
  assert.equal(book.balancesUSD[playerId], 100_000);
  assert.equal(book.properties.length, 0);
  const prior = { ...initial, personalFinances: { ...book, illiquidUSD: undefined, balancesUSD: { ...book.balancesUSD, [playerId]: 800_000 } } };
  const loaded = startPersonalFinances(restore(prior));
  assert.deepEqual(loaded.personalFinances!.balancesUSD, prior.personalFinances.balancesUSD);
  const cash = personalBalanceUSD(loaded, MINISTER)!;
  assert.ok(cash > 0 && cash < loaded.personalFinances!.balancesUSD[MINISTER]);
  assert.equal(estateTotals(loaded, MINISTER).grossUSD, loaded.personalFinances!.balancesUSD[MINISTER]);
  const sent = tryTransfer(open(initial, MINISTER), MINISTER, [money(850)], []);
  const received = tryTransfer(open(finishAppointment(sent, `d185/${MINISTER}`), MINISTER, 'otro-contrato'), MINISTER, [], [money(320)]);
  assert.equal(personalBalanceUSD(received, playerId), 100_000 - 850 + 320);
  assert.equal(personalBalanceUSD(received, MINISTER), personalBalanceUSD(initial, MINISTER)! + 850 - 320);
  assert.equal(received.finance, initial.finance);
  assert.equal(realCorruptionIndex(received.civic, playerId), 0);
  assert.deepEqual(restore(received).personalFinances, received.personalFinances);
});

test('compraventa, intercambio y regalo conservan el bien original; una cuota sin liquidez detiene todo el paquete', () => {
  const initial = start();
  const playerId = player(initial);
  const offers = initial.personalFinances!.market.offers.filter(offer => offer.priceUSD < 100_000).sort((a, b) => a.priceUSD - b.priceUSD);
  const first = buyProperty(initial, playerId, offers[0].id);
  assert.ok(first.ok);
  const second = buyProperty(first.state, playerId, offers[1].id);
  assert.ok(second.ok);
  const before = open(second.state, MINISTER);
  const [a, b] = before.personalFinances!.properties;
  const sale = tryTransfer(before, MINISTER, [{ kind: 'asset', propertyId: a.id }], [money(3_000)]);
  assert.equal(sale.personalFinances!.properties.find(row => row.id === a.id)?.ownerId, MINISTER);
  assert.equal(sale.personalFinances!.properties.find(row => row.id === a.id)?.valueUSD, a.valueUSD);
  assert.equal(personalBalanceUSD(sale, playerId), personalBalanceUSD(before, playerId)! + 3_000);
  const after = open(finishAppointment(sale, `d185/${MINISTER}`), MINISTER, 'intercambio');
  const exchange = tryTransfer(after, MINISTER, [{ kind: 'asset', propertyId: b.id }], [{ kind: 'asset', propertyId: a.id }]);
  assert.equal(exchange.personalFinances!.properties.find(row => row.id === a.id)?.ownerId, playerId);
  assert.equal(exchange.personalFinances!.properties.find(row => row.id === b.id)?.ownerId, MINISTER);
  assert.equal(exchange.personalFinances!.properties.length, 2);
  const impossible = executePersonalExchange(exchange, [{ kind: 'property', propertyId: b.id, fromId: MINISTER, toId: playerId },
    { kind: 'money', amountUSD: personalBalanceUSD(exchange, playerId)! + 1, fromId: playerId, toId: MINISTER }], 'imposible');
  assert.equal(impossible, exchange);
  const gifted = tryTransfer(open(finishAppointment(exchange, 'intercambio'), MINISTER, 'regalo'), MINISTER,
    [{ kind: 'asset', propertyId: a.id }], []);
  assert.equal(gifted.personalFinances!.properties.find(row => row.id === a.id)?.ownerId, MINISTER);
  assert.equal(personalBalanceUSD(gifted, playerId), personalBalanceUSD(exchange, playerId));
  assert.equal(personalBalanceUSD(gifted, MINISTER), personalBalanceUSD(exchange, MINISTER));
});

test('un mismo acuerdo conserva las obligaciones de las dos partes; pagar una vez no vuelve a mover dinero', () => {
  const initial = contact(start(), MINISTER, { integrity: 100, trust: 95 });
  const agreement = tryTransfer(open(initial, MINISTER), MINISTER, [money(2_000, 30)], [money(1_500, 60)]);
  const rows = presidentialCommitments(agreement);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].proposalId, rows[1].proposalId);
  const own = rows.find(row => row.responsible?.id === player(initial))!;
  const npc = rows.find(row => row.responsible?.id === MINISTER)!;
  assert.equal(own.beneficiary?.id, MINISTER);
  assert.equal(npc.beneficiary?.id, player(initial));
  assert.notEqual(own.deadline, npc.deadline);
  assert.equal(personalBalanceUSD(agreement, player(initial)), 100_000);
  const paid = payNegotiatedCommitment(restore(agreement), own.id);
  assert.equal(personalBalanceUSD(paid, player(initial)), 98_000);
  assert.equal(payNegotiatedCommitment(paid, own.id), paid);
  assert.equal(presidentialCommitments(paid).find(row => row.id === own.id)?.status, 'cumplido');
  const expired = settleCommitments({ ...agreement, currentDate: own.deadline });
  assert.equal(presidentialCommitments(expired).find(row => row.id === own.id)?.status, 'incumplido');
  const due = { ...paid, currentDate: npc.deadline };
  const results = Array.from({ length: 10 }, (_, seed) => settleCommitments({ ...due, civic: { ...due.civic, seed } }));
  const honored = results.find(result => presidentialCommitments(result).find(row => row.id === npc.id)?.status === 'cumplido');
  assert.ok(honored);
  assert.equal(personalBalanceUSD(honored, player(initial)), 99_500);
  assert.equal(settleCommitments(honored), honored);
  const reserve = illiquidPersonalAssetsUSD(due, MINISTER);
  const unavailable = { ...due, personalFinances: { ...due.personalFinances!, balancesUSD: { ...due.personalFinances!.balancesUSD, [MINISTER]: reserve },
    illiquidUSD: { ...due.personalFinances!.illiquidUSD, [MINISTER]: reserve } } };
  assert.equal(presidentialCommitments(settleCommitments(unavailable)).find(row => row.id === npc.id)?.status, 'incumplido');
});

test('una contrapropuesta añade una actuación real, conserva su contexto y ocupa un único tramo de reunión', () => {
  const initial = open(proposeBill(start(), 'seguridad-ciudadana', 0), MINISTER);
  const option = availableProposalElements(ctx(initial, MINISTER), 'offered').find(item => item.kind === 'commitment' && item.topicId === 'cobertura' && item.threshold === 30)!;
  const draft = editProposal(initial, MINISTER, { offered: [option], requested: [] });
  const counter = trials(draft, MINISTER, next => {
    const record = saved(next, MINISTER);
    return !!record?.counter && [...record.counter.terms.offered, ...record.counter.terms.requested].some(item => item.kind !== option.kind)
      && !evaluateProposalLaw(record.counter.terms);
  });
  const loaded = restore(counter.answer);
  const row = evaluated(loaded, MINISTER);
  assert.deepEqual(row, evaluated(counter.answer, MINISTER));
  assert.equal(row.counter?.previous.offered.map(elementTermsKey).join(), elementTermsKey(option));
  assert.ok(row.disposition < row.openingDisposition);
  const accepted = answerProposal(loaded, MINISTER, 'accept');
  assert.equal(saved(accepted, MINISTER)?.response?.status, 'aceptada');
  const bar = meetingTimeUsage(accepted.agenda.find(event => event.id === row.meetingId)!);
  assert.deepEqual(bar.turns.map(entry => entry.minutes), [PROPOSAL_COST]);
  assert.equal(bar.remaining, 60 - PROPOSAL_COST);
  const refused = leaveProposal(loaded, MINISTER, true);
  const restarted = newProposal(refused, MINISTER);
  const repeat = editProposal(restarted, MINISTER, { offered: [option], requested: [] });
  assert.match(proposalActionUnavailable(ctx(repeat, MINISTER), evaluated(repeat, MINISTER), 'send')!, /ya se han tratado/);
  assert.equal(evaluated(repeat, MINISTER).disposition, row.disposition);
});

test('presentar una oferta ilegal rechazada registra una sola conducta y el procedimiento judicial distingue prueba y publicidad', () => {
  const active = open(proposeBill(contact(start(), MP, { integrity: 100, trait: 'conviccion' }), 'iva', 18), MP);
  const context = ctx(active, MP);
  const terms: ProposalTerms = { offered: [money(5_000)], requested: [parliamentElement(context, context.matters[0], 'support')] };
  const draft = editProposal(active, MP, terms);
  assert.match(evaluateProposalLaw(terms)!.warning, /ilegal/);
  assert.equal(answerProposal(draft, MP, 'send'), draft);
  assert.equal(leaveProposal(draft, MP).confidentialFacts, undefined);
  const { state, answer } = trials(draft, MP, next => !!next.judicialCases?.some(row => row.lead.conduct?.kind === 'negociacion'), true);
  const offences = Object.values(answer.confidentialFacts!).filter(isNegotiationOffence);
  assert.equal(offences.length, 1);
  const [fact] = offences;
  assert.equal(fact.stage, 'oferta');
  assert.ok(fact.denunciation && !fact.publicOn);
  assert.equal(realCorruptionIndex(answer.civic, player(active)), 5);
  assert.equal(personalBalanceUSD(answer, player(active)), 100_000);
  assert.equal(answer.leader.popularity, state.leader.popularity);
  assert.equal(answer.newsFeed.length, state.newsFeed.length);
  assert.equal(reportNegotiationConduct(answer, fact.id, MP), answer);
  const loaded = restore(answer);
  assert.deepEqual(loaded.confidentialFacts, answer.confidentialFacts);
  const lead = loaded.judicialCases!.find(row => row.lead.id === fact.id)!;
  assert.ok(lead.lead.occurred);
  const publicLead = { ...lead, publicOn: loaded.currentDate };
  const revealed = reportJudicialStage(loaded, publicLead, 'apertura', 'Se abren diligencias', 'El juzgado confirma la apertura de diligencias.');
  assert.equal(revealed.confidentialFacts![fact.id].publicOn, loaded.currentDate);
  assert.ok(corruptionIndex(revealed.civic) > corruptionIndex(loaded.civic));
  assert.equal(reportJudicialStage(revealed, publicLead, 'apertura', 'Se abren diligencias', 'El juzgado confirma la apertura de diligencias.'), revealed);
  assert.equal(realCorruptionIndex(revealed.civic, player(active)), 5);
  assert.ok(suspicionChance(80) > suspicionChance(50) && suspicionChance(50) > suspicionChance(10));
});

test('los documentos desconocidos no se pueden usar; aprender, presionar y publicar dejan efectos distintos', () => {
  const active = open(proposeBill(start(), 'iva', 18), MP);
  const id = 'hecho-reservado';
  const hidden = writeConfidentialFact(active, { id, kind: 'reservado', subjectId: MP, date: active.currentDate, title: 'Una reunión reservada',
    account: 'Consta en el acta de la reunión.', sensitivity: .8, knownBy: { [MP]: { date: active.currentDate } } });
  assert.equal(knownConfidentialFacts(hidden, MP).length, 0);
  assert.equal(proposalChoices(ctx(hidden, MP), evaluated(hidden, MP), 'offered').some(item => item.kind === 'secret'), false);
  const known = restore(learnConfidentialFact(hidden, id, player(hidden), MP));
  assert.equal(knownConfidentialFacts(known, MP)[0].id, id);
  const pressure = proposalChoices(ctx(known, MP), evaluated(known, MP), 'offered').find(item => item.kind === 'secret')!;
  const request = parliamentElement(ctx(known, MP), ctx(known, MP).matters[0], 'support');
  const draft = editProposal(known, MP, { offered: [pressure], requested: [request] });
  const attempt = trials(draft, MP, next => saved(next, MP)?.response?.status === 'rechazada', true).answer;
  assert.equal(attempt.confidentialFacts![id].lastPressure?.by, player(attempt));
  assert.equal(attempt.confidentialFacts![id].publicOn, undefined);
  assert.equal(knownConfidentialFacts(attempt, MP).length, 1);
  const publicState = publishKnownFact(attempt, id);
  assert.equal(publicState.confidentialFacts![id].publicOn, publicState.currentDate);
  assert.equal(publishKnownFact(publicState, id), publicState);
  assert.ok(publicState.newsFeed.some(article => article.headline.includes('información reservada')));
});

test('una contrapropuesta ilegal del interlocutor se puede rechazar y denunciar sin ejecutar el intercambio', () => {
  const initial = createInitialGameState('playing', 13);
  const profile = initial.civic.contacts.find(row => row.id === player(initial))!.wellbeing!;
  const prepared = proposeBill(contact(initial, MP, { integrity: 5, ambition: 93, trait: 'pragmatismo', wellbeing: { ...profile, greed: 97 } }), 'iva', 18);
  const meetingId = 'd185-denuncia';
  const booked = open(prepared, MP, meetingId);
  const active = { ...booked, agenda: booked.agenda.map(event => event.id === meetingId ? { ...event, meeting: { ...event.meeting!, visibility: 'discreta' as const } } : event),
    personalFinances: { ...booked.personalFinances!, balancesUSD: { ...booked.personalFinances!.balancesUSD, [MP]: 7_000 } } };
  const term = availableProposalElements(ctx(active, MP), 'requested').find(item => item.kind === 'public-support'
    && !item.withdraw && item.topicId === 'presupuesto/interior/estupefacientes');
  assert.ok(term);
  const draft = editProposal(active, MP, { offered: [], requested: [term] });
  const answered = answerProposal(draft, MP, 'send');
  const received = saved(answered, MP)!;
  assert.ok(received?.counter?.offenceId);
  const id = received.counter.offenceId;
  assert.deepEqual(received.counter.previous.offered, []);
  assert.ok(received.counter.terms.offered.some(item => item.kind === 'money'));
  assert.equal(knownConfidentialFacts(answered, MP)[0].id, id);
  assert.equal(knownConfidentialFacts(answered, MP, MINISTER).length, 0);
  assert.equal(realCorruptionIndex(answered.civic, MP), 3);
  const rejected = leaveProposal(restore(answered), MP, true, id);
  const judicialCase = rejected.judicialCases?.find(row => row.lead.id === id);
  assert.ok(judicialCase?.lead.occurred && judicialCase.informedOn && !judicialCase.publicOn);
  assert.equal(judicialCase.lead.conduct?.kind, 'negociacion');
  assert.equal(saved(rejected, MP)?.response?.status, 'rechazada');
  assert.equal(realCorruptionIndex(rejected.civic, player(initial)), 0);
  assert.equal(personalBalanceUSD(rejected, player(initial)), 100_000);
  assert.equal(reportNegotiationConduct(rejected, id), rejected);
});

const headlineTopic = (state: GameState, id = 'empleo', priority = 100): DialogueTopic => ({ id, ministryId: 'trabajo', title: 'Medidas de empleo', issue: 'empleo',
  summary: 'Medidas de empleo en el programa del Gobierno.', priority, references: [{ kind: 'issue', id: 'empleo' }] });

test('la declaración excepcional puede aportar dos cifras y la retirada resta el respaldo que permanecía activo', t => {
  let state = contact(start(), UNIÓN, { influence: 100, integrity: 96, competence: 96 });
  state = contact(state, 'asesor-medico', { influence: 18, integrity: 58, competence: 65 });
  const speaker = state.civic.contacts.find(person => person.id === UNIÓN)!;
  const doctor = state.civic.contacts.find(person => person.id === 'asesor-medico')!;
  const weak = confirmNegotiatedStatement(state, doctor, headlineTopic(state, 'personal', 62), player(state), 'acuerdo/pequeno').state;
  const strong = confirmNegotiatedStatement(state, speaker, headlineTopic(state), player(state), 'acuerdo/grande').state;
  const small = weak.leader.popularity - state.leader.popularity;
  const big = strong.leader.popularity - state.leader.popularity;
  t.diagnostic(`Figura de difusión limitada ${small.toFixed(1)} pp; respaldo nacional ${big.toFixed(1)} pp.`);
  assert.ok(small >= .2 && small <= 1.1);
  assert.ok(big >= 10 && big <= 15.5);
  assert.ok(strong.newsFeed.some(article => article.id === 'interlocucion-acuerdo/grande' && article.popularityChange === Number(big.toFixed(1))));
  assert.match(negotiatedStatementProblem(strong, speaker, headlineTopic(strong), player(state))!, /ya es pública/);
  assert.equal(confirmNegotiatedStatement(strong, speaker, headlineTopic(strong), player(state), 'acuerdo/repetido').state, strong);
  const withdrawn = confirmNegotiatedStatement(strong, speaker, headlineTopic(strong), player(state), 'acuerdo/ruptura', true).state;
  assert.ok(withdrawn.leader.popularity < state.leader.popularity);
  assert.ok(!withdrawn.civic.president.modifiers.some(row => row.id === 'interlocucion-acuerdo/grande'));
  assert.ok(withdrawn.newsFeed.some(article => article.headline.includes('retira su apoyo')));
});

test('opinión de colectivos mejora la posición electoral sin convertir popularidad en voto', t => {
  const baseline = start();
  let network = baseline;
  for (const id of ['trabajo', 'empresas', 'pymes', 'agricultores', 'pensionistas', 'derechos', 'consumidores', 'sindicato-libre']) {
    network = setRelationshipModifier(network, { kind: 'organization', id }, `escenario/${id}`, {
      id: `escenario/${id}`, label: 'Compromiso estratégico cumplido', value: 20,
    });
  }
  assert.ok(groupExplanation(network, 'trabajo').value > groupExplanation(baseline, 'trabajo').value);
  function evolve(initial: GameState) {
    let state = initial;
    for (let i = 0; i < 120; i++) {
      const { popularity, parties, opinionSwing } = governmentOpinionStep(state);
      state = { ...state, currentDate: addDays(state.currentDate, 1), leader: { ...state.leader, popularity }, politics: { ...state.politics, parties, opinionSwing } };
    }
    return state;
  }
  const control = evolve(baseline);
  const political = evolve(network);
  const party = baseline.politics.rulingPartyId;
  const polling = (state: GameState) => state.politics.parties.find(row => row.id === party)!.pollingShare;
  const election = (state: GameState) => resolveGeneralElection(state.politics, state.currentDate, false).lastElection!;
  t.diagnostic(`Objetivo nacional ${popularityExplanation(control).value} → ${popularityExplanation(political).value}; intención ${polling(control)} → ${polling(political)}; escaños ${election(control).seatsByParty[party]} → ${election(political).seatsByParty[party]}.`);
  assert.ok(polling(political) - polling(control) >= .9);
  assert.notEqual(polling(political), political.leader.popularity);
  assert.ok(election(political).seatsByParty[party] > election(control).seatsByParty[party]);
  const bill = proposeBill(start(), 'iva', 18);
  const result = billOutlook(bill, bill.civic.bills[0], ['diputado-pp']);
  assert.ok(result.result.byParty.pp.yes >= 1);
  assert.ok(result.explanations.pp.some(row => row.id === 'votos-propios'));
});

test('la popularidad llega a los extremos y se recupera mediante reputación pública y circunstancias observables', t => {
  const baseline = start();
  const circumstances = (state: GameState, stability: number, growth: number, prices: number, satisfaction: number) => ({
    ...state, civic: { ...state.civic, performance: { ...state.civic.performance, stability, gdpGrowth: growth, inflation: prices },
      satisfaction: Object.fromEntries(Object.keys(state.civic.satisfaction).map(issue => [issue, satisfaction])) as GameState['civic']['satisfaction'] },
  });
  const interval = (initial: GameState, days: number) => {
    let state = initial;
    for (let i = 0; i < days; i++) {
      const currentDate = addDays(state.currentDate, 1);
      const corruption = ageCorruption(state.civic, currentDate);
      const previousEffects = fadingPopularity(state.civic, state.currentDate);
      const next = { ...state, currentDate, civic: { ...state.civic, corruption } };
      const { popularity, parties, opinionSwing } = governmentOpinionStep(next, corruptionIndex(next.civic), previousEffects);
      state = { ...next, leader: { ...next.leader, popularity }, politics: { ...next.politics, parties, opinionSwing } };
    }
    return state;
  };
  const excellent = interval(circumstances(baseline, 96, 7.2, 1.1, 84), 90);
  let peak = excellent;
  for (const [personId, issue] of [['social-trabajo', 'empleo'], ['social-empresas', 'empresas'], ['social-pymes', 'empresas'],
    ['social-pensionistas', 'pensiones'], ['social-consumidores', 'poder-adquisitivo'], ['parlamentario-psoe', 'empleo']] as const) {
    const speaker = peak.civic.contacts.find(person => person.id === personId)!;
    peak = confirmNegotiatedStatement(peak, speaker, { ...headlineTopic(peak, issue), issue, title: `Programa de ${issue.replaceAll('-', ' ')}` },
      player(peak), `acuerdo/situacion-excepcional/${personId}`).state;
  }
  const troubled = circumstances(peak, 24, -6.5, 16, 23);
  const scandal = { ...troubled, civic: recordCorruption(troubled.civic, troubled.currentDate, 'escandalo-controlado', 'Denuncia pública acreditada', 24) };
  const trough = interval(scandal, 130);
  const recovery = interval(circumstances(trough, 75, 2.8, 2.6, 54), 250);
  t.diagnostic(`Buena gestión ${excellent.leader.popularity} %, seis respaldos públicos ${peak.leader.popularity} %, crisis ${trough.leader.popularity} %, recuperación ${recovery.leader.popularity} %.`);
  assert.equal(peak.leader.popularity, 100);
  assert.ok(trough.leader.popularity <= 30);
  assert.ok(recovery.leader.popularity - trough.leader.popularity >= 20);
});
