import assert from 'node:assert/strict';
import test from 'node:test';
import { addMonths } from '../calendar';
import { advanceEconomyAndConstruction } from '../construction';
import { newsReferenceDestination } from '../navigation';
import { advancePrivateMessages, deletePrivateMessage } from '../privateMessages';
import { createInitialGameState } from '../worldData';
import { foreignAdviceDispatch, foreignAdviceReference, foreignRecommendations } from './advice';

const initial = createInitialGameState('playing', 42);
const first = advanceEconomyAndConstruction({ ...initial, dayCount: 31, currentDate: addMonths(initial.currentDate, 1) });

test('el titular cambia de competencia sin cambiar los datos, las oportunidades ni sus destinos', () => {
  const withCompetence = (competence: number) => ({ ...first, civic: { ...first.civic,
    contacts: first.civic.contacts.map(person => person.id === first.civic.cabinet.exteriores ? { ...person, competence } : person),
  } });
  const low = withCompetence(1), high = withCompetence(100);
  const advice = foreignRecommendations(low, Infinity);
  assert.deepEqual(advice, foreignRecommendations(high, Infinity));
  const products = advice.filter(item => item.action.kind === 'product');
  assert.ok(products.some(item => item.action.kind === 'product' && item.action.direction === 'importacion'));
  assert.ok(products.some(item => item.action.kind === 'product' && item.action.direction === 'exportacion'));
  for (const item of advice) assert.ok(newsReferenceDestination(first, foreignAdviceReference(item)), item.title);
  assert.deepEqual(foreignAdviceDispatch(low)?.references, foreignAdviceDispatch(high)?.references);
});

test('una oportunidad avisada no reaparece en la bandeja al borrarla o caducar el mensaje', () => {
  const sent = advancePrivateMessages(first);
  const firstAdvice = sent.civic.messages.find(message => message.topic === 'consejo-exteriores')!;
  assert.ok(firstAdvice?.references?.length);
  let state = deletePrivateMessage(sent, firstAdvice.id);
  assert.equal(advancePrivateMessages(state).civic.messages.filter(message => message.topic === 'consejo-exteriores').length, 1);
  const seen = new Set([firstAdvice.title]);
  // Hold the market fixed while advancing its observation date so routine repeats are detectable.
  for (let month = 1; month <= 8; month++) {
    const date = addMonths(first.currentDate, month);
    state = advancePrivateMessages({ ...state, currentDate: date, dayCount: 31 + 30 * month,
      civic: { ...state.civic, messages: [] },
      exchange: { ...state.exchange!, history: { ...state.exchange!.history, monthly: [{ ...state.exchange!.history.monthly.at(-1)!, date }] } },
    });
    const message = state.civic.messages.find(item => item.topic === 'consejo-exteriores');
    if (!message) continue;
    assert.ok(!seen.has(message.title), message.title);
    seen.add(message.title);
  }
  assert.equal(foreignAdviceDispatch(state), undefined);
});
