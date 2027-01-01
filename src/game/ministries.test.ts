import test from 'node:test';
import assert from 'node:assert/strict';
import { getMinistryById, getStateSection, MINISTRIES, MINISTRY_PRESENTATION_ORDER, STATE_SECTIONS } from './ministries.ts';
import { GAME_MENUS } from './navigation.ts';

test('the cabinet has the 17 portfolios in menu order without legacy subdivisions', () => {
  assert.deepEqual(MINISTRIES.map(ministry => ministry.name), [
    'Exteriores', 'Hacienda', 'Interior', 'Defensa', 'Economía', 'Justicia', 'Educación', 'Trabajo',
    'Medio ambiente', 'Sanidad', 'Agricultura', 'Industria', 'Ciencia', 'Transporte', 'Cultura',
    'Asuntos sociales', 'Vivienda',
  ]);
  assert.equal(new Set(MINISTRIES.map(ministry => ministry.id)).size, 17);
  assert.ok(MINISTRIES.every(ministry => !('subFunctions' in ministry)));
  assert.equal(getMinistryById('hacienda').name, 'Hacienda');
});

test('the sections of Estado keep their parliamentary and calendar routes', () => {
  assert.equal(new Set(STATE_SECTIONS.map(section => section.id)).size, STATE_SECTIONS.length);
  assert.equal(getStateSection('gobierno').label, 'Legislatura');
  assert.equal(getStateSection('parlamento').label, 'Parlamento');
  assert.equal(getStateSection('legislacion').defaultEventKind, 'votacion_ley');
  assert.equal(getStateSection('agenda').defaultEventKind, 'reunion');
});

test('the game menu exposes the requested sections in order', () => {
  assert.deepEqual(GAME_MENUS.map(({ label, sections }) => [label, sections.map(section => section.label)]), [
    ['Estado', ['Constitución', 'Legislatura', 'Parlamento', 'Leyes', 'Presidencia', 'Partidos', 'Elecciones', 'Agenda']],
    ['Ministerios', ['Hacienda', 'Economía', 'Justicia', 'Interior', 'Exteriores', 'Transporte', 'Defensa', 'Educación', 'Trabajo', 'Medio ambiente', 'Sanidad', 'Agricultura', 'Industria', 'Ciencia', 'Cultura', 'Asuntos sociales', 'Vivienda']],
    ['Sociedad', ['Opinión pública', 'Personalidades', 'Empresas', 'Asociaciones', 'Sindicatos', 'Religiones', 'Sectas']],
    ['Territorio', ['Regiones', 'Ciudades', 'Recursos naturales', 'Obras públicas']],
    ['Internacional', ['Países', 'Organizaciones internacionales', 'Conflictos']],
    ['Estado de la nación', ['Estado de la nación']],
  ]);
});

test('the visual ministry order does not change the simulation order', () => {
  assert.deepEqual(MINISTRY_PRESENTATION_ORDER.slice(0, 6), ['hacienda', 'economia', 'justicia', 'interior', 'exteriores', 'transporte']);
  assert.deepEqual(new Set(MINISTRY_PRESENTATION_ORDER), new Set(MINISTRIES.map(({ id }) => id)));
  assert.deepEqual(MINISTRIES.map(({ id }) => id).slice(0, 5), ['exteriores', 'hacienda', 'interior', 'defensa', 'economia']);
});
