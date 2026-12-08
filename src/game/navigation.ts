import { MINISTRIES, STATE_SECTIONS, STATE_TITLE } from './ministries';
import type { OrganizationCategory } from './organizations';

export const SOCIETY_SECTIONS = [
  { id: 'personalidades', label: 'Personalidades', category: undefined },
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
    { id: 'demografia', label: 'Demografía' },
    { id: 'empleo', label: 'Empleo' },
    { id: 'desarrollo', label: 'Desarrollo' },
    { id: 'corrupcion', label: 'Corrupción' },
    { id: 'opinion-publica', label: 'Opinión pública' },
  ]),
] as const;

type GameMenu = (typeof GAME_MENUS)[number];
export type GameMenuId = GameMenu['id'];
export type GameWindowTarget = GameMenu['sections'][number]['target'];
export type ReferenceWindowTarget = Exclude<GameWindowTarget, { menu: 'estado' | 'ministerios' }>;
