import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
import { CAMPAIGN_ID, createInitialGameState, LOCKED_PLAYABLE_NATION_ID } from './worldData.ts';
import { formatCalendarDateShort } from './calendar.ts';
import { CONTINENTS, MAP_CITIES } from './geography.ts';
import {
  buildWorldRegionsAtlas,
  computeIdealZoomForRegion,
  countryRegions,
  formatRegionArea,
  getRegionControllerId,
  isCityVisibleOnMap,
  normalizeSearchText,
  REGION_DETAIL_ZOOM,
  resolveMapTerritory,
  setTerritorialController,
  type ProvinceCatalog,
  type ProvinceTopology,
  type WorldRegionsTopology,
} from './regions.ts';
import {
  buildGenericRegionalFlagSvg,
  getNationalFlagUrl,
  getRegionFlagUrl,
  resolveNationFlag,
  sanitizeSvgMarkup,
} from './flags.ts';

test('createInitialGameState locks the playable nation to Spain and initializes the leader', () => {
  const state = createInitialGameState();
  assert.equal(state.phase, 'title');
  assert.equal(state.playerNationId, LOCKED_PLAYABLE_NATION_ID);
  assert.equal(state.playerNationId, '724');
  assert.equal(state.currentDate, '2027-01-01');
  assert.equal(state.dayCount, 1);
  assert.deepEqual(state.agenda, []);
  assert.ok(state.leader.name.length > 0);
  assert.ok(state.leader.popularity >= 15 && state.leader.popularity <= 90);
  assert.ok(Object.keys(state.nations).length >= 230, 'Expected at least 230 real-world countries');
  assert.equal(state.nations['724'].name, 'España');
  assert.deepEqual(state.regionControllers, {});
});

test('the flag library uses its case-sensitive folders and covers the represented atlas regions', () => {
  const root = new URL('../../public/flags/', import.meta.url);
  const files = readdirSync(root, { recursive: true, encoding: 'utf8' })
    .filter(file => file.endsWith('.svg')).map(file => '/flags/' + file.replaceAll('\\', '/'));
  const paths = new Set(files);
  assert.equal(new Set(files.map(path => path.toLowerCase())).size, paths.size);
  assert.ok(files.every(path => /^\/flags\/(Africa|America|Asia|Europa|Oceania)\//.test(path)));
  const topology: WorldRegionsTopology = JSON.parse(readFileSync(new URL('../world-regions-10m.topo.json', root), 'utf8'));
  const atlas = buildWorldRegionsAtlas(topology);
  const flags = new Set<string>();
  const missing: string[] = [];
  for (const region of atlas.regions) {
    const url = getRegionFlagUrl(region);
    if (!url) missing.push(region.id);
    else {
      assert.ok(paths.has(url), url);
      flags.add(url);
    }
  }
  assert.equal(flags.size, files.filter(path => path.includes('/regiones/')).length);
  assert.equal(missing.length, 172);
  assert.equal(getRegionFlagUrl(atlas.regionsById['ES-ANDALUCIA']), '/flags/Europa/regiones/es/ES-ANDALUCIA.svg');
  assert.equal(getRegionFlagUrl(atlas.regionsById['AU-WA']), null);
  assert.equal(getRegionFlagUrl({ id: 'ES-P-29', parentRegionId: 'ES-ANDALUCIA', nationId: '724' }), null);
  assert.equal(getRegionFlagUrl({ id: '../es', nationId: '724' }), null);
  for (const nation of Object.values(createInitialGameState().nations)) {
    const url = getNationalFlagUrl(nation.id);
    if (url) assert.ok(paths.has(url), nation.id);
  }
});

test('national profiles show original territory and a separately controlled province', () => {
  const atlas = buildWorldRegionsAtlas(
    JSON.parse(readFileSync(new URL('../../public/world-regions-10m.topo.json', import.meta.url), 'utf8')),
    JSON.parse(readFileSync(new URL('../../public/world-provinces-10m.json', import.meta.url), 'utf8')),
  );
  const initial = createInitialGameState('playing', 42);
  const occupied = setTerritorialController(initial, atlas, 'ES-P-29', '504');
  const spanish = countryRegions('724', atlas, occupied).find(row => row.region.id === 'ES-ANDALUCIA')!;
  const moroccan = countryRegions('504', atlas, occupied).find(row => row.region.id === 'ES-ANDALUCIA')!;
  assert.equal(spanish.region.nationId, '724');
  assert.deepEqual(spanish.controllers, new Map([['724', 7], ['504', 1]]));
  assert.deepEqual(moroccan, spanish);
  assert.ok(countryRegions('250', atlas, occupied).every(row => row.region.nationId === '250'));
});

test('the preview and a new campaign initialize all systems on the single January 2027 start', () => {
  for (const phase of ['title', 'playing'] as const) {
    const state = createInitialGameState(phase, 42);
    assert.equal(state.phase, phase);
    assert.equal(state.scenarioId, CAMPAIGN_ID);
    assert.equal(formatCalendarDateShort(state.currentDate), '1 ene 2027');
    assert.equal(state.politics.legislatureStartDate, state.currentDate);
    assert.ok(state.politics.nextScheduledElectionDate?.startsWith('2031-01-'));
    assert.equal(state.territorialEconomy?.history.initial.date, state.currentDate);
    assert.equal(state.territorialEconomy?.lastProcessedDate, state.currentDate);
    assert.equal(state.civic.ideology.history[0].date, state.currentDate);
    assert.ok(state.newsFeed.every(news => news.date === state.currentDate));
  }
});

test('map selection switches from the controlling country to the region at regional zoom', () => {
  const { nations } = createInitialGameState();
  const madrid = { id: 'ES-MD', nationId: '724' };
  assert.deepEqual(resolveMapTerritory(madrid, REGION_DETAIL_ZOOM - 0.01, {}, nations), { kind: 'nation', id: '724' });
  assert.deepEqual(resolveMapTerritory(madrid, REGION_DETAIL_ZOOM, {}, nations), { kind: 'region', id: 'ES-MD' });
  assert.deepEqual(resolveMapTerritory(madrid, 1, { 'ES-MD': '250' }, nations), { kind: 'nation', id: '250' });
});

test('regional helpers resolve controllers, search normalization, and deep enclave zoom', () => {
  const state = createInitialGameState('playing');
  const ceuta = { id: 'ES-CE', nationId: '724' };

  assert.equal(getRegionControllerId(ceuta, {}, state.nations), '724');
  assert.equal(getRegionControllerId(ceuta, { 'ES-CE': '504' }, state.nations), '504');
  assert.equal(normalizeSearchText('Cataluña / Andalucía'), 'cataluna / andalucia');

  const enclaveZoom = computeIdealZoomForRegion(0.05);
  const largeRegionZoom = computeIdealZoomForRegion(14);
  assert.ok(enclaveZoom >= 100, `Expected deep zoom for tiny enclaves, got ${enclaveZoom}`);
  assert.ok(largeRegionZoom < enclaveZoom);
});

test('every country or territory in the map belongs to exactly one continent in the catalog', () => {
  const { nations } = createInitialGameState();
  const ids = CONTINENTS.flatMap(continent => continent.nationIds);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids.sort(), Object.keys(nations).sort());
  for (const continent of CONTINENTS) {
    for (const id of continent.nationIds) assert.equal(nations[id].continentId, continent.id);
  }
  assert.equal(nations['484'].continentId, 'america-del-norte');
  assert.equal(nations['076'].continentId, 'america-del-sur');
  assert.equal(nations['724'].continentId, 'europa');
});

test('all Spanish provinces have a capital with a population-based marker inside the province', () => {
  const topology: WorldRegionsTopology = JSON.parse(readFileSync(new URL('../../public/world-regions-10m.topo.json', import.meta.url), 'utf8'));
  const provinces: ProvinceCatalog = JSON.parse(readFileSync(new URL('../../public/world-provinces-10m.json', import.meta.url), 'utf8'));
  const spain: ProvinceTopology = JSON.parse(readFileSync(new URL('../../public/provinces/724.topo.json', import.meta.url), 'utf8'));
  const atlas = buildWorldRegionsAtlas(topology, provinces, spain);
  const features = feature(topology, topology.objects.regions).features;
  const provinceFeatures = feature(spain, spain.objects.provinces).features;
  const cities = atlas.cities.filter(city => atlas.regionsById[city.regionId].nationId === '724');
  assert.equal(cities.length, MAP_CITIES.length + 50);
  const capitals = cities.filter(city => city.provincialCapital);
  const expectedProvinces = atlas.territorialUnits.filter(unit => unit.nationId === '724' && unit.parentRegionId);
  assert.deepEqual(capitals.map(capital => capital.provinceId).sort(), expectedProvinces.map(province => province.id).sort());
  for (const city of capitals) {
    const province = provinceFeatures.find(shape => shape.properties?.id === city.provinceId);
    assert.ok(province && geoContains(province, [city.lon, city.lat]), city.name);
    assert.equal(city.regionId, atlas.regionsById[city.provinceId!].parentRegionId);
  }
  for (const [id, population, size] of [['teruel', 36_655, 'pequeña'], ['logrono', 152_150, 'mediana'], ['madrid', 3_506_730, 'grande']] as const) {
    const city = capitals.find(capital => capital.id === id);
    assert.equal(city?.referencePopulation, population);
    assert.equal(city?.size, size);
  }
  assert.deepEqual(new Set(cities.map(city => city.size)), new Set(['grande', 'mediana', 'pequeña']));
  const covered = new Set(cities.map(city => city.regionId));
  assert.deepEqual([...covered].sort(), atlas.regionsByOriginalNation['724'].map(region => region.id).sort());
  for (const city of cities.filter(item => !item.provincialCapital)) {
    const territory = features.find(region => (region.properties as { id: string })?.id === city.regionId);
    assert.ok(territory && geoContains(territory, [city.lon, city.lat]), city.name);
  }
});

test('the province atlas preserves regions and defines the smallest territories', () => {
  const topology: WorldRegionsTopology = JSON.parse(readFileSync(new URL('../../public/world-regions-10m.topo.json', import.meta.url), 'utf8'));
  const provinces: ProvinceCatalog = JSON.parse(readFileSync(new URL('../../public/world-provinces-10m.json', import.meta.url), 'utf8'));
  const spain: ProvinceTopology = JSON.parse(readFileSync(new URL('../../public/provinces/724.topo.json', import.meta.url), 'utf8'));
  const atlas = buildWorldRegionsAtlas(topology, provinces, spain);

  assert.equal(new Set(provinces.map(([id]) => id)).size, provinces.length);
  assert.equal(atlas.regions.length, topology.objects.regions.geometries.length);
  assert.ok(atlas.regions.every(region => Number.isFinite(region.areaKm2) && region.areaKm2 > 0));
  assert.equal(atlas.regionsById['TV-TUVALU'].areaKm2, 26);
  assert.equal(atlas.regionsById['TV-TUVALU'].mapPoint, true);
  assert.equal(atlas.territorialUnits.filter(unit => unit.nationId === '724').length, 52);
  assert.equal(atlas.territorialUnits.filter(unit => unit.nationId === '724' && unit.parentRegionId).length, 50);
  assert.equal(atlas.provincesByRegionId['ES-ANDALUCIA'].length, 8);
  assert.ok(atlas.territorialUnits.some(unit => unit.nationId === '250' && unit.parentRegionId));
  assert.ok(atlas.territorialUnits.some(unit => unit.nationId === '380' && unit.parentRegionId));
  assert.equal(formatRegionArea(atlas.regionsById['ES-ANDALUCIA'].areaKm2), '87.628.000.000 m²');

  for (const id of ['020', '674']) {
    assert.ok(atlas.smallNationIds.has(id));
    assert.deepEqual(atlas.territorialUnits.filter(unit => unit.nationId === id).map(unit => unit.id).sort(),
      atlas.regionsByOriginalNation[id].map(region => region.id).sort());
  }
  const provinceOf = (cityId: string) => atlas.cities.find(city => city.id === cityId)?.provinceId;
  assert.equal(provinceOf('madrid'), 'ES-P-28');
  assert.equal(provinceOf('sevilla'), 'ES-P-41');
  assert.equal(provinceOf('barcelona'), 'ES-P-08');
  assert.equal(provinceOf('ceuta'), undefined);
  assert.equal(provinceOf('melilla'), undefined);

  const state = createInitialGameState('playing');
  const legacyState = { ...state, regionControllers: { 'ES-ANDALUCIA': '250' } };
  const [first, second] = atlas.provincesByRegionId['ES-ANDALUCIA'];
  assert.equal(getRegionControllerId(first, legacyState.regionControllers, state.nations), '250');
  const updated = setTerritorialController(legacyState, atlas, first.id, '724');
  assert.equal(getRegionControllerId(first, updated.regionControllers, state.nations), '724');
  assert.equal(getRegionControllerId(second, updated.regionControllers, state.nations), '250');
  assert.equal(setTerritorialController(updated, atlas, 'ES-ANDALUCIA', '724'), updated);
  assert.equal(setTerritorialController(updated, atlas, 'ES-ML', '250').regionControllers['ES-ML'], '250');
});

test('the map shows capitals worldwide and other cities only under player control', () => {
  const topology: WorldRegionsTopology = JSON.parse(readFileSync(new URL('../../public/world-regions-10m.topo.json', import.meta.url), 'utf8'));
  const provinces: ProvinceCatalog = JSON.parse(readFileSync(new URL('../../public/world-provinces-10m.json', import.meta.url), 'utf8'));
  const spain: ProvinceTopology = JSON.parse(readFileSync(new URL('../../public/provinces/724.topo.json', import.meta.url), 'utf8'));
  const atlas = buildWorldRegionsAtlas(topology, provinces, spain);
  const state = createInitialGameState('playing');
  const capitals = atlas.cities.filter(city => city.capitalOfNationId);
  const represented = new Set(capitals.map(city => city.capitalOfNationId));

  assert.equal(new Set(atlas.cities.map(city => city.id)).size, atlas.cities.length);
  assert.equal(capitals.length, represented.size);
  assert.deepEqual(Object.keys(state.nations).filter(id => !represented.has(id)), ['334', '905']);
  for (const city of capitals) {
    assert.equal(city.capitalOfNationId, atlas.regionsById[city.regionId].nationId);
    assert.equal(city.name, state.nations[city.capitalOfNationId!].capital);
    assert.ok(Math.abs(city.lon) <= 180 && Math.abs(city.lat) <= 90, city.name);
    assert.ok(isCityVisibleOnMap(city, atlas, state), city.name);
  }

  const ronda = atlas.cities.find(city => city.id === 'ronda')!;
  const sevilla = atlas.cities.find(city => city.id === 'sevilla')!;
  const madrid = atlas.cities.find(city => city.id === 'madrid')!;
  assert.ok(isCityVisibleOnMap(ronda, atlas, state));
  assert.equal(ronda.provinceId, 'ES-P-29');
  const occupied = setTerritorialController(state, atlas, 'ES-P-29', '504');
  assert.ok(!isCityVisibleOnMap(ronda, atlas, occupied));
  assert.ok(isCityVisibleOnMap(sevilla, atlas, occupied));
  assert.ok(isCityVisibleOnMap(madrid, atlas, { ...state, playerNationId: '250' }));
  assert.ok(!isCityVisibleOnMap(sevilla, atlas, { ...state, playerNationId: '250' }));
});

test('vector flag helpers preserve custom dimensions and use the local library or a generic fallback', () => {
  assert.equal(getNationalFlagUrl('724'), '/flags/Europa/es.svg');
  assert.equal(getNationalFlagUrl('999'), null);
  assert.equal(getNationalFlagUrl('901'), null);
  assert.deepEqual(resolveNationFlag('724', undefined, '<rect/>'), { src: '/flags/Europa/es.svg', custom: false });
  const preview = resolveNationFlag('724', undefined, '<svg width="100" height="180"><rect width="100" height="180"/></svg>');
  assert.ok(preview.custom && decodeURIComponent(preview.src!).includes('viewBox="0 0 100 180"'));

  const generic = buildGenericRegionalFlagSvg({
    id: '999',
    region: 'Europa Occidental',
    bloc: 'No Alineados',
    color: '#3b6c94',
  });
  assert.ok(generic.includes('<svg') && generic.includes('viewBox="0 0 600 400"') && generic.includes('</svg>'));

  const sanitized = sanitizeSvgMarkup(
    '<svg viewBox="0 0 90 60" onload="alert(1)"><script>evil()</script><rect width="90" height="60" fill="#123"/></svg>'
  );
  assert.ok(sanitized && !sanitized.includes('<script') && !sanitized.includes('onload'));
});
