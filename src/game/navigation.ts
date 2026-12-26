import { MINISTRIES, STATE_SECTIONS, STATE_TITLE, getMinistryTitle, type MinistryId } from './ministries';
import { LAW_BY_ID } from './civicData';
import { ministryBudgetAreaName, newsReferenceLabel } from './news';
import { organizationById, type OrganizationCategory } from './organizations';
import { ACTIVITY_BY_ID } from './economy/activities';
import type { GameState, NewsReference } from './types';
import type { PhysicalTarget } from './resources/types';
import { parseTerritorialKey, territorialServices, type TerritorialTarget } from './territory/orders';
import { availableNationSubjects, parseNationStateFocus } from './nationState';

export const SOCIETY_SECTIONS = [
  { id: 'opinion-publica', label: 'Opinión pública', category: undefined },
  { id: 'personalidades', label: 'Personalidades', category: undefined },
  { id: 'empresas', label: 'Empresas', category: undefined },
  { id: 'asociaciones', label: 'Asociaciones', category: 'asociacion' },
  { id: 'sindicatos', label: 'Sindicatos', category: 'sindicato' },
  { id: 'religiones', label: 'Religiones', category: 'religion' },
  { id: 'sectas', label: 'Sectas', category: 'secta' },
] as const satisfies readonly { id: string; label: string; category?: OrganizationCategory }[];

function defineMenu<Menu extends string, Id extends string>(
  menu: Menu,
  label: string,
  sections: readonly { id: Id; label: string }[],
) {
  return {
    id: menu,
    label,
    sections: sections.map(section => ({
      label: section.label,
      target: { menu, id: section.id },
    })),
  };
}

export const GAME_MENUS = [
  defineMenu('estado', STATE_TITLE, STATE_SECTIONS),
  defineMenu('ministerios', 'Ministerios', MINISTRIES.map(({ id, name }) => ({ id, label: name }))),
  defineMenu('sociedad', 'Sociedad', SOCIETY_SECTIONS),
  defineMenu('territorio', 'Territorio', [
    { id: 'regiones', label: 'Regiones' },
    { id: 'ciudades', label: 'Ciudades' },
    { id: 'recursos-naturales', label: 'Recursos naturales' },
    { id: 'obras-publicas', label: 'Obras públicas' },
  ]),
  defineMenu('internacional', 'Internacional', [
    { id: 'paises', label: 'Países' },
    { id: 'organizaciones-internacionales', label: 'Organizaciones internacionales' },
    { id: 'conflictos', label: 'Conflictos' },
  ]),
  defineMenu('indicadores', 'Estado de la nación', [
    { id: 'estado-nacion', label: 'Estado de la nación' },
  ]),
] as const;

type GameMenu = (typeof GAME_MENUS)[number];
export type GameMenuId = GameMenu['id'];
export type GameWindowTarget = GameMenu['sections'][number]['target'];
export type ReferenceWindowTarget = Exclude<
  GameWindowTarget,
  { menu: 'estado' | 'ministerios' | 'indicadores' } | { menu: 'sociedad'; id: 'opinion-publica' }
>;
type ConstructionDestination = { ministry: 'transporte' | 'industria' | 'interior' | 'justicia'; entity: 'project'; id: string };

export type MinistryFocusTab = 'resumen' | 'legislacion' | 'presupuestos' | 'construccion';
export interface MinistryNavigationFocus {
  ministryId: MinistryId;
  tab?: MinistryFocusTab;
  budgetArea?: string;
  lawId?: string;
}

const VALID_MINISTRY_TABS = new Set<string>(['resumen', 'legislacion', 'presupuestos', 'construccion']);

export function newsReferenceDestination(
  state: GameState, reference: NewsReference,
): { contactId: string } | { window: GameWindowTarget; focusId?: string; ministryFocus?: MinistryNavigationFocus } | { physical: PhysicalTarget } |
  { transportId: string } | { construction: ConstructionDestination } | { territorial: TerritorialTarget } | { judicialCaseId: string } | undefined {
  if (!newsReferenceLabel(state, reference)) return;
  const { id } = reference;
  switch (reference.kind) {
    case 'commitments': return { window: { menu: 'estado', id: 'presidencia' }, focusId: 'compromisos' };
    case 'judicial-case': return { judicialCaseId: id };
    case 'person': return { contactId: id };
    case 'company': return { window: { menu: 'sociedad', id: 'empresas' }, focusId: id };
    case 'economic-activity': {
      const activity = ACTIVITY_BY_ID[id.split('/').at(-1)!];
      return activity && { window: { menu: 'ministerios', id: activity.ministry }, focusId: id };
    }
    case 'organization': {
      const group = organizationById(state.civic, id);
      const section = group && SOCIETY_SECTIONS.find(item => item.category === group.category);
      return { window: { menu: 'sociedad', id: section?.id ?? 'personalidades' }, focusId: id };
    }
    case 'party': return { window: { menu: 'estado', id: 'partidos' }, focusId: id };
    case 'ministry': {
      const ministry = MINISTRIES.find(item => item.id === id);
      if (ministry) return { window: { menu: 'ministerios', id: ministry.id } };
      return;
    }
    case 'ministry-budget': {
      const target = ministryBudgetAreaName(state, id);
      if (!target) return;
      return {
        window: { menu: 'ministerios', id: target.ministryId },
        ministryFocus: { ministryId: target.ministryId, tab: 'presupuestos', budgetArea: target.area },
      };
    }
    case 'ministry-tab': {
      const [ministryId, tab] = id.split('/');
      const ministry = MINISTRIES.find(item => item.id === ministryId);
      if (!ministry || !tab || !VALID_MINISTRY_TABS.has(tab)) return;
      return {
        window: { menu: 'ministerios', id: ministry.id },
        ministryFocus: { ministryId: ministry.id, tab: tab as MinistryFocusTab },
      };
    }
    case 'nation-subject': {
      const parsed = parseNationStateFocus(id);
      if (!availableNationSubjects(state).some(subject => subject.id === parsed.subject)) return;
      return { window: { menu: 'indicadores', id: 'estado-nacion' }, focusId: id };
    }
    case 'nation': return { window: { menu: 'internacional', id: 'paises' }, focusId: id };
    case 'region': return { window: { menu: 'territorio', id: 'regiones' }, focusId: id };
    case 'territorial-service': {
      const territorial = parseTerritorialKey(id);
      return territorial && { territorial };
    }
    case 'city': return { window: { menu: 'territorio', id: 'ciudades' }, focusId: id };
    case 'transport': return { transportId: id };
    case 'project': {
      const project = state.construction?.projects.find(project => project.id === id);
      if (project) return { construction: { ministry: project.ministry, entity: 'project', id } };
      return;
    }
    case 'law': {
      const law = LAW_BY_ID[id];
      return {
        window: { menu: 'ministerios', id: law.ministry },
        focusId: id,
        ministryFocus: { ministryId: law.ministry, tab: 'legislacion', lawId: id },
      };
    }
    case 'constitutional-article':
    case 'constitutional-reform': return { window: { menu: 'estado', id: 'constitucion' }, focusId: id };
    case 'issue': return { window: { menu: 'sociedad', id: 'opinion-publica' }, focusId: id };
    case 'resource': return { window: { menu: 'territorio', id: 'recursos-naturales' }, focusId: id };
    case 'facility':
    case 'deposit': return { physical: { kind: reference.kind, id } };
  }
}

export type ReferenceActionKind = 'actionable' | 'informative';

const ACTIONABLE_MINISTRY_TABS = new Set<string>(['presupuestos', 'legislacion', 'construccion']);

/** Distinguishes references that lead directly to an executive/legislative/budget tool from informative views. */
export function referenceActionKind(reference: NewsReference): ReferenceActionKind {
  switch (reference.kind) {
    case 'ministry-budget':
    case 'law':
    case 'territorial-service':
    case 'project':
    case 'constitutional-reform':
      return 'actionable';
    case 'ministry-tab': {
      const [, tab] = reference.id.split('/');
      return tab && ACTIONABLE_MINISTRY_TABS.has(tab) ? 'actionable' : 'informative';
    }
    default:
      return 'informative';
  }
}

/** Explicit, player-facing action button label for contextual references (avoiding vague labels like "Consultar expediente"). */
export function referenceActionLabel(state: GameState, reference: NewsReference): string {
  switch (reference.kind) {
    case 'ministry-budget': {
      const target = ministryBudgetAreaName(state, reference.id);
      return target ? `Revisar financiación de ${target.name}` : 'Revisar financiación';
    }
    case 'ministry-tab': {
      const label = newsReferenceLabel(state, reference);
      return label ? `Abrir ${label}` : 'Abrir sección ministerial';
    }
    case 'law': {
      const law = LAW_BY_ID[reference.id];
      return law ? `Revisar ley · ${law.title}` : 'Revisar ley';
    }
    case 'territorial-service': {
      const target = parseTerritorialKey(reference.id);
      const region = target && state.territorialEconomy?.regions[target.regionId];
      if (target && region) return `Revisar ${territorialServices[target.service].name.toLocaleLowerCase('es')} en ${region.name}`;
      return 'Revisar refuerzo territorial';
    }
    case 'project': {
      const project = state.construction?.projects.find(item => item.id === reference.id);
      return project ? `Abrir obra · ${project.name}` : 'Abrir obra';
    }
    case 'ministry': {
      const ministry = MINISTRIES.find(item => item.id === reference.id);
      return ministry ? `Abrir ${getMinistryTitle(ministry.id)}` : 'Abrir ministerio';
    }
    case 'nation-subject': {
      const label = newsReferenceLabel(state, reference);
      return label ? `Ver ${label}` : 'Abrir Estado de la nación';
    }
    case 'constitutional-article':
    case 'constitutional-reform': {
      const label = newsReferenceLabel(state, reference);
      return label ? `Revisar ${label}` : 'Consultar Constitución';
    }
    case 'company': {
      const company = state.enterprises?.companies[reference.id];
      return company ? `Abrir ficha de ${company.name}` : 'Consultar empresa';
    }
    case 'region': {
      const region = state.territorialEconomy?.regions[reference.id];
      return region ? `Consultar ${region.name}` : 'Consultar región';
    }
    default: {
      const label = newsReferenceLabel(state, reference);
      return label ? `Abrir ${label}` : 'Consultar información';
    }
  }
}

/** Explains clearly when a contextual actuation cannot be modified right now without faking availability. */
export function referenceUnavailableReason(state: GameState, reference: NewsReference): string | undefined {
  if (!newsReferenceLabel(state, reference)) {
    return 'Este destino no está disponible para el país o el estado actual de la campaña.';
  }
  if (state.politics.playerRole !== 'gobierno') {
    if (reference.kind === 'ministry-budget') {
      return 'Puedes consultar esta partida, pero solo el Gobierno en ejercicio puede modificar el presupuesto ministerial.';
    }
    if (reference.kind === 'ministry-tab') {
      const [, tab] = reference.id.split('/');
      if (tab === 'presupuestos') {
        return 'Puedes consultar las cuentas del ministerio, pero solo el Gobierno en ejercicio puede ajustar su financiación.';
      }
      if (tab === 'construccion') {
        return 'Puedes consultar las instalaciones y obras, pero solo el Gobierno en ejercicio puede aprobar nuevos proyectos.';
      }
    }
    if (reference.kind === 'territorial-service') {
      return 'Puedes consultar la situación territorial, pero solo el Gobierno en ejercicio puede aprobar refuerzos.';
    }
  }
  return undefined;
}
