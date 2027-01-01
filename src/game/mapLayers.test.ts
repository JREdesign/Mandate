import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  MAP_LAYER_CATEGORIES,
  POLITICAL_MAP_LAYER_ID,
  activeThematicCategory,
  areDefaultElementLayers,
  buildMapLayerCatalog,
  getAvailableCategories,
  getAvailableElementEntries,
  getAvailableThematicEntries,
  getElementGroupsForCategory,
  getThematicEntriesForCategory,
  isCategoryActive,
  normalizeLayerSearch,
  resetDefaultElementLayers,
  searchMapLayers,
  setElementLayers,
  thematicTerritorialService,
} from './mapLayers';
import { buildWorldRegionsAtlas } from './regions';
import { DEFAULT_MAP_LAYERS } from './resources/mapLayers';
import { NO_THEME_DATA, PLANNED_THEMATIC_LAYERS, thematicDefinitionById, thematicView } from './thematicLayers';
import { createInitialGameState } from './worldData';

const initial = (seed = 42) => createInitialGameState('playing', seed);

function loadAtlas() {
  const raw = (file: string) => JSON.parse(readFileSync(new URL('../../public/' + file, import.meta.url), 'utf8'));
  return buildWorldRegionsAtlas(
    raw('world-regions-10m.topo.json'),
    raw('world-provinces-10m.json'),
    raw('provinces/724.topo.json')
  );
}

test('el registro común organiza capas por pestaña y categoría sin vacíos ni duplicados', () => {
  const state = initial();
  const context = { state, hasPhysicalLayers: true };

  const thematicCategories = getAvailableCategories('thematic', context);
  const elementCategories = getAvailableCategories('elements', context);

  assert.deepEqual(
    thematicCategories.map(category => category.id),
    ['general', 'sociedad', 'exteriores', 'interior', 'justicia']
  );
  assert.deepEqual(
    elementCategories.map(category => category.id),
    ['general', 'economia', 'transporte', 'energia-y-recursos', 'patrimonio']
  );

  // Ninguna categoría pertinente aparece vacía ni duplicada en su pestaña.
  assert.equal(new Set(thematicCategories.map(c => c.id)).size, thematicCategories.length);
  assert.equal(new Set(elementCategories.map(c => c.id)).size, elementCategories.length);
  for (const category of thematicCategories) {
    assert.ok(getThematicEntriesForCategory(category.id, context).length > 0, `Vacía: ${category.id}`);
  }
  for (const category of elementCategories) {
    const groups = getElementGroupsForCategory(category.id, context);
    assert.ok(groups.length > 0 && groups.every(g => g.entries.length > 0), `Vacía: ${category.id}`);
  }

  // Cada entrada disponible tiene tipo, categoría y fuente válidos, sin IDs duplicados por tipo.
  const thematicEntries = getAvailableThematicEntries(context);
  const elementEntries = getAvailableElementEntries(context);
  assert.equal(new Set(thematicEntries.map(e => e.id)).size, thematicEntries.length);
  assert.equal(new Set(elementEntries.map(e => e.id)).size, elementEntries.length);
  const validCategories = new Set(MAP_LAYER_CATEGORIES.map(c => c.id));
  for (const entry of [...thematicEntries, ...elementEntries]) {
    assert.ok(validCategories.has(entry.categoryId), `Categoría desconocida: ${entry.categoryId}`);
    assert.ok(entry.source.length > 0, `Fuente ausente en ${entry.id}`);
  }

  // Cuando faltan sistemas opcionales, sus categorías desaparecen automáticamente.
  const reducedContext = {
    state: { ...state, interior: undefined, justice: undefined },
    hasPhysicalLayers: false,
  };
  assert.deepEqual(
    getAvailableCategories('thematic', reducedContext).map(c => c.id),
    ['general', 'sociedad', 'exteriores']
  );
  assert.deepEqual(
    getAvailableCategories('elements', reducedContext).map(c => c.id),
    ['general', 'patrimonio']
  );
});

test('Sociedad deja previstos los indicadores pendientes sin exponer mapas ficticios', () => {
  const state = initial();
  const context = { state, hasPhysicalLayers: true };
  const catalog = buildMapLayerCatalog(context);

  const expectedPlanned = ['felicidad', 'libertad', 'arraigo-nacional', 'popularidad'];
  assert.deepEqual(PLANNED_THEMATIC_LAYERS.map(layer => layer.id), expectedPlanned);

  for (const id of expectedPlanned) {
    const entry = catalog.find(item => item.id === id);
    assert.ok(entry, `Falta el indicador previsto ${id}`);
    assert.equal(entry.kind, 'thematic');
    assert.equal(entry.categoryId, 'sociedad');
    assert.equal(entry.available, false);
    assert.equal(entry.source, 'pendiente');
    assert.equal(thematicDefinitionById(id), undefined);
  }

  const societyThematics = getThematicEntriesForCategory('sociedad', context);
  assert.deepEqual(societyThematics.map(entry => entry.id), ['estabilidad']);

  for (const query of ['felicidad', 'libertad', 'arraigo', 'popularidad']) {
    assert.deepEqual(searchMapLayers('thematic', query, context), []);
  }
});

test('el mapa temático de Estabilidad representa valores nacionales reales sin inventar datos regionales', () => {
  const atlas = loadAtlas();
  const base = initial();
  const spainId = base.playerNationId;
  const franceId = '250';
  const germanyId = '276';
  const italyId = '380';
  const portugalId = '620';

  const tuned = {
    ...base,
    nations: {
      ...base.nations,
      [spainId]: { ...base.nations[spainId], stability: 72 },
      [franceId]: { ...base.nations[franceId], stability: 44 },
      [germanyId]: { ...base.nations[germanyId], stability: 86 },
      [italyId]: { ...base.nations[italyId], stability: 58 },
      [portugalId]: { ...base.nations[portugalId], stability: 80 },
    },
  };

  const view = thematicView(tuned, atlas, 'estabilidad');
  assert.ok(view);
  assert.equal(view.definition.scope, 'world');
  assert.equal(view.live, true);
  assert.equal(view.opening, false);
  assert.equal(view.date, tuned.currentDate);
  assert.equal(view.nationalValue, 72);

  // Nunca atribuye la estabilidad nacional a las regiones como si fuera un dato regional.
  assert.deepEqual(view.regions, {});

  // Rellena todos los países con su valor real y la banda cromática correspondiente.
  assert.ok(view.nations);
  assert.equal(view.nations[spainId].value, 72);
  assert.equal(view.nations[spainId].color, '#a69d58'); // 65–<80
  assert.equal(view.nations[franceId].value, 44);
  assert.equal(view.nations[franceId].color, '#a45156'); // <50
  assert.equal(view.nations[italyId].value, 58);
  assert.equal(view.nations[italyId].color, '#c7804f'); // 50–<65
  assert.equal(view.nations[portugalId].value, 80);
  assert.equal(view.nations[portugalId].color, '#3e817c'); // >=80
  assert.equal(view.nations[germanyId].value, 86);
  assert.equal(view.nations[germanyId].color, '#3e817c');

  // Si un país carece de valor numérico válido, usa NO_THEME_DATA.
  const withMissing = {
    ...tuned,
    nations: {
      ...tuned.nations,
      [franceId]: { ...tuned.nations[franceId], stability: Number.NaN },
    },
  };
  const missingView = thematicView(withMissing, atlas, 'estabilidad')!;
  assert.equal(missingView.nations?.[franceId].value, undefined);
  assert.equal(missingView.nations?.[franceId].color, NO_THEME_DATA);

  // Refleja cambios en la estabilidad nacional sin tocar la lógica de simulación.
  const shifted = {
    ...tuned,
    nations: {
      ...tuned.nations,
      [spainId]: { ...tuned.nations[spainId], stability: 48 },
    },
  };
  const shiftedView = thematicView(shifted, atlas, 'estabilidad')!;
  assert.equal(shiftedView.nationalValue, 48);
  assert.equal(shiftedView.nations?.[spainId].color, '#a45156');

  // Estabilidad no se asocia a un servicio territorial de Interior ni Justicia.
  assert.equal(thematicTerritorialService('estabilidad'), undefined);
  assert.equal(thematicTerritorialService('criminalidad'), 'interior/publica');
  assert.equal(thematicTerritorialService('eficacia-judicial'), 'justicia/tribunales');
  assert.equal(thematicTerritorialService('ocupacion-penitenciaria'), 'justicia/prisiones');
});

test('el buscador filtra por nombre, categoría y subgrupo sin tildes ni mayúsculas dentro de la pestaña activa', () => {
  const state = initial();
  const context = { state, hasPhysicalLayers: true };

  assert.equal(normalizeLayerSearch('Energía y Recursos'), 'energia y recursos');
  assert.deepEqual(searchMapLayers('thematic', '   ', context), []);

  // Búsqueda por nombre en Mapas temáticos (sin tildes ni mayúsculas).
  const stabilityHits = searchMapLayers('thematic', 'ESTAB', context);
  assert.deepEqual(stabilityHits.map(r => [r.entry.id, r.category.title]), [['estabilidad', 'Sociedad']]);

  const politicalHits = searchMapLayers('thematic', 'politico', context);
  assert.deepEqual(politicalHits.map(r => [r.entry.id, r.category.title]), [[POLITICAL_MAP_LAYER_ID, 'General']]);

  // Búsqueda por categoría en Mapas temáticos.
  const justiceHits = searchMapLayers('thematic', 'justicia', context);
  assert.deepEqual(
    justiceHits.map(r => [r.entry.id, r.category.title]),
    [
      ['eficacia-judicial', 'Justicia'],
      ['ocupacion-penitenciaria', 'Justicia'],
    ]
  );

  // Aislamiento entre pestañas: buscar un elemento en temáticos no devuelve resultados y viceversa.
  assert.deepEqual(searchMapLayers('thematic', 'autovias', context), []);
  assert.deepEqual(searchMapLayers('elements', 'estabilidad', context), []);

  // Búsqueda por nombre, categoría y subgrupo en Elementos sin tildes.
  const highwayHits = searchMapLayers('elements', 'AUTOVIAS', context);
  assert.deepEqual(highwayHits.map(r => [r.entry.id, r.category.title]), [['autovia', 'Transporte']]);

  const energyCategoryHits = searchMapLayers('elements', 'energia', context);
  assert.ok(energyCategoryHits.length >= 10);
  assert.ok(energyCategoryHits.every(r => r.category.id === 'energia-y-recursos'));

  const subgroupHits = searchMapLayers('elements', 'gran industria', context);
  assert.deepEqual(
    subgroupHits.map(r => r.entry.id),
    ['mines', 'refineries', 'quarries', 'wells']
  );
  assert.ok(subgroupHits.every(r => r.category.title === 'Energía y recursos'));

  const economyHits = searchMapLayers('elements', 'economia', context);
  assert.deepEqual(economyHits.map(r => [r.entry.id, r.category.title]), [['companies', 'Economía'], ['economicSites', 'Economía']]);
});

test('los elementos se gestionan por grupo o globalmente con independencia del mapa temático', () => {
  const state = initial();
  const context = { state, hasPhysicalLayers: true };
  const visibleElementIds = getAvailableElementEntries(context).map(entry => entry.id);

  let layers = resetDefaultElementLayers();
  assert.deepEqual(layers, DEFAULT_MAP_LAYERS);
  assert.equal(areDefaultElementLayers(layers, visibleElementIds), true);

  // Desactivar solo el grupo de transporte.
  const transportIds = getElementGroupsForCategory('transporte', context).flatMap(g => g.entries.map(e => e.id));
  layers = setElementLayers(layers, transportIds, false);
  assert.equal(areDefaultElementLayers(layers, visibleElementIds), false);
  assert.equal(isCategoryActive('elements', 'transporte', { thematic: 'estabilidad', layers, context }), false);
  assert.equal(isCategoryActive('elements', 'general', { thematic: 'estabilidad', layers, context }), true);

  // Ocultar todos los elementos no afecta a la categoría temática activa.
  const hidden = setElementLayers(layers, visibleElementIds, false);
  assert.equal(visibleElementIds.some(id => hidden[id]), false);
  assert.equal(activeThematicCategory('estabilidad'), 'sociedad');
  assert.equal(isCategoryActive('thematic', 'sociedad', { thematic: 'estabilidad', layers: hidden, context }), true);
  assert.equal(activeThematicCategory(undefined), 'general');
  assert.equal(isCategoryActive('thematic', 'general', { thematic: undefined, layers: hidden, context }), true);

  // Restablecer vuelve exactamente a la configuración predeterminada.
  const restored = resetDefaultElementLayers();
  assert.equal(areDefaultElementLayers(restored, visibleElementIds), true);
  assert.equal(restored.properties, false);
  assert.equal(restored.cities, true);
});
