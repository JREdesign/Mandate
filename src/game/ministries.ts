import type { ScheduledEventKind } from './types';

export const MINISTRIES = [
  { id: 'exteriores', name: 'Exteriores' },
  { id: 'hacienda', name: 'Hacienda' },
  { id: 'interior', name: 'Interior' },
  { id: 'defensa', name: 'Defensa' },
  { id: 'economia', name: 'Economía' },
  { id: 'justicia', name: 'Justicia' },
  { id: 'educacion', name: 'Educación' },
  { id: 'trabajo', name: 'Trabajo' },
  { id: 'medio-ambiente', name: 'Medio ambiente' },
  { id: 'sanidad', name: 'Sanidad' },
  { id: 'agricultura', name: 'Agricultura' },
  { id: 'industria', name: 'Industria' },
  { id: 'ciencia', name: 'Ciencia' },
  { id: 'transporte', name: 'Transporte' },
  { id: 'cultura', name: 'Cultura' },
  { id: 'asuntos-sociales', name: 'Asuntos sociales' },
  { id: 'vivienda', name: 'Vivienda' },
] as const;

export type MinistryId = (typeof MINISTRIES)[number]['id'];

/** Orden visible del menú ministerial. No altera el orden interno de la simulación. */
const priorityMinistries: readonly MinistryId[] = ['hacienda', 'economia', 'justicia', 'interior', 'exteriores', 'transporte'];
export const MINISTRY_PRESENTATION_ORDER: readonly MinistryId[] = [
  ...priorityMinistries,
  ...MINISTRIES.map(({ id }) => id).filter(id => !priorityMinistries.includes(id)),
];

export function getMinistryById(id: MinistryId) {
  return MINISTRIES.find(ministry => ministry.id === id)!;
}

export function getMinistryTitle(id: MinistryId): string {
  if (id === 'exteriores') return 'Ministerio de Asuntos Exteriores';
  return id === 'interior' ? 'Ministerio del Interior' : `Ministerio de ${getMinistryById(id).name}`;
}

export const STATE_TITLE = 'Estado';

interface StateSectionDefinition {
  id: string;
  label: string;
  shortLabel: string;
  defaultEventKind: ScheduledEventKind | null;
  defaultEventTitle: string;
}

export const STATE_SECTIONS = [
  {
    id: 'constitucion',
    label: 'Constitución',
    shortLabel: 'Constitución',
    defaultEventKind: null,
    defaultEventTitle: '',
  },
  {
    id: 'gobierno',
    label: 'Legislatura',
    shortLabel: 'Legislatura',
    defaultEventKind: 'reunion',
    defaultEventTitle: 'Consejo de Ministros ordinario',
  },
  {
    id: 'parlamento',
    label: 'Parlamento',
    shortLabel: 'Parlamento',
    defaultEventKind: 'votacion_ley',
    defaultEventTitle: 'Sesión plenaria en el Congreso de los Diputados',
  },
  {
    id: 'legislacion',
    label: 'Leyes',
    shortLabel: 'Leyes',
    defaultEventKind: 'votacion_ley',
    defaultEventTitle: 'Pleno legislativo',
  },
  {
    id: 'presidencia',
    label: 'Presidencia',
    shortLabel: 'Presidencia',
    defaultEventKind: 'reunion',
    defaultEventTitle: 'Reunión del gabinete presidencial',
  },
  {
    id: 'partidos',
    label: 'Partidos',
    shortLabel: 'Partidos',
    defaultEventKind: 'reunion',
    defaultEventTitle: 'Ronda de consultas con líderes políticos',
  },
  {
    id: 'elecciones',
    label: 'Elecciones',
    shortLabel: 'Elecciones',
    defaultEventKind: 'reunion',
    defaultEventTitle: 'Comité de estrategia electoral',
  },
  {
    id: 'agenda',
    label: 'Agenda',
    shortLabel: 'Agenda',
    defaultEventKind: 'reunion',
    defaultEventTitle: 'Audiencia oficial en Presidencia',
  },
] as const satisfies readonly StateSectionDefinition[];

export type StateSectionId = (typeof STATE_SECTIONS)[number]['id'];

export function getStateSection(id: StateSectionId) {
  return STATE_SECTIONS.find(section => section.id === id)!;
}
