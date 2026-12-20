import { MINISTRIES, STATE_SECTIONS, STATE_TITLE } from './ministries';
import { LAW_BY_ID } from './civicData';
import { newsReferenceLabel } from './news';
import { organizationById, type OrganizationCategory } from './organizations';
import { ACTIVITY_BY_ID } from './economy/activities';
import type { GameState, NewsReference } from './types';
import type { PhysicalTarget } from './resources/types';
import { parseTerritorialKey, type TerritorialTarget } from './territory/orders';

export const SOCIETY_SECTIONS = [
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
  ]),
  defineMenu('internacional', 'Internacional', [
    { id: 'paises', label: 'Países' },
    { id: 'organizaciones-internacionales', label: 'Organizaciones internacionales' },
    { id: 'conflictos', label: 'Conflictos' },
  ]),
  defineMenu('indicadores', 'Indicadores', [
    { id: 'economia', label: 'Economía' },
    { id: 'finanzas', label: 'Finanzas públicas' },
    { id: 'comercio', label: 'Comercio' },
    { id: 'turismo', label: 'Turismo' },
    { id: 'inversion', label: 'Inversión' },
    { id: 'demografia', label: 'Demografía' },
    { id: 'empleo', label: 'Empleo' },
    { id: 'desarrollo', label: 'Desarrollo' },
    { id: 'corrupcion', label: 'Corrupción' },
    { id: 'opinion-publica', label: 'Opinión pública' },
    { id: 'obras-publicas', label: 'Obras públicas' },
    { id: 'seguridad-ciudadana', label: 'Seguridad ciudadana' },
    { id: 'inmigracion', label: 'Inmigración' },
    { id: 'justicia', label: 'Justicia' },
  ]),
] as const;

type GameMenu = (typeof GAME_MENUS)[number];
export type GameMenuId = GameMenu['id'];
export type GameWindowTarget = GameMenu['sections'][number]['target'];
export type ReferenceWindowTarget = Exclude<GameWindowTarget, { menu: 'estado' | 'ministerios' }>;
type ConstructionDestination = { ministry: 'transporte' | 'industria' | 'interior' | 'justicia'; entity: 'project'; id: string };

export function newsReferenceDestination(
  state: GameState, reference: NewsReference,
): { contactId: string } | { window: GameWindowTarget; focusId?: string } | { physical: PhysicalTarget } |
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
    case 'law': return { window: { menu: 'ministerios', id: LAW_BY_ID[id].ministry }, focusId: id };
    case 'constitutional-article':
    case 'constitutional-reform': return { window: { menu: 'estado', id: 'constitucion' }, focusId: id };
    case 'issue': return { window: { menu: 'indicadores', id: 'opinion-publica' }, focusId: id };
    case 'resource': return { window: { menu: 'territorio', id: 'recursos-naturales' }, focusId: id };
    case 'facility':
    case 'deposit': return { physical: { kind: reference.kind, id } };
  }
}
