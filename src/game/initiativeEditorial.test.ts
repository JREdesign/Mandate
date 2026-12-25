import test from 'node:test';
import assert from 'node:assert/strict';
import { addMonths } from './calendar';
import { advanceEconomyAndConstruction } from './construction';
import {
  buildInitiativeTimeline,
  classifyInitiativeFacts,
  extractRevisionComparisons,
  formatMagnitude,
  initiativeStatusLabel,
  isBoundedPercentageFact,
  resolveInitiativePerson,
  resolveInitiativeResolution,
  resolveInstitutionMeta,
  resolvePreliminaryEstimate,
} from './initiativeEditorial';
import {
  activeInitiative,
  advanceInitiatives,
  hideTerminalInitiative,
  terminalInitiative,
  updateInitiative,
  visibleInitiatives,
} from './initiatives';
import type { Initiative, InitiativeStatus } from './initiativeTypes';
import { testTransportGeography } from './transportTestAtlas';
import { createInitialGameState } from './worldData';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';
import type { GameState } from './types';

const start = () => createInitialGameState('playing', 42);
const geography = testTransportGeography;
const close = (state: GameState) => advanceEconomyAndConstruction({ ...state, currentDate: addMonths(state.currentDate, 1) });

function makeSampleInitiative(overrides: Partial<Initiative> = {}): Initiative {
  return {
    id: 'iniciativa-test-barcelona',
    scopeId: 'transporte',
    situationId: 'transport:puerto-barcelona:saturation',
    kind: 'recomendación',
    objective: { kind: 'transport', id: 'puerto-barcelona', measure: 'saturation', limit: 0.95 },
    title: 'Capacidad y estado de Puerto de Barcelona',
    summary: 'Puerto de Barcelona utiliza el 100 % de su capacidad efectiva y queda demanda sin atender. Conviene estudiar una ampliación.',
    priority: 76,
    persistence: 2,
    facts: [
      { label: 'Utilización', value: 100, unit: '%' },
      { label: 'Demanda anual sin cubrir', value: 75_748_208.8, unit: 't' },
    ],
    references: [
      { kind: 'transport', id: 'puerto-barcelona' },
      { kind: 'issue', id: 'transporte' },
      { kind: 'region', id: 'ES-CATALUNA' },
    ],
    action: { kind: 'evaluate', proposal: { action: 'ampliar', transportId: 'puerto-barcelona' } },
    actor: {
      personId: 'ministro-transporte-1',
      name: 'Julio Santamaría Alonso',
      post: 'Ministro de Transporte',
      ministryId: 'transporte',
      represented: { kind: 'ministry', id: 'transporte' },
    },
    recipient: { kind: 'presidency', nationId: '724' },
    date: '2027-03-01',
    lastReviewed: '2027-03-11',
    tone: 'preocupado',
    status: 'pendiente',
    history: [{ date: '2027-03-01', status: 'pendiente' }],
    lastMessageOn: '2027-03-01',
    communicatedPriority: 76,
    messageId: 'mensaje-test-barcelona',
    ...overrides,
  };
}

test('hideTerminalInitiative hides only terminal initiatives and preserves simulation memory and anti-duplication', () => {
  const geo = geography();
  let state = advanceInitiatives(close(start()), geo);
  const first = state.initiatives!.entries[0];
  assert.ok(first, 'expected at least one real initiative after closing first month');
  assert.equal(activeInitiative(first), true);
  assert.equal(terminalInitiative(first), false);

  // Active initiative must NOT be hideable
  const attemptActive = hideTerminalInitiative(state, first.id);
  assert.equal(attemptActive, state);
  assert.equal(visibleInitiatives(attemptActive).some(e => e.id === first.id), true);

  // Rejecting transitions to terminal; hiding soft-hides without removing from ledger.entries or recent
  const rejected = updateInitiative(state, first.id, 'rechazada');
  const rejectedEntry = rejected.initiatives!.entries.find(e => e.id === first.id)!;
  assert.equal(rejectedEntry.status, 'rechazada');
  assert.equal(terminalInitiative(rejectedEntry), true);

  const unreadBefore = rejected.civic.messages.filter(m => !m.read && !m.deleted).length;
  const hidden = hideTerminalInitiative(rejected, first.id);
  assert.equal(visibleInitiatives(hidden).some(e => e.id === first.id), false);
  const preserved = hidden.initiatives!.entries.find(e => e.id === first.id)!;
  assert.ok(preserved, 'hidden terminal initiative must remain in state.initiatives.entries');
  assert.equal(preserved.hiddenFromInbox, true);
  assert.equal(preserved.status, 'rechazada');
  assert.equal(preserved.closedOn, rejectedEntry.closedOn);
  assert.equal(preserved.reason, rejectedEntry.reason);
  assert.deepEqual(preserved.history, rejectedEntry.history);
  assert.deepEqual(hidden.initiatives!.recent, rejected.initiatives!.recent);
  assert.equal(hidden.civic.messages.filter(m => !m.read && !m.deleted).length, unreadBefore);

  // Advancing next month does NOT regenerate the rejected initiative while within repeatMonths cooldown
  const nextMonth = advanceInitiatives(close(hidden), geo);
  const matching = nextMonth.initiatives!.entries.filter(
    e => e.situationId === first.situationId && e.scopeId === first.scopeId,
  );
  assert.equal(matching.length, 1);
  assert.equal(matching[0].id, first.id);
  assert.equal(matching[0].hiddenFromInbox, true);
});

test('all four terminal statuses can be hidden, while all three active statuses are refused', () => {
  const base = start();
  const activeStatuses: InitiativeStatus[] = ['pendiente', 'en consideración', 'en ejecución'];
  const terminalStatuses: InitiativeStatus[] = ['resuelta', 'rechazada', 'retirada', 'caducada'];

  for (const status of activeStatuses) {
    const entry = makeSampleInitiative({ id: `act-${status}`, status, closedOn: undefined });
    const state: GameState = { ...base, initiatives: { entries: [entry], signals: {}, recent: {}, lastChannel: {} } };
    assert.equal(hideTerminalInitiative(state, entry.id), state);
    assert.equal(visibleInitiatives(state).length, 1);
  }

  for (const status of terminalStatuses) {
    const entry = makeSampleInitiative({ id: `term-${status}`, status, closedOn: '2027-03-11' });
    const state: GameState = { ...base, initiatives: { entries: [entry], signals: {}, recent: {}, lastChannel: {} } };
    const next = hideTerminalInitiative(state, entry.id);
    assert.equal(visibleInitiatives(next).length, 0);
    assert.equal(next.initiatives!.entries[0].hiddenFromInbox, true);
    assert.equal(next.initiatives!.entries[0].status, status);
  }
});

test('hiddenFromInbox persists across campaign serialization and stays compatible with legacy saves lacking the field', () => {
  const base = start();
  const hiddenEntry = makeSampleInitiative({
    id: 'hidden-1',
    status: 'resuelta',
    closedOn: '2027-03-11',
    hiddenFromInbox: true,
  });
  const legacyEntry = makeSampleInitiative({
    id: 'legacy-1',
    status: 'rechazada',
    closedOn: '2027-03-10',
  });
  delete legacyEntry.hiddenFromInbox;

  const state: GameState = {
    ...base,
    initiatives: { entries: [hiddenEntry, legacyEntry], signals: {}, recent: {}, lastChannel: {} },
  };
  const restored = deserializeCampaign(serializeCampaign(state));
  assert.equal(restored.initiatives!.entries.length, 2);
  assert.equal(restored.initiatives!.entries[0].hiddenFromInbox, true);
  assert.equal(restored.initiatives!.entries[1].hiddenFromInbox, undefined);
  const visible = visibleInitiatives(restored);
  assert.deepEqual(visible.map(e => e.id), ['legacy-1']);
});

test('classifyInitiativeFacts builds accurate gauges, compact+exact figures, comparisons, and avoids invalid 0-100 gauges', () => {
  // Puerto de Barcelona style facts
  const port = classifyInitiativeFacts(
    [
      { label: 'Utilización', value: 100, unit: '%' },
      { label: 'Demanda anual sin cubrir', value: 75_748_208.8, unit: 't' },
    ],
    { kind: 'transport', id: 'puerto-barcelona', measure: 'saturation', limit: 0.95 },
  )!;
  assert.equal(port.diagnosisTitle, 'DIAGNÓSTICO DE CAPACIDAD');
  assert.equal(port.gauge?.displayValue, '100%');
  assert.equal(port.gauge?.arcPercent, 100);
  assert.equal(port.gauge?.caption, 'Capacidad agotada');
  assert.equal(port.protagonist?.formatted.main, '75,75 M');
  assert.equal(port.protagonist?.formatted.unitLabel, 'toneladas anuales');
  assert.equal(port.protagonist?.formatted.exact, '75.748.208,8 t');

  // Electricity balance: gauge + comparable MWh bars
  const power = classifyInitiativeFacts(
    [
      { label: 'Demanda eléctrica mensual', value: 21_500_000, unit: 'MWh' },
      { label: 'Potencial eléctrico mensual', value: 18_920_000, unit: 'MWh' },
      { label: 'Déficit eléctrico', value: 12, unit: '%' },
      { label: 'Dependencia energética', value: 71.4, unit: '%' },
    ],
    { kind: 'power', measure: 'deficit', limit: 0.007 },
  )!;
  assert.equal(power.gauge?.label, 'Déficit eléctrico');
  assert.equal(power.secondaryGauge?.label, 'Dependencia energética');
  assert.ok(power.comparison);
  assert.equal(power.comparison.first.label, 'Demanda eléctrica mensual');
  assert.equal(power.comparison.second.label, 'Potencial eléctrico mensual');

  // Unbounded or tax-rate % facts must NOT become 0-100 fill gauges
  assert.equal(isBoundedPercentageFact({ label: 'Tipo general', value: 25, unit: '%' }), false);
  assert.equal(isBoundedPercentageFact({ label: 'Financiación', value: 92, unit: '%' }), false);
  assert.equal(isBoundedPercentageFact({ label: 'Variación del VAB en cuatro meses', value: 4.5, unit: '%' }), false);
  assert.equal(isBoundedPercentageFact({ label: 'Cobertura policial', value: 58, unit: '/100' }), true);

  // Empty facts return undefined (no synthetic diagnosis panel)
  assert.equal(classifyInitiativeFacts([], { kind: 'interior', topicId: 'seguridad' }), undefined);
});

test('resolvePreliminaryEstimate extracts live construction cost and months from engine without inventing data', () => {
  const state = start();
  const portEntry = makeSampleInitiative();
  const estimate = resolvePreliminaryEstimate(state, portEntry);
  assert.ok(estimate);
  assert.equal(estimate.eyebrow, 'AMPLIACIÓN · EVALUACIÓN PRELIMINAR');
  assert.ok(estimate.costMUsd && estimate.costMUsd.main.endsWith(' M'));
  assert.ok(estimate.months && Number(estimate.months.main.replace(/\./g, '')) > 0);
});

test('resolution banner uses actual closedOn date and timeline builds chronological human labels', () => {
  const rejected = makeSampleInitiative({
    status: 'rechazada',
    date: '2027-03-01',
    lastReviewed: '2027-04-01',
    closedOn: '2027-03-11',
    reason: 'La Presidencia rechazó esta recomendación.',
    history: [
      { date: '2027-03-01', status: 'pendiente' },
      { date: '2027-03-11', status: 'en consideración' },
      { date: '2027-03-11', status: 'rechazada' },
    ],
  });

  const resolution = resolveInitiativeResolution(rejected)!;
  assert.equal(resolution.variant, 'rejected');
  assert.equal(resolution.heading, 'Rechazada');
  assert.equal(resolution.date, '2027-03-11', 'must use closedOn, not a later lastReviewed');
  assert.equal(resolution.formattedDate, '11 de marzo de 2027');

  const timeline = buildInitiativeTimeline(rejected);
  assert.equal(timeline.steps.length, 3);
  assert.deepEqual(
    timeline.steps.map(s => s.label),
    ['Propuesta recibida', 'En consideración', 'Rechazada por Presidencia'],
  );
  assert.equal(timeline.steps[0].dateTag, '1 MAR · 2027');
  assert.ok(timeline.rangeLabel?.includes('Del 1 al 11 de marzo de 2027'));

  assert.equal(initiativeStatusLabel('en consideración'), 'En consideración');
  assert.equal(initiativeStatusLabel('pendiente'), 'Pendiente');
  assert.equal(formatMagnitude(2_304, 'M USD').main, '2.304 M');
});

test('resolveInitiativePerson resolves strictly by personId and revision trend extracts real comparable snapshots only', () => {
  const state = start();
  const transportMinisterId = state.civic.cabinet.transporte;
  const minister = state.civic.contacts.find(c => c.id === transportMinisterId)!;
  const resolved = resolveInitiativePerson(state, {
    personId: minister.id,
    name: minister.name,
    post: 'Ministro de Transporte',
    ministryId: 'transporte',
  });
  assert.equal(resolved?.id, minister.id);

  // Non-existent personId must NOT fuzzy-match by name
  const missing = resolveInitiativePerson(state, {
    personId: 'non-existent-id',
    name: minister.name,
    post: 'Ministro de Transporte',
    ministryId: 'transporte',
  });
  assert.equal(missing, undefined);

  const meta = resolveInstitutionMeta(state, {
    personId: minister.id,
    name: minister.name,
    post: 'Ministro de Transporte',
    ministryId: 'transporte',
  }, { kind: 'transport', id: 'puerto-barcelona', measure: 'saturation', limit: 0.95 }, 'recomendación');
  assert.equal(meta.eyebrow, 'MINISTERIO DE TRANSPORTE');
  assert.equal(meta.icon, 'transport');

  const withChanges = makeSampleInitiative({
    date: '2027-03-01',
    facts: [{ label: 'Utilización', value: 94, unit: '%' }],
    changes: [
      {
        ...makeSampleInitiative(),
        date: '2027-06-01',
        facts: [{ label: 'Utilización', value: 100, unit: '%' }],
      },
    ],
  });
  const trends = extractRevisionComparisons(withChanges);
  assert.equal(trends.length, 1);
  assert.equal(trends[0].label, 'Utilización');
  assert.equal(trends[0].points.length, 2);
  assert.equal(trends[0].deltaLabel, '+6 %');
});
