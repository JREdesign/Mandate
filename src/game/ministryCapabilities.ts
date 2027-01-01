import { INTERIOR_BY_AREA, type InteriorArea } from './interior/profile';
import { ACTIVITY_BY_ID } from './economy/activities';
import { ECONOMY_AREAS, type EconomyArea } from './economy/portfolioCatalog';
import { economicPrograms } from './enterprises/selectivePolicy';
import { foreignAreas } from './diplomacy/service';
import { foreignActions, type ForeignAction, type ForeignArea } from './diplomacy/types';
import { JUSTICE_BY_AREA, type JusticeArea } from './justice/profile';
import { MINISTRIES, type MinistryId } from './ministries';
import { TRANSPORT_AREAS, type TransportArea } from './transport/catalog';
import type { GameState } from './types';

export const MINISTRY_TAB_LABELS = {
  resumen: 'Resumen', legislacion: 'Legislación', presupuestos: 'Presupuestos', construccion: 'Construcción',
  financiacion: 'Financiación', casos: 'Casos judiciales', encarceladas: 'Personalidades encarceladas',
  diplomacia: 'Diplomacia', acuerdos: 'Acuerdos internacionales', organizaciones: 'Organizaciones internacionales',
  'politica-economica': 'Política económica',
} as const;
export type MinistryFocusTab = keyof typeof MINISTRY_TAB_LABELS | 'physical';

export const COMMON_MINISTRY_TABS = ['resumen', 'legislacion', 'presupuestos', 'construccion'] as const;
export const SPECIALIZED_MINISTRY_TABS = {
  hacienda: ['resumen', 'legislacion', 'financiacion'],
  interior: COMMON_MINISTRY_TABS,
  justicia: [...COMMON_MINISTRY_TABS, 'casos', 'encarceladas'],
  transporte: COMMON_MINISTRY_TABS,
  exteriores: [...COMMON_MINISTRY_TABS, 'diplomacia', 'acuerdos', 'organizaciones'],
  economia: [...COMMON_MINISTRY_TABS, 'politica-economica'],
} as const satisfies Partial<Record<MinistryId, readonly MinistryFocusTab[]>>;
type SpecializedMinistry = keyof typeof SPECIALIZED_MINISTRY_TABS;

export const PHYSICAL_SECTION_LABELS = {
  industria: 'Energía y extracción', 'medio-ambiente': 'Indicadores ambientales', ciencia: 'Modernización',
} as const;

export function specializedMinistry(state: GameState, ministry: MinistryId): SpecializedMinistry | undefined {
  if (!state.finance || !state.territorialEconomy) return undefined;
  switch (ministry) {
    case 'hacienda': return ministry;
    case 'interior': return state.interior?.nationId === state.playerNationId ? ministry : undefined;
    case 'justicia': return state.justice?.nationId === state.playerNationId ? ministry : undefined;
    case 'transporte': return state.playerNationId === '724' ? ministry : undefined;
    case 'exteriores': return state.exterior?.nationId === state.playerNationId ? ministry : undefined;
    case 'economia': return state.enterprises?.nationId === state.playerNationId ? ministry : undefined;
    default: return undefined;
  }
}

export function ministryTabReference(state: GameState, id: string): {
  ministryId: MinistryId; tab: MinistryFocusTab; label: string; country?: string; foreignAction?: ForeignAction; prepareForeignAgreement?: boolean;
  economicProgram?: string; economicActivity?: string; economicRegion?: string;
} | undefined {
  const [ministryId, requested, country, action, extra] = id.split('/');
  const ministry = MINISTRIES.find(item => item.id === ministryId);
  if (!ministry || extra !== undefined) return undefined;
  const specialized = specializedMinistry(state, ministry.id);
  if (specialized === 'economia' && requested === 'politica-economica' && country) {
    const program = !action && economicPrograms(state).find(item => item.id === country);
    if (program) return { ministryId: 'economia', tab: requested, economicProgram: program.id, label: program.label };
    const activity = ACTIVITY_BY_ID[action ?? country];
    const region = action ? state.territorialEconomy?.regions[country] : undefined;
    if (!activity || action && !region) return;
    return { ministryId: 'economia', tab: requested, economicActivity: activity.id, economicRegion: region?.id,
      label: `Preparar financiación para ${activity.name}${region ? ' en ' + region.name : ''}` };
  }
  if (country !== undefined && (specialized !== 'exteriores' || !['diplomacia', 'construccion', 'acuerdos'].includes(requested)
    || country === state.playerNationId || !state.exchange?.abroad[country] || !state.nations[country]?.population)) return undefined;
  const foreignAction = country && requested === 'diplomacia' && action && Object.hasOwn(foreignActions, action) ? action as ForeignAction : undefined;
  const prepareForeignAgreement = !!country && requested === 'acuerdos' && action === 'negociar';
  if (action !== undefined && !foreignAction && !prepareForeignAgreement) return undefined;
  if (requested === 'physical') {
    return state.territorialEconomy?.resources && !specialized && Object.hasOwn(PHYSICAL_SECTION_LABELS, ministry.id)
      ? { ministryId: ministry.id, tab: requested, label: PHYSICAL_SECTION_LABELS[ministry.id as keyof typeof PHYSICAL_SECTION_LABELS] }
      : undefined;
  }
  const portfolio = specialized;
  const available: readonly string[] = portfolio ? SPECIALIZED_MINISTRY_TABS[portfolio] : COMMON_MINISTRY_TABS;
  if (!available.includes(requested)) return undefined;
  const tab = requested as keyof typeof MINISTRY_TAB_LABELS;
  const label = foreignAction ? foreignActions[foreignAction] : prepareForeignAgreement ? 'Preparar negociación' : MINISTRY_TAB_LABELS[tab];
  return { ministryId: ministry.id, tab, country, foreignAction, prepareForeignAgreement, label: country
    ? `${label} · ${state.nations[country].name}` : `${label} de ${ministry.name}` };
}

export function ministryBudgetAreaName(state: GameState, id: string) {
  const [ministryId, area, extra] = id.split('/');
  const ministry = MINISTRIES.find(item => item.id === ministryId);
  if (!ministry || !area || extra !== undefined) return undefined;
  switch (specializedMinistry(state, ministry.id)) {
    case 'exteriores': return Object.hasOwn(foreignAreas, area)
      ? { ministryId: 'exteriores' as const, area: area as ForeignArea, name: foreignAreas[area as ForeignArea].item } : undefined;
    case 'interior': return Object.hasOwn(INTERIOR_BY_AREA, area)
      ? { ministryId: 'interior' as const, area: area as InteriorArea, name: INTERIOR_BY_AREA[area as InteriorArea][1] } : undefined;
    case 'justicia': return Object.hasOwn(JUSTICE_BY_AREA, area)
      ? { ministryId: 'justicia' as const, area: area as JusticeArea, name: JUSTICE_BY_AREA[area as JusticeArea][1] } : undefined;
    case 'transporte': return Object.hasOwn(TRANSPORT_AREAS, area)
      ? { ministryId: 'transporte' as const, area: area as TransportArea, name: TRANSPORT_AREAS[area as TransportArea].name } : undefined;
    case 'economia': return Object.hasOwn(ECONOMY_AREAS, area)
      ? { ministryId: 'economia' as const, area: area as EconomyArea, name: ECONOMY_AREAS[area as EconomyArea].name } : undefined;
    default: return undefined;
  }
}
