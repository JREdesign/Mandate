import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from './worldData';
import { deletePrivateMessage, readPrivateMessage } from './privateMessages';
import {
  calculateInboxSplit,
  clampInboxRect,
  clampInboxSplit,
  defaultInboxRect,
  filterInboxMessages,
  INBOX_DEFAULT_HEIGHT,
  INBOX_DEFAULT_SPLIT_PCT,
  INBOX_DEFAULT_WIDTH,
  INBOX_DIVIDER_WIDTH,
  INBOX_MIN_HEIGHT,
  INBOX_MIN_LIST_WIDTH,
  INBOX_MIN_READER_WIDTH,
  INBOX_MIN_WIDTH,
  INBOX_TABS,
  referenceTagTone,
  resizeInboxRect,
  selectInboxNoticeSummary,
  stepInboxSplit,
} from './privateInboxLayout';
import type { GameState, PrivateMessage } from './types';

function makeMessage(overrides: Partial<PrivateMessage> & { id: string }): PrivateMessage {
  return {
    topic: 'test',
    senderId: 'presidencia',
    senderPost: 'Presidencia',
    date: '2027-01-10',
    title: 'Mensaje de prueba',
    body: 'Contenido',
    ...overrides,
  };
}

function withMessages(messages: PrivateMessage[]): GameState {
  const base = createInitialGameState('playing', 42);
  return { ...base, civic: { ...base.civic, messages } };
}

test('INBOX_TABS exposes the approved order starting with Todos', () => {
  assert.deepEqual(
    INBOX_TABS.map(tab => tab.label),
    ['Todos', 'Bandeja', 'Avisos importantes', 'Iniciativas'],
  );
});

test('selectInboxNoticeSummary preserves exact priority: first unread important, else first unread, total count across all unread', () => {
  const base = createInitialGameState('playing', 42);
  const contacts = base.civic.contacts;
  const senderOrdinaryNewest = contacts[0];
  const senderImportantFirst = contacts[1];
  const senderImportantSecond = contacts[2];

  const state = withMessages([
    makeMessage({ id: 'm1', senderId: senderOrdinaryNewest.id, date: '2027-01-15', title: 'Ordinario más reciente' }),
    makeMessage({ id: 'm2', senderId: senderImportantFirst.id, date: '2027-01-12', title: 'Importante primero', priority: 'importante' }),
    makeMessage({ id: 'm3', senderId: senderImportantSecond.id, date: '2027-01-10', title: 'Importante segundo', priority: 'importante' }),
    makeMessage({ id: 'm4', senderId: senderOrdinaryNewest.id, date: '2027-01-09', title: 'Ya leído', read: true }),
    makeMessage({ id: 'm5', senderId: senderImportantSecond.id, date: '2027-01-08', title: 'Borrado', priority: 'importante', deleted: true }),
  ]);

  // First unread important wins over newer ordinary message; count includes all 3 unread
  const initial = selectInboxNoticeSummary(state);
  assert.equal(initial.unreadCount, 3);
  assert.equal(initial.important, true);
  assert.equal(initial.featuredMessage?.id, 'm2');
  assert.equal(initial.person?.id, senderImportantFirst.id);

  // Reading the first important advances to the second unread important
  const afterReadFirst = selectInboxNoticeSummary(readPrivateMessage(state, 'm2'));
  assert.equal(afterReadFirst.unreadCount, 2);
  assert.equal(afterReadFirst.important, true);
  assert.equal(afterReadFirst.featuredMessage?.id, 'm3');
  assert.equal(afterReadFirst.person?.id, senderImportantSecond.id);

  // Deleting the second important falls back to the first unread ordinary message
  const afterDeleteSecond = selectInboxNoticeSummary(deletePrivateMessage(readPrivateMessage(state, 'm2'), 'm3'));
  assert.equal(afterDeleteSecond.unreadCount, 1);
  assert.equal(afterDeleteSecond.important, false);
  assert.equal(afterDeleteSecond.featuredMessage?.id, 'm1');
  assert.equal(afterDeleteSecond.person?.id, senderOrdinaryNewest.id);

  // Institutional sender without matching contact returns person = undefined while keeping count
  const institutional = selectInboxNoticeSummary(withMessages([
    makeMessage({ id: 'm-inst', senderId: 'presidencia', senderPost: 'Presidencia' }),
  ]));
  assert.equal(institutional.unreadCount, 1);
  assert.equal(institutional.person, undefined);
});

test('filterInboxMessages preserves order without duplicating entries and keeps Todos aligned with Bandeja', () => {
  const state = withMessages([
    makeMessage({ id: 'm1', title: 'Primero' }),
    makeMessage({ id: 'm2', title: 'Importante', priority: 'importante' }),
    makeMessage({ id: 'm3', title: 'Borrado', deleted: true }),
    makeMessage({ id: 'm4', title: 'Iniciativa', initiativeId: 'init-1' }),
  ]);

  assert.deepEqual(filterInboxMessages(state, 'all').map(m => m.id), ['m1', 'm2', 'm4']);
  assert.deepEqual(filterInboxMessages(state, 'inbox').map(m => m.id), ['m1', 'm2', 'm4']);
  assert.deepEqual(filterInboxMessages(state, 'important').map(m => m.id), ['m2']);
  assert.deepEqual(filterInboxMessages(state, 'initiatives'), []);
});

test('calculateInboxSplit and stepInboxSplit enforce minimum column widths cleanly', () => {
  const containerWidth = 720;
  const available = containerWidth - INBOX_DIVIDER_WIDTH;

  // Pointer near far left clamps to minimum list width
  const minSplit = calculateInboxSplit(0, 100, containerWidth);
  assert.ok(Math.abs((minSplit / 100) * available - INBOX_MIN_LIST_WIDTH) < 1e-6);

  // Pointer near far right clamps so reader keeps minimum reader width
  const maxSplit = calculateInboxSplit(2000, 100, containerWidth);
  assert.ok(Math.abs((maxSplit / 100) * available - (available - INBOX_MIN_READER_WIDTH)) < 1e-6);

  // Middle pointer maps proportionally
  const midSplit = calculateInboxSplit(100 + 300 + INBOX_DIVIDER_WIDTH / 2, 100, containerWidth);
  assert.ok(Math.abs((midSplit / 100) * available - 300) < 1e-6);

  // Keyboard stepping moves smoothly and respects bounds
  const stepped = stepInboxSplit(INBOX_DEFAULT_SPLIT_PCT, 24, containerWidth);
  assert.ok(stepped > INBOX_DEFAULT_SPLIT_PCT);
  assert.equal(
    clampInboxSplit(10, containerWidth),
    clampInboxSplit(0, containerWidth),
  );
});

test('clampInboxRect and resizeInboxRect fit 1920x1080 and 1366x768 and keep anchored edges fixed', () => {
  const vp1920 = { width: 1920, height: 1080 };
  const vp1366 = { width: 1366, height: 768 };

  const def1920 = defaultInboxRect(vp1920);
  assert.equal(def1920.width, INBOX_DEFAULT_WIDTH);
  assert.equal(def1920.height, INBOX_DEFAULT_HEIGHT);

  const def1366 = defaultInboxRect(vp1366);
  assert.equal(def1366.width, INBOX_DEFAULT_WIDTH);
  assert.equal(def1366.height, INBOX_DEFAULT_HEIGHT);
  assert.ok(def1366.left + def1366.width <= vp1366.width);
  assert.ok(def1366.top + def1366.height <= vp1366.height);

  // Shrinking below minimum clamps cleanly
  const shrunk = resizeInboxRect(def1920, 'se', -600, -600, vp1920);
  assert.equal(shrunk.width, INBOX_MIN_WIDTH);
  assert.equal(shrunk.height, INBOX_MIN_HEIGHT);
  assert.equal(shrunk.left, def1920.left);
  assert.equal(shrunk.top, def1920.top);

  // Resizing from west edge keeps right edge anchored even past minimum width
  const start = { left: 300, top: 150, width: 700, height: 500 };
  const resizedW = resizeInboxRect(start, 'w', 500, 0, vp1920);
  assert.equal(resizedW.width, INBOX_MIN_WIDTH);
  assert.equal(resizedW.left + resizedW.width, start.left + start.width);

  // Resizing from north edge keeps bottom edge anchored even past minimum height
  const resizedN = resizeInboxRect(start, 'n', 0, 500, vp1920);
  assert.equal(resizedN.height, INBOX_MIN_HEIGHT);
  assert.equal(resizedN.top + resizedN.height, start.top + start.height);

  // Clamping a large 1920x1080 window down to 1366x768 keeps it fully inside viewport
  const adapted = clampInboxRect({ left: 1200, top: 600, width: 1400, height: 900 }, vp1366);
  assert.ok(adapted.left >= 12);
  assert.ok(adapted.top >= 72);
  assert.ok(adapted.left + adapted.width <= vp1366.width - 12);
  assert.ok(adapted.top + adapted.height <= vp1366.height - 76);
});

test('referenceTagTone assigns neutral categorical styles to all reference kinds', () => {
  assert.equal(referenceTagTone({ kind: 'nation', id: '724' }), 'country');
  assert.equal(referenceTagTone({ kind: 'issue', id: 'vivienda' }), 'issue');
  assert.equal(referenceTagTone({ kind: 'organization', id: 'trabajo' }), 'employment');
  assert.equal(referenceTagTone({ kind: 'region', id: 'ES-MADRID' }), 'territory');
});
