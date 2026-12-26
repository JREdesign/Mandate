import { inboxMessages } from './privateMessages';
import type { GameState, NewsReference, PoliticalContact, PrivateMessage } from './types';

export type InboxTab = 'all' | 'inbox' | 'important' | 'initiatives';

export type InboxResizeEdge = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';

export interface InboxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface InboxViewportBounds {
  width: number;
  height: number;
  topInset?: number;
  bottomInset?: number;
  margin?: number;
}

export interface InboxNoticeSummary {
  unreadCount: number;
  important: boolean;
  featuredMessage?: PrivateMessage;
  person?: PoliticalContact;
}

export type InboxReferenceTagTone = 'country' | 'issue' | 'employment' | 'territory';

export const DEFAULT_INBOX_TAB: InboxTab = 'all';

export const INBOX_TABS: readonly { id: InboxTab; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'inbox', label: 'Bandeja' },
  { id: 'important', label: 'Avisos importantes' },
  { id: 'initiatives', label: 'Iniciativas' },
];

export const INBOX_DEFAULT_WIDTH = 720;
export const INBOX_DEFAULT_HEIGHT = 510;
export const INBOX_MIN_WIDTH = 520;
export const INBOX_MIN_HEIGHT = 340;
export const INBOX_DEFAULT_SPLIT_PCT = 39;
export const INBOX_DIVIDER_WIDTH = 6;
export const INBOX_MIN_LIST_WIDTH = 190;
export const INBOX_MIN_READER_WIDTH = 260;
export const INBOX_VIEWPORT_MARGIN = 12;
export const INBOX_TOP_CLEARANCE = 98;
export const INBOX_BOTTOM_CLEARANCE = 98;

/**
 * Preserves the exact notification priority rule:
 * 1. First unread message with priority === 'importante'
 * 2. Otherwise first unread message in inboxMessages(state)
 * 3. Total count reflects all unread messages in inboxMessages(state)
 */
export function selectInboxNoticeSummary(state: GameState): InboxNoticeSummary {
  const unread = inboxMessages(state).filter(message => !message.read);
  const important = unread.find(message => message.priority === 'importante');
  const featuredMessage = important ?? unread[0];
  const person = featuredMessage
    ? state.civic.contacts.find(contact => contact.id === featuredMessage.senderId)
    : undefined;
  return {
    unreadCount: unread.length,
    important: Boolean(important),
    featuredMessage,
    person,
  };
}

/**
 * Filters existing non-deleted messages for the active tab without duplicating
 * or synthesizing entries. 'all' and 'inbox' share inboxMessages(state);
 * 'important' keeps priority === 'importante'; 'initiatives' renders state.initiatives.
 */
export function filterInboxMessages(state: GameState, tab: InboxTab): PrivateMessage[] {
  if (tab === 'initiatives') return [];
  const all = inboxMessages(state);
  if (tab === 'important') return all.filter(item => item.priority === 'importante');
  return all;
}

export function clampInboxSplit(
  splitPct: number,
  containerWidth: number,
  dividerWidth = INBOX_DIVIDER_WIDTH,
  minimumListWidth = INBOX_MIN_LIST_WIDTH,
  minimumReaderWidth = INBOX_MIN_READER_WIDTH,
): number {
  const availableWidth = Math.max(1, containerWidth - dividerWidth);
  const minimum = Math.min(minimumListWidth, availableWidth / 2);
  const maximum = Math.max(minimum, availableWidth - minimumReaderWidth);
  const requestedWidth = (splitPct / 100) * availableWidth;
  const boundedWidth = Math.max(minimum, Math.min(maximum, requestedWidth));
  return (boundedWidth / availableWidth) * 100;
}

export function calculateInboxSplit(
  pointerX: number,
  containerLeft: number,
  containerWidth: number,
  dividerWidth = INBOX_DIVIDER_WIDTH,
  minimumListWidth = INBOX_MIN_LIST_WIDTH,
  minimumReaderWidth = INBOX_MIN_READER_WIDTH,
): number {
  const availableWidth = Math.max(1, containerWidth - dividerWidth);
  const minimum = Math.min(minimumListWidth, availableWidth / 2);
  const maximum = Math.max(minimum, availableWidth - minimumReaderWidth);
  const requestedWidth = pointerX - containerLeft - dividerWidth / 2;
  const boundedWidth = Math.max(minimum, Math.min(maximum, requestedWidth));
  return (boundedWidth / availableWidth) * 100;
}

export function stepInboxSplit(
  currentPct: number,
  deltaPx: number,
  containerWidth: number,
  dividerWidth = INBOX_DIVIDER_WIDTH,
  minimumListWidth = INBOX_MIN_LIST_WIDTH,
  minimumReaderWidth = INBOX_MIN_READER_WIDTH,
): number {
  const availableWidth = Math.max(1, containerWidth - dividerWidth);
  const nextPct = currentPct + (deltaPx / availableWidth) * 100;
  return clampInboxSplit(nextPct, containerWidth, dividerWidth, minimumListWidth, minimumReaderWidth);
}

export function inboxSplitLimits(
  containerWidth: number,
  dividerWidth = INBOX_DIVIDER_WIDTH,
  minimumListWidth = INBOX_MIN_LIST_WIDTH,
  minimumReaderWidth = INBOX_MIN_READER_WIDTH,
): { minPct: number; maxPct: number } {
  const availableWidth = Math.max(1, containerWidth - dividerWidth);
  const minimum = Math.min(minimumListWidth, availableWidth / 2);
  const maximum = Math.max(minimum, availableWidth - minimumReaderWidth);
  return {
    minPct: (minimum / availableWidth) * 100,
    maxPct: (maximum / availableWidth) * 100,
  };
}

export function defaultInboxRect(viewport: InboxViewportBounds): InboxRect {
  const margin = viewport.margin ?? INBOX_VIEWPORT_MARGIN;
  const topInset = viewport.topInset ?? INBOX_TOP_CLEARANCE;
  const bottomInset = viewport.bottomInset ?? INBOX_BOTTOM_CLEARANCE;
  return clampInboxRect(
    {
      left: 20,
      top: topInset + 32,
      width: INBOX_DEFAULT_WIDTH,
      height: INBOX_DEFAULT_HEIGHT,
    },
    { width: viewport.width, height: viewport.height, topInset, bottomInset, margin },
  );
}

export function clampInboxRect(rect: InboxRect, viewport: InboxViewportBounds): InboxRect {
  const margin = viewport.margin ?? INBOX_VIEWPORT_MARGIN;
  const topInset = viewport.topInset ?? INBOX_TOP_CLEARANCE;
  const bottomInset = viewport.bottomInset ?? INBOX_BOTTOM_CLEARANCE;

  const maxWidth = Math.max(320, viewport.width - margin * 2);
  const maxHeight = Math.max(260, viewport.height - topInset - bottomInset);
  const minWidth = Math.min(INBOX_MIN_WIDTH, maxWidth);
  const minHeight = Math.min(INBOX_MIN_HEIGHT, maxHeight);

  const width = Math.round(Math.max(minWidth, Math.min(maxWidth, rect.width)));
  const height = Math.round(Math.max(minHeight, Math.min(maxHeight, rect.height)));
  const left = Math.round(Math.max(margin, Math.min(rect.left, viewport.width - width - margin)));
  const top = Math.round(Math.max(topInset, Math.min(rect.top, viewport.height - height - bottomInset)));

  return { left, top, width, height };
}

export function resizeInboxRect(
  start: InboxRect,
  edge: InboxResizeEdge,
  deltaX: number,
  deltaY: number,
  viewport: InboxViewportBounds,
): InboxRect {
  const margin = viewport.margin ?? INBOX_VIEWPORT_MARGIN;
  const topInset = viewport.topInset ?? INBOX_TOP_CLEARANCE;
  const bottomInset = viewport.bottomInset ?? INBOX_BOTTOM_CLEARANCE;

  const maxWidth = Math.max(320, viewport.width - margin * 2);
  const maxHeight = Math.max(260, viewport.height - topInset - bottomInset);
  const minWidth = Math.min(INBOX_MIN_WIDTH, maxWidth);
  const minHeight = Math.min(INBOX_MIN_HEIGHT, maxHeight);

  let left = start.left;
  let top = start.top;
  let width = start.width;
  let height = start.height;

  const right = start.left + start.width;
  const bottom = start.top + start.height;

  if (edge.includes('e')) {
    const maxRightWidth = Math.max(minWidth, viewport.width - margin - start.left);
    width = Math.max(minWidth, Math.min(maxRightWidth, start.width + deltaX));
  }

  if (edge.includes('w')) {
    const minLeft = margin;
    const maxLeft = right - minWidth;
    const nextLeft = Math.max(minLeft, Math.min(maxLeft, start.left + deltaX));
    left = nextLeft;
    width = right - nextLeft;
  }

  if (edge.includes('s')) {
    const maxBottomHeight = Math.max(minHeight, viewport.height - bottomInset - start.top);
    height = Math.max(minHeight, Math.min(maxBottomHeight, start.height + deltaY));
  }

  if (edge.includes('n')) {
    const minTop = topInset;
    const maxTop = bottom - minHeight;
    const nextTop = Math.max(minTop, Math.min(maxTop, start.top + deltaY));
    top = nextTop;
    height = bottom - nextTop;
  }

  return clampInboxRect({ left, top, width, height }, { width: viewport.width, height: viewport.height, topInset, bottomInset, margin });
}

/**
 * Purely categorical soft tint for contextual reference chips inside PrivateInbox.
 * Never encodes favorable/unfavorable semantic judgment (D-205).
 */
export function referenceTagTone(reference: NewsReference): InboxReferenceTagTone {
  switch (reference.kind) {
    case 'nation':
    case 'party':
    case 'ministry':
    case 'ministry-budget':
    case 'ministry-tab':
    case 'nation-subject':
    case 'constitutional-article':
    case 'constitutional-reform':
    case 'commitments':
    case 'commitment':
    case 'treasury-section':
    case 'treasury-creditor':
    case 'treasury-spending':
    case 'trade-agreement':
    case 'news-article':
    case 'agenda-event':
    case 'interior-incident':
      return 'country';
    case 'issue':
    case 'law':
    case 'legislative-file':
    case 'judicial-case':
      return 'issue';
    case 'person':
    case 'organization':
    case 'company':
    case 'economic-activity':
    case 'region-employment':
      return 'employment';
    case 'region':
    case 'city':
    case 'territorial-service':
    case 'resource':
    case 'facility':
    case 'deposit':
    case 'transport':
    case 'project':
      return 'territory';
  }
}
