import { addMonths } from '../calendar';
import { canTakeDirectExecutiveDecision } from '../constitution/rules';
import { getRegionControllerId } from '../regions';
import type { TransportGeography } from '../transportGeography';
import type { GameState } from '../types';

export const territorialServices = {
  'transporte/conservacion-viaria': { ministry: 'transporte', area: 'conservacion-viaria', name: 'Conservación viaria', issue: 'transporte-terrestre', works: ['red-secundaria'] },
  'transporte/conservacion-ferroviaria': { ministry: 'transporte', area: 'conservacion-ferroviaria', name: 'Conservación ferroviaria', issue: 'transporte-ferroviario', works: ['tren-convencional', 'metro', 'tranvia'] },
  'interior/publica': { ministry: 'interior', area: 'publica', name: 'Seguridad pública', issue: 'seguridad', works: ['comisarias'] },
  'interior/bomberos': { ministry: 'interior', area: 'bomberos', name: 'Bomberos', issue: 'seguridad', works: ['parques'] },
  'interior/112': { ministry: 'interior', area: '112', name: 'Emergencias 112', issue: 'seguridad', works: ['centrales'] },
  'justicia/tribunales': { ministry: 'justicia', area: 'tribunales', name: 'Tribunales y juzgados', issue: 'justicia', works: ['juzgados'] },
  'justicia/prisiones': { ministry: 'justicia', area: 'prisiones', name: 'Instituciones penitenciarias', issue: 'justicia', works: ['prisiones'] },
  'economia/promocion': { ministry: 'economia', area: 'promocion', name: 'Promoción empresarial', issue: 'empresas', works: ['oficinas-desarrollo-empresarial'] },
  'economia/innovacion': { ministry: 'economia', area: 'innovacion', name: 'Innovación y competitividad', issue: 'industria', works: ['parques-tecnologicos'] },
  'economia/inversion': { ministry: 'economia', area: 'inversion', name: 'Atracción de inversiones', issue: 'empresas', works: ['oficinas-atraccion-inversiones'] },
  'economia/territorio': { ministry: 'economia', area: 'territorio', name: 'Desarrollo económico territorial', issue: 'empleo', works: ['parques-empresariales'] },
  'economia/comercial': { ministry: 'economia', area: 'comercial', name: 'Promoción comercial', issue: 'exteriores', works: ['centros-promocion-comercial'] },
  'economia/mantenimiento': { ministry: 'economia', area: 'mantenimiento', name: 'Mantenimiento de instalaciones económicas', issue: 'industria', works: [] },
  'economia/autonomos': { ministry: 'economia', area: 'autonomos', name: 'Atención al trabajador autónomo', issue: 'empleo', works: ['centros-apoyo-autonomos'] },
  'economia/autoempleo': { ministry: 'economia', area: 'autoempleo', name: 'Fomento del autoempleo', issue: 'empleo', works: ['centros-emprendimiento'] },
  'economia/pequenos': { ministry: 'economia', area: 'pequenos', name: 'Modernización de pequeños negocios', issue: 'empresas', works: ['centros-digitalizacion'] },
  'economia/continuidad': { ministry: 'economia', area: 'continuidad', name: 'Continuidad del autoempleo', issue: 'empleo', works: ['viveros-empresas'] },
} as const;

export type TerritorialService = keyof typeof territorialServices;
export type TerritorialMinistry = typeof territorialServices[TerritorialService]['ministry'];
export const territorialServiceIds = Object.keys(territorialServices) as TerritorialService[];
export const isTerritorialService = (id: string): id is TerritorialService => Object.hasOwn(territorialServices, id);
export const priorities = { normal: 1, prioritaria: 1.3, 'muy prioritaria': 1.65 } as const;
export type TerritorialPriority = keyof typeof priorities;
export const intensities = { leve: .12, media: .25, alta: .40 } as const;
export type ReinforcementIntensity = keyof typeof intensities;
export const durations = [3, 6, 12, 0] as const;
export type ReinforcementDuration = typeof durations[number];
export type ReinforcementMode = 'adicional' | 'redistribucion';

export interface TerritorialTarget {
  service: TerritorialService;
  regionId: string;
}

export interface ReinforcementDraft extends TerritorialTarget {
  intensity: ReinforcementIntensity;
  months: ReinforcementDuration;
  mode: ReinforcementMode;
}

export interface TerritorialReinforcement extends ReinforcementDraft {
  startsOn: string;
  /** Exclusive settlement date. */
  expiresOn?: string;
}

export interface TerritorialManagement {
  priorities: Partial<Record<string, Exclude<TerritorialPriority, 'normal'>>>;
  reinforcements: TerritorialReinforcement[];
}

type ControlState = Pick<GameState, 'territorialEconomy' | 'playerNationId' | 'regionControllers' | 'nations'>;

export function controlsServiceRegion(state: ControlState, regionId: string, geography?: Pick<TransportGeography, 'regions'>) {
  const economy = state.territorialEconomy;
  if (!economy?.regions[regionId]) return false;
  const region = geography?.regions[regionId] ?? { id: regionId, nationId: economy.nationId };
  const controller = (meta: typeof region) => getRegionControllerId(meta, state.regionControllers, state.nations);
  if (geography && Object.keys(state.regionControllers).length) {
    const units = Object.values(geography.regions).filter(unit => unit.parentRegionId === regionId);
    if (units.length) return units.every(unit => controller(unit) === state.playerNationId);
  }
  return controller(region) === state.playerNationId;
}

export function territorialDecisionAvailable(state: GameState, regionId: string, geography?: TransportGeography) {
  // Future Article 5 jurisdiction rules belong here, together with the existing executive and territorial checks.
  return state.phase === 'playing' && !!state.finance && canTakeDirectExecutiveDecision(state)
    && controlsServiceRegion(state, regionId, geography);
}

export const territorialKey = ({ service, regionId }: TerritorialTarget) => `${service}@${regionId}`;

export function parseTerritorialKey(key: string): TerritorialTarget | undefined {
  const [service, regionId, extra] = key.split('@');
  if (isTerritorialService(service) && regionId && extra === undefined) return { service, regionId };
}

export const nextTerritorialClose = (date: string) => addMonths(date.slice(0, 7) + '-01', 1);
export const priorityFor = (state: GameState, target: TerritorialTarget) => state.territorialManagement?.priorities[territorialKey(target)] ?? 'normal';

export function worksPriority(state: GameState, workId: string, regionId: string) {
  const service = territorialServiceIds.find(id => (territorialServices[id].works as readonly string[]).includes(workId));
  return service ? priorities[priorityFor(state, { service, regionId })] : 1;
}

export const sameTerritorialTarget = (a: TerritorialTarget, b: TerritorialTarget) => a.service === b.service && a.regionId === b.regionId;

export function changeTerritorialPriority(state: GameState, target: TerritorialTarget, priority: TerritorialPriority) {
  if (priorityFor(state, target) === priority) return state;
  const management = state.territorialManagement ?? { priorities: {}, reinforcements: [] };
  const orders = { ...management.priorities };
  const key = territorialKey(target);
  if (priority === 'normal') delete orders[key];
  else orders[key] = priority;
  return { ...state, territorialManagement: { ...management, priorities: orders } };
}

export function changeTerritorialReinforcement(state: GameState, target: TerritorialTarget, draft?: ReinforcementDraft): GameState {
  const management = state.territorialManagement ?? { priorities: {}, reinforcements: [] };
  const reinforcements = management.reinforcements.filter(order => !sameTerritorialTarget(order, target));
  if (draft) {
    const startsOn = nextTerritorialClose(state.currentDate);
    reinforcements.push({ ...draft, startsOn, ...(draft.months ? { expiresOn: addMonths(startsOn, draft.months) } : {}) });
  } else if (reinforcements.length === management.reinforcements.length) return state;
  return { ...state, territorialManagement: { ...management, reinforcements } };
}

export function pruneTerritorialReinforcements(state: GameState, closedOn: string): GameState {
  const management = state.territorialManagement;
  if (!management?.reinforcements.some(order => order.expiresOn && order.expiresOn <= closedOn)) return state;
  return { ...state, territorialManagement: { ...management,
    reinforcements: management.reinforcements.filter(order => !order.expiresOn || order.expiresOn > closedOn) } };
}
