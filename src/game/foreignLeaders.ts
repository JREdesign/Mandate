import { characterFactory } from './characters';
import { EXECUTIVE_STATE_OFFICE, EXECUTIVE_STATE_TITLE, JANUARY_2026, JULY_2026, OTHER_OFFICE_HOLDER } from './foreignLeaderData';
import type { CivicState, ForeignOffice, Nation, PoliticalContact } from './types';

export const FOREIGN_LEADERS_REFERENCE_DATE = '2026-07-01';
const SNAPSHOTS = { '2026-01-01': JANUARY_2026, [FOREIGN_LEADERS_REFERENCE_DATE]: JULY_2026 };
const SHARED_OFFICES: Record<string, string> = { 'Charles III': '826', 'Emmanuel Macron': '250' };
const SCENARIO_AVATAR_COLOR = '#90a4b9';

export function withForeignLeaders(civic: CivicState, date: string, nations: Record<string, Nation>): CivicState {
  const snapshot = SNAPSHOTS[date as keyof typeof SNAPSHOTS];
  if (!snapshot) return civic;
  const officesByName = new Map<string, ForeignOffice[]>();
  for (const [nationId, entries] of Object.entries(snapshot)) {
    if (!nations[nationId]) continue;
    for (const [name, headOfState, headOfGovernment] of entries) {
      const offices = officesByName.get(name) ?? [];
      offices.push({ nationId, headOfState: headOfState ?? undefined, headOfGovernment: headOfGovernment ?? undefined });
      officesByName.set(name, offices);
    }
  }
  const make = characterFactory(civic.seed, new Set(civic.contacts.map(contact => contact.name)));
  const foreign = [...officesByName].map(([name, offices]) => {
    const main = offices.find(office => office.nationId === SHARED_OFFICES[name]) ?? offices[0];
    const id = `dirigente-${name.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L}\d]+/gu, '-').replace(/^-|-$/g, '')}`;
    const role = main.headOfState && main.headOfGovernment
      ? 'Jefatura del Estado y del Gobierno' : (main.headOfGovernment ?? main.headOfState)!;
    return {
      ...make(id, 'personalidad', main.nationId, role, 0, 0, SCENARIO_AVATAR_COLOR, undefined, { fixed: name }),
      nationId: main.nationId, foreignOffice: { asOf: date, offices },
      publicProfile: { categories: ['jefes-estado' as const], interests: ['exteriores' as const, 'energia' as const] },
    };
  });
  return { ...civic, contacts: [...civic.contacts, ...foreign] };
}

export function countryLeaders(civic: CivicState, nationId: string): Array<{ person: PoliticalContact; office: ForeignOffice }> {
  return civic.contacts.flatMap(person => {
    const office = person.foreignOffice?.offices.find(item => item.nationId === nationId);
    return office && person.postId && !person.retiredOn && !person.deceased ? [{ person, office }] : [];
  });
}

type ForeignHolder = ReturnType<typeof countryLeaders>[number];
type ForeignRole = 'headOfState' | 'headOfGovernment';

function executiveAtOffice(nationId: string, holders: readonly ForeignHolder[]) {
  const snapshot = JULY_2026[nationId] ?? JANUARY_2026[nationId];
  const hasGovernment = snapshot?.some(([, , government]) => !!government)
    ?? holders.some(holder => !!holder.office.headOfGovernment);
  const office: ForeignRole = EXECUTIVE_STATE_OFFICE.has(nationId) || !hasGovernment ? 'headOfState' : 'headOfGovernment';
  const requiredTitle = EXECUTIVE_STATE_TITLE[nationId];
  const candidates = holders.filter(holder => holder.office[office] &&
    (!requiredTitle || holder.office[office] === requiredTitle) && holder.person.id !== OTHER_OFFICE_HOLDER[nationId]);
  if (candidates.length !== 1) return;
  const holder = candidates[0];
  return { ...holder, role: holder.office[office]!, asOf: holder.person.foreignOffice!.asOf };
}

export function foreignExecutive(civic: CivicState, nationId: string) {
  return executiveAtOffice(nationId, countryLeaders(civic, nationId));
}

export function foreignExecutiveIds(civic: CivicState) {
  const holdersByNation = new Map<string, ForeignHolder[]>();
  for (const person of civic.contacts) {
    if (!person.postId || person.retiredOn || person.deceased) continue;
    for (const office of person.foreignOffice?.offices ?? []) {
      const holders = holdersByNation.get(office.nationId) ?? [];
      holders.push({ person, office });
      holdersByNation.set(office.nationId, holders);
    }
  }
  const ids = new Set<string>();
  for (const [nationId, holders] of holdersByNation) {
    const executive = executiveAtOffice(nationId, holders);
    if (executive) ids.add(executive.person.id);
  }
  return ids;
}

/** Reassigns a defined public office to an existing personality without changing their identity. */
export function transferForeignOffice(civic: CivicState, nationId: string, role: 'headOfState' | 'headOfGovernment',
  outgoingId: string, incomingId: string, date: string): CivicState {
  const outgoing = civic.contacts.find(person => person.id === outgoingId && person.foreignOffice);
  const incoming = civic.contacts.find(person => person.id === incomingId && !person.deceased && !person.retiredOn);
  const currentOffice = outgoing?.foreignOffice?.offices.find(office => office.nationId === nationId);
  if (!currentOffice?.[role] || !incoming || outgoingId === incomingId || incoming.nationId !== nationId ||
    (incoming.kind !== 'personalidad' && incoming.kind !== 'reserva')) return civic;
  return { ...civic, contacts: civic.contacts.map(person => {
    if (person.id === outgoingId) {
      const offices = person.foreignOffice!.offices.map(office => office.nationId === nationId ? { ...office, [role]: undefined } : office)
        .filter(office => office.headOfState || office.headOfGovernment);
      return { ...person, postId: offices.length ? person.postId : null, role: offices.length ? person.role : 'Anterior titular',
        foreignOffice: { asOf: date, offices } };
    }
    if (person.id !== incomingId) return person;
    const existing = person.foreignOffice?.offices ?? [];
    const office = existing.find(item => item.nationId === nationId);
    const replacement = { ...office, nationId, [role]: currentOffice[role] };
    return { ...person, kind: 'personalidad', postId: person.postId ?? `cargo-${person.id}`,
      role: replacement[role]!, foreignOffice: { asOf: date, offices: [...existing.filter(item => item.nationId !== nationId), replacement] },
      publicProfile: {
        categories: [...new Set([...(person.publicProfile?.categories ?? []), 'jefes-estado' as const])],
        interests: person.publicProfile?.interests ?? ['exteriores'],
      },
    };
  }) };
}
