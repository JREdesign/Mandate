import { assignMinisterialPost, characterFactory, createCivicState, createMinister, initialSocialOpinion, withInteriorRepresentatives, withPublicPersonalities } from './characters';
import { LAW_BY_ID } from './civicData';
import { MINISTRIES, type MinistryId } from './ministries';
import { retiredMinistryPost } from './ministrySections';
import { hashSeed } from './politics';
import { initialIdeology } from './ideology';
import { organizationMemberships } from './affiliations';
import { migrateOffices } from './personnel';
import type { CivicState, GameState, PendingBill, PoliticalContact, PoliticalSystemState } from './types';

type OlderCivic = Partial<Omit<CivicState, 'version' | 'contacts' | 'president'>> & {
  version?: number;
  pending?: PendingBill | null;
  contacts?: Partial<PoliticalContact>[];
  president?: CivicState['president'] & { health?: number; stress?: number; wealth?: number };
};

const LEGACY_PORTFOLIOS = [
  { id: 'finanzas', name: 'Finanzas' },
  { id: 'industria', name: 'Industria' },
  { id: 'defensa', name: 'Defensa' },
  { id: 'social', name: 'Social' },
  { id: 'educacion', name: 'Educación' },
  { id: 'estado', name: 'Estado' },
  { id: 'exteriores', name: 'Exteriores' },
  { id: 'organizaciones', name: 'Org.' },
];

const LEGACY_PORTFOLIO_IDS: Partial<Record<MinistryId, string>> = {
  exteriores: 'organizaciones',
  hacienda: 'finanzas',
  trabajo: 'social',
};

function savedMinisterId(cabinet: CivicState['cabinet'], ministryId: MinistryId): string | undefined {
  const legacyId = LEGACY_PORTFOLIO_IDS[ministryId];
  return cabinet[ministryId] ?? (legacyId ? cabinet[legacyId] : undefined);
}

function upgradeCabinet(civic: CivicState, politics: PoliticalSystemState): CivicState {
  const formerCabinet = civic.cabinet ?? {};
  const savedPeople = new Map(civic.contacts.map(contact => [contact.id, contact]));
  const usedIds = new Set(savedPeople.keys());
  const make = characterFactory(civic.seed, new Set(civic.contacts.map(contact => contact.name)));
  const rulingParty = politics.parties.find(party => party.id === politics.rulingPartyId) ?? politics.parties[0];
  const cabinet: CivicState['cabinet'] = {};
  const ministers = new Map<string, PoliticalContact>();
  let nextPersonNumber = civic.nextPersonNumber;

  for (const ministry of MINISTRIES) {
    const saved = savedPeople.get(savedMinisterId(formerCabinet, ministry.id) ?? '');
    let minister: PoliticalContact;
    if (saved && !ministers.has(saved.id)) {
      minister = assignMinisterialPost(saved, ministry);
    } else {
      let id = `ministro-${ministry.id}`;
      while (usedIds.has(id)) id = `relevo-${nextPersonNumber++}`;
      minister = createMinister(make, ministry, rulingParty?.axis ?? 0, id);
      usedIds.add(id);
    }
    cabinet[ministry.id] = minister.id;
    ministers.set(minister.id, minister);
  }

  const contacts = civic.contacts.map(contact => {
    const minister = ministers.get(contact.id);
    if (minister) return minister;
    if (contact.kind !== 'ministro') return contact;
    return {
      ...contact,
      kind: contact.familyRole ? 'familia' as const : 'reserva' as const,
      postId: null,
      affiliationId: '',
      portfolioId: undefined,
      role: contact.familyRole ?? 'Exmiembro del Gobierno',
    };
  });
  for (const [id, minister] of ministers) {
    if (!savedPeople.has(id)) contacts.push(minister);
  }
  return { ...civic, cabinet, contacts, nextPersonNumber };
}

function migrateOfficesAndLaws(state: GameState): CivicState {
  const old = (state.civic ?? {}) as OlderCivic;
  if (old.version === 4 || old.version === 5) return state.civic;
  if (old.version === 3) return upgradeCabinet(state.civic, state.politics);
  const seed = Number.isFinite(old.seed) ? old.seed! : hashSeed(`${state.scenarioId}/${state.politics.legislatureStartDate}/${state.playerNationId}`);
  const fresh = createCivicState(state.politics, state.nations[state.playerNationId], seed, LEGACY_PORTFOLIOS);
  const contacts = fresh.contacts.map(c => {
    const previous = old.contacts?.find(p => p.id === c.id);
    return previous ? { ...c, ...previous, nameParts: previous.nameParts, modifiers: previous.modifiers ?? [], interactions: previous.interactions ?? [] } : c;
  });
  const enacted = Object.fromEntries(Object.values(old.enacted ?? {}).filter(text => Object.hasOwn(LAW_BY_ID, text.lawId)).map(text => [LAW_BY_ID[text.lawId].policyId, text]));
  const { health, stress, wealth } = old.president ?? {};
  const president = { ...fresh.president, health, stress, wealth };
  const migrated = upgradeCabinet({
    ...fresh, contacts, enacted, president, billNumber: old.billNumber ?? 0,
    attention: { ...fresh.attention, ...old.attention },
    bills: (old.bills ?? (old.pending ? [old.pending] : [])).filter(b => Object.hasOwn(LAW_BY_ID, b.lawId)),
    history: (old.history ?? []).filter(b => Object.hasOwn(LAW_BY_ID, b.lawId)),
  }, state.politics);
  if (old.version !== 2) return migrated;
  const cabinet = { ...migrated.cabinet };
  for (const { id } of MINISTRIES) {
    const savedId = savedMinisterId(old.cabinet ?? {}, id);
    if (savedId && migrated.contacts.some(contact => contact.id === savedId)) cabinet[id] = savedId;
  }
  return migrateOffices({ ...migrated, president: old.president ?? fresh.president, performance: old.performance ?? fresh.performance,
    organizations: old.organizations ?? fresh.organizations, cabinet, dossiers: old.dossiers ?? {} }, state.politics);
}

function retireMinistryPosts(civic: CivicState): CivicState {
  const vacancies = Object.entries(civic.vacantPosts);
  if (civic.version === 5 && !vacancies.some(([id]) => retiredMinistryPost(id))
    && !civic.contacts.some(person => retiredMinistryPost(person.postId))) return civic;
  return { ...civic, version: 5,
    vacantPosts: Object.fromEntries(vacancies.filter(([id]) => !retiredMinistryPost(id))),
    contacts: civic.contacts.map(person => {
      const { postId, role, kind, affiliationId, familyRole } = person;
      if (!postId || !retiredMinistryPost(postId)) return person;
      return { ...person, postId: null, kind: familyRole ? 'familia' : 'reserva', affiliationId: '',
        role: familyRole ?? 'Sin cargo', portfolioId: undefined,
        previousPost: person.previousPost ?? { postId, role, kind, affiliationId } };
    }),
  };
}

export function migrateCivicState(state: GameState): CivicState {
  const saved = migrateOfficesAndLaws(state);
  const ledger = saved.interlocution;
  // The incomplete editor never executed these old generic offers. Do not turn them into agreements.
  let previous = saved;
  if (ledger && 'proposals' in ledger) {
    const { proposals: _prototype, ...interlocution } = ledger;
    previous = { ...saved, interlocution };
  }
  const ready = previous.ideology && previous.messages && previous.nextAppointmentNumber && previous.vacantPosts
    && previous.policyExecution && previous.ideologyModifiers ? previous : {
    ...previous, messages: previous.messages ?? [], nextAppointmentNumber: previous.nextAppointmentNumber ?? 1,
    vacantPosts: previous.vacantPosts ?? {}, policyExecution: previous.policyExecution ?? {}, ideologyModifiers: previous.ideologyModifiers ?? [],
    ideology: previous.ideology ?? initialIdeology(state.politics, state.currentDate),
    contacts: previous.contacts.map(person => ({ ...person, organizationIds: organizationMemberships(person), nationId: person.nationId ?? state.playerNationId })),
  };
  const civic = retireMinistryPosts(ready);
  if (civic.attentionTrend && civic.satisfaction && civic.opinionWeek && civic.pendingRepercussions && civic.recentRepercussions) {
    return withInteriorRepresentatives(withPublicPersonalities(civic), state.playerNationId);
  }
  const initial = initialSocialOpinion(civic.performance, civic.seed);
  const attention = { ...initial.attention, ...civic.attention };
  const satisfaction = { ...initial.satisfaction, ...civic.satisfaction };
  return withInteriorRepresentatives(withPublicPersonalities({
    ...civic, attention, satisfaction, attentionTrend: { ...initial.attentionTrend, ...civic.attentionTrend },
    opinionWeek: civic.opinionWeek ?? { attention, satisfaction },
    pendingRepercussions: civic.pendingRepercussions ?? [],
    recentRepercussions: civic.recentRepercussions ?? [],
  }), state.playerNationId);
}
