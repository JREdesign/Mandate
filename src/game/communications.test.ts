import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';
import { acceptMessageInvitation } from './appointments';
import { addDays, addMonths } from './calendar';
import { createCommitment, settleCommitments } from './commitments';
import { advanceEconomyAndConstruction } from './construction';
import { marketSignals } from './exchange/signals';
import { fiscalSignalsForActors } from './finance/signals';
import { formatMagnitude, isBoundedPercentageFact } from './initiativeEditorial';
import { initiativeReading } from './initiativeReferences';
import { ministryInitiativeIssuers } from './initiatives';
import { issueContactInitiative, ordinaryInitiativeUnavailable, topicsForContact } from './interlocution';
import { justiceConcerns } from './justice/observations';
import { proposeBill, withdrawParliamentaryMatter } from './legislation';
import { newsReferenceDestination, referenceUnavailableReason } from './navigation';
import { linkEntityText, newsReferenceLabel } from './news';
import { advancePrivateMessages } from './privateMessages';
import type { GameState, NewsReference, PrivateMessage } from './types';
import { createInitialGameState } from './worldData';

const start = () => createInitialGameState('playing', 42);

test('Gabinete conserva el intervalo y el texto de un informe legado al guardar con el formato nuevo', () => {
  const initial = start();
  const quiet: GameState = { ...initial, dayCount: 4, currentDate: addDays(initial.currentDate, 4), agenda: [], newsFeed: [] };
  const first = advancePrivateMessages(quiet).civic.messages.find(message => message.topic === 'gabinete')!;
  assert.ok(first.briefing?.facts?.some(fact => fact.label === 'Popularidad' && fact.value === initial.leader.popularity));
  const { comparison } = first.briefing!;
  assert.ok(comparison);
  const legacy: PrivateMessage = { ...first, briefing: undefined,
    body: ['La prioridad ciudadana es «Vivienda (política)» (preocupación 68/100, satisfacción 48/100).',
      'La popularidad está en 54 %.', comparison.otherLines].filter(Boolean).join('\n') };
  const later = (days: number, message: PrivateMessage): GameState => ({
    ...quiet, currentDate: addDays(quiet.currentDate, days), dayCount: quiet.dayCount + days,
    civic: { ...quiet.civic, messages: [message] },
  });
  for (const message of [legacy, first]) {
    const saved = deserializeCampaign(serializeCampaign(later(14, message)));
    const stillQuiet = advancePrivateMessages(saved).civic.messages.filter(row => row.topic === 'gabinete');
    assert.equal(stillQuiet.length, 1);
    assert.equal(stillQuiet[0].body, message.body);
    const resumed = advancePrivateMessages(later(21, message)).civic.messages.filter(row => row.topic === 'gabinete');
    assert.equal(resumed.length, 2);
    assert.equal(resumed[1].body, message.body);
  }
});

test('una consulta sobre una ley enlaza el expediente exacto antes y después del cierre y permite registrar la cita', () => {
  const filed = proposeBill(start(), 'iva', 18);
  const bill = filed.civic.bills[0];
  const [dialogue] = filed.civic.contacts.flatMap(person => {
    const topic = topicsForContact(filed, person).find(row => row.billId === bill.id && !ordinaryInitiativeUnavailable(filed, person, row));
    return topic ? [{ person, topic }] : [];
  });
  assert.ok(dialogue);
  const heard = issueContactInitiative(filed, dialogue.person, dialogue.topic, 'reunion', true);
  const message = heard.civic.messages[0];
  assert.equal(message.senderId, dialogue.person.id);
  const reference = message.references?.find(row => row.kind === 'legislative-file')!;
  assert.deepEqual(reference, { kind: 'legislative-file', id: bill.id });
  assert.deepEqual(newsReferenceDestination(heard, reference),
    { legislativeFile: { kind: 'bill', lawId: 'iva', billId: bill.id, archived: false } });
  assert.equal(linkEntityText(heard, newsReferenceLabel(heard, reference)!, message.references!)[0].reference, reference);
  const withMeeting = acceptMessageInvitation(heard, message.id);
  const appointment = withMeeting.civic.messages[0].invitation?.appointmentId;
  assert.ok(appointment);
  assert.ok(newsReferenceDestination(withMeeting, { kind: 'agenda-event', id: appointment })?.hasOwnProperty('agendaEvent'));
  const archived = withdrawParliamentaryMatter(withMeeting, bill.id);
  assert.deepEqual(newsReferenceDestination(archived, reference),
    { legislativeFile: { kind: 'bill', lawId: 'iva', billId: bill.id, archived: true } });
  assert.equal(archived.civic.messages[0].body, message.body);
});

test('el aviso agrupado de acuerdos referencia cada compromiso legítimo y preserva su condición', () => {
  const filed = proposeBill(start(), 'iva', 18);
  const bill = filed.civic.bills[0];
  const deputy = filed.civic.contacts.find(person => person.postId === 'parlamentario-psoe')!;
  const topic = topicsForContact(filed, deputy).find(row => row.billId === bill.id)!;
  const row = { ...createCommitment(filed, deputy, topic, 'discreta', 'aceptado'), deadline: addDays(filed.currentDate, 7) };
  const seeded = { ...filed, civic: { ...filed.civic, interlocution: { contacts: {}, commitments: [row] } } };
  const notified = settleCommitments(seeded);
  const [message] = notified.civic.messages;
  const ref = message.references![0];
  assert.equal(message.topic, 'compromisos');
  assert.deepEqual(ref, { kind: 'commitment', id: row.id });
  assert.deepEqual(newsReferenceDestination(notified, ref),
    { window: { menu: 'estado', id: 'presidencia' }, focusId: 'compromisos/' + row.id });
  const saved = deserializeCampaign(serializeCampaign(notified));
  assert.deepEqual(saved.civic.interlocution?.commitments[0].condition, row.condition);
  const otherPresident = { ...notified, constitution: { ...notified.constitution, playerPersonId: deputy.id } };
  assert.equal(newsReferenceDestination(otherPresident, ref), undefined);
});

test('Hacienda, Comercio y Justicia mantienen la observación y resuelven destinos de consulta y actuación distintos', () => {
  const initial = start();
  const closed = advanceEconomyAndConstruction({ ...initial, currentDate: addMonths(initial.currentDate, 1) });
  const finance = { ...closed.finance!, current: { ...closed.finance!.current, arrears: .123 } };
  const state = { ...closed, finance };
  const liquidity = fiscalSignalsForActors(state).find(row => row.situationId === 'hacienda/hacienda/liquidez')!;
  assert.ok(liquidity);
  const minister = ministryInitiativeIssuers(state, 'hacienda')[0].actor;
  const cash = initiativeReading(liquidity, minister);
  assert.deepEqual(cash.action, { kind: 'reference', reference: { kind: 'treasury-section', id: 'debt-calendar' } });
  assert.equal(liquidity.action.kind === 'reference' && liquidity.action.reference.id, 'hacienda');
  assert.equal(liquidity.facts[0].value, .123 + finance.current.overdue);
  assert.match(liquidity.facts[0].explanation!, /atrasados/);

  const market = state.exchange!;
  const products = market.products.map(p => p.id !== 'gas' ? p : { ...p, dependence: .97, concentration: .99, shortage: .7 });
  const tradeState = { ...state, exchange: { ...market, products } };
  const supply = marketSignals(tradeState, false)[0];
  const trade = initiativeReading(supply, ministryInitiativeIssuers(tradeState, 'exteriores')[0].actor);
  assert.equal(trade.action.kind, 'reference');
  if (trade.action.kind !== 'reference') throw new Error('Falta el producto del aviso');
  assert.match(trade.action.reference.id, /^economia:comercio:/);
  assert.deepEqual(newsReferenceDestination(tradeState, trade.action.reference),
    { window: { menu: 'indicadores', id: 'estado-nacion' }, focusId: trade.action.reference.id });
  const unsupported: NewsReference[] = [
    { kind: 'nation-subject', id: 'desconocido' }, { kind: 'nation-subject', id: 'sociedad:justicia' },
    { kind: 'nation-subject', id: 'economia:comercio:inexistente' }, { kind: 'ministry-tab', id: 'hacienda/construccion' },
    { kind: 'ministry-budget', id: 'justicia/tribunales/extra' },
  ];
  assert.ok(unsupported.every(ref => !newsReferenceDestination(tradeState, ref)));

  const justice = state.justice!;
  const pressed = { ...state, justice: { ...justice, monthly: justice.monthly.map((cut, index) =>
    index === justice.monthly.length - 1 ? { ...cut, days: 250, pending: cut.pending * 1.2 } : cut) } };
  const concern = justiceConcerns(pressed).find(row => row.id === 'justicia-carga')!;
  assert.equal(concern.facts.find(fact => fact.unit === 'días')?.value, 250);
  const target: NewsReference = { kind: 'ministry-budget', id: 'justicia/tribunales' };
  const opposition = { ...pressed, politics: { ...pressed.politics, playerRole: 'oposicion' as const } };
  assert.deepEqual(newsReferenceDestination(opposition, target),
    { window: { menu: 'ministerios', id: 'justicia' }, ministryFocus: { ministryId: 'justicia', tab: 'presupuestos', budgetArea: 'tribunales' } });
  assert.match(referenceUnavailableReason(opposition, target)!, /consultar.*Gobierno/);
  assert.match(referenceUnavailableReason(opposition, { kind: 'law', id: 'iva' })!, /consultar.*Gobierno/);
});

test('el formato distingue pesos, tasas, índices y unidades monetarias pequeñas', () => {
  assert.equal(formatMagnitude(.001, 'mil M USD').main, '1 M');
  assert.equal(formatMagnitude(.004, 'M USD').main, '0,004 M');
  assert.equal(formatMagnitude(.004, '%').main, '0,004 %');
  assert.equal(isBoundedPercentageFact({ label: 'Ocupación penitenciaria', value: 97, unit: '%' }), false);
  assert.equal(isBoundedPercentageFact({ label: 'Saturación turística', value: 72, unit: '/100' }), true);
});
