import { executiveOfficeId } from './constitution/rules';
import { foreignExecutiveIds } from './foreignLeaders';
import { organizationById } from './organizations';
import { companyIdFromPost } from './enterprises/queries';
import { organizationMemberships, partyMembership } from './affiliations';
import type { CivicIssue, GameState, PoliticalContact } from './types';

export const PERSONALITY_CATEGORIES = {
  'jefes-estado': 'Dirigentes ejecutivos',
  organizaciones: 'Organizaciones',
  acreedores: 'Acreedores',
  gobierno: 'Gobierno',
  instituciones: 'Instituciones',
  'partido-gobierno': 'Partido en el poder',
  'otros-partidos': 'Otros partidos',
  sindicatos: 'Sindicatos',
  asociaciones: 'Asociaciones',
  militares: 'Militares',
  religiosos: 'Religiosos',
  sectas: 'Sectas',
  multimillonarios: 'Multimillonarios',
  'directores-generales': 'Directores generales',
  artistas: 'Artistas',
  intelectuales: 'Intelectuales',
  deportistas: 'Deportistas',
  parientes: 'Parientes',
} as const;

export type PersonalityCategory = keyof typeof PERSONALITY_CATEGORIES;
export const PERSONALITY_CATEGORY_IDS = Object.keys(PERSONALITY_CATEGORIES) as PersonalityCategory[];

const ORGANIZATION_TYPES: Partial<Record<string, PersonalityCategory>> = {
  sindicato: 'sindicatos', asociacion: 'asociaciones', religion: 'religiosos', secta: 'sectas',
};

export function personalityDirectoryContext(state: GameState) {
  const executiveIds = foreignExecutiveIds(state.civic);
  const localExecutive = executiveOfficeId(state);
  if (localExecutive) executiveIds.add(localExecutive);
  return { civic: state.civic, politics: state.politics, executiveIds, headOfStateId: state.constitution.headOfState?.personId };
}

export function personalityCategories(
  contact: PoliticalContact,
  { civic, politics, executiveIds, headOfStateId }: ReturnType<typeof personalityDirectoryContext>,
): PersonalityCategory[] {
  if (contact.deceased || contact.retiredOn) return [];
  const categories = new Set<PersonalityCategory>();
  const inCabinet = Object.values(civic.cabinet).includes(contact.id);
  if (inCabinet || contact.kind === 'asesor' && contact.postId) categories.add('gobierno');
  if (contact.kind === 'director' || contact.kind === 'reserva' || contact.formerAdvisor && !inCabinet) categories.add('instituciones');
  if (contact.familyRole) categories.add('parientes');
  if (contact.id === headOfStateId) categories.add('instituciones');
  if (executiveIds.has(contact.id)) categories.add('jefes-estado');

  const partyId = partyMembership(contact);
  if (partyId && politics.parties.some(party => party.id === partyId)) {
    categories.add(partyId === politics.rulingPartyId ? 'partido-gobierno' : 'otros-partidos');
  }
  if (companyIdFromPost(contact.postId)) categories.add('directores-generales');
  for (const id of organizationMemberships(contact, civic)) {
    categories.add('organizaciones');
    const category = ORGANIZATION_TYPES[organizationById(civic, id)!.category];
    if (category) categories.add(category);
  }
  for (const category of contact.publicProfile?.categories ?? []) {
    if (category !== 'jefes-estado') categories.add(category);
  }
  return PERSONALITY_CATEGORY_IDS.filter(category => categories.has(category));
}

interface PersonalityPost {
  id: string;
  role: string;
  nationId?: string;
  categories: PersonalityCategory[];
  interests: CivicIssue[];
  axis?: number;
  socialAxis?: number;
}

// Fictional positions and biographies for the current scenario. Each post uses the shared character factory.
export const PERSONALITY_POSTS: readonly PersonalityPost[] = [
  { id: 'jefatura-estado', role: 'Enlace institucional', categories: ['instituciones'], interests: ['exteriores', 'union-europea'] },
  { id: 'representacion-europea', role: 'Representación de la Comisión Europea', categories: ['organizaciones'], interests: ['union-europea', 'energia'] },
  { id: 'gestion-acreedor', role: 'Fondo Europeo de Asistencia · representación institucional', categories: ['acreedores'], interests: ['fiscalidad', 'sector-publico'], axis: 28 },
  { id: 'contraloria', role: 'Presidencia del Tribunal de Cuentas', categories: ['instituciones'], interests: ['justicia', 'sector-publico'] },
  { id: 'mando-defensa', role: 'Jefatura del Estado Mayor', categories: ['militares', 'instituciones'], interests: ['defensa', 'servicio-nacional'] },
  { id: 'fundacion-industrial', role: 'Fundación de un grupo industrial', categories: ['multimillonarios', 'directores-generales'], interests: ['industria', 'empleo'], axis: 32 },
  { id: 'direccion-tecnologica', role: 'Dirección general de una empresa tecnológica', categories: ['directores-generales'], interests: ['digital', 'ia-etica'], axis: 16 },
  { id: 'direccion-cine', role: 'Dirección cinematográfica', categories: ['artistas'], interests: ['cine', 'cultura'] },
  { id: 'composicion', role: 'Composición e interpretación musical', categories: ['artistas'], interests: ['musica-clasica', 'cultura'] },
  { id: 'investigacion-universitaria', role: 'Cátedra de investigación', categories: ['intelectuales'], interests: ['investigacion', 'educacion'] },
  { id: 'ensayo-publico', role: 'Escritura y ensayo', categories: ['intelectuales', 'artistas'], interests: ['literatura', 'libertades'] },
  { id: 'deporte-futbol', role: 'Figura del fútbol profesional', categories: ['deportistas'], interests: ['futbol', 'deporte'] },
  { id: 'deporte-tenis', role: 'Figura del tenis profesional', categories: ['deportistas'], interests: ['tenis', 'deporte'] },
  { id: 'banca-nacional', role: 'Consorcio Bancario Nacional', categories: ['acreedores'], interests: ['fiscalidad', 'empresas'], axis: 38 },
  { id: 'banca-exterior', role: 'Sindicato de Bancos Internacionales', categories: ['acreedores'], interests: ['fiscalidad', 'exteriores'], axis: 45 },
  { id: 'credito-bilateral', role: 'Tesoro francés · crédito bilateral', categories: ['acreedores'], interests: ['exteriores', 'union-europea'], axis: 12 },
];
