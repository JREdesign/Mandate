import { GameState } from '../game/types';
import { isValidIsoDate } from '../game/calendar';
import {
  buildLeaderFromParty,
  createInitialPoliticalState,
  INCUMBENT_RULING_PARTY_ID,
} from '../game/politics';
import {
  createOpeningNewsEvents,
  MINUTES_PER_DAY,
  START_MINUTES_OF_DAY,
} from '../game/simulation';
import { LOCKED_PLAYABLE_NATION_ID, SCENARIOS } from '../game/worldData';
import { migrateCivicState } from '../game/civicMigration';
import { withForeignLeaders } from '../game/foreignLeaders';
import { getNationContinentId } from '../game/geography';

const STORAGE_KEY = 'mandate_campaign_v1';
const LEGACY_SAVE_SUFFIXES = ['_save_v5', '_save_v3', '_campaign_v2', '_campaign_v1'];

function readCampaign(storage: Storage, key: string): GameState | null {
  const raw = storage.getItem(key);
  if (!raw) return null;
  try {
    const state = JSON.parse(raw) as GameState;
    if (
      state?.playerNationId === LOCKED_PLAYABLE_NATION_ID &&
      state.nations?.[LOCKED_PLAYABLE_NATION_ID] &&
      typeof state.currentDate === 'string' &&
      isValidIsoDate(state.currentDate)
    ) return state;
  } catch {
    // Ignore unreadable saves.
  }
  return null;
}

function legacyCampaigns(storage: Storage) {
  const saves: Array<{ key: string; state: GameState; versionOrder: number }> = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key || key === STORAGE_KEY) continue;
    const versionOrder = LEGACY_SAVE_SUFFIXES.findIndex(suffix => key.endsWith(suffix));
    if (versionOrder === -1) continue;
    const state = readCampaign(storage, key);
    if (state && SCENARIOS.some(scenario => scenario.id === state.scenarioId)) {
      saves.push({ key, state, versionOrder });
    }
  }
  return saves.sort((a, b) => a.versionOrder - b.versionOrder || b.state.currentDate.localeCompare(a.state.currentDate));
}

export function saveCampaign(state: GameState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadCampaign(): GameState | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const storage = window.localStorage;
    const current = readCampaign(storage, STORAGE_KEY);
    const legacy = current ? undefined : legacyCampaigns(storage)[0];
    const parsed = current ?? legacy?.state;
    if (!parsed) return null;
    if (!parsed.regionControllers || typeof parsed.regionControllers !== 'object') {
      parsed.regionControllers = {};
    }
    for (const [id, nation] of Object.entries(parsed.nations)) {
      nation.continentId = getNationContinentId(id);
    }
    if (!Array.isArray(parsed.agenda)) {
      parsed.agenda = [];
    }
    if (!Array.isArray(parsed.dueEventsToday)) {
      parsed.dueEventsToday = [];
    }
    if (typeof parsed.dayCount !== 'number' || parsed.dayCount < 1) {
      parsed.dayCount = 1;
    }
    if (
      typeof parsed.minutesOfDay !== 'number' ||
      !Number.isFinite(parsed.minutesOfDay) ||
      parsed.minutesOfDay < 0 ||
      parsed.minutesOfDay >= MINUTES_PER_DAY
    ) {
      parsed.minutesOfDay = START_MINUTES_OF_DAY;
    }
    const sc = SCENARIOS.find((s) => s.id === parsed.scenarioId) ?? SCENARIOS[0];
    if (!parsed.politics || !Array.isArray(parsed.politics.parties) || parsed.politics.parties.length === 0) {
      parsed.politics = createInitialPoliticalState(
        parsed.currentDate,
        INCUMBENT_RULING_PARTY_ID,
        'gobierno',
        sc
      );
    } else {
      parsed.politics.brokenPactIds ??= [];
      parsed.politics.censure ??= null;
      parsed.politics.parties = parsed.politics.parties.map((p) => ({
        ...p,
        isIncumbent: typeof p.isIncumbent === 'boolean' ? p.isIncumbent : p.id === INCUMBENT_RULING_PARTY_ID,
      }));
    }
    parsed.civic = migrateCivicState(parsed);
    if (!parsed.civic.contacts.some(person => person.foreignOffice)) {
      parsed.civic = withForeignLeaders({
        ...parsed.civic,
        contacts: parsed.civic.contacts.map(person => person.postId === 'personalidad-jefatura-francia'
          ? { ...person, postId: null, retiredOn: parsed.currentDate, role: 'Ficha de escenario anterior' } : person),
      }, sc.startDate, parsed.nations);
    }
    if (!parsed.leader || typeof parsed.leader.popularity !== 'number' || !parsed.leader.partyAcronym) {
      const rulingParty =
        parsed.politics.parties.find((p) => p.id === parsed.politics.rulingPartyId) ??
        parsed.politics.parties[0];
      parsed.leader = buildLeaderFromParty(rulingParty, sc, parsed.politics.playerRole);
    }
    if (!Array.isArray(parsed.newsFeed) || parsed.newsFeed.length === 0) {
      parsed.newsFeed = createOpeningNewsEvents(
        parsed.currentDate,
        parsed.civic,
        parsed.nations
      );
    }
    if (typeof parsed.unreadNewsCount !== 'number' || parsed.unreadNewsCount < 0) {
      parsed.unreadNewsCount = 0;
    }
    parsed.stoppedEarlyForEvent = Boolean(parsed.stoppedEarlyForEvent);
    if (legacy) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        storage.removeItem(legacy.key);
      } catch {
        // A full or restricted store leaves the original campaign available.
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearCampaign(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const storage = window.localStorage;
    for (const { key } of legacyCampaigns(storage)) storage.removeItem(key);
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
