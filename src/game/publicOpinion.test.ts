import assert from 'node:assert/strict';
import test from 'node:test';
import { CIVIC_ISSUES } from './issues';
import { GAME_MENUS, newsReferenceDestination, SOCIETY_SECTIONS } from './navigation';
import { concernExplanation, satisfactionExplanation } from './opinions';
import {
  buildIdeologyAxes,
  concernTrendInfo,
  formatModifierValue,
  isReferenceModifier,
  relatedOrganizationsForIssue,
  semanticModifierTone,
  sortAndFilterIssues,
  topConcernIssues,
} from './publicOpinion';
import { simulateSingleDayStep } from './simulation';
import { createInitialGameState } from './worldData';

test('el significado visual semántico prevalece sobre el signo matemático y conserva el signo real', () => {
  // Preocupación (lower-is-better): + es desfavorable (rojo), − es favorable (verde)
  assert.equal(semanticModifierTone(1.5, 'lower-is-better'), 'unfavorable');
  assert.equal(formatModifierValue(1.5), '+1,5');

  assert.equal(semanticModifierTone(-0.5, 'lower-is-better'), 'favorable');
  assert.equal(formatModifierValue(-0.5), '−0,5');

  // Satisfacción (higher-is-better): + es favorable (verde), − es desfavorable (rojo)
  assert.equal(semanticModifierTone(3.2, 'higher-is-better'), 'favorable');
  assert.equal(formatModifierValue(3.2), '+3,2');

  assert.equal(semanticModifierTone(-6.5, 'higher-is-better'), 'unfavorable');
  assert.equal(formatModifierValue(-6.5), '−6,5');

  // Valores de referencia estructurales (p. ej. 50) y 0 son siempre neutros
  assert.equal(isReferenceModifier({ id: 'partida' }), true);
  assert.equal(isReferenceModifier({ id: 'base' }), true);
  assert.equal(isReferenceModifier({ id: 'custom', baseline: true }), true);
  assert.equal(isReferenceModifier({ id: 'situacion' }), false);

  assert.equal(semanticModifierTone(50, 'higher-is-better', true), 'neutral');
  assert.equal(formatModifierValue(50, true), '50');

  assert.equal(semanticModifierTone(0, 'lower-is-better'), 'neutral');
  assert.equal(semanticModifierTone(0, 'higher-is-better'), 'neutral');
  assert.equal(formatModifierValue(0), '0');

  assert.equal(semanticModifierTone(Number.NaN, 'higher-is-better'), 'neutral');
  assert.equal(semanticModifierTone(4.2, 'neutral'), 'neutral');

  // Tendencia de preocupación: subir es desfavorable, bajar es favorable
  assert.equal(concernTrendInfo(0.8).tone, 'unfavorable');
  assert.equal(concernTrendInfo(0.8).symbol, '↑');
  assert.equal(concernTrendInfo(-0.7).tone, 'favorable');
  assert.equal(concernTrendInfo(-0.7).symbol, '↓');
  assert.equal(concernTrendInfo(0.1).tone, 'neutral');
  assert.equal(concernTrendInfo(0.1).symbol, '—');
});

test('Sociedad incluye Opinión pública en primera posición y las referencias de asuntos abren la ventana independiente', () => {
  assert.deepEqual(
    SOCIETY_SECTIONS.map(s => s.id),
    ['opinion-publica', 'personalidades', 'empresas', 'asociaciones', 'sindicatos', 'religiones', 'sectas'],
  );
  assert.equal(SOCIETY_SECTIONS[0].label, 'Opinión pública');

  const sociedadMenu = GAME_MENUS.find(m => m.id === 'sociedad');
  assert.ok(sociedadMenu);
  assert.equal(sociedadMenu.sections[0].target.id, 'opinion-publica');
  assert.equal(sociedadMenu.sections[0].label, 'Opinión pública');

  const state = createInitialGameState('playing', 42);
  assert.deepEqual(
    newsReferenceDestination(state, { kind: 'issue', id: 'vivienda' }),
    { window: { menu: 'sociedad', id: 'opinion-publica' }, focusId: 'vivienda' },
  );
  assert.deepEqual(
    newsReferenceDestination(state, { kind: 'issue', id: 'empleo' }),
    { window: { menu: 'sociedad', id: 'opinion-publica' }, focusId: 'empleo' },
  );
});

test('el listado completo de inquietudes soporta búsqueda sin tildes, ordenación dual y concilia con los resúmenes', () => {
  const state = createInitialGameState('playing', 42);

  const byConcern = sortAndFilterIssues(state, '', 'concern');
  assert.equal(byConcern.length, CIVIC_ISSUES.length);
  for (let i = 1; i < byConcern.length; i++) {
    assert.ok(byConcern[i - 1].concern >= byConcern[i].concern);
  }

  const bySatisfaction = sortAndFilterIssues(state, '', 'satisfaction');
  assert.equal(bySatisfaction.length, CIVIC_ISSUES.length);
  for (let i = 1; i < bySatisfaction.length; i++) {
    assert.ok(bySatisfaction[i - 1].satisfaction <= bySatisfaction[i].satisfaction);
  }

  // Accent- and case-insensitive search
  const eduMatches = sortAndFilterIssues(state, 'educacion', 'concern');
  assert.ok(eduMatches.some(row => row.id === 'educacion'));
  const youthMatches = sortAndFilterIssues(state, 'JOVENES', 'concern');
  assert.ok(youthMatches.some(row => row.id === 'jovenes'));

  // Compact top-3 summary uses exact same ranking as standalone window
  const top3 = topConcernIssues(state, 3);
  assert.deepEqual(top3.map(r => r.id), byConcern.slice(0, 3).map(r => r.id));

  // Satisfaction always marks its structural reference row ('partida') cleanly
  const satExp = satisfactionExplanation(state, top3[0].id);
  const partida = satExp.modifiers.find(m => m.id === 'partida');
  assert.ok(partida);
  assert.equal(isReferenceModifier(partida), true);
  assert.equal(semanticModifierTone(partida.value, 'higher-is-better', isReferenceModifier(partida)), 'neutral');
});

test('los colectivos relacionados derivan de intereses reales y concilian el malestar con concernExplanation', () => {
  let state = createInitialGameState('playing', 42);
  // Advance a few days so dynamic modifiers and unrest are realistic
  for (let day = 0; day < 5; day++) {
    state = simulateSingleDayStep(state).nextState;
  }

  const related = relatedOrganizationsForIssue(state, 'vivienda');
  assert.ok(related.items.length > 0);
  for (const item of related.items) {
    assert.ok(item.interestWeight > 0.2);
    assert.ok(item.reach >= 0 && item.reach <= 100);
    assert.ok(item.opinion.value >= 0 && item.opinion.value <= 100);
  }

  // Verify unrest reconciliation against concernExplanation's 'malestar' modifier
  const concern = concernExplanation(state, 'vivienda');
  const malestarMod = concern.modifiers.find(m => m.id === 'malestar');
  if (malestarMod) {
    assert.ok(
      Math.abs(malestarMod.value - related.totalUnrestContribution) <= 0.2,
      `El malestar agregado (${related.totalUnrestContribution}) debe conciliar con el modificador del motor (${malestarMod.value})`,
    );
  }
});

test('la orientación ideológica conserva los dos ejes reales y colores categóricos distintos de la escala semántica', () => {
  const state = createInitialGameState('playing', 42);
  const [economic, social] = buildIdeologyAxes(state);

  assert.equal(economic.id, 'economic');
  assert.equal(social.id, 'social');
  assert.equal(economic.segments.length, 5);
  assert.equal(social.segments.length, 5);

  const ecoSum = economic.segments.reduce((acc, s) => acc + s.share, 0);
  const socSum = social.segments.reduce((acc, s) => acc + s.share, 0);
  assert.ok(Math.abs(ecoSum - 100) <= 1, `Suma económica ~100 %, obtenido ${ecoSum}`);
  assert.ok(Math.abs(socSum - 100) <= 1, `Suma social ~100 %, obtenido ${socSum}`);

  // Categorical palette must not reuse red/green semantic concern/satisfaction bar fills
  const semanticFills = new Set(['#b77565', '#729b85', '#d49a88', '#92b99a']);
  for (const seg of [...economic.segments, ...social.segments]) {
    assert.ok(!semanticFills.has(seg.color.toLowerCase()), `El color ideológico ${seg.color} no debe coincidir con la escala semántica`);
  }
});
