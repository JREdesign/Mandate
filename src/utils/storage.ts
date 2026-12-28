import { normalizeSavedStatistics } from '../game/retention';
import { synchronizeManagement } from '../game/management/model';
import { startInterior } from '../game/interior/model';
import { startForeignService } from '../game/diplomacy/service';
import { startJustice } from '../game/justice/model';
import { withJusticeContacts } from '../game/characters';
import { startFinance } from '../game/finance/ledger';
import { startPersonalFinances } from '../game/personalFinances';
import { initializeWellbeing } from '../game/wellbeing/propertyBenefits';
import { startExchange } from '../game/exchange/world';
import { GameState } from '../game/types';
import { gzipSync, gunzipSync, strFromU8, strToU8 } from 'fflate';
import { cancelSelfAppointments, normalizeMeetingAgenda } from '../game/appointments';
import { normalizeAgendaNotes } from '../game/agendaNotes';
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
import { initialTerritorialEconomy, LOCKED_PLAYABLE_NATION_ID, TERRITORIAL_ECONOMY_PROFILES } from '../game/worldData';
import { migrateCivicState } from '../game/civicMigration';
import { initializeConstitution } from '../game/constitution/profiles';
import { initializeEnterprises } from '../game/enterprises/initialize';
import { validProvisions } from '../game/constitution/model';
import { applyElectionGovernment, endGovernmentTerm, reconcileElectionCalendar } from '../game/constitution/transitions';
import { FOREIGN_LEADERS_REFERENCE_DATE, withForeignLeaders } from '../game/foreignLeaders';
import { getNationContinentId } from '../game/geography';
import { latestEconomy, projectEconomy, unemploymentRate } from '../game/economy/accounts';
import { hasMaterialPolicy, validTerritorialEconomy } from '../game/economy/model';
import { policyMagnitude } from '../game/policies';
import { createResourceEconomy, reconcileResourceFacilities, resolveResourceProfile, resourceOpinionSignals, resourceProfileForNation } from '../game/resources/model';

const STORAGE_KEY = 'mandate_campaign_v1';
const GZIP_PREFIX = 'mandate-gzip-1:';
const COMPRESSION_THRESHOLD = 1_900_000;
const LEGACY_SAVE_SUFFIXES = ['_save_v5', '_save_v3', '_campaign_v2', '_campaign_v1'];
const LEGACY_CAMPAIGN_DATES: Partial<Record<string, string>> = {
  'multipolar-2026': '2026-01-01',
  'energy-shock-2026': '2026-07-01',
  'quantum-2030': '2030-01-01',
};

export function serializeCampaign(state: GameState) {
  const json = JSON.stringify(state);
  if (json.length < COMPRESSION_THRESHOLD) return json;
  const compressed = gzipSync(strToU8(json), { level: 1, mtime: 0 });
  const chunks: string[] = [];
  for (let offset = 0; offset < compressed.length; offset += 8192) {
    chunks.push(String.fromCharCode(...compressed.subarray(offset, offset + 8192)));
  }
  return GZIP_PREFIX + btoa(chunks.join(''));
}

export function deserializeCampaign(raw: string): GameState {
  if (!raw.startsWith(GZIP_PREFIX)) return JSON.parse(raw) as GameState;
  const binary = atob(raw.slice(GZIP_PREFIX.length));
  return JSON.parse(strFromU8(gunzipSync(Uint8Array.from(binary, byte => byte.charCodeAt(0))))) as GameState;
}

function readCampaign(storage: Storage, key: string): GameState | null {
  const raw = storage.getItem(key);
  if (!raw) return null;
  try {
    const state = deserializeCampaign(raw);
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
    if (state && Object.hasOwn(LEGACY_CAMPAIGN_DATES, state.scenarioId)) {
      saves.push({ key, state, versionOrder });
    }
  }
  return saves.sort((a, b) => a.versionOrder - b.versionOrder || b.state.currentDate.localeCompare(a.state.currentDate));
}

export type CampaignSaveResult = 'saved' | 'quota' | 'unavailable' | 'failed';

export function saveCampaign(state: GameState): CampaignSaveResult {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'unavailable';
    window.localStorage.setItem(STORAGE_KEY, serializeCampaign(state));
    return 'saved';
  } catch (error) {
    if (error instanceof DOMException) {
      if (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED') return 'quota';
      if (error.name === 'SecurityError') return 'unavailable';
    }
    return 'failed';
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
    parsed.agendaNotes = normalizeAgendaNotes(parsed.agendaNotes);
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
    if (!parsed.politics || !Array.isArray(parsed.politics.parties) || parsed.politics.parties.length === 0) {
      parsed.politics = createInitialPoliticalState(parsed.currentDate);
    } else {
      parsed.politics.brokenPactIds ??= [];
      parsed.politics.censure ??= null;
      parsed.politics.parties = parsed.politics.parties.map((p) => ({
        ...p,
        isIncumbent: typeof p.isIncumbent === 'boolean' ? p.isIncumbent : p.id === INCUMBENT_RULING_PARTY_ID,
      }));
    }
    parsed.civic = migrateCivicState(parsed);
    parsed.civic.nationId = parsed.playerNationId;
    const nation = parsed.nations[parsed.playerNationId];
    const physical = resourceProfileForNation(nation.id);
    if (parsed.territorialEconomy !== undefined) {
      const profile = TERRITORIAL_ECONOMY_PROFILES[nation.id];
      if (physical && parsed.territorialEconomy?.resources) {
        const resources = parsed.territorialEconomy.resources;
        const campaignProfile = resolveResourceProfile(resources);
        if (campaignProfile && resources.reserves) {
          for (const id of ['recurso-valdeflorez', 'recurso-caliza-morata']) {
            const reserve = campaignProfile.deposits[id]?.reserve;
            if (reserve?.kind === 'estimated') resources.reserves[id] ??= reserve.amount;
          }
          parsed.territorialEconomy.resources = reconcileResourceFacilities(resources, campaignProfile);
        }
      }
      if (!profile || !validTerritorialEconomy(parsed.territorialEconomy, nation.id, parsed.currentDate, profile.seeds.map(seed => seed.id))) {
        console.warn('La partida guardada contiene datos económicos incompatibles.');
        return null;
      }
    } else {
      const economy = initialTerritorialEconomy(nation, parsed.currentDate, parsed.civic.seed);
      if (economy) {
        for (const [id, text] of Object.entries(parsed.civic.enacted)) {
          if (hasMaterialPolicy(id)) economy.appliedPolicies[id] =
            policyMagnitude(text) * (parsed.civic.policyExecution[id]?.progress ?? 1);
        }
        parsed.territorialEconomy = economy;
      }
    }
    if (parsed.territorialEconomy) {
      const economy = parsed.territorialEconomy;
      if (!economy.resources && physical) {
        economy.resources = createResourceEconomy(physical, economy.regions, parsed.currentDate, nation.technology, parsed.civic.seed, latestEconomy(economy).national.realGdp);
      }
      const projected = projectEconomy(nation, parsed.territorialEconomy);
      parsed.nations[nation.id] = projected;
      parsed.civic.performance = { ...parsed.civic.performance, gdpGrowth: projected.gdpGrowth,
        unemployment: unemploymentRate(latestEconomy(economy).national), ...resourceOpinionSignals(economy.resources) };
    }
    if (!parsed.civic.contacts.some(person => person.foreignOffice)) {
      const snapshotDate = LEGACY_CAMPAIGN_DATES[parsed.scenarioId] ?? FOREIGN_LEADERS_REFERENCE_DATE;
      parsed.civic = withForeignLeaders({
        ...parsed.civic,
        contacts: parsed.civic.contacts.map(person => person.postId === 'personalidad-jefatura-francia'
          ? { ...person, postId: null, retiredOn: parsed.currentDate, role: 'Ficha de escenario anterior' } : person),
      }, snapshotDate, parsed.nations);
    }
    if (!parsed.leader || typeof parsed.leader.popularity !== 'number' || !parsed.leader.partyAcronym) {
      const rulingParty =
        parsed.politics.parties.find((p) => p.id === parsed.politics.rulingPartyId) ??
        parsed.politics.parties[0];
      parsed.leader = buildLeaderFromParty(rulingParty, parsed.politics.playerRole);
    }
    if (!parsed.constitution) {
      Object.assign(parsed, initializeConstitution(parsed));
    } else if (!validProvisions(parsed.constitution.provisions)
      || !Array.isArray(parsed.constitution.pending) || !Array.isArray(parsed.constitution.history)
      || !Array.isArray(parsed.constitution.governmentTerms) || !Array.isArray(parsed.constitution.pastHeadsOfState)
      || !isValidIsoDate(parsed.constitution.changedOn)) {
      console.warn('La partida guardada contiene datos constitucionales incompatibles.');
      return null;
    }
    const oldPolitics = parsed.politics as GameState['politics'] & { pendingInvestiture?: boolean };
    if (Object.hasOwn(oldPolitics, 'pendingInvestiture')) {
      const { pendingInvestiture, ...politics } = oldPolitics;
      parsed.politics = politics;
      if (pendingInvestiture && politics.lastCensureDate === parsed.currentDate) {
        Object.assign(parsed, endGovernmentTerm(parsed));
      } else if (pendingInvestiture && politics.lastElection.date === parsed.currentDate) {
        Object.assign(parsed, applyElectionGovernment(parsed));
      }
      Object.assign(parsed, reconcileElectionCalendar(parsed, true));
    }
    if (!Array.isArray(parsed.newsFeed) || parsed.newsFeed.length === 0) {
      parsed.newsFeed = createOpeningNewsEvents(
        parsed.currentDate,
        parsed.civic,
        parsed.nations, parsed.playerNationId
      );
    }
    if (typeof parsed.unreadNewsCount !== 'number' || parsed.unreadNewsCount < 0) {
      parsed.unreadNewsCount = 0;
    }
    parsed.stoppedEarlyForEvent = Boolean(parsed.stoppedEarlyForEvent);
    const normalized = startJustice(startInterior(startFinance(startExchange(initializeEnterprises(cancelSelfAppointments(parsed))))));
    normalized.civic = withJusticeContacts(normalized.civic, normalized.playerNationId);
    normalizeSavedStatistics(normalized);
    const restored = normalizeMeetingAgenda(synchronizeManagement(initializeWellbeing(startPersonalFinances(startForeignService(normalized)))));
    if (legacy) {
      try {
        storage.setItem(STORAGE_KEY, serializeCampaign(restored));
        storage.removeItem(legacy.key);
      } catch {
        // A full or restricted store leaves the original campaign available.
      }
    }
    return restored;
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
