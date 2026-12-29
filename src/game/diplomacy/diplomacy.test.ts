import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { acceptMessageInvitation, beginAppointment } from '../appointments';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction, evaluateConstruction, proposeConstruction } from '../construction';
import { applyIncident } from '../exchange/events';
import { tradeValue } from '../exchange/trade';
import { foreignExecutive } from '../foreignLeaders';
import { holdMeeting } from '../meetings';
import { meetingTurns } from '../meetingSession';
import { newsReferenceDestination } from '../navigation';
import { answerProposal, editProposal, negotiationFor, proposalContext } from '../proposals';
import { evaluateProposalLaw } from '../proposals/law';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { contractBenchmark, internationalProblem, referenceContractVolume, type InternationalTerms } from './agreements';
import { foreignInitiatives } from './initiative';
import { ALLIANCE_COLOR, activeAgreement, alliedTreaty, bilateralRelation, changeBilateralRelation, relationPresentation } from './relations';
import { internationalAgreements, particularInternationalAgreements } from './scenario';
import { activeForeignEnvoys, assignForeignMission, authorizedEnvoys, missionCountries, operationalPosts, recruitForeignEnvoy, setForeignDirective, setForeignFunding } from './service';
import { renewInternationalObligations, signInternational, terminateInternational } from './treaties';

const algeria = '012';
const france = '250';
const head = (state: GameState, country: string) => foreignExecutive(state.civic, country)!.person;
const opening = (seed = 42) => createInitialGameState('playing', seed);
const reload = (state: GameState) => deserializeCampaign(serializeCampaign(state))!;
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a)), `${a} ≠ ${b}`);
function close(state: GameState, count = 1) {
  for (let i = 0; i < count; i++) state = advanceEconomyAndConstruction({ ...state, currentDate: addMonths(state.currentDate, 1) });
  return state;
}

function sign(state: GameState, term: InternationalTerms, id: string) {
  const result = signInternational(state, head(state, term.partner), term, id);
  assert.notEqual(result.state, state);
  const agreement = result.state.exchange!.agreements.find(row => row.id === result.reference?.id);
  assert.ok(agreement);
  return { state: result.state, agreement };
}

function gasContract(state: GameState, scale = .42): Extract<InternationalTerms, { act: 'suministro' }> {
  return { kind: 'international', partner: algeria, act: 'suministro', product: 'gas',
    delivery: { direction: 'importacion', quantity: referenceContractVolume(state, algeria, 'gas', 'importacion') * scale,
      price: { mode: 'fijo', usd: contractBenchmark(state, 'gas', 'importacion') * .92 }, months: 12, startsIn: 1 } };
}

test('la escala y el azul proceden de una relación bilateral y de un tratado vigente', () => {
  const initial = opening();
  const inherited = internationalAgreements(initial).filter(deal => deal.inherited);
  assert.equal(inherited.length, 31);
  assert.ok(alliedTreaty(initial, france)?.inherited);
  assert.equal(alliedTreaty(initial, '040'), undefined);
  const deteriorated = changeBilateralRelation(initial, france, -200, 'Prueba de deterioro');
  assert.equal(bilateralRelation(deteriorated, france), 1);
  assert.equal(relationPresentation(deteriorated, france)?.color, ALLIANCE_COLOR);
  const cordial = changeBilateralRelation(deteriorated, algeria, 200, 'Prueba de acercamiento');
  assert.equal(bilateralRelation(cordial, algeria), 100);
  assert.notEqual(relationPresentation(cordial, algeria)?.color, ALLIANCE_COLOR);
  assert.equal(relationPresentation(cordial, cordial.playerNationId), undefined);
  assert.deepEqual(newsReferenceDestination(initial, { kind: 'ministry-tab', id: 'exteriores/diplomacia/012' }), {
    window: { menu: 'ministerios', id: 'exteriores' }, ministryFocus: { ministryId: 'exteriores', tab: 'diplomacia', foreignCountry: algeria },
  });
  assert.ok(newsReferenceDestination(initial, { kind: 'trade-agreement', id: inherited[0].id }));
  assert.deepEqual(relationPresentation(reload(cordial), france), relationPresentation(cordial, france));
});

test('el registro de acuerdos particulares separa la pertenencia atlántica de los acuerdos firmados', () => {
  const initial = opening();
  assert.equal(particularInternationalAgreements(initial).length, 0);
  const bilateral = sign(changeBilateralRelation(initial, algeria, 31, 'Acercamiento previo'),
    { kind: 'international', partner: algeria, act: 'alianza', months: 36 }, 'alianza-bilateral');
  const permit = sign(bilateral.state, { kind: 'international', partner: france, act: 'representacion', months: 36 }, 'permiso-bilateral');
  const state = reload(close(permit.state));
  assert.deepEqual(particularInternationalAgreements(state).map(deal => deal.id), [bilateral.agreement.id, permit.agreement.id]);
  assert.equal(alliedTreaty(state, algeria)?.id, bilateral.agreement.id);
  assert.equal(relationPresentation(state, france)?.color, ALLIANCE_COLOR);
  assert.equal(internationalAgreements(state).filter(deal => deal.inherited).length, 31);
});

test('un tratado firmado conserva su país y firmantes al cambiar el titular y su denuncia respeta el resto de acuerdos', () => {
  const initial = close(opening());
  const ally: InternationalTerms = { kind: 'international', partner: algeria, act: 'alianza', months: 60 };
  assert.match(internationalProblem(initial, head(initial, algeria), ally)!, /72/);
  const cordial = changeBilateralRelation(initial, algeria, 29, 'Acercamiento previo');
  const deal = sign(cordial, ally, 'diplomacia-prueba');
  const signed = sign(deal.state, gasContract(deal.state), 'suministro-prueba');
  const former = head(signed.state, algeria);
  const replacement = { ...former, id: 'relevo-externo', name: 'Nuevo titular' };
  const transition = { ...signed.state, civic: { ...signed.state.civic,
    contacts: [...signed.state.civic.contacts.map(row => row.id === former.id ? { ...row, retiredOn: signed.state.currentDate } : row), replacement] } };
  assert.equal(alliedTreaty(transition, algeria)?.signedBy?.foreign, former.id);
  assert.match(internationalProblem(transition, former, gasContract(transition))!, /autoridad/);
  const denounced = terminateInternational(transition, deal.agreement.id, 'unilateral');
  assert.equal(alliedTreaty(denounced, algeria), undefined);
  assert.ok(denounced.exchange!.agreements.find(row => row.id === signed.agreement.id && !row.cancelled));
  assert.ok(denounced.newsFeed.some(event => event.id === `news-repercusion-${deal.agreement.id}/terminacion`));
  assert.equal(terminateInternational(denounced, deal.agreement.id, 'unilateral'), denounced);
  const legacy = alliedTreaty(denounced, france)!;
  assert.equal(terminateInternational(denounced, legacy.id, 'unilateral'), denounced);
});

test('los contratos de suministro comparten capacidad y liquidan las cantidades físicas una sola vez', () => {
  const initial = close(opening());
  const term = gasContract(initial, 2.5);
  const first = sign(initial, term, 'suministro-1');
  const second = sign(first.state, term, 'suministro-2');
  const ready = close(second.state);
  assert.equal(ready.exchange!.agreements.find(row => row.id === first.agreement.id)!.deliveries, undefined);
  const delivered = close(ready);
  const product = delivered.exchange!.products.find(row => row.id === 'gas')!;
  const fromAlgeria = product.partners.find(row => row.partner === algeria)!;
  const [a, b] = [first, second].map(deal => delivered.exchange!.agreements.find(row => row.id === deal.agreement.id)!.deliveries!.at(-1)!);
  assert.ok(a.quantity > 0 && b.quantity <= a.quantity && a.quantity + b.quantity <= fromAlgeria.bought! + .00001);
  assert.ok(a.reason || b.reason);
  assert.ok(term.delivery.price.mode === 'fijo');
  near(a.valueUSD, term.delivery.price.usd * a.quantity);
  near(product.partners.reduce((sum, route) => sum + route.imports, 0), tradeValue(product, 'imports'));
  assert.ok(delivered.finance?.monthly.at(-1)?.ministries.exteriores);
  assert.ok(!Object.keys(delivered.finance!.monthly.at(-1)!.lines).some(key => /suministro-1|suministro-2/.test(key)));
  const disrupted = applyIncident(ready, 'interrupcion', algeria)!;
  const after = close(disrupted.state);
  const short = after.exchange!.agreements.find(row => row.id === first.agreement.id)!.deliveries!.at(-1)!;
  assert.ok(short.quantity <= a.quantity);
  assert.ok(short.reason);
  assert.deepEqual(reload(delivered).exchange!.agreements, delivered.exchange!.agreements);
});

test('el editor D-185 puede contraproponer cantidades o precios y el acuerdo ocupa un solo tramo D-217', () => {
  const initial = close(opening());
  const term = gasContract(initial, 2.25);
  const executive = head(initial, algeria);
  const active = (seed: number) => beginAppointment({ ...initial, minutesOfDay: 960, civic: { ...initial.civic, seed },
    agenda: [...initial.agenda, { id: 'prueba-exterior', kind: 'reunion', status: 'pending', date: initial.currentDate,
      pauseOnReach: true, title: 'Reunión de prueba', meeting: { personId: executive.id, slot: 'tarde', visibility: 'discreta', duration: 60 } }] }, 'prueba-exterior');
  let accepted: GameState | undefined;
  for (let seed = 0; seed < 180 && !accepted; seed++) {
    const begun = holdMeeting(active(seed), executive.id, 'vinculo-bilateral');
    const draft = editProposal(begun, executive.id, { offered: [], requested: [term] });
    const result = answerProposal(draft, executive.id, 'send');
    const row = negotiationFor(proposalContext(result, executive.id)!);
    if (row.response?.status !== 'contraoferta' || !row.terms.requested.some(item => item.kind === 'international' && item.act === 'suministro')) continue;
    assert.notDeepEqual(row.terms, row.counter?.previous);
    accepted = answerProposal(result, executive.id, 'accept');
  }
  assert.ok(accepted);
  assert.ok(accepted.exchange?.agreements.some(deal => deal.contract));
  const turns = meetingTurns(accepted.agenda.find(event => event.id === 'prueba-exterior'));
  assert.deepEqual(turns.map(turn => turn.cost), [12, 18, 0]);
  assert.ok(evaluateProposalLaw({ offered: [{ kind: 'money', amountUSD: 100_000 }], requested: [term] })?.bribe);
  assert.match(internationalProblem(initial, head(initial, france), { kind: 'international', partner: france, act: 'comercial', months: 36 })!, /mercado único/i);
});

test('el comercio agregado liquida el contrato en su unidad monetaria y respeta el marco empresarial', () => {
  const state = close(opening(137));
  const good = state.exchange!.products.find(product => product.goods && product.partners.some(row => row.partner === france && row.imports > .02))!;
  const quantity = referenceContractVolume(state, france, good.id, 'importacion') * .2;
  const term = { kind: 'international', partner: france, act: 'suministro', product: good.id,
    delivery: { direction: 'importacion', quantity, price: { mode: 'fijo', usd: .94 }, months: 18 } } as const;
  const signed = sign(state, term, 'agregado');
  const later = close(signed.state, 2);
  const receipt = later.exchange!.agreements.find(deal => deal.id === signed.agreement.id)!.deliveries!.at(-1)!;
  const product = later.exchange!.products.find(row => row.id === good.id)!;
  assert.ok(receipt.quantity > 0 && receipt.quantity <= product.goods!.imported * 1_000 + .00001);
  assert.equal(product.unit, undefined);
  near(receipt.valueUSD, receipt.quantity * 1e6 * .94);
  const restricted = { ...state, constitution: { ...state.constitution,
    provisions: { ...state.constitution.provisions, 'libertad-empresa': 'prohibida' as const } } };
  assert.match(internationalProblem(restricted, head(restricted, france), term)!, /entre empresas/);
});

test('revisar un tratado bilateral conserva la alianza y mantiene el vínculo con sus condiciones originales', () => {
  const cordial = changeBilateralRelation(close(opening()), algeria, 30, 'Acercamiento previo');
  const term = { kind: 'international', partner: algeria, act: 'alianza', months: 36 } as const;
  const old = sign(cordial, term, 'alianza-original');
  const update = sign(old.state, { ...term, months: 60, replaces: old.agreement.id }, 'alianza-revisada');
  assert.equal(alliedTreaty(update.state, algeria)?.id, update.agreement.id);
  assert.equal(update.agreement.replaces, old.agreement.id);
  assert.equal(update.state.exchange!.agreements.find(deal => deal.id === old.agreement.id)?.termination, 'renovacion');
  assert.notEqual(update.agreement.end, old.agreement.end);
});

test('las plazas, la capacitación, los fondos y el destino limitan el servicio exterior', () => {
  const initial = opening();
  const office = initial.exterior!;
  const envoy = activeForeignEnvoys(initial)[0];
  assert.equal(activeForeignEnvoys(initial).length, 3);
  let larger = initial;
  for (const id of office.candidates) larger = recruitForeignEnvoy(larger, id);
  assert.equal(activeForeignEnvoys(larger).length, authorizedEnvoys(larger));
  assert.equal(larger.exterior!.workforce.trained, office.workforce.trained);
  const prepared = assignForeignMission(setForeignDirective(initial, 'vecindad'), envoy.id, 'acercamiento', { country: algeria }, 6);
  const faster = setForeignFunding(prepared, 'formacion', 18);
  const unfunded = setForeignFunding(prepared, 'formacion', 1);
  const trained = close(faster, 11);
  const constrained = close(unfunded, 11);
  assert.ok(trained.exterior!.workforce.trained > constrained.exterior!.workforce.trained);
  assert.ok(trained.exterior!.workforce.training.length);
  assert.ok(trained.exterior!.missions[0].impact > 5);
  const wide = assignForeignMission(initial, envoy.id, 'acercamiento', { continent: 'africa' }, 6);
  assert.ok(missionCountries(wide, wide.exterior!.missions[0].target).length > 20);
  assert.ok(close(prepared).exterior!.missions[0].impact > close(wide).exterior!.missions[0].impact || close(wide).exterior!.missions[0].impact < 2);
  assert.ok(operationalPosts(close(setForeignFunding(initial, 'representacion', 1), 12), france) < operationalPosts(initial, france));
  assert.deepEqual(reload(trained).exterior, trained.exterior);
});

test('una obra exterior financiada entrega capacidad consular y la ampliación mantiene una sola embajada', () => {
  const initial = close(opening());
  const permit = { kind: 'international', partner: algeria, act: 'representacion', months: 36 } as const;
  const proposal = { foreignCountry: algeria, facility: 'consulado', action: 'construir', units: 1 } as const;
  assert.match(evaluateConstruction(initial, proposal).error!, /autorización/);
  const authorized = sign(initial, permit, 'representacion-prueba').state;
  const started = proposeConstruction(authorized, proposal);
  const project = started.construction!.projects.find(project => project.ministry === 'exteriores')!;
  assert.ok(project);
  assert.equal(proposeConstruction(started, proposal), started);
  const done = close(started, 15);
  const finished = done.construction!.projects.find(row => row.id === project.id)!;
  assert.equal(finished.status, 'finalizado');
  assert.ok(finished.spent > 0 && finished.spent <= project.cost + 1e-6);
  assert.deepEqual(finished.settlement?.used.inputs, { aridos: 0, derivados: 0, cobre: 0 });
  const existing = done.exterior!.posts[algeria];
  assert.equal(existing.consulates, authorized.exterior!.posts[algeria].consulates + 1);
  const expanded = close(proposeConstruction(done, { ...proposal, facility: 'embajada', action: 'ampliar' }), 20);
  assert.equal(expanded.exterior!.posts[algeria].embassy, existing.embassy + 1);
  assert.equal(expanded.exterior!.posts[algeria].consulates, existing.consulates);
});

test('una dificultad real abre una invitación privada y se puede renegociar el contrato antes del vencimiento', () => {
  const initial = close(opening());
  const old = sign(initial, gasContract(initial, 2), 'acuerdo-original');
  const partial = close(old.state, 2);
  const offered = foreignInitiatives(partial);
  const invite = offered.civic.messages.find(message => message.invitation?.proposalId && message.senderId === head(offered, algeria).id);
  assert.ok(invite);
  assert.equal(foreignInitiatives(offered), offered);
  const joined = acceptMessageInvitation(offered, invite.id);
  const appointment = joined.agenda.find(row => row.id === invite.invitation!.proposalId)!;
  assert.equal(appointment.status, 'pending');
  assert.ok(appointment.meeting?.foreignOffer);
  const inMeeting = beginAppointment({ ...joined, currentDate: appointment.date, minutesOfDay: appointment.meeting.slot === 'manana' ? 600 : 960 }, appointment.id);
  const agreementState = answerProposal(inMeeting, appointment.meeting.personId, 'accept');
  const revised = agreementState.exchange?.agreements.find(deal => deal.replaces === old.agreement.id)!;
  assert.ok(revised);
  const effective = renewInternationalObligations({ ...agreementState, currentDate: revised.effective });
  assert.equal(effective.exchange!.agreements.find(deal => deal.id === old.agreement.id)?.termination, 'renovacion');
  assert.ok(activeAgreement(revised, effective.currentDate));
});
