import { characterFactory } from '../characters';
import type { GameState } from '../types';
import type { Provisions } from './catalog';
import type { ConstitutionState } from './model';

const SPAIN = {
  'forma-estado': 'monarquia',
  'designacion-estado': 'hereditaria',
  'poderes-estado': 'ceremonial',
  'designacion-gobierno': 'parlamento',
  'organizacion-territorial': 'descentralizado',
  'estado-religion': 'aconfesional',
  'poder-legislativo': 'pleno',
  'control-parlamentario': 'pleno',
  'independencia-judicial': 'independiente',
  'control-constitucional': 'independiente',
  'poderes-extraordinarios': 'controlados',
  'pluralidad-politica': 'libre',
  'regimen-electoral': 'libre',
  sufragio: 'universal',
  'duracion-legislatura': 'cuatro',
  'mandato-gobernante': 'parlamentario',
  'limite-mandatos': 'sin_limite',
  expresion: 'garantizada',
  prensa: 'garantizada',
  reunion: 'garantizado',
  asociacion: 'garantizada',
  sindical: 'garantizada',
  religion: 'garantizada',
  circulacion: 'garantizada',
  igualdad: 'universal',
  'garantias-judiciales': 'plenas',
  privacidad: 'protegida',
  'pena-muerte': 'abolida',
  'modelo-economico': 'mixta',
  'propiedad-privada': 'garantizada',
  'libertad-empresa': 'garantizada',
  'sectores-estrategicos': 'mixta',
  'derechos-sociales': 'garantizada',
  reforma: 'dos_tercios',
} as const satisfies Provisions;

interface CountryProfile {
  name: string;
  provisions: Provisions;
  initialHeadOfState?: { id: string; name: string; since: string; role: string; gender: 'm' | 'f' };
}

export const CONSTITUTION_PROFILES: Readonly<Record<string, CountryProfile | undefined>> = {
  '724': {
    name: 'Constitución de España',
    provisions: SPAIN,
    initialHeadOfState: { id: 'dirigente-felipe-vi', name: 'Felipe VI', since: '2014-06-19', role: 'Rey de España', gender: 'm' },
  },
};

/** The reference character can carry an older generated gender in a test save. */
export function institutionalGender(nationId: string, person: { id: string; gender: 'm' | 'f' }) {
  const identity = CONSTITUTION_PROFILES[nationId]?.initialHeadOfState;
  return identity?.id === person.id ? identity.gender : person.gender;
}

/** Adds only the institutional state missing from a new or pre-constitutional campaign. */
export function initializeConstitution(state: Omit<GameState, 'constitution'>): GameState {
  const profile = CONSTITUTION_PROFILES[state.playerNationId];
  if (!profile) throw new Error('El país jugable requiere un perfil constitucional.');
  const contacts = [...state.civic.contacts];
  const make = characterFactory(state.civic.seed, new Set(contacts.map(person => person.name)));
  const addPerson = (id: string, name: string, role: string, player = false) => {
    const existing = contacts.find(person => person.id === id);
    if (existing) return existing.id;
    const person = make(id, 'personalidad', state.playerNationId, role,
      player ? state.civic.president.axis : 0, player ? state.civic.president.socialAxis : 0, '#90a4b9', undefined, { fixed: name });
    contacts.push({ ...person, nationId: state.playerNationId,
      ...(player ? { gender: state.leader.gender, hairColor: state.leader.hairColor, tieColor: state.leader.tieColor, partyId: state.leader.partyId } : {}),
      publicProfile: { categories: ['jefes-estado'], interests: ['justicia', 'exteriores'] },
    });
    return id;
  };
  const playerPersonId = addPerson(`titular-jugador-${state.playerNationId}`, state.leader.name, state.leader.title, true);
  const incumbent = profile.initialHeadOfState;
  const headOfState = incumbent && {
    personId: addPerson(incumbent.id, incumbent.name, incumbent.role),
    since: incumbent.since,
  };
  const governmentTerms = state.politics.playerRole === 'gobierno'
    ? [{ personId: playerPersonId, since: state.politics.legislatureStartDate }]
    : [];
  const constitution: ConstitutionState = {
    provisions: { ...profile.provisions }, changedOn: state.currentDate, nextNumber: 1,
    pending: [], history: [], playerPersonId, headOfState, pastHeadsOfState: [], governmentTerms,
  };
  return { ...state, civic: { ...state.civic, contacts }, constitution };
}
