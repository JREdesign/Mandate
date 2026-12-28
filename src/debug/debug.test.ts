import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { beginAppointment, finishAppointment, requestAppointment } from '../game/appointments';
import { addDays, daysBetween } from '../game/calendar';
import { knownConfidentialFacts } from '../game/confidentialFacts';
import { formatSpanishDateLong } from '../game/concepts';
import { advanceConstructionMonth, proposeConstruction } from '../game/construction';
import { buyProperty } from '../game/estate/market';
import { JUDICIAL_FINES, ledgerToUSD, PRESIDENTIAL_SALARY } from '../game/finance/catalog';
import { principal } from '../game/finance/ledger';
import { capitalSentenceAllowed } from '../game/constitution/individualJustice';
import { activeEmergency, extendEmergency } from '../game/interior/emergency';
import { acknowledgeCriticalNotice, pendingCriticalNotice } from '../game/interruptions';
import { acknowledgeJudicialNotice, currentCustody, judicialNoticePending } from '../game/justice/cases/queries';
import { billOutlook, castPlenaryVote, proposeBill, withdrawBill } from '../game/legislation';
import { economicPosition, personalBalanceUSD } from '../game/personalFinances';
import { answerProposal, editProposal, negotiationFor, proposalConfirmationKey, proposalContext } from '../game/proposals';
import { parliamentElement } from '../game/proposals/catalog';
import { fadingModifierValue } from '../game/opinions';
import { resolveResourceProfile } from '../game/resources/model';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../game/simulation';
import { createInitialGameState } from '../game/worldData';
import type { GameState } from '../game/types';
import { serializeCampaign } from '../utils/storage';
import { advanceDebugCalendar, nextClosure } from './calendar';
import { campaignDiagnostics, measureCalendar } from './diagnostics';
import { debugActions, runDebugAction } from './registry';
import { debugCategories, type DebugParams } from './types';

const campaign = () => createInitialGameState('playing', 42);
const execute = (state: GameState, id: string, values: DebugParams = {}) => runDebugAction(id, { state }, values);
async function apply(state: GameState, id: string, values?: DebugParams) {
  const result = await execute(state, id, values);
  assert.equal(result.status, 'done', result.message);
  return result.state;
}
const caseFor = (state: GameState, id: string) => state.judicialCases!.find(row => row.lead.personId === id)!;
const acknowledge = (state: GameState) => state.dueEventsToday.reduce((current, notice) => acknowledgeJudicialNotice(current, notice.id), state);

test('registry covers every category with unique stable identifiers and rejects stale or invalid parameters', async () => {
  assert.equal(new Set(debugActions.map(row => row.id)).size, debugActions.length);
  assert.deepEqual(new Set(debugActions.map(row => row.category)), new Set(debugCategories));
  const state = campaign();
  const before = serializeCampaign(state);
  for (const [action, params] of [
    ['tool.unknown', {}], ['patrimony.balance', { person: 'ausente' }], ['patrimony.balance', { amount: '2.5' }],
    ['patrimony.balance', { operation: 'retirar', amount: '10000000' }], ['finance.cash', { cash: 'Infinity' }],
    ['justice.open', { target: 'ministro', person: 'no-existe' }], ['companies.ownership', { company: 'no-existe' }],
  ] as const) {
    assert.equal((await execute(state, action, params)).status, 'unavailable', action);
  }
  assert.equal(serializeCampaign(state), before);
});

test('proposal rehearsal prepares the ordinary counteroffer without applying a result', async () => {
  const base = createInitialGameState('playing', 25);
  const personId = base.civic.cabinet.interior;
  const tour = requestAppointment(base, personId, { date: base.currentDate, slot: 'manana', visibility: 'discreta' });
  assert.ok(tour.event);
  const state = beginAppointment({ ...tour.state, minutesOfDay: 540 }, tour.event.id);
  const configured = await apply(state, 'society.proposal-rehearsal', { family: 'commitment', outcome: 'contraoferta', relation: '0' });
  const draft = negotiationFor(proposalContext(configured, personId)!);
  assert.equal(draft.round, 0);
  assert.equal(configured.civic.interlocution?.commitments.length, 0);
  const sent = answerProposal(configured, personId, 'send');
  assert.equal(negotiationFor(proposalContext(sent, personId)!).response?.status, 'contraoferta');
});

test('a public investigation, a single fine, and the next Treasury close use the ordinary records', async () => {
  const original = campaign();
  const minister = original.civic.cabinet.hacienda;
  const opening = await apply(original, 'justice.open', { target: 'ministro', person: minister });
  const record = caseFor(opening, minister);
  assert.equal(record.phase, 'instruccion');
  assert.equal(record.publicOn, original.currentDate);
  assert.ok(opening.newsFeed.find(item => item.references?.some(ref => ref.id === record.id)));

  const investigation = await apply(opening, 'justice.investigate', { case: record.id });
  assert.equal(caseFor(investigation, minister).phase, 'investigacion');
  const fined = await apply(investigation, 'justice.sentence', { case: record.id, verdict: 'multa', amount: '12000' });
  const verdict = caseFor(fined, minister).verdict!;
  assert.equal(verdict.kind, 'multa');
  assert.equal(verdict.outstandingUSD, 12000);
  assert.equal((await execute(fined, 'justice.sentence', { case: record.id, verdict: 'multa' })).status, 'unavailable');

  const player = original.constitution.playerPersonId;
  const pending = await apply(fined, 'patrimony.balance', { person: minister, operation: 'fijar', amount: '11999' });
  assert.deepEqual(pending.finance, fined.finance);
  const february = await apply(pending, 'finance.close');
  assert.equal(february.currentDate, '2027-02-01');
  assert.equal(caseFor(february, minister).verdict?.kind, 'multa');
  assert.equal(personalBalanceUSD(february, minister), 11999);
  assert.equal(february.finance!.entries.filter(row => row.item === JUDICIAL_FINES && row.ref === record.id).length, 0);
  assert.ok(february.personalFinances!.playerMovements.some(row => row.personId === player && row.kind === 'sueldo'));
  const liquid = await apply(february, 'patrimony.balance', { person: minister, operation: 'sumar', amount: '10' });
  const march = await apply(liquid, 'finance.close');
  assert.equal(personalBalanceUSD(march, minister), 9);
  const receipts = march.finance!.entries.filter(row => row.item === JUDICIAL_FINES && row.ref === record.id);
  assert.equal(receipts.length, 1);
  assert.equal(ledgerToUSD(receipts[0].amount), 12000);
  assert.equal(march.finance!.entries.filter(row => row.item === PRESIDENTIAL_SALARY && row.date === '2027-03-01').length, 1);
  assert.deepEqual(Object.keys(pending).sort(), Object.keys(fined).sort());
  assert.equal(Object.keys(march).some(key => /debug/i.test(key)), false);
});

test('patrimony tools select existing offers and apply the ordinary purchase and economic position', async () => {
  const state = campaign();
  const offer = state.personalFinances!.market.offers.find(row => row.typeId === 'apartamento')!;
  const player = state.constitution.playerPersonId;
  const quote = await apply(state, 'patrimony.offer', { offer: offer.id });
  assert.equal(quote, state);
  const funded = await apply(state, 'patrimony.balance', { person: player, operation: 'fijar', amount: String(offer.priceUSD) });
  const normal = buyProperty(funded, player, offer.id);
  assert.ok(normal.ok);
  const bought = await apply(funded, 'patrimony.offer', { offer: offer.id, operation: 'compra' });
  assert.deepEqual(bought, normal.state);
  assert.equal((await execute(bought, 'patrimony.offer', { offer: offer.id, operation: 'compra' })).status, 'unavailable');
  const person = bought.civic.contacts.find(row => row.id === bought.civic.cabinet.hacienda)!;
  const changed = await apply(bought, 'patrimony.position', { person: person.id, level: '0' });
  assert.equal(economicPosition(changed, person), 'Muy baja');
  assert.equal(changed.finance, state.finance);
});

test('a blocking judicial notice and an unfounded complaint preserve D-168', async () => {
  const state = campaign();
  const blamed = await apply(state, 'justice.open', { target: 'jugador', public: 'reservado', severity: '100', trace: '60' });
  const id = state.constitution.playerPersonId;
  const row = caseFor(blamed, id);
  assert.equal(row.lead.occurred, false);
  assert.equal(row.publicOn, undefined);
  assert.ok(judicialNoticePending(blamed));
  assert.equal((await execute(blamed, 'calendar.advance', { period: 'ano' })).status, 'unavailable');
  const investigation = await apply(acknowledge(blamed), 'justice.investigate', { case: row.id });
  assert.equal((await execute(investigation, 'justice.sentence', { case: row.id, verdict: 'prision' })).status, 'unavailable');
  const publicInvestigation = await apply(investigation, 'justice.disclose', { case: row.id });
  const exonerated = await apply(publicInvestigation, 'justice.sentence', { case: row.id, verdict: 'libertad' });
  const verdict = caseFor(exonerated, id).verdict;
  assert.equal(verdict?.kind, 'libertad');
  assert.equal(verdict.reason, 'exoneracion');
  assert.equal(exonerated.campaignEnd, undefined);
  assert.deepEqual(exonerated.civic.corruption, investigation.civic.corruption);
  const recovery = exonerated.civic.recentRepercussions.find(item => item.id === `noticia-${row.id}-sentencia`);
  assert.ok(recovery && recovery.delta >= 6 && recovery.delta <= 12);
  assert.ok(!exonerated.civic.president.modifiers.some(item => item.reference?.id === row.id && item.value < 0));
});

test('order and imprisonment create ordinary custody and ministerial vacancy', async () => {
  const state = campaign();
  const person = state.civic.cabinet.interior;
  const opened = await apply(state, 'justice.open', { target: 'ministro', person, severity: '85', trace: '100' });
  const id = caseFor(opened, person).id;
  const investigation = await apply(acknowledge(opened), 'justice.investigate', { case: id });
  const ordered = await apply(investigation, 'justice.custody', { case: id, action: 'orden' });
  assert.equal(caseFor(ordered, person).detention?.authority, 'judicial');
  const detained = await apply(ordered, 'justice.custody', { case: id, action: 'detener' });
  assert.equal(currentCustody(caseFor(detained, person))?.kind, 'provisional');
  assert.equal(detained.civic.cabinet.interior, person);
  const sentenced = await apply(detained, 'justice.sentence', { case: id, verdict: 'prision', months: '3' });
  const sentenceImpact = sentenced.civic.recentRepercussions.find(item => item.id === `noticia-${id}-sentencia`);
  assert.ok(sentenceImpact && sentenceImpact.delta >= -15 && sentenceImpact.delta <= -10);
  const jailed = await apply(acknowledge(sentenced), 'justice.custody', { case: id, action: 'hito' });
  assert.equal(currentCustody(caseFor(jailed, person))?.kind, 'prision');
  assert.equal(jailed.civic.cabinet.interior, '');
  assert.ok(jailed.civic.vacantPosts['ministro-interior']);
  const freed = await apply(acknowledge(jailed), 'justice.custody', { case: id, action: 'hito' });
  assert.equal(currentCustody(caseFor(freed, person)), undefined);
  assert.equal(freed.civic.contacts.find(row => row.id === person)?.custodyCaseId, undefined);
});

test('capital rulings require constitutional authority and preserve the ordinary clemency procedure', async () => {
  const state = campaign();
  const person = state.civic.cabinet.justicia;
  const opened = await apply(state, 'justice.open', { target: 'ministro', person, category: 'contra-personas', severity: '100', trace: '100' });
  const id = caseFor(opened, person).id;
  const investigation = await apply(acknowledge(opened), 'justice.investigate', { case: id });
  const params = { case: id, verdict: 'pena de muerte' };
  assert.equal((await execute(investigation, 'justice.sentence', params)).status, 'unavailable');
  const lawful: GameState = { ...investigation,
    constitution: { ...investigation.constitution, provisions: { ...investigation.constitution.provisions, 'pena-muerte': 'excepcional' } },
    civic: { ...investigation.civic, enacted: { ...investigation.civic.enacted,
      'pena-capital': { lawId: 'pena-capital', value: 1, amended: false },
      'severidad-penal': { lawId: 'severidad-penal', value: 3, amended: false },
    } },
  };
  assert.equal(capitalSentenceAllowed(lawful, 'contra-personas', 1), true);
  const sentenced = await apply(lawful, 'justice.sentence', params);
  assert.equal(caseFor(sentenced, person).verdict?.kind, 'pena de muerte');
  const requested = await apply(sentenced, 'justice.custody', { case: id, action: 'clemencia' });
  assert.ok(caseFor(requested, person).petition);
  assert.ok(judicialNoticePending(requested));
});

test('a severe public economic case can end in a single proportional fine, with immediate and fading political impact', async () => {
  const ordinary = campaign();
  const base = { ...ordinary, leader: { ...ordinary.leader, popularity: 60 } };
  const prepared = await apply(base, 'justice.framework', { framework: 'economico' });
  assert.equal(prepared.newsFeed, base.newsFeed);
  const opened = await apply(prepared, 'justice.open', {
    target: 'jugador', nature: 'real', category: 'delito-economico', severity: '90', trace: '100',
  });
  const row = caseFor(opened, base.constitution.playerPersonId);
  assert.ok(row.lead.conduct);
  const [opening] = opened.civic.recentRepercussions;
  assert.ok(opening.delta >= -5 && opening.delta <= -3);
  assert.equal(opened.leader.popularity, 60 + opening.delta);
  const investigating = await apply(acknowledge(opened), 'justice.investigate', { case: row.id });
  assert.ok(!investigating.newsFeed.some(item => item.id === `noticia-${row.id}-indicios`));
  const evidence = await apply(investigating, 'justice.evidence', { case: row.id });
  const [indications] = evidence.civic.recentRepercussions;
  assert.ok(indications.delta >= -5 && indications.delta <= -3);
  assert.equal((await execute(evidence, 'justice.evidence', { case: row.id })).status, 'unavailable');
  const fined = await apply(evidence, 'justice.sentence', { case: row.id, verdict: 'multa' });
  const [reaction] = fined.civic.recentRepercussions;
  const verdict = caseFor(fined, base.constitution.playerPersonId).verdict;
  assert.equal(verdict?.kind, 'multa');
  assert.ok(verdict.amountUSD! > 40_000);
  assert.equal(fined.campaignEnd, undefined);
  assert.ok(reaction.delta >= -20 && reaction.delta <= -15);
  assert.equal(reaction.delta, Math.round((fined.leader.popularity - evidence.leader.popularity) * 10) / 10);
  assert.equal(fined.newsFeed.find(item => item.id === reaction.newsId)?.popularityChange, reaction.delta);
  const modifiers = fined.civic.president.modifiers.filter(item => item.reference?.id === row.id);
  assert.equal(modifiers.length, 1);
  const [modifier] = modifiers;
  for (const days of [0, 30, 180, 365, 730]) {
    const fraction = Math.abs(fadingModifierValue(modifier, addDays(fined.currentDate, days)) / modifier.value);
    assert.ok(Math.abs(fraction - (730 - days) / 730) < 1e-8);
  }
  assert.equal((await execute(acknowledge(fined), 'justice.sentence', { case: row.id, verdict: 'multa' })).status, 'unavailable');
  const jailed = await apply(evidence, 'justice.sentence', { case: row.id, verdict: 'prision' });
  const [prisonReaction] = jailed.civic.recentRepercussions;
  assert.ok(prisonReaction.delta >= -25 && prisonReaction.delta <= -20);
  assert.equal(jailed.campaignEnd, undefined);
});

test('a private case produces no public impact before its disclosure and reports only the known period', async () => {
  const state = campaign();
  const opened = await apply(state, 'justice.open', {
    target: 'jugador', nature: 'infundada', severity: '85', public: 'reservado', dating: 'aproximada',
  });
  const row = caseFor(opened, state.constitution.playerPersonId);
  const id = `noticia-${row.id}-apertura`;
  assert.ok(!opened.newsFeed.some(item => item.id === id));
  assert.equal(opened.leader.popularity, state.leader.popularity);
  const next = { ...acknowledge(opened), currentDate: addDays(opened.currentDate, 4) };
  const disclosed = await apply(next, 'justice.disclose', { case: row.id });
  const story = disclosed.newsFeed.find(item => item.id === id);
  assert.equal(story?.date, next.currentDate);
  assert.deepEqual(story.revelation, { date: next.currentDate, period: { from: opened.currentDate.slice(0, 7), approximate: true } });
  assert.equal(disclosed.newsFeed.filter(item => item.id === id).length, 1);
  assert.equal((await execute(disclosed, 'justice.disclose', { case: row.id })).status, 'unavailable');
});

test('a prison sentence for a documented player action ends the campaign on effective admission', async () => {
  const person = 'parlamentario-pp';
  const base = campaign();
  const prepared = proposeBill({ ...base, civic: { ...base.civic, contacts: base.civic.contacts.map(contact => contact.id === person
    ? { ...contact, integrity: 100, trait: 'conviccion' } : contact) } }, 'iva', 22);
  const subject = { billId: prepared.civic.bills[0].id };
  let filed: GameState | undefined;
  for (let offset = 1; offset <= 28 && !filed; offset++) {
    const date = addDays(prepared.currentDate, offset);
    const booking = requestAppointment(prepared, person, { date, slot: 'manana', visibility: 'discreta' });
    if (booking.status !== 'accepted' || !booking.event) continue;
    const meeting = beginAppointment({ ...booking.state, currentDate: date, minutesOfDay: 700 }, booking.event.id);
    const context = proposalContext(meeting, person);
    if (!context?.matters.length) continue;
    const draft = editProposal(meeting, person, { offered: [{ kind: 'money', amountUSD: 5_000 }],
      requested: [parliamentElement(context, context.matters[0], 'support')] });
    const action = negotiationFor(proposalContext(draft, person)!);
    for (let seed = 0; seed < 32 && !filed; seed++) {
      const variant = { ...draft, civic: { ...draft.civic, seed } };
      const acted = answerProposal(variant, person, 'send', undefined, proposalConfirmationKey(action));
      if (acted.judicialCases?.some(row => row.lead.conduct)) filed = withdrawBill(finishAppointment(acted, booking.event.id), subject.billId);
    }
  }
  assert.ok(filed);
  const player = filed.constitution.playerPersonId;
  const row = caseFor(filed, player);
  const investigated = await apply(acknowledge(filed), 'justice.investigate', { case: row.id });
  const convicted = await apply(investigated, 'justice.sentence', { case: row.id, verdict: 'prision' });
  assert.equal(convicted.campaignEnd, undefined);
  const admitted = await apply(acknowledge(convicted), 'justice.custody', { case: row.id, action: 'hito' });
  assert.equal(admitted.campaignEnd?.cause, 'prision-judicial');
  assert.equal(admitted.campaignEnd?.caseId, row.id);
  assert.equal(currentCustody(caseFor(admitted, player))?.kind, 'prision');
  assert.equal((await execute(admitted, 'calendar.advance', { period: 'ano' })).status, 'unavailable');
});

test('secret scenarios grant knowledge and publish the same record used by a campaign', async () => {
  const original = campaign();
  const person = original.civic.cabinet.hacienda;
  const hidden = await apply(original, 'society.secret-create', { person, knowledge: 'hidden' });
  const [id] = Object.keys(hidden.confidentialFacts!);
  assert.equal(knownConfidentialFacts(hidden, person).length, 0);
  const known = await apply(hidden, 'society.secret-review', { fact: id, action: 'learn' });
  assert.equal(knownConfidentialFacts(known, person)[0].id, id);
  const publicState = await apply(known, 'society.secret-review', { fact: id, action: 'publish' });
  assert.equal(publicState.confidentialFacts![id].publicOn, original.currentDate);
  assert.ok(publicState.newsFeed.some(article => article.headline.includes('información reservada')));
});

test('Treasury preparation and new issuance reconcile treasury, flows, principal and obligations', async () => {
  const state = campaign();
  const zero = await apply(state, 'finance.cash', { cash: '0' });
  assert.equal(zero.nations[state.playerNationId].treasury, 0);
  assert.equal(zero.finance!.current.cash, 0);
  assert.equal(zero.finance!.current.opening + zero.finance!.current.receipts - zero.finance!.current.payments, 0);
  assert.deepEqual(zero.finance!.debts, state.finance!.debts);
  const issued = await apply(zero, 'finance.debt', { operation: 'emisión', creditor: 'nacional', amount: '1' });
  assert.equal(issued.finance!.current.cash, 1);
  assert.equal(issued.finance!.current.debt, principal(issued.finance!.debts));
  assert.deepEqual(issued.finance!.pending, zero.finance!.pending);
});

test('a regional incident publishes its actual impact and enables the normal emergency mandate', async () => {
  const region = 'ES-ANDALUCIA';
  const initial = campaign();
  const incident = await apply(initial, 'interior.emergency', { region });
  assert.equal(incident.interior?.incident?.regionId, region);
  assert.ok(incident.interior!.incident!.disruption > 0);
  assert.ok(incident.newsFeed.some(row => row.id === incident.interior!.incident!.id
    && row.references?.some(reference => reference.id === region)));
  assert.equal((await execute(incident, 'interior.emergency', { region })).status, 'unavailable');
  const coordinated = await apply(incident, 'interior.emergency', { action: 'declarar' });
  assert.equal(activeEmergency(coordinated)?.incidentId, incident.interior!.incident!.id);
  const extended = extendEmergency(coordinated);
  const extension = extended.newsFeed.find(item => item.id.startsWith('interior-prorroga-'));
  assert.equal(extension?.date, coordinated.currentDate);
  assert.ok(extension?.summary.includes(formatSpanishDateLong(activeEmergency(extended)!.endsOn)));
  assert.equal(extendEmergency(extended), extended);
  const tightened = await apply(coordinated, 'economy.supply', { resource: 'gas', coverage: '0' });
  assert.equal(tightened.territorialEconomy!.resources!.conditions.imports.gas, 0);
  assert.equal(initial.territorialEconomy!.resources!.conditions.imports.gas, undefined);
});

test('delivery runs real construction, consumes inputs and posts the work once', async () => {
  const original = campaign();
  const state = proposeConstruction(original, { kind: 'fotovoltaica', capacity: 50, regionId: 'ES-ANDALUCIA', location: { lon: -5.7, lat: 37.4 } });
  const project = state.construction!.projects[0];
  const final = await apply(state, 'works.project', { project: project.id });
  const delivered = final.construction!.projects.find(row => row.id === project.id)!;
  assert.equal(delivered.status, 'finalizado');
  assert.equal(delivered.months, project.months);
  assert.deepEqual(delivered.workers, project.workers);
  assert.ok(delivered.fronts?.every(row => row.progress === 1));
  assert.ok(Math.abs(delivered.cost - delivered.spent) < 1e-8);
  assert.ok(delivered.settlement?.used.inputs.aridos);
  const resources = final.territorialEconomy!.resources!;
  assert.equal(resolveResourceProfile(resources)!.facilities[project.id].capacity, 50);
  const booked = [...final.finance!.entries, ...final.finance!.archive]
    .filter(row => row.kind === 'gasto' && row.item === 'Obras' && row.ref === project.id);
  assert.ok(Math.abs(booked.reduce((sum, row) => sum + row.amount, 0) - delivered.spent) < 1e-8);
  assert.equal(advanceConstructionMonth(final), final);
  assert.equal((await execute(final, 'works.project', { project: project.id })).status, 'unavailable');
});

function fastTo(state: GameState, target: string, stop = target) {
  while (state.currentDate < stop) {
    const tick = advanceFastForwardTick(state, target, 'month');
    assert.ok(!tick.shouldPause);
    state = tick.nextState;
  }
  return state;
}

test('batch advance matches the full ordinary campaign and cancellation keeps the last processed step', async () => {
  const state = campaign();
  const target = nextClosure(state.currentDate);
  const result = await advanceDebugCalendar({ state }, target);
  assert.equal(result.status, 'done', result.message);
  const ordinary = fastTo(state, target);
  assert.deepEqual(result.state, ordinary);
  const continuous = advanceRealTimeMinutes(state, daysBetween(state.currentDate, target) * 1440);
  assert.deepEqual(result.state, continuous.nextState);

  const cancel = new AbortController();
  const canceled = await advanceDebugCalendar({ state }, target, { signal: cancel.signal, progress: progress => {
    if (progress.elapsed >= 3) cancel.abort();
  } });
  assert.equal(canceled.status, 'done', canceled.message);
  assert.match(canceled.message, /cancelado/);
  assert.ok(canceled.state.currentDate > state.currentDate && canceled.state.currentDate < target);
  assert.deepEqual(canceled.state, fastTo(state, target, canceled.state.currentDate));
});

test('advancing over a parliamentary event pauses at the pending vote', async () => {
  const filed = proposeBill(campaign(), 'iva', 22);
  const bill = filed.civic.bills[0];
  assert.ok(bill);
  for (const resultWanted of ['si', 'no']) {
    const staged = await apply(filed, 'politics.vote', { bill: bill.id, result: resultWanted });
    const proposal = staged.civic.bills[0];
    const forecast = billOutlook(staged, proposal, proposal.pledges).result;
    assert.equal(forecast.yes > forecast.no, resultWanted === 'si');
    const result = await advanceDebugCalendar({ state: staged }, addDays(bill.voteDate, 20));
    assert.equal(result.status, 'done', result.message);
    assert.equal(result.state.currentDate, bill.voteDate);
    assert.equal(result.state.civic.plenary.queue[0], bill.id);
    assert.equal(result.state.civic.plenary.result, null);
    const voted = castPlenaryVote(result.state, bill.id);
    assert.equal(voted.civic.history.find(row => row.id === bill.id)?.status, resultWanted === 'si' ? 'aprobada' : 'rechazada');
  }
});

test('diagnosis and timings isolate the campaign including its seed and serialized form', async () => {
  const state = campaign();
  const before = serializeCampaign(state);
  const snapshot = campaignDiagnostics({ state });
  assert.equal(snapshot.find(row => row.title === 'Semilla de campaña')?.value, state.civic.seed);
  assert.ok(snapshot.some(row => row.title === 'Guardado serializado'));
  const readings = await measureCalendar({ state });
  assert.ok(readings.some(row => row.title === 'Paso con cierre mensual' && String(row.value).endsWith(' ms')));
  assert.equal(serializeCampaign(state), before);
  assert.equal(Object.keys(state).some(key => /debug/i.test(key)), false);
});

test('the calendar tool blocks on each critical notice until it is acknowledged', async () => {
  const staged = await apply(campaign(), 'society.critical', { region: 'ES-ANDALUCIA' });
  const target = addDays(staged.currentDate, 2);
  assert.match((await advanceDebugCalendar({ state: staged }, target)).message, /acontecimiento crítico pendiente/);
  const first = pendingCriticalNotice(staged)!;
  const after = acknowledgeCriticalNotice(staged, first.id);
  assert.match((await advanceDebugCalendar({ state: after }, target)).message, /aviso judicial/);
  const second = pendingCriticalNotice(after)!;
  const result = await advanceDebugCalendar({ state: acknowledgeCriticalNotice(after, second.id) }, target);
  assert.equal(result.status, 'done');
  if (result.status === 'done') assert.equal(result.state.currentDate, target);
});

test('the simulation and persistence never import Debug', () => {
  for (const directory of ['../game/', '../utils/']) {
    const root = fileURLToPath(new URL(directory, import.meta.url));
    for (const relative of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
      if (!/\.[cm]?[jt]sx?$/.test(relative)) continue;
      assert.doesNotMatch(readFileSync(join(root, relative), 'utf8'), /['"][^'"]*[/\\]debug[/\\]/, relative);
    }
  }
});
