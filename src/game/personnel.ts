import { assignMinisterialPost, characterFactory, randomDraw } from './characters';
import { GROUP_BY_ID } from './civicData';
import { MINISTRIES } from './ministries';
import { corruptionIndex } from './integrity';
import type { CivicState, GameState, PoliticalContact, PoliticalSystemState } from './types';

function successor(civic: CivicState, politics: PoliticalSystemState, post: PoliticalContact): PoliticalContact {
  const group = post.kind === 'social' ? GROUP_BY_ID[post.affiliationId] : undefined;
  const party = politics.parties.find(p => p.id === (post.kind === 'parlamentario' ? post.affiliationId : politics.rulingPartyId));
  const axis = group?.axis ?? party?.axis ?? 0;
  const create = characterFactory(civic.seed, new Set(civic.contacts.map(c => c.name)));
  const person = create(`relevo-${civic.nextPersonNumber}`, post.kind, post.affiliationId, post.role, axis, group?.socialAxis ?? axis, group?.color ?? party?.color ?? post.tieColor);
  return { ...person, age: 30 + randomDraw(civic.seed, person.id + '/edad', 31), postId: post.postId, portfolioId: post.kind === 'ministro' ? post.portfolioId : undefined };
}

function fillVacancy(civic: CivicState, politics: PoliticalSystemState, post: PoliticalContact): CivicState {
  if (!post.postId || post.kind === 'familia' || post.kind === 'reserva') return civic;
  const person = successor(civic, politics, post);
  return { ...civic, nextPersonNumber: civic.nextPersonNumber + 1, contacts: [...civic.contacts, person],
    cabinet: person.portfolioId ? { ...civic.cabinet, [person.portfolioId]: person.id } : civic.cabinet };
}

function releasePledges(civic: CivicState, personId: string): CivicState {
  return { ...civic, bills: civic.bills.map(b => b.pledges.includes(personId) ? { ...b, pledges: b.pledges.filter(id => id !== personId) } : b) };
}

export function appointMinister(civic: CivicState, politics: PoliticalSystemState, personId: string, portfolio: string, dismissalExpiry: string): CivicState {
  const person = civic.contacts.find(c => c.id === personId);
  const ministry = MINISTRIES.find(m => m.id === portfolio);
  if (!person || !ministry || civic.cabinet[portfolio] === personId) return civic;
  const formerId = civic.cabinet[portfolio];
  const formerTitle = `Extitular de ${ministry.name}`;
  let next = fillVacancy(releasePledges(civic, personId), politics, person);
  next = releasePledges(next, formerId);
  return {
    ...next, cabinet: { ...next.cabinet, [portfolio]: personId },
    contacts: next.contacts.map(c => {
      if (c.id === personId) return assignMinisterialPost(c, ministry);
      if (c.id !== formerId) return c;
      return { ...c, kind: c.familyRole ? 'familia' : 'reserva', postId: null, affiliationId: '', portfolioId: undefined, role: c.familyRole ?? formerTitle,
        modifiers: [...c.modifiers.filter(m => m.id !== 'cese'), { id: 'cese', label: 'Cesado del ministerio', value: -18, expiresOn: dismissalExpiry }] };
    }),
  };
}

export function leaveOffice(civic: CivicState, politics: PoliticalSystemState, personId: string, deceased = false): CivicState {
  const person = civic.contacts.find(c => c.id === personId);
  if (!person) return civic;
  const next = fillVacancy(releasePledges(civic, personId), politics, person);
  const dossiers = { ...next.dossiers };
  if (person.familyRole && !deceased) return { ...next, contacts: next.contacts.map(c => c.id === personId ?
    { ...c, kind: 'familia', postId: null, portfolioId: undefined, affiliationId: '', role: person.familyRole! } : c) };
  delete dossiers[personId];
  return { ...next, contacts: next.contacts.filter(c => c.id !== personId), dossiers };
}

/** Reconstruct unique office holders in saves made when a person could occupy two posts. */
export function migrateOffices(civic: CivicState, politics: PoliticalSystemState): CivicState {
  let next = civic;
  for (const [portfolio, id] of Object.entries(civic.cabinet)) {
    const person = next.contacts.find(c => c.id === id);
    if (!person || person.postId === `ministro-${portfolio}`) continue;
    const old = next.contacts.find(c => c.postId === `ministro-${portfolio}`);
    next = { ...next, cabinet: { ...next.cabinet, [portfolio]: old?.id ?? '' } };
    next = appointMinister(next, politics, id, portfolio, '');
    if (old) next = { ...next, contacts: next.contacts.map(c => c.id === old.id ? { ...c, modifiers: old.modifiers } : c) };
  }
  return next;
}

export function advancePersonnel(state: GameState): { civic: CivicState; reports: string[] } {
  if (!state.currentDate.endsWith('-01')) return { civic: state.civic, reports: [] };
  const month = Number(state.currentDate.slice(5, 7));
  let civic = { ...state.civic, contacts: state.civic.contacts.map(c => randomDraw(state.civic.seed, c.id + '/cumple', 12) + 1 === month ? { ...c, age: c.age + 1 } : c) };
  const reports: string[] = [];
  for (const person of civic.contacts) {
    const roll = randomDraw(civic.seed, `salida/${person.id}/${state.currentDate}`, 10000);
    const mortality = person.age >= 90 ? 460 : person.age >= 78 ? 90 : person.age >= 65 ? 26 : 3;
    const retirement = person.age >= 65 && person.kind !== 'familia' ? 135 : 0;
    const resignation = person.kind === 'ministro' && (state.leader.popularity < 40 || person.integrity > 75 && corruptionIndex(civic) > 45) ? 160 : 10;
    const reason = roll < mortality ? 'ha fallecido' : roll < mortality + retirement ? 'se ha jubilado'
      : person.postId && person.kind !== 'familia' && roll < mortality + retirement + resignation ? 'ha dimitido' : null;
    if (!reason) continue;
    civic = leaveOffice(civic, state.politics, person.id, roll < mortality);
    const replacement = person.postId && civic.contacts.find(c => c.postId === person.postId);
    reports.push(`${person.name} ${reason}.${replacement ? ` ${replacement.name} asume el cargo de ${person.role}.` : ''}`);
  }
  return { civic, reports };
}
