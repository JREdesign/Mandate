import { getMinistryById, type MinistryId } from './ministries';
import {
  DEFAULT_MAP_LAYERS,
  MAP_LAYER_GROUPS,
  type MapLayer,
  type MapLayerCategoryId,
  type MapLayerGroupId,
  type MapLayers,
} from './resources/mapLayers';
import type { TerritorialService } from './territory/orders';
import {
  PLANNED_THEMATIC_LAYERS,
  thematicDefinitionById,
  thematicLayerGroups,
  type ThematicDefinition,
  type ThematicLayerId,
} from './thematicLayers';
import type { GameState } from './types';

export type MapLayerTab = 'thematic' | 'elements';

export interface MapLayerCategory {
  id: MapLayerCategoryId;
  title: string;
  ministryId?: MinistryId;
}

export const MAP_LAYER_CATEGORIES = [
  { id: 'general', title: 'General' },
  { id: 'sociedad', title: 'Sociedad' },
  { id: 'economia', title: 'Economía', ministryId: 'economia' },
  { id: 'exteriores', title: 'Exteriores', ministryId: 'exteriores' },
  { id: 'interior', title: 'Interior', ministryId: 'interior' },
  { id: 'justicia', title: 'Justicia', ministryId: 'justicia' },
  { id: 'transporte', title: 'Transporte', ministryId: 'transporte' },
  { id: 'energia-y-recursos', title: 'Energía y recursos', ministryId: 'industria' },
  { id: 'patrimonio', title: 'Patrimonio personal' },
] as const satisfies readonly MapLayerCategory[];

export const POLITICAL_MAP_LAYER_ID = 'politico' as const;

export interface ThematicCatalogEntry {
  kind: 'thematic';
  id: typeof POLITICAL_MAP_LAYER_ID | ThematicLayerId;
  thematicId?: ThematicLayerId;
  label: string;
  categoryId: MapLayerCategoryId;
  ministryId?: MinistryId;
  source: string;
  available: boolean;
  definition?: ThematicDefinition;
}

export interface ElementCatalogEntry {
  kind: 'element';
  id: MapLayer;
  label: string;
  categoryId: MapLayerCategoryId;
  ministryId?: MinistryId;
  source: string;
  groupId: MapLayerGroupId;
  groupTitle: string;
  available: boolean;
}

export interface PlannedLayerCatalogEntry {
  kind: 'thematic';
  id: string;
  label: string;
  categoryId: MapLayerCategoryId;
  ministryId?: MinistryId;
  source: 'pendiente';
  available: false;
  note: string;
}

export type MapLayerCatalogEntry = ThematicCatalogEntry | ElementCatalogEntry | PlannedLayerCatalogEntry;

export interface MapLayerCatalogContext {
  state: GameState;
  hasPhysicalLayers: boolean;
}

export interface ElementCategoryGroup {
  groupId: MapLayerGroupId;
  title: string;
  entries: ElementCatalogEntry[];
}

export function normalizeLayerSearch(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

export function getMapLayerCategory(id: MapLayerCategoryId): MapLayerCategory {
  return MAP_LAYER_CATEGORIES.find(category => category.id === id) ?? MAP_LAYER_CATEGORIES[0];
}

/**
 * Single common catalog combining political/thematic maps, planned thematic slots,
 * and overlay element layers from their authoritative game definitions.
 */
export function buildMapLayerCatalog(context: MapLayerCatalogContext): MapLayerCatalogEntry[] {
  const { state, hasPhysicalLayers } = context;
  const entries: MapLayerCatalogEntry[] = [
    {
      kind: 'thematic',
      id: POLITICAL_MAP_LAYER_ID,
      label: 'Mapa político',
      categoryId: 'general',
      source: 'atlas',
      available: true,
    },
  ];

  for (const group of thematicLayerGroups) {
    for (const layer of group.layers) {
      const available = layer.available ? layer.available(state) : true;
      entries.push({
        kind: 'thematic',
        id: layer.id,
        thematicId: layer.id,
        label: layer.title,
        categoryId: layer.categoryId,
        ministryId: 'ministryId' in layer ? layer.ministryId : undefined,
        source: layer.source,
        available,
        definition: layer,
      });
    }
  }

  for (const planned of PLANNED_THEMATIC_LAYERS) {
    entries.push({
      kind: 'thematic',
      id: planned.id,
      label: planned.title,
      categoryId: planned.categoryId,
      source: planned.source,
      available: false,
      note: planned.note,
    });
  }

  for (const group of MAP_LAYER_GROUPS) {
    const groupAvailable = group.id === 'territory' || group.id === 'personal' || hasPhysicalLayers;
    const ministryId = 'ministryId' in group ? group.ministryId : undefined;
    for (const entry of group.entries) {
      entries.push({
        kind: 'element',
        id: entry.id,
        label: entry.label,
        categoryId: group.categoryId,
        ministryId,
        source: group.source,
        groupId: group.id,
        groupTitle: group.title,
        available: groupAvailable,
      });
    }
  }

  return entries;
}

export function getAvailableThematicEntries(context: MapLayerCatalogContext): ThematicCatalogEntry[] {
  return buildMapLayerCatalog(context).filter(
    (entry): entry is ThematicCatalogEntry => entry.kind === 'thematic' && entry.available
  );
}

export function getAvailableElementEntries(context: MapLayerCatalogContext): ElementCatalogEntry[] {
  return buildMapLayerCatalog(context).filter(
    (entry): entry is ElementCatalogEntry => entry.kind === 'element' && entry.available
  );
}

export function getAvailableCategories(tab: MapLayerTab, context: MapLayerCatalogContext): MapLayerCategory[] {
  const activeEntries = tab === 'thematic'
    ? getAvailableThematicEntries(context)
    : getAvailableElementEntries(context);
  const presentIds = new Set(activeEntries.map(entry => entry.categoryId));
  return MAP_LAYER_CATEGORIES.filter(category => presentIds.has(category.id));
}

export function getThematicEntriesForCategory(
  categoryId: MapLayerCategoryId,
  context: MapLayerCatalogContext
): ThematicCatalogEntry[] {
  return getAvailableThematicEntries(context).filter(entry => entry.categoryId === categoryId);
}

export function getElementGroupsForCategory(
  categoryId: MapLayerCategoryId,
  context: MapLayerCatalogContext
): ElementCategoryGroup[] {
  const entries = getAvailableElementEntries(context).filter(entry => entry.categoryId === categoryId);
  const byGroup = new Map<MapLayerGroupId, ElementCategoryGroup>();
  for (const entry of entries) {
    let group = byGroup.get(entry.groupId);
    if (!group) {
      group = { groupId: entry.groupId, title: entry.groupTitle, entries: [] };
      byGroup.set(entry.groupId, group);
    }
    group.entries.push(entry);
  }
  return [...byGroup.values()];
}

export interface MapLayerSearchResult<T extends ThematicCatalogEntry | ElementCatalogEntry = ThematicCatalogEntry | ElementCatalogEntry> {
  entry: T;
  category: MapLayerCategory;
}

function matchesLayerQuery(
  entry: ThematicCatalogEntry | ElementCatalogEntry,
  category: MapLayerCategory,
  normalizedQuery: string
): boolean {
  const haystacks = [entry.label, category.title];
  if (entry.kind === 'element') haystacks.push(entry.groupTitle);
  const ministryId = entry.ministryId ?? category.ministryId;
  if (ministryId) haystacks.push(getMinistryById(ministryId).name);
  return haystacks.some(text => normalizeLayerSearch(text).includes(normalizedQuery));
}

export function searchMapLayers(
  tab: 'thematic',
  query: string,
  context: MapLayerCatalogContext
): MapLayerSearchResult<ThematicCatalogEntry>[];
export function searchMapLayers(
  tab: 'elements',
  query: string,
  context: MapLayerCatalogContext
): MapLayerSearchResult<ElementCatalogEntry>[];
export function searchMapLayers(
  tab: MapLayerTab,
  query: string,
  context: MapLayerCatalogContext
): MapLayerSearchResult[];
export function searchMapLayers(
  tab: MapLayerTab,
  query: string,
  context: MapLayerCatalogContext
): MapLayerSearchResult[] {
  const normalized = normalizeLayerSearch(query);
  if (!normalized) return [];
  const entries = tab === 'thematic'
    ? getAvailableThematicEntries(context)
    : getAvailableElementEntries(context);
  return entries.flatMap(entry => {
    const category = getMapLayerCategory(entry.categoryId);
    return matchesLayerQuery(entry, category, normalized) ? [{ entry, category }] : [];
  });
}

export function activeThematicCategory(thematic?: ThematicLayerId): MapLayerCategoryId {
  return thematicDefinitionById(thematic)?.categoryId ?? 'general';
}

export function isCategoryActive(
  tab: MapLayerTab,
  categoryId: MapLayerCategoryId,
  options: { thematic?: ThematicLayerId; layers: MapLayers; context: MapLayerCatalogContext }
): boolean {
  if (tab === 'thematic') {
    return activeThematicCategory(options.thematic) === categoryId;
  }
  return getAvailableElementEntries(options.context).some(
    entry => entry.categoryId === categoryId && options.layers[entry.id]
  );
}

export function setElementLayers(layers: MapLayers, ids: readonly MapLayer[], enabled: boolean): MapLayers {
  const next = { ...layers };
  for (const id of ids) next[id] = enabled;
  return next;
}

export function resetDefaultElementLayers(): MapLayers {
  return { ...DEFAULT_MAP_LAYERS };
}

export function areDefaultElementLayers(layers: MapLayers, visibleIds: readonly MapLayer[]): boolean {
  return visibleIds.every(id => layers[id] === DEFAULT_MAP_LAYERS[id]);
}

export function thematicTerritorialService(id?: ThematicLayerId): TerritorialService | undefined {
  return thematicDefinitionById(id)?.territorialService;
}
